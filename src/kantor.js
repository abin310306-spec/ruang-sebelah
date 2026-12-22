import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { AYUN, LOMPAT, PUTARAN, buatOrang } from './orang.js';
import { gabung } from './gabung.js';
import { AYUNAN, BOS_X, BOS_Z, DUDUK_MAGANG, HUB, MASUK, MEJA_X, PINGPONG, PINTU, TANAMAN, TENGAH, TRAMPOLIN, melangkah, rute } from './denah.js';
import { SUASANA, suasanaJam } from './suasana.js';

const { damp } = THREE.MathUtils;
const $ = s => document.querySelector(s);

// ---------- Denah ----------
// Posisi agen = statusnya. Tiap tempat punya titik diam, titik samping (bila perlu) dan titik di lorong.
const mejaKe = i => {
  const x = MEJA_X[i % 3], atas = i < 3;
  return atas
    ? { p: [x, -2.13], arah: 0, pose: 'ketik', duduk: 0.5, lewat: [[x + 0.62, -2.13], [x + 0.62, -2.95]], lorong: 'A' }
    : { p: [x, 0.08], arah: Math.PI, pose: 'ketik', duduk: 0.5, lewat: [[x + 0.62, 0.08], [x + 0.62, 1.25]], lorong: 'B' };
};
// Tempat santai. Agen yang tidak punya tugas berkeliling di sini, jadi tidak pernah berdiri di satu titik terus.
// Kegiatan ini cuma isi kantornya; status kerja yang asli tetap yang tertulis di daftar.
const TALI = 1.42; // panjang tali ayunan
const SANTAI = [
  ...[-5.75, -4.95, -4.15].map(x => ({ kg: 'sofa', p: [x, -3.42], arah: 0, pose: 'santai', duduk: 0.46, lewat: [[x, -2.55]], lorong: 'S', bobot: 0.5 })),
  ...[[-5.5, 1.4], [-5.4, 2.5]].map(([x, z]) => ({ kg: 'kopi', p: [x, z], arah: 1.2, pose: 'ngopi', duduk: 0, lewat: [[-4.6, z]], lorong: 'P', bobot: 1.1 })),
  ...[2.9, 0.5].map(x => ({ kg: 'baca', p: [x, -3.6], arah: Math.PI, pose: 'baca', duduk: 0, lewat: [[x, -2.95]], lorong: 'A', bobot: 0.5 })),
  { kg: 'kucing', p: [-3.35, -0.62], arah: -2.15, pose: 'elus', duduk: 0, lewat: [[HUB, -0.5]], lorong: 'K', bobot: 1.2 },
  { kg: 'pingpong', p: [PINGPONG[0] - 1.45, PINGPONG[1]], arah: Math.PI / 2, pose: 'pingpong', sisi: 0, duduk: 0, lewat: [[PINGPONG[0] - 1.45, 1.25]], lorong: 'B' },
  { kg: 'pingpong', p: [PINGPONG[0] + 1.45, PINGPONG[1]], arah: -Math.PI / 2, pose: 'pingpong', sisi: 1, duduk: 0, lewat: [[PINGPONG[0] + 1.45, 1.25]], lorong: 'B' },
  { kg: 'trampolin', p: TRAMPOLIN, arah: 0.6, pose: 'lompat', duduk: 0, lewat: [[TRAMPOLIN[0], 1.25]], lorong: 'B', bobot: 1.8 },
  ...AYUNAN.map(([x, z], n) => ({ kg: 'ayunan', n, p: [x, z], arah: 0, pose: 'ayun', sisi: n * 1.3, duduk: 0.5, lewat: [[x, 1.25]], lorong: 'B', bobot: 1.2 })),
  { kg: 'ngobrol', p: [5.72, -1.1], arah: Math.PI / 2, pose: 'ngobrol', duduk: 0, lewat: [[5.72, 1.25]], lorong: 'B' },
  { kg: 'ngobrol', p: [6.42, -1.1], arah: -Math.PI / 2, pose: 'ngobrol', duduk: 0, lewat: [[6.42, 1.25]], lorong: 'B' },
];
const BERDUA = new Set(['pingpong', 'ngobrol']);
const LAGI = { sofa: 'Rebahan di sofa', kopi: 'Bikin kopi', baca: 'Baca buku', kucing: 'Ngelus kucing', pingpong: 'Main pingpong', trampolin: 'Lompat di trampolin', ayunan: 'Main ayunan', ngobrol: 'Ngobrol' };
// Jarvis tidak punya meja: dia berdiri di samping orang yang sedang dia beri tugas
const DAMPING = [0, 1, 2, 3, 4, 5].map(i => {
  const x = MEJA_X[i % 3] - 0.72, atas = i < 3;
  return atas ? { p: [x, -2.62], arah: 0.95, pose: 'arahin', duduk: 0, lewat: [[x, -2.95]], lorong: 'A' } : { p: [x, 0.72], arah: 2.3, pose: 'arahin', duduk: 0, lewat: [[x, 1.25]], lorong: 'B' };
});
// Tulisan efek ala komik
const EFEK = {
  karya: ['click click', 'poof', 'tik tik', 'uf'], arsi: ['hmm...', 'sret', 'click'], rupa: ['swoosh', 'click click', 'poof'],
  lana: ['srek srek', 'hmm?', 'click'], titi: ['cek cek', 'click click', 'uf'], sastra: ['tik tik tik', 'sret sret', 'fiuh'],
  sofa: ['zzz', 'haaah'], kopi: ['psshh', 'sluurp', 'ahh'], baca: ['srek'], kucing: ['purr', 'meong'], ayunan: ['wuss', 'wiii'],
};
const OBROLAN = [
  ['Kopinya habis lagi?', 'Bukan gua, sumpah.'], ['Abis ini pingpong?', 'Gas, kalah bikin kopi.'], ['Kucingnya tidur mulu.', 'Enak ya jadi dia.'],
  ['Bos lagi sibuk?', 'Jangan diganggu dulu.'], ['Kursi lu empuk?', 'Lumayan, muter terus.'], ['Trampolinnya kosong?', 'Habis gua ya.'],
];
const SAPA = ['lanjut ya.', 'gua titip ini.', 'giliran lu.', 'tolong ya.'];

// Meja manajer di depan. Yang butuh acc antre di seberangnya, menghadap dia.
const ANTRE = [
  ...[0.15, 0.85, 1.55].map(x => ({ p: [x, 2.9], arah: -Math.PI / 2, pose: 'lapor', duduk: 0, lewat: [[x, 1.25]], lorong: 'B' })),
  ...[0.15, 0.85, 1.55].map(x => ({ p: [x, 3.75], arah: -Math.PI / 2, pose: 'lapor', duduk: 0, lewat: [[2.2, 3.75], [2.2, 1.25]], lorong: 'B' })),
];
const PANTRI = [
  ...[[-5.5, 1.4], [-5.4, 2.5], [-5.5, 3.5]].map(([x, z]) => ({ p: [x, z], arah: 1.2, pose: 'ngopi', duduk: 0, lewat: [[-4.6, z]], lorong: 'P' })),
  // pantri penuh: lihat-lihat rak buku, atau menunggui kucing
  ...[2.9, 0.5].map(x => ({ p: [x, -3.6], arah: Math.PI, pose: 'berdiri', duduk: 0, lewat: [[x, -2.95]], lorong: 'A' })),
  { p: [-3.3, -0.2], arah: -2.3, pose: 'berdiri', duduk: 0, lewat: [[HUB, -0.2]], lorong: 'K' },
];

function jalur(dari, ke, posisi) {
  const titik = rute(dari, ke, posisi).map(t => new THREE.Vector3(t[0], 0, t[1]));
  // sudut jalur dibulatkan supaya jalannya tidak patah-patah
  const kurva = new THREE.CurvePath();
  let awal = titik[0];
  for (let i = 1; i < titik.length - 1; i++) {
    const p = titik[i], r = Math.min(0.4, p.distanceTo(titik[i - 1]) / 2, p.distanceTo(titik[i + 1]) / 2);
    const m = p.clone().lerp(titik[i - 1], r / p.distanceTo(titik[i - 1]));
    const k = p.clone().lerp(titik[i + 1], r / p.distanceTo(titik[i + 1]));
    if (awal.distanceTo(m) > 0.001) kurva.add(new THREE.LineCurve3(awal, m));
    kurva.add(new THREE.QuadraticBezierCurve3(m, p, k)); awal = k;
  }
  kurva.add(new THREE.LineCurve3(awal, titik.at(-1)));
  return kurva;
}

export function mulaiKantor({ agen, bos, kamu, pilih, dekati, keluar, saatSuasana, kurangiGerak }) {
  const acakDari = a => a[Math.floor(Math.random() * a.length)];
  const wadah = $('#panggung'), kanvas = $('#c');
  const renderer = new THREE.WebGLRenderer({ canvas: kanvas, antialias: true });
  let rasio = Math.min(devicePixelRatio, 1.75); renderer.setPixelRatio(rasio);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#EFEBE1');
  const kamera = new THREE.PerspectiveCamera(24, 1, 1, 200);

  const langit = new THREE.HemisphereLight('#FFFDF8', '#D9C3A4', 2.1); scene.add(langit);
  const matahari = new THREE.DirectionalLight('#FFE9C9', 2.3);
  matahari.position.set(9 + TENGAH, 15, 8); matahari.target.position.x = TENGAH; scene.add(matahari.target); matahari.castShadow = true;
  matahari.shadow.mapSize.set(2048, 2048); matahari.shadow.radius = 5; matahari.shadow.normalBias = 0.03;
  Object.assign(matahari.shadow.camera, { left: -13, right: 13, top: 11, bottom: -10, near: 1, far: 40 });
  scene.add(matahari);

  // ---------- Alat bangun ----------
  const simpanan = {};
  const mat = c => simpanan[c] ??= Object.assign(new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 }), { userData: { polos: true } });
  const taruh = (g, m, x, y, z, induk = scene) => {
    const o = new THREE.Mesh(g, typeof m === 'string' ? mat(m) : m);
    o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; induk.add(o); return o;
  };
  const kotak = (w, h, d, c, x, y, z, induk, r = 0.05) => taruh(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.1, h / 2.1, d / 2.1)), c, x, y, z, induk);
  const tabung = (a, b, h, c, x, y, z, induk) => taruh(new THREE.CylinderGeometry(a, b, h, 28), c, x, y, z, induk);
  const grup = (x, y, z, ry = 0, induk = scene) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; induk.add(g); return g; };
  const hidup = []; // benda yang bergerak sendiri: digabung terpisah dari benda diam
  const tandai = o => { o.userData.hidup = true; hidup.push(o); return o; };
  const gerak = []; // fungsi (t, dt) untuk benda yang bergerak

  const KAYU = '#C99B6A', KAYU_TUA = '#9A6B43', KRIM = '#F4EDDF', GELAP = '#35322E', HIJAU = '#2F5F4E';

  // Lantai papan kayu, digambar di kanvas
  function papan() {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d');
    let s = 11; const acak = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let b = 0; b < 12; b++) {
      let x = -acak() * 250;
      while (x < 1024) {
        const w = 200 + acak() * 180;
        g.fillStyle = `hsl(${31 + acak() * 5} ${42 + acak() * 8}% ${71 + acak() * 7}%)`; g.fillRect(x, b * 43, w, 43);
        g.fillStyle = 'rgb(120 80 40 / .22)'; g.fillRect(x, b * 43, 1.5, 43);
        x += w;
      }
      g.fillStyle = 'rgb(120 80 40 / .2)'; g.fillRect(0, b * 43, 1024, 1.5);
    }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = THREE.RepeatWrapping; t.repeat.x = 19 / 14; return t;
  }
  kotak(19.3, 0.3, 9.3, '#E6D8C0', TENGAH, -0.17, 0, scene, 0.1);
  const lantai = taruh(new THREE.PlaneGeometry(19, 9), new THREE.MeshStandardMaterial({ map: papan(), roughness: 0.75 }), TENGAH, 0, 0);
  lantai.rotation.x = -Math.PI / 2; lantai.castShadow = false;

  // Dinding tenggelam ke lantai saat kamera ada di baliknya, jadi isi kantor tidak pernah tertutup
  const belakang = tandai(grup(0, 0, -4.55)), kiri = tandai(grup(-7.05, 0, 0));
  kotak(19.3, 2.7, 0.16, '#E8DFCF', TENGAH, 1.35, 0, belakang, 0.04);
  kotak(0.16, 2.7, 9.2, '#E1D7C5', 0, 1.35, 0, kiri, 0.04);
  const kaca = new THREE.MeshStandardMaterial({ color: '#CFE4E8', emissive: '#BFDDE4', emissiveIntensity: 0.35, roughness: 0.2 });
  for (const x of [0.2, 2.5, 4.8]) {
    kotak(2.1, 1.35, 0.1, KRIM, x, 1.65, 0.08, belakang, 0.03);
    for (const s of [-0.49, 0.49]) taruh(new THREE.BoxGeometry(0.9, 1.18, 0.04), kaca, x + s, 1.65, 0.13, belakang).castShadow = false;
  }
  // Jam dinding menunjuk waktu asli di laptop
  const jam = grup(-2.6, 2.0, 0.12, 0, belakang);
  tabung(0.3, 0.3, 0.06, GELAP, 0, 0, 0, jam).rotation.x = Math.PI / 2;
  tabung(0.26, 0.26, 0.07, KRIM, 0, 0, 0.005, jam).rotation.x = Math.PI / 2;
  const jarum = (p, w) => { const g = tandai(grup(0, 0, 0.05, 0, jam)); kotak(w, p, 0.015, GELAP, 0, p / 2 - 0.02, 0, g, 0.005); return g; };
  const jarumJam = jarum(0.15, 0.03), jarumMenit = jarum(0.22, 0.02);
  gerak.push(() => { const d = new Date(), m = d.getMinutes() + d.getSeconds() / 60; jarumMenit.rotation.z = -m / 60 * 2 * Math.PI; jarumJam.rotation.z = -(d.getHours() % 12 + m / 60) / 12 * 2 * Math.PI; });
  // Gambar di dinding ruang santai: bukit dan matahari
  const lukis = grup(-5, 1.85, 0.12, 0, belakang);
  kotak(1.5, 0.95, 0.06, KAYU_TUA, 0, 0, 0, lukis, 0.02); kotak(1.36, 0.81, 0.07, '#F0DDBB', 0, 0, 0.005, lukis, 0.01);
  const keping = (g, c, x, y, z) => { const o = taruh(g, c, x, y, z, lukis); o.castShadow = false; return o; };
  keping(new THREE.CircleGeometry(0.15, 28), '#D98A4B', 0.3, 0.14, 0.045);
  keping(new THREE.CircleGeometry(0.4, 32, 0, Math.PI), '#7F9F86', -0.24, -0.39, 0.047);
  keping(new THREE.CircleGeometry(0.28, 32, 0, Math.PI), HIJAU, 0.3, -0.39, 0.049);

  function tanaman(x, z, s = 1, pot = '#B9765A') {
    const g = grup(x, 0, z); g.scale.setScalar(s);
    tabung(0.27, 0.2, 0.42, pot, 0, 0.21, 0, g); tabung(0.23, 0.23, 0.02, '#5B4433', 0, 0.42, 0, g);
    const daun = new THREE.SphereGeometry(1, 8, 7); daun.translate(0, 1, 0); daun.scale(0.11, 0.42, 0.025);
    const tajuk = tandai(grup(0, 0.4, 0, 0, g));
    for (let i = 0; i < 13; i++) {
      const p = grup(0, 0, 0, i * 2.4, tajuk), d = taruh(daun, i % 3 ? '#4F8055' : '#6B9A62', 0, 0, 0, p);
      d.rotation.x = 0.18 + (i / 13) * 0.95; d.scale.setScalar(1.1 - i * 0.025);
    }
    const f = x * 3 + z;
    gerak.push(t => { tajuk.rotation.z = Math.sin(t * 0.8 + f) * 0.025; tajuk.rotation.x = Math.sin(t * 0.6 + f) * 0.02; });
  }
  TANAMAN.forEach(([x, z, s], i) => tanaman(x, z, s, [undefined, HIJAU, KRIM, undefined, HIJAU][i]));

  // ---------- Ruang santai ----------
  tabung(1.95, 1.95, 0.03, '#D8C6A6', -4.95, 0.02, -2.0); tabung(1.7, 1.7, 0.035, '#E9DDC5', -4.95, 0.022, -2.0);
  const sofa = grup(-4.95, 0, -3.65), KAIN = '#3F7A74';
  kotak(2.9, 0.3, 0.95, KAIN, 0, 0.25, 0, sofa, 0.12); kotak(2.9, 0.62, 0.28, KAIN, 0, 0.6, -0.36, sofa, 0.13);
  for (const s of [-1.42, 1.42]) kotak(0.26, 0.5, 0.95, KAIN, s, 0.4, 0, sofa, 0.12);
  for (const s of [-0.82, 0, 0.82]) kotak(0.79, 0.16, 0.72, '#4B8A83', s, 0.42, 0.1, sofa, 0.07);
  const bantal = kotak(0.36, 0.36, 0.14, '#E0B04C', -1.12, 0.66, -0.12, sofa, 0.07); bantal.rotation.set(-0.3, 0.3, 0.15);
  tabung(0.52, 0.52, 0.06, KAYU, -4.9, 0.4, -1.55); tabung(0.07, 0.07, 0.38, KAYU_TUA, -4.9, 0.2, -1.55); tabung(0.28, 0.3, 0.04, KAYU_TUA, -4.9, 0.05, -1.55);
  const buku = kotak(0.34, 0.05, 0.24, '#C65D3B', -5.02, 0.455, -1.6, scene, 0.015); buku.rotation.y = 0.4;
  tabung(0.055, 0.045, 0.1, KRIM, -4.65, 0.48, -1.45);
  tabung(0.2, 0.24, 0.05, GELAP, -6.55, 0.03, -3.8); tabung(0.02, 0.02, 1.7, GELAP, -6.55, 0.85, -3.8);
  taruh(new THREE.CylinderGeometry(0.17, 0.3, 0.34, 28, 1, true), new THREE.MeshStandardMaterial({ color: '#FFF1D2', emissive: '#FFD88F', emissiveIntensity: 0.5, side: THREE.DoubleSide }), -6.55, 1.75, -3.8).material.userData.lampu = [0.5, 1.5];

  // Kucing kantor: tidur di karpet, napasnya pelan, ekornya sesekali bergerak
  const kucing = grup(-3.95, 0.04, -1.0, 0.7), BULU = '#D08B4C';
  const badan = taruh(new THREE.SphereGeometry(0.24, 20, 14), BULU, 0, 0.12, 0, kucing); badan.scale.set(1.15, 0.62, 0.85);
  taruh(new THREE.SphereGeometry(0.125, 18, 14), BULU, 0.24, 0.13, 0.1, kucing);
  for (const s of [-0.06, 0.06]) taruh(new THREE.ConeGeometry(0.042, 0.09, 10), BULU, 0.24 + s, 0.255, 0.09, kucing);
  badan.userData.hidup = true;
  const ekor = tandai(grup(-0.2, 0.06, 0.06, 0, kucing));
  const lingkar = taruh(new THREE.TorusGeometry(0.17, 0.035, 10, 24, 2.4), BULU, 0.12, 0, 0.06, ekor); lingkar.rotation.x = Math.PI / 2;
  gerak.push(t => { badan.scale.y = 0.62 + Math.sin(t * 1.5) * 0.025; ekor.rotation.y = Math.max(0, Math.sin(t * 0.7)) ** 6 * 0.5; });

  // ---------- Playground: alas empuk hijau, pingpong, trampolin, ayunan ----------
  const HIJAU_ALAS = '#A9BF93', KUNING = '#E0B04C', BATA = '#C65D3B', BIRU = '#3E6C8F';
  kotak(4.3, 0.03, 8.5, '#93AC7E', 9.65, 0.016, 0, scene, 0.015).castShadow = false; kotak(4.1, 0.032, 8.3, HIJAU_ALAS, 9.65, 0.018, 0, scene, 0.015).castShadow = false;
  // umbul-umbul segitiga di dinding
  for (let n = 0; n < 9; n++) { const u = n / 8, b = taruh(new THREE.ConeGeometry(0.17, 0.34, 3), [BATA, KUNING, BIRU, KAIN][n % 4], 7.9 + u * 3.5, 2.3 - Math.sin(u * Math.PI) * 0.42, 0.13, belakang); b.rotation.x = Math.PI; b.scale.z = 0.12; }
  // lampu gantung kecil di antara umbul-umbul, menyala saat gelap
  const bohlam = new THREE.MeshStandardMaterial({ color: '#F4EDDF', emissive: '#FFC766', emissiveIntensity: 0 });
  const untaian = new THREE.InstancedMesh(new THREE.SphereGeometry(0.055, 12, 10), bohlam, 8), letak = new THREE.Matrix4();
  for (let n = 0; n < 8; n++) { const u = (n + 0.5) / 8; untaian.setMatrixAt(n, letak.makeTranslation(7.9 + u * 3.5, 2.42 - Math.sin(u * Math.PI) * 0.42, 0.14)); }
  belakang.add(untaian);
  const [px, pz] = PINGPONG;
  kotak(2.2, 0.06, 1.2, '#2F6B62', px, 0.74, pz, scene, 0.02);
  kotak(2.16, 0.062, 0.025, KRIM, px, 0.742, pz, scene, 0.004); for (const s of [-0.58, 0.58]) kotak(2.16, 0.062, 0.03, KRIM, px, 0.742, pz + s, scene, 0.004);
  kotak(0.02, 0.15, 1.3, KRIM, px, 0.85, pz, scene, 0.005); for (const x of [-0.85, 0.85]) for (const z of [-0.45, 0.45]) kotak(0.06, 0.72, 0.06, GELAP, px + x, 0.36, pz + z, scene, 0.015);
  const bola = taruh(new THREE.SphereGeometry(0.045, 14, 10), '#FFFFFF', px, 0.82, pz); bola.visible = false; bola.userData.hidup = true;
  const [tx, tz] = TRAMPOLIN;
  const bibir = taruh(new THREE.TorusGeometry(0.82, 0.085, 12, 40), BIRU, tx, 0.32, tz); bibir.rotation.x = Math.PI / 2;
  for (let n = 0; n < 6; n++) { const a = n * Math.PI / 3; tabung(0.03, 0.03, 0.32, GELAP, tx + Math.sin(a) * 0.8, 0.16, tz + Math.cos(a) * 0.8); }
  const kain = taruh(new THREE.CylinderGeometry(0.78, 0.78, 0.02, 36), '#35322E', tx, 0.31, tz); kain.userData.hidup = true;
  // rangka ayunan: palang di atas, kaki A di dua ujung, tempat duduk menggantung
  const palangY = TALI + 0.5 - 0.02 + 0.06, ax = (AYUNAN[0][0] + AYUNAN[1][0]) / 2, az = AYUNAN[0][1];
  const palang = tabung(0.045, 0.045, 2.1, BATA, ax, palangY, az); palang.rotation.z = Math.PI / 2;
  for (const x of [-1.0, 1.0]) for (const s of [-1, 1]) { const k = tabung(0.04, 0.04, 2.06, BATA, ax + x, palangY / 2, az + s * 0.36); k.rotation.x = -s * 0.36; }
  const dudukan = AYUNAN.map(([x, z]) => { const g = tandai(grup(x, palangY, z)); for (const s of [-0.2, 0.2]) tabung(0.009, 0.009, TALI + 0.06, GELAP, s, -(TALI + 0.06) / 2, 0, g); kotak(0.46, 0.04, 0.22, KUNING, 0, -TALI - 0.08, 0, g, 0.015); return g; });

  // ---------- Pantri ----------
  const pantri = grup(-6.55, 0, 2.5);
  kotak(0.75, 0.86, 3, '#DCCFB6', 0, 0.43, 0, pantri, 0.04); kotak(0.85, 0.07, 3.1, KAYU, 0, 0.9, 0, pantri, 0.03);
  for (const z of [-1, 0, 1]) { kotak(0.03, 0.68, 0.92, '#E9DFCB', 0.385, 0.45, z, pantri, 0.01); kotak(0.03, 0.03, 0.24, KAYU_TUA, 0.415, 0.7, z, pantri, 0.01); }
  kotak(0.42, 0.52, 0.4, GELAP, 0, 1.19, -0.8, pantri, 0.06); kotak(0.2, 0.1, 0.3, '#8E8A82', 0.2, 1.22, -0.8, pantri, 0.03);
  for (const [z, c] of [[-0.2, KRIM], [0, '#C65D3B'], [0.2, KRIM]]) tabung(0.055, 0.045, 0.11, c, 0.1, 0.99, z, pantri);
  tabung(0.2, 0.12, 0.12, HIJAU, 0, 0.99, 0.9, pantri);
  for (const [x, z, c] of [[-0.05, 0.85, '#D9A036'], [0.07, 0.93, '#C65D3B'], [-0.02, 0.99, '#7FA05A']]) taruh(new THREE.SphereGeometry(0.075, 14, 12), c, x, 1.07, z, pantri);
  // uap kopi
  const uap = [0, 1, 2].map(() => taruh(new THREE.SphereGeometry(0.05, 10, 8), new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, depthWrite: false }), 0.1, 1, -0.8, pantri));
  uap.forEach(o => { o.castShadow = false; });
  gerak.push(t => uap.forEach((o, i) => { const f = (t * 0.35 + i / 3) % 1; o.position.set(0.15 + Math.sin(t + i * 2) * 0.04, 1.48 + f * 0.6, -0.8); o.scale.setScalar(0.6 + f * 1.4); o.material.opacity = 0.35 * Math.sin(f * Math.PI); }));

  // ---------- Rak buku rendah dan keset tunggu ----------
  const rak = grup(2.4, 0, -4.2), WARNA_BUKU = ['#C65D3B', '#3E6C8F', '#E0B04C', '#5C8A5A', KRIM, '#7A5C86'];
  kotak(6, 0.78, 0.42, KAYU, 0, 0.39, 0, rak, 0.03);
  for (let i = 0; i < 4; i++) {
    const x0 = -2.2 + i * 1.47; kotak(1.32, 0.58, 0.04, KAYU_TUA, x0, 0.4, 0.2, rak, 0.01);
    for (let k = 0, x = x0 - 0.55; k < (i % 2 ? 5 : 8); k++) { const w = 0.07 + (k * 7 % 4) * 0.015, h = 0.34 + (k * 5 % 3) * 0.05; kotak(w, h, 0.06, WARNA_BUKU[(k + i * 2) % 6], x, 0.13 + h / 2, 0.22, rak, 0.01); x += w + 0.015; }
  }
  // ---------- Meja manajer: kayu gelap di atas karpet sendiri, supaya beda dari meja kerja ----------
  kotak(4.4, 0.03, 2.3, '#7C3B3F', -0.02, 0.016, 3.05, scene, 0.015).castShadow = false;
  kotak(4.15, 0.032, 2.05, '#94504F', -0.02, 0.018, 3.05, scene, 0.015).castShadow = false;
  const mejaBos = grup(-0.75, 0, BOS_Z, -Math.PI / 2), MAHONI = '#6B3F2A'; // lokal +z = sisi manajer
  kotak(1.75, 0.07, 0.8, MAHONI, 0, 0.73, 0, mejaBos, 0.03); kotak(1.6, 0.66, 0.05, '#7D4C34', 0, 0.36, -0.3, mejaBos, 0.02);
  for (const x of [-0.78, 0.78]) kotak(0.08, 0.7, 0.68, MAHONI, x, 0.35, 0, mejaBos, 0.02);
  kotak(0.52, 0.09, 0.05, '#D9B25F', 0, 0.81, -0.32, mejaBos, 0.015); // papan nama kuningan
  kotak(0.34, 0.012, 0.44, '#FFFFFF', 0, 0.772, 0.14, mejaBos, 0.004); kotak(0.32, 0.05, 0.42, KRIM, -0.58, 0.79, 0.02, mejaBos, 0.01);
  tabung(0.05, 0.06, 0.04, GELAP, 0.42, 0.785, 0.1, mejaBos); tabung(0.02, 0.03, 0.09, '#8E2F3C', 0.42, 0.84, 0.1, mejaBos); // stempel
  tabung(0.055, 0.045, 0.1, KRIM, 0.68, 0.815, -0.05, mejaBos);
  const kursiBos = tandai(grup(BOS_X, 0, BOS_Z, Math.PI / 2)), KULIT = '#4A2C26';
  tabung(0.035, 0.035, 0.36, GELAP, 0, 0.24, 0, kursiBos); tabung(0.26, 0.29, 0.05, GELAP, 0, 0.05, 0, kursiBos);
  kotak(0.56, 0.1, 0.52, KULIT, 0, 0.42, 0, kursiBos, 0.05); kotak(0.54, 0.86, 0.1, KULIT, 0, 0.9, -0.29, kursiBos, 0.05);
  for (const x of [-0.29, 0.29]) kotak(0.07, 0.06, 0.4, KULIT, x, 0.62, -0.05, kursiBos, 0.03);
  // meja diskusi kecil
  tabung(0.75, 0.75, 0.06, KRIM, 4.4, 0.72, 2.85); tabung(0.06, 0.06, 0.7, GELAP, 4.4, 0.36, 2.85); tabung(0.36, 0.4, 0.04, GELAP, 4.4, 0.03, 2.85);
  for (let i = 0; i < 3; i++) { const a = i * 2.09 + 0.5, g = grup(4.4 + Math.sin(a) * 1.15, 0, 2.85 + Math.cos(a) * 1.15); tabung(0.24, 0.24, 0.1, ['#E0B04C', KAIN, '#E0B04C'][i], 0, 0.47, 0, g); tabung(0.18, 0.21, 0.42, KAYU_TUA, 0, 0.21, 0, g); }
  const denah = kotak(0.6, 0.012, 0.42, '#FFFFFF', 4.35, 0.757, 2.85, scene, 0.004); denah.rotation.y = 0.35;

  // ---------- Meja kerja ----------
  function layarKode(seed) {
    const c = document.createElement('canvas'); c.width = 128; c.height = 256; const g = c.getContext('2d');
    g.fillStyle = '#25302E'; g.fillRect(0, 0, 128, 256);
    let s = seed * 97 + 13; const acak = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let y = 6; y < 256; y += 10) { let x = 8 + Math.floor(acak() * 3) * 10; for (let k = 0; k < 1 + acak() * 3; k++) { const w = 10 + acak() * 28; g.fillStyle = ['#9FD0B4', '#F0C77A', '#E8E2D4', '#E59A78'][Math.floor(acak() * 4)]; g.fillRect(x, y, w, 4); x += w + 5; } }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapT = THREE.RepeatWrapping; t.repeat.y = 0.35; return t;
  }
  const meja = agen.slice(0, 6).map((a, i) => {
    const t = mejaKe(i), atas = i < 3, g = grup(MEJA_X[i % 3], 0, atas ? -1.45 : -0.6, atas ? Math.PI : 0); // lokal +z = sisi orang
    kotak(2.3, 0.06, 0.84, '#EBDCC0', 0, 0.71, 0, g, 0.03);
    for (const x of [-1.02, 1.02]) kotak(0.06, 0.68, 0.7, KAYU_TUA, x, 0.34, 0, g, 0.02);
    kotak(0.86, 0.52, 0.05, GELAP, 0, 1.12, -0.24, g, 0.03); kotak(0.08, 0.2, 0.05, GELAP, 0, 0.84, -0.26, g, 0.02); kotak(0.3, 0.02, 0.2, GELAP, 0, 0.75, -0.24, g, 0.01);
    const tekstur = layarKode(i + 1), layar = new THREE.Mesh(new THREE.PlaneGeometry(0.79, 0.45), new THREE.MeshBasicMaterial({ map: tekstur }));
    layar.position.set(0, 1.12, -0.212); g.add(layar);
    kotak(0.46, 0.025, 0.16, KRIM, 0, 0.752, 0.2, g, 0.01); kotak(0.07, 0.03, 0.1, KRIM, 0.34, 0.753, 0.2, g, 0.015);
    // barang pribadi berbeda di tiap meja
    if (i % 3 === 0) tabung(0.05, 0.042, 0.1, a.warna, -0.6, 0.79, 0.1, g);
    if (i % 3 === 1) { tabung(0.07, 0.055, 0.1, '#B9765A', 0.75, 0.79, -0.15, g); taruh(new THREE.SphereGeometry(0.1, 12, 10), '#6B9A62', 0.75, 0.9, -0.15, g); }
    if (i % 3 === 2) for (let k = 0; k < 3; k++) kotak(0.3, 0.045, 0.22, WARNA_BUKU[k], -0.72, 0.765 + k * 0.047, -0.05, g, 0.01).rotation.y = k * 0.12;
    const kursi = tandai(grup(t.p[0], 0, t.p[1], t.arah));
    tabung(0.03, 0.03, 0.36, GELAP, 0, 0.24, 0, kursi);
    for (let k = 0; k < 5; k++) { const kaki = grup(0, 0.06, 0, k * 1.257, kursi); kotak(0.04, 0.035, 0.27, GELAP, 0, 0, 0.13, kaki, 0.015); taruh(new THREE.SphereGeometry(0.032, 10, 8), GELAP, 0, -0.025, 0.26, kaki); }
    kotak(0.48, 0.08, 0.46, HIJAU, 0, 0.43, 0, kursi, 0.04); kotak(0.44, 0.48, 0.07, HIJAU, 0, 0.75, -0.25, kursi, 0.035); kotak(0.05, 0.3, 0.04, GELAP, 0, 0.52, -0.28, kursi, 0.015);
    const laptop = tandai(grup(-0.84, 0.74, 0.08, 0, g)); laptop.visible = false; // lokal -x = kanan kalau dilihat dari kursi
    kotak(0.36, 0.02, 0.25, '#8E8A82', 0, 0.01, 0, laptop, 0.008); const tutupLaptop = kotak(0.36, 0.24, 0.015, '#8E8A82', 0, 0.13, -0.15, laptop, 0.008); tutupLaptop.rotation.x = -0.25;
    return { tempat: t, tekstur, layar, kursi, laptop, putar: 0 };
  });

  // ---------- Siang dan malam: mengikuti jam di komputer, bisa dibalik dengan tombol ----------
  const kapLampu = []; scene.traverse(o => { if (o.material?.userData.lampu) kapLampu.push(o.material); });
  const lampu = [[-5.6, 1.7, -3.0, 7], [1.9, 3.1, -1.0, 17], [-0.7, 2.5, 3.0, 8], [9.6, 2.9, -0.4, 13]].map(([x, y, z, kuat]) => { const l = new THREE.PointLight('#FFCF8F', 0, 11, 1.6); l.position.set(x, y, z); l.userData.kuat = kuat; scene.add(l); return l; });
  const cahaya = { isi: 0, kuat: 0, kilau: 0, lampu: 0 }, warnaTujuan = new THREE.Color(), arahSurya = new THREE.Vector3();
  let dipaksa = null, namaSuasana = null;
  const jamKini = () => { const d = new Date(); return suasanaJam(d.getHours() + d.getMinutes() / 60); };
  function suasana(dt) {
    const asli = jamKini(); if ((dipaksa === 'malam') === (asli === 'malam')) dipaksa = null; // sudah sama dengan jam: ikut jam lagi
    const nama = dipaksa ?? asli, s = SUASANA[nama], l = dt === null || kurangiGerak ? 1 : 1 - Math.exp(-2.6 * dt);
    if (nama !== namaSuasana) { namaSuasana = nama; saatSuasana(nama); }
    for (const k in cahaya) cahaya[k] += (s[k] - cahaya[k]) * l;
    for (const [w, k] of [[scene.background, 'latar'], [langit.color, 'langit'], [langit.groundColor, 'lantai'], [matahari.color, 'surya'], [kaca.emissive, 'kaca']]) w.lerp(warnaTujuan.set(s[k]), l);
    matahari.position.lerp(arahSurya.set(s.dari[0] + TENGAH, s.dari[1], s.dari[2]), l);
    langit.intensity = cahaya.isi; matahari.intensity = cahaya.kuat; kaca.emissiveIntensity = cahaya.kilau; bohlam.emissiveIntensity = cahaya.lampu * 1.6;
    for (const m of kapLampu) m.emissiveIntensity = m.userData.lampu[0] + (m.userData.lampu[1] - m.userData.lampu[0]) * cahaya.lampu;
    for (const p of lampu) { p.intensity = p.userData.kuat * cahaya.lampu; p.visible = cahaya.lampu > 0.01; } // siang: tidak ikut dihitung sama sekali
  }
  suasana(null);

  hidup.forEach(gabung); gabung(scene);

  // ---------- Orang ----------
  const pinWadah = $('#pin');
  const buat = (a, i) => {
    const o = buatOrang(a, i, mat); scene.add(o.akar);
    o.akar.traverse(m => { m.userData.id = a.id; });
    const el = document.createElement('div'); el.className = 'pin';
    el.innerHTML = '<span><i></i><b></b></span>';
    el.querySelector('i').textContent = a.inisial; el.querySelector('i').style.background = a.pin ?? a.warna;
    el.firstChild.addEventListener('click', () => { if (a !== kamu && !k.pulang) pilih(k.a.id); });
    pinWadah.append(el);
    const k = { a, i, o, el, teks: el.querySelector('b'), tempat: null, status: null, jalur: null, u: 0, tunda: 0, tujuan: null, sampaiJam: 0, px: 0, py: 0 };
    return k;
  };
  let waktu = 0, kosong = false;
  const daftarOrang = agen.map(buat), manajer = buat(bos, agen.length), diri = buat(kamu, agen.length + 1), semuaOrang = [...daftarOrang, manajer, diri];
  // empat tempat anak magang, dipakai bergantian oleh subagen yang sedang jalan
  const WARNA_MAGANG = [['#8FA9B8', '#2E2320', '#C98F65'], ['#C9A78A', '#6B4A32', '#EBC4A2'], ['#A3B58C', '#1F1B1A', '#8D5B3C'], ['#B79BB5', '#A8673A', '#E3B48F']];
  const daftarMagang = WARNA_MAGANG.map(([warna, rambut, kulit], n) => {
    const k = buat({ id: '', nama: 'Magang', inisial: 'Mg', warna, rambut, kulit, pin: '#6F695E', status: 'kerja' }, 20 + n); k.o.akar.scale.setScalar(0.88); k.o.akar.visible = false; k.el.hidden = true; k.kosong = true;
    k.bangku = tandai(grup(0, 0, 0)); tabung(0.19, 0.19, 0.06, '#E0B04C', 0, 0.38, 0, k.bangku); tabung(0.13, 0.16, 0.36, KAYU_TUA, 0, 0.18, 0, k.bangku); gabung(k.bangku); k.bangku.visible = false; semuaOrang.push(k); return k;
  });
  diri.o.akar.visible = false; diri.el.hidden = true; diri.el.classList.add('kamu'); diri.teks.textContent = kamu.nama;
  manajer.o.akar.position.set(BOS_X, 0, BOS_Z); manajer.o.akar.rotation.y = Math.PI / 2; manajer.o.langsung('tulis', 0.5);
  manajer.el.classList.add('bos');

  function tempatUntuk(k) {
    if (k.a.status === 'kerja') return meja[k.i]?.tempat ?? dampingi();
    const dipakai = daftarOrang.filter(x => x !== k).map(x => x.tujuan ?? x.tempat);
    if (k.a.status === 'nunggu') return ANTRE.find(t => !dipakai.includes(t)) ?? ANTRE[0];
    return santai(k, dipakai);
  }
  const nganggur = k => k.a.status === 'selesai' || k.a.status === 'diam';
  const sampai = k => !k.jalur && !k.tujuan;
  // Pilih kegiatan berikutnya. Yang butuh lawan main diutamakan kalau sudah ada yang menunggu.
  function santai(k, dipakai) {
    const bebas = SANTAI.filter(t => !dipakai.includes(t) && t.kg !== k.tempat?.kg), ramai = daftarOrang.filter(x => x !== k && nganggur(x)).length;
    const bobot = bebas.map(t => {
      if (!BERDUA.has(t.kg)) return t.bobot;
      return dipakai.some(d => d?.kg === t.kg) ? 9 : ramai ? 0.9 : 0;
    });
    let r = Math.random() * bobot.reduce((a, b) => a + b, 0);
    const t = bebas.find((_, n) => (r -= bobot[n]) <= 0) ?? bebas[0];
    if (BERDUA.has(t.kg) && !dipakai.some(d => d?.kg === t.kg)) { const teman = acakDari(daftarOrang.filter(x => x !== k && nganggur(x))); if (teman) teman.sampaiJam = Math.min(teman.sampaiJam, waktu + 0.8); }
    k.sampaiJam = waktu + 17 + Math.random() * 14;
    return t;
  }
  function dampingi() {
    const target = daftarOrang.filter(x => meja[x.i] && x.a.status === 'kerja').sort((a, b) => (b.a.mulai ?? 0) - (a.a.mulai ?? 0))[0];
    return DAMPING[target?.i ?? 1];
  }
  const kawan = k => daftarOrang.find(x => x !== k && x.tempat !== k.tempat && x.tempat?.kg === k.tempat?.kg && sampai(x));

  // ---------- Tulisan melayang: efek suara versi tulisan, dan obrolan ----------
  const efekWadah = $('#efek'), melayang = [];
  function tulis(teks, x, y, z, kelas = '', umur = 1.1) {
    if (kurangiGerak || kosong || melayang.length > 11) return;
    const el = document.createElement('span'); el.className = 'efek ' + kelas; el.innerHTML = '<b></b>'; el.firstChild.textContent = teks;
    el.style.setProperty('--miring', `${(Math.random() * 16 - 8).toFixed(1)}deg`); el.style.setProperty('--umur', umur + 's');
    efekWadah.append(el); melayang.push({ el, v: new THREE.Vector3(x, y, z), sisa: umur, lebar: kelas === 'omong' ? el.offsetWidth : 0 });
  }
  const dariOrang = (k, teks, kelas, umur) => tulis(teks, k.o.akar.position.x + (kelas ? 0 : 0.35), k.o.akar.position.y + (kelas ? 1.62 : 1.05), k.o.akar.position.z + (kelas ? 0 : 0.25), kelas, umur);
  function langkahTulisan(dt) {
    const w = wadah.clientWidth, h = wadah.clientHeight;
    for (let n = melayang.length; n--;) {
      const m = melayang[n]; m.sisa -= dt; if (m.sisa <= 0) { m.el.remove(); melayang.splice(n, 1); continue; }
      bantu.copy(m.v).project(kamera); let x = (bantu.x + 1) / 2 * w; if (m.lebar && x > 0 && x < w) x = Math.max(16, Math.min(x, w - m.lebar + 4)); // balon obrolan tidak terpotong tepi layar
      m.el.style.transform = `translate(${x.toFixed(1)}px,${((1 - bantu.y) / 2 * h).toFixed(1)}px)`;
    }
  }

  // ---------- Kehidupan kantor: gantian kegiatan, main, ngobrol ----------
  let bagianBola = 0;
  function kehidupan(t, dt) {
    for (const k of daftarOrang) {
      if (!sampai(k)) continue;
      const kg = nganggur(k) ? k.tempat.kg : null;
      if (nganggur(k) && t > k.sampaiJam) { k.tujuan = tempatUntuk(k); continue; }
      if (k.a.asisten && k.a.status === 'kerja' && t > k.sampaiJam) {
        const d = dampingi(); k.sampaiJam = t + 6;
        if (d !== k.tempat) { k.tujuan = d; k.sapa = true; continue; }
        const teman = daftarOrang[DAMPING.indexOf(d)];
        if (k.sapa !== false && teman?.a.status === 'kerja') { k.sapa = false; dariOrang(k, `${teman.a.nama}, ${acakDari(SAPA)}`, 'omong', 2.6); }
      }
      k.efek = (k.efek ?? 1 + Math.random() * 2) - dt;
      if (k.efek > 0) continue;
      k.efek = 1.6 + Math.random() * 2.6;
      if (k.a.status === 'kerja' && meja[k.i]) dariOrang(k, acakDari(EFEK[k.a.id]));
      else if (kg === 'ngobrol' && kawan(k)) {
        // yang di sisi kiri membuka, yang kanan menjawab
        if (k.tempat.p[0] < kawan(k).tempat.p[0]) { const [a, b] = acakDari(OBROLAN), l = kawan(k); dariOrang(k, a, 'omong', 2.4); l.jawab = { teks: b, jam: t + 2.3 }; k.efek = 6.5; }
      } else if (EFEK[kg]) dariOrang(k, acakDari(EFEK[kg]));
      else if (BERDUA.has(kg) && !kawan(k)) { dariOrang(k, kg === 'pingpong' ? 'Siapa lawan gua?' : 'Sini ngobrol', 'omong', 2.2); k.efek = 7; }
    }
    for (const k of daftarOrang) if (k.jawab && t > k.jawab.jam) { if (k.jawab.dimana || (sampai(k) && k.tempat.kg === 'ngobrol')) dariOrang(k, k.jawab.teks, 'omong', 2.4); k.jawab = null; }

    const pemain = daftarOrang.filter(k => nganggur(k) && sampai(k) && k.tempat.kg === 'pingpong');
    bola.visible = pemain.length === 2 && !kosong;
    if (bola.visible) {
      const u = (t / PUTARAN % 1 + 1) % 1 * 2, bagian = Math.floor(u), s = u - bagian, x = -1.12 + 2.24 * s;
      bola.position.set(px + (bagian ? -x : x), s < 0.7 ? 1.08 - 0.28 * s / 0.7 + Math.sin(Math.PI * s / 0.7) * 0.28 : 0.8 + Math.sin((s - 0.7) / 0.3 * Math.PI / 2) * 0.28, pz + Math.sin(t * 0.9) * 0.25);
      if (bagian !== bagianBola) { bagianBola = bagian; tulis('tok', bola.position.x, 1.35, bola.position.z, '', 0.6); }
    }
    const pelompat = daftarOrang.find(k => nganggur(k) && sampai(k) && k.tempat.kg === 'trampolin');
    const tekan = pelompat || (diDalam && loncat()) ? Math.max(0, 1 - Math.abs(Math.sin(t * LOMPAT)) * 4) : 0;
    kain.position.y = 0.31 - tekan * 0.12;
    if (tekan > 0.6 && !kain.kena && Math.random() < 0.6) tulis('boing', tx + 0.6, 0.6, tz + 0.4, '', 0.8); kain.kena = tekan > 0.6;
    dudukan.forEach((g, n) => { const ada = daftarOrang.some(k => nganggur(k) && sampai(k) && k.tempat.kg === 'ayunan' && k.tempat.n === n); g.kuat = damp(g.kuat ?? 0, ada ? 0.46 : 0.03, 1.6, dt); g.sudut = Math.sin(t * AYUN + n * 1.3) * g.kuat; g.rotation.x = -g.sudut; });
  }
  // Trampolin dan ayunan mengangkat badan; begitu pergi, badannya turun lagi ke lantai
  function angkat(k, t, dt) {
    const p = k.o.akar, kg = sampai(k) && nganggur(k) ? k.tempat.kg : null;
    if (kg === 'trampolin') { p.position.y = damp(p.position.y, 0.3 + Math.abs(Math.sin(t * LOMPAT)) * 0.72, 22, dt); p.rotation.x = 0; }
    else if (kg === 'ayunan') { const a = dudukan[k.tempat.n].sudut, [, z] = k.tempat.p; p.position.z = z + Math.sin(a) * TALI; p.position.y = TALI * (1 - Math.cos(a)); p.rotation.x = -a; }
    else { p.position.y = damp(p.position.y, 0, 9, dt); p.rotation.x = damp(p.rotation.x, 0, 9, dt); }
  }
  function langsung(k, t) { k.tempat = t; k.tujuan = k.jalur = null; k.o.akar.position.set(t.p[0], 0, t.p[1]); k.o.akar.rotation.y = t.arah; k.o.langsung(t.pose, t.duduk); }
  function perbarui() {
    for (const k of daftarOrang) {
      if (k.status !== k.a.status) {
        if (k.status && k.a.status === 'selesai' && k.status === 'kerja') dariOrang(k, 'poof!', 'besar', 1.3);
        k.status = k.a.status; k.sampaiJam = 0; k.sapa = true;
        const t = tempatUntuk(k);
        if (!k.tempat || kurangiGerak) langsung(k, t); else k.tujuan = t; // kalau masih jalan, tujuan baru menunggu sampai tiba
      }
      const nunggu = k.a.status === 'nunggu';
      k.el.classList.toggle('nunggu', nunggu);
      k.teks.textContent = k.a.nama;
      k.el.classList.toggle('buka', k.a.id === dipilih);
      k.el.classList.toggle('pilih', k.a.id === dipilih && !nunggu);
    }
    for (const k of daftarMagang) { const p = !k.kosong && k.a.id === dipilih; k.el.classList.toggle('buka', p); k.el.classList.toggle('pilih', p); }
  }

  // Satu langkah gagal: orangnya kaget sebentar. Dibatasi, karena langkah gagal kadang beruntun.
  function panik(id, teks) {
    const k = daftarOrang.find(x => x.a.id === id); if (!k || diam || kosong || waktu < (k.panik ?? 0) + 6) return;
    k.panik = waktu + 5; k.efek = 5.5; dariOrang(k, 'waduh!', 'gagal', 1.6);
    k.jawab = { teks: teks.length > 60 ? teks.slice(0, 59).trimEnd() + '…' : teks, jam: waktu + 1.3, dimana: true };
  }

  // Subagen baru masuk lewat pintu depan; yang selesai pamit lalu keluar
  let magangKini = [];
  function aturMagang(baru) {
    magangKini = baru;
    for (const k of daftarMagang) if (!k.kosong && !k.pulang && !baru.some(m => m.id === k.a.id)) {
      if (kurangiGerak) { lepaskan(k); continue; }
      k.pulang = true; k.tujuan = PINTU; if (!diam) dariOrang(k, 'Beres, kak!', 'omong', 2.4);
    }
    for (const m of baru) {
      let k = daftarMagang.find(x => !x.kosong && !x.pulang && x.a.id === m.id);
      if (!k) {
        k = daftarMagang.find(x => x.kosong); if (!k) continue; // semua bangku masih dipakai: masuk begitu ada yang pulang
        const dipakai = daftarMagang.filter(x => !x.kosong && !x.pulang).map(x => x.meja), i = daftarOrang.findIndex(x => x.a.id === m.mentor);
        k.meja = [i, 0, 1, 2, 3, 4, 5].find(n => meja[n] && !dipakai.includes(n)); k.kosong = k.pulang = false; k.baru = true;
        k.a = { ...k.a, id: m.id }; k.o.akar.traverse(o => { o.userData.id = m.id; });
        const t = DUDUK_MAGANG[k.meja]; if (kurangiGerak || !hidupkan) langsung(k, t); else { langsung(k, PINTU); k.tujuan = t; }
      }
      Object.assign(k.a, m); k.teks.textContent = m.nama;
    }
    hidupkan = true; pasangMagang(); perbarui();
  }
  function lepaskan(k) { k.kosong = true; k.pulang = false; k.tempat = null; k.a.id = ''; }
  let hidupkan = false; // muatan pertama langsung duduk, tidak ikut antre di pintu
  function pasangMagang() {
    for (const k of daftarMagang) {
      const duduk = !k.kosong && !kosong && !k.pulang && sampai(k); k.o.akar.visible = !k.kosong && !kosong; k.el.hidden = !k.o.akar.visible;
      k.bangku.visible = duduk; if (duduk) k.bangku.position.set(k.o.akar.position.x, 0, k.o.akar.position.z);
      if (duduk && k.baru) { k.baru = false; if (!diam) dariOrang(k, 'Permisi, kak.', 'omong', 2.2); }
    }
    meja.forEach((m, i) => { m.laptop.visible = daftarMagang.some(k => k.bangku.visible && k.meja === i); });
  }
  function langkahMagang(t, dt) {
    let adaKosong = false;
    for (const k of daftarMagang) if (!k.kosong) { langkahOrang(k, t, dt); if (k.pulang && sampai(k)) { lepaskan(k); adaKosong = true; } }
    if (adaKosong) aturMagang(magangKini); else pasangMagang(); // yang tadi tidak kebagian bangku sekarang masuk
  }

  // Manajer baru memanggilmu setelah ada yang benar-benar sampai di depan mejanya
  let kunciBos = null, pengumuman = null;
  let cap = 4;
  function langkahBos(t, dt) {
    const tiba = kosong ? [] : daftarOrang.filter(k => k.a.status === 'nunggu' && k.status === 'nunggu' && !k.jalur && !k.tujuan);
    if (pengumuman && t > pengumuman.sampai) pengumuman = null;
    const panggil = tiba.length > 0 || !!pengumuman, o = manajer.o;
    const kunci = `${dipilih === bos.id}|${tiba.map(k => k.a.id + k.a.tanya)}|${pengumuman?.teks}`;
    if (kunci !== kunciBos) {
      kunciBos = kunci;
      manajer.teks.textContent = !panggil ? bos.nama : !tiba.length ? pengumuman.teks : tiba.length > 1 ? `${tiba.length} orang nunggu acc kamu` : `${tiba[0].a.nama}: ${tiba[0].a.tanya || 'minta acc'}`;
      manajer.el.classList.toggle('nunggu', tiba.length > 0); manajer.el.classList.toggle('kabar', !tiba.length && panggil);
      manajer.el.classList.toggle('buka', panggil || dipilih === bos.id);
      manajer.el.classList.toggle('pilih', dipilih === bos.id && !panggil);
    }
    const l = kurangiGerak ? 1e3 : 5;
    kursiBos.position.x = damp(kursiBos.position.x, BOS_X - (panggil ? 0.42 : 0), l, dt);
    o.akar.rotation.y = arahDamp(o.akar.rotation.y, panggil ? 1.0 : Math.PI / 2, l, dt);
    if (kurangiGerak) o.langsung(panggil ? 'lambai' : 'tulis', panggil ? 0 : 0.5);
    else { o.pose(panggil ? 'lambai' : 'tulis', panggil ? 0 : 0.5); o.gerak(t, dt); }
    cap -= dt; if (cap < 0) { cap = 5 + Math.random() * 5; if (!panggil) tulis('cap!', BOS_X + 0.8, 1.15, BOS_Z, '', 1); }
  }

  const arahDamp = (dari, ke, l, dt) => { const d = Math.atan2(Math.sin(ke - dari), Math.cos(ke - dari)); return dari + d * (1 - Math.exp(-l * dt)); };
  const LAJU = 1.75, bantu = new THREE.Vector3();
  function langkahOrang(k, t, dt) {
    const o = k.o;
    if (k.tujuan === k.tempat && !k.jalur) k.tujuan = null;
    if (k.tujuan && !k.jalur) { // berdiri dulu, baru jalan
      k.jalur = jalur(k.tempat, k.tujuan, [o.akar.position.x, o.akar.position.z]);
      k.panjang = k.jalur.getLength(); k.u = 0; k.laju = 0; k.tunda = k.tempat.duduk ? 0.45 : 0.15;
      k.tempat = k.tujuan; k.tujuan = null;
    }
    if (k.jalur) {
      if (k.tunda > 0) { k.tunda -= dt; o.pose('berdiri', 0); }
      else {
        const sisa = (1 - k.u) * k.panjang;
        k.laju = damp(k.laju, sisa < 0.7 ? 0.45 + sisa * 1.6 : LAJU, 5, dt); // mempercepat dan mengerem, tidak mendadak
        k.u = Math.min(1, k.u + k.laju * dt / k.panjang);
        k.jalur.getPointAt(k.u, bantu); o.akar.position.x = bantu.x; o.akar.position.z = bantu.z;
        k.jalur.getTangentAt(Math.min(k.u, 0.999), bantu);
        const akhir = sisa < 0.3;
        o.akar.rotation.y = arahDamp(o.akar.rotation.y, akhir ? k.tempat.arah : Math.atan2(bantu.x, bantu.z), 9, dt);
        o.pose('jalan', 0, k.laju);
        if (k.u >= 1) k.jalur = null;
      }
    } else {
      o.akar.rotation.y = arahDamp(o.akar.rotation.y, k.tempat.arah, 7, dt);
      if (t < k.panik) o.pose('panik', 0);
      else o.pose(k.tempat.kg === 'pingpong' && !kawan(k) ? 'berdiri' : k.tempat.pose, k.tempat.duduk, k.tempat.sisi);
    }
    if (!kurangiGerak) angkat(k, t, dt);
    o.gerak(t, dt);
    const m = meja[k.i]; if (!m) return;
    const diMeja = k.tempat === m.tempat && !k.jalur && !kosong;
    m.putar = damp(m.putar, diMeja ? 0 : 0.7, 5, dt); m.kursi.rotation.y = m.tempat.arah + m.putar;
    m.layar.material.color.setScalar(damp(m.layar.material.color.r, diMeja ? 1 : 0.16, 6, dt));
    if (diMeja) m.tekstur.offset.y -= dt * 0.035 * (1 + Math.sin(t * 0.9 + k.i * 2));
  }

  // ---------- Jalan-jalan: kamu masuk ke kantor, nyamperin orang, dan lihat kerjaannya ----------
  const arah = { x: 0, y: 0, lari: false }; let diDalam = false, jamDiri = 0, lajuDiri = 0, terdekat = null;
  const loncat = () => Math.hypot(diri.o.akar.position.x - TRAMPOLIN[0], diri.o.akar.position.z - TRAMPOLIN[1]) < 0.78;
  function jalanJalan(v) {
    diDalam = v; Object.assign(arah, { x: 0, y: 0, lari: false }); lajuDiri = 0; diri.o.akar.visible = v; diri.el.hidden = !v; terdekat = null; dekati(null);
    if (v) { diri.o.akar.position.set(MASUK[0], 0, MASUK[1]); diri.o.akar.rotation.set(0, Math.PI, 0); diri.o.langsung('berdiri', 0); }
    Object.assign(sasar, v ? { zoom: 0.21, ph: 1.08 } : { zoom: dipilih ? 0.42 : 1, ph: 0.95 });
  }
  function langkahDiri(dt) {
    if (!diDalam) return;
    const p = diri.o.akar.position, kuat = Math.min(1, Math.hypot(arah.x, arah.y)); jamDiri += dt;
    lajuDiri = kurangiGerak ? kuat * 1.9 : damp(lajuDiri, kuat * (arah.lari ? 3.6 : 1.9), 9, dt);
    if (kuat > 0.08) {
      // maju = menjauhi kamera, jadi arah tombol selalu sesuai dengan yang terlihat
      const s = Math.sin(kini.th), c = Math.cos(kini.th), dx = (arah.x * c - arah.y * s) / kuat, dz = (-arah.x * s - arah.y * c) / kuat;
      [p.x, p.z] = melangkah(p.x, p.z, dx * lajuDiri * dt, dz * lajuDiri * dt);
      diri.o.akar.rotation.y = arahDamp(diri.o.akar.rotation.y, Math.atan2(dx, dz), 12, dt);
    }
    const naik = loncat(), mantul = naik && !kurangiGerak && !diam;
    p.y = damp(p.y, naik ? 0.32 + (mantul ? Math.abs(Math.sin(waktu * LOMPAT)) * 0.72 : 0) : 0, naik ? 22 : 9, dt);
    diri.o.pose(mantul ? 'lompat' : kuat > 0.08 ? 'jalan' : 'berdiri', 0, lajuDiri); diri.o.gerak(mantul ? waktu : jamDiri, dt);
    let k = null, jauh = 1.45;
    if (!kosong) for (const x of semuaOrang) { if (x === diri || x.pulang || !x.o.akar.visible) continue; const d = Math.hypot(x.o.akar.position.x - p.x, x.o.akar.position.z - p.z); if (d < jauh) { jauh = d; k = x; } }
    if (k !== terdekat) { terdekat = k; dekati(k?.a ?? null); }
  }
  function sapa() {
    const k = terdekat; if (!k) return;
    const a = k.a, pendek = s => (s.length > 70 ? s.slice(0, 69).trimEnd() + '…' : s), nunggu = daftarOrang.filter(x => x.a.status === 'nunggu').length;
    if (!diam) dariOrang(k, k === manajer ? (nunggu ? `${nunggu} orang nunggu kamu, bos.` : 'Semua aman, bos.') : a.status === 'nunggu' ? pendek(`Nunggu kamu: ${a.tanya || a.tugas}`) : a.status === 'kerja' ? pendek(`Lagi ini: ${a.tugas}`) : 'Lagi santai, bos.', 'omong', 3.6);
    pilih(a.id);
  }

  // ---------- Kamera: semua input mengubah sasaran, kamera menyusul dengan halus ----------
  const PUSAT = new THREE.Vector3(TENGAH, 0.1, 0.2);
  let dasar = 36, dipilih = null, diam = false;
  const sasar = { th: 0.72, ph: 0.95, zoom: 1, pusat: PUSAT.clone() };
  const kini = { th: 0.25, ph: 0.8, zoom: 1.35, pusat: PUSAT.clone() };
  const batasZoom = z => (diDalam ? THREE.MathUtils.clamp(z, 0.13, 0.5) : THREE.MathUtils.clamp(z, 0.26, 1.4));
  function ukur() {
    const w = wadah.clientWidth, h = wadah.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); kamera.aspect = w / h; kamera.updateProjectionMatrix();
    dasar = Math.max(44, 57 / kamera.aspect); // layar tinggi: mundur supaya seluruh lantai muat
  }
  new ResizeObserver(ukur).observe(wadah); ukur();
  function ikuti(id) { dipilih = id; if (!diDalam) sasar.zoom = id ? 0.42 : 1; perbarui(); }

  const jari = new Map(); let geser = 0, jarak = 0;
  kanvas.addEventListener('pointerdown', e => { jari.set(e.pointerId, [e.clientX, e.clientY]); kanvas.setPointerCapture(e.pointerId); geser = 0; jarak = 0; });
  kanvas.addEventListener('pointermove', e => {
    const p = jari.get(e.pointerId);
    if (!p) { kanvas.classList.toggle('kena', !!kena(e)); return; }
    const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; geser += Math.hypot(dx, dy);
    if (jari.size === 2) { const [a, b] = [...jari.values()], j = Math.hypot(a[0] - b[0], a[1] - b[1]); if (jarak) sasar.zoom = batasZoom(sasar.zoom * jarak / j); jarak = j; return; }
    if (geser > 4) kanvas.classList.add('seret');
    sasar.th -= dx * 0.007; if (e.pointerType === 'mouse') sasar.ph = THREE.MathUtils.clamp(sasar.ph - dy * 0.005, 0.35, 1.3);
  });
  const lepas = e => { jari.delete(e.pointerId); jarak = 0; kanvas.classList.remove('seret'); };
  kanvas.addEventListener('pointerup', e => { lepas(e); if (geser < 6) pilih(kena(e)); });
  kanvas.addEventListener('pointercancel', lepas);
  kanvas.addEventListener('wheel', e => { e.preventDefault(); sasar.zoom = batasZoom(sasar.zoom * Math.exp(e.deltaY * 0.0011)); }, { passive: false });
  const sinar = new THREE.Raycaster(), tikus = new THREE.Vector2();
  function kena(e) {
    if (kosong) return null;
    const r = kanvas.getBoundingClientRect(); tikus.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2);
    sinar.setFromCamera(tikus, kamera);
    return sinar.intersectObjects(semuaOrang.filter(k => k !== diri && !k.pulang && k.o.akar.visible).map(k => k.o.akar), true)[0]?.object.userData.id ?? null;
  }
  $('#kiri').addEventListener('click', () => { sasar.th -= Math.PI / 4; });
  $('#kanan').addEventListener('click', () => { sasar.th += Math.PI / 4; });
  $('#dekat').addEventListener('click', () => { sasar.zoom = batasZoom(sasar.zoom * 0.75); });
  $('#jauh').addEventListener('click', () => { sasar.zoom = batasZoom(sasar.zoom / 0.75); });
  $('#awal').addEventListener('click', () => { if (diDalam) keluar(); pilih(null); Object.assign(sasar, { th: sasar.th - Math.atan2(Math.sin(sasar.th - 0.72), Math.cos(sasar.th - 0.72)), ph: 0.95, zoom: 1 }); });

  function langkahKamera(dt) {
    const k = dipilih && semuaOrang.find(x => x.a.id === dipilih);
    if (diDalam) sasar.pusat.set(diri.o.akar.position.x, 0.75, diri.o.akar.position.z); else if (k) sasar.pusat.set(k.o.akar.position.x, 0.7, k.o.akar.position.z); else sasar.pusat.copy(PUSAT);
    const l = kurangiGerak ? 1e3 : 5;
    for (const s of ['th', 'ph', 'zoom']) kini[s] = damp(kini[s], sasar[s], l, dt);
    kini.pusat.lerp(sasar.pusat, 1 - Math.exp(-(kurangiGerak ? 1e3 : diDalam ? 7 : 3.5) * dt));
    const r = dasar * kini.zoom;
    kamera.position.set(kini.pusat.x + r * Math.sin(kini.ph) * Math.sin(kini.th), kini.pusat.y + r * Math.cos(kini.ph), kini.pusat.z + r * Math.sin(kini.ph) * Math.cos(kini.th));
    kamera.lookAt(kini.pusat);
    wadah.classList.toggle('dekat', sasar.zoom < 0.85); // judul minggir saat kamera mendekat
    belakang.scale.y = damp(belakang.scale.y, Math.cos(kini.th) < 0.05 ? 0.04 : 1, l, dt);
    kiri.scale.y = damp(kiri.scale.y, Math.sin(kini.th) < 0.05 ? 0.04 : 1, l, dt);
  }

  // lebar pin dicatat saat berubah saja, supaya peramban tidak menghitung ulang layout tiap frame
  const pantau = new ResizeObserver(es => es.forEach(e => { semuaOrang.find(k => k.el.firstChild === e.target).lebar = e.borderBoxSize[0].inlineSize; }));
  semuaOrang.forEach(k => pantau.observe(k.el.firstChild));
  function langkahPin() {
    const w = wadah.clientWidth, h = wadah.clientHeight;
    for (const k of semuaOrang) {
      k.o.kepala.getWorldPosition(bantu); bantu.y += 0.34; bantu.project(kamera);
      k.px = (bantu.x + 1) / 2 * w; k.py = (1 - bantu.y) / 2 * h;
      // orangnya di luar layar: pinnya ikut hilang, tidak menumpuk di tepi. Panggilan manajer tetap kelihatan.
      k.el.classList.toggle('luar', !(k === manajer && k.el.classList.contains('nunggu')) && (bantu.z > 1 || k.px < -20 || k.px > w + 20 || k.py < -20 || k.py > h + 40));
      // balon pertanyaan jangan sampai keluar layar
      const lebar = k.lebar ?? 36; k.px = Math.min(Math.max(k.px, 24), Math.max(24, w - lebar + 10));
      k.el.style.transform = `translate(${k.px.toFixed(1)}px,${k.py.toFixed(1)}px)`;
      k.el.style.zIndex = k.a.id === dipilih ? 9999 : k === diri ? 0 : k === manajer ? 9998 : Math.round(k.py);
    }
  }

  // Kalau komputernya kewalahan, ketajaman diturunkan sedikit demi sedikit, bukan gerakannya yang patah-patah
  let beban = 0.0167, tahan = performance.now() + 4000;
  function jagaLancar(s, dt) {
    if (s < tahan) return;
    beban += (dt - beban) * 0.02;
    if (beban > 0.0195 && rasio > 1) { rasio = Math.max(1, rasio - 0.25); renderer.setPixelRatio(rasio); ukur(); beban = 0.0167; tahan = s + 2000; }
  }
  let lalu = performance.now();
  function bingkai(s) {
    requestAnimationFrame(bingkai);
    const dt = Math.min((s - lalu) / 1000, 0.05); lalu = s;
    if (dt <= 0) return;
    jagaLancar(s, dt);
    if (!diam) { waktu += dt; gerak.forEach(f => f(waktu, dt)); if (!kurangiGerak && !kosong) kehidupan(waktu, dt); daftarOrang.forEach(k => langkahOrang(k, waktu, dt)); langkahMagang(waktu, dt); langkahBos(waktu, dt); }
    suasana(dt); langkahDiri(dt); langkahKamera(dt); renderer.render(scene, kamera); langkahPin(); if (!diam) langkahTulisan(dt);
  }
  perbarui();
  daftarOrang.forEach(k => langkahOrang(k, 0, 0.016)); langkahBos(0, 0.016); gerak.forEach(f => f(0, 0));
  requestAnimationFrame(bingkai);

  return {
    perbarui() { perbarui(); if (kurangiGerak) { daftarOrang.forEach(k => langkahOrang(k, waktu, 0.016)); langkahBos(waktu, 0.016); } },
    ikuti(id) { ikuti(id); langkahBos(waktu, 0.001); }, jalanJalan, sapa, arah(x, y, lari) { Object.assign(arah, { x, y, lari }); }, jeda(v) { diam = v; },
    umumkan(teks) { pengumuman = { teks, sampai: waktu + 14 }; if (kurangiGerak) langkahBos(waktu, 0.016); },
    gantiSuasana() { dipaksa = namaSuasana === 'malam' ? 'siang' : 'malam'; },
    panik, magang(baru) { aturMagang(baru); if (kurangiGerak) langkahMagang(waktu, 0.016); },
    // apa yang terlihat di kantor sekarang, untuk kartu detail
    lagi(id) { const g = daftarMagang.find(x => !x.kosong && x.a.id === id); if (g) return sampai(g) ? `Duduk di meja ${daftarOrang[g.meja].a.nama}` : 'Baru datang'; const k = daftarOrang.find(x => x.a.id === id); if (!k) return ''; if (!sampai(k)) return 'Lagi jalan'; if (!nganggur(k)) return k.a.status === 'nunggu' ? `Di meja ${bos.nama}` : meja[k.i] ? 'Di mejanya' : `Di samping ${daftarOrang[DAMPING.indexOf(k.tempat)]?.a.nama ?? 'meja'}`; const l = BERDUA.has(k.tempat.kg) && kawan(k); return LAGI[k.tempat.kg] + (l ? ` sama ${l.a.nama}` : ''); },
    kosongkan(v) { kosong = v; bola.visible = false; melayang.splice(0).forEach(m => m.el.remove()); pinWadah.classList.toggle('kosong', v); semuaOrang.forEach(k => { if (k !== diri) k.o.akar.visible = !v; }); pasangMagang(); meja.forEach(m => m.layar.material.color.setScalar(v ? 0.16 : 1)); },
  };
}
