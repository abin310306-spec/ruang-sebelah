import { BOS, STATUS } from './data.js';

// Kartu detail: apa yang sedang dikerjakan, di file mana, dan langkah-langkah terakhirnya.
const $ = s => document.querySelector(s);
const buat = (tag, kelas, teks) => { const e = document.createElement(tag); if (kelas) e.className = kelas; if (teks != null) e.textContent = teks; return e; };
export const jam = ms => new Date(ms).toLocaleTimeString('id', { hour: '2-digit', minute: '2-digit' });
const durasi = ms => { const d = Math.max(0, Math.round(ms / 1000)); return d < 60 ? `${d} detik` : d < 3600 ? `${Math.floor(d / 60)} menit` : `${Math.floor(d / 3600)} jam ${Math.floor(d % 3600 / 60)} menit`; };
const AKSI = { ditulis: 'Ditulis', diubah: 'Diubah', dikirim: 'Dikirim ke kamu', dibaca: 'Dibaca', hasil: 'Hasil' };
const nama = (agen, id) => agen.find(a => a.id === id)?.nama ?? '';

function tombolSalin(jalur) {
  const b = buat('button', 'salin', 'Salin alamat'); b.type = 'button'; b.setAttribute('aria-label', `Salin alamat ${jalur}`);
  b.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(/^[a-z]:\//i.test(jalur) ? jalur.replaceAll('/', '\\') : jalur); b.textContent = 'Tersalin'; } catch { b.textContent = 'Gagal disalin'; }
    setTimeout(() => { b.textContent = 'Salin alamat'; }, 1800);
  });
  return b;
}
function barisFile(f, agen) {
  const li = buat('li', 'file'), isi = buat('div');
  isi.append(buat('b', '', f.nama), buat('span', 'folder', f.folder));
  const rincian = [AKSI[f.aksi] ?? f.aksi, f.kali > 1 ? `${f.kali} kali` : '', f.baris ? `${f.baris} baris` : '', f.oleh ? `oleh ${nama(agen, f.oleh)}` : ''].filter(Boolean).join(', ');
  isi.append(buat('span', 'rincian', rincian)); li.append(isi, tombolSalin(f.jalur)); return li;
}

function isiAgen(a, agen, lagi) {
  const f = document.createDocumentFragment();
  const st = buat('p', 'baris-st'); st.append(buat('span', 'st ' + a.status, STATUS[a.status]));
  if (a.mulai) { const w = buat('span', 'lama'); w.dataset.mulai = a.berjalan ? a.mulai : ''; w.textContent = a.berjalan ? '' : `terakhir jam ${jam(a.mulai)}`; st.append(w); }
  f.append(st, buat('p', 'tugas', a.tugas));
  if (a.kandas) f.append(buat('p', 'kandas', `Baru gagal, jam ${jam(a.kandas.waktu)}: ${a.kandas.teks}`));
  if (a.file) { const u = buat('ul', 'file-list'); u.append(barisFile({ ...a.file, oleh: null }, agen)); f.append(buat('h4', '', 'File terakhir'), u); }
  if (a.riwayat?.length) {
    f.append(buat('h4', '', 'Langkah terakhir'));
    const u = buat('ol', 'riwayat');
    for (const r of a.riwayat) {
      const li = buat('li', r.gagal ? 'gagal' : r.selesai ? '' : 'jalan');
      li.append(buat('time', '', jam(r.mulai)), buat('span', '', (a.id === 'jarvis' && r.oleh ? nama(agen, r.oleh) + ': ' : '') + r.teks), buat('em', '', r.gagal ? 'gagal' : r.selesai ? durasi(r.selesai - r.mulai) : 'jalan'));
      u.append(li);
    }
    f.append(u);
  }
  if (a.jejak) {
    const j = buat('div', 'jejak'); j.setAttribute('aria-hidden', 'true'); j.append(...a.jejak.slice(-24).map(s => buat('span', s)));
    f.append(buat('h4', '', 'Dua jam terakhir'), j);
  }
  const d = buat('dl');
  for (const [k, v] of [[a.mentor ? 'Sejauh ini' : 'Hari ini', `${a.mentor ? '' : `${a.menit} menit aktif, `}${a.langkah ?? 0} langkah${a.gagal ? `, ${a.gagal} gagal` : ''}`], ...(a.mentor ? [] : [['Token', a.token ? `${a.token.toLocaleString('id')} ribu keluaran` : '0']]), ['Proyek', a.proyek ?? 'Belum ada'], ['Di kantor', lagi]]) d.append(buat('dt', '', k), buat('dd', k === 'Di kantor' ? 'lagi' : '', v));
  f.append(d); return f;
}
function isiBos(laporan, agen) {
  const f = document.createDocumentFragment();
  if (!laporan.length) { f.append(buat('p', 'tugas', 'Belum ada hasil yang bisa dilaporkan.')); return f; }
  laporan.forEach((l, n) => {
    const s = buat('section', 'laporan');
    s.append(buat('h4', '', `${n ? '' : 'Terbaru: '}${l.proyek}, jam ${jam(l.waktu)}`), buat('p', 'ringkas', l.ringkas));
    s.append(buat('p', 'rincian', `${l.langkah} langkah${l.gagal ? `, ${l.gagal} sempat gagal` : ''}${l.mulai ? `, selama ${durasi(l.waktu - l.mulai)}` : ''}`));
    if (l.file.length) { const u = buat('ul', 'file-list'); u.append(...l.file.map(x => barisFile(x, agen))); s.append(u); if (l.jumlahFile > l.file.length) s.append(buat('p', 'rincian', `dan ${l.jumlahFile - l.file.length} file lain`)); }
    else s.append(buat('p', 'rincian', 'Tidak ada file yang tercatat.'));
    f.append(s);
  });
  return f;
}

// Obrolan kantor, terbaru di atas
export function gambarObrolan(wadah, daftar, siapa) {
  wadah.replaceChildren(...daftar.map(o => {
    const li = buat('li', o.jenis), kepala = buat('p', 'kepala-obrol'); kepala.append(buat('b', '', siapa(o.dari)), ` ke ${siapa(o.ke)}`, buat('time', '', jam(o.waktu)));
    li.append(kepala, buat('p', 'isi-obrol', o.teks)); return li;
  }));
}

let kunci = null;
export function gambarKartu({ id, agen, laporan, lagi, tutup }) {
  const k = $('#kartu'), bos = id === BOS.id, a = bos ? BOS : agen.find(x => x.id === id);
  k.classList.toggle('buka', !!a); k.inert = !a;
  if (!a) { kunci = null; return; }
  if (k.dataset.id !== id) {
    k.dataset.id = id; kunci = null;
    k.innerHTML = `<div class="kepala"><div><h3></h3><p class="peran"></p></div><button type="button" class="tutup" aria-label="Tutup detail"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="m5 5 10 10M15 5 5 15"/></svg></button></div><div class="isi" tabindex="0" role="group" aria-label="Rincian"></div>`;
    k.querySelector('h3').textContent = a.nama; k.querySelector('.peran').textContent = a.peran;
    k.querySelector('.tutup').addEventListener('click', tutup);
  }
  // dibangun ulang hanya kalau datanya berubah, supaya posisi gulir dan fokus tidak hilang
  const baru = bos ? JSON.stringify(laporan) : JSON.stringify([a.status, a.tugas, a.mulai, a.berjalan, a.riwayat, a.file, a.menit, a.token, a.kandas]);
  const isi = k.querySelector('.isi');
  if (baru !== kunci) { kunci = baru; const y = isi.scrollTop; isi.replaceChildren(bos ? isiBos(laporan, agen) : isiAgen(a, agen, lagi)); isi.scrollTop = y; }
  const w = isi.querySelector('.lama'); if (w?.dataset.mulai) w.textContent = `sudah ${durasi(Date.now() - w.dataset.mulai)}`;
  const l = isi.querySelector('.lagi'); if (l && l.textContent !== lagi) l.textContent = lagi;
}
