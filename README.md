# Lumelle — studio digital untuk UMKM crochet

> Techcomfest 2027 · Web App Development · **Subtema 2: Economy & Digital Empowerment (SDG 8)**
> "Digitalisasi UMKM dan sektor kreatif melalui aplikasi web untuk memperluas akses pasar,
> meningkatkan efisiensi operasional, dan mendorong pertumbuhan ekonomi lokal yang inklusif."

Lumelle **bukan marketplace**. Tidak ada pembayaran di dalam aplikasi dan tidak ada potongan.
Lumelle adalah "ruang kerja" untuk pengrajin crochet rumahan: mengatur toko, menghitung harga
yang adil, lalu menerbitkan website toko sendiri. Pembeli menghubungi toko langsung lewat WhatsApp.

## Fitur dan hubungannya dengan subtema

| Tujuan subtema | Fitur di Lumelle |
| --- | --- |
| **Memperluas akses pasar** | Pembuat website toko drag-and-drop (8 jenis blok, 4 tema buatan sendiri), terbit di `/s/nama-toko`; formulir pesanan publik yang masuk ke papan Pesanan; tombol WhatsApp; halaman Jelajah berisi semua toko yang sudah terbit. |
| **Efisiensi operasional** | Papan Pesanan (kanban seret-lepas) dengan perkiraan kapasitas kerja dan tanggal selesai; Gudang Benang dengan peringatan stok menipis; Keuangan otomatis (pesanan lunas dan kulakan langsung tercatat); Harga Adil (bahan + upah per jam + biaya lain → saran harga eceran & grosir). |
| **Ekonomi lokal yang inklusif** | Kolektif: beberapa pengrajin menerima pesanan besar bersama, Lumelle membagi jumlah sesuai kapasitas masing-masing; Mode Mudah (huruf lebih besar, bahasa lebih sederhana) untuk pengrajin yang belum terbiasa dengan aplikasi. |

### Peran AI (Gemini, hemat token)

| Fitur | Masukan | Cara menghemat |
| --- | --- | --- |
| Baca catatan belanja → isi Harga Adil | teks | output JSON terstruktur, `thinkingBudget: 0`, batas token output |
| Foto karya → nama, deskripsi, kategori | 1 foto | foto diperkecil di browser (maks 768 px, JPEG), `mediaResolution: LOW` |
| Chat pembeli → pesanan baru | teks | output JSON, batas token |
| Tulis profil toko untuk website | teks pendek | batas token |
| Saran mingguan di Ringkasan | angka ringkasan, bukan data mentah | sekali per minggu (cache) |

Semua jawaban AI disimpan di cache (`sha256` dari permintaan), ada kuota harian per toko
(`AI_DAILY_LIMIT`), dan model cadangan jika model utama penuh. Tanpa API key, aplikasi tetap
jalan dengan **Mode Hemat** (pembaca teks lokal tanpa AI). API key hanya dipakai di server.

### Tampilan 2D dan 3D

Tombol 3D/2D ada di bagian atas. Di mode 3D, pengguna berada di dalam ruang kerja rajut;
menu di kiri memindahkan kamera ke benda yang sesuai (papan gabus = Pesanan, rak = Produk,
meja = Harga Adil, keranjang = Gudang, celengan = Keuangan, jendela = Website, meja bundar =
Kolektif, kursi = Pengaturan). Mode 3D otomatis dipilih hanya di layar lebar yang mendukung WebGL
dan tidak meminta "kurangi animasi"; selain itu tampilan 2D.

## Teknologi

Next.js 16 (App Router, Server Actions) · React 19 · TypeScript · Tailwind CSS 4 ·
Postgres (`postgres`) atau PGlite untuk lokal · jose + bcryptjs (sesi cookie httpOnly) ·
three.js / @react-three/fiber / drei · dnd-kit · motion · lucide-react ·
Fontsource (Fraunces, Plus Jakarta Sans, Bricolage Grotesque, Instrument Serif).
Semua ilustrasi produk dan template website dibuat sendiri (SVG dan CSS), tanpa template pihak ketiga.

## Menjalankan di komputer

```bash
npm install
cp .env.example .env   # isi AUTH_SECRET; GEMINI_API_KEY opsional
npm run dev
```

Tanpa `DATABASE_URL`, data disimpan di PGlite (`.data/pglite`) dan data demo diisi otomatis.
Akun demo: `demo@lumelle.id` / `lumelle123` (juga `tuti@lumelle.id`, `ani@lumelle.id`).

## Deploy ke Vercel

1. Push repo ini ke GitHub, lalu di Vercel pilih **Add New → Project → Import** repo tersebut.
   Setelah itu setiap `git push` ke branch utama otomatis ter-deploy.
2. Tambahkan database Postgres: di project Vercel buka **Storage → Neon** (gratis) — `DATABASE_URL`
   terisi otomatis. (Supabase juga bisa; pakai connection string "pooler".)
3. Isi Environment Variables:
   - `AUTH_SECRET` — string acak panjang (`openssl rand -base64 32`)
   - `GEMINI_API_KEY` — dari Google AI Studio (opsional)
   - `AI_DAILY_LIMIT` — misal `25`
   - `SEED_DEMO=false` jika tidak ingin akun demo di produksi
4. Redeploy. Tabel dibuat otomatis saat pertama kali diakses.

Website toko pengguna (`/s/[slug]`) dirender dinamis di server, jadi berjalan normal di Vercel
tanpa pengaturan domain tambahan.

> Tanpa `DATABASE_URL`, Vercel memakai PGlite di `/tmp` yang **terhapus** saat server tidur.
> Itu hanya cocok untuk mencoba; untuk lomba gunakan Neon/Supabase.

## Keamanan data

Kata sandi di-hash dengan bcrypt; sesi memakai JWT di cookie httpOnly; setiap aksi studio
memeriksa kepemilikan toko di server; formulir publik memakai honeypot dan pembatas laju;
`GEMINI_API_KEY` tidak pernah dikirim ke browser; file `.env` tidak ikut ke repo.
