# Teduh Properti — Sistem Pelaporan Sewa Properti (Fase Awal)

Aplikasi web internal **Teduh Properti** untuk mencatat, mengunci, dan memantau ringkasan performa sewa bulanan pada seluruh portofolio properti secara terpusat.

## Cakupan Fase Awal

- **Portofolio tetap (3 Properti aktif, total 72 Unit):**
    - Griya Bintaro — `20 Unit`
    - Kos Margonda — `36 Unit`
    - Apartemen BSD — `16 Unit`
- **Autentikasi tertutup:** Login internal saja. Registrasi publik, reset password mandiri lewat email, dan two-factor authentication (2FA) dinonaktifkan. Pengunjung yang belum login diarahkan dari `/` ke `/login`; staf yang sudah login diarahkan ke `/dashboard`.
- **RBAC 2 peran internal:**
    - **Admin Properti** — akses penuh untuk membuat, mengubah, menghapus laporan `Draft`, serta memfinalisasi (`Draft` → `Final`) dan membuka kembali (`Final` → `Draft`) laporan.
    - **Manajer Operasional** — akses pantau _read-only_ di Dashboard, daftar laporan, detail laporan, dan pengaturan profil. Semua endpoint mutasi laporan mengembalikan HTTP `403 Forbidden`.
- **Tidak termasuk pada Fase Awal:** ekspor Excel/PDF, manajemen penyewa per unit, maupun CRUD master properti dari UI.

## Tech Stack

- **Backend:** Laravel 13, PHP 8.3+, Laravel Fortify, SQLite/MySQL (default SQLite untuk lokal)
- **Frontend:** Inertia.js v3, React 19, TypeScript, Tailwind CSS v4, Radix UI, Lucide React, Sonner
- **Routing & Build:** Laravel Wayfinder, Vite+ (`vp`)
- **Testing & Quality:** Pest 5, Laravel Pint, TypeScript (`tsc --noEmit`), Vite+ Check (`vp check`)

## Setup Lokal

1. **Instal dependensi PHP dan JavaScript:**

    ```bash
    composer install
    npm install
    ```

2. **Siapkan environment & kunci aplikasi:**

    ```bash
    cp .env.example .env
    php artisan key:generate
    ```

3. **Jalankan migrasi dan seeder awal:**

    ```bash
    php artisan migrate --seed
    ```

    Seeder ini bersifat idempoten dan akan mengisi:
    - `StaffSeeder` — akun staf internal awal
    - `PropertySeeder` — master data 3 properti Teduh Properti

4. **Jalankan server pengembangan:**
    ```bash
    composer run dev
    ```
    Atau build aset produksi:
    ```bash
    npm run build
    ```

## Akun Staf & Data Master (Seeder)

| Nama         | Email                   | Password   | Peran               | Hak Akses                            |
| ------------ | ----------------------- | ---------- | ------------------- | ------------------------------------ |
| Rina Wijaya  | `rina@teduhproperti.id` | `password` | Admin Properti      | CRUD Draft, Finalisasi, Buka Kembali |
| Budi Santoso | `budi@teduhproperti.id` | `password` | Manajer Operasional | Read-only                            |

| Properti      | Total Unit |
| ------------- | ---------- |
| Griya Bintaro | 20 Unit    |
| Kos Margonda  | 36 Unit    |
| Apartemen BSD | 16 Unit    |

> **Catatan keamanan:** Ganti password akun bawaan sebelum digunakan di lingkungan produksi. Pembuatan akun staf baru atau perubahan peran dilakukan melalui CLI/seeder internal.

## Alur Fitur & Aturan Bisnis

1. **CRUD Laporan Bulanan (`Draft`):**
    - Setiap properti hanya boleh memiliki **1 Laporan Bulanan** untuk kombinasi unik `(Properti, Bulan, Tahun)`.
    - Validasi backend & frontend: `Unit Terisi` bilangan bulat `0 ≤ Unit Terisi ≤ Total Unit`, nominal `Sewa Diterima` dan `Tunggakan` bilangan bulat IDR `≥ 0` tanpa desimal, serta `Catatan` opsional maksimal 2000 karakter.
    - Daftar laporan diurutkan berdasarkan Periode Laporan terbaru dengan filter Properti, Bulan, Tahun, dan Status (`Semua`, `Draft`, `Final`).
2. **Siklus Status `Draft` ↔ `Final` & Penguncian:**
    - Setiap aksi kritis (**Finalisasi**, **Buka Kembali ke Draft**, **Hapus Draft**) wajib melalui dialog konfirmasi.
    - Saat difinalisasi, stempel waktu `Difinalisasi pada` diisi dan laporan terkunci dari `edit`/`update`/`delete` langsung (endpoint mengembalikan `403`).
    - Saat dibuka kembali ke `Draft`, stempel `Difinalisasi pada` dikosongkan sehingga laporan dapat dikoreksi kembali dan sementara dikeluarkan dari metrik Dashboard.
3. **Dashboard Ringkasan (Final-only):**
    - Menampilkan pemilih **Periode Laporan** (Bulan & Tahun) dengan default bulan berjalan jika ada laporan, atau fallback ke periode laporan terbaru.
    - Metrik utama (**Total Sewa Diterima**, **Total Tunggakan**, **Tingkat Hunian Semua Properti** berbobot) hanya menghitung laporan berstatus `Final` dengan label `Dari X/3 properti final`.
    - Jika belum ada laporan `Final` pada periode terpilih, metrik utama ditampilkan sebagai `—` (bukan `Rp 0` atau `0%`).
    - **Jumlah Laporan Draft** dihitung lintas periode.
    - **Ringkasan per Properti** selalu menampilkan ketiga properti secara konsisten dengan status `Final`, `Masih Draft`, atau `Belum Dilaporkan`.
4. **Format Angka & Waktu:**
    - Nominal rupiah diformat lokal Indonesia tanpa desimal (`Rp 72.500.000`, `Rp 0`).
    - Persentase tingkat hunian diformat lokal Indonesia 1 desimal (`88,9%`, `90,0%`).
    - Metadata audit waktu ditampilkan dalam zona waktu `WIB` (`Asia/Jakarta`).

## Pengujian & Pemeriksaan Kualitas

```bash
# Jalankan seluruh test suite (Pest)
php artisan test --compact

# Jalankan end-to-end test khusus alur T7
php artisan test --compact tests/Feature/EndToEndRentalReportingTest.php

# TypeScript typecheck
npm run types:check

# Build aset frontend
npm run build

# Format PHP (Pint)
vendor/bin/pint --dirty --format agent

# Lint & format check (Vite+)
npm run check
```
