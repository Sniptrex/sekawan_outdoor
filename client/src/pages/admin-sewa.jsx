import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { CreditCard, Eye, Pencil, RotateCcw, Trash2 } from 'lucide-react'
import { api, download, metode, rupiah, tanggal, today, urutNama } from '../api.js'
import { Badge, Field, Kerangka, Modal, Pesanan, Search, Stat, Table, statusBayar, statusKembali, statusSewa, useAction, useData } from '../ui.jsx'
import { BATAS, MAKS } from '../../../server/batas.js'
import { Isian, Jaminan } from '../isian.jsx'
import { GambarQris, RekeningBank } from '../cara-bayar.jsx'
import Detail from './detail.jsx'
import { Confirm } from './admin.jsx'

function useRentals() {
  const [s, setS] = useState('')
  const [rows, load, memuat] = useData('/admin/rentals?q=' + encodeURIComponent(s), [])
  const [detail, setDetail] = useState(null)
  const [run, busy] = useAction()
  const open = (id, extra = {}) => run(async () => setDetail({ ...(await api('/admin/rentals/' + id)), ...extra }))
  return { rows, load, memuat, s, setS, detail, setDetail, open, run, busy }
}

function TambahTransaksi({ onClose, onSaved }) {
  const [pelanggan] = useData('/admin/pelanggan', [])
  const [alat] = useData('/admin/alat', [])
  const [f, set] = useState({ tgl_sewa: today(), tgl_kembali: today(), metode_pembayaran: 'cash' })
  const [qty, setQty] = useState({})
  const [cari, setCari] = useState('')
  const penyewa = pelanggan.find((p) => String(p.id_pelanggan) === f.id_pelanggan)
  const dipilih = Object.values(qty).filter((n) => n > 0).length
  const [run, busy] = useAction()
  const b = (k) => ({ value: f[k] || '', onChange: (e) => set({ ...f, [k]: e.target.value }) })
  const submit = (e) => { e.preventDefault(); run(async () => {
    await api('/admin/rentals', { method: 'POST', body: { ...f, items: Object.entries(qty).filter(([, n]) => n > 0).map(([id_alat, jumlah]) => ({ id_alat, jumlah })) } })
    await onSaved(); onClose()
  }, 'Transaksi berhasil ditambahkan') }
  return (
    <Modal title="Input Transaksi" onClose={onClose} wide>
      <form className="grid gap-4 sm:grid-cols-2" onSubmit={submit}>
        <Field label="Pelanggan" className="sm:col-span-2"><select className="input" value={f.id_pelanggan || ''} onChange={(e) => set({ ...f, id_pelanggan: e.target.value, jenis_jaminan: pelanggan.find((p) => String(p.id_pelanggan) === e.target.value)?.jenis_pengenal || '' })}><option value="">Pilih pelanggan</option>{urutNama(pelanggan, 'nama_lengkap').filter((p) => p.status === 'aktif').map((p) => <option key={p.id_pelanggan} value={p.id_pelanggan} disabled={p.kurang?.length > 0}>{p.nama_lengkap}{p.kurang?.length > 0 && ' (data diri belum lengkap)'}</option>)}</select></Field>
        <Field label="Tanggal Sewa"><input type="date" className="input" min={today()} {...b('tgl_sewa')} /></Field>
        <Field label="Tanggal Kembali"><input type="date" className="input" min={f.tgl_sewa} {...b('tgl_kembali')} /></Field>
        <Field label="Jenis Jaminan"><Jaminan pengenal={penyewa?.pengenal} kosong="Pilih pelanggan dulu" {...b('jenis_jaminan')} /></Field>
        <Field label="Metode"><select className="input" {...b('metode_pembayaran')}>{Object.entries(metode).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
        <div className="sm:col-span-2">
          <b className="text-xs text-gray-600">Alat dan jumlah{dipilih > 0 && ` (${dipilih} alat dipilih)`}</b>
          <input className="input mt-1" type="search" placeholder="Cari alat" aria-label="Cari alat" value={cari} onChange={(e) => setCari(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') e.preventDefault() }} />
          <div className="mt-2 max-h-64 overflow-y-auto pr-1">
          {alat.filter((a) => a.status === 'tersedia' && (qty[a.id_alat] > 0 || `${a.nama_alat} ${a.kode_alat} ${a.nama_kategori}`.toLowerCase().includes(cari.toLowerCase()))).map((a) => (
            <label key={a.id_alat} className="flex items-center justify-between gap-3 border-b border-gray-100 py-2"><span className="min-w-0">{a.nama_alat} <span className="text-gray-400">({rupiah(a.harga_sewa)}/hari, stok {a.stok_tersedia})</span></span>
              <Isian nama="Jumlah" jenis="angka" maks={a.stok_tersedia} className="input !w-20 shrink-0" value={qty[a.id_alat] || ''} onChange={(e) => setQty({ ...qty, [a.id_alat]: e.target.value })} /></label>
          ))}
          </div>
        </div>
        <div className="flex justify-end gap-3 sm:col-span-2"><button type="button" className="btn-ghost" onClick={onClose}>Batal</button><button className="btn-green" disabled={busy}>Simpan</button></div>
      </form>
    </Modal>
  )
}

export function Transaksi() {
  const r = useRentals()
  const [add, setAdd] = useState(false)
  const [edit, setEdit] = useState(null)
  const [del, setDel] = useState(null)
  // dibuka dari notifikasi: /admin/transaksi?id=...
  const [params, setParams] = useSearchParams()
  useEffect(() => { if (params.get('id')) r.open(params.get('id')) }, [params])
  const b = (k) => ({ value: edit[k] || '', onChange: (e) => setEdit({ ...edit, [k]: e.target.value }) })
  const save = (e) => { e.preventDefault(); r.run(async () => { await api('/admin/rentals/' + edit.id_penyewaan, { method: 'PUT', body: edit }); setEdit(null); await r.load() }, 'Transaksi diperbarui') }
  const remove = () => r.run(async () => { await api('/admin/rentals/' + del.id_penyewaan, { method: 'DELETE' }); await r.load() }, 'Transaksi dihapus').then(() => setDel(null))
  return (<>
    <Search placeholder="Cari invoice / pelanggan / status" onSearch={r.setS}><button type="button" className="btn-sun" onClick={() => setAdd(true)}>Tambah Transaksi</button></Search>
    <Table memuat={r.memuat} reset={r.s} head={['Invoice', 'Pelanggan', 'Tanggal Sewa', 'Total', 'Pembayaran', 'Status Sewa', 'Pengambilan', 'Aksi']} rows={r.rows.map((x) => ({ key: x.id_penyewaan, cells: [<Pesanan x={x} />, <span className="wrap-anywhere">{x.pelanggan}</span>, tanggal(x.tgl_sewa), rupiah(x.total_harga), statusBayar(x), statusSewa(x.status_penyewaan), <Badge c={x.diambil ? 'blue' : 'gray'}>{x.diambil ? 'Sudah Diambil' : 'Belum Diambil'}</Badge>,
      <div className="flex"><button className="icon-btn" aria-label="Detail" onClick={() => r.open(x.id_penyewaan)}><Eye size={16} /></button><button className="icon-btn" aria-label="Edit" onClick={() => setEdit({ ...x })}><Pencil size={16} /></button><button className="icon-btn text-rose-500" aria-label="Hapus" onClick={() => setDel(x)}><Trash2 size={16} /></button></div>] }))} />
    {add && <TambahTransaksi onClose={() => setAdd(false)} onSaved={r.load} />}
    {edit && <Modal title={'Edit ' + edit.nomor_invoice} onClose={() => setEdit(null)}>
      <form className="grid gap-4" onSubmit={save}>
        <Field label="Tanggal Sewa"><input type="date" className="input" {...b('tgl_sewa')} /></Field>
        <Field label="Tanggal Kembali"><input type="date" className="input" {...b('tgl_kembali')} /></Field>
        <Field label="Status Sewa"><select className="input" {...b('status_penyewaan')}>{['menunggu', 'diproses', 'aktif', 'dibatalkan', ...(edit.status_penyewaan === 'selesai' ? ['selesai'] : [])].map((s) => <option key={s}>{s}</option>)}</select></Field>
        <label className="flex min-h-11 items-center gap-2"><input type="checkbox" className="size-5 accent-leaf" checked={!!edit.diambil} onChange={(e) => setEdit({ ...edit, diambil: e.target.checked, status_penyewaan: e.target.checked ? 'aktif' : edit.status_penyewaan })} />Alat sudah diambil</label>
        <Field label="Catatan"><Isian as="textarea" nama="Catatan" batas={BATAS.catatan} {...b('catatan')} /></Field>
        <button className="btn-green" disabled={r.busy}>Simpan</button>
      </form>
    </Modal>}
    {r.detail && <Detail s={r.detail} onClose={() => { r.setDetail(null); setParams({}, { replace: true }) }} />}
    {del && <Confirm text={`Hapus transaksi ${del.nomor_invoice}?`} onNo={() => setDel(null)} onYes={remove} busy={r.busy} />}
  </>)
}

function Bayar({ tagihan, label, onPay, busy, defaultMetode = 'cash' }) {
  const [m, setM] = useState(defaultMetode)
  const [tunai, setTunai] = useState('')
  const cash = m === 'cash'
  const n = cash ? tunai : tagihan // QRIS dan transfer selalu sebesar tagihan
  return (
    <form className="no-print grid w-full gap-3 rounded-2xl bg-mist p-4 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); onPay({ metode: m, jumlah: n }) }}>
      <p className="sm:col-span-2">Tagihan: <b>{rupiah(tagihan)}</b>{n > tagihan && <> · kembalian <b>{rupiah(n - tagihan)}</b></>}</p>
      <Field label="Metode"><select className="input" value={m} onChange={(e) => setM(e.target.value)}><option value="cash">Cash</option><option value="qris">QRIS</option><option value="transfer">Transfer Bank</option></select></Field>
      <Field label="Jumlah dibayar"><Isian nama="Jumlah dibayar" jenis="angka" min={1} maks={MAKS.bayar} required readOnly={!cash} value={n} onChange={(e) => setTunai(e.target.value)} /></Field>
      {!cash && <div className="animate-muncul sm:col-span-2" key={m}>{m === 'qris' ? <GambarQris jumlah={tagihan} /> : <RekeningBank jumlah={tagihan} />}
        <p className="mt-3 text-center text-xs text-gray-500">Pastikan uang sudah masuk sebelum menekan {label}.</p></div>}
      <button className="btn-green sm:col-span-2" disabled={busy}>{label}</button>
    </form>
  )
}

export function Pembayaran() {
  const r = useRentals()
  const s = r.detail
  const pay = (body) => r.run(async () => { await api(`/admin/rentals/${s.id_penyewaan}/pay`, { method: 'POST', body }); await r.load(); await setFresh() }, 'Pembayaran berhasil, status Lunas')
  const setFresh = async () => r.setDetail(await api('/admin/rentals/' + s.id_penyewaan))
  return (<>
    <Search placeholder="Cari ID penyewaan / kode transaksi / pelanggan" button="Cek Pesanan" onSearch={r.setS} />
    <Table memuat={r.memuat} reset={r.s} head={['Kode Transaksi', 'Pelanggan', 'Total', 'Metode', 'Status', 'Aksi']} rows={r.rows.filter((x) => x.status_penyewaan !== 'dibatalkan').map((x) => ({ key: x.id_penyewaan, cells: [<Pesanan x={x} kode={x.no_transaksi} />, <span className="wrap-anywhere">{x.pelanggan}</span>, rupiah(x.total_harga), metode[x.metode_pembayaran], statusBayar(x),
      x.lunas ? <button className="icon-btn" aria-label="Lihat kwitansi" onClick={() => r.open(x.id_penyewaan)}><Eye size={16} /></button> : <button className="btn-green !px-3 !py-1.5 text-xs" onClick={() => r.open(x.id_penyewaan)}><CreditCard size={14} />Input Pembayaran</button>] }))} />
    {s && <Detail s={s} struk={s.lunas ? 'pembayaran' : null} title={s.lunas ? 'Struk Pembayaran' : 'Input Pembayaran'} onClose={() => r.setDetail(null)}>
      {!s.lunas && <Bayar tagihan={s.total_harga} label="Simpan" onPay={pay} busy={r.busy} defaultMetode={s.metode_pembayaran} />}
    </Detail>}
  </>)
}

function ProsesKembali({ s, onClose, onDone }) {
  const [tgl, setTgl] = useState(today() < s.tgl_sewa ? s.tgl_sewa : today())
  const [items, setItems] = useState(s.items.map((i) => ({ id_alat: i.id_alat, jumlah_kembali: i.jumlah, kondisi: 'baik' })))
  const [preview, setPreview] = useState(null)
  const [run, busy] = useAction()
  const change = (i, k, v) => { setPreview(null); setItems(items.map((x, j) => j === i ? { ...x, [k]: v } : x)) }
  const body = { tgl_pengembalian: tgl, items }
  const path = `/admin/rentals/${s.id_penyewaan}/return`
  return (
    <Modal title={'Pengembalian ' + s.nomor_invoice} onClose={onClose} wide>
      <p className="mb-3 text-gray-500">{s.pelanggan} · batas kembali <b>{tanggal(s.tgl_kembali)}</b></p>
      <Field label="Tanggal pengembalian"><input type="date" className="input" min={s.tgl_sewa} value={tgl} onChange={(e) => { setTgl(e.target.value); setPreview(null) }} /></Field>
      {s.items.map((d, i) => (
        <div key={d.id_detail} className="mt-3 grid grid-cols-2 gap-3 rounded-2xl bg-gray-50 p-3">
          <b className="col-span-2">{d.nama_alat} (disewa {d.jumlah})</b>
          <Field label="Jumlah kembali"><Isian nama="Jumlah kembali" jenis="angka" maks={d.jumlah} value={items[i].jumlah_kembali} onChange={(e) => change(i, 'jumlah_kembali', e.target.value)} /></Field>
          <Field label="Kondisi"><select className="input" value={items[i].kondisi} onChange={(e) => change(i, 'kondisi', e.target.value)}><option value="baik">Baik</option><option value="rusak_ringan">Rusak ringan</option><option value="rusak_berat">Rusak berat</option><option value="hilang">Hilang</option></select></Field>
        </div>
      ))}
      {preview && <p className="mt-4 rounded-2xl bg-mist p-4">Terlambat <b>{preview.telat} hari</b> · denda <b>{rupiah(preview.denda)}</b></p>}
      <div className="mt-5 flex flex-wrap justify-end gap-3">
        <button className="btn-ghost" disabled={busy} onClick={() => run(async () => setPreview(await api(path + '/preview', { method: 'POST', body })))}>Hitung Denda</button>
        <button className="btn-green" disabled={busy} onClick={() => run(async () => { const res = await api(path, { method: 'POST', body }); await onDone(res) }, 'Pengembalian diproses')}>Proses Pengembalian</button>
      </div>
    </Modal>
  )
}

export function Pengembalian() {
  const r = useRentals()
  const [proses, setProses] = useState(null)
  const s = r.detail
  const openReturn = (id) => r.run(async () => setProses(await api('/admin/rentals/' + id)))
  const fine = (body) => r.run(async () => { await api(`/admin/rentals/${s.id_penyewaan}/fine`, { method: 'POST', body }); await r.load(); r.setDetail(await api('/admin/rentals/' + s.id_penyewaan)) }, 'Denda lunas')
  const done = async () => { const id = proses.id_penyewaan; setProses(null); await r.load(); await r.open(id) }
  return (<>
    <Search placeholder="Cari ID transaksi / nama pelanggan" onSearch={r.setS} />
    <p className="mt-3 text-xs text-gray-500">Hanya pesanan yang sudah dibayar yang tampil di sini. Yang belum dibayar ada di menu Pembayaran.</p>
    <Table memuat={r.memuat} reset={r.s} head={['Invoice', 'Pelanggan', 'Batas Kembali', 'Status', 'Denda', 'Aksi']} rows={r.rows.filter((x) => x.lunas && x.status_penyewaan !== 'dibatalkan').map((x) => ({ key: x.id_penyewaan, cells: [<Pesanan x={x} />, <span className="wrap-anywhere">{x.pelanggan}</span>, tanggal(x.tgl_kembali), statusKembali(x), rupiah(x.total_denda),
      !x.status_pengembalian ? <button className="icon-btn text-leaf" aria-label="Proses pengembalian" onClick={() => openReturn(x.id_penyewaan)}><RotateCcw size={16} /></button>
        : x.status_pengembalian === 'selesai' ? <button className="icon-btn" aria-label="Lihat" onClick={() => r.open(x.id_penyewaan)}><Eye size={16} /></button>
        : <button className="btn-red !px-3 !py-1.5 text-xs" onClick={() => r.open(x.id_penyewaan)}>Bayar Denda</button>] }))} />
    {proses && <ProsesKembali s={proses} onClose={() => setProses(null)} onDone={done} />}
    {s && <Detail s={s} struk="pengembalian" title="Struk Pengembalian" onClose={() => r.setDetail(null)}>
      {s.status_pengembalian === 'diproses' && <Bayar tagihan={s.total_denda} label="Bayar Denda" onPay={fine} busy={r.busy} />}
    </Detail>}
  </>)
}

export function Laporan() {
  const [f, set] = useState({ dari: '', sampai: '', status: '' })
  const [query, setQuery] = useState('')
  const [d] = useData('/admin/report?' + query, null)
  const [run, busy] = useAction()
  const b = (k) => ({ value: f[k], onChange: (e) => set({ ...f, [k]: e.target.value }) })
  const qs = () => new URLSearchParams(f).toString()
  const unduh = (format) => run(() => download(`/admin/report/download?${query}&format=${format}`, `laporan-penyewaan.${format}`))
  return (<>
    <form className="card grid gap-3 sm:grid-cols-3" onSubmit={(e) => { e.preventDefault(); setQuery(qs()) }}>
      <Field label="Dari tanggal"><input type="date" className="input" {...b('dari')} /></Field>
      <Field label="Sampai tanggal"><input type="date" className="input" {...b('sampai')} /></Field>
      <Field label="Status"><select className="input" {...b('status')}><option value="">Semua status</option>{['menunggu', 'diproses', 'aktif', 'selesai', 'dibatalkan'].map((s) => <option key={s}>{s}</option>)}</select></Field>
      <div className="flex flex-wrap gap-3 sm:col-span-3"><button className="btn-green">Tampilkan</button>
        <button type="button" className="btn-sun" disabled={busy} onClick={() => unduh('pdf')}>Unduh PDF</button>
        <button type="button" className="btn-sun" disabled={busy} onClick={() => unduh('csv')}>Unduh CSV (Excel)</button></div>
    </form>
    {!d && <div className="mt-5"><Kerangka kartu={4} /></div>}
    {d && <>
      <div className="bertahap mt-5 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4"><Stat label="Jumlah Transaksi" value={d.jumlah} /><Stat label="Pendapatan" value={rupiah(d.pendapatan)} /><Stat label="Denda" value={rupiah(d.denda)} dot="text-sun" /><Stat label="Alat Keluar" value={d.keluar} dot="text-blue-500" /></div>
      <Table reset={query} head={['Invoice', 'Tanggal', 'Pelanggan', 'Total', 'Status', 'Metode']} rows={d.rows.map((x) => ({ key: x.id_penyewaan, cells: [<Pesanan x={x} />, tanggal(x.tgl_sewa), <span className="wrap-anywhere">{x.pelanggan}</span>, rupiah(x.total_harga), statusSewa(x.status_penyewaan), metode[x.metode_pembayaran]] }))} />
    </>}
  </>)
}
