import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { nanoid } from 'nanoid';
import { google } from 'googleapis';
import { runProduction } from './pipeline.js';

const app=express(); app.use(cors({origin:true,credentials:true})); app.use(express.json({limit:'10mb'}));
const __dirname=path.dirname(fileURLToPath(import.meta.url));
const store=path.join(__dirname,'..','storage'); fs.mkdirSync(store,{recursive:true});
const jobsFile=path.join(store,'jobs.json');
const readJobs=()=>fs.existsSync(jobsFile)?JSON.parse(fs.readFileSync(jobsFile,'utf8')):[];
const writeJobs=(x)=>fs.writeFileSync(jobsFile,JSON.stringify(x,null,2));
const demo=String(process.env.DEMO_MODE??'true').toLowerCase()==='true';
const oauthReady=()=>!!(process.env.GOOGLE_CLIENT_ID&&process.env.GOOGLE_CLIENT_SECRET&&process.env.GOOGLE_REDIRECT_URI);
const oauth=()=>new google.auth.OAuth2(process.env.GOOGLE_CLIENT_ID,process.env.GOOGLE_CLIENT_SECRET,process.env.GOOGLE_REDIRECT_URI);

app.get('/api/status',(req,res)=>res.json({ok:true,demoMode:demo,youtubeConfigured:oauthReady(),youtubeConnected:fs.existsSync(path.join(store,'token.json')),agents:14,divisions:11}));
app.get('/api/jobs',(req,res)=>res.json(readJobs()));
app.post('/api/jobs',async(req,res)=>{
 const {topic='Konten pilihan AI',format='long',audience='Penonton umum',tone='informatif'}=req.body||{};
 const job={id:nanoid(8),topic,format,audience,tone,status:'queued',progress:0,createdAt:new Date().toISOString(),steps:[]};
 const jobs=readJobs(); jobs.unshift(job); writeJobs(jobs); res.status(202).json(job);
 runProduction(job.id,{topic,format,audience,tone,demo}).catch(console.error);
});
app.get('/api/youtube/connect',(req,res)=>{
 if(!oauthReady()) return res.status(400).json({error:'Konfigurasi OAuth YouTube belum lengkap. Isi variabel GOOGLE_* di .env.'});
 const url=oauth().generateAuthUrl({access_type:'offline',prompt:'consent',scope:['https://www.googleapis.com/auth/youtube.upload','https://www.googleapis.com/auth/youtube.readonly']});
 res.redirect(url);
});
app.get('/api/youtube/oauth2callback',async(req,res)=>{
 try{const {tokens}=await oauth().getToken(String(req.query.code)); fs.writeFileSync(path.join(store,'token.json'),JSON.stringify(tokens)); res.send('<h2>YouTube berhasil dihubungkan.</h2><p>Kembali ke tab aplikasi.</p>');}
 catch(e){res.status(500).send('OAuth gagal: '+e.message);}
});
app.post('/api/youtube/upload',async(req,res)=>{
 try{
  if(demo) return res.status(409).json({error:'Mode DEMO aktif. Nonaktifkan DEMO_MODE dan hubungkan YouTube untuk upload nyata.'});
  const {title,description,videoPath,privacyStatus='private'}=req.body||{};
  if(!title||!videoPath||!fs.existsSync(videoPath)) return res.status(400).json({error:'Judul dan file video lokal yang valid wajib disediakan.'});
  const tokenPath=path.join(store,'token.json'); if(!fs.existsSync(tokenPath)) return res.status(401).json({error:'Hubungkan akun YouTube terlebih dahulu.'});
  const auth=oauth(); auth.setCredentials(JSON.parse(fs.readFileSync(tokenPath,'utf8')));
  const yt=google.youtube({version:'v3',auth});
  const result=await yt.videos.insert({part:['snippet','status'],requestBody:{snippet:{title,description,categoryId:'22'},status:{privacyStatus}},media:{body:fs.createReadStream(videoPath)}});
  res.json({ok:true,videoId:result.data.id,url:`https://www.youtube.com/watch?v=${result.data.id}`});
 }catch(e){res.status(500).json({error:e.message});}
});
app.listen(process.env.PORT||8787,()=>console.log(`API running on ${process.env.PORT||8787}`));
