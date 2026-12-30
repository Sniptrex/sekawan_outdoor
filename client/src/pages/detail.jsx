import { metode, rupiah, tanggal } from '../api.js'
import { Modal, statusBayar, statusKembali, statusSewa } from '../ui.jsx'

const Row = ({ k, v }) => <div className="flex justify-between gap-4 py-1"><span className="text-gray-400">{k}</span><span className="min-w-0 text-right font-semibold wrap-anywhere">{v}</span></div>

// detail pesanan sekaligus kwitansi yang bisa dicetak
export default function Detail({ s, onClose, title = 'Detail Pesanan', children }) {
  return (
    <Modal title={title} onClose={onClose} wide>
      <Row k="Invoice" v={s.nomor_invoice} /><Row k="Kode transaksi" v={s.no_transaksi} /><Row k="Pelanggan" v={s.pelanggan} />
      <Row k="Sewa" v={`${tanggal(s.tgl_sewa)} - ${tanggal(s.tgl_kembali)} (${s.durasi_hari} hari)`} />
      {s.jadwal_pengambilan && <Row k="Jadwal pengambilan" v={s.jadwal_pengambilan.slice(0, 16)} />}
      <Row k="Jaminan" v={s.jenis_jaminan} /><Row k="Metode" v={metode[s.metode_pembayaran]} />
      <Row k="Status sewa" v={statusSewa(s.status_penyewaan)} /><Row k="Pembayaran" v={statusBayar(s)} /><Row k="Pengembalian" v={statusKembali(s)} />
      {s.catatan && <Row k="Catatan" v={s.catatan} />}
      <div className="my-3 border-t border-dashed" />
      {s.items.map((i) => <Row key={i.id_detail} k={`${i.nama_alat} × ${i.jumlah}`} v={rupiah(i.total_harga)} />)}
      <Row k="Total sewa" v={rupiah(s.total_harga)} />
      {s.pengembalian.length > 0 && <>
        <div className="my-3 border-t border-dashed" />
        <Row k="Tanggal kembali" v={`${tanggal(s.tgl_pengembalian)} (terlambat ${s.hari_terlambat} hari)`} />
        {s.pengembalian.map((i) => <Row key={i.id} k={`${i.nama_alat}: ${i.jumlah_kembali} kembali, ${i.kondisi.replace('_', ' ')}`} v={rupiah(i.denda_item + i.denda_keterlambatan)} />)}
        <Row k="Total denda" v={rupiah(s.total_denda)} />
      </>}
      {s.pembayaran.map((p) => <Row key={p.id_pembayaran} k={`Kwitansi ${p.kode_referensi}`} v={`${rupiah(p.jumlah_bayar)}${p.kembalian ? `, kembali ${rupiah(p.kembalian)}` : ''}`} />)}
      <div className="no-print mt-5 flex flex-wrap justify-end gap-3">{children}<button className="btn-ghost" onClick={() => window.print()}>Cetak</button></div>
    </Modal>
  )
}
