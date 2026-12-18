import * as THREE from 'three';
import { t } from './i18n.js';
import { PARKING } from './config.js';
import { prop } from './assets.js';
import { bubbleTexture } from './fx.js';
import { route, RB, HWY } from './roads.js';

// Şehir trafiği (yol ağı roads.js) + otopark. Otoparktaki her yer bir arabalı müşteri demek.
// Araçlar otoyoldan gelir, göbek kavşaktan şehre girer, bir tur atıp yine otoyoldan çıkar. Sağdan akış.

const LANE_EAST = 21.4;  // ana caddede +x yönüne giden şerit (güney)
const LANE_WEST = 18.6;  // −x yönüne giden şerit (kuzey)
const FAR = HWY.to - 10; // otoyolun ufuktaki ucu

// Tur rotaları (yol ortası düğümleri; köşe ve göbek kavşak noktaları route() ile şeride oturur)
const IN = [FAR, 20];
const ROUTES = [
  { w: 3, nodes: [IN, [RB.x, 20], [-157, 20], [-157, -32], [RB.x, -32], [RB.x, 20], IN] },     // cadde → Batı Bulvarı → arka yol
  { w: 2, nodes: [IN, [RB.x, 20], [-101, 20], [-101, -95], [RB.x, -95], [RB.x, 20], IN] },     // Çarşı Sokağı → Enerji yolu
  { w: 2, nodes: [IN, [RB.x, 20], [RB.x, -95], [-157, -95], [-157, 20], [RB.x, 20], IN] },     // büyük tur
  { w: 1, nodes: [IN, [RB.x, 20], [RB.x, 47], [58, 47], [58, 20], [RB.x, 20], IN] },           // sahil turu
  { w: 1, nodes: [IN, [RB.x, 20], [106, 20], [106, -95], [50, -95], [50, -32], [RB.x, -32], [RB.x, 20], IN] }, // kampüs → vadi
  { w: 2, nodes: [IN, [RB.x, 20], [RB.x, -32], [-101, -32], [-101, 20], [RB.x, 20], IN] },     // arka yol → Çarşı Sokağı → cadde
].map((r) => ({ w: r.w, pts: route(r.nodes) }));
const ROUTE_W = ROUTES.reduce((a, r) => a + r.w, 0);
function pickRoute() {
  let x = Math.random() * ROUTE_W;
  return (ROUTES.find((r) => (x -= r.w) <= 0) ?? ROUTES[0]).pts;
}
/** Otoyoldan otoparkın önüne (batıya giden şerit) ve otoparktan otoyola. */
// (otopark arabaları kavşağın hemen dışından başlar ve hızlı gelir: müşteri eskisi kadar beklemesin)
const toLot = (x) => route([[RB.x + 45, 20], [RB.x, 20], [x, 20]]).slice(0, -1);
const fromLot = (x) => route([[x, 20], [RB.x, 20], IN]).slice(1);

const MODELS = ['car_sedan', 'car_hatchback', 'car_stationwagon', 'car_taxi', 'car_sedan', 'car_hatchback'];

/** KayKit City Builder araba modeli (+x yönüne bakacak şekilde sarılı). */
function carMesh(kind) {
  const name = kind ?? (Math.random() < 0.04 ? 'car_police' : MODELS[Math.floor(Math.random() * MODELS.length)]);
  const g = new THREE.Group();
  const m = prop(name);
  m.scale.setScalar(3.4);
  m.rotation.y = Math.PI / 2;
  m.position.y = 0.2;
  m.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  g.add(m);
  return g;
}

/** Ara noktalar boyunca giden araç. */
class Car {
  constructor(scene, kind, points, speed) {
    this.mesh = carMesh(kind);
    this.scene = scene;
    this.points = points.map((p) => new THREE.Vector2(p[0], p[1]));
    this.speed = speed;
    this.mesh.position.set(points[0][0], 0, points[0][1]);
    this.points.shift();
    this.face();
    scene.add(this.mesh);
    this.done = false;
  }

  face() {
    const ty = this.points[0];
    if (!ty) return;
    const dx = ty.x - this.mesh.position.x;
    const dz = ty.y - this.mesh.position.z;
    if (Math.abs(dx) + Math.abs(dz) > 0.01) this.targetRot = Math.atan2(-dz, dx);
  }

  setRoute(points) {
    this.points = points.map((p) => new THREE.Vector2(p[0], p[1]));
    this.done = false;
    this.face();
  }

  update(dt) {
    const ty = this.points[0];
    if (!ty) { this.done = true; return; }
    const p = this.mesh.position;
    const dx = ty.x - p.x;
    const dz = ty.y - p.z;
    const d = Math.hypot(dx, dz);
    const step = this.speed * (this.slow ?? 1) * dt;
    if (d <= step) {
      p.x = ty.x;
      p.z = ty.y;
      this.points.shift();
      this.face();
    } else {
      p.x += (dx / d) * step;
      p.z += (dz / d) * step;
    }
    if (this.targetRot !== undefined) {
      let diff = this.targetRot - this.mesh.rotation.y;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      this.mesh.rotation.y += diff * Math.min(1, dt * 8);
    }
  }

  remove() {
    this.scene.remove(this.mesh);
  }
}

export class Traffic {
  constructor(game) {
    this.game = game;
    this.cars = [];
    this.timers = [1, 2.5];
    this.lot = new ParkingLot(game);
  }

  update(dt) {
    // Seviye ve saat ilerledikçe trafik yoğunlaşır
    const rush = Math.max(0.4, this.game.day.isOpen ? this.game.day.rush : 0.3);
    const interval = Math.max(1.1, 4.5 - this.game.level * 0.18) / rush;
    this.timers[0] -= dt;
    if (this.timers[0] <= 0 && this.cars.length < 46) {
      this.timers[0] = interval * 0.55 * (0.6 + Math.random() * 0.9);
      const speed = 11 + Math.random() * 5;
      this.cars.push(new Car(this.game.scene, null, pickRoute(), speed));
    }
    this.spacing();
    for (let i = this.cars.length - 1; i >= 0; i--) {
      const c = this.cars[i];
      c.update(dt);
      if (c.done) {
        c.remove();
        this.cars.splice(i, 1);
      }
    }
    this.lot.update(dt);
  }
}

/** Takip mesafesi: aynı yöne giden öndeki araca 7 m'den yakınsa yavaşla, 3.5 m'de dur. */
Traffic.prototype.spacing = function spacing() {
  const cars = this.cars;
  for (const c of cars) {
    const p = c.mesh.position;
    const ty = c.points[0];
    if (!ty) continue;
    const dx = ty.x - p.x;
    const dz = ty.y - p.z;
    const L = Math.hypot(dx, dz) || 1;
    const fx = dx / L;
    const fz = dz / L;
    let near = Infinity;
    for (const o of cars) {
      if (o === c) continue;
      const ox = o.mesh.position.x - p.x;
      const oz = o.mesh.position.z - p.z;
      const ahead = ox * fx + oz * fz;
      if (ahead <= 0 || ahead > 7) continue;
      if (Math.abs(ox * fz - oz * fx) > 1.1) continue; // yan şeritte
      near = Math.min(near, ahead);
    }
    c.slow = near === Infinity ? 1 : Math.max(0, Math.min(1, (near - 3.5) / 3.5));
  }
};

// ---- Otopark ----------------------------------------------------------------------------

export class ParkingLot {
  constructor(game) {
    this.game = game;
    this.stage = 0; // 0: yok, her aşama 6 yer (en fazla 4 aşama = 24 yer)
    this.valet = false; // otopark görevlisi
    this.slots = []; // { x, z, rowZ, car, customer }
    this.group = new THREE.Group();
    game.scene.add(this.group);
    this.cars = [];
  }

  get capacity() {
    return this.slots.length;
  }

  get free() {
    return this.slots.filter((s) => !s.car).length;
  }

  setStage(stage) {
    while (this.stage < stage) {
      this.stage++;
      this.buildRow(this.stage);
    }
  }

  buildRow(stage) {
    const L = PARKING;
    if (stage >= 5) return this.buildDeep(stage);
    if (stage === 1 || stage === 3) {
      const x0 = stage === 1 ? L.minX : L.extMinX;
      const x1 = stage === 1 ? L.maxX : L.minX;
      this.asphaltMat ??= new THREE.MeshStandardMaterial({ color: 0x6a717c, roughness: 1 });
      const asphalt = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, L.maxZ - L.minZ), this.asphaltMat);
      asphalt.rotation.x = -Math.PI / 2;
      asphalt.position.set((x0 + x1) / 2, -0.006, (L.minZ + L.maxZ) / 2);
      asphalt.receiveShadow = true;
      this.group.add(asphalt);
    }
    if (stage === 1) {
      // Girişten yola bağlantı
      const link = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 5), this.asphaltMat);
      link.rotation.x = -Math.PI / 2;
      link.position.set(L.entryX, -0.007, L.maxZ + 2.4);
      this.group.add(link);
    }
    const rowZ = stage % 2 === 1 ? L.rowA : L.rowB;
    const startX = stage <= 2 ? L.minX + 1.6 : L.extMinX + 1.6;
    const lineMat = new THREE.MeshBasicMaterial({ color: 0xf5f5f5 });
    for (let i = 0; i < L.perRow; i++) {
      const x = startX + i * L.spacing;
      this.slots.push({ x, z: rowZ, car: null, customer: null });
    }
    for (let i = 0; i <= L.perRow; i++) {
      const x = startX - L.spacing / 2 + i * L.spacing;
      const line = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 3.2), lineMat);
      line.rotation.x = -Math.PI / 2;
      line.position.set(x, 0.0, rowZ);
      this.group.add(line);
    }
  }

  /** 5. ve 6. aşama: salon 4'ün solunda, binaya paralel derin şerit (yola cephesi yok, giriş ön otoparktan). */
  buildDeep(stage) {
    const L = PARKING;
    const x = L.deepX;
    if (stage === 5) {
      const zMin = L.deepZ[L.deepZ.length - 1] - 1.8;
      const asphalt = new THREE.Mesh(new THREE.PlaneGeometry(L.deepSide * 2 + 3.4, L.maxZ - zMin), this.asphaltMat);
      asphalt.rotation.x = -Math.PI / 2;
      asphalt.position.set(x, -0.006, (L.maxZ + zMin) / 2);
      asphalt.receiveShadow = true;
      this.group.add(asphalt);
    }
    const side = stage === 5 ? -1 : 1; // 5: koridorun solu, 6: sağı
    const sx = x + side * L.deepSide;
    const lineMat = new THREE.MeshBasicMaterial({ color: 0xf5f5f5 });
    for (const z of L.deepZ) this.slots.push({ x: sx, z, deep: true, car: null, customer: null });
    for (let i = 0; i <= L.deepZ.length; i++) {
      const z = L.deepZ[0] + L.spacing / 2 - i * L.spacing;
      const line = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.15), lineMat);
      line.rotation.x = -Math.PI / 2;
      line.position.set(sx, 0.0, z);
      this.group.add(line);
    }
  }

  /** Arabanın giriş → park yeri rotası (derin şeritte önce koridora girer). */
  slotRoute(slot) {
    const L = PARKING;
    return slot.deep
      ? [[L.entryX, L.aisle], [L.deepX, L.aisle], [L.deepX, slot.z], [slot.x, slot.z]]
      : [[slot.x, L.aisle], [slot.x, slot.z]];
  }

  /** Boş bir yere araba gönderir; araba park edince cb(slot) çağrılır. */
  reserve(cb) {
    const slot = this.slots.find((s) => !s.car);
    if (!slot) return false;
    const L = PARKING;
    const car = new Car(this.game.scene, null, [
      ...toLot(L.entryX + 3), [L.entryX + 3, LANE_WEST], [L.entryX, L.maxZ + 1], [L.entryX, L.aisle],
      ...this.slotRoute(slot),
    ], 17);
    car.lotSlow = this.slotRoute(slot).length + 2; // otopark girişinde yavaşlar
    slot.car = car;
    car.onPark = () => cb(slot);
    // Büyük otoparkta görevli yoksa girişte karışıklık: araba bekler, müşteri memnuniyeti düşer
    if (!this.valet && this.capacity >= L.jamFromSlots && Math.random() < L.jamChance) car.jam = L.jamTime;
    this.cars.push(car);
    return true;
  }

  /** Müşteri arabasına bindi: arabayı yola çıkar. */
  depart(slot) {
    const L = PARKING;
    const car = slot.car;
    if (!car) return;
    car.parked = false;
    car.speed = 9;
    const out = slot.deep ? [[L.deepX, slot.z], [L.deepX, L.aisle]] : [[slot.x, L.aisle]];
    car.setRoute([...out, [L.entryX, L.aisle], [L.entryX, L.maxZ + 1], [L.entryX + 3, LANE_EAST], ...fromLot(L.entryX + 3)]);
    car.leaving = true;
    slot.car = null;
    slot.customer = null;
  }

  update(dt) {
    for (let i = this.cars.length - 1; i >= 0; i--) {
      const c = this.cars[i];
      if (c.parked) continue;
      // Tıkanma: giriş kapısına gelince (kalan 3 nokta) bekle
      if (c.jam > 0 && !c.leaving && c.points.length === 3) {
        if (!c.bubble) {
          c.bubble = new THREE.Sprite(new THREE.SpriteMaterial({ map: bubbleTexture('😤'), depthTest: false }));
          c.bubble.renderOrder = 5;
          c.bubble.scale.setScalar(1.1);
          c.bubble.position.y = 2.6;
          c.mesh.add(c.bubble);
          this.game.rating.add(PARKING.jamRating, t('otopark karmaşası'));
          this.game.day.today.jams = (this.game.day.today.jams ?? 0) + 1;
        }
        c.jam -= dt;
        if (c.jam <= 0) {
          c.mesh.remove(c.bubble);
          c.bubble.material.map.dispose();
        }
        continue;
      }
      if (c.lotSlow && !c.leaving && c.points.length <= c.lotSlow) c.speed = 10;
      c.update(dt);
      if (c.done) {
        if (c.leaving) {
          c.remove();
          this.cars.splice(i, 1);
        } else {
          c.parked = true;
          c.onPark?.();
        }
      }
    }
  }

  serialize() {
    return this.stage;
  }
}
