// Letak perabot, dan bagian lantai yang tidak bisa diinjak saat kamu jalan-jalan. Tanpa three.js supaya bisa dites di Node.
export const HUB = -2.9, HUB_TIMUR = 6.98; // dua lorong tegak: kiri dan kanan deretan meja
export const MEJA_X = [-0.7, 1.7, 4.1];
export const TENGAH = 2.5; // titik tengah lantai: kantor di kiri, playground di kanan
export const TRAMPOLIN = [8.7, 3.0], AYUNAN = [[10.3, 2.9], [11.2, 2.9]], PINGPONG = [9.6, -2.1];
export const BOS_X = -1.55, BOS_Z = 2.9;
export const TANAMAN = [[-6.4, -0.6, 1.1], [6.3, -3.8, 1.35], [-2.7, -3.95, 0.9], [6.3, 3.7, 1.15], [-2.2, 4.0, 0.8]];
export const MASUK = [HUB, 3.3]; // titik kamu muncul
export const BADAN = 0.2;
const BATAS = [TENGAH - 9.4, -4.4, TENGAH + 9.4, 4.4];

const KOTAK = [ // x kiri, z belakang, x kanan, z depan
  [MEJA_X[0] - 1.15, -1.87, MEJA_X[2] + 1.15, -0.18], // enam meja kerja
  ...MEJA_X.flatMap(x => [[x - 0.24, -2.38, x + 0.24, -1.87], [x - 0.24, -0.18, x + 0.24, 0.33]]), // kursinya
  [-6.52, -4.5, -3.4, -3.18], [-6.97, 0.95, -6.12, 4.05], [-0.6, -4.5, 5.4, -3.95], // sofa, pantri, rak buku
  [BOS_X - 0.3, BOS_Z - 0.3, -0.33, BOS_Z + 0.3], [-1.17, BOS_Z - 0.88, -0.33, BOS_Z + 0.88], // kursi dan meja manajer
  [PINGPONG[0] - 1.1, PINGPONG[1] - 0.65, PINGPONG[0] + 1.1, PINGPONG[1] + 0.65],
  [AYUNAN[0][0] - 0.6, AYUNAN[0][1] - 0.4, AYUNAN[1][0] + 0.6, AYUNAN[0][1] + 0.4],
];
const BULAT = [ // x, z, jari-jari
  [-4.9, -1.55, 0.52], [-3.95, -1.0, 0.32], [4.4, 2.85, 0.75], // meja kopi, kucing, meja diskusi
  ...[0, 1, 2].map(i => [4.4 + Math.sin(i * 2.09 + 0.5) * 1.15, 2.85 + Math.cos(i * 2.09 + 0.5) * 1.15, 0.24]),
  ...TANAMAN.map(([x, z, s]) => [x, z, 0.27 * s]),
];

export const kena = (x, z, r = BADAN) => x < BATAS[0] + r - 1e-6 || x > BATAS[2] - r + 1e-6 || z < BATAS[1] + r - 1e-6 || z > BATAS[3] - r + 1e-6
  || KOTAK.some(([a, b, c, d]) => Math.hypot(x - Math.min(Math.max(x, a), c), z - Math.min(Math.max(z, b), d)) < r - 1e-6)
  || BULAT.some(([a, b, s]) => Math.hypot(x - a, z - b) < r + s - 1e-6);

// Satu langkah: kalau mentok, coba geser menyusuri sumbu x atau z saja. Tidak pernah berakhir di dalam perabot.
export function melangkah(x, z, dx, dz) {
  const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.1)); // langkah besar dipecah supaya tidak menembus
  for (let i = 0; i < n; i++) {
    if (!kena(x + dx / n, z + dz / n)) { x += dx / n; z += dz / n; }
    else if (!kena(x + dx / n, z)) x += dx / n;
    else if (!kena(x, z + dz / n)) z += dz / n;
    else break;
  }
  return [x, z];
}

// Anak magang duduk di sisi kanan meja pembimbingnya, pakai bangku dan laptop sendiri
export const DUDUK_MAGANG = [0, 1, 2, 3, 4, 5].map(i => {
  const x = MEJA_X[i % 3] + 0.84, atas = i < 3;
  return atas ? { p: [x, -2.16], arah: 0, pose: 'ketik', duduk: 0.42, lewat: [[x, -2.95]], lorong: 'A' } : { p: [x, 0.11], arah: Math.PI, pose: 'ketik', duduk: 0.42, lewat: [[x, 1.25]], lorong: 'B' };
});
export const PINTU = { p: [HUB, 4.25], arah: 0, pose: 'berdiri', duduk: 0, lewat: [[HUB, 4.0]], lorong: 'M' };

// Titik-titik yang dilewati dari satu tempat ke tempat lain, lewat lorong
export function rute(dari, ke, posisi) {
  const a = [posisi, ...dari.lewat], b = [...ke.lewat].reverse();
  const u = a.at(-1), v = b[0];
  if (dari.lorong !== ke.lorong) {
    const timur = 'AB'.includes(dari.lorong) && 'AB'.includes(ke.lorong), jauh = h => Math.abs(u[0] - h) + Math.abs(v[0] - h);
    const h = timur && jauh(HUB_TIMUR) < jauh(HUB) ? HUB_TIMUR : HUB;
    a.push([h, u[1]], [h, v[1]]);
  }
  return [...a, ...b, ke.p].filter((t, i, s) => !i || Math.hypot(t[0] - s[i - 1][0], t[1] - s[i - 1][1]) > 0.02);
}
