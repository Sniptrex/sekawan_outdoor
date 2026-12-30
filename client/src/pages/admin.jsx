import { useState } from 'react'
import { Pencil, Trash2 } from 'lucide-react'
import { api, rupiah, urutNama } from '../api.js'
import { BATAS, MAKS } from '../../../server/batas.js'
import { Isian, Pengenal } from '../isian.jsx'
import { PilihFoto, siapkanFoto } from '../foto.jsx'
import { Badge, Field, Kerangka, Modal, Password, Search, Stat, Table, ToolIcon, useAction, useData } from '../ui.jsx'

export function Dashboard() {
  const [d] = useData('/admin/dashboard', null)
  if (!d) return <Kerangka kartu={4} />
  return (<>
    <div className="bertahap grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">
      <Stat label="Alat Tersedia" value={d.tersedia} />
      <Stat label="Pesanan Masuk" value={d.masuk} dot="text-sun" />
      <Stat label="Belum Bayar" value={d.belumBayar} dot="text-rose-500" />
      <Stat label="Pendapatan" value={rupiah(d.pendapatan)} />
    </div>
    <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      <section className="card">
        <h2 className="mb-4 text-lg font-bold">Monitoring Stok per Kategori</h2>
        {d.stok.map((s) => { const p = s.total ? Math.round((s.tersedia / s.total) * 100) : 0; return (
          <div key={s.nama_kategori} className="mb-4">
            <div className="mb-1 flex justify-between text-xs"><span>{s.nama_kategori}</span><b>{p}%</b></div>
            <div className="h-2.5 rounded-full bg-gray-100"><div className="h-full origin-left animate-isi rounded-full bg-leaf" style={{ width: p + '%' }} /></div>
          </div>) })}
      </section>
      <section className="card">
        <h2 className="mb-4 text-lg font-bold">Aktivitas Terbaru</h2>
        {d.aktivitas.map((a) => <p key={a.id} className="mb-3 flex gap-2"><span className="text-leaf">●</span><span className="min-w-0 wrap-anywhere">{a.teks}</span></p>)}
        {!d.aktivitas.length && <p className="text-gray-400">Belum ada aktivitas.</p>}
      </section>
    </div>
    <div className="mt-5"><Alat /></div>
  </>)
}

// form tambah/edit/hapus generik
function useCrud(base, idKey, load) {
  const [form, setForm] = useState(null)
  const [del, setDel] = useState(null)
  const [run, busy] = useAction()
  const set = (k) => ({ value: form?.[k] ?? '', onChange: (e) => setForm({ ...form, [k]: e.target.value }) })
  const save = (e) => { e.preventDefault(); run(async () => { await api(form[idKey] ? `${base}/${form[idKey]}` : base, { method: form[idKey] ? 'PUT' : 'POST', body: form }); setForm(null); await load() }, 'Data berhasil disimpan') }
  const remove = () => run(async () => { await api(`${base}/${del[idKey]}`, { method: 'DELETE' }); await load() }, 'Data berhasil dihapus').then(() => setDel(null))
  const actions = (row) => (
    <div className="flex"><button className="icon-btn" aria-label="Edit" onClick={() => setForm({ ...row, password: '' })}><Pencil size={16} /></button><button className="icon-btn text-rose-500" aria-label="Hapus" onClick={() => setDel(row)}><Trash2 size={16} /></button></div>
  )
  return { form, setForm, set, save, busy, run, actions, del, setDel, remove }
}
export const Confirm = ({ text, onNo, onYes, busy }) => (
  <Modal title="Konfirmasi Hapus" onClose={onNo}><p>{text}</p><div className="mt-5 flex justify-end gap-3"><button className="btn-ghost" onClick={onNo}>Tidak</button><button className="btn-red" disabled={busy} onClick={onYes}>Ya, hapus</button></div></Modal>
)
const Buttons = ({ busy, onCancel }) => <div className="flex justify-end gap-3 sm:col-span-2"><button type="button" className="btn-ghost" onClick={onCancel}>Batal</button><button className="btn-green" disabled={busy}>Simpan</button></div>

export function Alat() {
  const [s, setS] = useState('')
  const [onlyReady, setReady] = useState(false)
  const [rows, load, memuat] = useData('/admin/alat?q=' + encodeURIComponent(s), [])
  const [kategori] = useData('/admin/kategori', [])
  const c = useCrud('/admin/alat', 'id_alat', load)
  const upload = (file) => file && c.run(async () => { const { blob } = await siapkanFoto(file, { maks: 1200 }); const fd = new FormData(); fd.append('foto', blob, 'foto.jpg'); const { url } = await api('/admin/upload', { method: 'POST', body: fd }); c.setForm((f) => ({ ...f, foto: url })) }, 'Foto terunggah')
  return (<>
    <Search placeholder="Cari kode / nama / kategori alat" onSearch={setS}>
      <button type="button" className="btn-ghost" onClick={() => setReady(!onlyReady)}>{onlyReady ? 'Semua Alat' : 'Cek Ketersediaan'}</button>
      <button type="button" className="btn-sun" onClick={() => c.setForm({ kondisi: 'baik' })}>Tambah Alat</button>
    </Search>
    <Table memuat={memuat} reset={s + onlyReady} head={['Kode', 'Gambar', 'Nama Alat', 'Kategori', 'Harga/hari', 'Stok', 'Kondisi', 'Status', 'Aksi']}
      rows={rows.filter((a) => !onlyReady || a.status === 'tersedia').map((a) => ({ key: a.id_alat, cells: [<b>{a.kode_alat}</b>, <ToolIcon item={a} size={48} />, a.nama_alat, a.nama_kategori, rupiah(a.harga_sewa), `${a.stok_tersedia}/${a.stok_total}`,
        <Badge c={{ baik: 'green', perlu_perawatan: 'yellow', rusak: 'red' }[a.kondisi]}>{{ baik: 'Baik', perlu_perawatan: 'Perawatan', rusak: 'Rusak' }[a.kondisi]}</Badge>,
        <Badge c={a.status === 'tersedia' ? 'green' : 'red'}>{a.status === 'tersedia' ? 'Tersedia' : 'Tidak Tersedia'}</Badge>, c.actions(a)] }))} />
    {c.form && <Modal title={c.form.id_alat ? 'Edit Alat' : 'Tambah Alat'} onClose={() => c.setForm(null)} wide>
      <form className="grid gap-4 sm:grid-cols-2" onSubmit={c.save}>
        <Field label="Kode Alat"><Isian nama="Kode alat" batas={BATAS.kode} required {...c.set('kode_alat')} /></Field>
        <Field label="Nama Alat"><Isian nama="Nama alat" batas={BATAS.nama} required {...c.set('nama_alat')} /></Field>
        <Field label="Kategori"><select className="input" required {...c.set('id_kategori')}><option value="">Pilih kategori</option>{urutNama(kategori, 'nama_kategori').map((k) => <option key={k.id_kategori} value={k.id_kategori}>{k.nama_kategori}</option>)}</select></Field>
        <Field label="Kondisi"><select className="input" {...c.set('kondisi')}><option value="baik">Baik</option><option value="perlu_perawatan">Perlu perawatan</option><option value="rusak">Rusak</option></select></Field>
        <Field label="Harga sewa per hari"><Isian nama="Harga" jenis="angka" min={1} maks={MAKS.harga} required {...c.set('harga_sewa')} /></Field>
        <Field label="Stok total"><Isian nama="Stok" jenis="angka" maks={MAKS.stok} required {...c.set('stok_total')} /></Field>
        <Field label="Deskripsi" className="sm:col-span-2"><Isian as="textarea" nama="Deskripsi" batas={BATAS.deskripsi} {...c.set('deskripsi')} /></Field>
        <div className="sm:col-span-2"><span className="mb-1 block text-xs font-semibold text-gray-600">Foto Alat (opsional)</span><PilihFoto item={c.form} busy={c.busy} onFile={upload} onHapus={() => c.setForm((f) => ({ ...f, foto: null }))} /></div>
        <Buttons busy={c.busy} onCancel={() => c.setForm(null)} />
      </form>
    </Modal>}
    {c.del && <Confirm text={`Hapus alat ${c.del.nama_alat}?`} onNo={() => c.setDel(null)} onYes={c.remove} busy={c.busy} />}
  </>)
}

export function Kategori() {
  const [s, setS] = useState('')
  const [rows, load, memuat] = useData('/admin/kategori?q=' + encodeURIComponent(s), [])
  const c = useCrud('/admin/kategori', 'id_kategori', load)
  return (<>
    <Search placeholder="Cari nama atau deskripsi kategori" onSearch={setS}><button type="button" className="btn-sun" onClick={() => c.setForm({})}>Tambah Kategori</button></Search>
    <p className="mt-5 text-xs text-gray-400">Kategori yang masih digunakan oleh data alat tidak dapat dihapus.</p>
    <Table memuat={memuat} reset={s} head={['Nama', 'Deskripsi', 'Jumlah Alat', 'Aksi']} rows={rows.map((k) => ({ key: k.id_kategori, cells: [<b>{k.nama_kategori}</b>, k.deskripsi, `${k.jumlah_alat} alat`, c.actions(k)] }))} />
    {c.form && <Modal title={c.form.id_kategori ? 'Edit Kategori' : 'Tambah Kategori'} onClose={() => c.setForm(null)}>
      <form className="grid gap-4" onSubmit={c.save}>
        <Field label="Nama Kategori"><Isian nama="Nama kategori" batas={BATAS.kategori} required {...c.set('nama_kategori')} /></Field>
        <Field label="Deskripsi"><Isian as="textarea" nama="Deskripsi" batas={BATAS.deskripsi} {...c.set('deskripsi')} /></Field>
        <Buttons busy={c.busy} onCancel={() => c.setForm(null)} />
      </form>
    </Modal>}
    {c.del && <Confirm text={`Hapus kategori ${c.del.nama_kategori}?`} onNo={() => c.setDel(null)} onYes={c.remove} busy={c.busy} />}
  </>)
}

export function Pelanggan() {
  const [s, setS] = useState('')
  const [rows, load, memuat] = useData('/admin/pelanggan?q=' + encodeURIComponent(s), [])
  const c = useCrud('/admin/pelanggan', 'id_pelanggan', load)
  return (<>
    <Search placeholder="Cari nama / username" onSearch={setS}><button type="button" className="btn-sun" onClick={() => c.setForm({ status: 'aktif', catatan: 'Pelanggan' })}>Tambah Pelanggan</button></Search>
    <Table memuat={memuat} reset={s} head={['Nama', 'Username', 'Email', 'Telepon', 'Status', 'Catatan', 'Aksi']} rows={rows.map((p) => ({ key: p.id_pelanggan, cells: [<b className="wrap-anywhere">{p.nama_lengkap}</b>, <span className="wrap-anywhere">{p.username}</span>, <span className="wrap-anywhere">{p.email}</span>, p.nomor_telepon, <Badge c={p.status === 'aktif' ? 'green' : 'red'}>{p.status === 'aktif' ? 'Aktif' : 'Nonaktif'}</Badge>, p.catatan, c.actions(p)] }))} />
    {c.form && <Modal title={c.form.id_pelanggan ? 'Edit Pelanggan' : 'Tambah Pelanggan'} onClose={() => c.setForm(null)} wide>
      <form className="grid gap-4 sm:grid-cols-2" onSubmit={c.save}>
        <Field label="Nama Lengkap"><Isian nama="Nama" batas={BATAS.nama} required {...c.set('nama_lengkap')} /></Field>
        <Field label="Nomor Telepon"><Isian nama="Nomor telepon" jenis="telepon" satuan="angka" batas={BATAS.telepon} required {...c.set('nomor_telepon')} /></Field>
        <Field label="Email"><input className="input" type="email" required maxLength={BATAS.email[1]} {...c.set('email')} /></Field>
        <Field label="Username"><Isian nama="Username" batas={BATAS.username} required autoCapitalize="none" {...c.set('username')} /></Field>
        <Field label={c.form.id_pelanggan ? 'Password baru (opsional)' : 'Password'}><Password autoComplete="new-password" required={!c.form.id_pelanggan} {...c.set('password')} /></Field>
        <Field label="Status"><select className="input" {...c.set('status')}><option value="aktif">Aktif</option><option value="nonaktif">Nonaktif</option></select></Field>
        <Field label="Catatan"><Isian nama="Catatan" batas={[0, 100]} {...c.set('catatan')} /></Field>
        <Field label="Alamat"><Isian nama="Alamat" batas={BATAS.alamat} {...c.set('alamat')} /></Field>
        <Pengenal data={c.form} onChange={(x) => c.setForm({ ...c.form, ...x })} />
        <Buttons busy={c.busy} onCancel={() => c.setForm(null)} />
      </form>
    </Modal>}
    {c.del && <Confirm text={`Hapus akun ${c.del.nama_lengkap}?`} onNo={() => c.setDel(null)} onYes={c.remove} busy={c.busy} />}
  </>)
}
