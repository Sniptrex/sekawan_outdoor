import { Router } from 'express'
import PDFDocument from 'pdfkit'
import bcrypt from 'bcryptjs'
import { q, one, tx } from './db.js'
import { fail, route } from './util.js'
import { MAKS } from './batas.js'
import { cekIsian, dataKurang, semuaPengenal, ubahPengenal, DENDA, today, daysBetween, isDate, rupiah } from './rules.js'
import { createRental, changeStock, restock, rentals, rentalDetail, pay, notify, userOf, log, duration } from './rental.js'

export default function admin(createCustomer) {
  const r = Router()
  const ok = { ok: true }
  const batasi = (b) => { const salah = cekIsian(b); if (salah) fail(salah) }
  const like = (req) => `%${req.query.q || ''}%`

  r.get('/dashboard', route(async () => ({
    tersedia: (await one('SELECT COALESCE(SUM(stok_tersedia),0) n FROM alat')).n,
    masuk: (await one("SELECT COUNT(*) n FROM penyewaan WHERE status_penyewaan IN ('menunggu','diproses')")).n,
    belumBayar: (await rentals("s.status_penyewaan<>'dibatalkan'")).filter((s) => !s.lunas).length,
    pendapatan: (await one('SELECT COALESCE(SUM(jumlah_bayar-kembalian),0) n FROM pembayaran')).n,
    stok: await q(`SELECT k.nama_kategori, COALESCE(SUM(a.stok_tersedia),0) tersedia, COALESCE(SUM(a.stok_total),0) total
      FROM kategori_alat k LEFT JOIN alat a USING(id_kategori) GROUP BY k.id_kategori ORDER BY k.nama_kategori`),
    aktivitas: await q('SELECT * FROM aktivitas ORDER BY id DESC LIMIT 8'),
  })))

  // Kategori
  r.get('/kategori', route((req) => q(`SELECT k.*, COUNT(a.id_alat) jumlah_alat FROM kategori_alat k LEFT JOIN alat a USING(id_kategori)
    WHERE k.nama_kategori LIKE ? OR k.deskripsi LIKE ? GROUP BY k.id_kategori ORDER BY k.id_kategori DESC`, [like(req), like(req)])))
  const saveKategori = route(async (req) => {
    const { nama_kategori, deskripsi = '' } = req.body
    if (!nama_kategori?.trim()) fail('Nama kategori wajib diisi')
    batasi(req.body)
    const id = req.params.id
    if (await one('SELECT 1 FROM kategori_alat WHERE nama_kategori=? AND id_kategori<>?', [nama_kategori.trim(), id || 0])) fail('Kategori sudah ada')
    if (id) await q('UPDATE kategori_alat SET nama_kategori=?, deskripsi=? WHERE id_kategori=?', [nama_kategori.trim(), deskripsi, id])
    else await q('INSERT INTO kategori_alat (nama_kategori,deskripsi) VALUES (?,?)', [nama_kategori.trim(), deskripsi])
    return ok
  })
  r.post('/kategori', saveKategori)
  r.put('/kategori/:id', saveKategori)
  r.delete('/kategori/:id', route(async (req) => {
    if (await one('SELECT 1 FROM alat WHERE id_kategori=?', [req.params.id])) fail('Kategori masih dipakai data alat')
    await q('DELETE FROM kategori_alat WHERE id_kategori=?', [req.params.id])
    return ok
  }))

  // Alat
  r.get('/alat', route((req) => q(`SELECT a.*, k.nama_kategori FROM alat a JOIN kategori_alat k USING(id_kategori)
    WHERE a.kode_alat LIKE ? OR a.nama_alat LIKE ? OR k.nama_kategori LIKE ? ORDER BY a.id_alat DESC`, [like(req), like(req), like(req)])))
  const saveAlat = route(async (req) => tx(async (c) => {
    const b = req.body
    const harga = Number(b.harga_sewa), total = Number(b.stok_total)
    if (!b.kode_alat?.trim() || !b.nama_alat?.trim() || !b.id_kategori || b.harga_sewa === '' || b.stok_total === '') fail('Kode, nama, kategori, harga, dan stok wajib diisi')
    batasi(b)
    if (harga > MAKS.harga || total > MAKS.stok) fail(`Harga maksimal ${rupiah(MAKS.harga)} dan stok maksimal ${MAKS.stok}`)
    if (!Number.isInteger(harga) || harga <= 0 || !Number.isInteger(total) || total < 0) fail('Harga atau stok tidak valid')
    const id = req.params.id
    if (await one('SELECT 1 FROM alat WHERE kode_alat=? AND id_alat<>?', [b.kode_alat.trim(), id || 0], c)) fail('Kode alat sudah digunakan')
    let disewa = 0
    if (id) {
      const old = await one('SELECT * FROM alat WHERE id_alat=? FOR UPDATE', [id], c)
      if (!old) fail('Alat tidak ditemukan', 404)
      disewa = old.stok_total - old.stok_tersedia
    }
    if (total < disewa) fail(`Stok total minimal ${disewa} karena sedang disewa`)
    const kondisi = ['baik', 'perlu_perawatan', 'rusak'].includes(b.kondisi) ? b.kondisi : 'baik'
    const vals = [b.id_kategori, b.kode_alat.trim(), b.nama_alat.trim(), b.deskripsi || '', harga, total, total - disewa, kondisi, total - disewa > 0 && kondisi !== 'rusak' ? 'tersedia' : 'tidak_tersedia', b.foto || null]
    const cols = 'id_kategori,kode_alat,nama_alat,deskripsi,harga_sewa,stok_total,stok_tersedia,kondisi,status,foto'
    if (id) await q(`UPDATE alat SET ${cols.split(',').map((x) => x + '=?')} WHERE id_alat=?`, [...vals, id], c)
    else await q(`INSERT INTO alat (${cols}) VALUES (?)`, [vals], c)
    return ok
  }))
  r.post('/alat', saveAlat)
  r.put('/alat/:id', saveAlat)
  r.delete('/alat/:id', route(async (req) => {
    if (await one('SELECT 1 FROM detail_penyewaan WHERE id_alat=?', [req.params.id])) fail('Alat sudah punya riwayat transaksi, tidak bisa dihapus. Ubah kondisinya menjadi rusak bila tidak disewakan.')
    await q('DELETE FROM alat WHERE id_alat=?', [req.params.id])
    return ok
  }))

  // Pelanggan
  r.get('/pelanggan', route(async (req) => (await q(`SELECT p.id_pelanggan, p.alamat, p.catatan, u.nama_lengkap, u.username, u.email, u.nomor_telepon, u.status, u.jenis_pengenal, u.nomor_pengenal, u.pengenal
    FROM pelanggan p JOIN users u USING(id_user) WHERE u.nama_lengkap LIKE ? OR u.username LIKE ? ORDER BY p.id_pelanggan DESC`, [like(req), like(req)])).map((p) => ({ ...p, pengenal: semuaPengenal(p), kurang: dataKurang(p) }))))
  r.post('/pelanggan', route(async (req) => { await tx((c) => createCustomer(req.body, c)); return ok }))
  r.put('/pelanggan/:id', route(async (req) => tx(async (c) => {
    const b = req.body
    const p = await one('SELECT id_user, u.jenis_pengenal, u.nomor_pengenal, u.pengenal FROM pelanggan JOIN users u USING(id_user) WHERE id_pelanggan=?', [req.params.id], c)
    if (!p) fail('Pelanggan tidak ditemukan', 404)
    if (!b.nama_lengkap?.trim() || !b.username?.trim() || !b.email?.trim()) fail('Nama, username, dan email wajib diisi')
    batasi(b)
    if (!/^\S+@\S+\.\S+$/.test(b.email)) fail('Format email tidak valid')
    if (await one('SELECT 1 FROM users WHERE (username=? OR email=?) AND id_user<>?', [b.username, b.email, p.id_user], c)) fail('Email atau username sudah digunakan')
    await q('UPDATE users SET nama_lengkap=?, username=?, email=?, nomor_telepon=?, status=? WHERE id_user=?', [b.nama_lengkap, b.username, b.email, b.nomor_telepon, b.status === 'nonaktif' ? 'nonaktif' : 'aktif', p.id_user], c)
    if (b.jenis_pengenal !== undefined || b.nomor_pengenal !== undefined) {
      const { error, kolom } = ubahPengenal(semuaPengenal(p), b.jenis_pengenal, b.nomor_pengenal)
      if (error) fail(error)
      await q('UPDATE users SET ? WHERE id_user=?', [kolom, p.id_user], c)
    }
    if (b.password) {
      await q('UPDATE users SET password=? WHERE id_user=?', [bcrypt.hashSync(b.password, 10), p.id_user], c)
    }
    await q('UPDATE pelanggan SET alamat=?, catatan=? WHERE id_pelanggan=?', [b.alamat || '', b.catatan || 'Pelanggan', req.params.id], c)
    return ok
  })))
  r.delete('/pelanggan/:id', route(async (req) => {
    if (await one('SELECT 1 FROM penyewaan WHERE id_pelanggan=?', [req.params.id])) fail('Pelanggan punya riwayat transaksi. Ubah statusnya menjadi nonaktif.')
    await q('DELETE u FROM users u JOIN pelanggan p USING(id_user) WHERE p.id_pelanggan=?', [req.params.id])
    return ok
  }))

  // Transaksi
  r.get('/rentals', route(async (req) => {
    const s = (req.query.q || '').toLowerCase()
    return (await rentals()).filter((x) => [x.nomor_invoice, x.no_transaksi, x.pelanggan, x.status_penyewaan, x.id_penyewaan].join(' ').toLowerCase().includes(s))
  }))
  r.get('/rentals/:id', route((req) => rentalDetail(req.params.id)))
  r.post('/rentals', route((req) => tx(async (c) => {
    if (!req.body.id_pelanggan) fail('Pelanggan wajib dipilih')
    const s = await createRental(req.body.id_pelanggan, req.body, req.body.items, c)
    await log(`Admin menambah transaksi ${s.nomor_invoice}`, c)
    return s
  })))
  r.put('/rentals/:id', route((req) => tx(async (c) => {
    const b = req.body, id = req.params.id
    const s = await one('SELECT * FROM penyewaan WHERE id_penyewaan=? FOR UPDATE', [id], c)
    if (!s) fail('Transaksi tidak ditemukan', 404)
    if (['selesai', 'dibatalkan'].includes(s.status_penyewaan) || await one('SELECT 1 FROM pengembalian WHERE id_penyewaan=?', [id], c)) fail('Transaksi ini sudah ditutup')
    batasi({ catatan: b.catatan })
    if (!['menunggu', 'diproses', 'aktif', 'dibatalkan'].includes(b.status_penyewaan)) fail('Status tidak valid')
    const durasi = duration(b.tgl_sewa, b.tgl_kembali)
    const paid = await one('SELECT 1 FROM pembayaran WHERE id_penyewaan=?', [id], c)
    if (paid && (durasi !== s.durasi_hari || b.status_penyewaan === 'dibatalkan')) fail('Sudah dibayar: durasi tidak bisa diubah dan pesanan tidak bisa dibatalkan')
    const items = await q('SELECT * FROM detail_penyewaan WHERE id_penyewaan=?', [id], c)
    let total = 0
    for (const d of items) {
      total += d.harga_sewa * d.jumlah * durasi
      await q('UPDATE detail_penyewaan SET total_harga=? WHERE id_detail=?', [d.harga_sewa * d.jumlah * durasi, d.id_detail], c)
    }
    await q('UPDATE penyewaan SET tgl_sewa=?, tgl_kembali=?, durasi_hari=?, total_harga=?, status_penyewaan=?, diambil=?, catatan=?, jenis_jaminan=? WHERE id_penyewaan=?',
      [b.tgl_sewa, b.tgl_kembali, durasi, total, b.status_penyewaan, b.diambil ? 1 : 0, b.catatan || '', b.jenis_jaminan || s.jenis_jaminan, id], c)
    if (b.status_penyewaan === 'dibatalkan') await restock(id, c)
    await notify(await userOf(s.id_pelanggan, c), id, 'Status Pesanan Diperbarui', `Pesanan ${s.nomor_invoice} kini berstatus ${b.status_penyewaan}.`, 'penyewaan', c)
    return ok
  })))
  r.delete('/rentals/:id', route((req) => tx(async (c) => {
    const s = await one('SELECT * FROM penyewaan WHERE id_penyewaan=? FOR UPDATE', [req.params.id], c)
    if (!s) fail('Transaksi tidak ditemukan', 404)
    const paid = await one('SELECT 1 FROM pembayaran WHERE id_penyewaan=?', [s.id_penyewaan], c)
    if (paid && s.status_penyewaan !== 'selesai') fail('Transaksi sudah dibayar dan masih berjalan, tidak bisa dihapus')
    if (!['selesai', 'dibatalkan'].includes(s.status_penyewaan)) {
      if (await one('SELECT 1 FROM pengembalian WHERE id_penyewaan=?', [s.id_penyewaan], c)) fail('Selesaikan pembayaran denda dulu')
      await restock(s.id_penyewaan, c)
    }
    await q('DELETE FROM penyewaan WHERE id_penyewaan=?', [s.id_penyewaan], c)
    return ok
  })))

  // Pembayaran di toko
  r.post('/rentals/:id/pay', route((req) => tx(async (c) => {
    const s = await one('SELECT * FROM penyewaan WHERE id_penyewaan=? FOR UPDATE', [req.params.id], c)
    if (!s || s.status_penyewaan === 'dibatalkan') fail('Transaksi tidak bisa dibayar')
    if (await one("SELECT 1 FROM pembayaran WHERE id_penyewaan=? AND jenis_pembayaran='sewa'", [s.id_penyewaan], c)) fail('Sudah lunas')
    const kode = await pay(s, 'sewa', req.body.metode, Number(req.body.jumlah), s.total_harga, c)
    if (s.status_penyewaan === 'menunggu') await q("UPDATE penyewaan SET status_penyewaan='diproses' WHERE id_penyewaan=?", [s.id_penyewaan], c)
    return { kode }
  })))

  // Pengembalian
  async function hitung(id, b, c) {
    const s = await rentalDetail(id, c)
    if (['selesai', 'dibatalkan'].includes(s.status_penyewaan) || s.status_pengembalian) fail('Pengembalian sudah diproses')
    if (!s.lunas) fail('Biaya sewa belum dibayar. Selesaikan di menu Pembayaran dulu.')
    if (!isDate(b.tgl_pengembalian) || b.tgl_pengembalian < s.tgl_sewa) fail('Tanggal pengembalian tidak valid')
    const telat = Math.max(0, daysBetween(s.tgl_kembali, b.tgl_pengembalian))
    let denda = 0
    const rows = s.items.map((d) => {
      const x = (b.items || []).find((i) => i.id_alat === d.id_alat)
      const jumlah = Number(x?.jumlah_kembali)
      if (!x || !Number.isInteger(jumlah) || jumlah < 0 || jumlah > d.jumlah) fail(`Jumlah kembali ${d.nama_alat} tidak valid`)
      const kondisi = ['baik', 'rusak_ringan', 'rusak_berat', 'hilang'].includes(x.kondisi) ? x.kondisi : 'baik'
      const hilang = kondisi === 'hilang' ? d.jumlah : d.jumlah - jumlah
      const item = hilang * d.harga_sewa * DENDA.hilang + (DENDA[kondisi] && kondisi !== 'hilang' ? DENDA[kondisi] * jumlah : 0)
      const late = telat * d.harga_sewa * d.jumlah * DENDA.telatPerHari
      denda += item + late
      return { ...d, jumlah_kembali: kondisi === 'hilang' ? 0 : jumlah, hilang, kondisi, item, late }
    })
    return { s, telat, denda, rows }
  }
  async function selesai(s, c) {
    await q("UPDATE penyewaan SET status_penyewaan='selesai' WHERE id_penyewaan=?", [s.id_penyewaan], c)
    await q("UPDATE pengembalian SET status='selesai' WHERE id_penyewaan=?", [s.id_penyewaan], c)
    await notify(await userOf(s.id_pelanggan, c), s.id_penyewaan, 'Pengembalian Selesai', `Pengembalian ${s.nomor_invoice} sudah selesai. Terima kasih.`, 'pengembalian', c)
    await log(`Pengembalian ${s.nomor_invoice} selesai`, c)
  }
  r.post('/rentals/:id/return/preview', route((req) => tx(async (c) => {
    const { telat, denda } = await hitung(req.params.id, req.body, c)
    return { telat, denda }
  })))
  r.post('/rentals/:id/return', route((req) => tx(async (c) => {
    await one('SELECT 1 FROM penyewaan WHERE id_penyewaan=? FOR UPDATE', [req.params.id], c)
    const { s, telat, denda, rows } = await hitung(req.params.id, req.body, c)
    const k = await q('INSERT INTO pengembalian (id_penyewaan,tgl_pengembalian,hari_terlambat,total_denda,status,catatan) VALUES (?,?,?,?,?,?)',
      [s.id_penyewaan, req.body.tgl_pengembalian, telat, denda, 'diproses', req.body.catatan || ''], c)
    await q('UPDATE penyewaan SET diambil=1 WHERE id_penyewaan=?', [s.id_penyewaan], c)
    for (const d of rows) {
      await q('INSERT INTO detail_pengembalian (id_pengembalian,id_alat,jumlah_kembali,kondisi,denda_item,denda_keterlambatan) VALUES (?,?,?,?,?,?)', [k.insertId, d.id_alat, d.jumlah_kembali, d.kondisi, d.item, d.late], c)
      if (d.kondisi === 'rusak_ringan' || d.kondisi === 'rusak_berat') await q('UPDATE alat SET kondisi=? WHERE id_alat=?', ['perlu_perawatan', d.id_alat], c)
      // unit yang hilang mengurangi stok total
      await changeStock(d.id_alat, d.jumlah - d.hilang, d.hilang ? 'hilang' : 'pengembalian', c, -d.hilang)
    }
    if (!denda) await selesai(s, c)
    else await notify(await userOf(s.id_pelanggan, c), s.id_penyewaan, 'Denda', `Ada denda ${rupiah(denda)} untuk ${s.nomor_invoice}. Lunasi di toko.`, 'denda', c)
    return { denda, telat }
  })))
  r.post('/rentals/:id/fine', route((req) => tx(async (c) => {
    const s = await one('SELECT * FROM penyewaan WHERE id_penyewaan=? FOR UPDATE', [req.params.id], c)
    const k = await one('SELECT * FROM pengembalian WHERE id_penyewaan=?', [req.params.id], c)
    if (!s || !k || k.status === 'selesai') fail('Tidak ada denda yang harus dibayar')
    const kode = await pay(s, 'denda', req.body.metode, Number(req.body.jumlah), k.total_denda, c)
    await selesai(s, c)
    return { kode }
  })))

  // Laporan
  async function laporan({ dari, sampai, status }) {
    let w = '1'
    const a = []
    if (isDate(dari)) { w += ' AND s.tgl_sewa>=?'; a.push(dari) }
    if (isDate(sampai)) { w += ' AND s.tgl_sewa<=?'; a.push(sampai) }
    if (status) { w += ' AND s.status_penyewaan=?'; a.push(status) }
    const rows = await rentals(w, a)
    const ids = rows.map((x) => x.id_penyewaan)
    const sum = async (sql) => ids.length ? (await one(sql, [ids])).n : 0
    return {
      rows,
      jumlah: rows.length,
      pendapatan: await sum('SELECT COALESCE(SUM(jumlah_bayar-kembalian),0) n FROM pembayaran WHERE id_penyewaan IN (?)'),
      denda: rows.reduce((t, x) => t + (x.total_denda || 0), 0),
      keluar: await sum("SELECT COALESCE(SUM(d.jumlah),0) n FROM detail_penyewaan d JOIN penyewaan s USING(id_penyewaan) WHERE id_penyewaan IN (?) AND s.status_penyewaan<>'dibatalkan'"),
    }
  }
  r.get('/report', route((req) => laporan(req.query)))
  r.get('/report/download', route(async (req, res) => {
    const d = await laporan(req.query)
    if (!d.jumlah) fail('Data tidak tersedia')
    const head = ['Invoice', 'Tanggal', 'Pelanggan', 'Total', 'Status', 'Metode']
    const rows = d.rows.map((x) => [x.nomor_invoice, x.tgl_sewa, x.pelanggan, x.total_harga, x.status_penyewaan, x.metode_pembayaran])
    const name = `laporan-penyewaan-${today()}`
    if (req.query.format === 'csv') {
      const cell = (v) => `"${String(v).replace(/^([=+\-@])/, "'$1").replaceAll('"', '""')}"`
      res.attachment(name + '.csv').type('text/csv').send('\ufeff' + [head, ...rows].map((x) => x.map(cell).join(',')).join('\n'))
      return
    }
    res.attachment(name + '.pdf')
    const pdf = new PDFDocument({ size: 'A4', margin: 36 })
    pdf.pipe(res)
    pdf.fontSize(16).text('Laporan Penyewaan - Sekawan Outdoor')
    pdf.fontSize(9).text(`Periode: ${req.query.dari || 'awal'} s/d ${req.query.sampai || 'sekarang'}`)
    pdf.moveDown().text(`Jumlah transaksi: ${d.jumlah}   Pendapatan: ${rupiah(d.pendapatan)}   Denda: ${rupiah(d.denda)}   Alat keluar: ${d.keluar}`).moveDown()
    const xs = [36, 130, 200, 330, 410, 480]
    let y = pdf.y
    const line = (cells, bold) => {
      if (y > 780) { pdf.addPage(); y = 36 }
      pdf.font(bold ? 'Helvetica-Bold' : 'Helvetica')
      cells.forEach((v, i) => pdf.text(String(v), xs[i], y, { width: (xs[i + 1] || 560) - xs[i] - 4, height: 12, ellipsis: true }))
      y += 16
    }
    line(head, true)
    for (const x of rows) line([x[0], x[1], x[2], rupiah(x[3]), x[4], x[5]])
    pdf.end()
  }))
  return r
}
