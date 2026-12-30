import { q } from './db.js'

// isi tanda pengenal akun contoh (@email.test) yang masih kosong. Nomornya sengaja berawalan 0000 supaya tidak mungkin milik orang sungguhan.
export async function isiPengenal(c) {
  const akun = await q("SELECT id_user FROM users WHERE role='pelanggan' AND email LIKE '%@email.test' AND nomor_pengenal IS NULL", [], c)
  for (const { id_user: id } of akun) {
    const [jenis, panjang] = id % 7 === 0 ? ['Kartu Pelajar', 10] : id % 5 === 0 ? ['SIM', 14] : ['KTP', 16]
    await q('UPDATE users SET jenis_pengenal=?, nomor_pengenal=? WHERE id_user=?', [jenis, String(id).padStart(panjang, '0'), id], c)
  }
  await q("UPDATE pelanggan p JOIN users u USING(id_user) SET p.alamat='Tangerang' WHERE u.email LIKE '%@email.test' AND COALESCE(p.alamat,'')=''", [], c)
  return akun.length
}
