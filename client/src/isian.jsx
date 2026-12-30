import { useEffect, useRef } from 'react'
import { PENGENAL, pesanPanjang, saringAngka, saringPengenal, saringTelepon } from '../../server/batas.js'
import { Field } from './ui.jsx'

// kolom isian yang berhenti di batas maksimal dan menolak isian yang kurang dari minimal
// jenis: 'teks' | 'telepon' | 'angka' (nilai, dibatasi min/maks)
export function Isian({ nama = 'Isian', jenis = 'teks', batas = [0, 255], min = 0, maks, saring, hitung, satuan = 'karakter', as: Tag = 'input', value, onChange, className = 'input', ...props }) {
  const el = useRef(null)
  const isi = String(value ?? '')
  const angka = jenis === 'angka'
  const pesan = !isi ? '' : angka ? (Number(isi) < min ? `${nama} minimal ${min}` : maks != null && Number(isi) > maks ? `${nama} maksimal ${maks.toLocaleString('id-ID')}` : '')
    : pesanPanjang(nama, isi, batas, satuan)
  useEffect(() => { el.current.setCustomValidity(pesan) }, [pesan])
  const ubah = (e) => {
    let v = e.target.value
    if (angka) {
      v = saringAngka(v).replace(/^0+(?=\d)/, '')
      if (maks != null && v && Number(v) > maks) v = String(maks)
    } else {
      if (jenis === 'telepon') v = saringTelepon(v)
      if (saring) v = saring(v)
      v = v.slice(0, batas[1])
    }
    if (v !== e.target.value) e.target.value = v
    onChange(e)
  }
  return (<>
    <Tag ref={el} className={className} inputMode={angka ? 'numeric' : undefined} type={Tag === 'textarea' ? undefined : jenis === 'telepon' ? 'tel' : 'text'} {...props} value={isi} onChange={ubah} />
    {hitung && isi && <span aria-live="polite" className={`mt-1 block text-right text-xs ${pesan ? 'text-amber-700' : 'text-leaf'}`}>{isi.length}/{batas[1]} {satuan}</span>}
  </>)
}

// pilihan jaminan: hanya tanda pengenal yang sudah tersimpan di data diri
export const Jaminan = ({ pengenal, kosong, ...props }) => {
  const ada = Object.keys(pengenal || {})
  return <select className="input" disabled={!ada.length} {...props}>{ada.length ? ada.map((j) => <option key={j}>{j}</option>) : <option value="">{kosong}</option>}</select>
}

// jenis dan nomor tanda pengenal. Tiap jenis punya nomor sendiri: yang belum disimpan tampil kosong
export function Pengenal({ data, onChange }) {
  const { jenis_pengenal: jenis, nomor_pengenal: nomor } = data
  const simpanan = data.pengenal || {}
  const p = PENGENAL[jenis]
  const satuan = p?.angka ? 'angka' : 'karakter'
  return (<>
    <Field label="Jenis Tanda Pengenal"><select className="input" value={jenis || ''} onChange={(e) => onChange({ jenis_pengenal: e.target.value, nomor_pengenal: simpanan[e.target.value] || '' })}>
      {!Object.keys(simpanan).length && <option value="">Belum diisi</option>}{Object.keys(PENGENAL).map((j) => <option key={j} value={j}>{j}{simpanan[j] && ' (tersimpan)'}</option>)}</select></Field>
    <Field label="Nomor Tanda Pengenal"><Isian nama={`Nomor ${jenis || 'tanda pengenal'}`} batas={p ? [p.min, p.max] : [0, 20]} satuan={satuan} saring={(v) => saringPengenal(jenis, v)} hitung
      inputMode={p?.angka ? 'numeric' : 'text'} autoComplete="off" disabled={!jenis} required={!!jenis && !simpanan[jenis]} placeholder={!p ? 'Pilih jenisnya dulu' : p.min === p.max ? `${p.max} ${satuan}` : `${p.min}-${p.max} ${satuan}`}
      value={nomor} onChange={(e) => onChange({ jenis_pengenal: jenis, nomor_pengenal: e.target.value })} />
      {simpanan[jenis] && !nomor && <span className="mt-1 block text-xs text-amber-700">Nomor {jenis} akan dihapus saat disimpan.</span>}</Field>
  </>)
}
