// Aturan denda. Skripsi tidak menyebut tarif, jadi angka di bawah adalah asumsi: ubah sesuai aturan toko.
export const DENDA = {
  telatPerHari: 1,       // x harga sewa per hari, per unit
  rusak_ringan: 25000,   // per unit
  rusak_berat: 100000,   // per unit
  hilang: 10,            // x harga sewa per hari, per unit
}
export const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date())
export const daysBetween = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000)
export const isDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s || '') && !Number.isNaN(Date.parse(s))
export const rupiah = (n) => 'Rp ' + Number(n || 0).toLocaleString('id-ID')
