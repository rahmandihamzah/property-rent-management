# Metrik Dashboard Hanya dari Laporan Final dan Penguncian Laporan Final

Metrik utama Dashboard (**Sewa Diterima**, **Tunggakan**, **Tingkat Hunian**, dan ringkasan per **Properti**) hanya mengagregasi **Laporan Bulanan** berstatus **Final**, sedangkan laporan berstatus **Draft** dihitung secara terpisah pada indikator jumlah laporan **Draft**. Selain itu, **Laporan Bulanan** berstatus **Final** dikunci dari pengubahan dan penghapusan langsung sehingga harus dikembalikan ke status **Draft** oleh **Admin Properti** sebelum dikoreksi. Keputusan ini mencegah data yang belum selesai dicek mencemari ringkasan manajemen serta mencegah perubahan atau penghapusan tidak sengaja pada laporan yang sudah disahkan.

## Considered Options

- **Menjadikan status Draft/Final sekadar label visual**, di mana seluruh laporan tetap ikut dihitung di Dashboard dan bebas diubah atau dihapus kapan saja. Ditolak karena menghilangkan jaminan keandalan data bagi **Manajer Operasional**.

## Consequences

- Ketika baru sebagian **Properti** memiliki laporan **Final** pada **Periode Laporan** terpilih, **Tingkat Hunian** agregat hanya dihitung dari **Properti** yang sudah **Final** dengan konteks eksplisit `"Dari X/3 properti final"` (atau `—` bila belum ada yang **Final**).
- **Properti** tanpa laporan **Final** pada **Periode Laporan** terpilih tetap ditampilkan di ringkasan per **Properti** dengan penanda `Masih Draft` atau `Belum Dilaporkan` dan nilai angka `—`, bukan `Rp 0` atau `0%`.
