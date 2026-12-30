// fetch gagal = server mati / tidak ada internet
const kirim = (url, opt) => fetch(url, opt).catch(() => { throw new Error('Tidak bisa terhubung ke server. Periksa koneksi internet Anda.') })
export async function api(path, { method = 'GET', body } = {}) {
  const form = body instanceof FormData
  const res = await kirim('/api' + path, {
    method,
    headers: { Authorization: 'Bearer ' + (localStorage.getItem('token') || ''), ...(body && !form && { 'Content-Type': 'application/json' }) },
    body: form ? body : body && JSON.stringify(body),
  })
  // jawaban sukses yang terpotong (sinyal putus) harus dianggap gagal, bukan data kosong
  const data = await res.json().catch(() => { if (res.ok) throw new Error('Data gagal dimuat. Periksa koneksi internet Anda.'); return {} })
  if (res.status === 401 && path !== '/login') { localStorage.removeItem('token'); location.href = '/login' }
  if (!res.ok) throw new Error(data.error || 'Gagal menghubungi server')
  return data
}
export async function download(path, filename) {
  const res = await kirim('/api' + path, { headers: { Authorization: 'Bearer ' + localStorage.getItem('token') } })
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || 'Gagal mengunduh')
  simpanBerkas(await res.blob(), filename)
}
export function simpanBerkas(blob, filename) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = filename
  document.body.append(a) // sebagian browser HP mengabaikan link di luar halaman
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 30000)
}
export const rupiah = (n) => 'Rp ' + Number(n || 0).toLocaleString('id-ID')
export const tanggal = (s) => s ? new Date(s.slice(0, 10) + 'T00:00:00').toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }) : '-'
export const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date())
export const metode = { cash: 'Bayar di Toko', qris: 'QRIS', transfer: 'Transfer Bank' }
// tanggal pesanan dibuat, diambil dari nomor invoice (INV-yymmdd-nomor)
export const tanggalPesan = (x) => tanggal(x.nomor_invoice.replace(/^INV-(\d\d)(\d\d)(\d\d)-.*/, '20$1-$2-$3'))
export const urutNama = (daftar, kunci) => [...daftar].sort((a, b) => a[kunci].localeCompare(b[kunci], 'id'))
