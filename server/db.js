import fs from 'node:fs'
import mysql from 'mysql2/promise'
import bcrypt from 'bcryptjs'

const config = () => {
  const host = process.env.DB_HOST || '127.0.0.1'
  const lokal = ['127.0.0.1', 'localhost', '::1'].includes(host)
  return {
    host,
    port: Number(process.env.DB_PORT || 3307),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD ?? 'root',
    // MySQL 8 lokal tanpa TLS perlu ini; hanya diizinkan untuk komputer sendiri
    allowPublicKeyRetrieval: lokal,
    // database online (mis. TiDB Cloud) wajib lewat TLS
    ...(lokal ? {} : { ssl: { minVersion: 'TLSv1.2', rejectUnauthorized: true } }),
  }
}
export let pool

export const q = async (sql, args = [], conn = pool) => (await conn.query(sql, args))[0]
export const one = async (sql, args, conn) => (await q(sql, args, conn))[0]

export async function tx(fn) {
  const c = await pool.getConnection()
  try {
    await c.beginTransaction()
    const r = await fn(c)
    await c.commit()
    return r
  } catch (e) {
    await c.rollback()
    throw e
  } finally {
    c.release()
  }
}

export async function initDb() {
  // dibaca di sini agar isi .env sudah termuat
  const cfg = config()
  const name = process.env.DB_NAME || 'sekawan_outdoor'
  // MySQL yang baru dinyalakan butuh waktu, jadi dicoba berulang
  for (let i = 0; ; i++) {
    try {
      const c = await mysql.createConnection(cfg)
      await c.query(`CREATE DATABASE IF NOT EXISTS \`${name}\``)
      await c.end()
      break
    } catch (e) {
      if (i >= 45) throw e
      if (i === 0) console.log('Menunggu MySQL siap...')
      await new Promise((r) => setTimeout(r, 2000))
    }
  }
  pool = mysql.createPool({ ...cfg, database: name, dateStrings: true, decimalNumbers: true })
  // semua jam (notifikasi, pembayaran) memakai WIB, apa pun zona waktu server MySQL
  pool.on('connection', (c) => c.query("SET time_zone = '+07:00'"))
  const schema = fs.readFileSync(new URL('./schema.sql', import.meta.url), 'utf8')
  for (const s of schema.split(';\n')) if (s.trim()) await q(s)
  // tambahkan kolom baru ke database yang dibuat versi lama
  const ada = (await q('SHOW COLUMNS FROM users')).map((k) => k.Field)
  for (const [kolom, tipe] of [['foto', 'VARCHAR(255)'], ['jenis_pengenal', 'VARCHAR(30)'], ['nomor_pengenal', 'VARCHAR(50)'], ['pengenal', 'TEXT']])
    if (!ada.includes(kolom)) await q(`ALTER TABLE users ADD COLUMN ${kolom} ${tipe} NULL`)
  if (!(await one('SELECT COUNT(*) n FROM users')).n) {
    await seed()
    const { isiFoto } = await import('./foto-alat.js')
    await isiFoto()
    const { isiPengenal } = await import('./pengenal-dummy.js')
    await isiPengenal()
  }
}

async function seed() {
  const hash = (p) => bcrypt.hashSync(p, 10)
  await q('INSERT INTO users (nama_lengkap,email,nomor_telepon,username,password,role) VALUES (?,?,?,?,?,?)',
    ['Admin Sekawan', 'admin@sekawan.test', '0800000000', 'admin', hash('admin123'), 'admin'])
  const demo = [['Budi Santoso', 'pelanggan', 'aktif'], ['Sari Lestari', 'sari', 'aktif'], ['Andi Wijaya', 'andi', 'nonaktif']]
  for (const [nama, u, status] of demo) {
    const r = await q('INSERT INTO users (nama_lengkap,email,nomor_telepon,username,password,status) VALUES (?,?,?,?,?,?)',
      [nama, `${u}@email.test`, '08120000000', u, hash('pelanggan123'), status])
    await q('INSERT INTO pelanggan (id_user,alamat,tgl_mendaftar) VALUES (?,?,CURDATE())', [r.insertId, 'Tangerang'])
  }
  const kategori = [['Carrier', 'Kategori tas carrier dan tas gunung'], ['Lampu', 'Kategori penerangan lapangan'], ['Masak', 'Kategori alat masak outdoor'], ['Tenda', 'Kategori tenda camping'], ['Tidur', 'Kategori perlengkapan tidur']]
  const id = {}
  for (const k of kategori) id[k[0]] = (await q('INSERT INTO kategori_alat (nama_kategori,deskripsi) VALUES (?,?)', k)).insertId
  const alat = [
    ['ALT-001', 'Tenda Dome 4P', 'Tenda', 'Tenda dome 4 orang, ringan dan tahan hujan.', 50000, 10],
    ['ALT-002', 'Kompor Portable', 'Masak', 'Kompor lipat portable untuk camping dan hiking.', 20000, 15],
    ['ALT-003', 'Carrier 60L', 'Carrier', 'Carrier 60 liter untuk pendakian 2-4 hari.', 35000, 12],
    ['ALT-004', 'Headlamp LED', 'Lampu', 'Headlamp rechargeable dengan tiga mode cahaya.', 15000, 20],
    ['ALT-005', 'Matras Gulung', 'Tidur', 'Matras gulung EVA, ringan dan mudah dibawa.', 10000, 25],
    ['ALT-006', 'Sleeping Bag', 'Tidur', 'Hangat untuk cuaca gunung.', 25000, 0],
  ]
  for (const [kode, nama, kat, desk, harga, stok] of alat)
    await q('INSERT INTO alat (kode_alat,nama_alat,id_kategori,deskripsi,harga_sewa,stok_total,stok_tersedia,status) VALUES (?,?,?,?,?,?,?,?)',
      [kode, nama, id[kat], desk, harga, stok, stok, stok ? 'tersedia' : 'tidak_tersedia'])
}
