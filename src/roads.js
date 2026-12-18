import * as THREE from 'three';
import { prop } from './assets.js';
import { textTexture } from './fx.js';
import { t } from './i18n.js';

// Şehrin yol ağı (2.2): ana cadde ve arka yol uçlarda bulvarlarla birleşir, kuzeyde Enerji yolu,
// aralarda sokaklar; doğuda otoyolun şehre girdiği göbek kavşak. Hepsi eksene paralel parçalar.
// Trafik (traffic.js) bu düğümlerden rota kurar: araçlar otoyoldan gelir, şehirde tur atıp otoyoldan çıkar.
// Sağdan akış: gidiş yönünün sağındaki şeritte (ana caddede doğuya giden z 21.4, batıya giden z 18.6).

export const RB = { x: 170, z: 20, r: 12, island: 5.5, lane: 8.6 }; // göbek kavşak
export const HWY = { from: RB.x, to: 470, z: 20, w: 10 };           // otoyol (şehir dışı)

/** Yol parçaları: [x0, z0] → [x1, z1] (yatay ya da dikey), w genişlik. */
export const ROADS = [
  { id: 'main', a: [-157, 20], b: [RB.x, 20], w: 6, name: t('Cumhuriyet Caddesi') },
  { id: 'back', a: [-157, -32], b: [RB.x, -32], w: 5, name: t('Toptancılar Yolu') },
  { id: 'energy', a: [-157, -95], b: [RB.x, -95], w: 5, name: t('Enerji Yolu') },
  { id: 'west', a: [-157, -95], b: [-157, 20], w: 6, name: t('Batı Bulvarı') },
  { id: 'east', a: [RB.x, -95], b: [RB.x, 20], w: 6, name: t('Doğu Bulvarı') },
  { id: 'bazaar', a: [-101, -95], b: [-101, 20], w: 5, name: t('Çarşı Sokağı') },
  { id: 'valley', a: [50, -95], b: [50, -32], w: 5, name: t('Vadi Sokağı') },
  { id: 'campus', a: [106, -95], b: [106, 20], w: 5, name: t('Kampüs Sokağı') },
  { id: 'village', a: [72, -142], b: [72, -95], w: 5, name: t('Köy Yolu') },
  { id: 'coastSt', a: [58, 20], b: [58, 47], w: 5, name: t('Liman Sokağı') },
  { id: 'coastSpur', a: [RB.x, 20], b: [RB.x, 47], w: 6, name: t('Sahil Bağlantısı') },
  { id: 'coast', a: [58, 47], b: [RB.x, 47], w: 5, name: t('Sahil Yolu') },
];

const ASPHALT = 0x5b6470;

function seg(r) {
  const [x0, z0] = r.a;
  const [x1, z1] = r.b;
  return { minX: Math.min(x0, x1), maxX: Math.max(x0, x1), minZ: Math.min(z0, z1), maxZ: Math.max(z0, z1), horiz: z0 === z1 };
}

/** Kavşaklar: yatay ve dikey yolların kesiştiği / birleştiği noktalar. */
export function junctions() {
  const out = [];
  const hs = ROADS.filter((r) => seg(r).horiz);
  const vs = ROADS.filter((r) => !seg(r).horiz);
  for (const h of hs) {
    const sh = seg(h);
    for (const v of vs) {
      const sv = seg(v);
      const x = sv.minX;
      const z = sh.minZ;
      if (x >= sh.minX - 0.1 && x <= sh.maxX + 0.1 && z >= sv.minZ - 0.1 && z <= sv.maxZ + 0.1) {
        if (Math.hypot(x - RB.x, z - RB.z) < 1) continue; // göbek kavşak ayrı çizilir
        out.push({ x, z, h, v });
      }
    }
  }
  return out;
}

/** Nokta bir yolun (ya da kavşağın) üstünde mi? (ağaç/süs yerleşimi için) */
export function onRoad(x, z, margin = 0) {
  for (const r of ROADS) {
    const s = seg(r);
    const hw = r.w / 2 + margin;
    if (x >= s.minX - hw && x <= s.maxX + hw && z >= s.minZ - hw && z <= s.maxZ + hw) return true;
  }
  if (Math.hypot(x - RB.x, z - RB.z) < RB.r + margin) return true;
  if (x >= HWY.from && Math.abs(z - HWY.z) < HWY.w / 2 + margin) return true;
  return false;
}

/** Sağdan akışta, d yönünde gidenin sağı. */
const right = (dx, dz) => [-dz, dx];
const unit = (ax, az, bx, bz) => {
  const d = Math.hypot(bx - ax, bz - az) || 1;
  return [Math.sign(Math.round((bx - ax) / d)), Math.sign(Math.round((bz - az) / d))];
};
const laneOff = (x, z, d) => {
  // bu noktadaki yolun şerit kayması (geniş yolda daha fazla)
  const r = ROADS.find((q) => {
    const s = seg(q);
    return d[1] === 0 ? s.horiz && Math.abs(s.minZ - z) < 0.1 && x >= s.minX - 1 && x <= s.maxX + 1
      : !s.horiz && Math.abs(s.minX - x) < 0.1 && z >= s.minZ - 1 && z <= s.maxZ + 1;
  });
  return r ? r.w * 0.23 : 1.4;
};

/**
 * Düğüm listesinden (yol ortası noktaları) şeritli rota: dönüşlerde köşe noktası, göbek kavşakta
 * saat yönünün tersine yay. İlk ve son nokta yolun ucunda. Düz geçilen düğümler atlanabilir.
 */
export function route(nodes) {
  const pts = [];
  for (let i = 0; i < nodes.length; i++) {
    const [x, z] = nodes[i];
    const prev = nodes[i - 1];
    const next = nodes[i + 1];
    const din = prev ? unit(prev[0], prev[1], x, z) : null;
    const dout = next ? unit(x, z, next[0], next[1]) : null;
    const isRB = Math.hypot(x - RB.x, z - RB.z) < 1;
    if (isRB && din && dout) {
      pts.push(...roundabout(din, dout));
      continue;
    }
    if (!din) {
      const o = laneOff(x, z, dout);
      const [rx, rz] = right(...dout);
      pts.push([x + rx * o, z + rz * o]);
    } else if (!dout) {
      const o = laneOff(x, z, din);
      const [rx, rz] = right(...din);
      pts.push([x + rx * o, z + rz * o]);
    } else if (din[0] === dout[0] && din[1] === dout[1]) {
      continue; // düz geçiş
    } else {
      const o1 = laneOff(prev[0] + (x - prev[0]) * 0.5, prev[1] + (z - prev[1]) * 0.5, din);
      const o2 = laneOff(x + (next[0] - x) * 0.5, z + (next[1] - z) * 0.5, dout);
      const [r1x, r1z] = right(...din);
      const [r2x, r2z] = right(...dout);
      pts.push([x + r1x * o1 + r2x * o2, z + r1z * o1 + r2z * o2]);
    }
  }
  return pts;
}

/** Göbek kavşakta giriş yönünden çıkış yönüne yay (ekranda saat yönünün tersi, kuzey yukarı). */
function roundabout(din, dout) {
  // Kol açısı: doğu 0, kuzey 90 (−z), batı 180, güney 270
  const armOf = (d) => Math.atan2(-d[1], d[0]);
  const R = RB.lane;
  const delta = Math.asin(1.38 / R); // yay uçları şerit çizgisine (yol ortasından 1.38) oturur
  const a0 = armOf([-din[0], -din[1]]) + delta; // geldiği kol (gelen yönün tersi) + sağ şerit
  let a1 = armOf(dout) - delta;
  while (a1 <= a0) a1 += Math.PI * 2;
  const pts = [];
  const steps = Math.max(3, Math.ceil((a1 - a0) / 0.35));
  for (let i = 0; i <= steps; i++) {
    const a = a0 + ((a1 - a0) * i) / steps;
    pts.push([RB.x + Math.cos(a) * R, RB.z - Math.sin(a) * R]);
  }
  return pts;
}

/** Yol ağını sahneye çizer: asfalt, şerit çizgileri, yaya geçitleri, göbek kavşak, otoyol, ışıklar. */
export function buildRoads(scene) {
  const root = new THREE.Group();
  root.name = 'roads';
  scene.add(root);
  const asphalt = new THREE.MeshStandardMaterial({ color: ASPHALT, roughness: 1 });
  const plane = (w, d, x, z, y, mat) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, y, z);
    m.receiveShadow = true;
    root.add(m);
    return m;
  };
  const J = junctions();
  // Ana caddenin kaldırımları (kuzey z 15.5, güney z 25.3): sokak ağızlarında kesilir
  const walk = new THREE.MeshStandardMaterial({ color: 0xd9cfb8, roughness: 1 });
  const main = ROADS[0];
  for (const [z, north] of [[15.5, true], [25.3, false]]) {
    const gaps = ROADS.filter((r) => !seg(r).horiz && (north ? seg(r).minZ < main.a[1] - 1 : seg(r).maxZ > main.a[1] + 1)
      && seg(r).minX > main.a[0] - 1 && seg(r).minX < main.b[0] + 1).map((r) => [seg(r).minX - r.w / 2, seg(r).minX + r.w / 2]);
    gaps.push([main.a[0] - 9, main.a[0] + 3], [RB.x - RB.r - 0.5, RB.x + 99]);
    gaps.sort((p, q) => p[0] - q[0]);
    let x = main.a[0] - 9;
    for (const [g0, g1] of gaps) {
      if (g0 > x + 0.5) plane(g0 - x, 3, (x + g0) / 2, z, -0.01, walk);
      x = Math.max(x, g1);
    }
  }
  // Asfalt (uçlar yarım genişlik uzar: köşeler dolu olsun)
  for (const r of ROADS) {
    const s = seg(r);
    const hw = r.w / 2;
    if (s.horiz) plane(s.maxX - s.minX + r.w, r.w, (s.minX + s.maxX) / 2, s.minZ, -0.012, asphalt);
    else plane(r.w, s.maxZ - s.minZ + r.w, s.minX, (s.minZ + s.maxZ) / 2, -0.012, asphalt);
    void hw;
  }
  // Otoyol: geniş, ortada sarı çift çizgi; şehir dışındaki çimen uzantısı
  plane(HWY.to - HWY.from + 40, 140, (HWY.from + HWY.to) / 2 + 40, HWY.z, -0.021, new THREE.MeshStandardMaterial({ color: 0x86c96b, roughness: 1 }));
  plane(HWY.to - HWY.from, HWY.w, (HWY.from + HWY.to) / 2, HWY.z, -0.0125, asphalt);
  const yellow = new THREE.MeshBasicMaterial({ color: 0xf2c84b });
  for (const dz of [-0.22, 0.22]) plane(HWY.to - HWY.from - RB.r, 0.18, (HWY.from + RB.r + HWY.to) / 2, HWY.z + dz, -0.006, yellow);

  // Kesikli şerit çizgileri (tek InstancedMesh)
  const dashes = [];
  const inJunction = (x, z, pad) => J.some((j) => Math.abs(x - j.x) < (j.v.w / 2 + pad) && Math.abs(z - j.z) < (j.h.w / 2 + pad))
    || Math.hypot(x - RB.x, z - RB.z) < RB.r + 1.5;
  for (const r of ROADS) {
    const s = seg(r);
    if (s.horiz) {
      for (let x = s.minX + 3; x <= s.maxX - 1; x += 6) if (!inJunction(x, s.minZ, 2.5)) dashes.push([x, s.minZ, 0]);
    } else {
      for (let z = s.minZ + 3; z <= s.maxZ - 1; z += 6) if (!inJunction(s.minX, z, 2.5)) dashes.push([s.minX, z, Math.PI / 2]);
    }
  }
  for (let x = HWY.from + RB.r + 3; x < HWY.to; x += 6) for (const dz of [-2.5, 2.5]) dashes.push([x, HWY.z + dz, 0]);
  const white = new THREE.MeshBasicMaterial({ color: 0xf2f2f2 });
  const dm = new THREE.InstancedMesh(new THREE.PlaneGeometry(2.6, 0.25), white, dashes.length);
  const o = new THREE.Object3D();
  dashes.forEach(([x, z, ry], i) => {
    o.position.set(x, -0.005, z);
    o.rotation.set(-Math.PI / 2, 0, ry);
    o.updateMatrix();
    dm.setMatrixAt(i, o.matrix);
  });
  root.add(dm);

  // Yaya geçitleri: kavşağa giren her kolda zebra
  const zebra = [];
  const addZebra = (cx, cz, alongX, width) => {
    // alongX: yol x boyunca uzanıyor → çizgiler x'e paralel, yol genişliği boyunca dizilir
    for (let k = -width / 2 + 0.6; k <= width / 2 - 0.5; k += 0.9) zebra.push(alongX ? [cx, cz + k, 0] : [cx + k, cz, Math.PI / 2]);
  };
  for (const j of J) {
    const hs = seg(j.h);
    const vs = seg(j.v);
    const offX = j.v.w / 2 + 1.3;
    const offZ = j.h.w / 2 + 1.3;
    if (j.x - offX > hs.minX) addZebra(j.x - offX, j.z, true, j.h.w);
    if (j.x + offX < hs.maxX) addZebra(j.x + offX, j.z, true, j.h.w);
    if (j.z - offZ > vs.minZ) addZebra(j.x, j.z - offZ, false, j.v.w);
    if (j.z + offZ < vs.maxZ) addZebra(j.x, j.z + offZ, false, j.v.w);
  }
  const zm = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.6, 0.45), white, zebra.length);
  zebra.forEach(([x, z, ry], i) => {
    o.position.set(x, -0.004, z);
    // çizgi uzun kenarı yol yönünde
    o.rotation.set(-Math.PI / 2, 0, ry);
    o.updateMatrix();
    zm.setMatrixAt(i, o.matrix);
  });
  root.add(zm);

  // Göbek kavşak: asfalt daire, çimenli ada, ortada anıt ve ağaç
  const ring = new THREE.Mesh(new THREE.CircleGeometry(RB.r, 40), asphalt);
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(RB.x, -0.011, RB.z);
  root.add(ring);
  const curb = new THREE.Mesh(new THREE.CylinderGeometry(RB.island + 0.3, RB.island + 0.3, 0.3, 36), new THREE.MeshStandardMaterial({ color: 0xd9d4c7 }));
  curb.position.set(RB.x, 0.12, RB.z);
  root.add(curb);
  const isl = new THREE.Mesh(new THREE.CylinderGeometry(RB.island, RB.island, 0.34, 36), new THREE.MeshStandardMaterial({ color: 0x6fb35a, roughness: 1 }));
  isl.position.set(RB.x, 0.14, RB.z);
  root.add(isl);
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.4, 1.2, 8), new THREE.MeshStandardMaterial({ color: 0xcfc6b4 }));
  plinth.position.set(RB.x, 0.9, RB.z);
  plinth.castShadow = true;
  root.add(plinth);
  const obelisk = new THREE.Mesh(new THREE.ConeGeometry(0.6, 5, 4), new THREE.MeshStandardMaterial({ color: 0xe8e0cc }));
  obelisk.position.set(RB.x, 4, RB.z);
  obelisk.castShadow = true;
  root.add(obelisk);
  for (const a of [0.8, 2.4, 4.0, 5.5]) {
    const tr = safeProp('tree-small');
    if (!tr) break;
    tr.scale.setScalar(2.2);
    tr.position.set(RB.x + Math.cos(a) * 3.6, 0.3, RB.z - Math.sin(a) * 3.6);
    root.add(tr);
  }

  // Kavşaklarda trafik ışıkları (ana caddede), bulvarlarda sokak lambaları
  for (const j of J) {
    if (j.h.id !== 'main' && j.v.id !== 'west' && j.v.id !== 'east') continue;
    const l = safeProp('traffic-light');
    if (!l) break;
    l.scale.setScalar(2.4);
    l.position.set(j.x + j.v.w / 2 + 0.8, 0, j.z - j.h.w / 2 - 0.8);
    l.rotation.y = Math.PI;
    l.traverse((m) => { if (m.isMesh) m.castShadow = true; });
    root.add(l);
  }
  for (const r of ROADS) {
    if (!['west', 'east', 'energy', 'coast'].includes(r.id)) continue;
    const s = seg(r);
    let k = 0;
    if (s.horiz) {
      for (let x = s.minX + 14; x < s.maxX - 8; x += 34) {
        if (inJunction(x, s.minZ, 4)) continue;
        lamp(root, x, s.minZ + ((k++ % 2) ? r.w / 2 + 0.9 : -r.w / 2 - 0.9), (k % 2) ? Math.PI / 2 : -Math.PI / 2);
      }
    } else {
      for (let z = s.minZ + 14; z < s.maxZ - 8; z += 30) {
        if (inJunction(s.minX, z, 4)) continue;
        lamp(root, s.minX + ((k++ % 2) ? r.w / 2 + 0.9 : -r.w / 2 - 0.9), z, (k % 2) ? Math.PI : 0);
      }
    }
  }

  // Otoyol tabelaları: şehre gelenler için "Hoş geldiniz", çıkanlar için "Otoyol"
  root.add(gantry(RB.x + 34, HWY.z, `🏙️ ${t('Şehir merkezi')}  ⬅`, 0x2e7d32));
  root.add(gantry(RB.x + 60, HWY.z, `${t('Otoyol')} ➡  🛣️`, 0x1565c0, true));
  return root;
}

function safeProp(name) {
  try {
    return prop(name);
  } catch {
    return null;
  }
}

function lamp(root, x, z, ry) {
  const l = safeProp('streetlight');
  if (!l) return;
  l.position.set(x, 0, z);
  l.rotation.y = ry;
  root.add(l);
}

/** Otoyol üstünde tabela köprüsü. */
function gantry(x, z, text, color, back = false) {
  const g = new THREE.Group();
  const pole = new THREE.MeshStandardMaterial({ color: 0x9aa3ad, metalness: 0.4, roughness: 0.5 });
  for (const dz of [-HWY.w / 2 - 0.6, HWY.w / 2 + 0.6]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 6.2, 8), pole);
    p.position.set(0, 3.1, dz);
    g.add(p);
  }
  const beam = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, HWY.w + 1.6), pole);
  beam.position.y = 6;
  g.add(beam);
  const board = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.8, 7.5), new THREE.MeshStandardMaterial({ color }));
  board.position.y = 5;
  g.add(board);
  // Yazı kameraya dönük (oyun kamerası güneyden bakar)
  const tex = textTexture(text, { color: '#ffffff', size: 64, stroke: '#00000088' });
  const face = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
  face.scale.set((tex.image.width / tex.image.height) * 1.3, 1.3, 1);
  face.position.set(back ? -0.3 : 0.3, 7.4, 0);
  face.renderOrder = 3;
  g.add(face);
  g.position.set(x, 0, z);
  return g;
}

/** Bu noktadaki yolun adı (sürüş çubuğunda gösterilir); yol dışında null. */
export function streetAt(x, z) {
  if (Math.hypot(x - RB.x, z - RB.z) < RB.r + 1) return t('Şehir Girişi Kavşağı');
  if (x > RB.x && Math.abs(z - HWY.z) < HWY.w / 2 + 1) return t('Otoyol');
  let best = null;
  let bd = 2;
  for (const r of ROADS) {
    const s = seg(r);
    const dx = Math.max(s.minX - x, 0, x - s.maxX);
    const dz = Math.max(s.minZ - z, 0, z - s.maxZ);
    const d = Math.hypot(dx, dz) - r.w / 2;
    if (d < bd) {
      bd = d;
      best = r.name;
    }
  }
  return best;
}
