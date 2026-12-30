// fetch gagal = server mati / tidak ada internet
const kirim = (url, opt) => fetch(url, opt).catch(() => { throw new Error('Tidak bisa terhubung ke server. Periksa koneksi internet Anda.') })
export async function api(path, { method = 'GET', body } = {}) {
  const form = body instanceof FormData
  const res = await kirim('/api' + path, {
    method,
    headers: { Authorization: 'Bearer ' + (localStorage.getItem('token') || ''), ...(body && !form && { 'Content-Type': 'application/json' }) },
    body: form ? body : body && JSON.stringify(body),
  })
  const data = await res.json().catch(() => ({}))
  if (res.status === 401 && path !== '/login') { localStorage.removeItem('token'); location.href = '/login' }
  if (!res.ok) throw new Error(data.error || 'Gagal menghubungi server')
  return data
}
export async function download(path, filename) {
  const res = await kirim('/api' + path, { headers: { Authorization: 'Bearer ' + localStorage.getItem('token') } })
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || 'Gagal mengunduh')
  const a = document.createElement('a')
  a.href = URL.createObjectURL(await res.blob())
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
