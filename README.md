# AI Content Production Company

Aplikasi web starter untuk studio konten AI: dashboard, kantor virtual 3D, 13 pekerja AI, 11 divisi, pipeline produksi, QC, dan kerangka OAuth YouTube.

## Jalankan
1. Install Node.js 20+.
2. Salin `.env.example` menjadi `.env`.
3. Jalankan `npm install`.
4. Jalankan `npm run dev`.
5. Buka `http://localhost:5173`.

Mode awal adalah DEMO. Tombol produksi menjalankan simulasi alur kerja dan membuat job demonstrasi. Ini bukan klaim bahwa video nyata telah dihasilkan.

## Mengaktifkan YouTube
1. Buat project di Google Cloud Console.
2. Aktifkan YouTube Data API v3.
3. Buat OAuth Client ID tipe Web Application.
4. Tambahkan Authorized redirect URI: nilai `GOOGLE_REDIRECT_URI`.
5. Isi `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, dan `GOOGLE_REDIRECT_URI` di `.env`.
6. Ubah `DEMO_MODE=false`, jalankan ulang server, lalu klik Hubungkan YouTube.
7. OAuth memberi izin akun pemilik channel. Upload dibuat sebagai private terlebih dahulu; ubah ke public setelah QC/izin produksi.

Jangan bagikan `.env`, OAuth secret, atau token. Batasi akses server. YouTube API memiliki kuota dan kebijakan upload; kelayakan publikasi serta hak cipta tetap harus diperiksa.

## Integrasi AI produksi
Adapter AI belum diikat ke vendor tertentu karena pemilihan provider, API key, biaya, batas durasi, hak komersial, dan kebijakan konten harus ditentukan. Implementasikan provider pada `server/providers.js`. Pipeline saat ini memakai status demo dan placeholder aset; tidak menghasilkan video final sungguhan sampai adapter video, image, LLM, dan TTS dikonfigurasi.

## Struktur
- `src/`: antarmuka React, dashboard dan kantor 3D.
- `server/`: API, orkestrasi job, OAuth dan upload YouTube.
- `storage/`: dibuat saat runtime untuk metadata job.
