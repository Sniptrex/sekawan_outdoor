import express from 'express'
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import multer from 'multer'
import { initDb, q, one, tx } from './db.js'
import { fail, route } from './util.js'
import admin from './admin.js'
import customer from './customer.js'
import { reminders } from './rental.js'

try { process.loadEnvFile() } catch { /* .env opsional */ }
const SECRET = process.env.JWT_SECRET || crypto.randomBytes(32).toString('hex')
const app = express()
app.use(express.json())

const profile = (id) => one(`SELECT u.id_user,u.nama_lengkap,u.username,u.email,u.role,u.status,p.id_pelanggan
  FROM users u LEFT JOIN pelanggan p USING(id_user) WHERE u.id_user=?`, [id])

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
  if (b.password.length < 6) fail('Password minimal 6 karakter')
  if (await one('SELECT 1 FROM users WHERE username=? OR email=?', [b.username, b.email], c)) fail('Email atau username sudah digunakan')
  const r = await q('INSERT INTO users (nama_lengkap,email,nomor_telepon,username,password,status) VALUES (?,?,?,?,?,?)',
    [b.nama_lengkap.trim(), b.email.trim(), b.nomor_telepon, b.username.trim(), bcrypt.hashSync(b.password, 10), b.status === 'nonaktif' ? 'nonaktif' : 'aktif'], c)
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
  const status = e.status || (dup ? 400 : 500)
  if (status === 500) console.error(e)
  res.status(status).json({ error: dup ? 'Data sudah ada' : e.code === 'LIMIT_FILE_SIZE' ? 'Ukuran foto maksimal 2 MB' : status === 500 ? 'Terjadi kesalahan pada server' : e.message })
})

await initDb()
const port = process.env.PORT || 3000
app.listen(port, () => console.log(`Sekawan Outdoor siap di port ${port}`))
