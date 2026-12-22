import assert from 'node:assert/strict';
import test from 'node:test';
import { SUASANA, suasanaJam } from './suasana.js';

const terang = h => { const [r, g, b] = [1, 3, 5].map(i => { const c = parseInt(h.slice(i, i + 2), 16) / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const kontras = (a, b) => { const [x, y] = [terang(a), terang(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

test('suasana mengikuti jam', () => {
  assert.deepEqual([0, 4.9, 5, 8.9, 9, 15.9, 16, 18.4, 18.5, 23.9].map(suasanaJam), ['malam', 'malam', 'pagi', 'pagi', 'siang', 'siang', 'sore', 'sore', 'malam', 'malam']);
});
test('judul di atas latar terbaca di semua suasana', () => { // warna teks sama dengan di style.css
  for (const [nama, s] of Object.entries(SUASANA)) assert.ok(kontras(nama === 'malam' ? '#D5CFC2' : '#625C51', s.latar) >= 4.5, nama);
});
