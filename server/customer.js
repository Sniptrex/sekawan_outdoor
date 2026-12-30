import { Router } from 'express'
import { q, one, tx } from './db.js'
import { fail, route } from './util.js'
import { createRental, rentals, rentalDetail, pay, notifyAdmins, log } from './rental.js'

const r = Router()
const catalog = `SELECT a.*, k.nama_kategori FROM alat a JOIN kategori_alat k USING(id_kategori)`
const mine = async (req) => {
  const s = await rentalDetail(req.params.id)
  if (s.id_pelanggan !== req.user.id_pelanggan) fail('Transaksi tidak ditemukan', 404)
  return s
}
const cart = (id) => q(`SELECT c.jumlah, a.id_alat, a.nama_alat, a.harga_sewa, a.stok_tersedia, a.foto FROM keranjang c JOIN alat a USING(id_alat) WHERE id_pelanggan=?`, [id])

r.get('/dashboard', route(async (req) => {
  const id = req.user.id_pelanggan
  const list = await rentals('s.id_pelanggan=?', [id])
  return {
    aktif: list.filter((s) => !['selesai', 'dibatalkan'].includes(s.status_penyewaan)).length,
    total: list.length,
    keranjang: (await cart(id)).length,
    notifikasi: (await one('SELECT COUNT(*) n FROM notifikasi WHERE id_user=? AND dibaca=0', [req.user.id_user])).n,
    rekomendasi: await q(`${catalog} WHERE a.status='tersedia' ORDER BY a.stok_tersedia DESC LIMIT 4`),
    terbaru: list.slice(0, 3),
  }
}))
r.get('/alat', route((req) => {
  const s = `%${req.query.q || ''}%`
  return q(`${catalog} WHERE a.nama_alat LIKE ? OR a.kode_alat LIKE ? OR k.nama_kategori LIKE ? ORDER BY a.status, a.id_alat DESC`, [s, s, s])
}))
r.get('/cart', route((req) => cart(req.user.id_pelanggan)))
r.put('/cart/:id', route(async (req) => {
  const id = req.user.id_pelanggan
  const a = await one('SELECT * FROM alat WHERE id_alat=?', [req.params.id])
  if (!a) fail('Alat tidak ditemukan', 404)
  const old = (await one('SELECT jumlah FROM keranjang WHERE id_pelanggan=? AND id_alat=?', [id, a.id_alat]))?.jumlah || 0
  const n = req.body.add ? old + Number(req.body.add) : Number(req.body.jumlah)
  if (!Number.isInteger(n) || n < 0) fail('Jumlah tidak valid')
  if (n === 0) await q('DELETE FROM keranjang WHERE id_pelanggan=? AND id_alat=?', [id, a.id_alat])
  else {
    if (n > a.stok_tersedia || a.kondisi === 'rusak') fail(`Stok tidak mencukupi. ${a.nama_alat} tersedia ${a.stok_tersedia}.`)
    await q('INSERT INTO keranjang (id_pelanggan,id_alat,jumlah) VALUES (?,?,?) ON DUPLICATE KEY UPDATE jumlah=?', [id, a.id_alat, n, n])
  }
  return cart(id)
}))
r.post('/checkout', route((req) => tx(async (c) => {
  const id = req.user.id_pelanggan
  const items = await q('SELECT id_alat, jumlah FROM keranjang WHERE id_pelanggan=?', [id], c)
  if (!items.length) fail('Keranjang masih kosong')
  const s = await createRental(id, req.body, items, c)
  await q('DELETE FROM keranjang WHERE id_pelanggan=?', [id], c)
  await notifyAdmins(s.id_penyewaan, 'Pesanan Masuk', `${req.user.nama_lengkap} membuat pesanan ${s.nomor_invoice}.`, c)
  await log(`Pesanan baru ${s.nomor_invoice} dari ${req.user.nama_lengkap}`, c)
  return s
})))
r.get('/rentals', route((req) => rentals('s.id_pelanggan=?', [req.user.id_pelanggan])))
r.get('/rentals/:id', route(mine))
// Simulasi: tidak ada uang yang berpindah
r.post('/rentals/:id/qris', route(async (req) => {
  await mine(req)
  return tx(async (c) => {
    const s = await one('SELECT * FROM penyewaan WHERE id_penyewaan=? FOR UPDATE', [req.params.id], c)
    if (s.metode_pembayaran !== 'qris' || s.status_penyewaan !== 'menunggu') fail('Pesanan ini tidak bisa dibayar lewat QRIS')
    await pay(s, 'sewa', 'qris', s.total_harga, s.total_harga, c)
    await q("UPDATE penyewaan SET status_penyewaan='diproses' WHERE id_penyewaan=?", [s.id_penyewaan], c)
    return { ok: true }
  })
}))
export default r
