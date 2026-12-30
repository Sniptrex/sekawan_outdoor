import fs from 'node:fs'
import { q } from './db.js'

// nama alat -> foto bawaan di client/public/alat (sumber dan lisensi: client/public/alat/kredit.html)
const daftar = JSON.parse(fs.readFileSync(new URL('./foto-alat.json', import.meta.url), 'utf8'))
// hanya mengisi alat yang belum punya foto, foto unggahan sendiri tidak diganti
export async function isiFoto(c) {
  let n = 0
  for (const [nama, file] of Object.entries(daftar))
    n += (await q("UPDATE alat SET foto=? WHERE nama_alat=? AND (foto IS NULL OR foto='')", [`/alat/${file}`, nama], c)).affectedRows
  return n
}
