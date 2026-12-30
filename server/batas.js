// Batas isian [minimal, maksimal] karakter. Dipakai server dan tampilan, jadi cukup diubah di sini.
export const BATAS = {
  nama: [1, 100], telepon: [10, 15], email: [5, 100], username: [4, 30], password: [6, 72],
  alamat: [0, 255], catatan: [0, 255], deskripsi: [0, 500], kode: [1, 20], kategori: [1, 50],
}
export const PENGENAL = {
  KTP: { min: 16, max: 16, angka: true },
  SIM: { min: 12, max: 16, angka: true },
  'Kartu Pelajar': { min: 5, max: 20, angka: false },
}
export const MAKS = { harga: 99999999, stok: 9999, bayar: 999999999, hari: 365 }

export const saringAngka = (s) => String(s ?? '').replace(/\D/g, '')
// angka saja, boleh diawali + (contoh +62812...)
export const saringTelepon = (s) => String(s ?? '').replace(/(?!^\+)\D/g, '')
export const saringPengenal = (jenis, s) => {
  const p = PENGENAL[jenis]
  return p?.angka ? saringAngka(s) : String(s ?? '').replace(/[^A-Za-z0-9/.-]/g, '')
}
// pesan bila panjang isian di luar batas, atau '' bila sesuai
export function pesanPanjang(label, isi, [min, max], satuan = 'karakter') {
  const n = String(isi ?? '').length
  if (n >= min && n <= max) return ''
  if (min === max) return `${label} harus ${min} ${satuan} (sekarang ${n})`
  return n < min ? `${label} minimal ${min} ${satuan} (sekarang ${n})` : `${label} maksimal ${max} ${satuan} (sekarang ${n})`
}
