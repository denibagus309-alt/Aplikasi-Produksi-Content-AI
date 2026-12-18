# AI CONTENT PRODUCTION COMPANY — Render Edition

Aplikasi web React + Vite + Three.js yang disajikan oleh backend Express dalam **satu Render Web Service**. Termasuk dashboard, kantor virtual 3D, 14 personel AI, 11 divisi, antrean proyek, simulasi orkestrasi, dan kerangka OAuth/upload YouTube.

> **Batas fungsi versi ini:** pipeline personel adalah simulasi orkestrasi. Aplikasi belum menghasilkan file video nyata karena provider LLM, image/video generation, text-to-speech, dan rendering belum dipilih serta dikonfigurasi. Jangan menonaktifkan mode demo atau menganggap video telah lolos QC sebelum integrasi tersebut tersedia.

## A. Deploy ke Render melalui GitHub

1. Ekstrak ZIP ini. Pastikan `package.json`, `index.html`, `vite.config.js`, dan `render.yaml` berada di root repository.
2. Upload seluruh isi folder ke root repository GitHub (bukan membungkusnya lagi di folder lain).
3. Commit dan push ke branch `main`.
4. Masuk Render Dashboard → **New** → **Blueprint**.
5. Hubungkan GitHub dan pilih repository ini. Render akan membaca `render.yaml`.
6. Konfirmasi pembuatan service `ai-content-production-company`.
7. Tunggu proses build selesai. Buka URL `https://<nama-service>.onrender.com`.
8. Periksa `https://<nama-service>.onrender.com/api/health`. Respons normal: `{"ok":true,"service":"ai-content-production-company"}`.

Blueprint menggunakan Node 22, paket web service berbayar `1c-2g` (agar dapat memasang persistent disk), build `npm install && npm run build`, start `npm start`, health check `/api/health`, dan persistent disk `/var/data`. Persistent disk memerlukan paket Render berbayar yang mendukung disk. Jangan menghapus disk jika ingin mempertahankan `jobs.json` dan token OAuth.

### Jika membuat Web Service secara manual
- Runtime: Node
- Build Command: `npm install && npm run build`
- Start Command: `npm start`
- Health Check Path: `/api/health`
- Node version: 22
- Environment: `NODE_ENV=production`, `DATA_DIR=/var/data`, `DEMO_MODE=true`
- Tambahkan persistent disk pada mount path `/var/data`.

## B. Menghubungkan YouTube

1. Buat project di Google Cloud Console dan aktifkan **YouTube Data API v3**.
2. Konfigurasikan OAuth consent screen dan tambahkan akun Google pemilik channel sebagai test user jika aplikasi masih berstatus Testing.
3. Buat OAuth Client ID tipe **Web application**.
4. Tambahkan Authorized redirect URI persis: `https://<nama-service>.onrender.com/api/youtube/oauth2callback`.
5. Di Render → service → Environment, isi:
   - `GOOGLE_CLIENT_ID` = Client ID dari Google
   - `GOOGLE_CLIENT_SECRET` = Client Secret
   - `GOOGLE_REDIRECT_URI` = URL callback persis di atas
6. Biarkan `DEMO_MODE=true` sampai integrasi produksi video benar-benar selesai. Deploy ulang jika Render meminta.
7. Buka aplikasi → YouTube Manager → Hubungkan akun YouTube.

Token disimpan pada persistent disk di `DATA_DIR/youtube-token.json`. Jangan commit token, `.env`, atau Client Secret ke GitHub. OAuth harus memakai HTTPS URL Render yang sama persis dengan redirect URI Google. Kebijakan/kuota Google dapat membatasi upload; proyek API yang belum diverifikasi dapat memiliki pembatasan visibilitas upload.

## C. Menjalankan lokal

```bash
cp .env.example .env
npm install
npm run dev
```

Buka `http://localhost:5173`. Vite meneruskan request API? Untuk development, jalankan server Express di port 8787 dan frontend Vite di 5173; konfigurasi proxy dapat ditambahkan bila diperlukan. Cara paling sederhana untuk menguji hasil production build:

```bash
npm run build
npm start
```

Lalu buka `http://localhost:8787`.

## D. Struktur direktori

```text
.
├── index.html
├── package.json
├── package-lock.json
├── vite.config.js
├── render.yaml
├── .env.example
├── src/
│   ├── main.jsx
│   ├── office.jsx
│   └── style.css
└── server/
    ├── index.js
    ├── pipeline.js
    └── providers.js
```

## E. Integrasi produksi AI selanjutnya

Implementasikan adapter pada `server/providers.js` untuk LLM (riset/naskah), image/video generation, TTS, dan rendering FFmpeg. Tambahkan penyimpanan aset, retry/error handling, biaya dan batas penggunaan, hak cipta, moderation, serta QC berbasis file hasil render. Baru setelah itu aktifkan alur publikasi otomatis. Untuk keamanan channel, endpoint upload default ke `private`; ubah ke `unlisted`/`public` hanya melalui kebijakan dan persetujuan yang disengaja.
