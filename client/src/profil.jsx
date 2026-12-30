import { useState } from 'react'
import { ImagePlus, Trash2 } from 'lucide-react'
import { api } from './api.js'
import { siapkanFoto } from './foto.jsx'
import { BATAS } from '../../server/batas.js'
import { Isian } from './isian.jsx'
import { Avatar, Field, Modal, useAction } from './ui.jsx'

// form singkat dari header: foto dan nama saja
export default function Profil({ user, onClose, onSaved }) {
  const [nama, setNama] = useState(user.nama_lengkap)
  const [foto, setFoto] = useState(undefined) // undefined = tidak diubah, null = dihapus
  const [run, busy] = useAction()
  const pilih = (e) => { const file = e.target.files[0]; e.target.value = ''; if (file) run(async () => setFoto(await siapkanFoto(file, { maks: 512, persegi: true }))) }
  const tampil = foto === undefined ? user.foto : foto?.src
  const fotoBerubah = Boolean(foto) || (foto === null && Boolean(user.foto))
  const submit = (e) => { e.preventDefault(); run(async () => {
    if (nama.trim() !== user.nama_lengkap) onSaved(await api('/me', { method: 'PUT', body: { nama_lengkap: nama } }))
    if (fotoBerubah) {
      const fd = new FormData()
      if (foto) fd.append('foto', foto.blob, 'foto.jpg'); else fd.append('hapus', '1')
      onSaved(await api('/me/foto', { method: 'POST', body: fd }))
    }
    onClose()
  }, 'Profil berhasil disimpan') }
  return (
    <Modal title="Profil" onClose={onClose}>
      <form className="flex flex-col items-center gap-5" onSubmit={submit}>
        <Avatar user={{ ...user, foto: tampil }} className="h-32 w-32 text-5xl short:h-24 short:w-24 short:text-4xl" />
        <div className="flex flex-wrap justify-center gap-2">
          <label className="btn-ghost cursor-pointer focus-within:ring-2 focus-within:ring-leaf"><ImagePlus size={16} />{tampil ? 'Ganti Foto' : 'Unggah Foto'}<input type="file" className="sr-only" aria-label="Foto profil" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={pilih} /></label>
          {tampil && <button type="button" className="btn-ghost !text-rose-600" disabled={busy} onClick={() => setFoto(null)}><Trash2 size={16} />Hapus Foto</button>}
        </div>
        <Field label="Nama" className="w-full"><Isian nama="Nama" batas={BATAS.nama} required autoComplete="name" value={nama} onChange={(e) => setNama(e.target.value)} /></Field>
        <div className="flex w-full justify-end gap-3"><button type="button" className="btn-ghost" onClick={onClose}>Batal</button><button className="btn-green" disabled={busy}>Simpan</button></div>
      </form>
    </Modal>
  )
}
