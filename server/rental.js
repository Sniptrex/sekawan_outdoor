import { randomUUID } from 'node:crypto'
import { q, one } from './db.js'
import { fail } from './util.js'
import { cekIsian, dataKurang, today, daysBetween, isDate, rupiah, semuaPengenal } from './rules.js'

export const log = (teks, c) => q('INSERT INTO aktivitas (teks) VALUES (?)', [teks], c)
export const notify = (id_user, id_penyewaan, judul, pesan, jenis, c) =>
  q('INSERT INTO notifikasi (id_user,id_penyewaan,judul,pesan,jenis) VALUES (?,?,?,?,?)', [id_user, id_penyewaan, judul, pesan, jenis], c)
export const notifyAdmins = async (id, judul, pesan, c) => {
  for (const a of await q("SELECT id_user FROM users WHERE role='admin'", [], c)) await notify(a.id_user, id, judul, pesan, 'penyewaan', c)
}
export const userOf = async (id_pelanggan, c) => (await one('SELECT id_user FROM pelanggan WHERE id_pelanggan=?', [id_pelanggan], c)).id_user

export async function changeStock(id_alat, delta, jenis, c, totalDelta = 0) {
  const a = await one('SELECT * FROM alat WHERE id_alat=? FOR UPDATE', [id_alat], c)
  const after = a.stok_tersedia + delta
  if (after < 0) fail(`Stok ${a.nama_alat} tidak mencukupi (tersisa ${a.stok_tersedia})`)
  const total = a.stok_total + totalDelta
  await q('UPDATE alat SET stok_tersedia=?, stok_total=?, status=? WHERE id_alat=?', [after, total, after > 0 && a.kondisi !== 'rusak' ? 'tersedia' : 'tidak_tersedia', id_alat], c)
  await q('INSERT INTO histori_stok (id_alat,jumlah,jenis,stok_sebelum,stok_sesudah) VALUES (?,?,?,?,?)', [id_alat, delta, jenis, a.stok_tersedia, after], c)
}

export function duration(tgl_sewa, tgl_kembali) {
  if (!isDate(tgl_sewa) || !isDate(tgl_kembali)) fail('Tanggal sewa dan tanggal kembali wajib diisi')
  if (tgl_kembali < tgl_sewa) fail('Tanggal kembali tidak boleh sebelum tanggal sewa')
  return Math.max(1, daysBetween(tgl_sewa, tgl_kembali))
}

export async function createRental(id_pelanggan, b, items, c) {
  if (!items?.length) fail('Pilih minimal satu alat')
  const penyewa = await one('SELECT u.*, p.alamat FROM pelanggan p JOIN users u USING(id_user) WHERE p.id_pelanggan=?', [id_pelanggan], c)
  if (!penyewa) fail('Pelanggan tidak ditemukan', 404)
  const kurang = dataKurang(penyewa)
  if (kurang.length) fail(`Data diri pelanggan belum lengkap: ${kurang.join(', ')}. Lengkapi dulu sebelum menyewa.`)
  const jaminan = b.jenis_jaminan || penyewa.jenis_pengenal
  if (!Object.hasOwn(semuaPengenal(penyewa), jaminan)) fail(`${jaminan} belum tersimpan di data diri, pilih tanda pengenal lain sebagai jaminan`)
  const salah = cekIsian({ catatan: b.catatan })
  if (salah) fail(salah)
  const durasi = duration(b.tgl_sewa, b.tgl_kembali)
  if (b.tgl_sewa < today()) fail('Tanggal sewa tidak boleh di masa lalu')
  if (!['cash', 'qris', 'transfer'].includes(b.metode_pembayaran)) fail('Pilih metode pembayaran')
  let total = 0
  const rows = []
  for (const it of items) {
    const jumlah = Number(it.jumlah)
    const a = await one('SELECT * FROM alat WHERE id_alat=? FOR UPDATE', [it.id_alat], c)
    if (!a || !Number.isInteger(jumlah) || jumlah < 1) fail('Data alat atau jumlah tidak valid')
    if (a.kondisi === 'rusak') fail(`${a.nama_alat} sedang tidak bisa disewa`)
    const sub = a.harga_sewa * jumlah * durasi
    total += sub
    rows.push([a.id_alat, jumlah, a.harga_sewa, sub])
  }
  // nomor memakai id dari database agar tidak kembar saat ada pesanan bersamaan
  const sementara = randomUUID()
  const r = await q(`INSERT INTO penyewaan (id_pelanggan,no_transaksi,nomor_invoice,tgl_sewa,tgl_kembali,jadwal_pengambilan,durasi_hari,total_harga,jenis_jaminan,metode_pembayaran,catatan) VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
    [id_pelanggan, sementara, sementara, b.tgl_sewa, b.tgl_kembali, b.jadwal_pengambilan || null, durasi, total, jaminan, b.metode_pembayaran, b.catatan || ''], c)
  const d = today().replaceAll('-', '')
  const seri = String(r.insertId).padStart(3, '0')
  const invoice = `INV-${d.slice(2)}-${seri}`
  const kode = `TRX-SKW-${d.slice(4)}-${seri}`
  await q('UPDATE penyewaan SET no_transaksi=?, nomor_invoice=? WHERE id_penyewaan=?', [kode, invoice, r.insertId], c)
  for (const row of rows) {
    await q('INSERT INTO detail_penyewaan (id_penyewaan,id_alat,jumlah,harga_sewa,total_harga) VALUES (?,?,?,?,?)', [r.insertId, ...row], c)
    await changeStock(row[0], -row[1], 'keluar', c)
  }
  await notify(await userOf(id_pelanggan, c), r.insertId, 'Pesanan Berhasil Dibuat', `Pesanan ${invoice} senilai ${rupiah(total)} dibuat. Tunjukkan kode transaksi ${kode} ke kasir saat pengambilan alat.`, 'penyewaan', c)
  return { id_penyewaan: r.insertId, nomor_invoice: invoice, no_transaksi: kode, total_harga: total }
}

export async function restock(id, c) {
  for (const d of await q('SELECT * FROM detail_penyewaan WHERE id_penyewaan=?', [id], c)) await changeStock(d.id_alat, d.jumlah, 'masuk', c)
}

export async function pay(rental, jenis, metode, jumlah, tagihan, c) {
  if (!['cash', 'qris', 'transfer'].includes(metode)) fail('Pilih metode pembayaran')
  if (!Number.isFinite(jumlah) || jumlah < tagihan) fail(`Jumlah pembayaran kurang dari tagihan ${rupiah(tagihan)}`)
  const ref = `KW-${jenis === 'denda' ? 'D' : 'S'}-${rental.id_penyewaan}-${Date.now().toString(36).toUpperCase()}`
  await q('INSERT INTO pembayaran (id_penyewaan,jenis_pembayaran,metode_pembayaran,jumlah_bayar,kembalian,kode_referensi,tgl_pembayaran) VALUES (?,?,?,?,?,?,NOW())',
    [rental.id_penyewaan, jenis, metode, jumlah, jumlah - tagihan, ref], c)
  await notify(await userOf(rental.id_pelanggan, c), rental.id_penyewaan, jenis === 'denda' ? 'Denda Lunas' : 'Pembayaran Berhasil', `Pembayaran ${rental.nomor_invoice} sebesar ${rupiah(tagihan)} sudah diterima.`, 'pembayaran', c)
  await log(`Pembayaran ${jenis} ${rental.no_transaksi} lunas`, c)
  return ref
}

export async function reminders() {
  const rows = await q(`SELECT s.*, p.id_user FROM penyewaan s JOIN pelanggan p USING(id_pelanggan)
    LEFT JOIN pengembalian k USING(id_penyewaan)
    WHERE k.id_pengembalian IS NULL AND s.status_penyewaan IN ('diproses','aktif') AND s.tgl_kembali <= DATE_ADD(?, INTERVAL 1 DAY)
    AND NOT EXISTS (SELECT 1 FROM notifikasi n WHERE n.id_penyewaan=s.id_penyewaan AND n.judul='Pengingat Pengembalian')`, [today()])
  for (const s of rows) await notify(s.id_user, s.id_penyewaan, 'Pengingat Pengembalian', `Batas pengembalian ${s.nomor_invoice} adalah ${s.tgl_kembali}. Kembalikan tepat waktu agar tidak terkena denda.`, 'pengembalian')
}

const base = `SELECT s.*, u.nama_lengkap pelanggan,
  EXISTS(SELECT 1 FROM pembayaran b WHERE b.id_penyewaan=s.id_penyewaan AND b.jenis_pembayaran='sewa') lunas,
  k.tgl_pengembalian, k.total_denda, k.status status_pengembalian, k.hari_terlambat
  FROM penyewaan s JOIN pelanggan p USING(id_pelanggan) JOIN users u USING(id_user) LEFT JOIN pengembalian k USING(id_penyewaan)`
export const rentals = (where = '1', args = []) => q(`${base} WHERE ${where} ORDER BY s.id_penyewaan DESC`, args)
export async function rentalDetail(id, c) {
  const s = await one(`${base} WHERE s.id_penyewaan=?`, [id], c)
  if (!s) fail('Transaksi tidak ditemukan', 404)
  s.items = await q('SELECT d.*, a.nama_alat, a.kode_alat FROM detail_penyewaan d JOIN alat a USING(id_alat) WHERE id_penyewaan=?', [id], c)
  s.pembayaran = await q('SELECT * FROM pembayaran WHERE id_penyewaan=?', [id], c)
  s.pengembalian = await q('SELECT d.*, a.nama_alat FROM detail_pengembalian d JOIN pengembalian k USING(id_pengembalian) JOIN alat a USING(id_alat) WHERE k.id_penyewaan=?', [id], c)
  return s
}
