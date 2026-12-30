import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../api.js'
import { BATAS } from '../../../server/batas.js'
import { Isian } from '../isian.jsx'
import { Field, Password, useAction } from '../ui.jsx'
import { Brand } from '../Layout.jsx'

const Shell = ({ children, wide }) => (
  <div className="safe-x grid min-h-dvh place-items-center bg-gradient-to-br from-mist to-amber-50 pb-[max(1rem,env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))]">
    <div className={`animate-modal w-full rounded-3xl bg-white p-5 shadow-lg sm:p-7 short:p-5 ${wide ? 'max-w-2xl' : 'max-w-sm'}`}>{children}</div>
  </div>
)
const bind = (f, set, k) => ({ value: f[k] || '', onChange: (e) => set({ ...f, [k]: e.target.value }) })

// akun contoh; hapus daftar ini beserta kotaknya sebelum web dipakai sungguhan
const DEMO = [['Admin', 'admin', 'admin123'], ['Pelanggan', 'pelanggan', 'pelanggan123']]

export function Login({ onLogin }) {
  const [f, set] = useState({})
  const [run, busy] = useAction()
  return (
    <Shell>
      <div className="flex justify-center"><Brand /></div>
      <h1 className="my-5 text-center short:my-3 text-2xl font-extrabold">Masuk ke Akun</h1>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); run(async () => onLogin(await api('/login', { method: 'POST', body: f }))) }}>
        <Field label="Email / Username"><input className="input" autoComplete="username" autoCapitalize="none" maxLength={100} required {...bind(f, set, 'login')} /></Field>
        <Field label="Password"><Password batas={[0, 72]} autoComplete="current-password" required {...bind(f, set, 'password')} /></Field>
        <button className="btn-green w-full" disabled={busy}>Masuk</button>
      </form>
      <p className="mt-5 flex justify-between text-gray-400">Belum punya akun?<Link className="-my-3 py-3 font-bold text-leaf" to="/register">Daftar</Link></p>
      <div className="mt-4 rounded-2xl bg-mist p-3 text-xs">
        <p className="mb-2 text-gray-500"><b>Akun demo</b> · tekan untuk mengisi otomatis</p>
        <div className="grid gap-2">{DEMO.map(([peran, login, password]) => (
          <button key={login} type="button" className="flex min-h-11 items-center justify-between gap-3 rounded-xl bg-white px-3 py-2 text-left transition duration-200 hover:bg-amber-50 active:scale-[.98]" onClick={() => set({ login, password })}>
            <b className="text-leaf">{peran}</b><span className="text-right">{login} / {password}</span>
          </button>
        ))}</div>
      </div>
    </Shell>
  )
}
export function Register() {
  const [f, set] = useState({})
  const [run, busy] = useAction()
  const nav = useNavigate()
  const submit = (e) => { e.preventDefault(); run(async () => { await api('/register', { method: 'POST', body: f }); nav('/login') }, 'Akun berhasil dibuat, silakan masuk') }
  return (
    <Shell wide>
      <div className="flex flex-wrap items-center justify-between gap-3"><Brand /><Link to="/login" className="btn-ghost text-xs">Kembali ke Login</Link></div>
      <h1 className="my-5 text-2xl font-extrabold">Buat Akun Pelanggan</h1>
      <form className="grid gap-4 sm:grid-cols-2" onSubmit={submit}>
        <Field label="Nama Lengkap"><Isian nama="Nama" batas={BATAS.nama} required placeholder="Masukkan nama lengkap" {...bind(f, set, 'nama_lengkap')} /></Field>
        <Field label="Nomor Telepon"><Isian nama="Nomor telepon" jenis="telepon" satuan="angka" batas={BATAS.telepon} required placeholder="Masukkan nomor telepon" {...bind(f, set, 'nomor_telepon')} /></Field>
        <Field label="Email" className="sm:col-span-2"><input className="input" type="email" required maxLength={BATAS.email[1]} placeholder="Masukkan email aktif" {...bind(f, set, 'email')} /></Field>
        <Field label="Username"><Isian nama="Username" batas={BATAS.username} required autoCapitalize="none" placeholder="Buat username pelanggan" {...bind(f, set, 'username')} /></Field>
        <Field label="Password"><Password required autoComplete="new-password" placeholder="Minimal 6 karakter" {...bind(f, set, 'password')} /></Field>
        <Field label="Alamat" className="sm:col-span-2"><Isian as="textarea" nama="Alamat" batas={BATAS.alamat} rows="3" placeholder="Masukkan alamat lengkap" {...bind(f, set, 'alamat')} /></Field>
        <div className="flex justify-end gap-3 sm:col-span-2"><Link to="/login" className="btn-ghost">Batal</Link><button className="btn-green" disabled={busy}>Daftar</button></div>
      </form>
    </Shell>
  )
}
