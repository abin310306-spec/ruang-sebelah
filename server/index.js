// Server lokal Ruang Sebelah. Hanya mendengarkan di laptop ini; HP masuk lewat jalur Tailscale yang alamatnya diatur sendiri.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { bacaPengaturan } from './atur.js';
import { Pembaca } from './sesi.js';

const PORT = Number(process.env.RUANG_PORT) || 4321;
const HALAMAN = fileURLToPath(new URL('../web/index.html', import.meta.url));
const pembaca = new Pembaca(process.env.RUANG_SESI || join(process.env.CLAUDE_CONFIG_DIR || join(homedir(), '.claude'), 'projects'));
const VERSI = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8')).version;
let atur = await bacaPengaturan(); pembaca.nama = atur.nama;
const penonton = new Set();
let terakhir = '';

const server = createServer(async (req, res) => {
  // Tolak alamat selain localhost, supaya situs lain tidak bisa mengintip lewat DNS yang dibelokkan
  const host = req.headers.host ?? '', lewatPerantara = !!req.headers['x-forwarded-for'], dariHP = !!atur.alamatHP && host === atur.alamatHP;
  if (lewatPerantara && !dariHP) { res.writeHead(403).end(); return; } // Tailscale meneruskan Host apa adanya, jadi tamu tidak boleh mengaku sebagai localhost
  if (!dariHP && !/^(127\.0\.0\.1|localhost)(:\d+)?$/.test(host)) { res.writeHead(403).end(); return; }
  if (dariHP && req.method !== 'GET') { res.writeHead(405).end(); return; } // dari HP hanya bisa melihat
  const jalur = req.url.split('?')[0];
  // Halaman web tidak bisa mengirim POST ke sini: peramban selalu menyertakan Origin.
  if (req.method === 'POST' && (req.headers.origin || !/^application\/json/.test(req.headers['content-type'] ?? ''))) { res.writeHead(403).end(); return; }
  if (req.method === 'POST' && jalur === '/tutup') { res.writeHead(200).end(() => process.exit(0)); return; } // server menutup dirinya sendiri, jadi tidak ada proses lain yang bisa salah dimatikan
  // Hook Notification dari Claude Code
  if (req.method === 'POST' && jalur === '/izin') {
    let isi = '';
    try { for await (const b of req) { isi += b; if (isi.length > 65536) { res.writeHead(413).end(); return; } } } catch { return; } // pengirim putus di tengah jalan
    let d; try { d = JSON.parse(isi); } catch { res.writeHead(400).end(); return; }
    if (d?.notification_type === 'permission_prompt' && typeof d.session_id === 'string') { pembaca.catatIzin(d.session_id, Date.now(), typeof d.message === 'string' ? d.message.slice(0, 90) : ''); siarkan(); }
    res.writeHead(200).end(); return; // balasan kosong: tidak menyetujui dan tidak menolak apa pun
  }
  if (req.method !== 'GET') { res.writeHead(405).end(); return; }
  if (jalur === '/') {
    atur = await bacaPengaturan(); pembaca.nama = atur.nama; // ganti nama cukup dengan memuat ulang halaman
    const isi = await readFile(HALAMAN, 'utf8').catch(() => null);
    if (!isi) { res.writeHead(500, { 'content-type': 'text/plain; charset=utf-8' }).end('Halaman belum dibangun. Jalankan: npm run build'); return; }
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-frame-options': 'SAMEORIGIN' }).end(isi.replace('<!--PENGATURAN-->', () => `<script>RUANG=${JSON.stringify({ judul: atur.judul, nama: atur.nama }).replaceAll('<', '\\u003c')}</script>`));
  } else if (jalur === '/sehat' && !dariHP) { // dipakai skrip/ruang.mjs untuk mengenali server ini
    res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({ aplikasi: 'ruang-sebelah', versi: VERSI }));
  } else if (jalur === '/aliran') {
    res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store', connection: 'keep-alive' });
    res.write(`retry: 3000\n\n${terakhir ? `data: ${terakhir}\n\n` : ''}`);
    penonton.add(res); req.on('close', () => penonton.delete(res));
  } else res.writeHead(404).end();
});

function siarkan() {
  const baru = JSON.stringify(pembaca.keadaan());
  if (baru === terakhir) return;
  terakhir = baru;
  for (const p of penonton) p.write(`data: ${baru}\n\n`);
}
setInterval(() => { for (const p of penonton) p.write('event: denyut\ndata: 1\n\n'); }, 10000); // supaya halaman tahu sambungannya masih hidup
let putaran = 0;
async function detak() {
  try {
    if (putaran++ % 5 === 0) await pembaca.cariFile();
    await pembaca.bacaBaru(); siarkan();
  } catch (e) { console.error('Gagal membaca sesi:', e.message); }
  setTimeout(detak, 1000);
}
server.on('error', e => { console.error(e.code === 'EADDRINUSE' ? `Port ${PORT} sedang dipakai. Tutup dulu yang memakainya.` : e.message); process.exit(1); });
server.listen(PORT, '127.0.0.1', () => { console.log(`Ruang Sebelah: http://127.0.0.1:${PORT}`); detak(); });
