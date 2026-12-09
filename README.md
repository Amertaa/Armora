# ARMORA — Carry a Place.

Landing page dan toko untuk concept brand pocket fragrance ARMORA. Dibangun dengan React, TypeScript, Vite, React Router, CSS tokens, Lucide, komponen aksesibel shadcn/ui (Base UI), dan Supabase sebagai backend (database, auth, RLS). Bahasa Indonesia menjadi default; preferensi ID/EN disimpan di browser.

## Menjalankan website

Gunakan Node.js **22.13+** (atau versi LTS yang lebih baru) dan npm.

```bash
npm install
npm run dev
```

Buka **http://127.0.0.1:5173/**. Server memakai port tetap agar alamat preview konsisten. Jika port ini sudah dipakai aplikasi lain, tutup aplikasi tersebut atau ubah `server.port` di `vite.config.ts`.

```bash
npm run lint     # Lint, aksesibilitas statis, dan pemeriksaan tipe
npm test         # Logika form, konten bilingual, rekomendasi, dan render halaman
npm run build    # Pemeriksaan TypeScript + build produksi ke dist/
npm run preview  # Preview hasil build
npm run format   # Rapikan source
npm run db:start # Supabase lokal (butuh Docker)
npm run db:reset # Terapkan ulang migrasi + seed lokal
npm run test:db  # Uji RLS, harga, stok, dan alur order ke Supabase lokal
npm run db:types # Regenerasi src/lib/database.types.ts dari skema lokal
```

## Isi landing page

- Hero dengan visual konsep botol 5 ml, silicone case, dan keychain.
- Product idea, tiga concept scent, detail case, serta empat format produk.
- Scent story, cara penggunaan, dan lifestyle everyday carry.
- Scent finder berbasis empat mood, tanpa AI atau backend.
- Modal aroma, CTA yang mengisi pilihan aroma di form, mobile menu, ID/EN.
- First Drop dalam pengembangan, form minat, teaser QR/NFC, dan kontak.

Landing page tidak menampilkan tanggal rilis, harga, formula parfum final, akun sosial aktif, atau bukti sosial yang dibuat-buat. Keranjang, checkout, akun pelanggan, dan inventori ada di toko (lihat [Toko & backend Supabase](#toko--backend-supabase)).

## Struktur proyek

```text
src/
  assets/
    products/             # Render konsep produk dalam WebP
    visuals/              # Visual lifestyle dalam WebP
  components/             # Brand, Navbar, LanguageSwitch, ScentDialog, SiteLayout, RequireAuth, ScrollManager
    shop/                 # Feedback (alert, loading, status), QuantityStepper
  context/                # LanguageContext, AuthContext (sesi + role), CartContext (localStorage)
  pages/                  # Home, Shop, Cart (+checkout), Login, Register, Account, Admin, 404
  lib/
    supabase.ts           # Client Supabase (null bila env kosong)
    commerce.ts           # Tipe, format Rupiah, ongkir, validasi checkout, pemetaan error
    database.types.ts     # Tipe hasil `npm run db:types` (jangan diedit manual)
  sections/               # Section landing page
  data/
    media.ts              # Satu tempat pemetaan gambar
    products.ts           # Starter Kit, Refill, Case Only, Discovery Set
    scents.ts             # Identitas aroma, cerita ID/EN, rekomendasi mood
    translations.ts       # translations.id dan translations.en (landing)
    shopTranslations.ts   # Teks ID/EN untuk toko, akun, dan admin
    site.ts               # Nama brand, tagline, link sosial
  hooks/                  # Bahasa dan dukungan opsional WebMCP
  services/leadService.ts  # Validasi, local storage, dan adapter HTTP
  styles/
    tokens.css            # Warna, font, spacing, radius, shadow, motion
    global.css            # Layout, komponen, dan breakpoint responsif
    shop.css              # Halaman toko, akun, dan admin
  routes.tsx              # Daftar route (data router), halaman lazy + preload saat idle
  App.tsx                 # Provider + RouterProvider
  main.tsx                # Entry React dan import font/style
components/ui/            # Primitive shadcn/ui (Button, Card, Dialog, Sheet, Tabs, Table, …)
supabase/
  migrations/             # Skema, RLS, RPC, dan data katalog (sumber kebenaran database)
  seed.sql                # Akun demo KHUSUS lokal
  config.jsonc            # Konfigurasi Supabase lokal
lib/utils.ts              # Helper className primitive
public/                   # Favicon, og.png, robots.txt
index.html                # Metadata, title, social preview
tests/                    # Tes logika dan server render
.openai/hosting.json       # Konfigurasi Sites, static output dist/
docs/                     # Prompt gambar, catatan validasi dan keputusan
```

## Mengganti identitas visual

**Logo / wordmark:** edit `src/components/Brand.tsx`. Wordmark saat ini menggunakan teks agar ringan. Untuk logo final, simpan SVG atau WebP ke `src/assets/`, import di komponen tersebut, lalu gunakan `<img alt="ARMORA" />`. Ubah juga teks wordmark mobile di `Navbar.tsx`, favicon `public/favicon.svg`, social card `public/og.png`, dan metadata `index.html` bila dibutuhkan.

**Warna:** edit `src/styles/tokens.css`. Mulai dari `--color-primary`, `--color-accent`, `--color-background`, `--color-surface`, `--color-text`, dan `--color-muted`. Token surface khusus serta warna concept scent juga ada di sana. Transparansi dan garis di stylesheet diturunkan dari tokens memakai `color-mix()`. Gambar raster tidak berubah warna otomatis; ganti aset bila palette final berbeda. Warna theme browser ada di `index.html`; favicon dan social card merupakan aset tersendiri.

**Komponen shadcn/ui:** primitive di `components/ui/` (Button, Badge, Card, Alert, Label, Input, Textarea, NativeSelect, Dialog, Sheet, ToggleGroup) memakai style `base-nova` di atas Base UI. Token semantik shadcn (`--background`, `--primary`, `--muted`, `--border`, `--ring`, dan seterusnya) dipetakan ke palette ARMORA di bagian bawah `tokens.css`, lalu diekspos ke Tailwind lewat `@theme inline` di `global.css`. Jadi warna komponen ikut berubah bila token ARMORA diganti. Link yang tampil sebagai tombol memakai `buttonVariants()` pada `<a>` agar semantik link tetap terjaga. Tambah komponen dengan `npx shadcn@latest add <nama>` atau lewat server MCP shadcn di `.mcp.json` (Claude Code: restart, lalu cek dengan `/mcp`).

**Font:** edit `--font-body`, `--font-display`, dan `--font-editorial` di `tokens.css`. Manrope Variable saat ini di-host lokal melalui paket `@fontsource-variable/manrope`, di-import di `main.tsx`. Untuk font baru, tambahkan file/font package beserta lisensinya, import atau definisikan `@font-face`, lalu ubah token. Font editorial saat ini Georgia agar tidak memerlukan download tambahan.

**Product image:** ganti file WebP dengan nama yang sama, atau ubah import di `src/data/media.ts`:

| Aset           | Lokasi                                      |
| -------------- | ------------------------------------------- |
| Hero           | `src/assets/products/armora-hero.webp`      |
| Case / refill  | `src/assets/products/armora-case.webp`      |
| CANOPY         | `src/assets/products/armora-canopy.webp`    |
| CONCRETE       | `src/assets/products/armora-concrete.webp`  |
| AFTERGLOW      | `src/assets/products/armora-afterglow.webp` |
| Everyday carry | `src/assets/visuals/armora-everyday.webp`   |

Gunakan square untuk product stills, landscape untuk lifestyle. Pertahankan ruang di sekitar produk untuk crop mobile. Aset bisa diganti menjadi AVIF dengan menyesuaikan import. Ukuran tampilan dikendalikan stylesheet; perbarui atribut `width`/`height` jika rasio aset berubah. Hero diprioritaskan, gambar bawah halaman memakai lazy loading. Semua visual saat ini dihasilkan dengan built-in imagegen sebagai render konsep, bukan foto produk final. Prompt lengkap tersimpan di `docs/`.

## Mengubah konten

**Scent data:** edit `src/data/scents.ts`. `idCopy` dan `enCopy` berisi cerita dan mood, `character` berisi arah aroma. Pertahankan label Concept Scent sampai produk dan formula benar-benar siap. Ubah `moodRecommendations` untuk hubungan Fresh/Cool/Warm/Calm. Saat menambah scent baru, perluas tipe `ScentId` dan pemetaan gambar di `media.ts`.

**Produk / harga:** edit `src/data/products.ts`. Empat format memiliki ID stabil dan `price: null`. Harga sengaja tidak ditampilkan. Jika nanti digunakan, beri tipe harga yang sesuai, simpan seluruh harga di data ini, dan render dengan `Intl.NumberFormat`.

**Translation:** edit `translations.id` dan `translations.en` di `src/data/translations.ts`. Struktur dan key harus sama. Tes akan mendeteksi key yang hilang. Headline campaign dan nama produk sengaja konsisten antarbahasa. Switching tidak reload dan mencoba mempertahankan posisi section. Preferensi bahasa disimpan dengan key `armora-language`; jika storage diblokir, switching tetap bekerja selama halaman terbuka.

**Social media:** isi `src/data/site.ts` dengan URL Instagram/TikTok asli dan alamat email sebenarnya. Nilai `null` menampilkan “Segera hadir / Coming soon” tanpa tautan palsu. Contoh format data: Instagram dan TikTok berupa URL HTTPS penuh; email berupa alamat email saja, tanpa `mailto:`. Komponen footer menambahkan `mailto:` secara otomatis.

**Urutan section:** edit `src/pages/HomePage.tsx`. Navigasi menggunakan anchor ID asli, bukan URL detail palsu.

## Navigasi SPA

Semua halaman berjalan sebagai Single Page Application di atas data router React Router (`createBrowserRouter` di `src/main.tsx`, route di `src/routes.tsx`). Pindah halaman tidak pernah me-reload browser.

- **Tanpa kedip loading:** kode halaman diambil dulu, baru router berpindah, jadi halaman lama tetap tampil sampai halaman baru siap. Saat halaman pertama idle, kode Shop/Cart/Login/Register/Account dan katalog produk dimuat lebih dulu. Kode Admin hanya dimuat saat dibuka.
- **Transisi halus:** link dan `navigate()` antar-halaman memakai `viewTransition` (View Transitions API). Halaman lama memudar, halaman baru muncul dengan sedikit naik, dan header tetap diam. Browser tanpa API ini langsung berpindah. Dengan _Reduce Motion_, animasi dimatikan.
- **Posisi scroll:** `ScrollManager` membuka halaman baru dari atas, mengembalikan posisi saat Back/Forward dan reload, serta membuka `/#section` tepat di section tersebut. Link `<a href="#…">` di halaman yang sama ikut lewat router agar setiap entri history bisa dipulihkan. Pengecualiannya link di dalam dialog, yang tetap native.
- **Katalog:** `/shop` menyimpan katalog selama tab terbuka, jadi kunjungan berikutnya langsung tampil, lalu diperbarui di latar belakang. Data admin selalu diambil ulang.
- **Progress bar** tipis di atas layar hanya muncul jika perpindahan menunggu jaringan lebih dari 150 ms.

Saat menambah link antar-halaman, gunakan `<Link viewTransition to="…">`. Route baru ditambahkan di `src/routes.tsx` dan `SPA_ROUTES` (`vite.config.ts`).

## Form minat: mode lokal yang jujur

Default `VITE_LEAD_ENDPOINT` kosong. Form memvalidasi nama, email, aroma, dan panjang pesan; menunjukkan loading; lalu menyimpan **satu record terakhir** di `localStorage` dengan key `armora-interest`.

- Tidak ada request server, pengiriman email, atau pendaftaran mailing list pada mode ini.
- Pesan sebelum dan setelah penyimpanan menyatakan keterbatasan tersebut.
- Data berada di browser/perangkat pengunjung; pemilik brand tidak otomatis menerima leads.
- Tombol “Hapus data lokal” menghapus record minat, tanpa menghapus preferensi bahasa.
- Jika storage ditolak atau penuh, tampil pesan error dan bukan success palsu.
- Pengiriman ulang mengganti record lokal sebelumnya.

Untuk menghubungkan backend:

1. Salin `.env.example` menjadi `.env.local`.
2. Isi `VITE_LEAD_ENDPOINT` dengan endpoint POST JSON yang sudah siap.
3. Sesuaikan adapter di `src/services/leadService.ts` dengan kontrak backend, Formspree, Firebase, atau Supabase yang dipilih.
4. Restart dev server; untuk hosting, build ulang karena variabel Vite ditanam saat build.

Adapter mengirim `{ name, email, scent, message }` yang telah dinormalisasi. Respons HTTP 2xx berarti berhasil; HTTP error, timeout 12 detik, dan network error ditampilkan sebagai kegagalan. Kegagalan remote tidak diam-diam dialihkan menjadi success lokal. Backend wajib memvalidasi ulang data dan mengatur origin/CORS yang tepat; tambahkan perlindungan spam serta kebijakan retensi sesuai kebutuhan sebelum menerima data pelanggan nyata. Variabel `VITE_*` bersifat publik: **jangan isi private key atau kredensial rahasia**.

## Toko & backend Supabase

**Route:** `/shop` (katalog + filter aroma), `/cart` (keranjang + checkout), `/login` (tab Customer/Admin), `/register`, `/account` (pesanan customer), `/admin` (dashboard). Landing page tetap di `/`.

**Model akses (RLS):**

- **Tamu** hanya membaca produk aktif.
- **Customer** membaca/mengubah nama & nomor HP di profilnya, melihat pesanan sendiri, membuat pesanan lewat RPC `create_order`, dan membatalkan pesanan `pending` lewat `cancel_my_order`. Harga, ongkir (Rp15.000, gratis mulai Rp300.000), dan stok selalu dihitung di database; harga dari browser diabaikan.
- **Admin** melihat semua pesanan, mengubah status (`pending → paid → processing → shipped → completed`, atau `cancelled` yang mengembalikan stok), serta menambah/mengubah produk. Status `completed`/`cancelled` bersifat final.
- Pendaftaran selalu membuat customer. Role disimpan di `profiles.role` dan **tidak pernah** dibaca dari user metadata.

**Pembayaran disimulasikan:** belum ada payment gateway. Customer memilih transfer bank atau COD, lalu admin menandai pesanan sebagai dibayar di `/admin`.

### Supabase lokal (Docker)

```bash
npm run db:start   # pertama kali mengunduh image Docker
npm run db:reset   # migrasi + seed
```

Isi `.env.local` dengan nilai dari `npx supabase status` (`VITE_SUPABASE_URL=http://127.0.0.1:54321` dan publishable key), lalu `npm run dev`. Akun demo lokal (password `armora123`): `admin@armora.test` dan `customer@armora.test`. Hentikan dengan `npx supabase stop`.

### Project Supabase hosted

1. Terapkan migrasi di `supabase/migrations/` (urut sesuai nama file): lewat MCP Supabase di Claude Code (`claude /mcp` → supabase → Authenticate), atau CLI: `npx supabase link --project-ref <ref>` lalu `npx supabase db push --remote`. `seed.sql` tidak ikut ke hosted.
2. Isi `.env.local` (dan env hosting) dengan Project URL + publishable key dari _Project Settings → API_. Jangan pernah memakai secret/service_role key di `VITE_*`.
3. _Authentication → URL Configuration_: set Site URL dan Redirect URLs ke domain website (link konfirmasi email mengarah ke `/login`). Untuk development tambahkan `http://127.0.0.1:5173/**`.
   Hosted mewajibkan konfirmasi email, sedangkan SMTP bawaan Supabase hanya mengirim ke anggota tim project dan dibatasi per jam. Untuk pelanggan sungguhan pasang SMTP sendiri di _Authentication → Emails → SMTP Settings_ (mis. Resend, Brevo). Untuk demo, matikan _Confirm email_ di _Authentication → Sign In / Providers → Email_.
4. Daftar akun lewat `/register`, lalu jadikan admin dengan SQL Editor:

   ```sql
   update public.profiles set role = 'admin' where email = 'email-admin@contoh.com';
   ```

Tabel baru di Supabase tidak lagi otomatis terbuka ke Data API, jadi migrasi memberi `GRANT` eksplisit sekaligus `REVOKE` default lama. Saat menambah tabel, ikuti pola yang sama dan aktifkan RLS.

## Aksesibilitas dan verifikasi

HTML semantik, label form, error per field, focus-visible, skip link, kontrol keyboard melalui primitive dialog, target sentuh, dan `prefers-reduced-motion` disediakan. Layout menggunakan breakpoint mobile/tablet/desktop tanpa width layar tetap.

`npm test` memeriksa logika form, commerce (validasi checkout, ongkir, redirect aman, pemetaan error), serta render halaman ID/EN, keunikan ID, anchor navigation, field form, dan label concept. `npm run test:db` menguji RLS dan RPC terhadap Supabase lokal (eskalasi role, manipulasi harga, akses pesanan orang lain, stok atomik, status final). Build melakukan typecheck dan lint mencakup aturan aksesibilitas statis.

Alur toko dan admin (daftar, checkout, batal, login admin, ubah status/harga, tambah produk) serta overflow header 320–1280px sudah diuji otomatis di Chrome terhadap Supabase lokal. Touch di perangkat nyata, screen reader, dan focus trap secara manual belum diverifikasi. Checklist manual yang masih perlu dijalankan tersedia di `docs/validation.md`. Jangan menyamakan server render dengan uji interaksi browser.

Dukungan opsional WebMCP menambahkan `select_armora_mood` hanya jika browser memiliki `document.modelContext`. Tool memakai aksi/state scent finder yang sama, memvalidasi input, tidak menangani data pribadi, dan dibersihkan saat komponen unmount. Browser yang tidak mendukung tetap mendapat seluruh fitur normal. Kontrak WebMCP belum diverifikasi pada konteks browser yang mendukung.

## Hosting

`npm run build` menghasilkan website statis di `dist/`. Konfigurasi `.openai/hosting.json` menggunakan direktori tersebut. Karena static hosting tidak punya SPA fallback, build juga menyalin `index.html` ke folder tiap route (`dist/shop/`, `dist/admin/`, …) dan `dist/404.html`; route baru harus ditambahkan ke `SPA_ROUTES` di `vite.config.ts`. Proyek juga dapat di-host di layanan static hosting yang mendukung Vite. Jika domain berubah, perbarui URL absolut Open Graph dan X di `index.html`.

Preview Sites disiapkan dengan akses privat pemilik; jangan menganggap URL tersebut sebagai peluncuran publik brand. Untuk versi publik, pastikan endpoint leads dan akun kontak nyata sudah siap jika ingin menerima pendaftaran.
