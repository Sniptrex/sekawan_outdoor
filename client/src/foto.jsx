import { useState } from 'react'
import { ImagePlus, RefreshCw, Trash2 } from 'lucide-react'
import { ToolIcon } from './ui.jsx'

// perkecil foto di browser, supaya foto kamera HP yang besar tetap bisa diunggah
export async function siapkanFoto(file, { maks, persegi = false }) {
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.src = url
    await img.decode().catch(() => { throw new Error('Foto tidak bisa dibaca. Gunakan JPG, PNG, atau WEBP.') })
    const W = img.naturalWidth, H = img.naturalHeight, sisi = Math.min(W, H)
    const [w, h] = persegi ? [sisi, sisi] : [W, H] // persegi: ambil bagian tengah
    const skala = Math.min(1, maks / Math.max(w, h))
    const c = Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(w * skala)), height: Math.max(1, Math.round(h * skala)) })
    const g = c.getContext('2d')
    g.fillStyle = '#fff'
    g.fillRect(0, 0, c.width, c.height)
    g.drawImage(img, (W - w) / 2, (H - h) / 2, w, h, 0, 0, c.width, c.height)
    const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.85))
    if (!blob) throw new Error('Foto gagal diproses')
    return { blob, src: c.toDataURL('image/jpeg', 0.85) }
  } finally { URL.revokeObjectURL(url) }
}

// kotak pilih foto dengan pratinjau; bisa diklik atau diseret
export function PilihFoto({ item, busy, onFile, onHapus }) {
  const [seret, setSeret] = useState(false)
  const input = <input type="file" className="sr-only" aria-label="Foto alat" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={(e) => { const f = e.target.files[0]; e.target.value = ''; if (f) onFile(f) }} />
  const drop = {
    onDragOver: (e) => { e.preventDefault(); setSeret(true) },
    onDragLeave: () => setSeret(false),
    onDrop: (e) => { e.preventDefault(); setSeret(false); const f = e.dataTransfer.files[0]; if (f && !busy) onFile(f) },
  }
  const garis = seret ? 'border-leaf bg-leaf/10' : 'border-leaf/30 bg-mist'
  if (item.foto) return (
    <div {...drop} className={`overflow-hidden rounded-2xl border-2 border-dashed ${garis}`}>
      <img src={item.foto} alt={`Foto ${item.nama_alat || 'alat'}`} className="h-48 w-full object-contain short:h-36" />
      <div className="flex flex-wrap justify-center gap-2 bg-white/70 p-3">
        <label className="btn-ghost cursor-pointer focus-within:ring-2 focus-within:ring-leaf"><RefreshCw size={16} />Ganti Foto{input}</label>
        <button type="button" className="btn-ghost !text-rose-600" disabled={busy} onClick={onHapus}><Trash2 size={16} />Hapus Foto</button>
      </div>
    </div>
  )
  return (
    <label {...drop} className={`flex cursor-pointer flex-col items-center gap-3 rounded-2xl border-2 border-dashed p-5 text-center transition-colors focus-within:ring-2 focus-within:ring-leaf hover:border-leaf ${garis}`}>
      <span className="relative rounded-2xl bg-white p-2 shadow-sm">
        <ToolIcon item={{ nama_alat: item.nama_alat || 'tenda' }} size={72} />
        <span className="absolute -bottom-2 -right-2 grid h-9 w-9 place-items-center rounded-full bg-sun text-ink shadow"><ImagePlus size={18} /></span>
      </span>
      <span><b className="block text-leaf">{busy ? 'Mengunggah...' : 'Pilih foto alat'}</b><span className="text-xs text-gray-500">Ketuk di sini atau seret foto. JPG, PNG, atau WEBP.</span></span>
      {input}
    </label>
  )
}
