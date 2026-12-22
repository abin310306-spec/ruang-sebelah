// Membaca transkrip sesi Claude Code (hanya baca) dan meringkasnya jadi keadaan enam orang, Jarvis dan laporan Restu.
import { open, readdir, readFile, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { basename } from 'node:path';
import { MENUNGGU, fileDari, kalimat, pembimbing, pembuka, pertanyaanAkhir, pisahAlamat, potong, siapa, tautanFile } from './peran.js';

export const ORANG = ['karya', 'arsi', 'rupa', 'lana', 'titi', 'sastra'];
const besar = id => id[0].toUpperCase() + id.slice(1);
const MENIT = 60e3;
const MASIH_KERJA = 1.5 * MENIT;  // orang tetap di meja sebentar setelah tool terakhirnya, supaya tidak mondar-mandir
const MASIH_HANGAT = 30 * MENIT;  // setelah ini yang selesai kembali diam
const LANGKAH = 5 * MENIT, JUMLAH_LANGKAH = 24; // jejak dua jam terakhir
const MAGANG_HILANG = 15 * MENIT; // subagen yang berhenti tanpa pamit dianggap pulang
const MAGANG_LAMA = 60 * MENIT;   // kecuali satu alatnya memang masih jalan
const BARU_GAGAL = 10 * MENIT;    // selama ini langkah gagal masih disebut di kartu orangnya
const OBROLAN = 3 * 60 * MENIT;    // obrolan yang ditampilkan
const POTONGAN = 4 * 1024 * 1024;

export class Pembaca {
  nama = {}; // nama pilihan pemilik kantor, per id
  constructor(folder) {
    this.folder = folder;
    this.file = new Map();   // jalur -> { posisi, sisa, sub, sesi }
    this.sesi = new Map();   // id sesi -> { tanya, sejak, terakhir }
    this.kerja = new Map();  // id tool -> { id, tool, teks, mulai, selesai }
    this.izin = new Map();   // id sesi -> { waktu, pesan }, dari hook Notification
    this.token = new Map();  // id pesan -> { id, jumlah, waktu }
  }

  async cariFile() {
    const batas = Date.now() - 24 * 60 * MENIT;
    const semua = await readdir(this.folder, { recursive: true }).catch(() => []);
    await Promise.all(semua.filter(f => f.endsWith('.jsonl')).map(async f => {
      const jalur = join(this.folder, f);
      const ada = this.file.get(jalur);
      if (ada) { if (ada.magang && !ada.magang.usai) await this.bacaMeta(jalur, ada); return; }
      const s = await stat(jalur).catch(() => null);
      if (!s || s.mtimeMs < batas) return;
      const isi = { posisi: 0, sisa: Buffer.alloc(0), sub: null, magang: null };
      if (/[\\/]subagents[\\/]/.test(jalur)) { isi.magang = { id: basename(jalur, '.jsonl'), mulai: 0, terakhir: 0, usai: 0 }; await this.bacaMeta(jalur, isi); }
      this.file.set(jalur, isi);
    }));
  }

  // Keterangan subagen: jenisnya, tugas yang dititipkan, dan sudah selesai atau belum
  async bacaMeta(jalur, f) {
    const d = await readFile(jalur.replace(/\.jsonl$/, '.meta.json'), 'utf8').then(JSON.parse).catch(() => null);
    f.sub = d?.agentType || f.sub || 'subagen';
    f.magang.jenis = f.sub.split(':').at(-1); f.magang.mentor = pembimbing(f.sub); f.magang.tugas = potong(d?.description) || f.magang.tugas || 'Bantu-bantu';
    if (d?.finished === true && f.magang.terakhir) f.magang.usai ||= f.magang.terakhir;
  }

  // Hanya membaca bagian yang baru ditambahkan sejak terakhir. Baris yang belum utuh disimpan dulu.
  async bacaBaru() {
    let berubah = false;
    for (const [jalur, f] of this.file) {
      const s = await stat(jalur).catch(() => null);
      if (!s) { this.file.delete(jalur); continue; }
      if (s.size < f.posisi) { f.posisi = 0; f.sisa = Buffer.alloc(0); }
      if (s.size === f.posisi) continue;
      const h = await open(jalur, 'r').catch(() => null);
      if (!h) continue; // satu berkas yang tidak boleh dibaca jangan menghentikan yang lain
      try {
        while (f.posisi < s.size) {
          const buf = Buffer.alloc(Math.min(POTONGAN, s.size - f.posisi));
          const { bytesRead } = await h.read(buf, 0, buf.length, f.posisi);
          if (!bytesRead) break;
          f.posisi += bytesRead;
          const isi = Buffer.concat([f.sisa, buf.subarray(0, bytesRead)]), akhir = isi.lastIndexOf(10);
          f.sisa = Buffer.from(isi.subarray(akhir + 1));
          if (akhir >= 0) for (const baris of isi.toString('utf8', 0, akhir).split('\n')) berubah = this.olah(baris, f.sub, f.magang) || berubah;
        }
      } catch { continue; } finally { await h.close(); }
    }
    return berubah;
  }

  // Dipanggil saat Claude Code sedang menampilkan permintaan izin. Hanya mencatat, tidak pernah menjawab.
  catatIzin(sesi, waktu = Date.now(), pesan = '') { this.izin.set(sesi, { waktu, pesan }); }

  // Tool mana yang sedang ditahan. Yang belum pernah mulai didahulukan; catatan hilang begitu tool jalan atau selesai.
  yangDitahan() {
    const hasil = [];
    for (const [sesi, n] of this.izin) {
      const calon = [...this.kerja.values()].filter(k => k.sesi === sesi && !k.nunggu && k.mulai <= n.waktu && !(k.selesai) && !(k.dimulai > n.waktu)).sort((a, b) => !!a.dimulai - !!b.dimulai || a.mulai - b.mulai);
      if (n.kerja ? calon.includes(n.kerja) : calon.length) { n.kerja ??= calon[0]; hasil.push({ id: n.kerja.id, teks: n.kerja.teks, tool: n.kerja.tool, sejak: n.waktu }); }
      else if (n.kerja || (this.sesi.get(sesi)?.terakhir ?? 0) > n.waktu) this.izin.delete(sesi);
      else hasil.push({ id: 'jarvis', teks: n.pesan || 'Ada izin yang nunggu di aplikasi Claude', tool: 'Belum ada', sejak: n.waktu });
    }
    return hasil;
  }

  olah(baris, sub, magang = null) {
    if (!/"type":\s*"(assistant|user|call-started)"/.test(baris)) return false;
    let o; try { o = JSON.parse(baris); } catch { return false; }
    if (o.type === 'call-started') { const k = this.kerja.get(o.toolUseId); if (k) k.dimulai = Date.parse(o.timestamp); return !!k; }
    if ((o.type !== 'assistant' && o.type !== 'user') || !o.message) return false;
    const waktu = Date.parse(o.timestamp); if (!waktu) return false;
    const isi = o.message.content, blok = Array.isArray(isi) ? isi : [];
    const s = this.sesi.get(o.sessionId) ?? { tanya: null, sejak: 0, terakhir: 0, giliran: 0, usai: 0, laporan: new Map() };
    this.sesi.set(o.sessionId, s); s.terakhir = Math.max(s.terakhir, waktu);
    if (magang) { magang.mulai ||= waktu; magang.terakhir = waktu; magang.usai = o.type === 'assistant' && o.message.stop_reason === 'end_turn' ? waktu : 0; }
    if (o.cwd) s.cwd = o.cwd;
    if (o.cwd) s.proyek = basename(o.cwd.replaceAll('\\', '/'));

    if (o.type === 'user') {
      let hasil = false;
      for (const b of blok) if (b.type === 'tool_result') { hasil = true; const k = this.kerja.get(b.tool_use_id); if (k) { k.selesai = waktu; k.gagal = !!b.is_error; } }
      if (!hasil && !sub && !o.isMeta) { s.tanya = null; if (!o.isCompactSummary) s.giliran = waktu; } // pesan baru dari pengguna menjawab pertanyaan sebelumnya
      return true;
    }
    let pelaku = null;
    for (const b of blok) if (b.type === 'tool_use' && !this.kerja.has(b.id)) {
      const k = { id: siapa(b.name, b.input, sub ?? ''), tool: b.name.replace(/^mcp__.*__/, ''), teks: kalimat(b.name, b.input), mulai: waktu, selesai: null, nunggu: MENUNGGU.has(b.name), sesi: o.sessionId, sub: !!sub, magang: magang?.id, file: fileDari(b.name, b.input), proyek: s.proyek };
      this.kerja.set(b.id, k); pelaku = k.id;
    }
    if (!sub && o.message.stop_reason === 'end_turn') {
      const teks = blok.filter(b => b.type === 'text').at(-1)?.text;
      if (teks) { s.tanya = pertanyaanAkhir(teks); s.sejak = s.usai = waktu; 
        // jawaban yang sama bisa tercatat ulang saat sesi dilanjutkan, jadi kuncinya isi pembukanya
        const ringkas = pembuka(teks), lama = s.laporan.get(ringkas);
        if (!lama) s.laporan.set(ringkas, { ringkas, waktu, mulai: s.giliran, tautan: tautanFile(teks, s.cwd) });
      }
    }
    // satu pesan tercatat di beberapa baris dengan angka token yang sama, jadi dihitung per id pesan
    const jumlah = o.message.usage?.output_tokens;
    if (jumlah && o.message.id) {
      const t = this.token.get(o.message.id) ?? { id: null, jumlah: 0, waktu };
      t.jumlah = Math.max(t.jumlah, jumlah); t.id = pelaku ?? t.id; this.token.set(o.message.id, t);
    }
    return true;
  }

  keadaan(kini = Date.now()) {
    const awalHari = new Date(kini).setHours(0, 0, 0, 0), awalJejak = kini - LANGKAH * JUMLAH_LANGKAH;
    for (const [k, v] of this.kerja) if (v.mulai < Math.min(awalHari, awalJejak)) this.kerja.delete(k);
    for (const [k, v] of this.token) if (v.waktu < awalHari) this.token.delete(k);
    const semua = [...this.kerja.values()];
    const tanya = [...this.sesi.values()].filter(s => s.tanya && kini - s.sejak < MASIH_HANGAT).sort((a, b) => b.sejak - a.sejak)[0];

    const ditahan = this.yangDitahan().filter(d => kini - d.sejak < 12 * 60 * MENIT);

    // satu langkah untuk riwayat di kartu
    const langkah = k => ({ teks: k.teks, oleh: k.id, mulai: k.mulai, selesai: k.selesai, gagal: !!k.gagal });
    const rinci = (o, punya) => {
      const hariIni = punya.filter(k => k.mulai >= awalHari), kini1 = o.status === 'kerja' || o.status === 'nunggu' ? punya.findLast(k => !k.selesai) ?? punya.at(-1) : punya.at(-1);
      const f = punya.findLast(k => k.file.length)?.file.at(-1);
      Object.assign(o, {
        menit: new Set(hariIni.map(k => Math.floor(k.mulai / MENIT))).size, langkah: hariIni.length, gagal: hariIni.filter(k => k.gagal).length,
        token: Math.round([...this.token.values()].reduce((n, t) => n + ((t.id ?? 'jarvis') === o.id ? t.jumlah : 0), 0) / 1000),
        mulai: kini1?.mulai ?? null, berjalan: !!kini1 && !kini1.selesai, proyek: kini1?.proyek ?? null,
        file: f ? { ...pisahAlamat(f.jalur), jalur: f.jalur, aksi: f.aksi } : null, riwayat: punya.slice(-6).reverse().map(langkah),
        jejak: Array.from({ length: JUMLAH_LANGKAH }, (_, i) => {
          const a = awalJejak + i * LANGKAH, dalam = punya.filter(k => k.mulai > a && k.mulai <= a + LANGKAH);
          return dalam.some(k => k.nunggu) ? 'nunggu' : dalam.length ? 'kerja' : 'diam';
        }),
      });
      return o;
    };

    const orang = ORANG.map(id => {
      const punya = semua.filter(k => k.id === id).sort((a, b) => a.mulai - b.mulai), akhir = punya.at(-1);
      const hidup = k => !k.selesai && kini - (this.sesi.get(k.sesi)?.terakhir ?? 0) < MASIH_HANGAT;
      const jalan = punya.findLast(hidup);
      const o = { id, status: 'diam', tugas: 'Belum ada kerjaan', tool: 'Belum ada', tanya: null, jenis: null, kandas: null };
      const jatuh = punya.findLast(k => k.gagal && kini - k.selesai < BARU_GAGAL); if (jatuh) o.kandas = { teks: jatuh.teks, waktu: jatuh.selesai };
      const izin = ditahan.find(d => d.id === id);
      if (izin) Object.assign(o, { status: 'nunggu', jenis: 'izin', tugas: izin.teks, tanya: izin.teks, tool: izin.tool });
      else if (jalan?.nunggu) Object.assign(o, { status: 'nunggu', tugas: jalan.teks, tanya: jalan.teks, tool: jalan.tool });
      else if (jalan || (akhir && kini - (akhir.selesai ?? akhir.mulai) < MASIH_KERJA)) Object.assign(o, { status: 'kerja', tugas: (jalan ?? akhir).teks, tool: (jalan ?? akhir).tool });
      else if (akhir) Object.assign(o, { status: kini - (akhir.selesai ?? akhir.mulai) < MASIH_HANGAT ? 'selesai' : 'diam', tugas: `Terakhir: ${akhir.teks}`, tool: akhir.tool });

      return rinci(o, punya);
    });
    const laporan = this.laporan(kini);
    return { orang: [this.jarvis(kini, semua, tanya, ditahan, rinci), ...orang], magang: this.magang(kini, semua), obrolan: this.obrolan(kini, semua, ditahan, laporan), laporan, adaSesi: this.file.size > 0 };
  }

  // Subagen yang benar-benar sedang jalan: masing-masing satu anak magang di samping pembimbingnya
  magang(kini, semua) {
    const sibuk = new Set(semua.filter(k => k.magang && !k.selesai).map(k => k.magang));
    return [...this.file.values()].map(f => f.magang).filter(m => m?.mulai && !m.usai && kini - m.terakhir < (sibuk.has(m.id) ? MAGANG_LAMA : MAGANG_HILANG)).sort((a, b) => a.mulai - b.mulai).slice(0, 4).map(m => {
      const punya = semua.filter(k => k.magang === m.id), akhir = punya.at(-1);
      return { id: m.id, jenis: m.jenis, mentor: m.mentor, status: 'kerja', tugas: m.tugas, mulai: m.mulai, berjalan: true, proyek: akhir?.proyek ?? null, langkah: punya.length, gagal: punya.filter(k => k.gagal).length,
        riwayat: punya.slice(-6).reverse().map(k => ({ teks: k.teks, oleh: k.id, mulai: k.mulai, selesai: k.selesai, gagal: !!k.gagal })) };
    });
  }

  // Obrolan kantor: ringkasan dari langkah yang tercatat, ditulis ulang sebagai siapa bilang apa ke siapa
  obrolan(kini, semua, ditahan, laporan) {
    const hasil = [], tulis = (waktu, dari, ke, teks, jenis = 'biasa') => { if (waktu && kini - waktu < OBROLAN) hasil.push({ waktu, dari, ke, teks: potong(teks, 120), jenis }); };
    const terakhir = new Map();
    for (const k of semua.filter(k => !k.sub && k.tool !== 'Agent').sort((a, b) => a.mulai - b.mulai)) {
      if (terakhir.get(k.sesi) !== k.id) tulis(k.mulai, 'jarvis', k.id, k.teks); // hanya saat kerjaannya pindah orang
      terakhir.set(k.sesi, k.id);
      if (k.nunggu) tulis(k.mulai, k.id, 'restu', k.teks, 'tanya');
    }
    for (const k of semua) if (k.gagal) tulis(k.selesai, k.id, 'jarvis', `Gagal: ${k.teks}`, 'gagal');
    for (const { magang: m } of this.file.values()) if (m?.mulai) { tulis(m.mulai, 'jarvis', m.mentor, `Titip anak magang: ${m.tugas}`, 'magang'); if (m.usai) tulis(m.usai, m.mentor, 'jarvis', `Anak magang beres: ${m.tugas}`, 'magang'); }
    for (const d of ditahan) tulis(d.sejak, d.id, 'restu', `Minta izin: ${d.teks}`, 'tanya');
    for (const l of laporan) tulis(l.waktu, 'jarvis', 'restu', l.ringkas, 'hasil');
    return hasil.sort((a, b) => b.waktu - a.waktu).slice(0, 12);
  }

  // Jarvis = sesi utama yang membagi tugas ke yang lain. Pertanyaan di akhir jawaban datang dari dia.
  jarvis(kini, semua, tanya, ditahan, rinci) {
    const o = { id: 'jarvis', status: 'diam', tugas: 'Belum ada perintah', tool: 'Belum ada', tanya: null, jenis: null };
    const utama = semua.filter(k => !k.sub).sort((a, b) => a.mulai - b.mulai), akhir = utama.at(-1);
    const sesi = [...this.sesi.values()].sort((a, b) => b.terakhir - a.terakhir)[0];
    const izin = ditahan.find(d => d.id === 'jarvis');
    if (izin) Object.assign(o, { status: 'nunggu', jenis: 'izin', tugas: izin.teks, tanya: izin.teks });
    else if (sesi && sesi.giliran > sesi.usai && kini - sesi.terakhir < 10 * MENIT) {
      const jalan = utama.findLast(k => !k.selesai && this.sesi.get(k.sesi) === sesi);
      Object.assign(o, { status: 'kerja', tugas: jalan ? `Bareng ${this.nama[jalan.id] ?? besar(jalan.id)}: ${jalan.teks}` : 'Mikir langkah berikutnya', tool: jalan?.tool ?? 'Belum ada' });
    } else if (tanya) Object.assign(o, { status: 'nunggu', tugas: tanya.tanya, tanya: tanya.tanya });
    else if (akhir) Object.assign(o, { status: kini - (sesi?.usai || akhir.mulai) < MASIH_HANGAT ? 'selesai' : 'diam', tugas: 'Jawaban terakhir sudah dikirim', tool: akhir.tool });
    return rinci(o, utama);
  }

  // Hasil tiap giliran: apa jawabannya, file mana yang jadi, dan ada di folder mana
  laporan(kini) {
    const semua = [...this.kerja.values()], hasil = [];
    for (const [id, s] of this.sesi) for (const [kunci, l] of s.laporan) {
      if (kini - l.waktu > 24 * 60 * MENIT) { s.laporan.delete(kunci); continue; }
      hasil.push({ ...l, kunci, id, proyek: s.proyek ?? 'sesi' });
    }
    // sesi yang dilanjutkan menyalin riwayat lama ke berkas baru: jawaban yang sama cukup dilaporkan sekali, dari sesi aslinya
    const langkahDi = l => semua.filter(k => k.sesi === l.id && k.mulai >= l.mulai && k.mulai <= l.waktu).length, unik = new Map();
    for (const l of hasil) { const x = unik.get(l.ringkas); if (!x || langkahDi(l) > langkahDi(x)) unik.set(l.ringkas, l); }
    return [...unik.values()].sort((a, b) => b.waktu - a.waktu).slice(0, 4).map(({ id, tautan, ...l }) => {
      const dalam = semua.filter(k => k.sesi === id && k.mulai >= l.mulai && k.mulai <= l.waktu), file = new Map();
      for (const k of dalam) if (!k.gagal) for (const f of k.file) {
        if (f.aksi === 'dibaca') continue;
        const kunciFile = f.jalur.toLowerCase(), x = file.get(kunciFile) ?? { ...pisahAlamat(f.jalur), jalur: f.jalur, aksi: f.aksi, kali: 0, baris: 0, oleh: k.id };
        if (f.aksi !== 'dikirim') { x.kali++; x.baris += f.baris; x.aksi = x.aksi === 'dikirim' ? f.aksi : x.aksi; x.oleh = k.id; }
        file.set(kunciFile, x);
      }
      for (const f of tautan) if (!file.has(f.jalur.toLowerCase())) file.set(f.jalur.toLowerCase(), { ...pisahAlamat(f.jalur), jalur: f.jalur, aksi: 'hasil', kali: 0, baris: 0, oleh: 'jarvis' });
      return { ...l, langkah: dalam.length, gagal: dalam.filter(k => k.gagal).length, jumlahFile: file.size, file: [...file.values()].slice(0, 12) };
    });
  }
}
