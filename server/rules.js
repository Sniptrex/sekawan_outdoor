import { BATAS, PENGENAL, pesanPanjang, saringPengenal, saringTelepon } from './batas.js'
// Aturan denda. Skripsi tidak menyebut tarif, jadi angka di bawah adalah asumsi: ubah sesuai aturan toko.
export const DENDA = {
  telatPerHari: 1,       // x harga sewa per hari, per unit
  rusak_ringan: 25000,   // per unit
  rusak_berat: 100000,   // per unit
  hilang: 10,            // x harga sewa per hari, per unit
}
// periksa tanda pengenal; keduanya boleh kosong. Hasil { error } atau { nilai: [jenis, nomor] }
export function cekPengenal(jenis, nomor) {
  jenis = String(jenis || '').trim()
  nomor = String(nomor || '').trim()
  if (!jenis && !nomor) return { nilai: [null, null] }
  const p = Object.hasOwn(PENGENAL, jenis) && PENGENAL[jenis]
  if (!p) return { error: 'Pilih jenis tanda pengenal' }
  nomor = nomor.replace(/\s/g, '')
  if (nomor !== saringPengenal(jenis, nomor)) return { error: `Nomor ${jenis} hanya boleh berisi ${p.angka ? 'angka' : 'huruf dan angka'}` }
  const error = pesanPanjang(`Nomor ${jenis}`, nomor, [p.min, p.max], p.angka ? 'angka' : 'karakter')
  return error ? { error } : { nilai: [jenis, nomor] }
}
// semua tanda pengenal yang tersimpan, contoh { KTP: '...', SIM: '...' }.
// Kolom jenis_pengenal/nomor_pengenal berisi yang terakhir disimpan (utama), kolom pengenal berisi semuanya.
export function semuaPengenal(u) {
  const semua = { ...JSON.parse(u.pengenal || '{}'), ...(u.jenis_pengenal && u.nomor_pengenal && { [u.jenis_pengenal]: u.nomor_pengenal }) }
  return Object.fromEntries(Object.keys(PENGENAL).filter((j) => semua[j]).map((j) => [j, semua[j]]))
}
// simpan satu jenis tanpa menghapus jenis lain; nomor kosong menghapus jenis itu. Hasil { error } atau { kolom }
export function ubahPengenal(semua, jenis, nomor) {
  const baru = { ...semua }
  let utama = jenis
  if (!jenis && !nomor) return { kolom: { jenis_pengenal: null, nomor_pengenal: null, pengenal: null } }
  if (Object.hasOwn(semua, jenis) && !String(nomor || '').trim()) {
    delete baru[jenis]
    utama = Object.keys(baru)[0]
  } else {
    const { error, nilai } = cekPengenal(jenis, nomor)
    if (error) return { error }
    utama = nilai[0]
    baru[utama] = nilai[1]
  }
  return { kolom: { jenis_pengenal: utama || null, nomor_pengenal: baru[utama] || null, pengenal: utama ? JSON.stringify(baru) : null } }
}
// periksa panjang isian yang dikirim; hasilnya pesan salah atau ''
const LABEL = { nama_lengkap: ['Nama', 'nama'], nomor_telepon: ['Nomor telepon', 'telepon'], email: ['Email', 'email'], username: ['Username', 'username'], password: ['Password', 'password'], alamat: ['Alamat', 'alamat'], catatan: ['Catatan', 'catatan'],
  kode_alat: ['Kode alat', 'kode'], nama_alat: ['Nama alat', 'nama'], nama_kategori: ['Nama kategori', 'kategori'], deskripsi: ['Deskripsi', 'deskripsi'] }
export function cekIsian(b) {
  for (const [k, [label, batas]] of Object.entries(LABEL)) {
    if (b[k] === undefined || b[k] === null || b[k] === '') continue
    const isi = k === 'password' ? String(b[k]) : String(b[k]).trim()
    if (k === 'nomor_telepon' && isi !== saringTelepon(isi)) return 'Nomor telepon hanya boleh berisi angka'
    const pesan = pesanPanjang(label, isi, BATAS[batas], k === 'nomor_telepon' ? 'angka' : 'karakter')
    if (pesan) return pesan
  }
  return ''
}
// data yang wajib terisi sebelum pelanggan boleh menyewa; hasilnya daftar yang masih kosong
export const dataKurang = (u) => [['nama lengkap', u.nama_lengkap], ['nomor telepon', u.nomor_telepon], ['email', u.email], ['alamat', u.alamat], ['tanda pengenal', u.jenis_pengenal && u.nomor_pengenal]]
  .filter(([, isi]) => !String(isi || '').trim()).map(([nama]) => nama)
export const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date())
export const daysBetween = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000)
export const isDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s || '') && !Number.isNaN(Date.parse(s))
export const rupiah = (n) => 'Rp ' + Number(n || 0).toLocaleString('id-ID')
