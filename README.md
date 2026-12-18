# Sinar Batik — Aplikasi Kasir & Admin Toko Kain

Aplikasi web Kasir (tablet landscape / HP cadangan) dan Admin (laptop / responsif HP) untuk toko kain **Sinar Batik**, dibangun dengan React + Vite + Tailwind CSS dan Supabase (Auth + Postgres).

## Prasyarat

- Node.js v20+ dan npm
- Akun & proyek [Supabase](https://supabase.com)

## 1. Setup Proyek Lokal

1. Pasang dependensi:
   ```bash
   npm install
   ```
2. Salin `.env.example` menjadi `.env`:
   ```bash
   cp .env.example .env
   ```
3. Isi `.env` dengan kredensial proyek Supabase Anda:
   - `VITE_SUPABASE_URL` — Project URL dari Supabase (**Settings -> API**)
   - `VITE_SUPABASE_ANON_KEY` — Project API `anon` `public` key
   - `VITE_PIN_PASSWORD_PREFIX` — Awalan rahasia tetap untuk password Auth berbasis PIN (bawaan: `SinarBatik#Pin2026!`)

> **Keamanan:** Jangan pernah memakai `service_role` key di frontend dan jangan pernah meng-commit file `.env` ke Git.

## 2. Setup Database & Data Awal di Supabase

1. Buka **SQL Editor** di dashboard Supabase Anda.
2. Salin seluruh isi file [`supabase/schema.sql`](supabase/schema.sql) lalu jalankan (**Run**).
3. Skema tersebut akan otomatis membuat:
   - Semua tabel: `profiles`, `kain`, `warna_lot`, `kain_modal`, `pemasok`, `transaksi`, `transaksi_item`, `stok_log`, `permintaan_void`, `log_aktivitas`, `pengaturan`.
   - Aturan **Row Level Security (RLS)** untuk memisahkan hak akses Admin dan Kasir.
   - Fungsi RPC login PIN (`get_daftar_karyawan_login`, `catat_gagal_login`, `reset_gagal_login`).
   - Data awal kain, warna & lot, harga modal, pemasok, dan 5 akun karyawan di Supabase Auth + `profiles`.

### Daftar Akun Awal

| Nama | Email Internal | Peran | PIN | Status |
| :--- | :--- | :--- | :--- | :--- |
| Pak Hendra | `hendra@sinarbatik.app` | Admin | `1234` | Aktif |
| Bu Siti | `siti@sinarbatik.app` | Admin | `2468` | Aktif |
| Rina | `rina@sinarbatik.app` | Kasir | `1111` | Aktif |
| Dedi | `dedi@sinarbatik.app` | Kasir | `2222` | Aktif |
| Agus | `agus@sinarbatik.app` | Kasir | `3333` | Nonaktif (ditolak saat login) |

> **Catatan:** Jika `.env` belum diisi saat pengembangan lokal, aplikasi berjalan dalam **Mode Simulasi Lokal** menggunakan data karyawan di atas sehingga layar login tetap dapat diuji.

## 3. Menjalankan Aplikasi

```bash
npm run dev
```

Buka URL lokal yang ditampilkan Vite (umumnya `http://localhost:5173`).

Untuk membuat build produksi:

```bash
npm run build
```
