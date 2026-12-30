import { useEffect, useRef } from 'react'
import { Printer, Share2 } from 'lucide-react'
import { metode, rupiah, tanggal } from '../api.js'
import Struk, { alatDenda, bagikanStruk, gambarStruk } from '../struk.jsx'
import { Modal, statusBayar, statusKembali, statusSewa, useAction, useToast } from '../ui.jsx'

const Row = ({ k, v }) => <div className="flex justify-between gap-4 py-1"><span className="text-gray-400">{k}</span><span className="min-w-0 text-right font-semibold wrap-anywhere">{v}</span></div>

function TombolBagikan({ s }) {
  const [run, busy] = useAction()
  const toast = useToast()
  // gambar disiapkan lebih dulu, karena menu berbagi di HP harus dibuka segera setelah tombol ditekan
  const file = useRef(null)
  useEffect(() => { file.current = gambarStruk(s); file.current.catch(() => {}) }, [s])
  return <button className="btn-ghost" disabled={busy} onClick={() => run(async () => { const pesan = await bagikanStruk(await file.current.catch(() => gambarStruk(s))); if (pesan) toast(pesan) })}><Share2 size={16} />Bagikan Struk</button>
}

// detail pesanan; yang tercetak adalah <Struk>. struk = jenis struk yang dicetak (null = belum bisa), bagikan (pelanggan) menggantinya dengan tombol berbagi
export default function Detail({ s, onClose, title = 'Detail Pesanan', bagikan = false, struk = bagikan ? null : 'rincian', children }) {
  return (
    <Modal title={title} onClose={onClose} wide>
      {struk && <Struk s={s} jenis={struk} />}
      <div className={struk ? 'print:hidden' : ''}>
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
        {alatDenda(s).map((i) => <Row key={i.id} k={`${i.nama_alat}: ${i.sebab}`} v={rupiah(i.denda)} />)}
        <Row k="Total denda" v={rupiah(s.total_denda)} />
      </>}
      {s.pembayaran.map((p) => <Row key={p.id_pembayaran} k={`Kwitansi ${p.kode_referensi} (${p.metode_pembayaran === 'cash' ? 'Cash' : metode[p.metode_pembayaran]})`} v={`${rupiah(p.jumlah_bayar)}${p.kembalian ? `, kembali ${rupiah(p.kembalian)}` : ''}`} />)}
      <div className="no-print mt-5 flex flex-wrap justify-end gap-3">{children}{bagikan ? <TombolBagikan s={s} /> : struk ? <button className="btn-ghost" onClick={() => window.print()}><Printer size={16} />Cetak Struk</button> : <p className="text-xs text-gray-500">Struk bisa dicetak setelah dibayar.</p>}</div>
      </div>
    </Modal>
  )
}
