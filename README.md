# Lumelle: studio digital untuk UMKM handmade

> Techcomfest 2027 · Web Application · **Subtema 2: Driving Local Economic Growth through Web Innovation (SDG 8)**
> Digitalisasi UMKM dan sektor kreatif melalui aplikasi web untuk memperluas akses pasar,
> meningkatkan efisiensi operasional, dan mendorong pertumbuhan ekonomi lokal yang inklusif.

| | |
| --- | --- |
| **Aplikasi (hosting)** | https://lumelle-studio.vercel.app |
| **Repositori** | https://github.com/Robertus567/Lumelle |
| **Proposal** | [docs/Proposal-Lumelle.pdf](docs/Proposal-Lumelle.pdf) ([.docx](docs/Proposal-Lumelle.docx)) |
| **Poster** | [docs/poster/Poster-Lumelle.pdf](docs/poster/Poster-Lumelle.pdf) ([.png](docs/poster/Poster-Lumelle.png)) |
| **Akun demo** | pemilik `demo@lumelle.id` / `lumelle123` · karyawan `sari.looma` / `lumelle123` |

![Beranda Lumelle](docs/screenshots/01-beranda.png)

## Daftar isi

1. [Apa itu Lumelle](#apa-itu-lumelle)
2. [Coba tanpa daftar](#coba-tanpa-daftar)
3. [Fitur dan hubungannya dengan subtema](#fitur-dan-hubungannya-dengan-subtema)
4. [Penjelasan fitur](#penjelasan-fitur)
5. [Hak akses (21 izin)](#hak-akses-21-izin)
6. [Peran AI dan Mode Hemat](#peran-ai-dan-mode-hemat)
7. [Arsitektur](#arsitektur)
8. [Diagram](#diagram)
9. [Struktur folder](#struktur-folder)
10. [Teknologi dan alasan memilih Next.js](#teknologi-dan-alasan-memilih-nextjs)
11. [Menjalankan di komputer](#menjalankan-di-komputer)
12. [Deploy ke Vercel](#deploy-ke-vercel)
13. [Pengujian](#pengujian)
14. [Keamanan data](#keamanan-data)
15. [Tampilan, 3D, suara, dan identitas visual](#tampilan-3d-suara-dan-identitas-visual)
16. [Tim](#tim)

## Apa itu Lumelle

Lumelle **bukan marketplace**. Tidak ada pembayaran di dalam aplikasi dan tidak ada potongan komisi.
Lumelle adalah ruang kerja untuk **UMKM handmade**: usaha kerajinan tangan rumahan seperti rajut dan
crochet, sulam, makrame, batik tulis, lilin aroma, sabun, kerajinan kayu, gerabah, hingga aksesori
manik-manik. Pemilik dan timnya mencatat pesanan, menghitung harga yang adil, memantau bahan dan uang,
membagi pekerjaan, lalu menerbitkan website toko sendiri. Pembeli menghubungi toko langsung lewat
WhatsApp atau formulir pesanan di website toko.

Masalah yang dijawab:

| Masalah di lapangan | Jawaban Lumelle |
| --- | --- |
| Pesanan tercecer di chat dan catatan | Pesanan dengan 4 tahap, tenggat, dan penjaga kapasitas |
| Harga ditebak, upah kerja tangan tidak dihitung | Harga Adil: HPP dari bahan, jam kerja, upah, biaya kecil lain, untung |
| Bahan habis tanpa disadari | Persediaan, resep bahan per produk, stok terpotong otomatis |
| Uang usaha tercampur | Keuangan yang terisi otomatis dari pesanan lunas dan kulakan |
| Pembagian kerja hanya lisan | Tim & Tugas dengan tenggat, foto bukti, notifikasi |
| Belum punya toko online sendiri | Editor website seret dan lepas, terbit di `/s/nama-toko` |

## Coba tanpa daftar

Di Beranda ada **ruang kerja 3D interaktif**. Klik benda mana saja (papan gabus, rak karya, celengan…),
lalu tekan **Coba**. Setiap pengunjung mendapat **salinan toko contoh sendiri** ("ruang coba"),
jadi bebas menambah, mengubah, dan menghapus tanpa mengganggu pengunjung lain. Ada penanda
"Mode coba" dengan tombol **Kembali ke Beranda**. Ruang coba dihapus otomatis setelah 2 hari.
Bisa juga **Coba sebagai karyawan** untuk melihat fitur yang digembok. Toko contoh diisi sesuai
bahasa yang sedang dipilih (Indonesia atau Inggris).

## Fitur dan hubungannya dengan subtema

| Tujuan subtema | Fitur di Lumelle |
| --- | --- |
| **Memperluas akses pasar** | Editor website toko layar penuh: 14 jenis widget, hingga 12 halaman, menu atas yang bisa diatur, salin bagian dari halaman lain, ketik langsung di kanvas, pratinjau laptop/tablet/HP, urungkan/ulangi, simpan otomatis. Terbit di `/s/nama-toko`. Formulir pesanan publik (1 sampai 10 barang) langsung masuk ke Pesanan. Jelajah (Plaza Kriya) berisi toko yang sudah terbit. |
| **Efisiensi operasional** | Pesanan (papan tahap + penjaga kapasitas), Produk (kategori sendiri, resep bahan), Harga Adil, Persediaan (satuan sendiri, kulakan otomatis jadi pengeluaran), Keuangan (filter 3 hari sampai 1 tahun atau tanggal sendiri; grafik dan tabel), 6 fitur AI hemat. |
| **Ekonomi lokal yang inklusif** | Tim & Tugas: pesanan baru otomatis jadi tugas pemilik, dibagi ke karyawan dengan jumlah, tanggal, dan jam tenggat, foto bukti selesai, alih tugas, rekap hasil kerja per orang, notifikasi pribadi. Kelola Pengguna dengan 21 izin. Mode Mudah (huruf besar), dua bahasa, bisa di HP. |

## Penjelasan fitur

### Ringkasan
Halaman pertama Studio: pesanan aktif, antrian kerja dibanding kapasitas jam per minggu, sisa bersih 30 hari,
persediaan menipis, tugas yang belum selesai, dan saran mingguan AI (khusus pemilik).

### Pesanan
- Empat tahap: **baru → dikerjakan → siap → selesai**. Sumber: website, chat, atau manual.
- **Baca chat**: tempel isi chat pembeli, AI (atau pembaca lokal) mengisi nama, kontak, barang, jumlah, tanggal.
- **Penjaga kapasitas** (`lib/capacity.ts`): pesanan aktif diurutkan menurut tenggat, jam kerjanya dijumlahkan,
  lalu tanggal selesai dihitung dari jam kerja per hari dan hari kerja per minggu toko. Yang melewati tenggat diberi tanda.
- Saat produk punya resep, tampil kecukupan bahan (merah bila kurang).
- **Selesai**: stok produk jadi dipakai dulu, sisanya bahan dipotong sesuai resep. Dibatalkan → stok kembali persis (dicatat di `stock_log`).
- **Lunas**: pemasukan otomatis tercatat di Keuangan dan ikut berubah bila harga atau nama pesanan diubah.

### Produk
Katalog dengan kategori sendiri, foto, warna, harga, HPP, jam kerja per buah, stok barang jadi, dan **resep bahan**.
"Dipakai per 1 produk" = jumlah bahan untuk satu buah produk; "Harga beli per satuan" = harga satu satuan bahan.
Foto karya dapat dibaca AI untuk mengisi nama, kategori, deskripsi, dan warna.

### Harga Adil
Pilih produk (bahan, jam, harga sekarang terisi dari resep) atau hitung ide baru. Semua hitungan dikerjakan kode (`lib/pricing.ts`):

| Komponen | Rumus |
| --- | --- |
| Bahan per buah | total harga bahan ÷ jumlah produk jadi |
| Upah per buah | jam kerja × upah per jam |
| Biaya kecil lain | (bahan + upah) × persen (bawaan 5%) |
| **HPP** | bahan + upah + biaya kecil lain |
| Pembulatan | Rp5.000 bila HPP > Rp100.000 · Rp1.000 bila > Rp20.000 · Rp500 bila > Rp5.000 · selain itu Rp100 |
| **Eceran** | HPP × (1 + untung%), dibulatkan ke atas |
| **Grosir/titip** | HPP × (1 + untung%/2), dibulatkan ke atas, tidak pernah melebihi eceran |
| Status | rugi (di bawah HPP) · tipis (selisih < 10% HPP) · sehat |

Contoh: bahan Rp55.500, 7 jam × Rp20.000 = Rp140.000, biaya lain 5% = Rp9.775 → HPP Rp205.275.
Untung 20% → Rp246.330 → **Rp250.000**. Grosir (10%) → Rp225.802,50 → **Rp230.000**.

### Persediaan
Bahan dan alat dengan satuan sendiri, batas minimum (tanda "hampir habis"), harga per satuan.
Tombol **Beli** (kulakan) menambah stok, memperbarui harga, dan mencatat pengeluaran "Bahan & alat" di Keuangan.

### Keuangan
Uang masuk, keluar, dan sisa bersih dengan filter 3 hari terakhir, 1 minggu, bulan ini, 1 bulan, 1 tahun, atau tanggal sendiri (WIB); grafik dan tabel.

### Tim & Tugas
Pesanan baru otomatis jadi tugas pemilik dan notifikasi (kecuali pemilik sendiri yang mencatat). Pemilik atau
karyawan dengan izin `tugas.atur` membagi pesanan: orang, jumlah buah, tanggal dan jam tenggat; bisa mengalihkan tugas.
Karyawan menekan **Mulai kerjakan** (pesanan pindah ke dikerjakan) dan **Tandai selesai** (+ foto bukti). Bila semua bagian
selesai, pesanan pindah ke **siap**. Pemilik diberi tahu saat karyawan selesai. Ada rekap hasil kerja dan nilainya per orang.

### Notifikasi
Lonceng per pengguna (pemilik dan tiap karyawan punya daftar sendiri) untuk pesanan baru, tugas baru, dan tugas selesai, dalam dua bahasa.

### Website Toko
Editor layar penuh dengan 14 widget dalam 4 kelompok (Pembuka, Cerita, Jualan, Info): sampul, pengumuman, tentang, teks,
keunggulan, angka, langkah pesan, katalog, galeri, ulasan, ajakan, formulir pesan, FAQ, kontak; ditambah menu atas.
Hingga 12 halaman, simpan otomatis 1,2 detik setelah perubahan terakhir, isi dibersihkan (`sanitizeDoc`) tanpa HTML bebas.
Izin `website.terbit` diperlukan untuk menerbitkan. Website tampil di `/s/nama-toko` dan di Plaza Kriya.

### Kelola Pengguna dan Pengaturan
Pemilik membuat akun karyawan (username + kata sandi), memilih izin (izin turunan otomatis mencentang izin dasarnya),
memakai paket izin siap pakai, dan menonaktifkan akun. Pengaturan: profil toko, kontak, jam kerja per hari, hari kerja per minggu, upah per jam.

### Dua bahasa (ID / EN)
Tombol **ID/EN** di halaman publik, Studio, halaman masuk/daftar, editor, dan kaki website toko. Teks ditulis berpasangan
lewat `t(id, en)`; pesan server, label izin, dan nama widget punya kamus sendiri (`lib/msg.ts`, `lib/perms.ts`, `lib/blocks-en.ts`).

## Hak akses (21 izin)

Pemilik selalu memegang semua izin. Karyawan hanya melihat fitur yang dicentang: fitur lain **tidak muncul di menu**,
**bendanya digembok** di ruang 3D, halaman ditolak bila dibuka lewat alamat, dan setiap aksi ditolak di server.
Angka uang/modal tidak dikirim ke karyawan yang tidak berhak.

| Fitur | Izin |
| --- | --- |
| Pesanan | `pesanan.lihat`, `pesanan.kelola`, `pesanan.bayar`, `pesanan.hapus` |
| Produk | `produk.lihat`, `produk.kelola`, `produk.hapus`, `produk.modal` |
| Harga Adil | `harga.pakai`, `harga.terapkan` |
| Persediaan | `persediaan.lihat`, `persediaan.pakai`, `persediaan.kelola`, `persediaan.kulakan` |
| Keuangan | `keuangan.lihat`, `keuangan.catat` |
| Website Toko | `website.ubah`, `website.terbit` |
| Tim & Tugas | `tugas.daftar`, `tugas.atur` |
| Pengaturan | `pengaturan.toko` |

Kelola Pengguna dan saran mingguan AI hanya untuk pemilik.

## Peran AI dan Mode Hemat

| Fitur | Masukan | Mode Hemat (tanpa AI) |
| --- | --- | --- |
| Foto karya → nama, kategori, deskripsi, warna | 1 foto (diperkecil ke 768 px di browser) | isi sendiri |
| Cerita bahan → baris Harga Adil | teks | `parseCostText` (lib/parse.ts) |
| Chat pembeli → pesanan baru | teks | `parseOrderText` (lib/parse.ts) |
| Tulis profil toko untuk website | jawaban singkat | teks dari template |
| Saran mingguan (khusus pemilik) | angka ringkasan, bukan data pembeli | saran dari aturan |
| Asisten FAQ publik | pertanyaan pengunjung | pencocokan basis pengetahuan (lib/kb.ts) |

Urutan di `askGemini` (`lib/gemini.ts`): kunci API ada? → cache (`sha256`) → kuota harian per toko (`AI_DAILY_LIMIT`, bawaan 25)
→ daftar model ringan dengan cadangan (keluaran JSON terstruktur, thinking dimatikan) → bila semua gagal, Mode Hemat.
Asisten FAQ punya kuota 30 pertanyaan per pengunjung dan `FAQ_DAILY_LIMIT` (bawaan 400) per hari.
Sumber jawaban selalu ditandai (AI / cache / hemat) dan pengguna tidak pernah melihat galat mentah. API key hanya dipakai di server.

## Arsitektur

![Arsitektur](docs/diagrams/01-arsitektur.png)

```mermaid
flowchart LR
  B[Browser<br/>React 19 · three.js · Web Audio] -- HTTPS --> S[Next.js 16 di Vercel<br/>Server Components + Server Actions]
  S --> G{guard / requirePage<br/>sesi JWT + 21 izin}
  G --> L[Logika murni<br/>pricing · capacity · workflow]
  G --> DB[(PostgreSQL Neon<br/>14 tabel)]
  G --> AI[askGemini<br/>cache · kuota · model cadangan]
  AI -- opsional --> GM[Google Gemini API]
  AI -- gagal --> H[Mode Hemat<br/>parse.ts · kb.ts]
```

Frontend dan backend ada di **satu proyek Next.js** (satu repositori). Tanpa `DATABASE_URL`, adapter di `lib/db.ts`
memakai PGlite sehingga aplikasi bisa jalan lokal tanpa server basis data.

## Diagram

Semua diagram dibuat dari kode aplikasi ini (sumber Graphviz `.dot` ada di [docs/diagrams](docs/diagrams)).

| Diagram | Berkas |
| --- | --- |
| Use case | ![Use case](docs/diagrams/02-usecase.png) |
| ERD | ![ERD](docs/diagrams/03-erd.png) |
| Activity: pesanan | ![Pesanan](docs/diagrams/04-activity-pesanan.png) |
| Activity: Harga Adil | ![Harga Adil](docs/diagrams/05-activity-harga.png) |
| Activity: website | ![Website](docs/diagrams/06-activity-website.png) |
| Activity: AI & Mode Hemat | ![AI](docs/diagrams/07-activity-ai.png) |
| Design pattern | ![Design pattern](docs/diagrams/08-design-pattern.png) |

### Basis data (14 tabel)

`users`, `shops`, `members`, `products`, `product_materials`, `materials`, `orders`, `tasks`, `transactions`,
`notifications`, `images`, `shop_options`, `ai_usage`, `ai_cache` (+ `lumelle_meta` untuk versi skema).
Skema ada di `lib/schema.ts` dan dibuat/diperbarui otomatis saat aplikasi pertama kali diakses.

### Design pattern

| Pola | Letak | Kegunaan |
| --- | --- | --- |
| Adapter + Singleton | `lib/db.ts` | satu antarmuka query untuk postgres.js dan PGlite, koneksi disimpan sekali di `globalThis` |
| Facade | `lib/gemini.ts` | `askGemini` menyembunyikan kunci, cache, kuota, model, skema |
| Chain of Responsibility | `lib/gemini.ts`, `lib/actions/ai.ts` | model berikutnya bila gagal, lalu Mode Hemat |
| Proxy / Guard | `lib/auth.ts`, `lib/perms.ts` | `guard()`, `requirePage()`, `can()` |
| Registry + Factory | `lib/blocks.ts` | `BLOCK_DEFS`, `makeBlock`, `sanitizeDoc`; satu `SiteRenderer` untuk editor, pratinjau, dan website publik |
| Provider | `components/common/Lang.tsx`, `components/studio/access.tsx` | bahasa dan izin lewat React Context |
| Observer | `lib/workflow.ts` | `onNewOrders`, `syncOwnerTask`, `notify` |
| Fungsi murni | `lib/pricing.ts`, `lib/capacity.ts` | hitungan yang mudah diuji |

## Struktur folder

```
app/                    halaman (App Router)
  page.tsx              Beranda + ruang kerja 3D
  tentang/ faq/ jelajah/ masuk/ daftar/
  studio/               Ringkasan + fitur: pesanan, produk, harga, persediaan,
                        keuangan, website, tugas, pengguna, pengaturan
  editor/               editor website layar penuh
  s/[slug]/             website toko publik ([page], produk)
components/
  studio/               StudioShell, Notifications, pages/*, room/ (3D)
  editor/  site/        SiteEditor, ListEditors, SiteRenderer, OrderForm
  public/  world/       halaman publik, kota, mall Plaza Kriya
  auth/ common/ ui/     formulir masuk/daftar, bahasa, suara, komponen dasar
lib/
  actions/              Server Actions: auth, studio, team, ai, public, faq, mall
  db.ts schema.ts       koneksi (Postgres/PGlite) dan skema
  auth.ts perms.ts      sesi JWT, guard, 21 izin
  pricing.ts            rumus Harga Adil
  capacity.ts           penjaga kapasitas
  workflow.ts           tugas otomatis dan notifikasi
  gemini.ts             pembungkus AI
  parse.ts kb.ts        pembaca lokal Mode Hemat
  blocks.ts             daftar widget website
  i18n*.ts msg.ts       dua bahasa
  seed.ts               data demo (ID/EN)
docs/                   proposal, poster, diagram, gambar layar
```

## Teknologi dan alasan memilih Next.js

Next.js 16 (App Router, Server Components, Server Actions) · React 19 · TypeScript · Tailwind CSS 4 ·
PostgreSQL (`postgres`, Neon) atau PGlite lokal · jose + bcryptjs · zod · three.js / @react-three/fiber / drei ·
dnd-kit · motion · lucide-react · simple-icons · Fontsource · Web Audio API · Vercel.

Alasan Next.js:
1. **Satu proyek frontend + backend** dalam TypeScript, tanpa API terpisah.
2. **Cepat di HP biasa**: halaman disusun di server, browser menerima HTML berisi data.
3. **Aman**: izin, kunci API, dan hitungan uang berjalan di server.
4. **Ekosistem React**: React Three Fiber untuk 3D, dnd-kit untuk editor.
5. **Hosting langsung di Vercel**: setiap push ke `main` otomatis ter-deploy dengan HTTPS.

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

## Pengujian

- `npx tsc --noEmit` dan `npm run build` tanpa galat.
- Skenario kotak hitam dijalankan otomatis di browser (Playwright): formulir website 2 barang → pesanan terkelompok,
  tugas pemilik, notifikasi; bagi tugas, mulai, selesai, alih tugas; buat akun karyawan + izin tersimpan;
  matriks izin (menu, halaman, tombol, harga/HPP tersembunyi); akun nonaktif ditolak; website multi halaman;
  semua halaman dan dialog diperiksa dalam bahasa Indonesia dan Inggris, juga di ukuran HP.
- Rincian hasil ada di Bab V proposal.

## Keamanan data

Kata sandi di-hash dengan bcrypt; sesi memakai JWT di cookie httpOnly; setiap halaman dan aksi
memeriksa toko dan hak akses di server; formulir publik memakai validasi zod, honeypot, dan pembatas laju
(5 kiriman per 10 menit per IP); isi website dibersihkan sebelum disimpan; ruang coba terpisah per pengunjung;
`GEMINI_API_KEY` tidak pernah dikirim ke browser; file `.env` tidak ikut ke repo.

## Tampilan, 3D, suara, dan identitas visual

| | |
| --- | --- |
| ![Pesanan](docs/screenshots/03-pesanan.png) | ![Harga Adil](docs/screenshots/05-harga-adil.png) |
| ![Tim & Tugas](docs/screenshots/08-tim-tugas.png) | ![Editor website](docs/screenshots/10-editor-website.png) |
| ![Ruang kerja 3D](docs/screenshots/11-ruang-kerja-3d.png) | ![Website toko](docs/screenshots/12-website-toko.png) |

Gambar layar lain ada di [docs/screenshots](docs/screenshots).

### Tampilan 2D dan 3D

Ruang kerja 3D memenuhi layar. Mode **Lihat semua** menampilkan seluruh ruangan; klik benda,
kamera mendekat, lalu tekan **Buka** untuk membuka panel fiturnya. Mode **Jalan**: tombol
W A S D / panah dan seret mouse di laptop, tombol arah di HP. Tampilan 2D tersedia untuk
perangkat yang tidak mendukung WebGL atau bagi yang lebih suka tampilan biasa.

Di mode jalan ada **kamar tidur, kamar mandi, dan dapur** yang bisa dimasuki; semua fitur tetap
berada di ruang tamu. Pintu **Pergi ke tokomu** membawa kamera terbang dari rumah, melewati perumahan,
ruko, sekolah, masjid, dan pusat kota, sampai ke mall **Plaza Kriya**, lalu pulang lagi.

### Karakter dan mode orang ketiga

Setiap kali ruang kerja 3D dibuka, karakter pemilik toko (desain orisinal Lumelle: perajin perempuan
berkepang dua dengan kupluk rajut, hoodie, rok, dan ransel berisi gulungan benang) masuk dan melambai
sebelum kamera naik ke tampilan semua benda. Adegan bisa dilewati (**Lewati**, Esc, Enter) dan tidak diputar
bila perangkat meminta gerakan dikurangi. Di **Mode jalan** kamera berada di belakang bahu karakter; tombol
**Orang ketiga / POV** (atau **V**) mengganti ke sudut pandang mata sendiri. Karakter bisa berbaring di ranjang.

### Mode siang, malam, waktu nyata, dan Natal

Tombol ☀️/🌙/🕒 berganti **Siang → Malam → Waktu nyata** untuk dunia 3D. Waktu nyata mengikuti jam perangkat
(fajar dan senja jingga, lampu menyala sendiri saat gelap). Untuk presentasi, jam bisa dipaksa lewat alamat,
misalnya `/studio?jam=17.8`. Tombol 🎄 menyalakan **mode Natal**: pohon Natal, lampu berkedip, salju, dan
aransemen jazz "Jingle Bells" (domain publik, 1857) yang dimainkan oleh kode sendiri.

### Suara dan musik

Efek suara disintesis langsung dengan Web Audio (tanpa file audio). Di ruang kerja diputar **musik lofi orisinal**
yang dikarang oleh kode (`lib/client/music.ts`). Musik dan efek suara masing-masing bisa dimatikan.

### Objek 3D di halaman profil

Ruang kerja 3D di Beranda, meja putar karya di Tentang, tanda tanya 3D di FAQ, mall dan etalase di Jelajah,
logo rantai simpul 3D di Masuk dan Daftar. Semua dimuat hanya saat terlihat dan dibuat dari bentuk dasar three.js.

### Identitas visual

Logo Lumelle adalah huruf **L dari rangkaian simpul tangan** dengan ujung berkilau ("lume" berarti cahaya).
Palet "Mulberry & Marigold" (berry, rose, marigold, teal, iris, sky) dengan huruf Gloock dan Figtree.
Toko contoh (Looma, Veloop, Purlie, Knotté, Mochi Yarn, Hookia) adalah data rekaan. Semua ilustrasi produk,
ruang 3D, dan template website dibuat sendiri, tanpa aset pihak ketiga.

## Tim

**Tim Marco Mau Menang** · Universitas Katolik Widya Mandala Surabaya

| Nama | NRP |
| --- | --- |
| Jap Robertus Kurniawan Setiabudi | 5803024004 |
| Netanya Caren Hillary | 5803024002 |
| Rafael Julio Suseno | 5803024012 |
