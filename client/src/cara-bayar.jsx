import { useState } from 'react'
import { Copy } from 'lucide-react'
import { rupiah } from './api.js'
import { QRIS, REKENING } from './toko.js'
import { Field, useAction } from './ui.jsx'

const Contoh = ({ children }) => <p className="mt-2 text-xs text-rose-600">{children}</p>

export const GambarQris = ({ jumlah }) => (
  <div className="text-center">
    <img src={QRIS.gambar} alt={'QRIS ' + QRIS.nama} width="208" height="208" className="mx-auto size-52 rounded-2xl bg-white object-contain p-2 shadow-sm" />
    <p className="mt-2 text-xs text-gray-500">{QRIS.nama}</p>
    <p className="text-lg font-extrabold">{rupiah(jumlah)}</p>
    {QRIS.contoh && <Contoh>QRIS simulasi untuk demo. Jangan transfer uang sungguhan.</Contoh>}
  </div>
)

export function RekeningBank({ jumlah }) {
  const [i, setI] = useState(0)
  const [run] = useAction()
  const [bank, nomor] = REKENING.bank[i]
  const salin = () => run(async () => {
    try { await navigator.clipboard.writeText(nomor) } catch { throw new Error('Browser tidak mengizinkan salin. Salin nomornya secara manual.') }
  }, `Nomor rekening ${bank} disalin`)
  return (
    <div>
      <Field label="Bank tujuan"><select className="input" value={i} onChange={(e) => setI(Number(e.target.value))}>{REKENING.bank.map(([b], n) => <option key={b} value={n}>{b}</option>)}</select></Field>
      <div className="mt-3 rounded-2xl bg-white p-4">
        <p className="text-xs text-gray-500">Nomor rekening {bank}</p>
        <div className="flex flex-wrap items-center justify-between gap-2"><b className="text-lg tracking-wide wrap-anywhere">{nomor}</b><button type="button" className="btn-ghost !px-3 !py-1.5 text-xs" onClick={salin}><Copy size={14} />Salin</button></div>
        <p>a.n. <b>{REKENING.atasNama}</b></p>
        <p className="mt-1">Jumlah transfer: <b>{rupiah(jumlah)}</b></p>
      </div>
      {REKENING.contoh && <Contoh>Nomor rekening contoh untuk demo. Jangan transfer uang sungguhan.</Contoh>}
    </div>
  )
}
