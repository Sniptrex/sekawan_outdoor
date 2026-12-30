import express from 'express'
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import multer from 'multer'
import { initDb, q, one, tx } from './db.js'
import { fail, route } from './util.js'
import { cekIsian, cekPengenal, dataKurang, semuaPengenal, ubahPengenal } from './rules.js'
import admin from './admin.js'
import customer from './customer.js'
import { reminders } from './rental.js'

try { process.loadEnvFile() } catch { /* .env opsional */ }
const SECRET = process.env.JWT_SECRET || crypto.randomBytes(32).toString('hex')
const app = express()
app.use(express.json())

const profile = async (id) => {
  const u = await one(`SELECT u.id_user,u.nama_lengkap,u.username,u.email,u.nomor_telepon,u.role,u.status,u.foto,u.jenis_pengenal,u.nomor_pengenal,u.pengenal,p.id_pelanggan,p.alamat
  FROM users u LEFT JOIN pelanggan p USING(id_user) WHERE u.id_user=?`, [id])
  return u && { ...u, pengenal: semuaPengenal(u), kurang: u.role === 'pelanggan' ? dataKurang(u) : [] }
}

app.post('/api/login', route(async (req) => {
  const { login = '', password = '' } = req.body
  if (!login || !password) fail('Email/username dan password wajib diisi')
  const u = await one('SELECT * FROM users WHERE username=? OR email=?', [login, login])
  if (!u || !bcrypt.compareSync(password, u.password)) fail('Email/username atau password salah', 401)
  if (u.status !== 'aktif') fail('Akun Anda nonaktif. Hubungi admin.', 403)
  return { token: jwt.sign({ id: u.id_user }, SECRET, { expiresIn: '7d' }), user: await profile(u.id_user) }
}))

export async function createCustomer(b, c) {
  for (const k of ['nama_lengkap', 'email', 'nomor_telepon', 'username', 'password'])
    if (!String(b[k] || '').trim()) fail('Semua data wajib diisi')
  if (!/^\S+@\S+\.\S+$/.test(b.email)) fail('Format email tidak valid')
  const salah = cekIsian(b)
  if (salah) fail(salah)
  if (await one('SELECT 1 FROM users WHERE username=? OR email=?', [b.username, b.email], c)) fail('Email atau username sudah digunakan')
  const { error, nilai } = cekPengenal(b.jenis_pengenal, b.nomor_pengenal)
  if (error) fail(error)
  const r = await q('INSERT INTO users (nama_lengkap,email,nomor_telepon,username,password,status,jenis_pengenal,nomor_pengenal) VALUES (?,?,?,?,?,?,?,?)',
    [b.nama_lengkap.trim(), b.email.trim(), b.nomor_telepon, b.username.trim(), bcrypt.hashSync(b.password, 10), b.status === 'nonaktif' ? 'nonaktif' : 'aktif', ...nilai], c)
  await q('INSERT INTO pelanggan (id_user,alamat,catatan,tgl_mendaftar) VALUES (?,?,?,CURDATE())', [r.insertId, b.alamat || '', b.catatan || 'Pelanggan'], c)
}
app.post('/api/register', route(async (req) => { await tx((c) => createCustomer(req.body, c)); return { ok: true } }))

app.use('/api', route(async (req, res, next) => {
  let id
  try { id = jwt.verify((req.headers.authorization || '').replace('Bearer ', ''), SECRET).id } catch { fail('Silakan login kembali', 401) }
  req.user = await profile(id)
  if (!req.user || req.user.status !== 'aktif') fail('Silakan login kembali', 401)
  next()
}))
app.get('/api/me', (req, res) => res.json(req.user))
// ubah data diri sendiri; role dan status sengaja tidak bisa diubah dari sini
app.put('/api/me', route(async (req) => {
  const id = req.user.id_user
  const salah = cekIsian(req.body || {})
  if (salah) fail(salah)
  const b = {} // isian yang tidak dikirim tetap memakai data lama
  for (const k of ['nama_lengkap', 'email', 'nomor_telepon', 'username']) {
    b[k] = String(req.body?.[k] ?? req.user[k] ?? '').trim()
    if (!b[k]) fail('Nama, nomor telepon, email, dan username wajib diisi')
  }
  if (!/^\S+@\S+\.\S+$/.test(b.email)) fail('Format email tidak valid')
  if (req.body?.jenis_pengenal !== undefined || req.body?.nomor_pengenal !== undefined) {
    const { error, kolom } = ubahPengenal(req.user.pengenal, req.body.jenis_pengenal, req.body.nomor_pengenal)
    if (error) fail(error)
    Object.assign(b, kolom)
  }
  const baru = String(req.body.password || ''), lama = String(req.body.password_lama || '')
  await tx(async (c) => {
    if (await one('SELECT 1 FROM users WHERE (username=? OR email=?) AND id_user<>?', [b.username, b.email, id], c)) fail('Email atau username sudah digunakan')
    await q('UPDATE users SET ? WHERE id_user=?', [b, id], c)
    if (baru) {
      const u = await one('SELECT password FROM users WHERE id_user=?', [id], c)
      if (!bcrypt.compareSync(lama, u.password)) fail('Password lama salah')
      await q('UPDATE users SET password=? WHERE id_user=?', [bcrypt.hashSync(baru, 10), id], c)
    }
    if (req.user.role === 'pelanggan' && req.body.alamat !== undefined) await q('UPDATE pelanggan SET alamat=? WHERE id_user=?', [String(req.body.alamat || ''), id], c)
  })
  return profile(id)
}))

app.get('/api/notifications', route(async (req) => {
  await reminders()
  return q('SELECT * FROM notifikasi WHERE id_user=? ORDER BY id_notifikasi DESC', [req.user.id_user])
}))
app.put('/api/notifications/:id/read', route(async (req) => {
  await q('UPDATE notifikasi SET dibaca=1 WHERE id_notifikasi=? AND id_user=?', [req.params.id, req.user.id_user])
  return { ok: true }
}))

fs.mkdirSync('uploads', { recursive: true })
const upload = multer({
  storage: multer.diskStorage({
    destination: 'uploads',
    filename: (req, f, cb) => cb(null, crypto.randomUUID() + { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' }[f.mimetype]),
  }),
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (req, f, cb) => cb(null, ['image/jpeg', 'image/png', 'image/webp'].includes(f.mimetype)),
})
// ganti foto profil sendiri (tanpa file = hapus foto), file lama ikut dibuang
app.post('/api/me/foto', upload.single('foto'), route(async (req) => {
  if (!req.file && req.body?.hapus !== '1') fail('File harus JPG, PNG, atau WEBP')
  await q('UPDATE users SET foto=? WHERE id_user=?', [req.file ? '/uploads/' + req.file.filename : null, req.user.id_user])
  if (req.user.foto) fs.rm(path.join('uploads', path.basename(req.user.foto)), { force: true }, () => {})
  return profile(req.user.id_user)
}))
const onlyRole = (role) => (req, res, next) => req.user.role === role ? next() : res.status(403).json({ error: 'Akses ditolak' })
app.post('/api/admin/upload', onlyRole('admin'), upload.single('foto'), (req, res) =>
  req.file ? res.json({ url: '/uploads/' + req.file.filename }) : res.status(400).json({ error: 'File harus JPG, PNG, atau WEBP' }))
app.use('/api/admin', onlyRole('admin'), admin(createCustomer))
app.use('/api/customer', onlyRole('pelanggan'), customer)
app.use('/api', (req, res) => res.status(404).json({ error: 'Tidak ditemukan' }))

app.use('/uploads', express.static('uploads'))
app.use(express.static('dist'))
app.get(/.*/, (req, res) => res.sendFile(path.resolve('dist/index.html')))

app.use((e, req, res, next) => {
  const dup = e.code === 'ER_DUP_ENTRY'
  const invalid = ['ER_DATA_TOO_LONG', 'ER_WARN_DATA_OUT_OF_RANGE'].includes(e.code)
  const status = e.status || (dup || invalid ? 400 : 500)
  if (status === 500) console.error(e)
  res.status(status).json({ error: dup ? 'Data sudah ada' : invalid ? 'Isian terlalu panjang atau angkanya terlalu besar' : e.code === 'LIMIT_FILE_SIZE' ? 'Ukuran foto maksimal 2 MB' : status === 500 ? 'Terjadi kesalahan pada server' : e.message })
})

await initDb()
const port = process.env.PORT || 3000
app.listen(port, () => console.log(`Sekawan Outdoor siap di port ${port}`))
