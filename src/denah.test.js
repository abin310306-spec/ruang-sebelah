import assert from 'node:assert/strict';
import test from 'node:test';
import { AYUNAN, BOS_X, BOS_Z, DUDUK_MAGANG, MASUK, MEJA_X, PINGPONG, PINTU, kena, melangkah, rute } from './denah.js';

test('perabot tidak bisa ditembus dari arah mana pun', () => {
  for (let i = 0; i < 400; i++) {
    let [x, z] = MASUK, s = i * 0.37;
    for (let n = 0; n < 60; n++) { s += Math.sin(i * 7 + n) * 0.9; [x, z] = melangkah(x, z, Math.sin(s) * 0.5, Math.cos(s) * 0.5); assert.ok(!kena(x, z), `${x}, ${z}`); }
  }
});

test('semua orang bisa didatangi dari titik masuk', () => {
  const L = 0.1, kunci = (i, j) => i + ',' + j, sudah = new Set([kunci(0, 0)]), antre = [[0, 0]], titik = [];
  while (antre.length) {
    const [i, j] = antre.pop(), x = MASUK[0] + i * L, z = MASUK[1] + j * L; titik.push([x, z]);
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = kunci(i + a, j + b); if (!sudah.has(k) && !kena(x + a * L, z + b * L)) { sudah.add(k); antre.push([i + a, j + b]); } }
  }
  const tempat = [...MEJA_X.flatMap(x => [[x, -2.13], [x, 0.08]]), [BOS_X, BOS_Z], [-4.95, -3.42], [-5.5, 1.4], [2.9, -3.6], [PINGPONG[0] + 1.45, PINGPONG[1]], ...AYUNAN];
  for (const [x, z] of tempat) assert.ok(titik.some(t => Math.hypot(t[0] - x, t[1] - z) < 1.3), `tidak terjangkau: ${x}, ${z}`);
});

test('anak magang bisa datang dan pulang dari semua kursi', () => {
  for (const t of DUDUK_MAGANG) for (const [dari, ke] of [[PINTU, t], [t, PINTU]]) {
    const r = rute(dari, ke, dari.p);
    assert.ok(r.length > 2 && r.flat().every(Number.isFinite)); assert.deepEqual(r[0], dari.p); assert.deepEqual(r.at(-1), ke.p);
  }
});
