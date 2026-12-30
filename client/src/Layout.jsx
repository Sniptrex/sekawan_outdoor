import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { LayoutGrid, Package, Tags, ClipboardList, CreditCard, RotateCcw, Users, FileText, Search, ShoppingCart, History, Bell, LogOut, Menu, IdCard } from 'lucide-react'
import { api } from './api.js'
import { Avatar } from './ui.jsx'
import Profil from './profil.jsx'

const menus = {
  admin: [['dashboard', 'Dashboard', LayoutGrid], ['alat', 'Data Alat', Package], ['kategori', 'Kelola Kategori', Tags], ['transaksi', 'Transaksi Sewa', ClipboardList], ['pembayaran', 'Pembayaran', CreditCard], ['pengembalian', 'Pengembalian', RotateCcw], ['pelanggan', 'Pelanggan', Users], ['laporan', 'Laporan', FileText], ['data-diri', 'Data Diri', IdCard]],
  pelanggan: [['dashboard', 'Dashboard', LayoutGrid], ['ketersediaan', 'Ketersediaan Alat', Search], ['keranjang', 'Keranjang', ShoppingCart], ['riwayat', 'Riwayat Pesanan', History], ['notifikasi', 'Notifikasi', Bell], ['data-diri', 'Data Diri', IdCard]],
}
const titles = { 'admin/dashboard': 'Dashboard Admin', 'admin/alat': 'Kelola Data Alat', 'admin/kategori': 'Kelola Kategori', 'admin/transaksi': 'Kelola Data Transaksi Sewa Alat', 'admin/pembayaran': 'Cek Pembayaran', 'admin/pengembalian': 'Kelola Pengembalian Alat', 'admin/pelanggan': 'Kelola Data Akun Pelanggan', 'admin/laporan': 'Laporan Penyewaan', 'admin/notifikasi': 'Notifikasi Admin', 'admin/data-diri': 'Data Diri', 'pelanggan/data-diri': 'Data Diri', 'pelanggan/dashboard': 'Dashboard Pelanggan', 'pelanggan/ketersediaan': 'Lihat Ketersediaan Alat', 'pelanggan/keranjang': 'Input Pesanan Penyewaan', 'pelanggan/riwayat': 'Riwayat Pesanan', 'pelanggan/notifikasi': 'Notifikasi Pelanggan' }

export const Brand = ({ dark }) => (
  <div className="flex items-center gap-3">
    <img src="/logo.png" alt="" className="h-11 w-11 rounded-full" />
    <div className="leading-tight"><div className="font-extrabold tracking-wide">SEKAWAN</div><div className={`text-[10px] tracking-[.25em] ${dark ? 'text-white/60' : 'text-gray-400'}`}>OUTDOOR</div></div>
  </div>
)

export default function Layout({ user, onUser, onLogout }) {
  const [open, setOpen] = useState(false)
  const [profil, setProfil] = useState(false)
  const [unread, setUnread] = useState(0)
  const { pathname } = useLocation()
  const nav = useNavigate()
  useEffect(() => {
    setOpen(false)
    const check = () => api('/notifications').then((n) => setUnread(n.filter((x) => !x.dibaca).length)).catch(() => {})
    check()
    window.addEventListener('notif', check)
    return () => window.removeEventListener('notif', check)
  }, [pathname])
  useEffect(() => {
    if (!open) return
    const esc = (e) => { if (e.key === 'Escape') setOpen(false) }
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [open])
  return (
    <div className="min-h-dvh lg:pl-64">
      <div className={`fixed inset-0 z-20 bg-black/40 transition-opacity duration-300 lg:hidden ${open ? 'menu-terbuka' : 'pointer-events-none opacity-0'}`} onClick={() => setOpen(false)} />
      <aside className={`fixed inset-y-0 left-0 z-30 flex w-[calc(16rem+env(safe-area-inset-left))] flex-col overflow-y-auto overscroll-contain bg-forest pb-[max(1rem,env(safe-area-inset-bottom))] pl-[calc(1rem+env(safe-area-inset-left))] pr-4 pt-[max(1rem,env(safe-area-inset-top))] text-white transition-[translate,visibility] duration-300 ease-halus lg:visible lg:w-64 lg:translate-x-0 lg:pl-4 ${open ? '' : 'invisible -translate-x-full'}`}>
        <Link to={`/${user.role}/dashboard`} onClick={() => setOpen(false)} aria-label="Sekawan Outdoor, ke dashboard" className="rounded-xl"><Brand dark /></Link>
        <div className="mb-2 mt-7 px-3 short:mt-3 text-[11px] font-semibold text-white/50">{user.role.toUpperCase()}</div>
        <nav className="flex-1 space-y-1 pb-4">
          {menus[user.role].map(([to, label, Icon]) => (
            <NavLink key={to} onClick={() => setOpen(false)} to={`/${user.role}/${to}`} className={({ isActive }) => `flex items-center gap-3 rounded-xl border-l-4 px-3 py-2.5 transition duration-200 ${isActive ? 'border-sun bg-white/15 font-semibold' : 'border-transparent text-white/70 hover:translate-x-1 hover:bg-white/10'}`}>
              <Icon size={17} />{label}
            </NavLink>
          ))}
          <button onClick={onLogout} className="flex w-full items-center gap-3 rounded-xl border-l-4 border-transparent px-3 py-2.5 text-white/70 transition duration-200 hover:translate-x-1 hover:bg-white/10"><LogOut size={17} />Logout</button>
        </nav>
        <div className="rounded-2xl bg-white/10 p-3 text-xs"><b>Sistem Penyewaan</b><div className="text-white/60">Alat Outdoor Web</div></div>
      </aside>
      <header className="sticky top-0 z-10 flex items-center gap-2 safe-x border-b border-gray-200 bg-white pb-3 pt-[max(.75rem,env(safe-area-inset-top))] sm:gap-3 lg:[--safe-gap:2rem] short:pb-1.5 short:pt-1.5">
        <button className="icon-btn lg:hidden" onClick={() => setOpen(true)} aria-label="Menu"><Menu /></button>
        <h1 key={pathname} className="animate-pudar min-w-0 flex-1 text-base font-extrabold leading-tight sm:text-xl">{titles[pathname.slice(1)]}</h1>
        <button className="relative grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-mist transition duration-200 active:scale-90" onClick={() => nav(`/${user.role}/notifikasi`)} aria-label={`Notifikasi, ${unread} belum dibaca`}>
          <Bell size={18} />{unread > 0 && <span className="absolute -right-1 -top-1 min-w-5 rounded-full bg-rose-500 px-1 text-[11px] font-bold leading-5 text-white">{unread}</span>}
        </button>
        <button className="flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-2 rounded-xl text-left transition duration-200 hover:bg-gray-100 active:scale-95 md:px-2" onClick={() => setProfil(true)} aria-label={`Profil, ${user.nama_lengkap}`}>
          <Avatar user={user} />
          <span className="hidden max-w-48 leading-tight md:block"><span className="block truncate font-bold">{user.nama_lengkap}</span><span className="block text-xs text-leaf">Online</span></span>
        </button>
      </header>
      {profil && <Profil user={user} onClose={() => setProfil(false)} onSaved={onUser} />}
      <main className="safe-x pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-4 lg:pb-8 lg:pt-8 lg:[--safe-gap:2rem]"><div key={pathname} className="animate-halaman mx-auto max-w-[1600px]"><Outlet context={user} /></div></main>
    </div>
  )
}
