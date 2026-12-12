# KosMedan Kampus — Marketplace kebutuhan anak kos

Starter full-stack mengikuti alur Figma: beranda, katalog, detail produk, keranjang, checkout, instruksi pembayaran, unggah bukti, verifikasi admin, status pengiriman, penerimaan, ulasan, dan chat.

## Stack
- Frontend: React + Vite + Tailwind CSS
- Backend: Node.js + Express
- Database: PostgreSQL (disarankan Supabase)
- ORM: Prisma

## Persyaratan
Node.js 20+, npm, akun Supabase (atau PostgreSQL lokal).

## 1. Database Supabase
1. Buat project di Supabase.
2. Buka **Project Settings → Database** dan salin connection string PostgreSQL.
3. Isi `backend/.env` berdasarkan `.env.example`. Gunakan `DATABASE_URL` (pooler/transaction untuk runtime bila diperlukan) dan `DIRECT_URL` (direct connection untuk migrasi).
4. Dari folder `backend` jalankan:
   ```bash
   npm install
   npx prisma generate
   npx prisma migrate dev --name init
   npm run seed
   npm run dev
   ```
   Untuk database Supabase yang sudah dipakai bersama/production, gunakan `npx prisma migrate deploy` setelah migration dibuat.

## 2. Jalankan frontend
Buka terminal kedua:
```bash
cd frontend
npm install
npm run dev
```
Frontend berjalan di http://localhost:5173 dan API di http://localhost:4000.

## 3. Akun demo
Setelah seed:
- Admin: `admin@kosmedan.test` / `Admin123!`
- Pembeli: `mahasiswa@kosmedan.test` / `User123!`

Ganti password demo sebelum dipakai sungguhan.

## Catatan penting XAMPP
XAMPP umumnya menyediakan **MySQL/MariaDB**, sedangkan rancangan ini memakai **PostgreSQL** agar sesuai pilihan Supabase + Prisma. Database MySQL dari phpMyAdmin/XAMPP tidak bisa langsung dipakai sebagai PostgreSQL hanya dengan mengimpor file SQL. Pilih salah satu:
- **Direkomendasikan:** gunakan Supabase PostgreSQL dan jalankan migrasi Prisma seperti langkah di atas.
- Jika dosen/komputer mewajibkan XAMPP MySQL, ubah `provider = "postgresql"` menjadi `provider = "mysql"`, ganti `DATABASE_URL` ke MySQL lokal, lalu buat ulang migrasi. Namun konfigurasi itu bukan database Supabase PostgreSQL yang sama.

## Fitur yang sudah disiapkan
- Registrasi/login JWT dan role USER/ADMIN.
- Katalog, pencarian, kategori, detail produk.
- Keranjang tersimpan di browser dan checkout menjadi order di database.
- Pilihan pengiriman dan metode pembayaran.
- Upload bukti pembayaran (lokal di `backend/uploads`; untuk deploy ganti ke Supabase Storage).
- Admin dapat verifikasi/tolak pembayaran dan memperbarui status pesanan.
- Pembeli dapat konfirmasi pesanan diterima dan memberi ulasan.
- Chat sederhana berbasis percakapan dan pesan.
- Seed produk contoh.

## API ringkas
`/api/auth`, `/api/products`, `/api/orders`, `/api/admin`, `/api/chat`, `/api/reviews`.
Semua endpoint admin memerlukan token dengan role ADMIN.

## Sebelum produksi
Tambahkan rate limiting, email/OTP, validasi alamat lebih ketat, payment gateway resmi, Supabase Storage, notifikasi real-time, audit log, HTTPS, dan kebijakan privasi. Bukti transfer demo tidak otomatis memverifikasi uang masuk.
