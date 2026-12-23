import { AGEN, BOS, JUDUL, KAMU, LAPORAN, MAGANG, NASKAH, OBROLAN, STATUS, rinciContoh } from './data.js';
import { gambarKartu, gambarObrolan, jam } from './kartu.js';
import { mulaiKantor } from './kantor.js';

const $ = s => document.querySelector(s);
const kurangiGerak = matchMedia('(prefers-reduced-motion: reduce)').matches;
const agen = AGEN.map(a => ({ ...a, ...rinciContoh(a), jejak: [...a.jejak] }));
let pilihId = null, kosong = false, jeda = kurangiGerak, langkah = 0, kantor = null;
const cari = id => agen.find(a => a.id === id);

// ---------- Daftar: dibuat sekali, lalu isinya diperbarui, supaya fokus keyboard tidak hilang ----------
const baris = {};
$('#judul').textContent = JUDUL; $('#keBos i').textContent = BOS.inisial;
for (const e of document.querySelectorAll('[data-bos]')) e.textContent = BOS.nama;
for (const a of [...agen].sort((x, y) => !!y.asisten - !!x.asisten)) { // Jarvis paling atas
  const li = document.createElement('li');
  li.innerHTML = `<button type="button" aria-pressed="false"><span class="nama"></span><span class="st"></span><span class="tugas"></span></button>`;
  const b = li.firstChild;
  b.querySelector('.nama').textContent = a.nama;
  b.addEventListener('click', () => pilih(pilihId === a.id ? null : a.id));
  $('#daftar').append(li);
  baris[a.id] = b;
}

// ---------- Meja Restu: semua yang butuh keputusanmu ----------
const DI_LAPTOP = /^(127\.0\.0\.1|localhost)$/.test(location.hostname);
// data asli hanya di laptop sendiri atau lewat Tailscale; di alamat lain halaman ini selalu simulasi
const LANGSUNG = (DI_LAPTOP || location.hostname.endsWith(".ts.net")) && !new URLSearchParams(location.search).has("simulasi");
const antrean = () => (kosong ? [] : agen.filter(a => a.status === 'nunggu'));
let kunciAcc = null;
function gambarAcc() {
  const q = antrean();
  $('#keBos').setAttribute('aria-pressed', String(pilihId === BOS.id));
  document.title = (q.length ? `(${q.length}) ` : '') + JUDUL;
  const kunci = q.map(a => a.id + a.jenis + a.tanya).join('|');
  if (kunci === kunciAcc) return;
  kunciAcc = kunci;
  $('#acc').classList.toggle('ada', q.length > 0);
  $('#ringkasAcc').textContent = q.length ? `${q.length} nunggu keputusan kamu` : 'Belum ada yang minta acc';
  $('#daftarAcc').replaceChildren(...q.map(a => {
    const li = document.createElement('li'), tulis = (kelas, teks) => { const p = document.createElement('p'); p.className = kelas; p.textContent = teks; li.append(p); };
    tulis('siapa', `${a.nama} ${a.jenis === 'izin' ? 'minta izin' : 'nanya'}`); tulis('isi', a.tanya || a.tugas);
    if (LANGSUNG) tulis('petunjuk', 'Jawab di aplikasi Claude.');
    else {
      const d = document.createElement('div');
      for (const [teks, kelas] of [['Acc', 'acc'], ['Tolak', 'tolak']]) {
        const b = document.createElement('button'); b.type = 'button'; b.className = kelas; b.textContent = teks;
        b.setAttribute('aria-label', `${teks} permintaan ${a.nama}`); b.addEventListener('click', () => putuskan(a, kelas === 'acc')); d.append(b);
      }
      li.append(d);
    }
    return li;
  }));
}
// Tombol acc hanya ada di simulasi. Di data asli, izin tetap diputuskan di aplikasi Claude:
// halaman lokal yang bisa menyetujui izin juga bisa dipakai program lain untuk menyetujui dirinya sendiri.
function putuskan(a, ya) {
  Object.assign(a, ya ? { status: 'kerja', tugas: `Lanjut, sudah di-acc: ${a.tanya}` } : { status: 'diam', tugas: `Ditolak: ${a.tanya}` });
  $('#kabar').textContent = `Barusan: kamu ${ya ? 'acc' : 'tolak'} permintaan ${a.nama}.`;
  gambar(); kantor?.perbarui(); $('#keBos').focus({ preventScroll: true });
}

// Notifikasi sistem, supaya tetap kelihatan walau tab ini sedang di belakang
const bisaNotif = LANGSUNG && DI_LAPTOP && 'Notification' in window;
function gambarNotif() {
  const b = $('#notif'), izin = bisaNotif ? Notification.permission : 'granted';
  b.hidden = izin === 'granted'; b.disabled = izin === 'denied';
  b.textContent = izin === 'denied' ? 'Notifikasi diblokir di peramban ini' : 'Nyalakan notifikasi';
}
function panggil(a) {
  if (!bisaNotif || Notification.permission !== 'granted') return;
  const n = new Notification(`${BOS.nama}: ${a.nama} ${a.jenis === 'izin' ? 'minta izin' : 'nanya'}`, { body: a.tanya || a.tugas, tag: 'restu-' + a.id });
  n.onclick = () => { window.focus(); pilih(BOS.id); n.close(); };
}

// ---------- Restu melaporkan hasil: apa yang jadi, di mana ----------
let laporan = [];
const judulHasil = l => (l.file.length ? l.file[0].nama + (l.jumlahFile > 1 ? ` dan ${l.jumlahFile - 1} file lain` : '') : l.ringkas.length > 46 ? l.ringkas.slice(0, 45).trimEnd() + '…' : l.ringkas);
function aturLaporan(baru, umumkan) {
  const l = baru[0], adaBaru = l && l.waktu !== laporan[0]?.waktu;
  laporan = baru;
  $('#hasil').hidden = !l; if (!l) return;
  $('#hasil b').textContent = `Hasil terbaru: ${judulHasil(l)}`; $('#hasil span').textContent = `${l.file[0]?.folder ?? 'Proyek ' + l.proyek}, jam ${jam(l.waktu)}`;
  if (!adaBaru || !umumkan) return;
  kantor?.umumkan(`Udah jadi: ${judulHasil(l)}`); $('#kabar').textContent = `${BOS.nama}: ${l.ringkas}`;
  if (bisaNotif && Notification.permission === 'granted') { const n = new Notification(`${BOS.nama}: ${judulHasil(l)} udah jadi`, { body: `${l.ringkas}\n${l.file[0]?.folder ?? ''}`, tag: 'restu-hasil' }); n.onclick = () => { window.focus(); pilih(BOS.id); n.close(); }; }
}

// ---------- Anak magang (subagen yang sedang jalan) dan obrolan kantor ----------
let magang = [], obrolan = [], kunciObrolan = '';
const barisMagang = {};
const sebut = id => (id === BOS.id ? BOS.nama : cari(id)?.nama ?? 'Magang');
function aturMagang(baru) {
  magang = baru.map(m => ({ langkah: 0, gagal: 0, riwayat: [], proyek: null, ...m, status: 'kerja', berjalan: true, nama: `Magang ${sebut(m.mentor)}`, peran: `Subagen ${m.jenis}, dibimbing ${sebut(m.mentor)}` }));
  const pergi = Object.keys(barisMagang).filter(id => !magang.some(m => m.id === id));
  for (const id of pergi) { if (barisMagang[id].contains(document.activeElement)) $('#keBos').focus({ preventScroll: true }); barisMagang[id].remove(); delete barisMagang[id]; }
  for (const m of magang) if (!barisMagang[m.id]) {
    const li = document.createElement('li'); li.innerHTML = '<button type="button" aria-pressed="false"><span class="nama"></span><span class="st kerja"></span><span class="tugas"></span></button>';
    li.querySelector('.st').textContent = STATUS.kerja; li.querySelector('.nama').textContent = m.nama; li.querySelector('.tugas').textContent = m.tugas;
    li.firstChild.addEventListener('click', () => pilih(pilihId === m.id ? null : m.id)); $('#daftarMagang').append(li); barisMagang[m.id] = li;
  }
  kantor?.magang(magang);
  if (pergi.includes(pilihId)) pilih(null);
}
function aturObrolan(baru) {
  obrolan = baru; const k = JSON.stringify(baru.slice(0, 8)); if (k === kunciObrolan) return; kunciObrolan = k;
  gambarObrolan($('#daftarObrolan'), baru.slice(0, 8), sebut);
}
const bilang = (dari, ke, teks, jenis = 'biasa') => aturObrolan([{ waktu: Date.now(), dari, ke, teks, jenis }, ...obrolan].slice(0, 12));

function gambar() {
  gambarAcc();
  const n = s => agen.filter(a => a.status === s).length;
  $('#daftar').hidden = kosong; $('#magang').hidden = kosong || !magang.length; $('#obrolan').hidden = kosong || !obrolan.length;
  $('#kosongTxt').hidden = !kosong; $('#kabar').hidden = kosong;
  $('#ringkas').innerHTML = kosong ? 'Belum ada agen yang jalan.'
    : `${n('kerja')} kerja, ${n('selesai')} selesai, ${n('diam')} diam${n('nunggu') ? `, <b>${n('nunggu')} nunggu kamu</b>` : ''}`;
  for (const a of agen) {
    const b = baris[a.id], st = b.querySelector('.st');
    b.setAttribute('aria-pressed', String(a.id === pilihId));
    st.className = 'st ' + a.status; st.textContent = STATUS[a.status];
    b.querySelector('.tugas').textContent = a.tugas;
  }
  for (const id in barisMagang) { barisMagang[id].firstChild.setAttribute('aria-pressed', String(id === pilihId)); barisMagang[id].querySelector('.tugas').textContent = magang.find(m => m.id === id).tugas; }
  kartu();
}
function kartu() {
  gambarKartu({ id: kosong ? null : pilihId, agen: [...agen, ...magang], laporan, lagi: kantor?.lagi(pilihId) ?? '', tutup: () => pilih(null) });
}
setInterval(() => { if (pilihId && !jeda) kartu(); }, 1000); // lama kerja dan kegiatan ikut berjalan

function pilih(id) {
  // kartu ditutup saat fokus ada di dalamnya: kembalikan fokus ke orangnya di daftar
  const lama = pilihId, diKartu = !id && $('#kartu').contains(document.activeElement);
  pilihId = id; gambar(); kantor?.ikuti(id);
  if (diKartu) (baris[lama] ?? barisMagang[lama]?.firstChild ?? $('#keBos')).focus({ preventScroll: true });
}

const KABAR = { kerja: 'mulai kerja', nunggu: `lapor ke ${BOS.nama}`, selesai: 'selesai', diam: 'istirahat' };
const kabarkan = a => { $('#kabar').textContent = `Barusan: ${a.nama} ${KABAR[a.status]}.`; };
function aturKosong(v) { if (v === kosong) return; kosong = v; if (v) pilih(null); gambar(); kantor?.kosongkan(v); }

// ---------- Simulasi: naskah contoh yang berulang, dipakai kalau halaman dibuka tanpa server ----------
function jatuh(a) { $('#kabar').textContent = `Barusan: ${a.nama} gagal di langkah ini: ${a.kandas.teks}`; kantor?.panik(a.id, `Gagal: ${a.kandas.teks}`); }
function maju() {
  if (jeda || kosong || document.hidden) return;
  const n = NASKAH[langkah++ % NASKAH.length];
  if (n.masuk || n.pulang) {
    const m = n.masuk ?? magang.find(x => x.id === n.pulang); if (!m) return;
    bilang(n.masuk ? 'jarvis' : m.mentor, n.masuk ? m.mentor : 'jarvis', `${n.masuk ? 'Titip anak magang' : 'Anak magang beres'}: ${m.tugas}`, 'magang');
    aturMagang(n.masuk ? [...magang, { ...m, mulai: Date.now() }] : magang.filter(x => x !== m)); gambar(); return;
  }
  if (n.gagal) {
    const a = cari(n.gagal), kini = Date.now(); a.kandas = { teks: n.tugas, waktu: kini }; a.gagal++; a.riwayat = [{ teks: n.tugas, oleh: a.id, mulai: kini - 4e3, selesai: kini, gagal: true }, ...a.riwayat].slice(0, 6);
    bilang(a.id, 'jarvis', `Gagal: ${n.tugas}`, 'gagal'); gambar(); jatuh(a); return;
  }
  const a = cari(n.id), ganti = a.status !== n.status;
  if (ganti) a.kandas = null;
  Object.assign(a, { jenis: null }, n, { mulai: Date.now(), berjalan: n.status === 'kerja' });
  if (ganti) {
    for (const r of a.riwayat) r.selesai ??= Date.now();
    if (n.status === 'kerja') a.riwayat = [{ teks: n.tugas, oleh: a.id, mulai: Date.now(), selesai: null, gagal: false }, ...a.riwayat].slice(0, 6);
    if (n.status === 'kerja') bilang('jarvis', a.id, n.tugas); else if (n.status === 'nunggu') bilang(a.id, BOS.id, `${n.jenis === 'izin' ? 'Minta izin: ' : ''}${n.tanya}`, 'tanya'); else if (n.status === 'selesai') bilang('jarvis', BOS.id, n.tugas, 'hasil');
    if (n.status === 'selesai') aturLaporan([{ ...LAPORAN[0], waktu: Date.now(), mulai: Date.now() - 9 * 60e3, ringkas: `${n.tugas}.`, langkah: a.riwayat.length * 3, gagal: 0, file: a.file ? [{ ...a.file, kali: 1, baris: 0, oleh: a.id }] : [], jumlahFile: a.file ? 1 : 0 }, ...laporan].slice(0, 4), true);
    const j = cari('jarvis'), utama = agen.findLast(x => !x.asisten && x.status === 'kerja'); if (utama) j.tugas = `Bareng ${utama.nama}: ${utama.tugas}`;
  }
  for (const a of agen) {
    a.jejak.push(a.status); if (a.jejak.length > 24) a.jejak.shift();
    if (a.status === 'kerja') { a.menit++; a.token++; }
  }
  if (ganti) kabarkan(a); gambar(); kantor?.perbarui();
}

// ---------- Data asli: dikirim server lokal setiap ada perubahan ----------
let tertahan = null, sudahAda = false;
function terapkan(d) {
  if (jeda && sudahAda && !d.orang.some(o => o.status === 'nunggu' && cari(o.id).status !== 'nunggu')) { tertahan = d; return; }
  tertahan = null; // yang ini lebih baru dari yang sempat ditahan
  const kagetan = [];
  for (const o of d.orang) {
    const a = cari(o.id), ganti = a.status !== o.status, baru = o.status === 'nunggu' && (ganti || a.tanya !== o.tanya);
    const kaget = sudahAda && o.kandas && o.kandas.waktu > (a.kandas?.waktu ?? 0);
    Object.assign(a, o); if (ganti && sudahAda) kabarkan(a); if (kaget) kagetan.push(a); if (baru && sudahAda) panggil(a);
  }
  aturLaporan(d.laporan ?? [], sudahAda);
  aturMagang(d.magang ?? []); aturObrolan(d.obrolan ?? []);
  sudahAda = true; aturKosong(!d.adaSesi); gambar(); kantor?.perbarui(); kagetan.forEach(jatuh);
}
function sambungkan() {
  $('#labelKosong').hidden = true;
  const catatan = t => { $('#catatan').textContent = t; };
  catatan('Menyambung ke server lokal...');
  // Server berdenyut tiap 10 detik. Kalau sepi terlalu lama (laptop habis tidur, jaringan HP ganti), sambungan dibuka ulang dari awal.
  let s, kabarTerakhir = 0;
  const sambung = () => {
    s?.close(); kabarTerakhir = Date.now(); s = new EventSource('/aliran');
    s.addEventListener('denyut', () => { kabarTerakhir = Date.now(); });
    s.onmessage = e => { kabarTerakhir = Date.now(); terapkan(JSON.parse(e.data)); catatan('Data asli dari sesi Claude di laptop ini. Tiap orang mewakili satu jenis kerjaan. Main dan ngobrolnya cuma hiasan.'); };
    s.onerror = putus;
  };
  const putus = () => catatan('Sambungan putus, yang terlihat data terakhir. Laptopnya mungkin tidur atau kantornya ditutup. Halaman ini mencoba lagi sendiri. Kalau kantornya tutup: /ruang-sebelah:buka');
  const periksa = () => { const diam = Date.now() - kabarTerakhir; if (s.readyState === EventSource.CLOSED ? diam > 4000 : diam > 25000) { putus(); sambung(); } };
  sambung(); setInterval(periksa, 5000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) periksa(); });
}
if (LANGSUNG) for (const a of agen) Object.assign(a, { status: 'diam', tugas: 'Membaca sesi...', tool: 'Belum ada', menit: 0, token: 0, langkah: 0, riwayat: [], file: null, proyek: null, mulai: null, jejak: a.jejak.map(() => 'diam') });

function aturJeda(v) {
  jeda = v;
  $('#jeda').setAttribute('aria-pressed', String(v));
  $('#jeda').textContent = v ? 'Lanjutkan' : 'Jeda';
  kantor?.jeda(v);
  if (!v && tertahan) { const d = tertahan; tertahan = null; terapkan(d); }
}
for (const t of ['#keBos', '#hasil']) $(t).addEventListener('click', () => pilih(pilihId === BOS.id ? null : BOS.id));
$('#notif').addEventListener('click', async () => { await Notification.requestPermission(); gambarNotif(); });
gambarNotif();
$('#malam').addEventListener('click', () => kantor?.gantiSuasana());
const saatSuasana = nama => { $('.panggung').classList.toggle('malam', nama === 'malam'); $('#malam').setAttribute('aria-pressed', String(nama === 'malam')); };
$('#jeda').addEventListener('click', () => aturJeda(!jeda));
$('#kosong').addEventListener('change', e => aturKosong(e.target.checked));
$('#cobaLagi').addEventListener('click', () => location.reload());

// ---------- Jalan-jalan di dalam kantor: keyboard, atau lingkaran geser di layar sentuh ----------
let diDalam = false;
const TUTS = { KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] }, tekan = new Set();
const kirimArah = lari => { let x = 0, y = 0; for (const t of tekan) { x += TUTS[t][0]; y += TUTS[t][1]; } kantor?.arah(Math.sign(x), Math.sign(y), lari); };
function aturJalan(v) {
  if (!kantor || v === diDalam) return;
  if (v) pilih(null);
  diDalam = v; tekan.clear(); kantor.jalanJalan(v);
  $('#jalan').setAttribute('aria-pressed', String(v)); $('#jalan').textContent = v ? 'Keluar' : 'Jalan-jalan';
  $('#pandu').hidden = $('#joystick').hidden = !v; $('.panggung').classList.toggle('di-dalam', v);
}
function dekati(a) {
  const b = $('#sapa'); if (!a && document.activeElement === b) $('#jalan').focus({ preventScroll: true });
  b.hidden = !a; if (a) { const k = document.createElement('kbd'); k.textContent = 'E'; k.setAttribute('aria-hidden', 'true'); b.replaceChildren(k, `Sapa ${a.nama}`); }
}
$('#jalan').addEventListener('click', () => aturJalan(!diDalam));
$('#sapa').addEventListener('click', () => kantor.sapa());
addEventListener('keydown', e => {
  if (e.key === 'Escape') { if (pilihId) pilih(null); else aturJalan(false); return; }
  if (diDalam && (e.ctrlKey || e.metaKey || e.altKey)) { tekan.clear(); kirimArah(false); return; } // macOS tidak mengirim keyup selama Cmd ditekan
  if (!diDalam) return;
  if (e.code === 'KeyE' && !e.repeat) { kantor.sapa(); return; }
  if (TUTS[e.code] && !(e.code.startsWith('Arrow') && e.target.closest?.('aside, #kartu'))) { tekan.add(e.code); e.preventDefault(); } // panah tetap menggulir daftar kalau fokusnya di sana
  if (tekan.size) kirimArah(e.shiftKey);
});
addEventListener('keyup', e => { if (tekan.delete(e.code) || (diDalam && e.key === 'Shift')) kirimArah(e.shiftKey); });
addEventListener('blur', () => { tekan.clear(); kantor?.arah(0, 0, false); });
{
  const j = $('#joystick'), k = j.firstElementChild; let jari = null;
  const geser = e => { const r = j.getBoundingClientRect(), x = (e.clientX - r.left - r.width / 2) / 40, y = (e.clientY - r.top - r.height / 2) / 40, n = Math.max(1, Math.hypot(x, y)); k.style.transform = `translate(${x / n * 34}px,${y / n * 34}px)`; kantor?.arah(x / n, -y / n, false); };
  const lepas = e => { if (e.pointerId !== jari) return; jari = null; k.style.transform = ''; kantor?.arah(0, 0, false); };
  j.addEventListener('pointerdown', e => { if (jari !== null) return; jari = e.pointerId; j.setPointerCapture(jari); geser(e); });
  j.addEventListener('pointermove', e => { if (e.pointerId === jari) geser(e); });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) j.addEventListener(t, lepas);
}
gambar();

try {
  kantor = mulaiKantor({ agen, bos: BOS, kamu: KAMU, pilih, dekati, keluar: () => aturJalan(false), saatSuasana, kurangiGerak });
  aturJeda(jeda);
} catch (e) {
  console.warn('3D gagal dimuat:', e);
  $('#gagal').hidden = false; $('#jalan').hidden = true;
}
$('#muat').hidden = true;
if (LANGSUNG) sambungkan(); else { aturLaporan(LAPORAN, false); aturMagang(MAGANG); aturObrolan(OBROLAN); gambar(); setInterval(maju, 6000); }
