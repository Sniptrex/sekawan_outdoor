// Data pembayaran toko. GANTI dengan data asli sebelum dipakai sungguhan:
// 1. simpan gambar QRIS toko di client/public, lalu tulis namanya di `gambar`
// 2. isi nomor dan nama pemilik rekening; hapus baris bank yang tidak dipunyai
// 3. ubah `contoh` menjadi false supaya peringatan "contoh" hilang
export const QRIS = { gambar: '/qris.svg', nama: 'Sekawan Outdoor', contoh: true }
export const REKENING = {
  contoh: true,
  atasNama: 'Sekawan Outdoor',
  bank: [
    ['BCA', '0000000001'],
    ['BRI', '000000000000002'],
    ['BNI', '0000000003'],
    ['Mandiri', '0000000000004'],
    ['BSI (Bank Syariah Indonesia)', '0000000005'],
    ['BTN', '0000000000000006'],
    ['CIMB Niaga', '0000000000007'],
    ['Permata', '0000000008'],
    ['Danamon', '0000000009'],
    ['OCBC', '000000000010'],
    ['Panin', '0000000011'],
    ['Bank Mega', '000000000000012'],
    ['Bank BJB', '0000000000013'],
    ['SeaBank', '000000000014'],
    ['Bank Jago', '000000000015'],
  ],
}
