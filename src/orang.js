import * as THREE from 'three';
import { gabung } from './gabung.js';
const { damp } = THREE.MathUtils;

// Orang dengan sendi: pinggul, lutut, bahu, siku, leher. Pose cuma mengubah sudut sasaran,
// lalu tiap sendi menyusul dengan halus, jadi perpindahan antar pose tidak pernah melompat.
// Arah depan = +z. Sudut x negatif mengayun tangan dan kaki ke depan.
// Irama yang dipakai bareng oleh orang dan bendanya (detik per putaran, radian per detik)
export const PUTARAN = 1.5, LOMPAT = 3.1, AYUN = 2.1;

export function buatOrang(a, i, mat) {
  const akar = new THREE.Group(), pinggul = new THREE.Group(), dada = new THREE.Group(), kepala = new THREE.Group();
  const CELANA = a.jas ?? a.celana ?? ['#3D4450', '#5A4A3C', '#39424A', '#6A5B4A', '#3B3A44', '#4C5648'][i % 6];
  const isi = (g, c, x, y, z, induk) => { const m = new THREE.Mesh(g, mat(c)); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; induk.add(m); return m; };
  const kapsul = (r, p) => new THREE.CapsuleGeometry(r, p, 6, 14);
  akar.add(pinggul); pinggul.add(dada); dada.add(kepala);

  isi(kapsul(0.145, 0.04), CELANA, 0, 0.03, 0, pinggul).scale.z = 0.85;
  isi(kapsul(0.165, 0.2), a.warna, 0, 0.22, 0, dada).scale.z = 0.82;
  isi(new THREE.CylinderGeometry(0.055, 0.06, 0.1, 14), a.kulit, 0, 0.42, 0, dada);
  if (a.jas) { // kemeja, dasi dan kerah jas di dada
    isi(new THREE.SphereGeometry(0.1, 18, 14), '#F7F2E8', 0, 0.3, 0.068, dada).scale.set(0.72, 1.25, 0.75);
    for (const s of [-1, 1]) { const k = isi(new THREE.BoxGeometry(0.05, 0.24, 0.02), '#1D2230', s * 0.068, 0.27, 0.133, dada); k.rotation.set(-0.12, s * 0.35, s * -0.3); }
    isi(new THREE.SphereGeometry(0.024, 10, 8), a.dasi, 0, 0.375, 0.128, dada);
    const d = isi(new THREE.ConeGeometry(0.034, 0.2, 4), a.dasi, 0, 0.262, 0.146, dada); d.rotation.x = Math.PI; d.scale.z = 0.4;
  }
  kepala.position.y = 0.46;
  isi(new THREE.SphereGeometry(0.165, 26, 20), a.kulit, 0, 0.13, 0, kepala).scale.set(0.95, 1.05, 0.95);
  for (const s of [-1, 1]) isi(new THREE.SphereGeometry(0.018, 8, 8), '#2A211D', s * 0.058, 0.135, 0.15, kepala).castShadow = false;
  // rambut: tempurung miring ke belakang, bentuknya beda-beda
  const rambut = isi(new THREE.SphereGeometry(0.182, 26, 16, 0, Math.PI * 2, 0, Math.PI * 0.52), a.rambut, 0, 0.145, -0.012, kepala); rambut.rotation.x = -0.42;
  if (i % 3 === 1) isi(new THREE.SphereGeometry(0.08, 16, 12), a.rambut, 0, 0.32, -0.08, kepala);
  if (i % 3 === 2) isi(kapsul(0.1, 0.12), a.rambut, 0, 0.05, -0.1, kepala).scale.set(1.35, 1, 0.7);

  if (a.asisten) { // Jarvis: headset dengan lampu kecil, dasi kupu-kupu
    const pita = isi(new THREE.TorusGeometry(0.178, 0.014, 8, 28, Math.PI), '#26231E', 0, 0.15, -0.01, kepala); pita.scale.set(1, 1.08, 1);
    for (const s of [-1, 1]) isi(new THREE.CylinderGeometry(0.05, 0.05, 0.035, 18), '#26231E', s * 0.172, 0.14, -0.01, kepala).rotation.z = Math.PI / 2;
    isi(new THREE.SphereGeometry(0.018, 10, 8), '#5FC3E4', 0.194, 0.14, -0.01, kepala);
    for (const s of [-1, 1]) { const k = isi(new THREE.ConeGeometry(0.03, 0.062, 4), '#26231E', s * 0.03, 0.37, 0.135, dada); k.rotation.z = s * Math.PI / 2; k.scale.z = 0.5; }
  }

  const lengan = s => {
    const bahu = new THREE.Group(), siku = new THREE.Group(); bahu.position.set(s * 0.185, 0.33, 0); dada.add(bahu);
    isi(kapsul(0.052, 0.13), a.warna, 0, -0.09, 0, bahu); siku.position.y = -0.19; bahu.add(siku);
    isi(kapsul(a.jas ? 0.048 : 0.042, 0.12), a.jas ?? a.kulit, 0, -0.08, 0, siku); isi(new THREE.SphereGeometry(0.052, 12, 10), a.kulit, 0, -0.175, 0, siku);
    return { bahu, siku, s };
  };
  const kaki = s => {
    const paha = new THREE.Group(), lutut = new THREE.Group(); paha.position.set(s * 0.082, 0, 0); pinggul.add(paha);
    isi(kapsul(0.072, 0.15), CELANA, 0, -0.11, 0, paha); lutut.position.y = -0.245; paha.add(lutut);
    isi(kapsul(0.058, 0.16), CELANA, 0, -0.11, 0, lutut); isi(kapsul(0.055, 0.09), a.jas ? '#1F1B19' : '#F2EBDD', 0, -0.24, 0.045, lutut).rotation.x = Math.PI / 2;
    return { paha, lutut, s };
  };
  const L = lengan(1), R = lengan(-1), KL = kaki(1), KR = kaki(-1);
  const cangkir = isi(new THREE.CylinderGeometry(0.05, 0.042, 0.095, 16), '#F4EDDF', 0, -0.2, 0.06, R.siku); cangkir.rotation.x = 1.35; cangkir.visible = false;
  const bet = isi(new THREE.CylinderGeometry(0.1, 0.1, 0.018, 20), '#C0392B', 0, -0.31, 0.02, R.siku); bet.rotation.set(0, 0, Math.PI / 2); bet.visible = false;
  const tablet = isi(new THREE.BoxGeometry(0.2, 0.015, 0.27), '#26231E', 0.05, -0.2, 0.1, L.siku); tablet.rotation.x = 1.25; tablet.visible = false;
  for (const o of [cangkir, bet, tablet]) o.userData.hidup = true;
  const sendi = [pinggul, dada, kepala, L.bahu, L.siku, R.bahu, R.siku, KL.paha, KL.lutut, KR.paha, KR.lutut];
  sendi.forEach(o => { o.userData.hidup = true; }); sendi.forEach(gabung);

  let nama = 'berdiri', duduk = 0, laju = 0, fase = i * 1.7, sisi = 0;
  // sendi: [bahu x, bahu z, siku] kiri dan kanan, [paha, lutut] kiri dan kanan, badan [x, y], leher [x, y], tinggi pinggul
  const s = { lx: 0, lz: 0, ls: 0, rx: 0, rz: 0, rs: 0, plx: 0, pls: 0, prx: 0, prs: 0, dx: 0, dy: 0, kx: 0, ky: 0, y: 0.555 };

  function sasaran(t) {
    const n = Math.sin(t * 1.6 + i), q = { lx: 0.03, lz: 0.1, ls: -0.15, rx: 0.03, rz: -0.1, rs: -0.15, plx: 0, pls: 0.02, prx: 0, prs: 0.02, dx: 0, dy: 0, kx: 0, ky: Math.sin(t * 0.5 + i * 2) * 0.25, y: 0.555 + n * 0.003 };
    if (duduk) Object.assign(q, { y: duduk + 0.075, plx: -1.5, prx: -1.5, pls: 1.5, prs: 1.5 });
    if (nama === 'jalan') {
      const f = Math.sin(fase), g = Math.cos(fase), k = Math.min(1, laju / 1.6);
      Object.assign(q, { plx: -f * 0.62 * k, prx: f * 0.62 * k, pls: 0.12 + Math.max(0, g) * 0.95 * k, prs: 0.12 + Math.max(0, -g) * 0.95 * k,
        lx: f * 0.6 * k, rx: -f * 0.6 * k, ls: -0.45, rs: -0.45, dx: 0.06 * k, dy: f * 0.1 * k, ky: -f * 0.08 * k, y: 0.545 + Math.abs(g) * 0.03 * k });
    } else if (nama === 'ketik') {
      // mengetik dengan jeda mikir: tangan berhenti dan kepala sedikit mendongak
      const mikir = Math.sin(t * 0.45 + i * 2.1) > 0.72, kt = mikir ? 0 : 1;
      Object.assign(q, { lx: -0.62 + Math.sin(t * 15 + i) * 0.045 * kt, rx: -0.62 + Math.sin(t * 13 + i * 3) * 0.045 * kt, lz: -0.12, rz: 0.12, ls: -0.92 + Math.sin(t * 17) * 0.06 * kt, rs: -0.92 + Math.sin(t * 19 + 1) * 0.06 * kt,
        dx: 0.1 + n * 0.012, kx: mikir ? -0.16 : 0.1, ky: mikir ? 0.35 : Math.sin(t * 0.8 + i) * 0.1 });
      if (mikir) Object.assign(q, { rx: -1.0, rz: 0.25, rs: -1.95 });
    } else if (nama === 'pingpong') {
      // tangan mengayun tepat saat bola sampai di sisinya
      const u = ((t / PUTARAN + sisi / 2) % 1 + 1) % 1, pukul = Math.exp(-(Math.min(u, 1 - u) ** 2) * 90);
      Object.assign(q, { rx: -0.75 - pukul * 0.7, rz: -0.35 + pukul * 0.6, rs: -0.75, lx: -0.3, ls: -0.7, dx: 0.14, dy: -0.25 + pukul * 0.55, plx: -0.25, pls: 0.35, prx: -0.15, prs: 0.3, y: 0.53 + Math.abs(Math.sin(t * 5 + i)) * 0.02, ky: Math.sin(t * Math.PI * 2 / PUTARAN) * 0.12 });
    } else if (nama === 'lompat') {
      const f = Math.abs(Math.sin(t * LOMPAT)); // 0 di kain trampolin, 1 di puncak
      Object.assign(q, { lx: -0.2, lz: 0.5 + f * 1.9, rx: -0.2, rz: -0.5 - f * 1.9, ls: -0.2, rs: -0.2, plx: -0.5 * f, prx: -0.25 * f, pls: 0.25 + 0.7 * f, prs: 0.25 + 0.5 * f, kx: -0.1 });
    } else if (nama === 'ayun') {
      const f = Math.sin(t * AYUN + sisi);
      Object.assign(q, { lx: -1.15, lz: 0.32, ls: -1.35, rx: -1.15, rz: -0.32, rs: -1.35, pls: 0.9 - f * 0.75, prs: 0.9 - f * 0.75, dx: -0.08 - f * 0.12, kx: 0.05 });
    } else if (nama === 'ngobrol') {
      const g = Math.sin(t * 2.4 + i * 2) > 0.1; // gantian gerak tangan
      Object.assign(q, { rx: g ? -0.9 : -0.2, rz: g ? -0.2 + Math.sin(t * 6) * 0.15 : 0.05, rs: g ? -1.0 + Math.sin(t * 5) * 0.2 : -0.5, lx: -0.15, ls: -0.5, kx: Math.sin(t * 2.4 + i) * 0.07, ky: Math.sin(t * 0.9 + i) * 0.12 });
    } else if (nama === 'arahin') {
      const g = Math.sin(t * 0.9) > 0.2;
      Object.assign(q, { lx: -0.55, lz: -0.05, ls: -1.0, rx: g ? -1.2 : -0.5, rz: 0.05, rs: g ? -0.25 + Math.sin(t * 5) * 0.08 : -1.3, kx: g ? 0.05 : 0.22, ky: 0 });
    } else if (nama === 'baca') {
      Object.assign(q, { lx: -0.7, lz: -0.12, ls: -1.1, rx: -0.7, rz: 0.12, rs: -1.1 + Math.max(0, Math.sin(t * 0.8 + i)) ** 12 * 0.5, kx: 0.28, ky: 0 });
    } else if (nama === 'elus') {
      Object.assign(q, { y: 0.33, plx: -1.75, prx: -1.35, pls: 2.1, prs: 1.9, dx: 0.45, rx: -1.0 + Math.sin(t * 2.6) * 0.14, rz: 0.1, rs: -0.25, lx: -0.6, ls: -0.9, kx: 0.15, ky: 0 });
    } else if (nama === 'tulis') {
      // tanda tangan berkas, sesekali menengadah melihat kantor
      const lihat = Math.sin(t * 0.4) > 0.55;
      Object.assign(q, { lx: -0.6, lz: -0.1, ls: -0.95, rx: -0.72 + Math.sin(t * 5) * (lihat ? 0 : 0.05), rz: 0.14, rs: -0.85 + Math.sin(t * 7) * (lihat ? 0 : 0.06), dx: 0.08, kx: lihat ? -0.06 : 0.24, ky: lihat ? Math.sin(t * 0.8) * 0.45 : -0.06 });
    } else if (nama === 'lapor') {
      Object.assign(q, { lx: -0.55, lz: -0.05, ls: -1.35, rx: -0.55, rz: 0.05, rs: -1.35, kx: 0.04 + Math.max(0, Math.sin(t * 1.1 + i)) * 0.1, ky: 0 });
    } else if (nama === 'lambai') {
      const ayun = Math.sin(t * 0.55) > -0.35; // melambai, lalu istirahat sebentar
      Object.assign(q, { dx: 0, dy: Math.sin(t * 0.9) * 0.06, ky: Math.sin(t * 0.7) * 0.12 });
      if (ayun) Object.assign(q, { lx: -0.15, lz: 2.45 + Math.sin(t * 7) * 0.22, ls: -0.35, y: 0.555 + Math.abs(Math.sin(t * 3.5)) * 0.018, kx: -0.08 });
      else Object.assign(q, { rx: -0.35, rz: 0.1, rs: -1.3, lx: -0.35, lz: -0.1, ls: -1.3 });
    } else if (nama === 'panik') {
      // dua tangan di kepala, badan goyang, kepala geleng-geleng
      Object.assign(q, { lx: -2.5, lz: 0.55, ls: -2.0, rx: -2.5, rz: -0.55, rs: -2.0, dy: Math.sin(t * 7) * 0.22, dx: 0.1, ky: Math.sin(t * 9) * 0.35, kx: 0.12, plx: Math.sin(t * 14) * 0.12, prx: -Math.sin(t * 14) * 0.12, pls: 0.2, prs: 0.2, y: 0.54 + Math.abs(Math.sin(t * 14)) * 0.02 });
    } else if (nama === 'santai') {
      Object.assign(q, { dx: -0.2 + n * 0.012, plx: -1.42, prx: -1.62, pls: 1.35, prs: 1.05, lx: -0.25, lz: 0.55, ls: -0.55, rx: -0.45, rz: -0.12, rs: -0.75, kx: 0.05 });
    } else if (nama === 'ngopi') {
      const seruput = Math.sin(t * 0.6 + i) > 0.6;
      Object.assign(q, { rx: seruput ? -1.05 : -0.45, rz: 0.12, rs: seruput ? -1.75 : -1.2, kx: seruput ? -0.12 : 0, dy: Math.sin(t * 0.4) * 0.1, plx: 0.02, pls: 0.05 });
    }
    return q;
  }
  function pasang() {
    L.bahu.rotation.set(s.lx, 0, s.lz); L.siku.rotation.x = s.ls; R.bahu.rotation.set(s.rx, 0, s.rz); R.siku.rotation.x = s.rs;
    KL.paha.rotation.x = s.plx; KL.lutut.rotation.x = s.pls; KR.paha.rotation.x = s.prx; KR.lutut.rotation.x = s.prs;
    dada.rotation.set(s.dx, s.dy, 0); kepala.rotation.set(s.kx, s.ky, 0); pinggul.position.y = s.y;
  }
  return {
    akar, kepala,
    pose(n, d, v = 0) { nama = n; duduk = d; if (n === 'jalan') laju = v; else sisi = v; cangkir.visible = n === 'ngopi'; bet.visible = n === 'pingpong'; tablet.visible = !!a.asisten && n === 'arahin'; },
    langsung(n, d) { nama = n; duduk = d; Object.assign(s, sasaran(0)); pasang(); },
    gerak(t, dt) {
      if (nama === 'jalan') fase += laju * dt * 5.6; // langkah mengikuti kecepatan, supaya kaki tidak meluncur
      const q = sasaran(t), l = nama === 'jalan' || nama === 'pingpong' ? 16 : 8;
      for (const k in s) s[k] = damp(s[k], q[k], l, dt);
      pasang();
    },
  };
}
