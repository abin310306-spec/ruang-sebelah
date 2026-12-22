import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const bahan = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 });

// Menggabungkan semua mesh polos di bawah `akar` jadi satu, warnanya pindah ke titik sudut.
// Objek dengan userData.hidup (bergerak sendiri) dilewati beserta isinya.
export function gabung(akar) {
  akar.updateMatrixWorld(true);
  const balik = akar.matrixWorld.clone().invert(), kumpulan = { true: [], false: [] }, buang = [];
  (function telusur(o) {
    for (const c of o.children) {
      if (c.userData.hidup) continue;
      if (c.isMesh && c.material.userData.polos) {
        const g = c.geometry.index ? c.geometry.toNonIndexed() : c.geometry.clone();
        g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(balik, c.matrixWorld));
        for (const n of Object.keys(g.attributes)) if (n !== 'position' && n !== 'normal') g.deleteAttribute(n);
        g.clearGroups();
        const n = g.attributes.position.count, w = new Float32Array(n * 3), { r, g: h, b } = c.material.color;
        for (let i = 0; i < n; i++) { w[i * 3] = r; w[i * 3 + 1] = h; w[i * 3 + 2] = b; }
        g.setAttribute('color', new THREE.BufferAttribute(w, 3));
        kumpulan[c.castShadow].push(g); buang.push(c);
      }
      telusur(c);
    }
  })(akar);
  buang.forEach(m => m.removeFromParent());
  for (const k of ['true', 'false']) if (kumpulan[k].length) {
    const m = new THREE.Mesh(mergeGeometries(kumpulan[k]), bahan);
    m.castShadow = k === 'true'; m.receiveShadow = true; akar.add(m);
  }
}
