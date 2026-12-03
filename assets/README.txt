PETUNJUK FOLDER ASSETS — KATON ODOTTEMITA
==========================================

assets/
├── foto/   → foto dokumentasi event (galeri)
└── img/    → logo.svg, favicon.svg, og-image.jpg (1200x630)

ATURAN PENAMAAN FOTO (assets/foto/)
-----------------------------------
Format : <kode-event>-<nomor 2 digit>.<jpg|webp>
Huruf kecil semua, tanpa spasi, pakai tanda hubung (-).

Kode event yang dipakai:
  shiratsuyu  → Shiratsuyu Matsuri
  icosfest    → ICOSFEST VOL 3: GO BACK SCHOOL!
  tabehoudai  → Tabehoudai - Food & Cosplay
  mitakobi    → MITAKOBI
  tomodachi   → TOMODACHI SAN-SHUUNEN
  weebverse   → Weebverse Time
  kyujitsu    → Kyujitsu Matsuri

Contoh:
  shiratsuyu-01.jpg
  shiratsuyu-02.webp
  kyujitsu-12.jpg

SETELAH MENARUH FOTO
--------------------
1. Buka js/config.js → bagian PHOTOS.
2. Tambah/ubah baris, contoh:
   { src: "/assets/foto/shiratsuyu-03.jpg", event: "Shiratsuyu Matsuri",
     caption: "Keterangan foto", width: 1200, height: 800 },
3. "event" harus sama persis dengan nama event di bagian EVENTS.
4. width & height = ukuran asli foto (piksel), supaya halaman tidak "loncat".

UKURAN & KOMPRES
----------------
- Sisi terpanjang cukup 1600–2000 px.
- Usahakan di bawah 500 KB per foto (format .webp atau .jpg kualitas 75–80).
- Alat gratis: https://squoosh.app atau https://tinypng.com

CATATAN
-------
- File *.jpg yang ada sekarang hanyalah PLACEHOLDER. GANTI DENGAN FOTO ASLI.
- Jika foto di-cache browser, ganti nama file (mis. shiratsuyu-01-v2.jpg)
  saat memperbarui foto, karena folder /assets di-cache 1 tahun oleh Vercel.
