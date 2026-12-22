// Pengaturan pemilik kantor: judul, nama orang, dan alamat Tailscale untuk HP. Disimpan di luar folder plugin supaya tidak hilang saat diperbarui.
import { readFile, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';

export const BERKAS = process.env.RUANG_ATUR || join(homedir(), '.ruang-sebelah.json');
export const ORANG = ['jarvis', 'karya', 'arsi', 'rupa', 'lana', 'titi', 'sastra', 'restu', 'pemilik'];
const rapikan = (s, n) => (typeof s === 'string' ? [...s.replace(/[\p{C}\s]+/gu, ' ').trim()].slice(0, n).join('').trim() : '');

export function saring(d) {
  const hasil = { nama: {} };
  if (rapikan(d?.judul, 24)) hasil.judul = rapikan(d.judul, 24);
  for (const id of ORANG) { const n = rapikan(d?.nama?.[id], 14); if (n) hasil.nama[id] = n; }
  if (/^[a-z0-9-]+(\.[a-z0-9-]+)*\.ts\.net(:\d{1,5})?$/.test(d?.alamatHP ?? '')) hasil.alamatHP = d.alamatHP;
  return hasil;
}
export const bacaPengaturan = () => readFile(BERKAS, 'utf8').then(t => saring(JSON.parse(t)), () => saring({})).catch(() => saring({}));
export async function simpanPengaturan(ubah) {
  const d = await bacaPengaturan(); ubah(d);
  const bersih = saring(d); await writeFile(BERKAS, JSON.stringify(bersih, null, 2) + '\n'); return bersih;
}
