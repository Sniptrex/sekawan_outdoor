import { useEffect, useRef, useState } from 'react'
import { useNavigate, useOutletContext } from 'react-router-dom'
import { api } from '../api.js'
import { Badge, Kerangka, Pager, useData, useAction, usePage } from '../ui.jsx'

export default function Notifikasi() {
  const user = useOutletContext()
  const nav = useNavigate()
  const [list, load] = useData('/notifications', null)
  const [sel, setSel] = useState(null)
  const [run] = useAction()
  const { shown, top, pager } = usePage(list || [], 8)
  const panel = useRef(null)
  // di HP detail ada di atas daftar, jadi bawa pengguna ke sana setelah isinya tampil
  useEffect(() => {
    if (sel && !window.matchMedia('(min-width: 64rem)').matches) panel.current?.scrollIntoView({ block: 'start' })
  }, [sel])
  const open = (n) => {
    setSel({ ...n, dibaca: 1 })
    if (!n.dibaca) run(async () => { await api(`/notifications/${n.id_notifikasi}/read`, { method: 'PUT' }); await load(); window.dispatchEvent(new Event('notif')) })
  }
  if (!list) return <Kerangka />
  if (!list.length) return <div className="card py-16 text-center text-gray-400">Belum ada notifikasi untuk Anda</div>
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[320px_minmax(0,1fr)]">
      <section ref={top} className="order-2 scroll-mt-20 min-w-0 lg:order-1">
        <h2 className="mb-3 text-lg font-bold">Daftar Notifikasi</h2>
        <div className="bertahap space-y-3">
          {shown.map((n) => (
            <button key={n.id_notifikasi} onClick={() => open(n)} className={`w-full rounded-2xl p-4 text-left transition duration-200 hover:shadow-md active:scale-[.98] ${sel?.id_notifikasi === n.id_notifikasi ? 'bg-mist ring-1 ring-leaf/30' : 'bg-white'}`}>
              <div className="flex justify-between gap-2"><b>{n.judul}</b><span><Badge c={n.dibaca ? 'gray' : 'yellow'}>{n.dibaca ? 'Sudah Dibaca' : 'Belum Dibaca'}</Badge></span></div>
              <p className="mt-1 line-clamp-2 text-xs text-gray-400">{n.pesan}</p>
            </button>
          ))}
        </div>
        <Pager {...pager} />
      </section>
      <section ref={panel} className="card order-1 min-w-0 scroll-mt-20 self-start lg:sticky lg:top-24 lg:order-2">
        <h2 className="mb-3 font-bold">Detail Notifikasi</h2>
        {sel ? (<div key={sel.id_notifikasi} className="animate-muncul">
          <h3 className="text-xl font-extrabold sm:text-2xl">{sel.judul}</h3>
          <p className="mt-1 text-xs text-gray-400">{sel.created_at}</p>
          <p className="mt-4 leading-relaxed">{sel.pesan}</p>
          {sel.id_penyewaan && <button className="btn-green mt-6" onClick={() => nav(user.role === 'admin' ? `/admin/transaksi?id=${sel.id_penyewaan}` : `/pelanggan/riwayat?id=${sel.id_penyewaan}`)}>Lihat Detail Pesanan</button>}
        </div>) : <p className="text-gray-400">Pilih notifikasi untuk membaca isinya.</p>}
      </section>
    </div>
  )
}
