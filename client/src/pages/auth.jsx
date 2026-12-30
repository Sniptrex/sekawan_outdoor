import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Eye, EyeOff } from 'lucide-react'
import { api } from '../api.js'
import { Field, useAction } from '../ui.jsx'
import { Brand } from '../Layout.jsx'

function Password(props) {
  const [show, setShow] = useState(false)
  return (
    <div className="relative">
      <input {...props} type={show ? 'text' : 'password'} className="input pr-11" />
      <button type="button" className="icon-btn absolute right-1 top-1" onClick={() => setShow(!show)} aria-label="Tampilkan password">{show ? <EyeOff size={17} /> : <Eye size={17} />}</button>
    </div>
  )
}
const Shell = ({ children, wide }) => (
  <div className="grid min-h-screen place-items-center bg-gradient-to-br from-mist to-amber-50 p-4">
    <div className={`w-full rounded-3xl bg-white p-7 shadow-lg ${wide ? 'max-w-2xl' : 'max-w-sm'}`}>{children}</div>
  </div>
)
const bind = (f, set, k) => ({ value: f[k] || '', onChange: (e) => set({ ...f, [k]: e.target.value }) })

export function Login({ onLogin }) {
  const [f, set] = useState({})
  const [run, busy] = useAction()
  return (
    <Shell>
      <div className="flex justify-center"><Brand /></div>
      <h1 className="my-5 text-center text-2xl font-extrabold">Masuk ke Akun</h1>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); run(async () => onLogin(await api('/login', { method: 'POST', body: f }))) }}>
        <Field label="Email / Username"><input className="input" autoComplete="username" autoCapitalize="none" required {...bind(f, set, 'login')} /></Field>
        <Field label="Password"><Password autoComplete="current-password" required {...bind(f, set, 'password')} /></Field>
        <button className="btn-green w-full" disabled={busy}>Masuk</button>
      </form>
      <p className="mt-5 flex justify-between text-gray-400">Belum punya akun?<Link className="font-bold text-leaf" to="/register">Daftar</Link></p>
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
      <div className="flex items-center justify-between"><Brand /><Link to="/login" className="btn-ghost text-xs">Kembali ke Login</Link></div>
      <h1 className="my-5 text-2xl font-extrabold">Buat Akun Pelanggan</h1>
      <form className="grid gap-4 sm:grid-cols-2" onSubmit={submit}>
        <Field label="Nama Lengkap"><input className="input" required placeholder="Masukkan nama lengkap" {...bind(f, set, 'nama_lengkap')} /></Field>
        <Field label="Nomor Telepon"><input className="input" required inputMode="tel" placeholder="Masukkan nomor telepon" {...bind(f, set, 'nomor_telepon')} /></Field>
        <Field label="Email" className="sm:col-span-2"><input className="input" type="email" required placeholder="Masukkan email aktif" {...bind(f, set, 'email')} /></Field>
        <Field label="Username"><input className="input" required autoCapitalize="none" placeholder="Buat username pelanggan" {...bind(f, set, 'username')} /></Field>
        <Field label="Password"><Password required minLength={6} autoComplete="new-password" placeholder="Minimal 6 karakter" {...bind(f, set, 'password')} /></Field>
        <Field label="Alamat" className="sm:col-span-2"><textarea className="input" rows="3" placeholder="Masukkan alamat lengkap" {...bind(f, set, 'alamat')} /></Field>
        <div className="flex justify-end gap-3 sm:col-span-2"><Link to="/login" className="btn-ghost">Batal</Link><button className="btn-green" disabled={busy}>Daftar</button></div>
      </form>
    </Shell>
  )
}
