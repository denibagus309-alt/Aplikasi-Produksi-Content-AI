import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.resolve(process.env.DATA_DIR || path.join(__dirname, '..', 'storage'));
const jobsFile = path.join(dataDir, 'jobs.json');
const agents = [
  ['Jono', 'Produksi', 'Menetapkan brief, target, dan rencana produksi'],
  ['Joni', 'Produksi', 'Menyusun jadwal dan mengoordinasikan pekerjaan'],
  ['Kasno', 'Penulis Skenario', 'Menyusun riset, outline, dan naskah'],
  ['Jini', 'Sutradara', 'Menetapkan arahan kreatif dan storyboard'],
  ['Susanti', 'Kostum & Tata Rias', 'Menetapkan desain penampilan karakter'],
  ['Santi', 'Artistik & Desain Set', 'Menyiapkan konsep set dan properti'],
  ['Sinta', 'Artistik & Desain Set', 'Menyiapkan latar dan identitas visual'],
  ['Nur', 'Pencahayaan', 'Menetapkan konsep pencahayaan'],
  ['Langit', 'Kamera & Sinematografi', 'Merancang shot list dan kamera utama'],
  ['Bumi', 'Kamera & Sinematografi', 'Merancang sudut dan kamera pendukung'],
  ['Maung', 'Suara', 'Merancang voice-over dan soundscape'],
  ['Petric', 'Pasca Produksi', 'Menyusun rencana editing dan rendering'],
  ['Desy', 'Quality Control', 'Menyiapkan checklist pemeriksaan kualitas'],
  ['Jago', 'Publikasi & YouTube', 'Menyiapkan metadata dan rencana publikasi'],
];
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
function updateJob(id, mutate) {
  const jobs = JSON.parse(fs.readFileSync(jobsFile, 'utf8'));
  const job = jobs.find((item) => item.id === id);
  if (!job) return;
  mutate(job);
  const temp = `${jobsFile}.tmp`;
  fs.writeFileSync(temp, JSON.stringify(jobs, null, 2));
  fs.renameSync(temp, jobsFile);
}

// This is an orchestration demonstration. It does not fabricate finished video assets.
export async function runProduction(id, { demo = true } = {}) {
  for (let index = 0; index < agents.length; index += 1) {
    const [name, department, task] = agents[index];
    updateJob(id, (job) => {
      job.status = 'processing';
      job.progress = Math.round(((index + 1) / agents.length) * 100);
      job.currentAgent = name;
      job.steps.push({
        name, department, task, status: 'simulated', at: new Date().toISOString(),
        note: demo ? 'Aktivitas simulasi. Hubungkan adapter provider AI untuk eksekusi nyata.' : 'Adapter AI belum terpasang; tahap ini belum menjalankan produksi nyata.',
      });
    });
    await wait(450);
  }
  updateJob(id, (job) => {
    job.status = 'awaiting_assets';
    job.currentAgent = 'Desy';
    job.qc = 'not_started';
    job.message = 'Koordinasi divisi selesai. Aset video final belum dibuat. Integrasi LLM, image/video generation, TTS, dan renderer diperlukan sebelum QC final dan upload.';
  });
}
