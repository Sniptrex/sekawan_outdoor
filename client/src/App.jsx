import { useCallback, useEffect, useState } from 'react'
import { Navigate, Route, Routes, useNavigate } from 'react-router-dom'
import { api } from './api.js'
import { Toast } from './ui.jsx'
import Layout from './Layout.jsx'
import { Login, Register } from './pages/auth.jsx'
import * as A from './pages/admin.jsx'
import * as T from './pages/admin-sewa.jsx'
import * as C from './pages/pelanggan.jsx'
import DataDiri from './pages/data-diri.jsx'
import Notifikasi from './pages/notifikasi.jsx'

export default function App() {
  const [user, setUser] = useState(undefined)
  const [msg, setMsg] = useState(null)
  const nav = useNavigate()
  const toast = useCallback((text, error) => setMsg({ text, error, id: Date.now() }), [])
  useEffect(() => { if (!msg) return; const t = setTimeout(() => setMsg(null), 3500); return () => clearTimeout(t) }, [msg])
  useEffect(() => {
    if (!localStorage.getItem('token')) return setUser(null)
    api('/me').then(setUser).catch(() => setUser(null))
  }, [])
  const onLogin = (d) => { localStorage.setItem('token', d.token); setUser(d.user); nav(`/${d.user.role}/dashboard`) }
  const onLogout = () => { localStorage.removeItem('token'); setUser(null); nav('/login') }
  if (user === undefined) return <div className="grid min-h-dvh place-items-center"><img src="/logo.png" alt="Memuat" className="h-20 w-20 animate-pulse rounded-full" /></div>
  const area = (role) => user?.role === role ? <Layout user={user} onUser={setUser} onLogout={onLogout} /> : <Navigate to="/login" replace />
  return (
    <Toast.Provider value={toast}>
      <Routes>
        <Route path="/login" element={user ? <Navigate to={`/${user.role}/dashboard`} replace /> : <Login onLogin={onLogin} />} />
        <Route path="/register" element={<Register />} />
        <Route path="/admin" element={area('admin')}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<A.Dashboard />} />
          <Route path="alat" element={<A.Alat />} />
          <Route path="kategori" element={<A.Kategori />} />
          <Route path="pelanggan" element={<A.Pelanggan />} />
          <Route path="transaksi" element={<T.Transaksi />} />
          <Route path="pembayaran" element={<T.Pembayaran />} />
          <Route path="pengembalian" element={<T.Pengembalian />} />
          <Route path="laporan" element={<T.Laporan />} />
          <Route path="notifikasi" element={<Notifikasi />} />
          <Route path="data-diri" element={<DataDiri user={user} onSaved={setUser} />} />
        </Route>
        <Route path="/pelanggan" element={area('pelanggan')}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<C.Dashboard />} />
          <Route path="ketersediaan" element={<C.Ketersediaan />} />
          <Route path="keranjang" element={<C.Keranjang />} />
          <Route path="riwayat" element={<C.Riwayat />} />
          <Route path="notifikasi" element={<Notifikasi />} />
          <Route path="data-diri" element={<DataDiri user={user} onSaved={setUser} />} />
        </Route>
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
      {msg && <div key={msg.id} role="status" className={`animate-toast fixed bottom-[calc(1rem+env(safe-area-inset-bottom))] left-4 right-4 z-50 mx-auto max-w-md rounded-2xl px-4 py-3 text-center font-semibold text-white shadow-lg ${msg.error ? 'bg-rose-600' : 'bg-leaf'}`}>{msg.text}</div>}
    </Toast.Provider>
  )
}
