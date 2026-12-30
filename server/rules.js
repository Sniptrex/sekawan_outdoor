// Aturan denda. Skripsi tidak menyebut tarif, jadi angka di bawah adalah asumsi: ubah sesuai aturan toko.
export const DENDA = {
  telatPerHari: 1,       // x harga sewa per hari, per unit
  rusak_ringan: 25000,   // per unit
  rusak_berat: 100000,   // per unit
  hilang: 10,            // x harga sewa per hari, per unit
}
export const PENGENAL = ['KTP', 'SIM', 'Kartu Pelajar']
// periksa tanda pengenal; keduanya boleh kosong. Hasil { error } atau { nilai: [jenis, nomor] }
export function cekPengenal(jenis, nomor) {
  jenis = String(jenis || '').trim()
  nomor = String(nomor || '').replace(/[\s.-]/g, '')
  if (!jenis && !nomor) return { nilai: [null, null] }
  if (!PENGENAL.includes(jenis)) return { error: 'Pilih jenis tanda pengenal' }
  if (!nomor) return { error: 'Nomor tanda pengenal wajib diisi' }
  if (jenis === 'KTP' && !/^\d{16}$/.test(nomor)) return { error: 'Nomor KTP harus 16 angka' }
  if (jenis === 'SIM' && !/^\d{12,16}$/.test(nomor)) return { error: 'Nomor SIM harus 12-16 angka' }
  if (!/^[A-Za-z0-9/]{3,30}$/.test(nomor)) return { error: 'Nomor tanda pengenal tidak valid' }
  return { nilai: [jenis, nomor] }
}
// data yang wajib terisi sebelum pelanggan boleh menyewa; hasilnya daftar yang masih kosong
export const dataKurang = (u) => [['nama lengkap', u.nama_lengkap], ['nomor telepon', u.nomor_telepon], ['email', u.email], ['alamat', u.alamat], ['tanda pengenal', u.jenis_pengenal && u.nomor_pengenal]]
  .filter(([, isi]) => !String(isi || '').trim()).map(([nama]) => nama)
export const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date())
export const daysBetween = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000)
export const isDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s || '') && !Number.isNaN(Date.parse(s))
export const rupiah = (n) => 'Rp ' + Number(n || 0).toLocaleString('id-ID')
