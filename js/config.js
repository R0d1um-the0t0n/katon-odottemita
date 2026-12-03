/* =====================================================================
   KATON ODOTTEMITA — FILE KONFIGURASI
   ---------------------------------------------------------------------
   Semua data yang bisa diedit ada di file ini:
   event, setlist, foto galeri, video YouTube, dan link download.
   Tidak perlu menyentuh index.html / main.js untuk update konten.

   Tips:
   - Tanggal event pakai format "YYYY-MM-DD" (contoh: "2026-07-05").
   - Nama event di PHOTOS & VIDEOS harus SAMA PERSIS dengan EVENTS[].name.
   - Link yang masih berisi "GANTI" dianggap placeholder dan tombolnya
     otomatis dinonaktifkan secara halus.
   ===================================================================== */

window.CONFIG = {
  /* ---------- Info umum ---------- */
  SITE_NAME: "Katon Odottemita",
  PENGELOLA: "Yamanishi",
  INSTAGRAM_URL: "https://www.instagram.com/katon.odottemita/",
  INSTAGRAM_HANDLE: "@katon.odottemita",

  /* ---------- Link download dokumentasi (folder umum) ----------
     GANTI dengan link folder Google Drive / Dropbox / dsb.
     Dipakai oleh tombol “Download Dokumentasi” di bagian video
     dan tombol “Download Semua” saat filter galeri = Semua. */
  DOWNLOAD_DOKUMENTASI_URL: "https://drive.google.com/drive/folders/GANTI_ID_FOLDER_DOKUMENTASI",

  /* ---------- Daftar event ----------
     id      : slug unik (huruf kecil, tanpa spasi) — dipakai untuk nama file download
     name    : nama event (dipakai juga sebagai kunci filter galeri & video)
     date    : "YYYY-MM-DD"
     venue   : tempat
     city    : kota / kabupaten
     driveUrl: link folder Google Drive berisi semua foto event (tombol “Download Semua”) */
  EVENTS: [
    {
      id: "shiratsuyu-matsuri",
      name: "Shiratsuyu Matsuri",
      date: "2026-07-05",
      venue: "Famouz Cafe",
      city: "Cirebon",
      driveUrl: "https://drive.google.com/drive/folders/GANTI_ID_FOLDER_SHIRATSUYU"
    },
    {
      id: "icosfest-vol-3",
      name: "ICOSFEST VOL 3: GO BACK SCHOOL!",
      date: "2026-07-26",
      venue: "Surya Jatibarang",
      city: "Indramayu",
      driveUrl: "https://drive.google.com/drive/folders/1UhyvyPgE0sShe986XQTfmyLlG3AXzWZC?usp=sharing"
    },
    {
      id: "tabehoudai",
      name: "Tabehoudai - Food & Cosplay",
      date: "2026-09-13",
      venue: "Taman Seblak Gabus Wetan",
      city: "Indramayu",
      driveUrl: "https://drive.google.com/drive/folders/1hDMyT7RSL7vmj0s_4V5lGbLa4kwELa4Y?usp=sharing"
    },
    {
      id: "mitakobi",
      name: "MITAKOBI",
      date: "2026-10-04",
      venue: "SMAN 1 Haurgeulis",
      city: "Indramayu",
      driveUrl: "https://drive.google.com/drive/folders/1MgllQC5Vk5dYSbYitC5iwWwLpy8xUo7A?usp=sharing"
    },
    {
      id: "tomodachi-san-shuunen",
      name: "TOMODACHI SAN-SHUUNEN",
      date: "2026-10-25",
      venue: "Titime Cafe",
      city: "Indramayu",
      driveUrl: "https://drive.google.com/drive/folders/1qgVNuJKqJXkcyvlZh8EZf_5qjzRhJYJ_?usp=sharing"
    },
    {
      id: "weebverse-time",
      name: "Weebverse Time",
      date: "2026-11-08",
      venue: "Benoa Coffe",
      city: "Cirebon",
      driveUrl: "https://drive.google.com/drive/folders/1ehGfHBx-SIp-mb_95U59rhhPH28PVNTK?usp=sharing"
    },
    {
      id: "kyujitsu-matsuri",
      name: "Kyujitsu Matsuri",
      date: "2026-11-29",
      venue: "Djoyland Haurgeulis",
      city: "Indramayu",
      driveUrl: "https://drive.google.com/drive/folders/1shcJGe3AThK7LWV60EEPtgoXlBYRpo3C?usp=sharing"
    }
  ],

  /* ---------- Main setlist ----------
     Urutan array = nomor urut. Judul Jepang ditulis apa adanya. */
  SETLIST: [
    { title: "混沌ブギ", artist: "jon-YAKITORY" },
    { title: "テトリス", artist: "柊マグネタイト" },
    { title: "オーバーライド", artist: "吉田夜世" },
    { title: "神のまにまに", artist: "れるりり feat. 初音ミク・GUMI" },
    { title: "キャットラビング", artist: "香椎モイミ feat. 可不" },
    { title: "ライアーダンス", artist: "DECO*27" },
    { title: "SPAGHETTI", artist: "LE SSERAFIM" },
    { title: "RedRed", artist: "CORTIS" },
    { title: "RUDE!", artist: "Hearts2Hearts" },
    { title: "Kewer Kewer", artist: "Libertaria feat. Riris Arista" },
    { title: "Bling-Bang-Bang-Born", artist: "Creepy Nuts" },
    { title: "IRIS OUT", artist: "米津玄師" },
    { title: "Gemu Fa Mi Re", artist: "Nyong Franco" },
    { title: "フィクション (Fiction)", artist: "sumika" },
    { title: "Bad Apple!!", artist: "Alstroemeria Records feat. nomico" },
    { title: "キミなんだから", artist: "Task have Fun" },
    { title: "ヘビーローテーション (Heavy Rotation)", artist: "AKB48" },
    { title: "もう恋なんてしない (Mou Koi Nante Shinai)", artist: "槇原敬之" },
    { title: "Boooooom Boooooom Bee!!", artist: "Nijigasaki School Idol" },
    { title: "Snow Halation", artist: "μ’s (Muse)" },
    { title: "Dream Believers", artist: "Hasunosora Girls’ High School Idol Club" },
    { title: "Orange Sapphire", artist: "THE iDOLM@STER" }
  ],

  /* ---------- Foto galeri ----------
     Taruh file foto di folder /assets/foto/ (lihat assets/README.txt).
     Isi width & height sesuai ukuran asli foto (mencegah layout shift).
     Field opsional: download → nama file saat diunduh. */
  PHOTOS: [
    { src: "/assets/foto/shiratsuyu-01.jpg", event: "Shiratsuyu Matsuri", caption: "Keseruan dance bareng di Famouz Cafe", width: 1024, height: 678 },
    { src: "/assets/foto/shiratsuyu-02.jpg", event: "Shiratsuyu Matsuri", caption: "Cosplayer meramaikan lantai RPD", width: 1024, height: 678 },
    { src: "/assets/foto/icosfest-01.jpg", event: "ICOSFEST VOL 3: GO BACK SCHOOL!", caption: "Peserta RPD di Surya Jatibarang", width: 1024, height: 678 },
    { src: "/assets/foto/tabehoudai-01.jpg", event: "Tabehoudai - Food & Cosplay", caption: "Momen seru bareng cosplayer di Taman Seblak", width: 1024, height: 678 },
    { src: "/assets/foto/tabehoudai-02.jpg", event: "Tabehoudai - Food & Cosplay", caption: "Energi penuh saat lagu favorit diputar", width: 1024, height: 678 },
    { src: "/assets/foto/tabehoudai-03.jpg", event: "Tabehoudai - Food & Cosplay", caption: "Barisan depan kompak ikuti koreografi", width: 1024, height: 678 },
    { src: "/assets/foto/mitakobi-01.jpg", event: "MITAKOBI", caption: "RPD meriah di SMAN 1 Haurgeulis", width: 1024, height: 678 },
    { src: "/assets/foto/mitakobi-02.jpg", event: "MITAKOBI", caption: "Aksi peserta di karpet merah MITAKOBI", width: 1024, height: 678 },
    { src: "/assets/foto/tomodachi-01.jpg", event: "TOMODACHI SAN-SHUUNEN", caption: "Perayaan tiga tahun Tomodachi di Titime Cafe", width: 1024, height: 678 },
    { src: "/assets/foto/tomodachi-02.jpg", event: "TOMODACHI SAN-SHUUNEN", caption: "Keseruan cosplayer saat sesi RPD", width: 1024, height: 678 },
    { src: "/assets/foto/weebverse-01.jpg", event: "Weebverse Time", caption: "RPD seru di Benoa Coffe", width: 1024, height: 678 },
    { src: "/assets/foto/kyujitsu-01.jpg", event: "Kyujitsu Matsuri", caption: "Semangat peserta di Djoyland Haurgeulis", width: 1024, height: 678 }
  ],

  /* ---------- Video dokumentasi YouTube ----------
     youtubeId = bagian setelah "v=" pada link YouTube.
     Contoh: https://www.youtube.com/watch?v=dQw4w9WgXcQ → "dQw4w9WgXcQ"
     Selama masih "GANTI_ID_YOUTUBE", kartu menampilkan thumbnail gradasi
     dan tombol putar dinonaktifkan. */
  VIDEOS: [
    { title: "Highlight RPD Shiratsuyu Matsuri", event: "Shiratsuyu Matsuri", youtubeId: "2O8xlAjLit8" },
    { title: "Highlight RPD ICOSFEST VOL 3", event: "ICOSFEST VOL 3: GO BACK SCHOOL!", youtubeId: "3868rdvu8iw" },
    { title: "Highlight RPD Tabehoudai", event: "Tabehoudai - Food & Cosplay", youtubeId: "fhC8aoZZ3E4" },
    { title: "Highlight RPD MITAKOBI", event: "MITAKOBI", youtubeId: "91jyjS-eZb4" },
    { title: "Highlight RPD TOMODACHI SAN-SHUUNEN", event: "TOMODACHI SAN-SHUUNEN", youtubeId: "AaRbHa7STns" },
    { title: "Highlight RPD Weebverse Time", event: "Weebverse Time", youtubeId: "GANTI_ID_YOUTUBE" },
    { title: "Highlight RPD Kyujitsu Matsuri", event: "Kyujitsu Matsuri", youtubeId: "9vQP8mCswUw" }
  ]
};
