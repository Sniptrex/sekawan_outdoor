import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { createPortal } from 'react-dom'
import { Eye, EyeOff, TriangleAlert, X, Tent, Flame, Backpack, Lightbulb, Layers, BedDouble, Package, Footprints, Shirt, Compass, Mountain, Armchair, Radio, Binoculars, ChevronLeft, ChevronRight } from 'lucide-react'
import { BATAS } from '../../server/batas.js'
import { api, tanggalPesan } from './api.js'
import { Isian } from './isian.jsx'

export const Toast = createContext(() => {})
export const useToast = () => useContext(Toast)

// muat data + fungsi reload + status memuat pertama; jawaban lama yang datang terlambat diabaikan
export function useData(path, initial) {
  const [data, setData] = useState(initial)
  const toast = useToast()
  const [memuat, setMemuat] = useState(true)
  const latest = useRef(0)
  const load = useCallback(() => {
    const no = ++latest.current
    return api(path).then((d) => { if (no === latest.current) setData(d) }).catch((e) => { if (no === latest.current) toast(e.message, true) }).finally(() => { if (no === latest.current) setMemuat(false) })
  }, [path, toast])
  useEffect(() => { load(); return () => { latest.current++ } }, [load])
  return [data, load, memuat]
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
  const kotak = useRef(null)
  // saat ditutup, tampilkan sebentar elemen lamanya agar bisa memudar
  useLayoutEffect(() => {
    const el = kotak.current
    return () => {
      const isi = el.querySelector('.modal-isi'), posisi = isi.scrollTop
      queueMicrotask(() => {
        if (el.isConnected) return
        el.classList.remove('modal')
        el.classList.add('menutup')
        el.inert = true
        el.setAttribute('aria-hidden', 'true')
        el.firstElementChild.removeAttribute('role')
        document.body.append(el)
        isi.scrollTop = posisi
        setTimeout(() => el.remove(), 180)
      })
    }
  }, [])
  const close = useRef(onClose)
  close.current = onClose
  useEffect(() => {
    const esc = (e) => { if (e.key === 'Escape') close.current() }
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [])
  return createPortal(
    <div ref={kotak} className="modal animate-pudar safe-x fixed inset-0 z-40 flex items-center justify-center bg-black/40 pb-[max(1rem,env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))] short:pb-2 short:pt-2">
      <div role="dialog" aria-modal="true" aria-label={title} className={`print-area animate-modal flex max-h-full w-full flex-col overflow-hidden rounded-3xl bg-white ${wide ? 'max-w-2xl' : 'max-w-md'}`}>
        <div className="flex shrink-0 items-center justify-between gap-3 px-5 pb-2 pt-4 sm:px-6 short:pt-2">
          <h2 className="min-w-0 text-lg font-bold wrap-anywhere">{title}</h2>
          <button className="icon-btn no-print" onClick={onClose} aria-label="Tutup"><X size={18} /></button>
        </div>
        <div className="modal-isi min-h-0 overflow-y-auto overscroll-contain px-5 pb-5 pt-1 sm:px-6 sm:pb-6">{children}</div>
      </div>
    </div>, document.body)
}
export const Field = ({ label, className = '', children }) => (
  <label className={`block ${className}`}><span className="mb-1 block text-xs font-semibold text-gray-600">{label}</span>{children}</label>
)
export function Password({ batas = BATAS.password, ...props }) {
  const [show, setShow] = useState(false)
  return (
    <div className="relative">
      <Isian nama="Password" batas={batas} {...props} type={show ? 'text' : 'password'} className="input !pr-12" />
      <button type="button" className="icon-btn absolute right-0.5 top-1/2 -translate-y-1/2" onClick={() => setShow(!show)} aria-label="Tampilkan password">{show ? <EyeOff size={17} /> : <Eye size={17} />}</button>
    </div>
  )
}
export function Search({ placeholder, onSearch, button = 'Cari', children }) {
  const [v, setV] = useState('')
  return (
    <form className="card flex flex-wrap gap-3" onSubmit={(e) => { e.preventDefault(); onSearch(v) }}>
      <input className="input !w-auto min-w-40 flex-1 basis-60" maxLength={100} placeholder={placeholder} value={v} onChange={(e) => setV(e.target.value)} />
      <button className="btn-green">{button}</button>
      {children}
    </form>
  )
}
// bagi daftar per halaman; kembali ke halaman 1 bila kata kunci (reset) berubah
export function usePage(items, size, reset = '') {
  const [st, set] = useState({ page: 1, reset })
  const top = useRef(null)
  const pindah = useRef(false)
  const total = Math.max(1, Math.ceil(items.length / size))
  const page = st.reset === reset ? Math.min(st.page, total) : 1
  useEffect(() => {
    if (!pindah.current) return
    pindah.current = false
    if (top.current?.getBoundingClientRect().top < 64) top.current.scrollIntoView({ block: 'start' })
  }, [page])
  const go = (n) => { pindah.current = true; set({ page: n, reset }) }
  return { shown: items.slice((page - 1) * size, page * size), top, pager: { page, total, size, count: items.length, go } }
}
export function Pager({ page, total, size, count, go }) {
  if (total < 2) return null
  const nomor = [...new Set([1, page - 1, page, page + 1, total])].filter((n) => n >= 1 && n <= total)
  const tombol = 'grid h-9 min-w-9 place-items-center rounded-lg px-2 font-semibold pointer-coarse:h-11 pointer-coarse:min-w-11 disabled:opacity-40'
  return (
    <nav aria-label="Halaman" className="mt-4 flex flex-wrap items-center justify-between gap-3 max-sm:justify-center">
      <p className="text-xs text-gray-500">Menampilkan {(page - 1) * size + 1}-{Math.min(page * size, count)} dari {count} data</p>
      <div className="flex items-center gap-1">
        <button type="button" className={`${tombol} bg-white shadow-sm`} aria-label="Halaman sebelumnya" disabled={page === 1} onClick={() => go(page - 1)}><ChevronLeft size={18} /></button>
        <span className="px-3 font-semibold sm:hidden">{page} / {total}</span>
        {nomor.map((n, i) => <span key={n} className="flex items-center gap-1 max-sm:hidden">{i > 0 && n - nomor[i - 1] > 1 && <span className="px-1 text-gray-400">…</span>}
          <button type="button" aria-label={`Halaman ${n}`} aria-current={n === page ? 'page' : undefined} className={`${tombol} ${n === page ? 'bg-leaf text-white' : 'bg-white shadow-sm hover:bg-gray-50'}`} onClick={() => go(n)}>{n}</button></span>)}
        <button type="button" className={`${tombol} bg-white shadow-sm`} aria-label="Halaman berikutnya" disabled={page === total} onClick={() => go(page + 1)}><ChevronRight size={18} /></button>
      </div>
    </nav>
  )
}
// kerangka abu-abu selama data dimuat
export const Kerangka = ({ kartu = 0 }) => (
  <div role="status" aria-label="Memuat data" className="animate-pudar space-y-3 py-2">
    {kartu > 0 && <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">{Array.from({ length: kartu }, (_, i) => <div key={i} className="kerangka h-28 !rounded-3xl" />)}</div>}
    {[0, 1, 2, 3, 4].map((i) => <div key={i} className="kerangka h-12" />)}
  </div>
)
export function Table({ head, rows, empty = 'Data tidak tersedia', reset, memuat, size = 10 }) {
  const { shown, top, pager } = usePage(rows, size, reset)
  return (
    <div ref={top} className="@container/tabel mt-5 scroll-mt-20">
      <div className="tabel-card card overflow-x-auto">
        <table className="tabel w-full text-left">
          <thead><tr className="text-xs text-gray-400">{head.map((h) => <th key={h} className="p-3 font-semibold">{h}</th>)}</tr></thead>
          <tbody className="bertahap">{shown.map((r, i) => <tr key={r.key ?? i} className="border-t border-gray-100">{r.cells.map((c, j) => <td key={j} data-label={head[j]}>{c}</td>)}</tr>)}</tbody>
        </table>
        {!rows.length && memuat && <Kerangka />}
        {!rows.length && !memuat && <p className="tabel-kosong animate-pudar py-8 text-center text-gray-400">{empty}</p>}
      </div>
      <Pager {...pager} />
    </div>
  )
}
const colors = { green: 'bg-emerald-100 text-emerald-700', yellow: 'bg-amber-100 text-amber-700', blue: 'bg-blue-100 text-blue-700', red: 'bg-rose-100 text-rose-600', gray: 'bg-gray-100 text-gray-600' }
export const Badge = ({ c = 'gray', children }) => <span className={`inline-block whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${colors[c]}`}>{children}</span>
export const statusSewa = (s) => <Badge c={{ menunggu: 'yellow', diproses: 'blue', aktif: 'green', selesai: 'blue', dibatalkan: 'red' }[s]}>{s[0].toUpperCase() + s.slice(1)}</Badge>
export const Pesanan = ({ x, kode = x.nomor_invoice }) => <span className="inline-block"><b className="whitespace-nowrap">{kode}</b><span className="block text-xs text-gray-400">Dipesan {tanggalPesan(x)}</span></span>
export const statusBayar = (x) => x.lunas ? <Badge c="green">Lunas</Badge> : <Badge c="yellow">{x.status_penyewaan === 'dibatalkan' ? '-' : 'Belum Bayar'}</Badge>
export const statusKembali = (x) => x.status_pengembalian === 'selesai' ? <Badge c="blue">Selesai</Badge> : x.status_pengembalian ? <Badge c="red">Denda</Badge> : x.status_penyewaan === 'dibatalkan' ? <Badge>-</Badge> : <Badge c="yellow">Belum Kembali</Badge>

function ikonAlat(item) {
  const s = `${item.nama_alat} ${item.nama_kategori || ''}`.toLowerCase()
  return /lamp|lentera|senter/.test(s) ? Lightbulb : /tenda|flysheet/.test(s) ? Tent : /sepatu|sandal|gaiter/.test(s) ? Footprints : /jaket|jas hujan|sarung tangan|pakaian/.test(s) ? Shirt : /talky|radio/.test(s) ? Radio : s.includes('teropong') ? Binoculars : /kompas|gps|navigasi/.test(s) ? Compass : /panjat|tali|harness|carabiner|trekking/.test(s) ? Mountain : /kursi|meja|perabot/.test(s) ? Armchair : /kompor|masak|panci|nesting|grill|teko/.test(s) ? Flame : /carrier|tas/.test(s) ? Backpack : /lamp/.test(s) ? Lightbulb : s.includes('matras') ? Layers : /sleep|tidur/.test(s) ? BedDouble : Package
}
// foto bawaan (/alat/) punya versi kecil supaya daftar tetap ringan
const fotoKecil = (url) => url.startsWith('/alat/') ? url.replace('/alat/', '/alat/kecil/') : url
export function ToolIcon({ item, size = 56 }) {
  const Icon = ikonAlat(item)
  return (
    <span className="grid shrink-0 place-items-center overflow-hidden rounded-2xl bg-mist text-leaf" style={{ width: size, height: size }}>
      {item.foto ? <img src={fotoKecil(item.foto)} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" /> : <Icon size={size / 2} />}
    </span>
  )
}
export function FotoAlat({ item, besar, className = '' }) {
  const Icon = ikonAlat(item)
  return (
    <div className={`grid grid-cols-1 grid-rows-1 place-items-center overflow-hidden bg-mist text-leaf ${className}`}>
      {item.foto ? <img src={item.foto} alt={`Foto ${item.nama_alat}`} loading={besar ? 'eager' : 'lazy'} decoding="async" className={`h-full w-full ${besar ? 'object-contain' : 'object-cover'}`} /> : <Icon size={besar ? 96 : 56} />}
    </div>
  )
}
// peringatan untuk pelanggan yang data dirinya belum lengkap
export const DataKurang = ({ user, tautan = true }) => !user.kurang?.length ? null : (
  <div role="alert" className="animate-muncul mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-amber-900">
    <p className="flex min-w-0 flex-1 basis-60 items-start gap-2"><TriangleAlert size={18} className="mt-0.5 shrink-0" /><span><b>Data diri belum lengkap.</b> Lengkapi {user.kurang.join(', ')} agar bisa menyewa alat.</span></p>
    {tautan && <Link to="/pelanggan/data-diri" className="btn-sun">Lengkapi Data Diri</Link>}
  </div>
)
export const Avatar = ({ user, className = 'h-10 w-10' }) => (
  <span className={`grid shrink-0 place-items-center overflow-hidden rounded-full bg-leaf font-bold text-white ${className}`}>
    {user.foto ? <img src={user.foto} alt="" className="h-full w-full object-cover" /> : user.nama_lengkap[0]?.toUpperCase()}
  </span>
)
export const Stat = ({ label, value, dot = 'text-leaf' }) => (
  <div className="card min-w-0"><div className="@container"><div className="flex items-center justify-between gap-2 text-xs text-gray-400">{label}<span className={`text-2xl leading-none ${dot}`}>●</span></div><div className="mt-2 text-[clamp(.8rem,12cqi,1.5rem)] font-extrabold">{value}</div></div></div>
)
