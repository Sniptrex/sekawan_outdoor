import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { X, Tent, Flame, Backpack, Lightbulb, Layers, BedDouble, Package } from 'lucide-react'
import { api } from './api.js'

export const Toast = createContext(() => {})
export const useToast = () => useContext(Toast)

// muat data + fungsi reload
export function useData(path, initial) {
  const [data, setData] = useState(initial)
  const toast = useToast()
  const load = useCallback(() => api(path).then(setData).catch((e) => toast(e.message, true)), [path, toast])
  useEffect(() => { load() }, [load])
  return [data, load]
}
// jalankan aksi, tampilkan pesan sukses/gagal
export function useAction() {
  const toast = useToast()
  const [busy, setBusy] = useState(false)
  const run = async (fn, success) => {
    setBusy(true)
    try { await fn(); if (success) toast(success) } catch (e) { toast(e.message, true) } finally { setBusy(false) }
  }
  return [run, busy]
}

export function Modal({ title, onClose, children, wide }) {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/40 p-4">
      <div role="dialog" aria-label={title} className={`print-area max-h-[90vh] w-full overflow-y-auto rounded-3xl bg-white p-6 ${wide ? 'max-w-2xl' : 'max-w-md'}`}>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold">{title}</h2>
          <button className="icon-btn no-print" onClick={onClose} aria-label="Tutup"><X size={18} /></button>
        </div>
        {children}
      </div>
    </div>
  )
}
export const Field = ({ label, className = '', children }) => (
  <label className={`block ${className}`}><span className="mb-1 block text-xs font-semibold text-gray-600">{label}</span>{children}</label>
)
export function Search({ placeholder, onSearch, button = 'Cari', children }) {
  const [v, setV] = useState('')
  return (
    <form className="card flex flex-wrap gap-3" onSubmit={(e) => { e.preventDefault(); onSearch(v) }}>
      <input className="input min-w-48 flex-1" placeholder={placeholder} value={v} onChange={(e) => setV(e.target.value)} />
      <button className="btn-green">{button}</button>
      {children}
    </form>
  )
}
export function Table({ head, rows, empty = 'Data tidak tersedia' }) {
  return (
    <div className="card mt-5 overflow-x-auto">
      <table className="w-full min-w-[640px] text-left">
        <thead><tr className="text-xs text-gray-400">{head.map((h) => <th key={h} className="p-3 font-semibold">{h}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={r.key ?? i} className="border-t border-gray-100">{r.cells.map((c, j) => <td key={j} className="p-3 align-middle">{c}</td>)}</tr>)}</tbody>
      </table>
      {!rows.length && <p className="py-8 text-center text-gray-400">{empty}</p>}
    </div>
  )
}
const colors = { green: 'bg-emerald-100 text-emerald-700', yellow: 'bg-amber-100 text-amber-700', blue: 'bg-blue-100 text-blue-700', red: 'bg-rose-100 text-rose-600', gray: 'bg-gray-100 text-gray-600' }
export const Badge = ({ c = 'gray', children }) => <span className={`inline-block whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${colors[c]}`}>{children}</span>
export const statusSewa = (s) => <Badge c={{ menunggu: 'yellow', diproses: 'blue', aktif: 'green', selesai: 'blue', dibatalkan: 'red' }[s]}>{s[0].toUpperCase() + s.slice(1)}</Badge>
export const statusBayar = (x) => x.lunas ? <Badge c="green">Lunas</Badge> : <Badge c="yellow">{x.status_penyewaan === 'dibatalkan' ? '-' : 'Belum Bayar'}</Badge>
export const statusKembali = (x) => x.status_pengembalian === 'selesai' ? <Badge c="blue">Selesai</Badge> : x.status_pengembalian ? <Badge c="red">Denda</Badge> : x.status_penyewaan === 'dibatalkan' ? <Badge>-</Badge> : <Badge c="yellow">Belum Kembali</Badge>

export function ToolIcon({ item, size = 56 }) {
  const s = `${item.nama_alat} ${item.nama_kategori || ''}`.toLowerCase()
  const Icon = s.includes('tenda') ? Tent : /kompor|masak/.test(s) ? Flame : /carrier|tas/.test(s) ? Backpack : /lamp/.test(s) ? Lightbulb : s.includes('matras') ? Layers : /sleep|tidur/.test(s) ? BedDouble : Package
  return (
    <span className="grid shrink-0 place-items-center overflow-hidden rounded-2xl bg-mist text-leaf" style={{ width: size, height: size }}>
      {item.foto ? <img src={item.foto} alt="" className="h-full w-full object-cover" /> : <Icon size={size / 2} />}
    </span>
  )
}
export const Stat = ({ label, value, dot = 'text-leaf' }) => (
  <div className="card"><div className="flex items-center justify-between text-xs text-gray-400">{label}<span className={`text-2xl leading-none ${dot}`}>●</span></div><div className="mt-2 text-2xl font-extrabold">{value}</div></div>
)
