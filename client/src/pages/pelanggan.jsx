import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Trash2, Tent, QrCode } from 'lucide-react'
import { api, metode, rupiah, tanggal, today } from '../api.js'
import { Badge, Field, Modal, Search, Stat, Table, ToolIcon, statusBayar, statusKembali, useAction, useData } from '../ui.jsx'
import Detail from './detail.jsx'

function Catalog({ items, onAdded }) {
  const [sel, setSel] = useState(null)
  const [sim, setSim] = useState({ jumlah: 1, hari: 1 })
  const [run, busy] = useAction()
  const add = (a, jumlah = 1) => run(async () => { await api('/customer/cart/' + a.id_alat, { method: 'PUT', body: { add: jumlah } }); setSel(null); await onAdded?.() }, `${a.nama_alat} masuk ke keranjang`)
  return (<>
    <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
      {items.map((a) => { const ready = a.status === 'tersedia'; return (
        <article key={a.id_alat} className={`card flex flex-col !p-4 ${ready ? '' : 'opacity-60'}`}>
          <div className="flex justify-end"><Badge c={ready ? 'green' : 'red'}>{ready ? 'Tersedia' : 'Tidak Tersedia'}</Badge></div>
          <div className="my-3 flex justify-center"><ToolIcon item={a} size={96} /></div>
          <h3 className="text-base font-bold">{a.nama_alat}</h3>
          <p className="line-clamp-2 flex-1 text-xs text-gray-400">{a.deskripsi}</p>
          <p className="mt-2 font-extrabold text-leaf">{rupiah(a.harga_sewa)}/hari</p>
          <p className="text-xs text-gray-400">Stok: {a.stok_tersedia}</p>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <button className="btn-ghost !px-3 text-xs" onClick={() => { setSel(a); setSim({ jumlah: 1, hari: 1 }) }}>Detail</button>
            <button className="btn-green flex-1 !px-3 text-xs" disabled={!ready || busy} onClick={() => add(a)}>{ready ? 'Masukkan Keranjang' : 'Stok Habis'}</button>
          </div>
        </article>) })}
    </div>
    {!items.length && <p className="card text-center text-gray-400">Alat tidak ditemukan</p>}
    {sel && <Modal title={sel.nama_alat} onClose={() => setSel(null)}>
      <div className="flex gap-4"><ToolIcon item={sel} size={88} /><div><p>{sel.deskripsi}</p><p className="mt-2 text-xs text-gray-400">{sel.kode_alat} · {sel.nama_kategori} · stok {sel.stok_tersedia}</p><p className="font-bold text-leaf">{rupiah(sel.harga_sewa)}/hari</p></div></div>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <Field label="Jumlah"><input type="number" min="1" max={sel.stok_tersedia} className="input" value={sim.jumlah} onChange={(e) => setSim({ ...sim, jumlah: e.target.value })} /></Field>
        <Field label="Lama sewa (hari)"><input type="number" min="1" className="input" value={sim.hari} onChange={(e) => setSim({ ...sim, hari: e.target.value })} /></Field>
      </div>
      <p className="mt-3 rounded-2xl bg-mist p-3">Estimasi biaya: <b>{rupiah(sel.harga_sewa * sim.jumlah * sim.hari)}</b></p>
      <button className="btn-green mt-4 w-full" disabled={sel.status !== 'tersedia' || busy} onClick={() => add(sel, Number(sim.jumlah))}>Masukkan Keranjang</button>
    </Modal>}
  </>)
}

export function Dashboard() {
  const [d, load] = useData('/customer/dashboard', null)
  if (!d) return null
  return (<>
    <div className="grid grid-cols-2 gap-4 xl:grid-cols-4"><Stat label="Pesanan Berjalan" value={d.aktif} /><Stat label="Keranjang" value={d.keranjang} dot="text-sun" /><Stat label="Notifikasi" value={d.notifikasi} dot="text-rose-500" /><Stat label="Total Sewa" value={d.total} /></div>
    <div className="mt-5 grid gap-5 xl:grid-cols-[3fr_1fr]">
      <section><h2 className="mb-3 text-lg font-bold">Rekomendasi Alat Tersedia</h2><Catalog items={d.rekomendasi} onAdded={load} /></section>
      <section className="card self-start"><h2 className="mb-3 text-lg font-bold">Status Pesanan Terbaru</h2>
        {d.terbaru.map((s) => <Link key={s.id_penyewaan} to={`/pelanggan/riwayat?id=${s.id_penyewaan}`} className="mb-3 block rounded-2xl bg-gray-50 p-3"><div className="flex justify-between gap-2"><b>{s.nomor_invoice}</b>{statusBayar(s)}</div><p className="mt-2 text-xs text-gray-400">Tanggal sewa {tanggal(s.tgl_sewa)}</p></Link>)}
        {!d.terbaru.length && <p className="text-gray-400">Belum ada pesanan.</p>}
      </section>
    </div>
  </>)
}

export function Ketersediaan() {
  const [s, setS] = useState('')
  const [items] = useData('/customer/alat?q=' + encodeURIComponent(s), [])
  const [cart, loadCart] = useData('/customer/cart', [])
  return (<>
    <div className="mb-5"><Search placeholder="Cari nama / kode / kategori alat" button="Cari Alat" onSearch={setS}><Link to="/pelanggan/keranjang" className="btn-sun">Keranjang ({cart.length})</Link></Search></div>
    <Catalog items={items} onAdded={loadCart} />
  </>)
}

function Qris({ pesanan, onPaid }) {
  const [run, busy] = useAction()
  return (
    <div className="rounded-2xl bg-mist p-4 text-center">
      <QrCode size={120} className="mx-auto" />
      <p className="mt-2 font-bold">{rupiah(pesanan.total_harga)}</p>
      <p className="text-xs text-rose-600">QRIS simulasi untuk demo. Jangan transfer uang sungguhan.</p>
      <button className="btn-green mt-3" disabled={busy} onClick={() => run(async () => { await api(`/customer/rentals/${pesanan.id_penyewaan}/qris`, { method: 'POST' }); await onPaid() }, 'Pembayaran QRIS berhasil (simulasi)')}>Saya sudah bayar</button>
    </div>
  )
}

export function Keranjang() {
  const [cart, setCart] = useState(null)
  const [f, set] = useState({ tgl_sewa: today(), tgl_kembali: '', jenis_jaminan: 'KTP', metode_pembayaran: 'cash' })
  const [confirm, setConfirm] = useState(false)
  const [done, setDone] = useState(null)
  const [run, busy] = useAction()
  const nav = useNavigate()
  useEffect(() => { run(async () => setCart(await api('/customer/cart'))) }, [])
  if (!cart) return null
  const b = (k) => ({ value: f[k] || '', onChange: (e) => set({ ...f, [k]: e.target.value }) })
  const change = (i, jumlah) => run(async () => setCart(await api('/customer/cart/' + i.id_alat, { method: 'PUT', body: { jumlah } })))
  const hari = f.tgl_kembali ? Math.max(1, Math.round((Date.parse(f.tgl_kembali) - Date.parse(f.tgl_sewa)) / 86400000)) : 1
  const total = cart.reduce((t, i) => t + i.harga_sewa * i.jumlah * hari, 0)
  const checkout = () => run(async () => { setDone(await api('/customer/checkout', { method: 'POST', body: f })); setCart([]); setConfirm(false) }, 'Pesanan berhasil dibuat')

  if (done) return (
    <div className="card mx-auto max-w-md space-y-3 text-center">
      <h2 className="text-xl font-extrabold">Pesanan Berhasil Dibuat</h2>
      <p>Kode transaksi Anda</p><p className="text-2xl font-extrabold text-leaf">{done.no_transaksi}</p>
      {f.metode_pembayaran === 'qris' && !done.paid ? <Qris pesanan={done} onPaid={() => setDone({ ...done, paid: true })} />
        : <p className="text-gray-500">{done.paid ? 'Pembayaran diterima. Tunjukkan kode ini saat mengambil alat.' : 'Status: menunggu pembayaran. Tunjukkan kode ini ke kasir saat pengambilan alat dan bawa kartu jaminan.'}</p>}
      <button className="btn-ghost" onClick={() => nav('/pelanggan/riwayat')}>Lihat Riwayat Pesanan</button>
    </div>
  )
  if (!cart.length) return <div className="card grid min-h-80 place-items-center text-center"><div><Tent className="mx-auto text-gray-300" size={48} /><p className="my-4 text-lg font-bold">Keranjang masih kosong</p><Link className="btn-green" to="/pelanggan/ketersediaan">Cari Alat</Link></div></div>
  return (
    <div className="grid gap-5 xl:grid-cols-[2fr_1fr]">
      <section className="min-w-0"><h2 className="text-lg font-bold">Keranjang Belanja</h2>
        <Table head={['Alat', 'Jumlah', 'Harga', 'Subtotal', 'Aksi']} rows={cart.map((i) => ({ key: i.id_alat, cells: [i.nama_alat,
          <div className="flex items-center gap-2"><button className="icon-btn" aria-label="Kurangi" disabled={busy || i.jumlah <= 1} onClick={() => change(i, i.jumlah - 1)}>−</button>{i.jumlah}<button className="icon-btn" aria-label="Tambah" disabled={busy} onClick={() => change(i, i.jumlah + 1)}>+</button></div>,
          rupiah(i.harga_sewa), rupiah(i.harga_sewa * i.jumlah * hari), <button className="flex items-center gap-1 text-rose-500" onClick={() => change(i, 0)}><Trash2 size={14} />Hapus</button>] }))} />
      </section>
      <form className="card space-y-4 self-start" onSubmit={(e) => { e.preventDefault(); setConfirm(true) }}>
        <h2 className="text-lg font-bold">Form Pemesanan</h2>
        <Field label="Tanggal Sewa"><input type="date" className="input" required min={today()} {...b('tgl_sewa')} /></Field>
        <Field label="Tanggal Kembali"><input type="date" className="input" required min={f.tgl_sewa} {...b('tgl_kembali')} /></Field>
        <Field label="Jadwal Pengambilan"><input type="datetime-local" className="input" {...b('jadwal_pengambilan')} /></Field>
        <Field label="Jenis Jaminan"><select className="input" {...b('jenis_jaminan')}><option>KTP</option><option>SIM</option><option>Kartu Pelajar</option></select></Field>
        <Field label="Metode Pembayaran"><select className="input" {...b('metode_pembayaran')}><option value="cash">Bayar di Toko (Cash)</option><option value="qris">QRIS (simulasi)</option></select></Field>
        <Field label="Catatan"><textarea className="input" {...b('catatan')} /></Field>
        <p className="flex justify-between text-base"><span>Total ({hari} hari)</span><b>{rupiah(total)}</b></p>
        <button className="btn-green w-full">Lanjutkan ke Pembayaran</button>
      </form>
      {confirm && <Modal title="Ringkasan Pesanan" onClose={() => setConfirm(false)}>
        {cart.map((i) => <p key={i.id_alat} className="flex justify-between py-1"><span>{i.nama_alat} × {i.jumlah}</span>{rupiah(i.harga_sewa * i.jumlah * hari)}</p>)}
        <p className="mt-2 flex justify-between border-t pt-2 font-bold"><span>Total</span>{rupiah(total)}</p>
        <p className="mt-2 text-gray-500">{tanggal(f.tgl_sewa)} - {tanggal(f.tgl_kembali)} · {metode[f.metode_pembayaran]} · jaminan {f.jenis_jaminan}</p>
        <button className="btn-green mt-4 w-full" disabled={busy} onClick={checkout}>Konfirmasi Pesanan</button>
      </Modal>}
    </div>
  )
}

export function Riwayat() {
  const [rows, load] = useData('/customer/rentals', null)
  const [s, setS] = useState('')
  const [detail, setDetail] = useState(null)
  const [params, setParams] = useSearchParams()
  const [run] = useAction()
  const open = (id) => run(async () => setDetail(await api('/customer/rentals/' + id)))
  useEffect(() => { if (params.get('id')) open(params.get('id')) }, [params])
  if (!rows) return null
  const shown = rows.filter((x) => [x.nomor_invoice, x.no_transaksi, x.status_penyewaan, x.lunas ? 'lunas' : 'belum bayar'].join(' ').toLowerCase().includes(s.toLowerCase()))
  const close = () => { setDetail(null); setParams({}) }
  return (<>
    <Search placeholder="Cari invoice / kode transaksi / status" onSearch={setS} />
    <Table empty={rows.length ? 'Data tidak tersedia' : 'Anda belum memiliki riwayat penyewaan'} head={['Invoice', 'Tanggal', 'Total', 'Pembayaran', 'Pengembalian', 'Aksi']} rows={shown.map((x) => ({ key: x.id_penyewaan, cells: [<b>{x.nomor_invoice}</b>, tanggal(x.tgl_sewa), rupiah(x.total_harga), statusBayar(x), statusKembali(x), <button className="font-semibold text-leaf" onClick={() => open(x.id_penyewaan)}>Detail</button>] }))} />
    {detail && <Detail s={detail} onClose={close}>
      {detail.metode_pembayaran === 'qris' && detail.status_penyewaan === 'menunggu' && !detail.lunas && <div className="w-full"><Qris pesanan={detail} onPaid={async () => { await load(); await open(detail.id_penyewaan) }} /></div>}
    </Detail>}
  </>)
}
