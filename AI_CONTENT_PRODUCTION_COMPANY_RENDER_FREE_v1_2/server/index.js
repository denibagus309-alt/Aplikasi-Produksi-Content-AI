import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { nanoid } from 'nanoid';
import { google } from 'googleapis';
import { runProduction } from './pipeline.js';

const app = express();
const PORT = Number(process.env.PORT || 8787);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const dataDir = path.resolve(process.env.DATA_DIR || path.join(rootDir, 'storage'));
const mediaDir = path.join(dataDir, 'media');
const jobsFile = path.join(dataDir, 'jobs.json');
const tokenFile = path.join(dataDir, 'youtube-token.json');
const isDemo = String(process.env.DEMO_MODE ?? 'true').toLowerCase() !== 'false';
const oauthStates = new Set();

fs.mkdirSync(mediaDir, { recursive: true });
app.disable('x-powered-by');
app.use(express.json({ limit: '2mb' }));
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  next();
});

function readJobs() {
  try { return fs.existsSync(jobsFile) ? JSON.parse(fs.readFileSync(jobsFile, 'utf8')) : []; }
  catch (error) { console.error('Cannot read jobs store:', error); return []; }
}
function writeJobs(jobs) {
  const temp = `${jobsFile}.tmp`;
  fs.writeFileSync(temp, JSON.stringify(jobs, null, 2));
  fs.renameSync(temp, jobsFile);
}
function oauthConfigured() {
  return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET && process.env.GOOGLE_REDIRECT_URI);
}
function oauthClient() {
  if (!oauthConfigured()) throw new Error('Google OAuth belum dikonfigurasi.');
  const client = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_REDIRECT_URI,
  );
  if (fs.existsSync(tokenFile)) {
    try { client.setCredentials(JSON.parse(fs.readFileSync(tokenFile, 'utf8'))); } catch { /* reconnect below if token file is invalid */ }
  }
  client.on('tokens', (tokens) => {
    let current = {};
    try { if (fs.existsSync(tokenFile)) current = JSON.parse(fs.readFileSync(tokenFile, 'utf8')); } catch { /* replace invalid token */ }
    fs.writeFileSync(tokenFile, JSON.stringify({ ...current, ...tokens }, null, 2), { mode: 0o600 });
  });
  return client;
}

app.get('/api/health', (_req, res) => res.json({ ok: true, service: 'ai-content-production-company' }));
app.get('/api/status', (_req, res) => res.json({
  ok: true,
  demoMode: isDemo,
  youtubeConfigured: oauthConfigured(),
  youtubeConnected: fs.existsSync(tokenFile),
  agents: 14,
  divisions: 11,
  storage: dataDir,
}));
app.get('/api/jobs', (_req, res) => res.json(readJobs()));
app.post('/api/jobs', (req, res) => {
  const topic = String(req.body?.topic || '').trim().slice(0, 240);
  if (!topic) return res.status(400).json({ error: 'Tema konten wajib diisi.' });
  const format = req.body?.format === 'shorts' ? 'shorts' : 'long';
  const job = {
    id: nanoid(10), topic, format,
    audience: String(req.body?.audience || 'Penonton umum').slice(0, 120),
    tone: String(req.body?.tone || 'informatif').slice(0, 80),
    status: 'queued', progress: 0, createdAt: new Date().toISOString(), steps: [],
  };
  const jobs = readJobs();
  jobs.unshift(job);
  writeJobs(jobs);
  res.status(202).json(job);
  runProduction(job.id, { demo: isDemo }).catch((error) => console.error('Pipeline error:', error));
});

app.get('/api/youtube/connect', (_req, res) => {
  try {
    const state = nanoid(24);
    oauthStates.add(state);
    const url = oauthClient().generateAuthUrl({
      access_type: 'offline',
      prompt: 'consent',
      state,
      scope: ['https://www.googleapis.com/auth/youtube.upload', 'https://www.googleapis.com/auth/youtube.readonly'],
    });
    res.redirect(url);
  } catch (error) { res.status(400).send(error.message); }
});
app.get('/api/youtube/oauth2callback', async (req, res) => {
  try {
    const state = String(req.query.state || '');
    if (!state || !oauthStates.has(state)) return res.status(403).send('OAuth state tidak valid atau sesi server telah dimulai ulang. Silakan hubungkan ulang dari aplikasi.');
    oauthStates.delete(state);
    if (req.query.error) return res.status(400).send(`Akses YouTube ditolak: ${String(req.query.error)}`);
    const { tokens } = await oauthClient().getToken(String(req.query.code || ''));
    let previous = {};
    try { if (fs.existsSync(tokenFile)) previous = JSON.parse(fs.readFileSync(tokenFile, 'utf8')); } catch { /* ignore */ }
    fs.writeFileSync(tokenFile, JSON.stringify({ ...previous, ...tokens }, null, 2), { mode: 0o600 });
    res.redirect('/?youtube=connected');
  } catch (error) { console.error('YouTube OAuth callback:', error); res.status(500).send('Gagal menghubungkan YouTube. Periksa konfigurasi OAuth dan log Render.'); }
});

app.post('/api/youtube/upload', async (req, res) => {
  try {
    if (isDemo) return res.status(409).json({ error: 'DEMO_MODE masih aktif. Ubah DEMO_MODE=false setelah integrasi AI dan YouTube siap.' });
    const title = String(req.body?.title || '').trim().slice(0, 100);
    const description = String(req.body?.description || '').slice(0, 5000);
    const filename = path.basename(String(req.body?.filename || ''));
    const privacyStatus = ['private', 'unlisted', 'public'].includes(req.body?.privacyStatus) ? req.body.privacyStatus : 'private';
    if (!title || !filename) return res.status(400).json({ error: 'Judul dan nama file video wajib diisi.' });
    const videoPath = path.join(mediaDir, filename);
    if (!videoPath.startsWith(`${mediaDir}${path.sep}`) || !fs.existsSync(videoPath)) return res.status(404).json({ error: 'File video tidak ditemukan di storage/media.' });
    if (!fs.existsSync(tokenFile)) return res.status(401).json({ error: 'Hubungkan akun YouTube terlebih dahulu.' });
    const auth = oauthClient();
    const youtube = google.youtube({ version: 'v3', auth });
    const result = await youtube.videos.insert({
      part: ['snippet', 'status'],
      requestBody: { snippet: { title, description, categoryId: '22' }, status: { privacyStatus } },
      media: { body: fs.createReadStream(videoPath) },
    });
    res.json({ ok: true, videoId: result.data.id, url: `https://www.youtube.com/watch?v=${result.data.id}` });
  } catch (error) { console.error('YouTube upload:', error); res.status(500).json({ error: 'Upload gagal. Periksa token, kuota YouTube API, dan log server.' }); }
});

// Serve the Vite production build from the same Render web service.
const distDir = path.join(rootDir, 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir, { index: false, maxAge: '1h' }));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/')) return next();
    res.sendFile(path.join(distDir, 'index.html'));
  });
} else if (process.env.NODE_ENV === 'production') {
  console.error('Frontend build not found. Render build command must run npm run build.');
}

app.use((req, res) => res.status(404).json({ error: 'Endpoint tidak ditemukan.' }));
app.listen(PORT, '0.0.0.0', () => console.log(`AI Content Production Company listening on ${PORT}; demo=${isDemo}; data=${dataDir}`));
