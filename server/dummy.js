// Data contoh dalam jumlah banyak (fiktif): npm run dummy. Hanya menambah, tidak menghapus. Aman dijalankan ulang.
import bcrypt from 'bcryptjs'
import { initDb, one, pool, q, tx } from './db.js'
import { isiFoto } from './foto-alat.js'
import { rapikanTanggal } from './dummy-tanggal.js'
import { isiPengenal } from './pengenal-dummy.js'
import { today } from './rules.js'

try { process.loadEnvFile() } catch { /* .env opsional */ }

// acak yang hasilnya selalu sama
let benih = 20261
const acak = () => { benih = (benih * 1103515245 + 12345) % 2147483648; return benih / 2147483648 }
const antara = (a, b) => a + Math.floor(acak() * (b - a + 1))
const pilih = (a) => a[Math.floor(acak() * a.length)]
const geser = (tgl, n) => new Date(Date.parse(tgl) + n * 86400000).toISOString().slice(0, 10)

const kategori = {
  Carrier: 'Kategori tas carrier dan tas gunung', Lampu: 'Kategori penerangan lapangan', Masak: 'Kategori alat masak outdoor', Tenda: 'Kategori tenda camping', Tidur: 'Kategori perlengkapan tidur',
  Sepatu: 'Sepatu dan sandal gunung', Pakaian: 'Jaket, jas hujan, dan pelindung badan', Navigasi: 'Kompas, GPS, dan alat komunikasi', Panjat: 'Perlengkapan panjat dan keselamatan', Perabot: 'Kursi, meja, dan perabot lapangan',
}
const alat = {
  Tenda: [['Tenda Dome 2P', 35000], ['Tenda Dome 6P', 75000], ['Tenda Ultralight 1P', 45000], ['Tenda Ultralight 2P', 60000], ['Tenda Keluarga 8P', 120000], ['Tenda Pramuka', 90000], ['Flysheet 3x4', 15000], ['Flysheet 4x6', 25000], ['Footprint Tenda', 8000]],
  Carrier: [['Carrier 40L', 25000], ['Carrier 45L', 28000], ['Carrier 50L', 30000], ['Carrier 75L', 40000], ['Carrier 80L', 45000], ['Daypack 25L', 15000], ['Tas Pinggang', 8000], ['Dry Bag 20L', 12000], ['Rain Cover Tas', 5000]],
  Masak: [['Kompor Kotak', 15000], ['Kompor Windproof', 25000], ['Nesting Set', 15000], ['Panci Lapangan', 12000], ['Teko Outdoor', 10000], ['Grill Portable', 30000], ['Cooler Box 12L', 25000], ['Jerigen Lipat 10L', 8000]],
  Lampu: [['Lampu Tenda LED', 10000], ['Lentera Camping', 15000], ['Senter Tangan', 10000], ['Lampu Tumblr 10m', 12000], ['Headlamp Pro', 20000]],
  Tidur: [['Matras Angin', 20000], ['Matras Lipat Foil', 8000], ['Sleeping Bag Polar', 15000], ['Sleeping Bag Bulu Angsa', 40000], ['Hammock Single', 15000], ['Hammock Double', 20000], ['Bantal Tiup', 5000]],
  Sepatu: [['Sepatu Gunung 39', 35000], ['Sepatu Gunung 41', 35000], ['Sepatu Gunung 43', 35000], ['Sandal Gunung 42', 15000], ['Gaiter', 10000]],
  Pakaian: [['Jaket Gunung M', 25000], ['Jaket Gunung L', 25000], ['Jaket Gunung XL', 25000], ['Jas Hujan Ponco', 10000], ['Sarung Tangan Polar', 7000]],
  Navigasi: [['Kompas Bidik', 10000], ['GPS Genggam', 60000], ['Handy Talky', 25000], ['Teropong 10x42', 30000]],
  Panjat: [['Tali Kernmantle 50m', 50000], ['Harness', 25000], ['Helm Panjat', 20000], ['Carabiner Set', 15000], ['Trekking Pole', 15000]],
  Perabot: [['Kursi Lipat', 12000], ['Meja Lipat', 20000], ['Kursi Santai', 18000]],
}
const deskripsi = ['Kondisi terawat dan dibersihkan setiap selesai disewa.', 'Ringan, kuat, dan mudah dibawa.', 'Cocok untuk camping keluarga maupun pendakian.', 'Favorit pelanggan untuk kegiatan akhir pekan.']
const depan = ['Agus', 'Ayu', 'Bagus', 'Citra', 'Dewi', 'Dimas', 'Eka', 'Fajar', 'Fitri', 'Galih', 'Hana', 'Indra', 'Intan', 'Joko', 'Kartika', 'Lukman', 'Maya', 'Nanda', 'Putri', 'Rizky']
const belakang = ['Pratama', 'Saputra', 'Lestari', 'Wibowo', 'Permata', 'Hidayat', 'Kusuma', 'Ramadhan', 'Maharani', 'Nugroho', 'Setiawan']
const kota = ['Tangerang', 'Tangerang Selatan', 'Jakarta Barat', 'Depok', 'Bekasi', 'Bogor', 'Serang']

async function isi(c) {
  const idKat = {}
  for (const [nama, desk] of Object.entries(kategori)) {
    const ada = await one('SELECT id_kategori FROM kategori_alat WHERE nama_kategori=?', [nama], c)
    idKat[nama] = ada?.id_kategori ?? (await q('INSERT INTO kategori_alat (nama_kategori,deskripsi) VALUES (?,?)', [nama, desk], c)).insertId
  }
  const stok = []
  let kode = 101
  for (const [kat, daftar] of Object.entries(alat)) for (const [nama, harga] of daftar) {
    const jumlah = kode % 17 === 0 ? 0 : antara(8, 25), kondisi = kode % 13 === 0 ? 'perlu_perawatan' : 'baik'
    const r = await q('INSERT INTO alat (id_kategori,kode_alat,nama_alat,deskripsi,harga_sewa,stok_total,stok_tersedia,kondisi,status) VALUES (?,?,?,?,?,?,?,?,?)',
      [idKat[kat], `ALT-${kode++}`, nama, `${nama}. ${pilih(deskripsi)}`, harga, jumlah, jumlah, kondisi, jumlah ? 'tersedia' : 'tidak_tersedia'], c)
    if (jumlah) stok.push({ id: r.insertId, nama, harga, sisa: jumlah })
  }

  const sandi = bcrypt.hashSync('pelanggan123', 10)
  const hari = today()
  const orang = []
  for (let i = 0; i < 45; i++) {
    const nama = `${depan[i % depan.length]} ${belakang[(i * 3 + Math.floor(i / 20)) % belakang.length]}`
    const u = `${nama.toLowerCase().replace(' ', '.')}${i + 1}`, daftar = geser(hari, -antara(130, 300))
    const r = await q('INSERT INTO users (nama_lengkap,email,nomor_telepon,username,password,status,created_at) VALUES (?,?,?,?,?,?,?)',
      [nama, `${u}@email.test`, `0812000${String(i + 1).padStart(5, '0')}`, u, sandi, i % 12 === 11 ? 'nonaktif' : 'aktif', daftar], c)
    const p = await q('INSERT INTO pelanggan (id_user,alamat,catatan,tgl_mendaftar) VALUES (?,?,?,?)', [r.insertId, pilih(kota), i % 9 === 0 ? 'Pelanggan tetap' : 'Pelanggan', daftar], c)
    if (i % 12 !== 11) orang.push({ id: p.insertId, user: r.insertId, nama })
  }
  const demo = await one("SELECT p.id_pelanggan id, p.id_user user, u.nama_lengkap nama FROM pelanggan p JOIN users u USING(id_user) WHERE u.username='pelanggan'", [], c)
  const admin = await one("SELECT id_user FROM users WHERE role='admin' ORDER BY id_user LIMIT 1", [], c)

  // status dan jarak hari mulai sewa dari hari ini, diurutkan dari yang paling lama
  const rencana = []
  const tambah = (n, jenis, a, b) => { for (let i = 0; i < n; i++) rencana.push({ jenis, mulai: antara(a, b) }) }
  tambah(115, 'selesai', -120, -8); tambah(8, 'dibatalkan', -90, -3); tambah(4, 'denda', -14, -9)
  tambah(12, 'aktif', -2, 0); tambah(3, 'terlambat', -7, -5); tambah(10, 'diproses', 1, 6); tambah(12, 'menunggu', 0, 8)
  for (const x of rencana) x.dibuat = geser(hari, Math.min(x.mulai, 0) - antara(0, 2))
  rencana.sort((a, b) => a.dibuat.localeCompare(b.dibuat))

  const notif = (user, id, judul, pesan, jenis, dibaca, waktu) => q('INSERT INTO notifikasi (id_user,id_penyewaan,judul,pesan,jenis,dibaca,created_at) VALUES (?,?,?,?,?,?,?)', [user, id, judul, pesan, jenis, dibaca, waktu], c)
  const log = (teks, waktu) => q('INSERT INTO aktivitas (teks,created_at) VALUES (?,?)', [teks, waktu], c)
  for (const [n, x] of rencana.entries()) {
    const p = demo && n % 6 === 0 ? demo : pilih(orang)
    const sewa = geser(hari, x.mulai), durasi = x.jenis === 'terlambat' ? 3 : x.jenis === 'aktif' ? antara(3, 6) : antara(1, 5), kembali = geser(sewa, durasi)
    const jalan = ['aktif', 'terlambat', 'diproses', 'menunggu'].includes(x.jenis)
    const barang = [...stok].sort(() => acak() - .5).filter((a) => a.sisa > 2).slice(0, antara(1, 3)).map((a) => ({ a, jumlah: antara(1, 2) }))
    const total = barang.reduce((t, b) => t + b.a.harga * b.jumlah * durasi, 0)
    const metode = pilih(['cash', 'qris', 'transfer']), status = { denda: 'aktif', terlambat: 'aktif' }[x.jenis] || x.jenis
    const waktu = `${x.dibuat} ${String(antara(9, 19)).padStart(2, '0')}:${String(antara(0, 59)).padStart(2, '0')}:00`
    const diambil = ['selesai', 'denda', 'aktif', 'terlambat'].includes(x.jenis) ? 1 : 0
    const r = await q('INSERT INTO penyewaan (id_pelanggan,no_transaksi,nomor_invoice,tgl_sewa,tgl_kembali,jadwal_pengambilan,durasi_hari,total_harga,jenis_jaminan,metode_pembayaran,status_penyewaan,diambil,created_at) VALUES (?,UUID(),UUID(),?,?,?,?,?,?,?,?,?,?)',
      [p.id, sewa, kembali, `${sewa} 10:00:00`, durasi, total, pilih(['KTP', 'SIM', 'Kartu Pelajar']), metode, status, diambil, waktu], c)
    const id = r.insertId, d = x.dibuat.replaceAll('-', ''), seri = String(id).padStart(3, '0')
    const invoice = `INV-${d.slice(2)}-${seri}`, trx = `TRX-SKW-${d.slice(4)}-${seri}`
    await q('UPDATE penyewaan SET no_transaksi=?, nomor_invoice=? WHERE id_penyewaan=?', [trx, invoice, id], c)
    for (const { a, jumlah } of barang) {
      await q('INSERT INTO detail_penyewaan (id_penyewaan,id_alat,jumlah,harga_sewa,total_harga) VALUES (?,?,?,?,?)', [id, a.id, jumlah, a.harga, a.harga * jumlah * durasi], c)
      if (jalan) {
        await q("INSERT INTO histori_stok (id_alat,jumlah,jenis,stok_sebelum,stok_sesudah,created_at) VALUES (?,?,'keluar',?,?,?)", [a.id, -jumlah, a.sisa, a.sisa - jumlah, waktu], c)
        a.sisa -= jumlah
        await q('UPDATE alat SET stok_tersedia=? WHERE id_alat=?', [a.sisa, a.id], c)
      }
    }
    const lama = x.jenis !== 'menunggu' && x.jenis !== 'diproses' ? 1 : 0
    await notif(p.user, id, 'Pesanan Berhasil Dibuat', `Pesanan ${invoice} dibuat. Tunjukkan kode transaksi ${trx} ke kasir saat pengambilan alat.`, 'penyewaan', lama, waktu)
    if (n > rencana.length - 40) { await notif(admin.id_user, id, 'Pesanan Masuk', `${p.nama} membuat pesanan ${invoice}.`, 'penyewaan', lama, waktu); await log(`Pesanan baru ${invoice} dari ${p.nama}`, waktu) }
    const bayar = (jenis, jumlah, kapan) => q('INSERT INTO pembayaran (id_penyewaan,jenis_pembayaran,metode_pembayaran,jumlah_bayar,kembalian,kode_referensi,tgl_pembayaran) VALUES (?,?,?,?,0,?,?)',
      [id, jenis, metode, jumlah, `KW-${jenis === 'denda' ? 'D' : 'S'}-${id}-DUMMY`, kapan], c)
    if (!['menunggu', 'dibatalkan'].includes(x.jenis)) await bayar('sewa', total, waktu)
    if (x.jenis === 'selesai' || x.jenis === 'denda') {
      const telat = x.jenis === 'denda' ? 1 : acak() < .15 ? antara(1, 2) : 0
      const tgl = geser(kembali, telat), denda = telat * total / durasi
      const k = await q('INSERT INTO pengembalian (id_penyewaan,tgl_pengembalian,hari_terlambat,total_denda,status) VALUES (?,?,?,?,?)', [id, tgl, telat, denda, x.jenis === 'denda' ? 'diproses' : 'selesai'], c)
      for (const { a, jumlah } of barang) await q("INSERT INTO detail_pengembalian (id_pengembalian,id_alat,jumlah_kembali,kondisi,denda_keterlambatan) VALUES (?,?,?,'baik',?)", [k.insertId, a.id, jumlah, telat * a.harga * jumlah], c)
      if (x.jenis === 'selesai' && denda) await bayar('denda', denda, `${tgl} 15:00:00`)
      if (x.jenis === 'denda') await notif(p.user, id, 'Denda', `Ada denda untuk ${invoice}. Lunasi di toko.`, 'denda', 0, `${tgl} 15:00:00`)
    }
  }
  return { alat: kode - 101, pelanggan: 45, transaksi: rencana.length }
}

await initDb()
if (await one("SELECT 1 FROM alat WHERE kode_alat='ALT-101'")) console.log('Data dummy sudah ada, tidak ada yang ditambahkan.')
else console.log('Data dummy ditambahkan:', await tx(isi))
console.log('Foto alat ditambahkan:', await isiFoto())
console.log('Tanda pengenal akun dummy ditambahkan:', await isiPengenal())
console.log('Penyewaan dummy yang tanggalnya digeser ke masa lalu:', await tx(rapikanTanggal))
await pool.end()
