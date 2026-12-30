import { q } from './db.js'
import { today } from './rules.js'

const geser = (tgl, n) => new Date(Date.parse(tgl) + n * 86400000).toISOString().slice(0, 10)
const jarak = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000)
const kecil = (...t) => t.sort()[0]

// geser penyewaan contoh yang tanggalnya melewati hari ini ke masa lalu. Lama sewa, harga, dan urutan pesanan tidak berubah.
// Hanya menyentuh baris buatan dummy.js (dibuat tepat di detik 00, jadwal ambil tepat jam 10:00), bukan pesanan yang dibuat lewat web.
export async function rapikanTanggal(c) {
  const hari = today()
  const rows = await q(`SELECT s.*, k.tgl_pengembalian FROM penyewaan s JOIN pelanggan p USING(id_pelanggan) JOIN users u USING(id_user) LEFT JOIN pengembalian k USING(id_penyewaan)
    WHERE u.email LIKE '%@email.test' AND SECOND(s.created_at)=0 AND s.jadwal_pengambilan=CONCAT(s.tgl_sewa,' 10:00:00') ORDER BY s.id_penyewaan DESC`, [], c)
  if (!rows.some((s) => s.tgl_kembali > hari || (s.tgl_pengembalian || '') > hari)) return 0
  let batas = geser(hari, -1), jumlah = 0
  for (const s of rows) {
    const akhir = [s.tgl_kembali, s.tgl_pengembalian || ''].sort()[1]
    const n = Math.min(0, jarak(akhir, hari)), sewa = geser(s.tgl_sewa, n), lama = s.created_at.slice(0, 10)
    // dipesan sebelum disewa, dan tidak lebih baru dari pesanan sesudahnya
    const dibuat = batas = kecil(lama, sewa, batas)
    if (!n && dibuat === lama) continue
    jumlah++
    const waktu = dibuat + s.created_at.slice(10), d = dibuat.replaceAll('-', ''), seri = s.nomor_invoice.split('-')[2]
    const invoice = `INV-${d.slice(2)}-${seri}`, trx = `TRX-SKW-${d.slice(4)}-${seri}`, id = s.id_penyewaan
    await q('UPDATE penyewaan SET tgl_sewa=?, tgl_kembali=?, jadwal_pengambilan=?, created_at=?, nomor_invoice=?, no_transaksi=? WHERE id_penyewaan=?', [sewa, geser(s.tgl_kembali, n), `${sewa} 10:00:00`, waktu, invoice, trx, id], c)
    if (s.tgl_pengembalian) await q('UPDATE pengembalian SET tgl_pengembalian=? WHERE id_penyewaan=?', [geser(s.tgl_pengembalian, n), id], c)
    await q('UPDATE pembayaran SET tgl_pembayaran=? WHERE id_penyewaan=? AND tgl_pembayaran=?', [waktu, id, s.created_at], c)
    await q('UPDATE histori_stok SET created_at=? WHERE created_at=? AND id_alat IN (SELECT id_alat FROM detail_penyewaan WHERE id_penyewaan=?)', [waktu, s.created_at, id], c)
    await q('UPDATE notifikasi SET created_at=? WHERE id_penyewaan=? AND created_at=?', [waktu, id, s.created_at], c)
    await q('UPDATE notifikasi SET pesan=REPLACE(REPLACE(REPLACE(pesan,?,?),?,?),?,?) WHERE id_penyewaan=?', [s.nomor_invoice, invoice, s.no_transaksi, trx, s.tgl_kembali, geser(s.tgl_kembali, n), id], c)
    await q('UPDATE aktivitas SET created_at=? WHERE created_at=? AND teks LIKE ?', [waktu, s.created_at, `%${s.nomor_invoice}%`], c)
    await q('UPDATE aktivitas SET teks=REPLACE(REPLACE(teks,?,?),?,?) WHERE teks LIKE ? OR teks LIKE ?', [s.nomor_invoice, invoice, s.no_transaksi, trx, `%${s.nomor_invoice}%`, `%${s.no_transaksi}%`], c)
  }
  return jumlah
}
