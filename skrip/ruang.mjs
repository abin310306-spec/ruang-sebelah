#!/usr/bin/env node
// Perintah Ruang Sebelah: buka, tutup, status, atur. Dipanggil oleh skill, bisa juga dari terminal.
import { spawn } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { BERKAS, ORANG, bacaPengaturan, simpanPengaturan } from '../server/atur.js';

const PORT = Number(process.env.RUANG_PORT) || 4321, ALAMAT = `http://127.0.0.1:${PORT}`;
const VERSI = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8')).version;
const [besar, kecil] = process.versions.node.split('.').map(Number);
if (besar < 18 || (besar === 18 && kecil < 17)) { console.error(`Ruang Sebelah butuh Node.js 18.17 ke atas, yang terpasang ${process.versions.node}.`); process.exit(1); }
const tidur = ms => new Promise(r => setTimeout(r, ms));
const [perintah = 'buka', ...sisa] = process.argv.slice(2);

// null = tidak ada apa-apa di port ini, false = dipakai aplikasi lain
async function sehat() {
  try {
    const r = await fetch(ALAMAT + '/sehat', { signal: AbortSignal.timeout(1500) });
    const d = await r.json().catch(() => null);
    return d?.aplikasi === 'ruang-sebelah' ? d : false;
  } catch (e) { return e.name === 'TimeoutError' ? false : null; }
}
async function tutup() {
  const s = await sehat();
  if (!s) return s;
  await fetch(ALAMAT + '/tutup', { method: 'POST', headers: { 'content-type': 'application/json' }, signal: AbortSignal.timeout(3000) }).catch(() => {});
  for (let i = 0; i < 20 && await sehat(); i++) await tidur(150);
  if (await sehat()) { console.error('Server tidak mau berhenti.'); process.exit(1); }
  return s;
}
function bukaPeramban(url) {
  const [p, a] = process.platform === 'win32' ? ['cmd', ['/c', 'start', '', url]] : process.platform === 'darwin' ? ['open', [url]] : ['xdg-open', [url]];
  const anak = spawn(p, a, { detached: true, stdio: 'ignore', windowsHide: true }); anak.on('error', () => {}); anak.unref();
}
async function buka() {
  let s = await sehat();
  if (s && s.versi !== VERSI) { await tutup(); s = await sehat(); } // plugin baru diperbarui: ganti server lama
  if (s === false) { console.error(`Port ${PORT} sedang dipakai aplikasi lain. Tutup dulu aplikasi itu, lalu coba lagi.`); process.exit(1); }
  if (!s) {
    // berjalan sendiri di latar, jadi tetap hidup setelah sesi Claude ditutup
    spawn(process.execPath, [fileURLToPath(new URL('../server/index.js', import.meta.url))], { cwd: homedir(), detached: true, stdio: 'ignore', windowsHide: true }).unref();
    for (let i = 0; i < 40 && !s; i++) { await tidur(150); s = await sehat(); }
    if (!s) { console.error('Server tidak mau menyala. Jalankan "node server/index.js" di folder plugin untuk melihat sebabnya.'); process.exit(1); }
  }
  const url = `${ALAMAT}/${sisa.includes('simulasi') ? '?simulasi' : ''}`;
  if (!sisa.includes('--tanpa-peramban')) bukaPeramban(url);
  console.log(`Kantor sudah buka: ${url}`);
}
async function atur() {
  const [kunci, ...isi] = sisa, nilai = isi.join(' ').trim();
  if (!kunci) { const d = await bacaPengaturan(); console.log(JSON.stringify({ berkas: BERKAS, orang: ORANG, ...d }, null, 2)); return; }
  if (!['judul', 'alamatHP', ...ORANG].includes(kunci)) { console.error(`Tidak kenal "${kunci}". Pilihan: judul, alamatHP, ${ORANG.join(', ')}.`); process.exit(1); }
  const d = await simpanPengaturan(d => { if (ORANG.includes(kunci)) d.nama[kunci] = nilai; else d[kunci] = nilai; });
  const jadi = ORANG.includes(kunci) ? d.nama[kunci] : d[kunci];
  if (nilai && !jadi) { console.error(`Nilai untuk ${kunci} tidak bisa dipakai.`); process.exit(1); }
  console.log(jadi ? `${kunci} sekarang "${jadi}". Muat ulang halaman kantornya.` : `${kunci} kembali ke bawaan.`);
}

if (perintah === 'buka') await buka();
else if (perintah === 'tutup') { const s = await tutup(); console.log(s ? 'Kantor sudah tutup.' : 'Kantor memang sedang tutup.'); }
else if (perintah === 'status') { const s = await sehat(); console.log(s ? `Buka di ${ALAMAT} (versi ${s.versi})` : s === false ? `Port ${PORT} dipakai aplikasi lain.` : 'Tutup.'); }
else if (perintah === 'atur') await atur();
else { console.error('Pakai: ruang.mjs buka [simulasi] | tutup | status | atur [kunci] [nilai]'); process.exit(1); }
