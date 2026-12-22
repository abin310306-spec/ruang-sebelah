import assert from 'node:assert/strict';
import { appendFile, mkdir, mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { pembuka, pertanyaanAkhir, siapa, tautanFile } from './peran.js';
import { Pembaca } from './sesi.js';
import { saring } from './atur.js';

const kini = new Date().setHours(12, 0, 0, 0);
const jam = detik => new Date(kini + detik * 1000).toISOString();
const baris = o => JSON.stringify({ sessionId: 's1', ...o }) + '\n';
const pakai = (id, name, input, detik, pesan = 'm' + id) => baris({ type: 'assistant', timestamp: jam(detik), message: { id: pesan, stop_reason: 'tool_use', usage: { output_tokens: 2000 }, content: [{ type: 'tool_use', id, name, input }] } });
const hasil = (id, detik) => baris({ type: 'user', timestamp: jam(detik), message: { content: [{ type: 'tool_result', tool_use_id: id, content: 'RAHASIA' }] } });
const bicara = (text, detik) => baris({ type: 'assistant', timestamp: jam(detik), message: { id: 'akhir' + detik, stop_reason: 'end_turn', usage: { output_tokens: 10 }, content: [{ type: 'text', text }] } });
const orang = (p, id) => p.keadaan(kini).orang.find(o => o.id === id);

async function siapkan(isi) {
  const folder = await mkdtemp(join(tmpdir(), 'ruang-')); await mkdir(join(folder, 'proyek'));
  const file = join(folder, 'proyek', 's1.jsonl'); await writeFile(file, isi);
  const p = new Pembaca(folder); await p.cariFile(); await p.bacaBaru(); return { p, file, folder };
}

test('kerjaan dibagi ke orang yang tepat', () => {
  assert.equal(siapa('Edit', { file_path: 'C:\\a\\kantor.js' }), 'karya');
  assert.equal(siapa('Write', { file_path: '/a/README.md' }), 'sastra');
  assert.equal(siapa('Edit', { file_path: '/a/style.css' }), 'rupa');
  assert.equal(siapa('Grep', {}), 'lana');
  assert.equal(siapa('mcp__Claude_Browser__computer', {}), 'titi');
  assert.equal(siapa('Bash', { description: 'Run tests', command: 'npm t' }), 'titi');
  assert.equal(siapa('Read', {}, 'Plan'), 'arsi');
});

test('tool yang jalan = kerja, sudah lama = selesai, sangat lama = diam', async () => {
  const { p } = await siapkan(pakai('a', 'Edit', { file_path: 'x.js' }, -5) + pakai('b', 'Read', { file_path: 'y.js' }, -600) + hasil('b', -599) + pakai('c', 'Write', { file_path: 'z.md' }, -4000) + hasil('c', -3999));
  assert.equal(orang(p, 'karya').status, 'kerja'); assert.equal(orang(p, 'karya').tugas, 'Mengedit x.js');
  assert.equal(orang(p, 'lana').status, 'selesai'); assert.equal(orang(p, 'sastra').status, 'diam');
});

test('pertanyaan membuat Jarvis menunggu sampai dijawab', async () => {
  const { p, file } = await siapkan(bicara('Beres.\n\nMau **dilanjut**?', -20));
  assert.equal(orang(p, 'jarvis').status, 'nunggu'); assert.equal(orang(p, 'jarvis').tanya, 'Mau dilanjut?');
  await appendFile(file, baris({ type: 'user', timestamp: jam(-5), message: { content: 'gas' } })); await p.bacaBaru();
  assert.equal(orang(p, 'jarvis').status, 'kerja');
  assert.equal(pertanyaanAkhir('Mau?\nOke, selesai.'), null);
});

test('baris yang belum utuh ditunggu, token pesan yang sama tidak dihitung dobel', async () => {
  const b = pakai('a', 'Edit', { file_path: 'é.js' }, -5, 'm1');
  const { p, file } = await siapkan(b.slice(0, 60));
  assert.equal(orang(p, 'karya').status, 'diam');
  await appendFile(file, b.slice(60) + pakai('a2', 'Edit', { file_path: 'q.js' }, -4, 'm1')); await p.bacaBaru();
  assert.equal(orang(p, 'karya').status, 'kerja'); assert.equal(orang(p, 'karya').token, 2);
});

test('isi hasil tool tidak pernah ikut keluar', async () => {
  const { p } = await siapkan(pakai('a', 'Bash', { description: 'Daftar file', command: 'cat SANDI' }, -5) + hasil('a', -4));
  assert.doesNotMatch(JSON.stringify(p.keadaan(kini)), /RAHASIA|SANDI/);
});

test('izin yang ditahan menunggu sampai tool jalan', async () => {
  const { p, file } = await siapkan(pakai('a', 'Bash', { description: 'Hapus file lama', command: 'rm x' }, -20));
  assert.equal(orang(p, 'karya').status, 'kerja');
  p.catatIzin('s1', kini - 10e3);
  assert.equal(orang(p, 'karya').status, 'nunggu'); assert.equal(orang(p, 'karya').jenis, 'izin'); assert.equal(orang(p, 'karya').tanya, 'Hapus file lama');
  await appendFile(file, baris({ type: 'call-started', toolUseId: 'a', timestamp: jam(-2) })); await p.bacaBaru();
  assert.equal(orang(p, 'karya').status, 'kerja'); assert.equal(p.izin.size, 0);
});

test('izin yang ditolak juga berhenti menunggu', async () => {
  const { p, file } = await siapkan(pakai('a', 'Bash', { description: 'Hapus file lama' }, -20));
  p.catatIzin('s1', kini - 10e3); assert.equal(orang(p, 'karya').status, 'nunggu');
  await appendFile(file, hasil('a', -1)); await p.bacaBaru();
  assert.notEqual(orang(p, 'karya').status, 'nunggu');
});

const AKAR = process.platform === 'win32' ? 'C:/proyek/kafe' : '/proyek/kafe';
test('laporan Restu berisi file dari giliran itu saja, tanpa isinya', async () => {
  const tanya = detik => baris({ type: 'user', cwd: AKAR, timestamp: jam(detik), message: { content: 'tolong' } });
  const { p } = await siapkan(tanya(-90) + pakai('l', 'Write', { file_path: AKAR + '/lama.js', content: 'x' }, -80) + hasil('l', -79) + bicara('Lama.', -70)
    + tanya(-60) + pakai('a', 'Write', { file_path: join(AKAR, 'menu.html'), content: 'SANDI\nb\nc\n' }, -50) + hasil('a', -49) + pakai('b', 'Edit', { file_path: AKAR + '/menu.html', new_string: 'q' }, -40) + hasil('b', -39) + pakai('c', 'Read', { file_path: 'C:/x.md' }, -30) + hasil('c', -29)
    + bicara('**Menunya** jadi, cek [menu](a.html).\n\nRincian lain.', -20));
  const { laporan } = p.keadaan(kini);
  assert.equal(laporan.length, 2); assert.equal(laporan[0].ringkas, 'Menunya jadi, cek menu.'); assert.equal(laporan[0].proyek, 'kafe'); assert.equal(laporan[0].langkah, 3);
  assert.deepEqual(laporan[0].file.map(f => [f.nama, f.folder, f.kali, f.baris, f.oleh]), [['menu.html', AKAR, 2, 4, 'rupa'], ['a.html', AKAR, 0, 0, 'jarvis']]);
  assert.deepEqual(laporan[1].file.map(f => f.nama), ['lama.js']);
  assert.doesNotMatch(JSON.stringify(p.keadaan(kini)), /SANDI|RAHASIA/);
});

test('riwayat mencatat langkah terbaru dan yang gagal', async () => {
  const { p } = await siapkan(pakai('a', 'Edit', { file_path: 'x.js' }, -20) + hasil('a', -19) + pakai('b', 'Edit', { file_path: 'y.js' }, -9)
    + baris({ type: 'user', timestamp: jam(-5), message: { content: [{ type: 'tool_result', tool_use_id: 'b', is_error: true, content: 'RAHASIA' }] } }));
  const k = orang(p, 'karya');
  assert.deepEqual(k.riwayat.map(r => [r.teks, r.gagal]), [['Mengedit y.js', true], ['Mengedit x.js', false]]);
  assert.equal(k.gagal, 1); assert.equal(k.langkah, 2); assert.equal(k.file.nama, 'y.js');
});

test('jawaban yang tersalin ke sesi lanjutan hanya dilaporkan sekali', async () => {
  const isi = baris({ type: 'user', timestamp: jam(-60), message: { content: 'tolong' } }) + pakai('a', 'Edit', { file_path: 'C:/p/x.js' }, -50) + hasil('a', -49) + bicara('Beres.', -40);
  const { p, folder } = await siapkan(isi);
  await writeFile(join(folder, 'proyek', 's2.jsonl'), isi.replaceAll('"sessionId":"s1"', '"sessionId":"s2"')); await p.cariFile(); await p.bacaBaru();
  assert.equal(p.sesi.size, 2);
  const { laporan } = p.keadaan(kini);
  assert.equal(laporan.length, 1); assert.deepEqual(laporan[0].file.map(f => f.nama), ['x.js']);
});

test('pengaturan disaring: nama kepanjangan dipotong, kunci dan alamat asing dibuang', () => {
  const d = saring({ judul: '  Kantor\nBudi ', nama: { karya: 'B'.repeat(40), hantu: 'x', rupa: '   ', lana: 7 }, alamatHP: 'jahat.com' });
  assert.deepEqual(d, { judul: 'Kantor Budi', nama: { karya: 'B'.repeat(14) } });
  assert.equal(saring({ alamatHP: 'laptop.abc.ts.net:8443' }).alamatHP, 'laptop.abc.ts.net:8443');
  assert.equal(saring({ alamatHP: 'laptop.abc.ts.net.jahat.com' }).alamatHP, undefined);
  assert.deepEqual(saring(null), { nama: {} });
});

test('blok kode di jawaban tidak pernah ikut ke laporan atau pertanyaan', () => {
  const p = '```', kasus = [`Isi .env:\n${p}\nKUNCI=RAHASIA\n${p}`, `Isi .env:\n\n${p}sh\nA=1\n\nKUNCI=RAHASIA\n${p}\n\nBeres.`, `Isi:\n~~~\n\nRAHASIA`, `- isi:\n  ${p}\n  RAHASIA\n  ${p}`, `> ${p}\n> RAHASIA\n> ${p}`, `1. ${p}\nRAHASIA\n${p}`, `${p}${'`'}\n${p}\nRAHASIA\n${p}${'`'}`];
  kasus.push(`Isi:\n\n    RAHASIA`, `Isi:\n${p}diff\n- ${p}\n\nRAHASIA\n${p}`, `<pre>\n\nRAHASIA</pre>\n\nBeres.`, `1) ${p}\nRAHASIA\n${p}`, `Isi:\r\n${p}\r\nRAHASIA\r\n${p}`, `Isi:\n\n>     RAHASIA`);
  assert.equal(pertanyaanAkhir('Ini:\n\n    RAHASIA?'), null); assert.deepEqual(tautanFile(`${p}\n[a](RAHASIA.env)\n${p}\n[b](jadi.md)`, '/x').length, 1);
  for (const t of kasus) assert.doesNotMatch(pembuka(t), /RAHASIA/, t);
  assert.equal(pembuka(kasus[1]), 'Isi .env: Beres.');
  assert.equal(pertanyaanAkhir(`Ini:\n${p}\nRAHASIA?`), null);
  assert.equal(pembuka('Halo.\n\nLanjut.'), 'Halo.');
});

test('berkas sesi yang tidak bisa dibuka tidak menghentikan yang lain', async () => {
  const { p, folder } = await siapkan(pakai('a', 'Edit', { file_path: 'x.js' }, -10));
  await mkdir(join(folder, 'proyek', 'rusak.jsonl')); // folder bernama .jsonl: stat berhasil, membacanya gagal
  p.file.clear(); await p.cariFile(); await p.bacaBaru().catch(() => assert.fail('pembacaan berhenti'));
});

test('subagen yang jalan jadi anak magang, lalu pulang setelah selesai', async () => {
  const { p, folder } = await siapkan(pakai('a', 'Agent', { description: 'Cek tombol', prompt: 'RAHASIA' }, -60));
  const sub = join(folder, 'proyek', 's1', 'subagents'), jalur = join(sub, 'agent-x1.jsonl'), meta = join(sub, 'agent-x1.meta.json'); await mkdir(sub, { recursive: true });
  await writeFile(meta, JSON.stringify({ agentType: 'tim:code-reviewer', description: 'Cek tombol', finished: false }));
  await writeFile(jalur, baris({ type: 'user', timestamp: jam(-50), message: { content: 'RAHASIA' } }) + pakai('b', 'Read', { file_path: 'x.js' }, -40)); await p.cariFile(); await p.bacaBaru();
  const k = p.keadaan(kini); assert.equal(k.magang.length, 1);
  assert.deepEqual([k.magang[0].mentor, k.magang[0].jenis, k.magang[0].tugas, k.magang[0].riwayat[0].teks], ['titi', 'code-reviewer', 'Cek tombol', 'Membaca x.js']);
  assert.equal(p.keadaan(kini + 16 * 60e3).magang.length, 1); // alatnya masih jalan
  assert.equal(p.keadaan(kini + 61 * 60e3).magang.length, 0); // hilang tanpa kabar
  assert.ok(k.obrolan.some(o => o.ke === 'titi' && /Titip anak magang: Cek tombol/.test(o.teks))); assert.doesNotMatch(JSON.stringify(k), /RAHASIA/);
  await appendFile(jalur, bicara('Beres, isi rahasia.', -5)); await p.bacaBaru();
  const s = p.keadaan(kini); assert.equal(s.magang.length, 0); assert.ok(s.obrolan.some(o => o.dari === 'titi' && /beres/.test(o.teks))); assert.doesNotMatch(JSON.stringify(s), /isi rahasia/);
});

test('subagen yang ditandai selesai di keterangannya juga pulang', async () => {
  const { p, folder } = await siapkan(pakai('a', 'Edit', { file_path: 'x.js' }, -60));
  const sub = join(folder, 'proyek', 's1', 'subagents'), meta = join(sub, 'agent-x2.meta.json'); await mkdir(sub, { recursive: true });
  await writeFile(join(sub, 'agent-x2.jsonl'), pakai('b', 'Edit', { file_path: 'y.js' }, -40)); await p.cariFile(); await p.bacaBaru();
  assert.equal(p.keadaan(kini).magang[0].mentor, 'karya');
  await writeFile(meta, JSON.stringify({ agentType: 'general-purpose', description: 'Bikin y', finished: true })); await p.cariFile();
  assert.equal(p.keadaan(kini).magang.length, 0);
});

test('obrolan hanya mencatat saat kerjaan pindah orang, dan langkah yang gagal', async () => {
  const gagal = baris({ type: 'user', timestamp: jam(-28), message: { content: [{ type: 'tool_result', tool_use_id: 'c', is_error: true, content: 'RAHASIA' }] } });
  const { p } = await siapkan(pakai('a', 'Edit', { file_path: 'a.js' }, -40) + pakai('b', 'Edit', { file_path: 'b.js' }, -35) + pakai('c', 'Grep', {}, -30) + gagal);
  assert.deepEqual(orang(p, 'lana').kandas, { teks: 'Mencari di dalam proyek', waktu: kini - 28e3 }); assert.equal(orang(p, 'karya').kandas, null);
  assert.equal(p.keadaan(kini + 11 * 60e3).orang.find(o => o.id === 'lana').kandas, null);
  assert.deepEqual(p.keadaan(kini).obrolan.map(o => `${o.dari}>${o.ke} ${o.teks}`), ['lana>jarvis Gagal: Mencari di dalam proyek', 'jarvis>lana Mencari di dalam proyek', 'jarvis>karya Mengedit a.js']);
});
