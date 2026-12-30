import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { LayoutGrid, Package, Tags, ClipboardList, CreditCard, RotateCcw, Users, FileText, Search, ShoppingCart, History, Bell, LogOut, Menu, ArrowLeft } from 'lucide-react'
import { api } from './api.js'

const menus = {
  admin: [['dashboard', 'Dashboard', LayoutGrid], ['alat', 'Data Alat', Package], ['kategori', 'Kelola Kategori', Tags], ['transaksi', 'Transaksi Sewa', ClipboardList], ['pembayaran', 'Pembayaran', CreditCard], ['pengembalian', 'Pengembalian', RotateCcw], ['pelanggan', 'Pelanggan', Users], ['laporan', 'Laporan', FileText]],
  pelanggan: [['dashboard', 'Dashboard', LayoutGrid], ['ketersediaan', 'Ketersediaan Alat', Search], ['keranjang', 'Keranjang', ShoppingCart], ['riwayat', 'Riwayat Pesanan', History], ['notifikasi', 'Notifikasi', Bell]],
}
const titles = { 'admin/dashboard': 'Dashboard Admin', 'admin/alat': 'Kelola Data Alat', 'admin/kategori': 'Kelola Kategori', 'admin/transaksi': 'Kelola Data Transaksi Sewa Alat', 'admin/pembayaran': 'Cek Pembayaran', 'admin/pengembalian': 'Kelola Pengembalian Alat', 'admin/pelanggan': 'Kelola Data Akun Pelanggan', 'admin/laporan': 'Laporan Penyewaan', 'admin/notifikasi': 'Notifikasi Admin', 'pelanggan/dashboard': 'Dashboard Pelanggan', 'pelanggan/ketersediaan': 'Lihat Ketersediaan Alat', 'pelanggan/keranjang': 'Input Pesanan Penyewaan', 'pelanggan/riwayat': 'Riwayat Pesanan', 'pelanggan/notifikasi': 'Notifikasi Pelanggan' }

export const Brand = ({ dark }) => (
  <div className="flex items-center gap-3">
    <img src="/logo.png" alt="" className="h-11 w-11 rounded-full" />
    <div className="leading-tight"><div className="font-extrabold tracking-wide">SEKAWAN</div><div className={`text-[10px] tracking-[.25em] ${dark ? 'text-white/60' : 'text-gray-400'}`}>OUTDOOR</div></div>
  </div>
)

export default function Layout({ user, onLogout }) {
  const [open, setOpen] = useState(false)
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
  return (
    <div className="min-h-screen lg:pl-64">
      {open && <div className="fixed inset-0 z-20 bg-black/40 lg:hidden" onClick={() => setOpen(false)} />}
      <aside className={`fixed inset-y-0 left-0 z-30 flex w-64 flex-col overflow-y-auto bg-forest p-4 text-white transition-transform lg:translate-x-0 ${open ? '' : '-translate-x-full'}`}>
        <Brand dark />
        <div className="mb-2 mt-7 px-3 text-[11px] font-semibold text-white/50">{user.role.toUpperCase()}</div>
        <nav className="flex-1 space-y-1">
          {menus[user.role].map(([to, label, Icon]) => (
            <NavLink key={to} to={`/${user.role}/${to}`} className={({ isActive }) => `flex items-center gap-3 rounded-xl border-l-4 px-3 py-2.5 ${isActive ? 'border-sun bg-white/15 font-semibold' : 'border-transparent text-white/70 hover:bg-white/10'}`}>
              <Icon size={17} />{label}
            </NavLink>
          ))}
          <button onClick={onLogout} className="flex w-full items-center gap-3 rounded-xl border-l-4 border-transparent px-3 py-2.5 text-white/70 hover:bg-white/10"><LogOut size={17} />Logout</button>
        </nav>
        <div className="rounded-2xl bg-white/10 p-3 text-xs"><b>Sistem Penyewaan</b><div className="text-white/60">Alat Outdoor Web</div></div>
      </aside>
      <header className="sticky top-0 z-10 flex items-center gap-3 border-b border-gray-200 bg-white px-4 py-3 lg:px-8">
        <button className="icon-btn lg:hidden" onClick={() => setOpen(true)} aria-label="Menu"><Menu /></button>
        <button className="icon-btn hidden sm:block" onClick={() => nav(-1)} aria-label="Kembali"><ArrowLeft size={18} /></button>
        <h1 className="flex-1 text-base font-extrabold sm:text-xl">{titles[pathname.slice(1)]}</h1>
        <button className="relative rounded-xl bg-mist p-2.5" onClick={() => nav(`/${user.role}/notifikasi`)} aria-label={`Notifikasi, ${unread} belum dibaca`}>
          <Bell size={18} />{unread > 0 && <span className="absolute -right-1 -top-1 min-w-5 rounded-full bg-rose-500 px-1 text-[11px] font-bold leading-5 text-white">{unread}</span>}
        </button>
        <div className="grid h-10 w-10 place-items-center rounded-full bg-leaf font-bold text-white">{user.nama_lengkap[0].toUpperCase()}</div>
        <div className="hidden leading-tight md:block"><div className="font-bold">{user.nama_lengkap}</div><div className="text-xs text-leaf">Online</div></div>
      </header>
      <main className="p-4 lg:p-8"><Outlet context={user} /></main>
    </div>
  )
}
