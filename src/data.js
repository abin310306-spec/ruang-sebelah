// Orangnya tetap. Status, tugas dan angka di sini CONTOH untuk mode simulasi;
// saat dibuka lewat server, semuanya ditimpa data dari server/sesi.js.
export const STATUS = { kerja: 'Kerja', nunggu: 'Nunggu kamu', selesai: 'Selesai', diam: 'Diam' };

const j = s => [...s].map(c => ({ k: 'kerja', n: 'nunggu', s: 'selesai', d: 'diam' })[c]);

export const AGEN = [
  { id: 'karya', nama: 'Karya', inisial: 'Ka', peran: 'Executor, menulis kode', warna: '#C65D3B', rambut: '#2E2320', kulit: '#C98F65', status: 'kerja', tugas: 'Bikin halaman menu kafe', tool: 'Edit konsep.html', menit: 12, token: 18, jejak: j('ddddddkkkkkkknkkkkkkkkkk') },
  { id: 'arsi', nama: 'Arsi', inisial: 'Ar', peran: 'Architect, menyusun rencana', warna: '#3E6C8F', rambut: '#6B4A32', kulit: '#E3B48F', status: 'nunggu', tugas: 'Perlu keputusan tempat simpan data', tanya: 'Simpan datanya di file CSV?', tool: 'Read', menit: 4, token: 6, jejak: j('ddddddddddddddddkkkkknnn') },
  { id: 'rupa', nama: 'Rupa', inisial: 'Ru', peran: 'Designer, mengurus tampilan', warna: '#D9A036', rambut: '#1F1B1A', kulit: '#8D5B3C', status: 'kerja', tugas: 'Rapikan warna laporan', tool: 'Bash, render gambar', menit: 7, token: 11, jejak: j('ddddddddddkkkksskkkkkkkk') },
  { id: 'lana', nama: 'Lana', inisial: 'La', peran: 'Explore, mencari dan membaca', warna: '#5C8A5A', rambut: '#A8673A', kulit: '#EBC4A2', status: 'selesai', tugas: 'Semua file CSS sudah ketemu', tool: 'Grep', menit: 2, token: 3, jejak: j('dddkkssdddddddddddkkssss') },
  { id: 'titi', nama: 'Titi', inisial: 'Ti', peran: 'Verifier, mengecek hasil', warna: '#7A5C86', rambut: '#3A2C28', kulit: '#B67A52', status: 'diam', tugas: 'Belum dapat tugas', tool: 'Belum ada', menit: 0, token: 0, jejak: j('dddddddddddddddddddddddd') },
  { id: 'sastra', nama: 'Sastra', inisial: 'Sa', peran: 'Writer, menulis dokumentasi', warna: '#3B8580', rambut: '#D2C8B8', kulit: '#E8BD98', status: 'kerja', tugas: 'Tulis README proyek', tool: 'Write README.md', menit: 5, token: 7, jejak: j('dddddddddddddddddkkkkkkk') },
  { id: 'jarvis', nama: 'Jarvis', inisial: 'Ja', peran: 'Asisten utama, membagi tugas ke yang lain', asisten: true, warna: '#EFE7D6', pin: '#26231E', celana: '#3A3F4A', rambut: '#8E8A86', kulit: '#D9A57E', status: 'kerja', tugas: 'Bareng Karya: Bikin halaman menu kafe', tool: 'Edit konsep.html', menit: 21, token: 9, jejak: j('ddddddkkkkkkkkkkkkkkkkkk') },
];

// Manajer: satu pintu untuk semua yang butuh keputusanmu. Dia tidak pernah memutuskan sendiri.
export const BOS = { id: 'restu', nama: 'Restu', inisial: 'Re', peran: 'Manajer, pintu semua permintaan acc', warna: '#2B3242', jas: '#2B3242', dasi: '#8E2F3C', rambut: '#4A4644', kulit: '#C08A62' };

// Kamu sendiri, saat jalan-jalan di dalam kantor
export const KAMU = { id: 'pemilik', nama: 'Kamu', inisial: 'Km', warna: '#A8446B', celana: '#8A7A62', rambut: '#1E1A19', kulit: '#C98F65' };

// Naskah simulasi. Setelah langkah terakhir, keadaannya kembali sama seperti awal.
export const NASKAH = [
  { id: 'titi', status: 'kerja', tugas: 'Tes halaman menu di layar HP', tool: 'Bash, jalankan tes' },
  { id: 'sastra', status: 'selesai', tugas: 'README proyek sudah ditulis', tool: 'Write README.md' },
  { id: 'lana', status: 'kerja', tugas: 'Cari gambar yang belum dipakai', tool: 'Glob' },
  { id: 'arsi', status: 'kerja', tugas: 'Bikin skema penyimpanan', tool: 'Write skema.md' },
  { id: 'rupa', status: 'selesai', tugas: 'Warna laporan sudah rapi', tool: 'Bash, render gambar' },
  { masuk: { id: 'magang-1', jenis: 'code-reviewer', mentor: 'titi', tugas: 'Cek tombol keranjang', proyek: 'kafe (contoh)' } },
  { id: 'karya', status: 'nunggu', tugas: 'Perlu izin untuk menghapus file lama', jenis: 'izin', tanya: 'Boleh hapus file lama?', tool: 'Bash' },
  { gagal: 'titi', tugas: 'Tes tombol bayar' },
  { id: 'titi', status: 'diam', tugas: 'Belum dapat tugas', tool: 'Belum ada' },
  { id: 'lana', status: 'selesai', tugas: 'Daftar gambar sudah jadi', tool: 'Glob' },
  { id: 'sastra', status: 'kerja', tugas: 'Tulis README proyek', tool: 'Write README.md' },
  { id: 'karya', status: 'kerja', tugas: 'Bikin halaman menu kafe', tool: 'Edit konsep.html' },
  { id: 'rupa', status: 'kerja', tugas: 'Rapikan warna laporan', tool: 'Bash, render gambar' },
  { pulang: 'magang-1' },
  { id: 'arsi', status: 'nunggu', tugas: 'Perlu keputusan tempat simpan data', tanya: 'Simpan datanya di file CSV?', tool: 'Read' },
];

// Rincian contoh untuk simulasi: file terakhir dan langkah per orang
const lalu = m => Date.now() - m * 60e3;
const FILE = { karya: ['menu.js', 'diubah'], arsi: ['skema.md', 'ditulis'], rupa: ['warna.css', 'diubah'], lana: ['gambar.txt', 'dibaca'], titi: ['tes-hp.png', 'dibaca'], sastra: ['README.md', 'ditulis'], jarvis: null };
export const LANGKAH = {
  karya: ['Mengedit menu.js', 'Menjalankan build', 'Mengedit keranjang.js'], arsi: ['Membaca pesanan.csv', 'Menyusun langkah kerja'], rupa: ['Mengedit warna.css', 'Mengedit menu.html', 'Mengedit warna.css'],
  lana: ['Mencari di dalam proyek', 'Membaca gambar.txt'], titi: [], sastra: ['Menulis README.md', 'Membaca menu.js'], jarvis: ['Mengedit menu.js', 'Mengedit warna.css', 'Menulis README.md'],
};
const PEMILIK = ['karya', 'rupa', 'sastra'];
export const rinciContoh = a => {
  const f = FILE[a.id], n = LANGKAH[a.id];
  return { langkah: n.length * 4, gagal: 0, proyek: n.length ? 'kafe (contoh)' : null, mulai: a.status === 'diam' ? null : lalu(1), berjalan: a.status === 'kerja',
    file: f && n.length ? { nama: f[0], folder: '~/contoh/kafe', jalur: `~/contoh/kafe/${f[0]}`, aksi: f[1] } : null,
    riwayat: n.map((teks, i) => ({ teks, oleh: a.id === 'jarvis' ? PEMILIK[i] : a.id, mulai: lalu(1 + i * 3), selesai: !i && a.status === 'kerja' ? null : lalu(1 + i * 3) + 8e3 + i * 9e3, gagal: false })) };
};
export const LAPORAN = [
  { proyek: 'kafe (contoh)', waktu: lalu(6), mulai: lalu(18), langkah: 23, gagal: 1, jumlahFile: 3, ringkas: 'Halaman menu sudah jadi dan rapi di layar HP. Warna laporan ikut disamakan.', file: [
    { nama: 'menu.html', folder: '~/contoh/kafe', jalur: '~/contoh/kafe/menu.html', aksi: 'ditulis', kali: 2, baris: 148, oleh: 'rupa' },
    { nama: 'menu.js', folder: '~/contoh/kafe/src', jalur: '~/contoh/kafe/src/menu.js', aksi: 'diubah', kali: 5, baris: 62, oleh: 'karya' },
    { nama: 'README.md', folder: '~/contoh/kafe', jalur: '~/contoh/kafe/README.md', aksi: 'ditulis', kali: 1, baris: 34, oleh: 'sastra' }] },
];

export const MAGANG = [{ id: 'magang-0', jenis: 'explore', mentor: 'karya', tugas: 'Cari komponen yang bisa dipakai ulang', mulai: lalu(3), langkah: 6, proyek: 'kafe (contoh)', riwayat: [{ teks: 'Membaca tombol.js', oleh: 'lana', mulai: lalu(0.4), selesai: null }, { teks: 'Mencari di dalam proyek', oleh: 'lana', mulai: lalu(2), selesai: lalu(1.9) }] }];
export const OBROLAN = [
  { waktu: lalu(2), dari: 'arsi', ke: 'restu', teks: 'Simpan datanya di file CSV?', jenis: 'tanya' },
  { waktu: lalu(3), dari: 'jarvis', ke: 'karya', teks: 'Titip anak magang: Cari komponen yang bisa dipakai ulang', jenis: 'magang' },
  { waktu: lalu(6), dari: 'jarvis', ke: 'restu', teks: 'Halaman menu sudah jadi dan rapi di layar HP.', jenis: 'hasil' },
  { waktu: lalu(9), dari: 'jarvis', ke: 'rupa', teks: 'Rapikan warna laporan', jenis: 'biasa' },
];

// Nama dan judul pilihan pemilik kantor. Server menyisipkannya ke halaman; tanpa server dipakai nama bawaan.
const RUANG = globalThis.RUANG ?? {};
export const JUDUL = RUANG.judul ?? 'Ruang Sebelah';
for (const a of [...AGEN, BOS, KAMU]) if (RUANG.nama?.[a.id]) { a.nama = RUANG.nama[a.id]; a.inisial = [...a.nama].slice(0, 2).join(''); }
