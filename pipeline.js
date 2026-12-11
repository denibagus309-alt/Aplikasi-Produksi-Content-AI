import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const __dirname=path.dirname(fileURLToPath(import.meta.url));
const file=path.join(__dirname,'..','storage','jobs.json');
const agents=[
 ['Jono','Pimpinan Produksi','Menyusun brief dan target produksi'],['Joni','Wakil Pimpinan Produksi','Mengatur jadwal dan koordinasi'],
 ['Jini','Sutradara','Menyusun arahan kreatif dan storyboard'],['Kasno','Penulis Skenario','Menyusun riset dan naskah'],
 ['Langit','Kamera & Sinematografi','Merancang shot kamera utama'],['Bumi','Kamera & Sinematografi','Merancang shot kamera kedua'],
 ['Santi','Artistik & Desain Set','Menyiapkan konsep set dan properti'],['Sinta','Artistik & Desain Set','Menyiapkan identitas visual dan latar'],
 ['Maung','Suara','Merancang voice-over dan soundscape'],['Petric','Pasca Produksi','Menyusun rencana editing dan rendering'],
 ['Susanti','Kostum & Tata Rias','Menetapkan rancangan penampilan karakter'],['Nur','Pencahayaan','Menetapkan skema pencahayaan'],
 ['Desy','Quality Control','Memeriksa konsistensi dan kelayakan'],['Jago','Publikasi & YouTube','Menyiapkan metadata dan paket publikasi']
];
const wait=ms=>new Promise(r=>setTimeout(r,ms));
export async function runProduction(id,brief){
 for(let i=0;i<agents.length;i++){
  const jobs=JSON.parse(fs.readFileSync(file,'utf8')); const j=jobs.find(x=>x.id===id); if(!j)return;
  const [name,department,task]=agents[i]; j.status='processing'; j.progress=Math.round((i+1)/agents.length*100);
  j.currentAgent=name; j.steps.push({name,department,task,status:'completed',at:new Date().toISOString(),note:brief.demo?'Simulasi demo — sambungkan provider AI untuk eksekusi nyata.':'Menunggu adapter provider AI.'});
  fs.writeFileSync(file,JSON.stringify(jobs,null,2)); await wait(650);
 }
 const jobs=JSON.parse(fs.readFileSync(file,'utf8')); const j=jobs.find(x=>x.id===id);
 j.status='awaiting_assets'; j.currentAgent='Desy'; j.qc='pending'; j.message='Alur koordinasi selesai. Aset video final belum tersedia; sambungkan provider produksi AI sebelum QC final dan upload.';
 fs.writeFileSync(file,JSON.stringify(jobs,null,2));
}
