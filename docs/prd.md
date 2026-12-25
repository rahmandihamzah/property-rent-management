# PRD — Aplikasi Pelaporan Sewa Teduh Properti (Fase Awal)

| Atribut                | Nilai                                       |
| ---------------------- | ------------------------------------------- |
| Klien                  | Teduh Properti                              |
| Versi                  | 1.0 (Fase Awal)                             |
| Status                 | Disetujui melalui sesi _discovery_ (Q1–Q18) |
| Bahasa Dokumen & UI    | Bahasa Indonesia                            |
| Penamaan Teknis / Kode | Bahasa Inggris                              |

---

## 1. Ringkasan Eksekutif & Latar Belakang

Teduh Properti mengelola **Properti** sewa milik beberapa pemilik. Pada Fase Awal, terdapat **3 Properti** aktif dengan total kapasitas **72 Unit**:

- **Griya Bintaro** — 20 **Unit**
- **Kos Margonda** — 36 **Unit**
- **Apartemen BSD** — 16 **Unit**

Saat ini, setiap akhir bulan **Admin Properti** menanyakan jumlah **Unit Terisi** dan pembayaran sewa kepada penjaga setiap **Properti** melalui WhatsApp, lalu merekapnya secara manual di Excel. Proses ini menghabiskan sekitar **±16 jam per bulan** dan menyebabkan **Tunggakan** sewa sering terlambat diketahui oleh manajemen.

Aplikasi ini bertujuan memusatkan pencatatan **Laporan Bulanan** oleh **Admin Properti** dan menyediakan Dashboard ringkasan performa seluruh **Properti** bagi **Manajer Operasional** dalam satu tempat yang aman dan khusus internal **Staf**.

---

## 2. Tujuan Bisnis & Metrik Keberhasilan

| Tujuan Bisnis                         | Metrik / Indikator                                                                        | Target                                                                                                                       | Waktu Pengukuran                       |
| ------------------------------------- | ----------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | -------------------------------------- |
| Memangkas waktu rekap laporan bulanan | Total waktu _reporting_ manual per bulan (dari pengumpulan data hingga rekap siap pantau) | Turun dari ±16 jam/bulan menjadi **≤ 2 jam/bulan**\*                                                                         | 3 bulan setelah aplikasi mulai dipakai |
| Mempercepat visibilitas tunggakan     | Ketersediaan informasi **Tunggakan** tiap **Properti** di satu tempat                     | Seluruh **Tunggakan** dari **Laporan Bulanan** **Final** terlihat terpusat pada Dashboard untuk **Periode Laporan** terpilih | Segera setelah rilis Fase Awal         |

> \* **Catatan konfirmasi klien:** Pada dokumen client brief sumber, angka target waktu _reporting_ terpotong/kosong. Target **≤ 2 jam/bulan** ditetapkan sebagai asumsi kerja saat ini dan perlu dikonfirmasi ulang ke klien apabila terdapat angka asli pada dokumen sumber.

---

## 3. Pengguna & Matriks Hak Akses (RBAC)

Aplikasi hanya digunakan oleh **Staf** internal Teduh Properti yang memiliki akun resmi. Peran **Staf** dibagi menjadi dua:

1. **Admin Properti**: Bertanggung jawab mencatat, memeriksa, memfinalisasi, mengoreksi, dan menghapus **Laporan Bulanan**, serta memantau Dashboard.
2. **Manajer Operasional**: Bertanggung jawab memantau ringkasan performa seluruh **Properti** pada Dashboard dan meninjau daftar/detail **Laporan Bulanan** secara _read-only_.

### Matriks Izin

| Aktivitas                                         | Tamu (Belum Login) | Manajer Operasional |             Admin Properti              |
| ------------------------------------------------- | :----------------: | :-----------------: | :-------------------------------------: |
| Mengakses halaman `/login`                        |         Ya         |         Ya          |                   Ya                    |
| Login & Logout                                    |     Ya (Login)     |         Ya          |                   Ya                    |
| Ubah profil & password sendiri                    |       Tidak        |         Ya          |                   Ya                    |
| Melihat Dashboard ringkasan                       |       Tidak        |         Ya          |                   Ya                    |
| Melihat daftar & detail **Laporan Bulanan**       |       Tidak        |  Ya (_read-only_)   |                   Ya                    |
| Membuat **Laporan Bulanan** baru (**Draft**)      |       Tidak        |        Tidak        |                   Ya                    |
| Mengubah **Laporan Bulanan** berstatus **Draft**  |       Tidak        |        Tidak        |                   Ya                    |
| Menghapus **Laporan Bulanan** berstatus **Draft** |       Tidak        |        Tidak        |                   Ya                    |
| Memfinalisasi laporan (**Draft** → **Final**)     |       Tidak        |        Tidak        |                   Ya                    |
| Membuka kembali laporan (**Final** → **Draft**)   |       Tidak        |        Tidak        |                   Ya                    |
| Mengubah / menghapus langsung laporan **Final**   |       Tidak        |        Tidak        | Tidak (wajib kembali ke **Draft** dulu) |

---

## 4. Ruang Lingkup

### Dalam Ruang Lingkup (_In-Scope_ — Fase Awal)

- Autentikasi tertutup khusus **Staf** (Login, Logout, serta pengaturan profil & password sendiri).
- Master data tetap **3 Properti** yang disediakan melalui _seeder_.
- Pencatatan dan pengelolaan (CRUD) **Laporan Bulanan** agregat per **Properti** dan **Periode Laporan**.
- Siklus status **Draft** ↔ **Final** beserta penguncian laporan **Final**.
- Halaman daftar **Laporan Bulanan** dengan filter **Properti**, **Periode Laporan** (Bulan/Tahun), dan status (**Draft**/**Final**), serta dialog konfirmasi aksi.
- Dashboard ringkasan per **Periode Laporan** terpilih, indikator jumlah laporan **Draft** lintas periode, dan ringkasan per **Properti**.

### Di Luar Ruang Lingkup (_Out-of-Scope_ — Fase Berikutnya)

- Pembayaran sewa online oleh penyewa.
- Portal untuk pemilik properti dan pemodelan entitas pemilik properti.
- Pengingat tagihan otomatis kepada penyewa.
- Pemodelan entitas **Unit** individual, penyewa, kontrak sewa, dan transaksi pembayaran (lihat [ADR-0001](./adr/0001-aggregate-monthly-property-reports.md)).
- CRUD master data **Properti** melalui UI.
- Manajemen akun **Staf** melalui UI (pembuatan akun dilakukan via _seeder_/CLI).
- Ekspor laporan ke Excel atau PDF.
- Fitur lupa/reset password melalui email dan _Two-Factor Authentication_ (2FA).

---

## 5. Kebutuhan Fungsional

### FR-1 — Autentikasi & Kontrol Akses

- **FR-1.1** Semua halaman aplikasi, kecuali halaman `/login`, tertutup untuk tamu. Permintaan tamu ke halaman terlindungi diarahkan ke `/login`.
- **FR-1.2** Rute akar `/` mengarahkan tamu ke `/login` dan **Staf** yang sudah login ke `/dashboard`.
- **FR-1.3** Registrasi publik (`/register`), reset password via email, dan 2FA dinonaktifkan pada Fase Awal agar alur autentikasi ringkas tanpa ketergantungan SMTP.
- **FR-1.4** Pembuatan akun **Staf** (beserta penetapan perannya) dilakukan melalui _seeder_/CLI.
- **FR-1.5** **Staf** yang sudah login dapat mengubah informasi profil dan password miliknya sendiri.

### FR-2 — Master Data Properti

- **FR-2.1** Daftar **Properti** bersifat master data tetap pada Fase Awal (tanpa halaman CRUD di UI) dan diisi melalui _seeder_:

| Nama Properti | Total Unit |
| ------------- | :--------: |
| Griya Bintaro |     20     |
| Kos Margonda  |     36     |
| Apartemen BSD |     16     |

- **FR-2.2** Seluruh antarmuka dan model domain menggunakan istilah kanonik **Unit** secara seragam (bukan "kamar").

### FR-3 — Manajemen Laporan Bulanan

- **FR-3.1 Struktur Data & Metadata**

| Field                | Aturan / Keterangan                                                                                                                                                             |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Properti**         | Wajib dipilih dari master data **Properti**                                                                                                                                     |
| **Periode Laporan**  | Wajib berupa kombinasi Bulan (1–12) dan Tahun                                                                                                                                   |
| **Unit Terisi**      | Bilangan bulat, wajib, validasi `0 ≤ Unit Terisi ≤ Total Unit` **Properti** terkait                                                                                             |
| **Sewa Diterima**    | Nominal Rupiah (IDR) bilangan bulat, wajib, minimal `0` (tanpa desimal)                                                                                                         |
| **Tunggakan**        | Nominal Rupiah (IDR) bilangan bulat, wajib, minimal `0` (tanpa desimal); menyatakan tagihan sewa **Periode Laporan** tersebut yang belum dibayar (bukan akumulasi lintas bulan) |
| Catatan              | Opsional, teks bebas untuk keterangan tambahan (mis. informasi dari penjaga atau alasan **Tunggakan**)                                                                          |
| Status               | **Draft** atau **Final**                                                                                                                                                        |
| Dibuat oleh          | Metadata audit otomatis (**Staf** pembuat)                                                                                                                                      |
| Terakhir diubah oleh | Metadata audit otomatis (**Staf** pengubah terakhir)                                                                                                                            |
| Difinalisasi pada    | Metadata audit otomatis (stempel waktu saat status berubah menjadi **Final**)                                                                                                   |

- **FR-3.2 Aturan Bisnis & Siklus Status**
    - Setiap **Properti** hanya boleh memiliki **maksimal satu Laporan Bulanan** untuk setiap kombinasi (`Properti`, `Bulan`, `Tahun`).
    - **Laporan Bulanan** baru disimpan dengan status default **Draft**.
    - **Admin Properti** berwenang melakukan transisi **Draft** → **Final** (finalisasi) dan **Final** → **Draft** (buka kembali untuk koreksi).
    - **Laporan Bulanan** berstatus **Final** **terkunci** dari pengubahan maupun penghapusan langsung. Jika perlu dikoreksi atau dihapus, **Admin Properti** harus mengembalikannya terlebih dahulu ke status **Draft**.
    - Ketika laporan dikembalikan dari **Final** ke **Draft**, stempel waktu `Difinalisasi pada` dikosongkan dan diperbarui kembali saat difinalisasi ulang.
    - **Manajer Operasional** hanya dapat melihat daftar dan detail **Laporan Bulanan** tanpa tombol/akses ubah, hapus, finalisasi, maupun buka kembali.

- **FR-3.3 Halaman Daftar & Detail Laporan Bulanan**
    - Menampilkan tabel **Laporan Bulanan** dengan urutan default **Periode Laporan** terbaru.
    - Menyediakan filter berdasarkan:
        - **Properti**
        - **Periode Laporan** (Bulan dan Tahun)
        - Status (**Draft** / **Final**)
    - Menyediakan dialog konfirmasi sebelum menjalankan aksi **hapus**, **finalisasi** (**Draft** → **Final**), dan **buka kembali** (**Final** → **Draft**).
    - Tidak menyediakan tombol ekspor Excel/PDF pada Fase Awal.

### FR-4 — Dashboard Ringkasan

- **FR-4.1 Pemilih Periode Laporan**
    - Dashboard menampilkan ringkasan untuk **satu Periode Laporan (Bulan & Tahun) terpilih** (bukan agregasi sepanjang waktu).
    - Default periode terpilih adalah **bulan berjalan**. Apabila bulan berjalan belum memiliki laporan sama sekali, default diarahkan ke bulan terakhir yang memiliki laporan.
    - **Staf** dapat mengganti **Periode Laporan** melalui kontrol pemilih Bulan dan Tahun.

- **FR-4.2 Kartu Metrik Utama**
  Sesuai [ADR-0002](./adr/0002-final-only-dashboard-and-report-locking.md), seluruh metrik finansial dan hunian hanya menghitung **Laporan Bulanan** berstatus **Final** pada **Periode Laporan** terpilih:
    1. **Total Sewa Diterima**: `SUM(Sewa Diterima)` dari laporan **Final** pada periode terpilih, diformat Rupiah (`Rp ...`). Jika belum ada laporan **Final**, tampilkan `—`.
    2. **Total Tunggakan**: `SUM(Tunggakan)` dari laporan **Final** pada periode terpilih, diformat Rupiah (`Rp ...`). Jika belum ada laporan **Final**, tampilkan `—`.
    3. **Tingkat Hunian Semua Properti**: Rasio berbobot dari **Properti** yang sudah **Final** pada periode terpilih:
       $$\text{Tingkat Hunian} = \frac{\sum \text{Unit Terisi (Properti Final)}}{\sum \text{Total Unit (Properti Final)}} \times 100\%$$
        - Contoh: jika Griya Bintaro (`18/20`) dan Apartemen BSD (`14/16`) sudah **Final**, sementara Kos Margonda (`36`) belum **Final**, maka nilai yang ditampilkan adalah `32/36 = 88,9%` disertai keterangan wajib **`"Dari 2/3 properti final"`**.
        - Jika belum ada laporan **Final** (`0/3`), tampilkan nilai `—` dengan keterangan **`"Dari 0/3 properti final"`**.
    4. **Jumlah Laporan Draft**: Menampilkan **total seluruh Laporan Bulanan berstatus Draft lintas semua periode** (dengan keterangan opsional jumlah **Draft** pada periode terpilih), disertai tautan cepat menuju halaman daftar **Laporan Bulanan** yang sudah terfilter status **Draft**.

- **FR-4.3 Ringkasan per Properti**
    - Bagian ini selalu menampilkan **ketiga Properti** secara konsisten untuk **Periode Laporan** terpilih:
        - Jika sudah memiliki laporan **Final**: tampilkan status `Final`, `Unit Terisi / Total Unit`, `Tingkat Hunian (%)`, `Sewa Diterima`, dan `Tunggakan`.
        - Jika memiliki laporan berstatus **Draft**: tampilkan badge **`Masih Draft`** dan nilai angka metrik **`—`** (bukan `Rp 0` atau `0%`).
        - Jika belum memiliki laporan sama sekali pada periode tersebut: tampilkan badge **`Belum Dilaporkan`** dan nilai angka metrik **`—`** (bukan `Rp 0` atau `0%`).

---

## 6. Kebutuhan Non-Fungsional & Batasan Teknis

- **Arsitektur & Stack**: Mengikuti fondasi repositori saat ini (Laravel + Inertia React + Laravel Fortify).
- **Keamanan & Otorisasi**: Pembatasan akses berdasarkan peran (**Admin Properti** vs **Manajer Operasional**) dan penguncian laporan **Final** wajib ditegakkan di sisi _backend_ (bukan hanya menyembunyikan tombol di _frontend_).
- **Validasi Data**: Seluruh aturan validasi (tipe bilangan bulat, nominal `≥ 0`, batas `Unit Terisi`, keunikan periode per **Properti**) wajib divalidasi di sisi _server_ sekaligus memberikan umpan balik yang jelas di sisi _client_.
- **Format & Lokalitas**: Seluruh teks UI berbahasa Indonesia, format mata uang menggunakan Rupiah tanpa desimal (contoh: `Rp 12.500.000`), dan persentase **Tingkat Hunian** menggunakan format koma desimal Indonesia (contoh: `88,9%`).
- **Kosakata Konsisten**: Seluruh label UI, dokumentasi, dan pesan validasi merujuk pada [GLOSSARY.md](../GLOSSARY.md).

---

## 7. Kriteria Penerimaan (_Acceptance Criteria_)

### Autentikasi & Akses

- [ ] Tamu yang mengakses `/` atau `/dashboard` atau halaman **Laporan Bulanan** langsung diarahkan ke `/login`.
- [ ] Rute registrasi publik (`/register`), lupa/reset password via email, dan pengaturan 2FA tidak dapat diakses.
- [ ] **Staf** yang sudah login dan mengakses `/` diarahkan ke `/dashboard`.
- [ ] **Staf** dapat melakukan login, logout, dan memperbarui profil serta password sendiri.

### Hak Akses (RBAC)

- [ ] **Manajer Operasional** dapat melihat Dashboard serta daftar dan detail **Laporan Bulanan**, tetapi permintaan buat/ubah/hapus/finalisasi/buka kembali ditolak oleh _backend_ (`403 Forbidden`) dan kontrol aksinya tidak ditampilkan di UI.
- [ ] **Admin Properti** dapat melakukan seluruh aksi manajemen **Laporan Bulanan** sesuai statusnya.

### Manajemen & Penguncian Laporan Bulanan

- [ ] Sistem menolak pembuatan **Laporan Bulanan** ganda untuk kombinasi (`Properti`, `Bulan`, `Tahun`) yang sama dengan pesan validasi yang jelas.
- [ ] Sistem menolak `Unit Terisi < 0` atau `Unit Terisi > Total Unit` **Properti** terkait.
- [ ] Sistem menolak `Sewa Diterima` atau `Tunggakan` bernilai negatif atau desimal.
- [ ] Permintaan ubah atau hapus langsung terhadap **Laporan Bulanan** berstatus **Final** ditolak oleh _backend_ hingga statusnya dikembalikan ke **Draft**.
- [ ] Aksi hapus, finalisasi, dan buka kembali menampilkan dialog konfirmasi sebelum dijalankan.
- [ ] Metadata `Dibuat oleh`, `Terakhir diubah oleh`, dan `Difinalisasi pada` terisi otomatis sesuai aksi yang dilakukan.
- [ ] Halaman daftar **Laporan Bulanan** mendukung filter **Properti**, **Periode Laporan**, dan status (**Draft**/**Final**) serta diurutkan dari periode terbaru.

### Dashboard Ringkasan

- [ ] Dashboard memfilter metrik utama dan ringkasan per **Properti** berdasarkan satu **Periode Laporan** terpilih (default bulan berjalan, atau bulan terakhir yang memiliki laporan bila bulan berjalan kosong).
- [ ] Mengubah atau menambah laporan berstatus **Draft** tidak mengubah angka **Total Sewa Diterima**, **Total Tunggakan**, maupun **Tingkat Hunian Semua Properti** pada Dashboard, namun memperbarui indikator **Jumlah Laporan Draft**.
- [ ] Ketika baru 2 dari 3 **Properti** berstatus **Final**, **Tingkat Hunian** dihitung secara berbobot hanya dari 2 **Properti** tersebut dan menampilkan label **`"Dari 2/3 properti final"`**.
- [ ] Ketika `0/3` **Properti** berstatus **Final**, metrik utama menampilkan `—` dan label **`"Dari 0/3 properti final"`**.
- [ ] Kartu **Jumlah Laporan Draft** menghitung total **Draft** lintas semua periode dan menyediakan tautan cepat ke daftar laporan terfilter **Draft**.
- [ ] Bagian Ringkasan per **Properti** selalu menampilkan Griya Bintaro, Kos Margonda, dan Apartemen BSD; **Properti** yang belum **Final** diberi badge **`Masih Draft`** atau **`Belum Dilaporkan`** dengan nilai **`—`**.

---

## 8. Pertanyaan Terbuka

| No  | Pertanyaan                                                                                                                                                                                                                                                                                  | Asumsi Saat Ini                                                                                         | Prioritas | Pihak Konfirmasi                     |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- | :-------: | ------------------------------------ |
| 1   | **Target waktu _reporting_ manual di dokumen brief:** Angka target _"Waktu reporting manual turun menjadi \_\_\_, diukur 3 bulan setelah aplikasi dipakai"_ terpotong/kosong pada brief sumber. Apakah target resmi klien adalah **≤ 2 jam/bulan** atau angka lain (mis. ≤ 4 jam/bulan)?    | ≤ 2 jam/bulan                                                                                           |  Tinggi   | Klien (Teduh Properti)               |
| 2   | **Daftar akun awal Staf & pembagian Admin:** Siapa saja **Staf** yang perlu dibuatkan akun pada _seeder_ awal (nama, email, dan peran **Admin Properti** / **Manajer Operasional**)? Apakah 1–2 admin pusat menginput ketiga **Properti** atau tiap **Properti** memiliki admin tersendiri? | Akun awal dibuat via _seeder_/CLI; semua **Admin Properti** dapat mengelola laporan ketiga **Properti** |  Tinggi   | Klien (Teduh Properti)               |
| 3   | **Kebutuhan data historis dari Excel:** Apakah data **Laporan Bulanan** beberapa bulan terakhir dari rekap Excel perlu dimasukkan sebelum _go-live_ untuk pembanding di Dashboard, atau pencatatan dimulai bersih dari bulan pertama pemakaian?                                             | Dimulai bersih dari bulan pertama pemakaian                                                             |  Sedang   | Manajer Operasional / Admin Properti |
| 4   | **Rencana perubahan jumlah Properti atau Total Unit:** Apakah dalam 3–6 bulan ke depan ada rencana penambahan **Properti** baru atau perubahan kapasitas **Total Unit** (mis. renovasi) yang memerlukan fitur kelola master data lebih cepat?                                               | 3 **Properti** tetap via _seeder_ selama Fase Awal                                                      |  Rendah   | Klien (Teduh Properti)               |
| 5   | **Tenggat waktu bulanan finalisasi laporan (_cutoff date_):** Apakah ada tanggal batas tiap bulan (mis. tanggal 5 bulan berikutnya) untuk memastikan seluruh **Laporan Bulanan** sudah berstatus **Final**?                                                                                 | Belum ada batas tanggal otomatis di sistem; dipantau lewat kartu **Jumlah Laporan Draft**               |  Rendah   | Manajer Operasional                  |

---

## 9. Referensi Dokumen

- [Client Brief — Teduh Properti Rental Report](<./Project brief-Teduh Properti Rental Report.md>)
- [Glosarium Domain (`GLOSSARY.md`)](../GLOSSARY.md)
- [ADR-0001 — Pelaporan Agregat Bulanan per Properti tanpa Entitas Unit Individual atau Penyewa](./adr/0001-aggregate-monthly-property-reports.md)
- [ADR-0002 — Metrik Dashboard Hanya dari Laporan Final dan Penguncian Laporan Final](./adr/0002-final-only-dashboard-and-report-locking.md)
