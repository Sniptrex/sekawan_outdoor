import { useEffect, useState } from 'react'
import { IdCard, LockKeyhole, UserRound } from 'lucide-react'
import { api } from '../api.js'
import { DataKurang, Field, Password, useAction } from '../ui.jsx'

export const JenisPengenal = (props) => <select className="input" {...props}><option value="">Belum diisi</option><option>KTP</option><option>SIM</option><option>Kartu Pelajar</option></select>
const Bagian = ({ icon: Icon, judul, ket, children }) => (
  <section className="card">
    <h2 className="flex items-center gap-2 text-lg font-bold"><Icon size={20} className="shrink-0 text-leaf" />{judul}</h2>
    {ket && <p className="mt-1 text-xs text-gray-500">{ket}</p>}
    <div className="mt-4 grid gap-4 sm:grid-cols-2">{children}</div>
  </section>
)

export default function DataDiri({ user, onSaved }) {
  const [f, set] = useState({ ...user, password_lama: '', password: '' })
  const [run, busy] = useAction()
  // nama juga bisa diubah dari profil di header
  useEffect(() => set((x) => ({ ...x, nama_lengkap: user.nama_lengkap })), [user.nama_lengkap])
  const b = (k) => ({ value: f[k] ?? '', onChange: (e) => set({ ...f, [k]: e.target.value }) })
  const submit = (e) => { e.preventDefault(); run(async () => {
    const baru = await api('/me', { method: 'PUT', body: f })
    onSaved(baru)
    set({ ...baru, password_lama: '', password: '' })
  }, 'Data diri berhasil disimpan') }
  const ktp = f.jenis_pengenal === 'KTP'
  return (<div className="mx-auto max-w-3xl">
    <DataKurang user={user} tautan={false} />
    <form className="bertahap space-y-5" onSubmit={submit}>
      <Bagian icon={UserRound} judul="Data Diri">
        <Field label="Nama Lengkap"><input className="input" required maxLength={150} autoComplete="name" {...b('nama_lengkap')} /></Field>
        <Field label="Nomor Telepon"><input className="input" type="tel" required maxLength={25} autoComplete="tel" {...b('nomor_telepon')} /></Field>
        <Field label="Email"><input className="input" type="email" required maxLength={150} autoComplete="email" {...b('email')} /></Field>
        <Field label="Username"><input className="input" required maxLength={100} autoCapitalize="none" autoComplete="username" {...b('username')} /></Field>
        {user.role === 'pelanggan' && <Field label="Alamat" className="sm:col-span-2"><textarea className="input" rows="3" {...b('alamat')} /></Field>}
      </Bagian>
      <Bagian icon={IdCard} judul="Tanda Pengenal" ket={user.role === 'pelanggan' ? 'Dipakai toko untuk mencocokkan kartu jaminan. Hanya Anda dan admin yang bisa melihatnya.' : 'Hanya Anda yang bisa melihatnya.'}>
        <Field label="Jenis Tanda Pengenal"><JenisPengenal {...b('jenis_pengenal')} /></Field>
        <Field label="Nomor Tanda Pengenal"><input className="input" inputMode={ktp || f.jenis_pengenal === 'SIM' ? 'numeric' : 'text'} maxLength={30} autoComplete="off" required={!!f.jenis_pengenal} placeholder={ktp ? '16 angka NIK' : 'Nomor pada kartu'} {...b('nomor_pengenal')} /></Field>
      </Bagian>
      <Bagian icon={LockKeyhole} judul="Ganti Password" ket="Kosongkan bila tidak ingin menggantinya.">
        <Field label="Password lama"><Password autoComplete="current-password" required={!!f.password} {...b('password_lama')} /></Field>
        <Field label="Password baru"><Password autoComplete="new-password" minLength={6} placeholder="Minimal 6 karakter" required={!!f.password_lama} {...b('password')} /></Field>
      </Bagian>
      <div className="flex justify-end"><button className="btn-green max-sm:w-full" disabled={busy}>Simpan Perubahan</button></div>
    </form>
  </div>)
}
