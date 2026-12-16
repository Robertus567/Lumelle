/**
 * Basis pengetahuan Lumelle: dipakai halaman FAQ, asisten FAQ (AI), dan jawaban cadangan saat AI tidak tersedia.
 * Isi harus sesuai dengan fitur yang benar-benar ada di aplikasi.
 */
import { FAQ_EN, tokensEn } from "./kb-en";

export type Faq = { id: string; cat: FaqCat; q: string; a: string; keys: string[] };
export type FaqCat = "Mengenal Lumelle" | "Mulai memakai" | "Pesanan & tim" | "Produk & harga" | "Stok & keuangan" | "Website toko" | "Asisten AI" | "Ruang kerja 3D" | "Akun & keamanan";

export const FAQ_CATS: FaqCat[] = ["Mengenal Lumelle", "Mulai memakai", "Pesanan & tim", "Produk & harga", "Stok & keuangan", "Website toko", "Asisten AI", "Ruang kerja 3D", "Akun & keamanan"];

export const FAQS: Faq[] = [
  // Mengenal Lumelle
  {
    id: "apa",
    cat: "Mengenal Lumelle",
    q: "Lumelle itu aplikasi apa?",
    a: "Lumelle adalah ruang kerja online untuk UMKM handmade rumahan, seperti rajut, sulam, makrame, lilin aroma, sabun, atau kerajinan kayu. Di satu tempat kamu bisa mencatat pesanan, menyimpan katalog produk, menghitung harga jual yang adil, memantau stok bahan dan alat, mencatat uang masuk-keluar, membagi pekerjaan ke tim, dan membuat website toko sendiri.",
    keys: ["apa", "aplikasi", "lumelle", "itu", "fungsi", "kegunaan", "tentang"],
  },
  {
    id: "untuk-siapa",
    cat: "Mengenal Lumelle",
    q: "Lumelle cocok untuk siapa?",
    a: "Untuk pengrajin produk handmade (rajut, jahit, sulam, lilin, sabun, kayu, gerabah, manik-manik, dan sejenisnya) yang berjualan dari rumah, baik sendirian maupun bersama beberapa karyawan. Tampilannya dibuat sederhana, ada Mode Mudah dengan huruf lebih besar, jadi tetap nyaman untuk yang belum terbiasa dengan aplikasi.",
    keys: ["cocok", "siapa", "pengrajin", "umkm", "pemula", "ibu", "rumahan"],
  },
  {
    id: "marketplace",
    cat: "Mengenal Lumelle",
    q: "Apakah Lumelle marketplace? Ada potongan penjualan?",
    a: "Bukan. Lumelle tidak memproses pembayaran dan tidak memotong hasil penjualanmu. Pembeli memesan lewat website tokomu atau chat, lalu kamu atur pembayaran langsung dengan mereka seperti biasa (transfer, COD, dan lainnya).",
    keys: ["marketplace", "potongan", "komisi", "bayar", "pembayaran", "fee", "biaya", "transfer"],
  },
  {
    id: "gratis",
    cat: "Mengenal Lumelle",
    q: "Apakah Lumelle gratis?",
    a: "Ya, semua fitur bisa dipakai gratis. Fitur AI punya jatah harian supaya adil untuk semua toko. Kalau jatahnya habis, aplikasi tetap jalan dengan asisten otomatis yang lebih sederhana.",
    keys: ["gratis", "bayar", "harga", "langganan", "free", "biaya"],
  },
  // Mulai memakai
  {
    id: "daftar",
    cat: "Mulai memakai",
    q: "Bagaimana cara mulai?",
    a: "Tekan Daftar, isi nama, nama toko, email, dan kata sandi. Setelah masuk, ikuti kotak Langkah awal di Ringkasan: lengkapi kota & WhatsApp, tambah produk pertama, hitung harga adil, lalu terbitkan website. Kalau ingin melihat-lihat dulu, tekan Coba akun demo di Beranda.",
    keys: ["mulai", "daftar", "cara", "akun", "baru", "registrasi", "pertama"],
  },
  {
    id: "demo",
    cat: "Mulai memakai",
    q: "Bisakah mencoba tanpa mendaftar?",
    a: "Bisa. Di Beranda atau halaman Masuk ada tombol Coba akun demo (sebagai pemilik toko) dan Coba sebagai karyawan. Isinya contoh toko “Looma” lengkap dengan pesanan, produk, stok, dan tim, jadi kamu bisa mencoba semua fitur.",
    keys: ["demo", "coba", "tanpa", "daftar", "contoh", "test"],
  },
  {
    id: "hp",
    cat: "Mulai memakai",
    q: "Bisa dipakai di HP?",
    a: "Bisa. Lumelle berjalan di browser HP, tablet, maupun laptop tanpa perlu memasang aplikasi. Di HP, tampilan otomatis menyesuaikan layar dan ada tombol arah untuk berjalan di ruang 3D.",
    keys: ["hp", "handphone", "android", "iphone", "tablet", "mobile", "install", "aplikasi"],
  },
  {
    id: "mode-mudah",
    cat: "Mulai memakai",
    q: "Hurufnya terlalu kecil, bisa diperbesar?",
    a: "Bisa. Buka Pengaturan lalu nyalakan Mode Mudah. Huruf dan tombol jadi lebih besar di seluruh studio. Di sana juga ada pilihan untuk mematikan efek suara.",
    keys: ["huruf", "kecil", "besar", "mode", "mudah", "tulisan", "mata", "suara"],
  },
  // Pesanan & tim
  {
    id: "pesanan",
    cat: "Pesanan & tim",
    q: "Bagaimana cara mencatat pesanan?",
    a: "Buka menu Pesanan lalu tekan Pesanan baru. Kamu juga bisa menempel chat WhatsApp dari pembeli di Baca dari chat, lalu AI merapikannya jadi kartu pesanan. Pesanan dari formulir di website toko masuk otomatis. Setiap pesanan punya 4 tahap: Baru, Dikerjakan, Siap kirim, Selesai. Pesanan baru juga otomatis masuk ke Tugasku milik pemilik toko dan memunculkan notifikasi di ikon lonceng.",
    keys: ["pesanan", "order", "catat", "chat", "whatsapp", "wa", "tahap", "status"],
  },
  {
    id: "kapasitas",
    cat: "Pesanan & tim",
    q: "Bagaimana Lumelle tahu pesanan bisa selesai tepat waktu?",
    a: "Dari jam kerja yang kamu isi di Pengaturan (jam per hari dan hari per minggu) dan perkiraan lama pengerjaan tiap pesanan. Lumelle menyusun antrean dari tenggat terdekat lalu memperkirakan tanggal selesai. Kalau ada yang berisiko terlambat, kamu diberi tanda sejak awal.",
    keys: ["tepat", "waktu", "terlambat", "tenggat", "deadline", "kapasitas", "jadwal", "selesai", "antrean"],
  },
  {
    id: "tim",
    cat: "Pesanan & tim",
    q: "Bagaimana membagi pekerjaan ke karyawan?",
    a: "Buka Tim & Tugas, tab Kelola pengerjaan. Pilih pesanan, tekan Bagi tugas, pilih orangnya, jumlah pcs, tenggat (tanggal dan jam), dan catatan. Satu pesanan boleh dibagi ke beberapa orang. Karyawan melihat tugasnya di tab Tugasku lengkap dengan tenggat dan kontak pembeli, lalu menandai Mulai dan Selesai (boleh melampirkan foto bukti). Tugas juga bisa dialihkan ke orang lain atau kembali ke pemilik. Kalau semua bagian selesai, pesanan otomatis pindah ke Siap kirim.",
    keys: ["karyawan", "tim", "bagi", "tugas", "staf", "pegawai", "assign", "kerja"],
  },
  {
    id: "rekap",
    cat: "Pesanan & tim",
    q: "Bisakah melihat hasil kerja tiap karyawan?",
    a: "Bisa. Di Tim & Tugas → Kelola pengerjaan → Rekap per orang, pilih nama karyawan untuk melihat pesanan yang sudah ia selesaikan, jumlah pcs, nilai pekerjaannya, dan persentase tepat waktu dalam 30 hari, 3 bulan, atau semua waktu.",
    keys: ["rekap", "hasil", "kinerja", "karyawan", "laporan", "upah", "gaji", "selesai"],
  },
  // Produk & harga
  {
    id: "foto",
    cat: "Produk & harga",
    q: "Apa itu isi otomatis dari foto?",
    a: "Saat menambah produk, pilih foto karyamu lalu tekan Isi otomatis. AI melihat foto dan menuliskan nama, kategori, deskripsi, warna, kata kunci, cara merawat, dan perkiraan lama pengerjaan. Kamu tinggal memeriksa, mengisi harga, lalu menyimpan.",
    keys: ["foto", "otomatis", "isi", "gambar", "produk", "deskripsi", "katalog"],
  },
  {
    id: "kategori",
    cat: "Produk & harga",
    q: "Bisakah menambah kategori produk sendiri?",
    a: "Bisa. Di kolom Kategori, buka daftarnya lalu pilih Tambah kategori baru. Kategori buatanmu tersimpan di akun toko dan muncul di semua fitur yang memakai kategori, misalnya Produk dan Harga Adil. Satuan bahan di Persediaan juga bisa ditambah dengan cara yang sama.",
    keys: ["kategori", "tambah", "sendiri", "custom", "jenis", "satuan"],
  },
  {
    id: "harga-adil",
    cat: "Produk & harga",
    q: "Bagaimana cara menghitung harga jual di Harga Adil?",
    a: "Ada 3 langkah. 1) Isi bahan yang dipakai: ketik santai seperti chat lalu tekan Baca dengan AI, atau tambah baris sendiri. 2) Isi berapa buah yang jadi dan lama pengerjaan per buah. 3) Atur upah per jam, biaya kecil lain (listrik, kemasan), dan keuntungan. Hasilnya langsung muncul: modal per buah, saran harga eceran, dan harga grosir. Simpan ke produk yang sudah ada atau jadikan produk baru.",
    keys: ["harga", "adil", "hitung", "hpp", "modal", "jual", "untung", "upah", "margin"],
  },
  {
    id: "upah",
    cat: "Produk & harga",
    q: "Kenapa upah kerja ikut dihitung?",
    a: "Karena waktu membuat karya adalah kerja. Banyak pengrajin hanya menghitung harga bahan sehingga tanpa sadar rugi tenaga. Harga Adil memasukkan upah per jam supaya harga jualmu membayar bahan sekaligus tenagamu.",
    keys: ["upah", "tenaga", "kenapa", "rugi", "gaji", "jam"],
  },
  // Stok & keuangan
  {
    id: "persediaan",
    cat: "Stok & keuangan",
    q: "Apa bedanya bahan dan alat di Persediaan?",
    a: "Bahan habis dipakai saat membuat produk (benang, kain, lilin, kemasan). Alat dipakai berulang (gunting, jarum, cetakan, kuas). Keduanya bisa diberi batas aman. Kalau stok sama atau di bawah batas itu, barang ditandai hampir habis.",
    keys: ["bahan", "alat", "persediaan", "stok", "gudang", "benang", "habis"],
  },
  {
    id: "kulakan",
    cat: "Stok & keuangan",
    q: "Kalau beli bahan, apakah harus dicatat dua kali?",
    a: "Tidak. Di Persediaan tekan Beli pada barangnya, isi jumlah dan uang yang dibayar. Stok bertambah dan pengeluarannya otomatis tercatat di Keuangan dengan kategori Bahan & alat.",
    keys: ["beli", "kulakan", "belanja", "catat", "dua", "pengeluaran"],
  },
  {
    id: "keuangan",
    cat: "Stok & keuangan",
    q: "Apa saja yang tercatat di Keuangan?",
    a: "Uang masuk dari pesanan yang ditandai lunas, pengeluaran dari kulakan bahan, dan catatan manual yang kamu tambahkan. Kamu bisa menyaring 3 hari terakhir, 1 minggu, bulan ini, 1 bulan, 1 tahun, atau tanggal pilihan sendiri. Ada grafik, tabel, ringkasan per kategori, dan perbandingan dengan periode sebelumnya.",
    keys: ["keuangan", "uang", "masuk", "keluar", "laporan", "grafik", "filter", "lunas", "untung"],
  },
  // Website toko
  {
    id: "website",
    cat: "Website toko",
    q: "Bagaimana membuat website toko?",
    a: "Buka Website Toko lalu tekan Buka editor website. Seret widget dari kiri ke halaman (Sampul, Katalog, Galeri, Formulir pesan, Tanya jawab, dan lainnya), klik teks untuk langsung mengetik, pilih tema, lalu cek tampilannya di Laptop, Tablet, dan HP. Tekan Terbitkan dan bagikan link-nya. Tidak perlu bisa coding.",
    keys: ["website", "web", "toko", "online", "buat", "editor", "halaman", "link"],
  },
  {
    id: "website-pesanan",
    cat: "Website toko",
    q: "Pembeli bisa memesan lewat website?",
    a: "Bisa. Tambahkan widget Formulir pesan. Pembeli mengisi nama, kontak, barang, jumlah, dan tanggal butuh. Pesanan langsung masuk ke menu Pesanan dengan tanda dari Website. Ada juga tombol chat WhatsApp.",
    keys: ["pembeli", "pesan", "website", "formulir", "form", "order"],
  },
  {
    id: "jelajah",
    cat: "Website toko",
    q: "Apa itu halaman Jelajah?",
    a: "Jelajah adalah daftar toko-toko yang sudah menerbitkan websitenya di Lumelle. Pembeli bisa mencari berdasarkan nama toko, kota, atau jenis karya, jadi tokomu lebih mudah ditemukan.",
    keys: ["jelajah", "cari", "toko", "direktori", "ditemukan"],
  },
  // AI
  {
    id: "ai-apa",
    cat: "Asisten AI",
    q: "AI di Lumelle bisa membantu apa saja?",
    a: "AI membantu enam hal: mengisi lembar produk dari foto, merapikan chat WhatsApp jadi kartu pesanan, membaca catatan belanja untuk Harga Adil, menulis teks sampul dan cerita toko untuk website, memberi saran mingguan dari angka tokomu, dan menjawab pertanyaan di halaman FAQ ini.",
    keys: ["ai", "bantu", "apa", "kecerdasan", "buatan", "gemini", "fitur"],
  },
  {
    id: "ai-habis",
    cat: "Asisten AI",
    q: "Bagaimana kalau AI sedang tidak tersedia atau jatahnya habis?",
    a: "Semua fitur tetap jalan. Lumelle memakai asisten otomatis sederhana sebagai cadangan, misalnya pembaca catatan belanja dan pembaca chat yang bekerja tanpa AI. Hasilnya diberi tanda supaya kamu tahu dan bisa memeriksanya.",
    keys: ["habis", "jatah", "kuota", "tidak", "error", "gagal", "ai", "limit"],
  },
  {
    id: "ai-data",
    cat: "Asisten AI",
    q: "Apakah data pembeli dikirim ke AI?",
    a: "Hanya bagian yang perlu dibaca untuk fitur yang kamu tekan, misalnya foto produk atau teks chat yang kamu tempel. Saran mingguan hanya memakai angka ringkasan toko, bukan data pembeli.",
    keys: ["data", "privasi", "aman", "pembeli", "kirim", "ai"],
  },
  // 3D
  {
    id: "3d",
    cat: "Ruang kerja 3D",
    q: "Apa itu ruang kerja 3D?",
    a: "Studio Lumelle bisa tampil sebagai ruangan 3D yang ceria. Setiap fitur adalah benda di ruangan, misalnya papan gabus untuk Pesanan, rak untuk Produk, dan lemari untuk Persediaan. Klik bendanya, kamera mendekat, lalu tekan tombol Buka untuk membuka fiturnya dengan tampilan lebar.",
    keys: ["3d", "ruang", "ruangan", "benda", "objek", "kamera"],
  },
  {
    id: "jalan",
    cat: "Ruang kerja 3D",
    q: "Bagaimana cara berjalan di ruang 3D?",
    a: "Tekan Mode jalan di pojok kanan atas. Di laptop, pakai tombol W A S D atau panah untuk berjalan dan seret mouse untuk melihat sekeliling. Di HP dan tablet, pakai tombol arah di layar dan geser layar untuk menoleh. Tekan Lihat semua untuk kembali melihat seluruh ruangan.",
    keys: ["jalan", "berjalan", "wasd", "keyboard", "tombol", "arah", "gerak", "mouse"],
  },
  {
    id: "2d",
    cat: "Ruang kerja 3D",
    q: "HP saya terasa berat, bisa tanpa 3D?",
    a: "Bisa. Tekan tombol 2D di pojok atas untuk beralih ke tampilan biasa dengan menu di samping. Pilihanmu diingat untuk kunjungan berikutnya.",
    keys: ["berat", "lambat", "lag", "2d", "tanpa", "biasa", "patah"],
  },
  {
    id: "terkunci",
    cat: "Ruang kerja 3D",
    q: "Kenapa ada benda yang bergembok?",
    a: "Benda bergembok adalah fitur yang belum dibuka untuk akunmu. Karyawan hanya bisa membuka fitur yang dicentang pemilik toko di Kelola Pengguna.",
    keys: ["gembok", "kunci", "terkunci", "akses", "tidak", "bisa", "buka"],
  },
  // Akun
  {
    id: "akun-karyawan",
    cat: "Akun & keamanan",
    q: "Bagaimana membuat akun untuk karyawan?",
    a: "Pemilik toko membuka Kelola Pengguna lalu tekan Tambah pengguna. Isi nama, username, dan kata sandi, lalu centang fitur yang boleh dibuka, misalnya hanya melihat tugas, atau juga mengatur pesanan. Ada pilihan cepat: Pengrajin, Admin pesanan, dan Wakil pemilik. Karyawan masuk lewat halaman Masuk memakai username tersebut.",
    keys: ["akun", "karyawan", "username", "pengguna", "user", "buat", "staf", "login"],
  },
  {
    id: "hak-akses",
    cat: "Akun & keamanan",
    q: "Apa saja yang bisa diatur aksesnya?",
    a: "Hampir semua: melihat atau mengelola pesanan, melihat harga dan menandai lunas, menghapus pesanan, mengelola produk dan melihat modalnya, memakai dan menyimpan Harga Adil, memakai dan membeli stok, melihat dan mencatat keuangan, mengubah dan menerbitkan website, melihat tugas sendiri atau membagi tugas, serta mengubah profil toko. Kelola Pengguna hanya untuk pemilik.",
    keys: ["akses", "izin", "hak", "atur", "centang", "permission"],
  },
  {
    id: "lupa",
    cat: "Akun & keamanan",
    q: "Bagaimana mengganti kata sandi?",
    a: "Buka Pengaturan, isi kata sandi lama dan baru (minimal 8 karakter). Kalau karyawan lupa kata sandinya, pemilik toko bisa membuat kata sandi baru dari Kelola Pengguna.",
    keys: ["kata", "sandi", "password", "lupa", "ganti", "ubah"],
  },
];

/** Ringkasan aplikasi untuk instruksi sistem asisten FAQ. */
export const APP_BRIEF = `Lumelle adalah web app gratis (bukan marketplace, tanpa pembayaran di dalam aplikasi, tanpa potongan) untuk pengrajin/UMKM handmade rumahan di Indonesia. Bisa dipakai di browser HP, tablet, dan laptop.

Menu studio:
- Ringkasan: keadaan toko hari ini (pesanan aktif, antrean kerja dalam minggu, sisa bersih 30 hari, persediaan menipis, tugasku), langkah awal untuk pemilik baru, saran mingguan AI (khusus pemilik).
- Pesanan: daftar dengan tab per tahap (Baru, Dikerjakan, Siap kirim, Selesai), cari, tandai lunas (otomatis masuk Keuangan), chat WhatsApp pembeli, perkiraan tanggal selesai dari jam kerja, "Baca dari chat" (AI merapikan chat WA jadi kartu pesanan). Pesanan dari formulir website masuk otomatis.
- Produk: katalog dengan foto (memenuhi kotak), cari & saring kategori, "Isi otomatis" dari foto (AI menulis nama, kategori, deskripsi, warna, kata kunci, lama pengerjaan), kategori bisa ditambah sendiri dan tersimpan per akun, stok, tampil/sembunyi di website, modal per buah (hanya untuk yang berhak).
- Harga Adil: 3 langkah (bahan; jumlah jadi & lama pengerjaan; upah per jam, biaya kecil lain %, untung %). Bahan bisa diketik santai lalu dibaca AI atau tanpa AI, atau diambil dari Persediaan. Hasil: modal per buah, saran harga eceran, harga grosir/titip, status dibanding harga sekarang (rugi/tipis/sehat). Simpan ke produk lama atau buat produk baru dengan kategori.
- Persediaan: bahan dan alat, satuan bisa ditambah sendiri, batas aman, tombol -/+ dan Ubah, Beli/kulakan yang otomatis jadi pengeluaran Keuangan.
- Keuangan: filter 3 hari, 1 minggu, bulan ini, 1 bulan (mengikuti kalender), 1 tahun, atau tanggal sendiri; grafik batang masuk/keluar dengan tabel; per kategori; perbandingan periode sebelumnya; catat/ubah/hapus transaksi dengan kategori.
- Website Toko: editor terpisah layar penuh. Sidebar: Widget (14 jenis: Sampul, Pengumuman, Tentang Kami, Teks Bebas, Keunggulan, Angka Toko, Proses Pembuatan, Katalog, Galeri Foto, Kata Pembeli, Ajakan, Formulir Pesan, Tanya Jawab, Kontak), Susunan (seret urutan), Ubah isi, Tema (4 tema). Seret widget ke kanvas, seret untuk mengurutkan, ketik langsung di kanvas (sinkron dengan sidebar), pratinjau Laptop/Tablet/HP, urungkan/ulangi, simpan otomatis, AI penulis sampul & cerita, Terbitkan dengan alamat /s/nama-toko. Toko terbit muncul di halaman Jelajah.
- Tim & Tugas: tab Tugasku (tugas sendiri dengan tenggat, kontak pembeli, catatan; tombol Mulai kerjakan & Tandai selesai) dan Kelola pengerjaan (pemilik atau yang diberi akses): bagi pesanan ke anggota per jumlah pcs dengan tenggat & catatan, saring pesanan, Rekap per orang (pesanan selesai, pcs, nilai pekerjaan, persen tepat waktu). Semua bagian selesai → pesanan otomatis Siap kirim.
- Kelola Pengguna (khusus pemilik): buat akun karyawan dengan username & kata sandi, centang akses per fitur (contoh pilihan cepat: Pengrajin, Admin pesanan, Wakil pemilik), nonaktifkan atau hapus akun.
- Pengaturan: akun sendiri & ganti kata sandi, Mode Mudah (huruf besar), efek suara, profil toko (nama, kota, slogan, WhatsApp, Instagram), jam kerja per hari, hari kerja per minggu, upah per jam, pemakaian AI.

Tampilan studio: Ruang 3D (setiap fitur adalah benda; klik benda → kamera mendekat → tombol Buka membuka panel lebar; fitur tanpa akses digembok) atau tampilan 2D biasa. Mode lihat semua dan Mode jalan (laptop: W A S D/panah + seret mouse; HP/tablet: tombol arah di layar). Efek suara bisa dimatikan.

Akun demo: tombol "Coba akun demo" (pemilik toko Looma) dan "Coba sebagai karyawan" di halaman Masuk. Daftar akun baru gratis di /daftar.
AI (Gemini) dipakai untuk: lembar produk dari foto, chat WA → pesanan, catatan belanja → Harga Adil, teks website, saran mingguan, asisten FAQ. Jatah harian; bila habis atau gangguan, fitur tetap jalan dengan asisten otomatis.`;

/* ---------- Pencocok sederhana (cadangan tanpa AI) ---------- */

const STOP = new Set(
  "yang dan di ke dari untuk dengan apa apakah bagaimana gimana gmn cara saya aku kamu bisa bisakah ini itu ada atau juga kalau kalo kok sih ya nya lah dong deh tidak gak nggak ga mau ingin dalam pada sudah udah belum akan lagi jadi buat bikin tolong mohon tanya".split(" ")
);
const SYN: Record<string, string> = {
  order: "pesanan",
  pesen: "pesanan",
  pesan: "pesanan",
  karyawan: "tim",
  pegawai: "tim",
  staf: "tim",
  staff: "tim",
  web: "website",
  situs: "website",
  stok: "persediaan",
  gudang: "persediaan",
  benang: "bahan",
  duit: "uang",
  pemasukan: "masuk",
  pengeluaran: "keluar",
  password: "sandi",
  pw: "sandi",
  login: "masuk",
  harganya: "harga",
  hitung: "hitung",
  gratiskah: "gratis",
  tiga: "3d",
};

export function tokens(s: string) {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .map((w) => SYN[w] ?? w)
    .filter((w) => w.length > 1 && !STOP.has(w));
}

/** Daftar FAQ dalam bahasa yang diminta (kategori tetap kunci Indonesia untuk warna & filter). */
export function faqsFor(lang: "id" | "en"): Faq[] {
  if (lang !== "en") return FAQS;
  return FAQS.map((f) => {
    const e = FAQ_EN[f.id];
    return e ? { ...f, q: e.q, a: e.a, keys: e.keys } : f;
  });
}

export function matchFaq(question: string, limit = 3, lang: "id" | "en" = "id") {
  const tok = lang === "en" ? tokensEn : tokens;
  const keyTok = (k: string) => (lang === "en" ? tokensEn(k)[0] ?? k : SYN[k] ?? k);
  const qt = tok(question);
  if (!qt.length) return [];
  return faqsFor(lang).map((f) => {
    const hay = new Set([...tok(f.q), ...f.keys.map(keyTok)]);
    const body = new Set(tok(f.a));
    let score = 0;
    for (const t of qt) {
      if (hay.has(t)) score += 3;
      else if (body.has(t)) score += 1;
      else if ([...hay].some((h) => h.length > 3 && (h.startsWith(t) || t.startsWith(h)))) score += 1.5;
    }
    return { f, score: score / Math.sqrt(qt.length) };
  })
    .filter((x) => x.score >= 1.5)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

const OPENERS = ["Begini caranya.", "Oke, aku jelaskan ya.", "Pertanyaan bagus.", "Jadi begini."];
const OPENERS_EN = ["Here's how.", "Sure, let me explain.", "Good question.", "So here's the thing."];

/** Jawaban cadangan yang tetap terdengar seperti asisten, tidak pernah berupa pesan galat. */
export function localAnswer(question: string, lang: "id" | "en" = "id"): { answer: string; related: string[] } {
  const en = lang === "en";
  const q = question.trim().toLowerCase();
  if (/^(hai|halo|hello|hi|hey|pagi|siang|sore|malam|assalamu|good (morning|afternoon|evening))/.test(q) && q.length < 25) {
    return {
      answer: en
        ? "Hi! I'm the Lumelle assistant. You can ask me anything about this app, for example how to record orders, calculate a selling price, build a shop website, or split tasks among employees."
        : "Halo! Aku asisten Lumelle. Kamu bisa bertanya apa saja soal aplikasi ini, misalnya cara mencatat pesanan, menghitung harga jual, membuat website toko, atau membagi tugas ke karyawan.",
      related: ["apa", "daftar", "website"],
    };
  }
  if (/(terima kasih|makasih|thanks|thank you|tq)/.test(q)) {
    return {
      answer: en ? "You're welcome! If anything is still confusing, just ask again. Wishing your business all the best." : "Sama-sama! Kalau ada yang masih membingungkan, tanyakan saja lagi ya. Semoga usahamu makin lancar.",
      related: [],
    };
  }
  const hits = matchFaq(question, 3, lang);
  if (!hits.length) {
    return {
      answer: en
        ? "Hmm, I couldn't find a fitting answer for that yet. In short, Lumelle helps home-based handmade SMEs manage orders, a product catalogue, fair selling prices, material stock, finances, team tasks, and a shop website. Try asking in other words, or pick one of the topics below."
        : "Hmm, aku belum menemukan jawaban yang pas untuk itu. Secara singkat, Lumelle membantu UMKM handmade rumahan mengurus pesanan, katalog produk, harga jual yang adil, stok bahan, keuangan, pembagian tugas tim, dan website toko. Coba tanyakan dengan kata lain, atau pilih salah satu topik di bawah ini.",
      related: ["apa", "pesanan", "harga-adil", "website"],
    };
  }
  const [best, ...rest] = hits;
  // Jawaban yang sudah diawali "Bisa/Ya/Tidak" tidak perlu kalimat pembuka lagi.
  const direct = en ? /^(yes|no|not|sure)\b/i.test(best.f.a) : /^(bisa|ya|tidak|tentu|benar|belum|boleh)\b/i.test(best.f.a);
  const ops = en ? OPENERS_EN : OPENERS;
  const opener = direct ? "" : ops[question.length % ops.length] + " ";
  return { answer: `${opener}${best.f.a}`, related: rest.filter((r) => r.score >= best.score * 0.6).map((r) => r.f.id) };
}
