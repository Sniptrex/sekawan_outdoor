import { useEffect, useState } from 'react'
import { IdCard, LockKeyhole, UserRound } from 'lucide-react'
import { api } from '../api.js'
import { BATAS } from '../../../server/batas.js'
import { Isian, Pengenal } from '../isian.jsx'
import { DataKurang, Field, Password, useAction } from '../ui.jsx'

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
  return (<div className="mx-auto max-w-3xl">
    <DataKurang user={user} tautan={false} />
    <form className="bertahap space-y-5" onSubmit={submit}>
      <Bagian icon={UserRound} judul="Data Diri">
        <Field label="Nama Lengkap"><Isian nama="Nama" batas={BATAS.nama} required autoComplete="name" {...b('nama_lengkap')} /></Field>
        <Field label="Nomor Telepon"><Isian nama="Nomor telepon" jenis="telepon" satuan="angka" batas={BATAS.telepon} required autoComplete="tel" {...b('nomor_telepon')} /></Field>
        <Field label="Email"><input className="input" type="email" required maxLength={BATAS.email[1]} autoComplete="email" {...b('email')} /></Field>
        <Field label="Username"><Isian nama="Username" batas={BATAS.username} required autoCapitalize="none" autoComplete="username" {...b('username')} /></Field>
        <Field label="Alamat" className="sm:col-span-2"><Isian as="textarea" nama="Alamat" batas={BATAS.alamat} rows="3" {...b('alamat')} /></Field>
      </Bagian>
      <Bagian icon={IdCard} judul="Tanda Pengenal" ket="Dipakai toko untuk mencocokkan kartu jaminan. Hanya Anda dan admin yang bisa melihatnya.">
        <Pengenal data={f} onChange={(x) => set({ ...f, ...x })} />
      </Bagian>
      <Bagian icon={LockKeyhole} judul="Ganti Password" ket="Kosongkan bila tidak ingin menggantinya.">
        <Field label="Password lama"><Password batas={[0, 72]} autoComplete="current-password" required={!!f.password} {...b('password_lama')} /></Field>
        <Field label="Password baru"><Password autoComplete="new-password" placeholder="Minimal 6 karakter" required={!!f.password_lama} {...b('password')} /></Field>
      </Bagian>
      <div className="flex justify-end"><button className="btn-green max-sm:w-full" disabled={busy}>Simpan Perubahan</button></div>
    </form>
  </div>)
}
