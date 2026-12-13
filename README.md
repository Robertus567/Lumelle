# Lumelle: studio digital untuk UMKM handmade

> Techcomfest 2027 · Web App Development · **Subtema 2: Economy & Digital Empowerment (SDG 8)**
> "Digitalisasi UMKM dan sektor kreatif melalui aplikasi web untuk memperluas akses pasar,
> meningkatkan efisiensi operasional, dan mendorong pertumbuhan ekonomi lokal yang inklusif."

Lumelle **bukan marketplace**. Tidak ada pembayaran di dalam aplikasi dan tidak ada potongan.
Lumelle adalah ruang kerja untuk **UMKM handmade**: usaha kerajinan tangan rumahan seperti rajut dan
crochet, sulam, makrame, batik tulis, lilin aroma, sabun, kerajinan kayu, gerabah, hingga aksesori
manik-manik. Di sana pemilik dan timnya mencatat pesanan,
menghitung harga yang adil, memantau bahan dan uang, membagi pekerjaan, lalu menerbitkan website
toko sendiri. Pembeli menghubungi toko langsung lewat WhatsApp atau formulir pesanan.

## Coba tanpa daftar

Di Beranda ada **ruang kerja 3D interaktif**. Klik benda mana saja (papan gabus, rak karya, celengan…),
lalu tekan **Coba**. Setiap pengunjung mendapat **salinan toko contoh sendiri** ("ruang coba"),
jadi bebas menambah, mengubah, dan menghapus tanpa mengganggu pengunjung lain. Ada penanda
"Mode coba" dengan tombol **Kembali ke Beranda**. Ruang coba dihapus otomatis setelah 2 hari.
Bisa juga mencoba **sebagai karyawan** untuk melihat fitur yang digembok.

## Fitur dan hubungannya dengan subtema

| Tujuan subtema | Fitur di Lumelle |
| --- | --- |
| **Memperluas akses pasar** | Editor website toko layar penuh: 14 jenis widget, seret-lepas dari sidebar atau langsung di kanvas, ketik langsung di halaman, pratinjau laptop/tablet/HP, urungkan/ulangi, simpan otomatis. Terbit di `/s/nama-toko`. Formulir pesanan publik langsung masuk ke Pesanan. Halaman Jelajah berisi toko yang sudah terbit. |
| **Efisiensi operasional** | Pesanan (papan tahap + penjaga kapasitas), Produk (kategori buatan sendiri), Harga Adil (bahan + waktu + upah + untung → harga jual), Persediaan bahan & alat (satuan buatan sendiri, beli/kulakan otomatis tercatat di Keuangan), Keuangan (filter 3 hari, 7 hari, bulan ini, 1 bulan, 1 tahun, atau rentang tanggal; grafik dan tabel). |
| **Ekonomi lokal yang inklusif** | Tim & Tugas: pemilik membagi pesanan ke karyawan, karyawan menandai mulai/selesai, ada rekap hasil kerja dan nilainya per orang. Kelola Pengguna: akun karyawan dengan username & kata sandi, hak akses per fitur (21 izin). Mode Mudah (huruf besar), efek suara, bisa di HP. |

### Hak akses

Pemilik toko bisa membuka semua fitur. Karyawan hanya melihat fitur yang dicentang pemilik:
fitur lain **tidak muncul di menu** dan **bendanya digembok** di ruang 3D. Pemeriksaan dilakukan
di server (halaman dan setiap aksi), dan angka uang/modal disembunyikan dari karyawan yang tidak
punya izin.

### Peran AI (Gemini, hemat token)

| Fitur | Masukan | Cara menghemat |
| --- | --- | --- |
| Foto karya → nama, kategori, deskripsi, warna | 1 foto | foto diperkecil di browser, resolusi media rendah, output JSON |
| Cerita bahan → baris Harga Adil | teks | output JSON terstruktur, batas token |
| Chat pembeli → pesanan baru | teks | output JSON, batas token |
| Tulis profil toko untuk website | jawaban singkat | batas token |
| Saran mingguan (khusus pemilik) | angka ringkasan, bukan data mentah | cache mingguan |
| Asisten FAQ di halaman publik | pertanyaan pengunjung | basis pengetahuan ringkas, cache, kuota per pengunjung & harian |

Semua jawaban AI disimpan di cache (`sha256` dari permintaan), ada kuota harian, dan model cadangan.
Jika AI tidak tersedia atau kuota habis, aplikasi tetap menjawab dengan **pembaca lokal**
(asisten FAQ mencocokkan pertanyaan dengan basis pengetahuan dan menjawab dengan kalimat biasa),
tidak pernah menampilkan pesan galat mentah. API key hanya dipakai di server.

### Tampilan 2D dan 3D

Ruang kerja 3D memenuhi layar. Mode **Lihat semua** menampilkan seluruh ruangan; klik benda,
kamera mendekat, lalu tekan **Buka** untuk membuka panel fiturnya. Mode **Jalan**: tombol
W A S D / panah dan seret mouse di laptop, tombol arah di HP. Tampilan 2D tersedia untuk
perangkat yang tidak mendukung WebGL atau bagi yang lebih suka tampilan biasa.

Di mode jalan ada **kamar tidur, kamar mandi, dan dapur** yang bisa dimasuki; semua fitur tetap
berada di ruang tamu, dan mode Lihat semua tetap fokus ke ruang tamu. Pintu **Pergi ke tokomu**
membawa kamera terbang dari rumah, melewati perumahan, ruko, sekolah, masjid, dan pusat kota,
sampai ke mall **Plaza Kriya** (lengkap dengan efek suara perjalanan), lalu pulang lagi.

### Suara dan musik

Efek suara disintesis langsung dengan Web Audio (tanpa file audio). Saat masuk ruang kerja,
diputar **musik lofi orisinal** yang dikarang oleh kode (`lib/client/music.ts`): progresi akor, bas, drum, melodi pentatonik, dan desis piringan hitam
dibangkitkan dari osilator dan derau, jadi tidak ada lagu, sampel, atau musik AI milik pihak lain.
Musik dan efek suara masing-masing bisa dimatikan dari tombol di bilah atas.

### Karakter, adegan masuk, dan mode jalan orang ketiga

Setiap kali ruang kerja 3D dibuka, karakter pemilik toko (desain orisinal Lumelle: perajin perempuan
berkepang dua dengan kupluk rajut, hoodie, rok, dan ransel berisi gulungan benang) membuka pintu depan, masuk ke ruang kerja, lalu melambai
sebelum kamera naik ke tampilan semua benda. Adegan bisa dilewati dengan tombol **Lewati**, Esc, atau
Enter, dan tidak diputar bila perangkat meminta gerakan dikurangi. Di **Mode jalan**, kamera berada di
belakang bahu karakter (orang ketiga): WASD/panah atau tombol arah di HP untuk berjalan, seret layar
untuk memutar kamera. Kamera otomatis mendekat saat menempel dinding agar tidak menembus tembok.
Tombol **Orang ketiga / POV** (atau tombol **V**) mengganti ke sudut pandang mata sendiri (orang pertama).

### Mode siang, malam, waktu nyata, dan mode Natal

Tombol ☀️/🌙/🕒 berganti urutan **Siang → Malam → Waktu nyata** untuk dunia 3D (ruang kerja,
jendela, kota, perjalanan, mall). Malam: langit berbintang, jendela dan lampu jalan menyala.
**Waktu nyata**: langit mengikuti jam perangkat, termasuk fajar dan senja yang jingga, lalu lampu
menyala sendiri saat gelap. Ada gambar jam analog (warna wajahnya ikut langit) beserta jam digital
dan keterangan Pagi/Siang/Sore/Senja/Malam. Langit dihitung ulang tiap 2 menit saja agar ringan.
Untuk presentasi, jam bisa dipaksa lewat alamat, misalnya `/studio?jam=17.8` untuk senja. Tombol 🎄 menyalakan **mode Natal**: pohon Natal
dengan kado, untaian lampu berkedip, karangan bunga di pintu, topi Santa untuk Kiko, salju turun di
ruang kerja, kota, dan mall, serta **musik jazz Natal**: melodi "Jingle Bells" (karya domain publik,
1857) yang diaransemen swing dan dimainkan oleh kode sendiri (vibrafon, bas berjalan, piano,
drum brush, lonceng kereta salju). Semuanya ringan: dekorasi memakai instancing, salju satu draw call.

### Objek 3D di halaman profil

Setiap halaman profil punya objek 3D interaktif yang ringan dan hanya dimuat saat terlihat:
ruang kerja 3D di Beranda, meja putar karya handmade di Tentang (seret untuk memutar, ketuk
karyanya), tanda tanya 3D di FAQ, mall dan etalase toko di Jelajah, serta logo rantai simpul 3D
di halaman Masuk dan Daftar. Semua model dibuat dari bentuk dasar three.js oleh kode sendiri.

## Identitas visual

Logo Lumelle adalah huruf **L dari rangkaian simpul tangan**, lambang karya yang dibuat satu per satu
oleh pengrajin. Ujungnya melengkung naik menjadi **kilau cahaya**, karena "lume" berarti cahaya.
Toko contoh (Looma, Veloop, Purlie, Knotté, Mochi Yarn, Hookia) memakai karya benang supaya demo
terasa hidup, tetapi semua fitur berlaku untuk jenis kerajinan apa pun.
Palet "Mulberry & Marigold" (berry, rose, marigold, teal, iris, sky) dengan huruf Gloock dan Figtree.
Semua ilustrasi produk, ruang 3D, dan template website dibuat sendiri, tanpa aset pihak ketiga.

## Teknologi

Next.js 16 (App Router, Server Actions) · React 19 · TypeScript · Tailwind CSS 4 ·
Postgres (`postgres`, mis. Neon) atau PGlite untuk lokal · jose + bcryptjs (sesi cookie httpOnly) ·
three.js / @react-three/fiber / drei · dnd-kit · motion · zod · lucide-react · Fontsource.

## Menjalankan di komputer

```bash
npm install
cp .env.example .env.local   # isi AUTH_SECRET; GEMINI_API_KEY opsional
npm run dev
```

Tanpa `DATABASE_URL`, data disimpan di PGlite (`.data/pglite`) dan data demo diisi otomatis.
Akun demo bersama: `demo@lumelle.id` / `lumelle123` (karyawan: `sari.looma` / `lumelle123`).

## Deploy ke Vercel

1. Import repo ini di Vercel. Setiap `git push` ke branch utama otomatis ter-deploy.
2. Hubungkan Postgres (mis. Neon) sehingga `DATABASE_URL` terisi.
3. Environment Variables:
   - `AUTH_SECRET`: string acak panjang (`openssl rand -base64 32`)
   - `GEMINI_API_KEY`: dari Google AI Studio (opsional)
   - `AI_DAILY_LIMIT`: kuota AI per toko per hari (bawaan `25`)
   - `FAQ_DAILY_LIMIT`: kuota asisten FAQ publik per hari (bawaan `400`)
   - `SEED_DEMO=false` jika tidak ingin akun demo bersama
4. Tabel dibuat dan diperbarui otomatis saat pertama kali diakses.

## Keamanan data

Kata sandi di-hash dengan bcrypt; sesi memakai JWT di cookie httpOnly; setiap halaman dan aksi
memeriksa toko dan hak akses di server; formulir publik memakai honeypot dan pembatas laju;
ruang coba terpisah per pengunjung; `GEMINI_API_KEY` tidak pernah dikirim ke browser;
file `.env` tidak ikut ke repo.
