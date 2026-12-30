import { metode, rupiah, simpanBerkas, tanggal, tanggalPesan } from './api.js'

const KONDISI = { rusak_ringan: 'rusak ringan', rusak_berat: 'rusak berat', hilang: 'hilang' }
export const dendaAlat = (i) => i.denda_item + i.denda_keterlambatan
// alat yang kena denda beserta sebabnya; alat tanpa denda tidak ikut ditulis
export const alatDenda = (s) => s.pengembalian.filter((i) => dendaAlat(i) > 0).map((i) => {
  const kurang = (s.items.find((d) => d.id_alat === i.id_alat)?.jumlah || 0) - i.jumlah_kembali
  const sebab = [i.denda_keterlambatan > 0 && `terlambat ${s.hari_terlambat} hari`, i.denda_item > 0 && KONDISI[i.kondisi], i.denda_item > 0 && i.kondisi !== 'hilang' && kurang > 0 && `${kurang} unit tidak kembali`]
  return { ...i, denda: dendaAlat(i), sebab: sebab.filter(Boolean).join(', ') }
})

const cara = (p) => p.metode_pembayaran === 'cash' ? 'Cash' : metode[p.metode_pembayaran]

const garis = { t: 'garis' }
const baris = (k, v, lain) => ({ t: 'baris', k, v, ...lain })
const tengah = (isi, lain) => ({ t: 'tengah', isi, ...lain })
const bagianBaru = (isi) => [garis, { t: 'bagian', isi }]
const bayaran = (s, jenis) => s.pembayaran.filter((p) => p.jenis_pembayaran === jenis).flatMap((p) => [baris('Metode', cara(p)), baris('Dibayar', rupiah(p.jumlah_bayar)), p.kembalian > 0 && baris('Kembalian', rupiah(p.kembalian))])
const kwitansi = (s, jenis) => s.pembayaran.filter((p) => !jenis || p.jenis_pembayaran === jenis).map((p) => tengah(`No. kwitansi ${p.kode_referensi}`, { kecil: true }))
const daftarAlat = (s) => s.items.flatMap((i) => [baris(i.nama_alat, '', { tebal: true }), baris(`${i.jumlah} × ${rupiah(i.harga_sewa)} × ${s.durasi_hari} hari`, rupiah(i.total_harga))])
const terlambat = (s) => baris('Terlambat', s.hari_terlambat > 0 ? `${s.hari_terlambat} hari` : 'Tidak')
const statusJaminan = (s) => baris(`Jaminan ${s.jenis_jaminan}`, s.status_pengembalian === 'selesai' ? 'Dikembalikan' : 'Ditahan, denda belum lunas', { tebal: true })
const penutup = (...isi) => [garis, tengah('Terima kasih sudah menyewa di Sekawan Outdoor.'), ...isi]
const kepala = (s, judul) => [{ t: 'kepala' }, { t: 'judul', isi: judul }, baris('Invoice', s.nomor_invoice, { tebal: true }), baris('Kode', s.no_transaksi), baris('Pelanggan', s.pelanggan)]

export const JUDUL = { pembayaran: 'Struk Pembayaran', pengembalian: 'Struk Pengembalian', rincian: 'Rincian Transaksi Sewa' }
const isi = {
  // menu Pembayaran: bukti bayar sewa
  pembayaran: (s) => [
    ...kepala(s, JUDUL.pembayaran), garis,
    ...daftarAlat(s), garis,
    baris('Tanggal sewa', tanggal(s.tgl_sewa)), baris('Lama sewa', `${s.durasi_hari} hari`), baris('Jaminan', s.jenis_jaminan),
    { t: 'total', k: 'TOTAL', v: rupiah(s.total_harga) }, ...bayaran(s, 'sewa'),
    { t: 'cap', isi: 'LUNAS' }, tengah('Harus kembali paling lambat'), { t: 'penting', isi: tanggal(s.tgl_kembali) },
    ...kwitansi(s, 'sewa'), ...penutup(tengah('Terlambat mengembalikan dikenakan denda.')),
  ],
  // menu Pengembalian: kondisi alat saat kembali, denda, dan jaminan
  pengembalian: (s) => [
    ...kepala(s, JUDUL.pengembalian), garis,
    baris('Harus kembali', tanggal(s.tgl_kembali)), baris('Tanggal kembali', tanggal(s.tgl_pengembalian), { tebal: true }), terlambat(s),
    ...bagianBaru('Kondisi Alat'),
    ...s.pengembalian.flatMap((i) => {
      const kena = alatDenda(s).find((d) => d.id === i.id)
      const disewa = s.items.find((d) => d.id_alat === i.id_alat)?.jumlah ?? i.jumlah_kembali
      return [baris(i.nama_alat, KONDISI[i.kondisi] || 'baik', { tebal: true }), baris(`Kembali ${i.jumlah_kembali} dari ${disewa}`, ''), kena && baris(`Denda: ${kena.sebab}`, rupiah(kena.denda), { masuk: true })]
    }),
    { t: 'total', k: 'TOTAL DENDA', v: rupiah(s.total_denda) }, ...bayaran(s, 'denda'), statusJaminan(s),
    { t: 'cap', isi: s.status_pengembalian !== 'selesai' ? 'DENDA BELUM LUNAS' : s.total_denda > 0 ? 'DENDA LUNAS' : 'SELESAI' },
    ...kwitansi(s, 'denda'), ...penutup(),
  ],
  // menu Transaksi dan pelanggan: satu transaksi utuh; bagian yang belum terjadi tidak ditulis
  rincian: (s) => {
    const kembali = s.pengembalian.length > 0
    const lunas = s.lunas && s.status_pengembalian !== 'diproses'
    return [
      ...kepala(s, JUDUL.rincian),
      ...bagianBaru('Pesanan'), baris('Dipesan', tanggalPesan(s)), baris('Tanggal sewa', tanggal(s.tgl_sewa)), baris('Harus kembali', tanggal(s.tgl_kembali)), baris('Jaminan', s.jenis_jaminan),
      ...daftarAlat(s), baris('Total sewa', rupiah(s.total_harga), { tebal: true }),
      ...(s.lunas ? [...bagianBaru('Pembayaran'), ...bayaran(s, 'sewa')] : []),
      ...(kembali ? [...bagianBaru('Pengembalian'), baris('Tanggal kembali', tanggal(s.tgl_pengembalian)), terlambat(s), statusJaminan(s),
        ...alatDenda(s).flatMap((i) => [baris(i.nama_alat, rupiah(i.denda), { masuk: true }), baris(i.sebab, '', { masuk: true, kecil: true })]), baris('Total denda', rupiah(s.total_denda), { tebal: true }),
        ...bayaran(s, 'denda').map((x) => x && { ...x, k: x.k === 'Kembalian' ? x.k : `${x.k} denda` })] : []),
      { t: 'total', k: 'TOTAL', v: rupiah(s.total_harga + (s.total_denda || 0)) },
      { t: 'cap', isi: s.status_penyewaan === 'dibatalkan' ? 'DIBATALKAN' : lunas ? 'LUNAS' : 'BELUM LUNAS' },
      ...kwitansi(s), ...penutup(lunas && tengah('Simpan struk ini sebagai bukti pembayaran.')),
    ]
  },
}
// isi struk baris demi baris; dipakai untuk versi cetak dan versi gambar supaya selalu sama
export const isiStruk = (s, jenis = 'rincian') => isi[jenis](s).filter(Boolean)

const Baris = ({ k, v, tebal, kecil, masuk }) => <div className={`flex justify-between gap-3 break-inside-avoid ${tebal ? 'font-bold' : ''} ${kecil ? 'text-[10px]' : ''} ${masuk ? 'pl-2' : ''}`}><span>{k}</span><span className={`text-right ${String(v).startsWith('Rp') ? 'shrink-0 whitespace-nowrap' : 'min-w-0 wrap-anywhere'}`}>{v}</span></div>
const bagian = {
  kepala: () => <div className="text-center"><img src="/logo.png" alt="" className="mx-auto size-14 rounded-full object-cover" /><p className="mt-1 text-base font-extrabold tracking-wide">SEKAWAN OUTDOOR</p><p>Penyewaan Alat Outdoor</p></div>,
  judul: ({ isi }) => <p className="my-2 border-y border-black py-1 text-center text-sm font-bold uppercase">{isi}</p>,
  bagian: ({ isi }) => <p className="mb-1 text-center font-bold uppercase tracking-wide">{isi}</p>,
  penting: ({ isi }) => <p className="mb-2 text-center text-base font-extrabold">{isi}</p>,
  garis: () => <div className="my-2 border-t border-dashed border-black" />,
  baris: Baris,
  tengah: ({ isi, kecil }) => <p className={`text-center ${kecil ? 'text-[10px]' : ''}`}>{isi}</p>,
  total: ({ k, v }) => <div className="my-2 border-y-2 border-black py-1.5 text-sm"><Baris k={k} v={v} tebal /></div>,
  cap: ({ isi }) => <p className="mx-auto my-3 w-fit rounded border-2 border-black px-4 py-0.5 text-sm font-extrabold tracking-widest">{isi}</p>,
}
// struk ukuran kertas kasir (80 mm); hanya muncul saat dicetak
export default function Struk({ s, jenis }) {
  return <div className="struk mx-auto hidden w-[72mm] text-[11px] leading-snug text-black print:block">{isiStruk(s, jenis).map(({ t, ...x }, i) => { const B = bagian[t]; return <B key={i} {...x} /> })}</div>
}

// struk sebagai berkas gambar PNG untuk dibagikan
export async function gambarStruk(s) {
  const L = 720, P = 48, isi = isiStruk(s), huruf = getComputedStyle(document.body).fontFamily
  const logo = new Image()
  logo.src = '/logo.png'
  await Promise.all([logo.decode().catch(() => {}), ...[400, 700, 800].map((w) => document.fonts.load(`${w} 26px ${huruf}`).catch(() => {}))])
  const kanvas = document.createElement('canvas')
  const g = kanvas.getContext('2d')
  const font = (w, px) => { g.font = `${w} ${px}px ${huruf}` }
  // pecah teks panjang menjadi beberapa baris
  const pecah = (teks, lebar) => {
    const hasil = ['']
    for (const kata of String(teks).split(' ')) {
      const coba = hasil.at(-1) ? hasil.at(-1) + ' ' + kata : kata
      if (g.measureText(coba).width <= lebar) { hasil[hasil.length - 1] = coba; continue }
      if (hasil.at(-1)) hasil.push('')
      for (const huruf of kata) { if (g.measureText(hasil.at(-1) + huruf).width > lebar) hasil.push(''); hasil[hasil.length - 1] += huruf }
    }
    return hasil
  }
  const tulis = (teks, x, y, rata) => { g.textAlign = rata; g.fillText(teks, x, y) }
  const gambar = () => {
    let y = P
    g.fillStyle = g.strokeStyle = '#111'
    g.textBaseline = 'top'
    const dua = ({ k, v = '', tebal, kecil, masuk }, px = kecil ? 22 : 26) => {
      font(tebal ? 700 : 400, px)
      const kiri = P + (masuk ? 20 : 0), penuh = L - P - kiri, lebarV = v ? Math.min(g.measureText(v).width, penuh * .62) : 0
      const a = pecah(k, penuh - (v ? lebarV + 20 : 0)), b = v ? pecah(v, lebarV + 1) : []
      a.forEach((t, i) => tulis(t, kiri, y + i * px * 1.4, 'left'))
      b.forEach((t, i) => tulis(t, L - P, y + i * px * 1.4, 'right'))
      y += Math.max(a.length, b.length) * px * 1.4
    }
    const garis = (tebal, putus) => { g.lineWidth = tebal; g.setLineDash(putus); g.beginPath(); g.moveTo(P, y); g.lineTo(L - P, y); g.stroke(); g.setLineDash([]) }
    for (const x of isi) {
      if (x.t === 'kepala') {
        if (logo.naturalWidth) { g.save(); g.beginPath(); g.arc(L / 2, y + 65, 65, 0, 7); g.clip(); g.drawImage(logo, L / 2 - 65, y, 130, 130); g.restore() }
        y += 146; font(800, 40); tulis('SEKAWAN OUTDOOR', L / 2, y, 'center')
        y += 54; font(400, 26); tulis('Penyewaan Alat Outdoor', L / 2, y, 'center'); y += 36
      } else if (x.t === 'judul') { y += 10; garis(2, []); y += 14; font(700, 32); tulis(x.isi.toUpperCase(), L / 2, y, 'center'); y += 44; garis(2, []); y += 18 }
      else if (x.t === 'bagian') { font(700, 26); tulis(x.isi.toUpperCase(), L / 2, y, 'center'); y += 42 }
      else if (x.t === 'penting') { font(800, 38); tulis(x.isi, L / 2, y, 'center'); y += 58 }
      else if (x.t === 'garis') { y += 16; garis(2, [8, 7]); y += 18 }
      else if (x.t === 'baris') dua(x)
      else if (x.t === 'tengah') { const px = x.kecil ? 22 : 24; font(400, px); for (const t of pecah(x.isi, L - 2 * P)) { tulis(t, L / 2, y, 'center'); y += px * 1.4 } }
      else if (x.t === 'total') { y += 16; garis(4, []); y += 18; dua({ ...x, tebal: true }, 34); y += 4; garis(4, []); y += 20 }
      else if (x.t === 'cap') { y += 22; font(800, 32); const w = g.measureText(x.isi).width + 72; g.lineWidth = 4; g.strokeRect((L - w) / 2, y, w, 58); tulis(x.isi, L / 2, y + 13, 'center'); y += 80 }
    }
    return y + P
  }
  kanvas.width = L
  kanvas.height = 10
  const tinggi = Math.ceil(gambar()) // putaran pertama hanya mengukur tinggi
  kanvas.height = tinggi
  g.fillStyle = '#fff'
  g.fillRect(0, 0, L, tinggi)
  gambar()
  const blob = await new Promise((ok) => kanvas.toBlob(ok, 'image/png'))
  if (!blob) throw new Error('Struk gagal dibuat, coba lagi')
  return new File([blob], `struk-${s.nomor_invoice}.png`, { type: 'image/png' })
}

// buka menu berbagi HP; bila browser tidak mendukung, simpan gambarnya. Hasilnya pesan untuk ditampilkan
export async function bagikanStruk(file) {
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: 'Struk Sekawan Outdoor' }); return '' } catch (e) { if (e.name === 'AbortError') return '' }
  }
  simpanBerkas(file, file.name)
  return 'Struk disimpan sebagai gambar dan siap dibagikan'
}
