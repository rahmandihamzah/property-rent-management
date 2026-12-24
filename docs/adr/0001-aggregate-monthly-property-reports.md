# Pelaporan Agregat Bulanan per Properti tanpa Entitas Unit Individual atau Penyewa

Pada Fase Awal, sistem hanya mencatat satu **Laporan Bulanan** agregat untuk setiap kombinasi **Properti** dan **Periode Laporan** yang diinput manual oleh **Admin Properti** (**Unit Terisi**, **Sewa Diterima**, dan **Tunggakan**), tanpa memodelkan entitas **Unit** individual, penyewa, kontrak sewa, pemilik properti, atau transaksi pembayaran. Keputusan ini dipilih agar Teduh Properti dapat segera menggantikan rekap manual WhatsApp dan Excel (±16 jam/bulan menjadi ≤ 2 jam/bulan) dengan kompleksitas minimal, sementara pembayaran online, portal pemilik, dan pengingat tagihan memang ditunda ke fase berikutnya.

## Considered Options

- **Memodelkan entitas `units`, `tenants`, `leases`, dan `payments` sejak awal** untuk menghitung agregat **Laporan Bulanan** secara otomatis. Ditolak karena menambah beban input operasional harian yang belum dibutuhkan pada Fase Awal dan melampaui ruang lingkup klien.

## Consequences

- Data **Tunggakan** bersifat nominal per **Periode Laporan**, bukan saldo buku besar per penyewa atau akumulasi lintas bulan.
- Apabila fase berikutnya membutuhkan pelacakan per **Unit**, penyewa, atau pembayaran online, pengembangan tersebut akan memerlukan skema baru yang berdampingan atau migrasi dari data agregat historis.
