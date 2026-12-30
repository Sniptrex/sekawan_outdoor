// Uji 19 skenario black box dari skripsi + aturan tambahan. Jalankan saat server menyala. Membuat data uji di database.
const BASE = process.env.BASE_URL || 'http://localhost:3000'
const stamp = Date.now().toString(36)
let lulus = 0, gagal = 0
const req = async (path, { token, method = 'GET', body } = {}) => {
  const r = await fetch(BASE + '/api' + path, { method, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + (token || '') }, body: body && JSON.stringify(body) })
  return { status: r.status, type: r.headers.get('content-type'), data: r.headers.get('content-type')?.includes('json') ? await r.json() : await r.arrayBuffer() }
}
const cek = (nama, ok, info) => { if (ok) lulus++; else gagal++; console.log(`${ok ? 'LULUS' : 'GAGAL'}  ${nama}${ok ? '' : '  ' + JSON.stringify(info)}`) }
const day = (n) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date(Date.now() + n * 86400000))

const admin = await req('/login', { method: 'POST', body: { login: 'admin', password: 'admin123' } })
cek('1 Login benar', admin.data.user?.role === 'admin', admin.data)
const A = admin.data.token
cek('2 Login salah ditolak', (await req('/login', { method: 'POST', body: { login: 'admin', password: 'salah' } })).status === 401)
const akun = { nama_lengkap: 'Uji ' + stamp, email: `${stamp}@uji.test`, nomor_telepon: '081200000001', username: 'u' + stamp, password: 'rahasia123' }
cek('3 Registrasi', (await req('/register', { method: 'POST', body: akun })).status === 200)
cek('4 Registrasi kosong ditolak', (await req('/register', { method: 'POST', body: {} })).status === 400)
for (const [nama, ubah] of [['password 5 karakter', { password: '12345' }], ['telepon 9 angka', { nomor_telepon: '081234567' }], ['telepon berisi huruf', { nomor_telepon: '0812abcd0000' }], ['username 31 karakter', { username: 'a'.repeat(31) }], ['KTP 15 angka', { jenis_pengenal: 'KTP', nomor_pengenal: '1'.repeat(15) }], ['KTP 17 angka', { jenis_pengenal: 'KTP', nomor_pengenal: '1'.repeat(17) }]])
  cek(`+ Batas isian: ${nama} ditolak`, (await req('/register', { method: 'POST', body: { ...akun, username: 'x' + stamp, email: `x${stamp}@uji.test`, ...ubah } })).status === 400)
const C = (await req('/login', { method: 'POST', body: { login: akun.username, password: akun.password } })).data.token

const kat = (await req('/admin/kategori', { token: A })).data[0]
const alatBaru = { kode_alat: 'UJI-' + stamp, nama_alat: 'Alat Uji ' + stamp, id_kategori: kat.id_kategori, harga_sewa: 10000, stok_total: 5 }
cek('10 Tambah alat', (await req('/admin/alat', { token: A, method: 'POST', body: alatBaru })).status === 200)
cek('11 Alat duplikat ditolak', (await req('/admin/alat', { token: A, method: 'POST', body: alatBaru })).status === 400)
const cari = (await req('/customer/alat?q=' + stamp, { token: C })).data
cek('5 Pencarian alat', cari.length === 1, cari)
const alat = cari[0]
cek('6 Detail alat', alat.harga_sewa === 10000 && alat.stok_tersedia === 5, alat)
cek('7 Masuk keranjang', (await req('/customer/cart/' + alat.id_alat, { token: C, method: 'PUT', body: { add: 2 } })).data.length === 1)
cek('8 Melebihi stok ditolak', (await req('/customer/cart/' + alat.id_alat, { token: C, method: 'PUT', body: { jumlah: 99 } })).status === 400)
const pesan = { tgl_sewa: day(0), tgl_kembali: day(2), metode_pembayaran: 'cash' }
const belum = await req('/customer/checkout', { token: C, method: 'POST', body: pesan })
cek('+ Data diri belum lengkap tidak bisa checkout', belum.status === 400 && belum.data.error.includes('tanda pengenal') && (await req('/customer/cart', { token: C })).data.length === 1, belum.data)
cek('+ Nomor KTP salah ditolak', (await req('/me', { token: C, method: 'PUT', body: { jenis_pengenal: 'KTP', nomor_pengenal: '123' } })).status === 400)
cek('+ Data diri dilengkapi', (await req('/me', { token: C, method: 'PUT', body: { alamat: 'Tangerang', jenis_pengenal: 'KTP', nomor_pengenal: '0000000000000001' } })).data.kurang?.length === 0)
cek('+ Jaminan yang belum tersimpan ditolak', (await req('/customer/checkout', { token: C, method: 'POST', body: { ...pesan, jenis_jaminan: 'SIM' } })).status === 400)
const duaKartu = (await req('/me', { token: C, method: 'PUT', body: { jenis_pengenal: 'SIM', nomor_pengenal: '000000000002' } })).data.pengenal
cek('+ Menyimpan SIM tidak menghapus KTP', duaKartu?.KTP === '0000000000000001' && duaKartu.SIM === '000000000002', duaKartu)
const hapusSim = (await req('/me', { token: C, method: 'PUT', body: { jenis_pengenal: 'SIM', nomor_pengenal: '' } })).data
cek('+ Menghapus SIM menyisakan KTP', Object.keys(hapusSim.pengenal || {}).join() === 'KTP' && hapusSim.jenis_pengenal === 'KTP', hapusSim)
const order = await req('/customer/checkout', { token: C, method: 'POST', body: { tgl_sewa: day(0), tgl_kembali: day(2), metode_pembayaran: 'cash' } })
const stok = async () => (await req('/admin/alat?q=UJI-' + stamp, { token: A })).data[0]
cek('9 Checkout tunai', order.data.total_harga === 40000 && (await req('/customer/cart', { token: C })).data.length === 0 && (await stok()).stok_tersedia === 3, order.data)

const id = order.data.id_penyewaan
const pid = (await req('/admin/pelanggan?q=' + stamp, { token: A })).data[0].id_pelanggan
const trx = await req('/admin/rentals', { token: A, method: 'POST', body: { id_pelanggan: pid, tgl_sewa: day(0), tgl_kembali: day(1), metode_pembayaran: 'cash', items: [{ id_alat: alat.id_alat, jumlah: 1 }] } })
cek('12 Admin tambah transaksi', trx.status === 200, trx.data)
cek('13 Transaksi tidak lengkap ditolak', (await req('/admin/rentals', { token: A, method: 'POST', body: {} })).status === 400)
const p = { nama_lengkap: 'Baru ' + stamp, email: `b${stamp}@uji.test`, nomor_telepon: '081200000002', username: 'b' + stamp, password: 'rahasia123' }
cek('14 Tambah pelanggan', (await req('/admin/pelanggan', { token: A, method: 'POST', body: p })).status === 200)
cek('15 Pelanggan duplikat ditolak', (await req('/admin/pelanggan', { token: A, method: 'POST', body: p })).status === 400)
const balik = { tgl_pengembalian: day(3), items: [{ id_alat: alat.id_alat, jumlah_kembali: 2, kondisi: 'baik' }] }
cek('+ Pengembalian sebelum lunas ditolak', (await req(`/admin/rentals/${id}/return`, { token: A, method: 'POST', body: balik })).status === 400)
cek('+ Pembayaran kurang ditolak', (await req(`/admin/rentals/${id}/pay`, { token: A, method: 'POST', body: { metode: 'cash', jumlah: 1000 } })).status === 400)
const bayar = await req(`/admin/rentals/${id}/pay`, { token: A, method: 'POST', body: { metode: 'cash', jumlah: 50000 } })
const det = (await req('/admin/rentals/' + id, { token: A })).data
cek('16 Pembayaran lunas + kwitansi', bayar.data.kode && det.lunas === 1 && det.pembayaran[0].kembalian === 10000, bayar.data)
const ret = await req(`/admin/rentals/${id}/return`, { token: A, method: 'POST', body: balik })
cek('17 Pengembalian terlambat dihitung denda', ret.data.telat === 1 && ret.data.denda === 20000, ret.data)
cek('+ Bayar denda', (await req(`/admin/rentals/${id}/fine`, { token: A, method: 'POST', body: { metode: 'cash', jumlah: 20000 } })).status === 200)
cek('+ Stok kembali', (await stok()).stok_tersedia === 4)
cek('+ Bayar denda dua kali ditolak', (await req(`/admin/rentals/${id}/fine`, { token: A, method: 'POST', body: { metode: 'cash', jumlah: 20000 } })).status === 400)
const notif = (await req('/notifications', { token: C })).data
cek('+ Jam notifikasi memakai WIB', Math.abs(Date.now() - Date.parse(notif[0].created_at.replace(' ', 'T') + '+07:00')) < 300000, notif[0].created_at)
await req(`/notifications/${notif[0].id_notifikasi}/read`, { token: C, method: 'PUT' })
cek('18 Notifikasi dibaca', (await req('/notifications', { token: C })).data[0].dibaca === 1)
const lap = (await req(`/admin/report?dari=${day(0)}&sampai=${day(0)}`, { token: A })).data
const pdf = await req('/admin/report/download?format=pdf', { token: A })
const csv = await req('/admin/report/download?format=csv', { token: A })
cek('19 Laporan tampil + unduh', lap.jumlah >= 2 && pdf.type.includes('pdf') && csv.type.includes('csv'), lap.jumlah)

await req('/customer/cart/' + alat.id_alat, { token: C, method: 'PUT', body: { add: 1 } })
const qris = await req('/customer/checkout', { token: C, method: 'POST', body: { tgl_sewa: day(0), tgl_kembali: day(1), metode_pembayaran: 'qris' } })
cek('+ QRIS simulasi', (await req(`/customer/rentals/${qris.data.id_penyewaan}/qris`, { token: C, method: 'POST' })).status === 200)
cek('+ Pelanggan tidak bisa akses admin', (await req('/admin/dashboard', { token: C })).status === 403)
const lain = (await req('/login', { method: 'POST', body: { login: p.username, password: p.password } })).data.token
cek('+ Pesanan orang lain tidak terlihat', (await req('/customer/rentals/' + id, { token: lain })).status === 404)
const x = trx.data.id_penyewaan
cek('+ Batalkan transaksi mengembalikan stok', (await req('/admin/rentals/' + x, { token: A, method: 'PUT', body: { tgl_sewa: day(0), tgl_kembali: day(1), status_penyewaan: 'dibatalkan' } })).status === 200 && (await stok()).stok_tersedia === 4, await stok())
cek('+ Hapus transaksi batal', (await req('/admin/rentals/' + x, { token: A, method: 'DELETE' })).status === 200)
console.log(`\n${lulus} lulus, ${gagal} gagal`)
process.exit(gagal ? 1 : 0)
