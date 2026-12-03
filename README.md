# Katon Odottemita — Website Resmi

Website statis (HTML + CSS + JavaScript vanilla) untuk **Katon Odottemita**, penyelenggara Random Play Dance Jejepangan pertama & satu-satunya di Ciayumajakuning. Tanpa framework, tanpa build, siap deploy ke **Vercel**.

```
katon-odottemita/
├── index.html
├── css/style.css
├── js/config.js     ← SEMUA data yang bisa diedit
├── js/main.js       ← logika (jangan diubah kalau tidak perlu)
├── assets/
│   ├── foto/        ← foto dokumentasi
│   ├── img/         ← logo, favicon, og-image.jpg
│   └── README.txt   ← aturan penamaan foto
├── vercel.json
├── robots.txt
└── sitemap.xml
```

> 💡 **Coba di komputer:** buka folder ini lewat server lokal (mis. ekstensi *Live Server* di VS Code, atau `npx serve .`). Path memakai `/css/...` sehingga **jangan** dibuka dengan klik ganda `index.html` (file://).

---

## 1. Mengganti foto galeri

1. Kompres foto dulu: **di bawah 500 KB per foto**, format **.webp** atau **.jpg** (kualitas 75–80), sisi terpanjang ±1600–2000 px. Alat gratis: [Squoosh](https://squoosh.app) / [TinyPNG](https://tinypng.com).
2. Taruh file di `assets/foto/` dengan nama seperti `shiratsuyu-03.jpg` (lihat `assets/README.txt`).
3. Buka `js/config.js` → bagian `PHOTOS`, tambah/ubah baris:
   ```js
   { src: "/assets/foto/shiratsuyu-03.jpg", event: "Shiratsuyu Matsuri", caption: "Keterangan foto", width: 1200, height: 800 },
   ```
   - `event` harus **sama persis** dengan `name` di bagian `EVENTS`.
   - `width`/`height` = ukuran asli foto (supaya halaman tidak “loncat”).
4. Hapus file placeholder yang tidak dipakai. Jika file foto tidak ditemukan, website otomatis menampilkan gambar gradasi bawaan.
5. Tombol **Download Semua** per event mengarah ke `driveUrl` di setiap event (`EVENTS`). Ganti dengan link folder Google Drive (atur akses: “Siapa saja yang memiliki link”).

> ⚠️ Folder `/assets` di-cache 1 tahun. Saat **memperbarui** foto, pakai nama file baru (mis. `shiratsuyu-01-v2.jpg`).

## 2. Mengganti ID video YouTube

Di `js/config.js` → bagian `VIDEOS`, ganti `"GANTI_ID_YOUTUBE"` dengan ID video.
Contoh: `https://www.youtube.com/watch?v=dQw4w9WgXcQ` → ID-nya `dQw4w9WgXcQ` (11 karakter).

```js
{ title: "Highlight RPD Shiratsuyu Matsuri", event: "Shiratsuyu Matsuri", youtubeId: "dQw4w9WgXcQ" },
```

Selama ID masih placeholder, kartu menampilkan thumbnail gradasi dan tombol putar dinonaktifkan.

## 3. Mengganti link download dokumentasi

Di `js/config.js` ubah:

```js
DOWNLOAD_DOKUMENTASI_URL: "https://drive.google.com/drive/folders/ID_FOLDER_KAMU",
```

Semua tombol **Download Dokumentasi** akan otomatis aktif. (Link yang masih mengandung kata `GANTI` dianggap belum diisi.)

Data lain yang bisa diubah di file yang sama: `EVENTS` (nama, tanggal `YYYY-MM-DD`, tempat), `SETLIST`, `INSTAGRAM_URL`. Label “Sudah Berlalu / Akan Datang” dan angka statistik dihitung otomatis.

## 4. Deploy ke Vercel

### Lewat GitHub (disarankan)
1. Buat repository baru di GitHub, lalu push folder ini:
   ```bash
   git init
   git add .
   git commit -m "Website Katon Odottemita"
   git branch -M main
   git remote add origin https://github.com/USERNAME/katon-odottemita.git
   git push -u origin main
   ```
2. Masuk ke [vercel.com](https://vercel.com) → **Add New… → Project** → pilih repo tadi → **Import**.
3. **Framework Preset: Other**. Build Command & Output Directory dibiarkan kosong. Tidak perlu `package.json`.
4. Klik **Deploy**. Setiap `git push` berikutnya akan otomatis ter-deploy ulang.

### Lewat Vercel CLI
```bash
npm i -g vercel
cd katon-odottemita
vercel          # deploy preview (ikuti pertanyaan, pilih preset "Other")
vercel --prod   # deploy ke production
```

## 5. Menyambungkan domain kustom

1. Vercel → buka project → **Settings → Domains** → ketik domain (mis. `katonodottemita.com`) → **Add**.
2. Di panel DNS penyedia domain, tambahkan record yang ditunjukkan Vercel:
   - Domain utama: **A** `@` → `76.76.21.21`
   - Subdomain `www`: **CNAME** `www` → `cname.vercel-dns.com`
3. Tunggu propagasi DNS (beberapa menit – 48 jam). HTTPS aktif otomatis.
4. Setelah domain aktif, ganti `https://katon-odottemita.vercel.app` di `index.html` (canonical, og:url, og:image, twitter:image, JSON-LD), `robots.txt`, dan `sitemap.xml`.

## 6. Catatan: foto sangat banyak

Repo GitHub sebaiknya tetap ringan (idealnya < 100 MB). Jika dokumentasi sangat banyak:
- Simpan file resolusi penuh di **Google Drive** dan arahkan lewat `driveUrl` / `DOWNLOAD_DOKUMENTASI_URL`.
- Atau unggah ke **Cloudinary** dan isi `src` dengan URL Cloudinary (mis. `https://res.cloudinary.com/.../f_auto,q_auto,w_1600/foto.jpg`).
  Catatan: atribut `download` hanya bekerja untuk file di domain yang sama, jadi untuk foto eksternal tombol Download akan membuka foto di tab baru.
- Tampilkan di galeri cukup 10–20 foto terbaik per event.

## 7. Panel Admin (Edit & Tambah Konten Khusus Admin)

Pengunjung umum hanya dapat melihat halaman utama (`/`). Khusus admin, tersedia halaman **`/admin`** untuk menambah/mengubah Event, Setlist, Galeri Foto (termasuk unggah foto langsung), Video YouTube, dan Link Download langsung dari browser — tanpa database atau backend.

### Cara membuat GitHub Token (hanya sekali)
1. Buka GitHub → **Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token**.
2. Pada **Repository access**, pilih **Only select repositories** → pilih repository `katon-odottemita`.
3. Pada **Permissions → Repository permissions**, ubah **Contents** menjadi **Read and write**.
4. Klik **Generate token** dan simpan token (`github_pat_...`) di tempat aman (hanya milik admin).

### Cara memakai `/admin`
1. Buka `https://domain-kamu.vercel.app/admin` (atau `http://localhost:5510/admin/` saat lokal).
2. Masukkan `username/nama-repo`, branch (`main`), dan token GitHub tadi → klik **Masuk sebagai Admin**.
   - GitHub API otomatis memverifikasi bahwa akun memiliki izin tulis (`push`). Orang lain tanpa token admin tidak bisa masuk atau mengubah apa pun.
   - Token tidak disimpan di `localStorage`/`sessionStorage` dan otomatis hilang saat tab ditutup.
3. Ubah atau tambah Event, Setlist, Foto, maupun Video, lalu klik **Simpan & Publish**.
4. Perubahan otomatis ter-commit ke GitHub dan **Vercel akan deploy ulang dalam ~30 detik**.

---

© 2026 Katon Odottemita · Dikelola oleh Yamanishi · [Instagram](https://www.instagram.com/katon.odottemita/)
