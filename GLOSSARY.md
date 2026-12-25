# Teduh Properti — Pelaporan Sewa

Domain pencatatan **Laporan Bulanan** sewa dan pemantauan ringkasan performa seluruh **Properti** yang dikelola oleh Teduh Properti. Glosarium ini menjadi rujukan istilah baku bagi **Staf** dan tim pengembang agar bahasa bisnis tetap seragam.

## Language

**Properti**:
Aset sewa yang dikelola oleh Teduh Properti dan memiliki kapasitas **Total Unit** tertentu (seperti Griya Bintaro, Kos Margonda, dan Apartemen BSD).
_Avoid_: Gedung, lokasi, aset, kos, apartemen

**Unit**:
Satuan hunian yang disewakan di dalam sebuah **Properti**, berlaku seragam baik untuk apartemen, rumah sewa, maupun kos.
_Avoid_: Kamar, ruangan, lot

**Total Unit**:
Kapasitas maksimum **Unit** yang tersedia untuk disewakan pada sebuah **Properti**.
_Avoid_: Kapasitas kamar, jumlah kamar

**Unit Terisi**:
Jumlah **Unit** pada sebuah **Properti** yang berpenghuni dalam suatu **Periode Laporan**.
_Avoid_: Kamar terisi, okupansi

**Tingkat Hunian**:
Rasio persentase **Unit Terisi** terhadap **Total Unit** pada suatu **Periode Laporan**, baik untuk satu **Properti** maupun agregat seluruh **Properti** yang telah berstatus **Final**.
_Avoid_: Okupansi rate, rasio kamar

**Periode Laporan**:
Kombinasi bulan dan tahun kalender yang menjadi cakupan pencatatan sebuah **Laporan Bulanan**.
_Avoid_: Bulan tagihan, siklus sewa

**Laporan Bulanan**:
Catatan agregat bulanan untuk satu **Properti** pada satu **Periode Laporan** yang memuat **Unit Terisi**, **Sewa Diterima**, **Tunggakan**, catatan opsional, dan status (**Draft** atau **Final**).
_Avoid_: Rekap, laporan kas, transaksi sewa

**Sewa Diterima**:
Total nominal pembayaran sewa dalam Rupiah yang berhasil diterima oleh sebuah **Properti** pada suatu **Periode Laporan**.
_Avoid_: Omzet, pendapatan bersih, pemasukan

**Tunggakan**:
Total nominal tagihan sewa dalam Rupiah untuk **Periode Laporan** tersebut yang belum dibayar oleh penyewa (bukan saldo akumulasi lintas bulan).
_Avoid_: Piutang kumulatif, utang penyewa, denda

**Draft**:
Status **Laporan Bulanan** yang masih dalam tahap pengisian atau pengecekan oleh **Admin Properti**, dapat diubah atau dihapus, dan belum dihitung dalam metrik utama ringkasan manajemen.
_Avoid_: Pending, sementara, belum dicek

**Final**:
Status **Laporan Bulanan** yang telah selesai dicek oleh **Admin Properti**, terkunci dari perubahan atau penghapusan langsung (harus dikembalikan ke **Draft** untuk koreksi), dan menjadi satu-satunya sumber perhitungan metrik utama ringkasan manajemen.
_Avoid_: Terbit, published, selesai, approved

**Staf**:
Pengguna internal Teduh Properti yang memiliki akses resmi ke aplikasi, terdiri dari **Admin Properti** dan **Manajer Operasional**.
_Avoid_: User, karyawan, akun, tamu

**Admin Properti**:
**Staf** yang berwenang mencatat, mengubah, menghapus, memfinalisasi, dan membuka kembali **Laporan Bulanan**, serta memantau ringkasan seluruh **Properti**.
_Avoid_: Operator, inputter, penjaga properti

**Manajer Operasional**:
**Staf** yang memantau ringkasan performa seluruh **Properti** dan melihat **Laporan Bulanan** secara _read-only_.
_Avoid_: Viewer, supervisor, pemilik properti
