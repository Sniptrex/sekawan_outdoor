# Sekawan Outdoor: Sistem Penyewaan Alat Outdoor

React + Tailwind CSS (frontend), Express (backend), MySQL (database).

Implementasi ulang berdasarkan rancangan dalam skripsi Raya Muhammad Haqqi An-Nazily tentang sistem penyewaan di Toko Sekawan Outdoor Tangerang. Data contoh bersifat fiktif.

## Menjalankan di Codespace

```bash
npm install
npm run db      # menyalakan MySQL di Docker (port 3307)
npm start       # build lalu jalan di port 3000
```

Buka port **3000** dari tab Ports. Tabel dan data contoh dibuat otomatis saat pertama kali jalan.

Butuh data contoh yang banyak? Jalankan `npm run dummy` sekali untuk menambah alat, pelanggan, transaksi, dan notifikasi fiktif. Semua pelanggan dummy memakai password `pelanggan123`.

| Peran | Username | Password |
|---|---|---|
| Admin | `admin` | `admin123` |
| Pelanggan | `pelanggan` | `pelanggan123` |

Password ini hanya untuk demo, jadi biarkan port tetap **Private**. Ganti sebelum dipakai sungguhan.

Memakai MySQL sendiri: salin `.env.example` menjadi `.env` lalu sesuaikan.

## Fitur

- **Admin:** dashboard, data alat, kategori, transaksi sewa, pembayaran dan kwitansi, pengembalian dan denda, akun pelanggan, laporan (PDF/CSV), notifikasi.
- **Pelanggan:** registrasi, dashboard, ketersediaan alat dan estimasi biaya, keranjang, pemesanan, riwayat, notifikasi.

## Catatan

- QRIS hanya **simulasi**, tidak ada pembayaran sungguhan.
- Tarif denda adalah asumsi (skripsi tidak menyebut angka). Ubah di `server/rules.js`.
- Ikon alat dipakai sebagai gambar bawaan. Foto asli bisa diunggah dari menu Data Alat.

## Pengujian

Saat server menyala, di terminal lain: `npm test` (19 skenario black box dari skripsi dan pemeriksaan tambahan). Tes ini menambah data uji ke database.
