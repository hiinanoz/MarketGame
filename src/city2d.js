import { t } from './i18n.js';
import { VENUES } from './venues.js';
import { CITY2D } from './config.js';

// Sv.41+ "Şehre çık": yukarıdan 2B şehir (eski açık dünya oyunlarının ilk hali gibi).
// Sokaklarda yürüyerek ya da arabayla gezilir; mekân kapısına gelince içeri girilir (venues.enter).
// Yürürken kasabalılar tanırsa selam verir ya da laf atar: tanınma nüfuza, tavır halkın memnuniyetine,
// hukuki riske ve kulübün durumuna göre. Arabadayken kimse fark etmez. Asıl iş paneldeki gibi yürür;
// burası oyuncunun kendi küçük alanı. Harita tohumla üretilir: her açılışta aynı şehir.

const W = 60, H = 44;                 // harita (karo)
const ROADS_X = [2, 16, 30, 44, 58];  // dikey yollar (2 karo genişlik: x, x+1)
const ROADS_Y = [2, 15, 28, 41];      // yatay yollar
const ROAD = 1, WALK = 2, PARK = 3, LOT = 4, WATER = 5;
const SKIN = ['#f1c27d', '#e0ac69', '#c68642', '#8d5524', '#ffdbac'];
const SHIRT = ['#e85d5d', '#4dabf7', '#3fae49', '#f2c94c', '#9775fa', '#ff922b', '#20c997', '#868e96'];
const CARS = ['#e03131', '#1971c2', '#f08c00', '#2b8a3e', '#495057', '#e8590c', '#f1f3f5'];

/** Tohumlu rastgele sayı (harita her seferinde aynı olsun). */
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export class City2D {
  constructor(game) {
    this.game = game;
    this.open = false;
    this.mode = 'walk';                // 'walk' | 'car'
    this.inVenue = false;
    this.keys = new Set();
    this.stick = null;                 // { id, ox, oy, x, y }
    this.el = document.createElement('div');
    this.el.id = 'city2d';
    this.el.className = 'hidden';
    this.el.innerHTML = `<canvas></canvas>
      <div class="c2-top"><div class="c2-title"><b>🏙️ ${t('Şehir')}</b><span></span></div><div class="c2-fame"></div></div>
      <div class="c2-stick hidden"><i></i></div>
      <div class="c2-bar"><button class="c2-enter hidden" data-enter></button>
        <div class="c2-row"><button data-mode></button><button data-home>🏢 ${t('Ofise dön')}</button></div></div>`;
    document.body.appendChild(this.el);
    this.canvas = this.el.querySelector('canvas');
    this.ctx = this.canvas.getContext('2d');
    this.clockEl = this.el.querySelector('.c2-title span');
    this.fameEl = this.el.querySelector('.c2-fame');
    this.enterBtn = this.el.querySelector('[data-enter]');
    this.modeBtn = this.el.querySelector('[data-mode]');
    this.stickEl = this.el.querySelector('.c2-stick');
    this.knob = this.stickEl.querySelector('i');
    this.el.addEventListener('click', (e) => this.onClick(e));
    this.canvas.addEventListener('pointerdown', (e) => this.onDown(e));
    window.addEventListener('pointermove', (e) => this.onMove(e));
    window.addEventListener('pointerup', (e) => this.onUp(e));
    window.addEventListener('pointercancel', (e) => this.onUp(e));
    window.addEventListener('keydown', (e) => { if (this.open && e.target?.tagName !== 'INPUT') this.keys.add(e.code); });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('resize', () => this.open && this.resize());
    for (const ev of ['pointerdown', 'touchstart', 'wheel']) this.el.addEventListener(ev, (e) => e.stopPropagation(), { passive: true });
  }

  // ---- Harita ----

  /** Karo haritası ve binalar (mekânlar seviyeye ve sahip olunan işletmelere göre). */
  build() {
    const g = this.game;
    const key = `${g.level >= 66 ? 66 : 0}:${g.level >= 81 ? 81 : 0}:${g.holding.owned.map((b) => b.id).join(',')}`;
    if (this.key === key) return;
    this.key = key;
    const r = rng(CITY2D.seed);
    const grid = new Uint8Array(W * H).fill(WALK);
    const isRoad = (x, y) => ROADS_X.some((rx) => x === rx || x === rx + 1) || ROADS_Y.some((ry) => y === ry || y === ry + 1);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (isRoad(x, y)) grid[y * W + x] = ROAD;
    // Bloklar: yollar arasındaki alanlar; kenarda 1 karo kaldırım bırakılır
    const blocks = [];
    const xs = ROADS_X.map((v) => v + 2);
    const ys = ROADS_Y.map((v) => v + 2);
    for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < ys.length - 1; j++) {
      const x0 = xs[i] + 1, x1 = ROADS_X[i + 1] - 2, y0 = ys[j] + 1, y1 = ROADS_Y[j + 1] - 2;
      blocks.push({ x0, y0, x1, y1 });
    }
    // Güney kıyısı: deniz (liman bölgesi)
    for (let y = H - 1; y < H; y++) for (let x = 0; x < W; x++) grid[y * W + x] = WATER;
    // Her blok ikiye bölünür: iki bina yeri
    const lots = [];
    for (const b of blocks) {
      const mid = Math.floor((b.x0 + b.x1) / 2);
      lots.push({ x0: b.x0, y0: b.y0, x1: mid - 1, y1: b.y1 }, { x0: mid + 1, y0: b.y0, x1: b.x1, y1: b.y1 });
    }
    // Mekânlar: merkez bloklardan dışa doğru
    const cx = W / 2, cy = H / 2;
    lots.sort((a, b) => Math.hypot((a.x0 + a.x1) / 2 - cx, (a.y0 + a.y1) / 2 - cy) - Math.hypot((b.x0 + b.x1) / 2 - cx, (b.y0 + b.y1) / 2 - cy));
    const want = [];
    for (const [id, v] of Object.entries(VENUES)) {
      if (v.dynamic || (v.level && g.level < v.level)) continue;
      want.push({ id, vars: {}, name: v.name, emoji: v.label ?? v.emoji, color: v.color ? `#${v.color.toString(16).padStart(6, '0')}` : null });
    }
    for (const b of g.holding.owned) want.push({ id: 'biz', vars: { id: b.id, biz: b.name }, name: b.name, emoji: b.def.emoji ?? '🏭' });
    // Önemli yerler ortada: plaza, market, belediye, banka
    const order = ['hq', 'market', 'townhall', 'bank', 'stadium', 'culture', 'gazette', 'tv', 'court', 'school', 'inn'];
    want.sort((a, b) => ((order.indexOf(a.id) + 1) || 99) - ((order.indexOf(b.id) + 1) || 99));
    this.buildings = [];
    lots.forEach((lot, i) => {
      const v = want[i];
      // Mekân olmayan yerler: ev, dükkân ya da park
      const kind = v ? 'venue' : r() < 0.28 ? 'park' : 'house';
      if (kind === 'park') {
        for (let y = lot.y0; y <= lot.y1; y++) for (let x = lot.x0; x <= lot.x1; x++) grid[y * W + x] = PARK;
        const trees = [];
        for (let k = 0; k < 6; k++) trees.push([lot.x0 + 0.5 + r() * (lot.x1 - lot.x0), lot.y0 + 0.5 + r() * (lot.y1 - lot.y0)]);
        this.buildings.push({ kind, ...lot, trees });
        return;
      }
      for (let y = lot.y0; y <= lot.y1; y++) for (let x = lot.x0; x <= lot.x1; x++) grid[y * W + x] = LOT;
      // Kapı: binanın en yakın yola bakan yüzünde (alt kenar, kaldırıma açılır)
      const door = { x: Math.floor((lot.x0 + lot.x1) / 2) + 0.5, y: lot.y1 + 1.5 };
      const color = v?.color ?? ['#d9a066', '#c9b38a', '#a9c4e8', '#e6b8a2', '#b5d99c', '#d4c1ec'][Math.floor(r() * 6)];
      this.buildings.push({ kind, ...lot, door, color, roof: shade(color, -0.25), venue: v ?? null, windows: 1 + Math.floor(r() * 3) });
    });
    this.grid = grid;
    // Başlangıç: plazanın kapısı
    const hq = this.buildings.find((b) => b.venue?.id === 'hq');
    this.spawn = hq ? { x: hq.door.x, y: hq.door.y + 0.4 } : { x: 17, y: 16 };
    this.makeNpcs(r);
  }

  tile(x, y) {
    const ix = Math.floor(x), iy = Math.floor(y);
    if (ix < 0 || iy < 0 || ix >= W || iy >= H) return 0;
    return this.grid[iy * W + ix];
  }

  canStand(x, y, mode) {
    const r = mode === 'car' ? 0.45 : 0.28;
    for (const [dx, dy] of [[-r, -r], [r, -r], [-r, r], [r, r]]) {
      const tl = this.tile(x + dx, y + dy);
      if (mode === 'car' ? tl !== ROAD : !(tl === ROAD || tl === WALK || tl === PARK)) return false;
    }
    return true;
  }

  makeNpcs(r) {
    this.npcs = [];
    const walkTiles = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (this.grid[y * W + x] === WALK) walkTiles.push([x, y]);
    for (let i = 0; i < CITY2D.people; i++) {
      const [x, y] = walkTiles[Math.floor(r() * walkTiles.length)];
      this.npcs.push({ x: x + 0.5, y: y + 0.5, dx: 0, dy: 0, t: 0, skin: SKIN[i % SKIN.length], shirt: SHIRT[Math.floor(r() * SHIRT.length)], cool: 0, say: null, sayT: 0 });
    }
    this.cars = [];
    for (let i = 0; i < CITY2D.cars; i++) {
      const horiz = r() < 0.5;
      const lane = horiz ? ROADS_Y[Math.floor(r() * ROADS_Y.length)] : ROADS_X[Math.floor(r() * ROADS_X.length)];
      const dir = r() < 0.5 ? 1 : -1;
      // Sağdan akış: yöne göre şeridin bir tarafı
      const off = dir > 0 ? 1.5 : 0.5;
      this.cars.push({ horiz, dir, x: horiz ? r() * W : lane + off, y: horiz ? lane + (dir > 0 ? 1.5 : 0.5) : r() * H, color: CARS[i % CARS.length], speed: 3 + r() * 2.5 });
    }
  }

  // ---- Aç / kapat ----

  show() {
    const g = this.game;
    this.build();
    if (!this.pos) this.pos = { ...this.spawn };
    this.open = true;
    g.plaza.hide();
    this.el.classList.remove('hidden');
    document.body.classList.add('in-city2d');
    this.resize();
    this.renderBar();
    g.audio.play('open', 0.5);
  }

  hide() {
    this.open = false;
    this.keys.clear();
    this.el.classList.add('hidden');
    document.body.classList.remove('in-city2d');
  }

  /** Ofise dön: patron paneli. */
  home() {
    this.hide();
    this.pos = null;
    this.game.ceoDesk.show();
  }

  /** Ajandadan "Şoförle git": araba mekânın kapısına bırakır, içeri girilir. */
  travel(id, vars = {}) {
    this.build();
    const b = this.buildings.find((x) => x.venue?.id === id && (id !== 'biz' || x.venue.vars.id === vars.id));
    if (b) this.pos = { x: b.door.x, y: b.door.y + 0.4 };
    this.mode = 'walk';
    this.enter(id, vars);
  }

  enter(id, vars) {
    const g = this.game;
    if (id === 'hq') return this.home();
    if (id === 'market') {
      // Market artık müdürlerin işi: takip ekranında izlenir
      this.home();
      g.hud.toast(`🛒 ${t('Market müdürlere emanet; takip ekranından izliyorsun')}`);
      return;
    }
    this.hide();
    this.inVenue = true;
    g.venues.enter(id, vars);
  }

  /** Mekândan çıkınca şehre geri dön. */
  backFromVenue() {
    if (!this.inVenue) return false;
    this.inVenue = false;
    this.show();
    return true;
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(window.innerWidth * dpr);
    this.canvas.height = Math.round(window.innerHeight * dpr);
    this.dpr = dpr;
    // Ekrana ~13 karo genişlik (telefon dikey) – 24 karo (geniş ekran)
    this.scale = Math.max(26, Math.min(44, Math.min(window.innerWidth / 13, window.innerHeight / 14))) * dpr;
  }

  // ---- Dokunma: yüzen joystick ----

  onDown(e) {
    if (!this.open || this.stick) return;
    this.stick = { id: e.pointerId, ox: e.clientX, oy: e.clientY, x: 0, y: 0 };
    this.stickEl.style.left = `${e.clientX}px`;
    this.stickEl.style.top = `${e.clientY}px`;
    this.stickEl.classList.remove('hidden');
  }

  onMove(e) {
    const s = this.stick;
    if (!s || e.pointerId !== s.id) return;
    let dx = e.clientX - s.ox, dy = e.clientY - s.oy;
    const len = Math.hypot(dx, dy);
    if (len > 50) { dx *= 50 / len; dy *= 50 / len; }
    s.x = dx / 50;
    s.y = dy / 50;
    this.knob.style.transform = `translate(${dx}px, ${dy}px)`;
  }

  onUp(e) {
    if (!this.stick || e.pointerId !== this.stick.id) return;
    this.stick = null;
    this.stickEl.classList.add('hidden');
    this.knob.style.transform = '';
  }

  // ---- Güncelleme ----

  update(dt) {
    if (!this.open) return;
    const g = this.game;
    dt = Math.min(dt, 0.05);
    // Hareket
    let mx = 0, my = 0;
    const k = this.keys;
    if (k.has('KeyA') || k.has('ArrowLeft')) mx -= 1;
    if (k.has('KeyD') || k.has('ArrowRight')) mx += 1;
    if (k.has('KeyW') || k.has('ArrowUp')) my -= 1;
    if (k.has('KeyS') || k.has('ArrowDown')) my += 1;
    if (this.stick) { mx = this.stick.x; my = this.stick.y; }
    const len = Math.hypot(mx, my);
    if (len > 1) { mx /= len; my /= len; }
    const sp = (this.mode === 'car' ? CITY2D.carSpeed : CITY2D.walkSpeed) * dt;
    if (len > 0.1) {
      this.face = Math.atan2(my, mx);
      const nx = this.pos.x + mx * sp, ny = this.pos.y + my * sp;
      if (this.canStand(nx, this.pos.y, this.mode)) this.pos.x = nx;
      if (this.canStand(this.pos.x, ny, this.mode)) this.pos.y = ny;
      this.step = (this.step ?? 0) + dt * 8;
    }
    // Kasabalılar: kaldırımda dolaşır
    for (const n of this.npcs) {
      n.t -= dt;
      if (n.t <= 0 || !this.canStand(n.x + n.dx * 0.6, n.y + n.dy * 0.6, 'walk') || this.tile(n.x + n.dx * 0.6, n.y + n.dy * 0.6) === ROAD) {
        const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => this.tile(n.x + dx * 0.8, n.y + dy * 0.8) === WALK || this.tile(n.x + dx * 0.8, n.y + dy * 0.8) === PARK);
        const d = dirs[Math.floor(Math.random() * dirs.length)] ?? [0, 0];
        n.dx = d[0]; n.dy = d[1];
        n.t = 1.5 + Math.random() * 3;
      }
      n.x += n.dx * dt * 1.1;
      n.y += n.dy * dt * 1.1;
      n.cool = Math.max(0, n.cool - dt);
      if (n.say) { n.sayT -= dt; if (n.sayT <= 0) n.say = null; }
    }
    for (const c of this.cars) {
      if (c.horiz) { c.x += c.dir * c.speed * dt; if (c.x < -2) c.x = W + 1; if (c.x > W + 2) c.x = -1; }
      else { c.y += c.dir * c.speed * dt; if (c.y < -2) c.y = H + 1; if (c.y > H + 2) c.y = -1; }
    }
    if (this.mode === 'walk') this.reactions();
    // Kapı
    const near = this.buildings.find((b) => b.venue && Math.hypot(b.door.x - this.pos.x, b.door.y - this.pos.y) < 1.4);
    if (near !== this.near) {
      this.near = near;
      this.enterBtn.classList.toggle('hidden', !near);
      if (near) this.enterBtn.innerHTML = `🚪 ${t('Gir')}: <b>${near.venue.emoji} ${esc(near.venue.name)}</b>${this.waiting(near.venue) ? ` <i class="badge">${this.waiting(near.venue)}</i>` : ''}`;
    }
    this.tick = (this.tick ?? 0) + dt;
    if (this.tick > 0.5) {
      this.tick = 0;
      this.clockEl.textContent = `${t('Gün {n}', { n: g.day.day })} · ${g.day.clockText}`;
      const f = this.fame;
      this.fameEl.innerHTML = `<span>👁️ ${t('Tanınma')} ${Math.round(f.known * 100)}%</span><span>${f.mood > 0.2 ? '🙂' : f.mood < -0.2 ? '😠' : '😐'} ${t('Halkın havası')}</span>`;
    }
  }

  /** Bu mekânda bekleyen ajanda maddesi sayısı. */
  waiting(v) {
    const ev = this.game.events;
    return ev.active.filter((a) => ev.placeOf(ev.card(a.id), a) === v.id && (v.id !== 'biz' || a.vars?.id === v.vars.id)).length;
  }

  /** Tanınma (nüfuz, seviye, makam) ve halkın havası (memnuniyet, hukuki risk, kulüp). */
  get fame() {
    const g = this.game;
    const P = g.politics;
    const pop = P?.started ? P.popularity / 100 : 0;
    let known = 0.15 + pop * 0.55 + Math.min(1, g.level / 100) * 0.25;
    if (g.isMayor) known += 0.2;
    if (g.club?.role === 'president') known += 0.1;
    known = Math.max(0.05, Math.min(0.95, known));
    let mood = 0.2;
    if (P?.started) mood = (P.satisfaction - 50) / 50;
    mood -= Math.min(0.6, (g.legal?.risk ?? 0) / 120);
    if (g.club?.role === 'president' && g.club.position > 6) mood -= 0.2;
    if (g.fate?.conscience !== undefined) mood += Math.max(-0.3, Math.min(0.3, (g.fate.conscience - 50) / 100));
    return { known, mood: Math.max(-1, Math.min(1, mood)) };
  }

  /** Yürürken yakındaki kasabalı tanırsa bir şey söyler. */
  reactions() {
    const f = this.fame;
    for (const n of this.npcs) {
      if (n.cool > 0 || n.say) continue;
      const d = Math.hypot(n.x - this.pos.x, n.y - this.pos.y);
      if (d > 2.2) continue;
      n.cool = 12;
      if (Math.random() > f.known) continue;
      const good = f.mood + (Math.random() - 0.5) * 0.9 > 0;
      n.say = this.line(good);
      n.sayT = 3;
      if (Math.random() < 0.5) this.game.audio.play(good ? 'coin' : 'error', 0.25);
    }
  }

  line(good) {
    const g = this.game;
    const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
    if (good) {
      const L = [t('Selamlar patron!'), t('Marketiniz çok iyi!'), t('Kolay gelsin!'), t('Bir fotoğraf çekilebilir miyiz?'), t('Kasabaya iş açtınız, sağ olun!')];
      if (g.isMayor) L.push(t('Başkanım, hizmetleriniz için teşekkürler!'), t('Yeni park çok güzel olmuş!'));
      if (g.club?.role === 'president') L.push(t('Başkan, bu sene şampiyonluk!'));
      if (g.politics?.campaignTime) L.push(t('Oyum size!'));
      return { text: pick(L), good: true };
    }
    const L = [t('Fiyatlar çok pahalı!'), t('Zenginler hep kazanıyor…'), t('Bizi unutma patron!'), t('Esnafı ezdin!')];
    if ((g.legal?.risk ?? 0) > 40) L.push(t('Vergini öde!'), t('Mahkemede görüşürüz!'));
    if (g.isMayor) L.push(t('Yollar ne zaman yapılacak?'), t('Belediye nerede?'));
    if (g.club?.role === 'president' && g.club.position > 6) L.push(t('Kulübü batırdın!'));
    return { text: pick(L), good: false };
  }

  // ---- Çizim ----

  draw() {
    const ctx = this.ctx;
    const S = this.scale;
    const cw = this.canvas.width, ch = this.canvas.height;
    const camX = this.pos.x * S - cw / 2, camY = this.pos.y * S - ch / 2;
    const X = (x) => x * S - camX, Y = (y) => y * S - camY;
    ctx.fillStyle = '#7ec27a';
    ctx.fillRect(0, 0, cw, ch);
    const x0 = Math.max(0, Math.floor(camX / S)), x1 = Math.min(W - 1, Math.ceil((camX + cw) / S));
    const y0 = Math.max(0, Math.floor(camY / S)), y1 = Math.min(H - 1, Math.ceil((camY + ch) / S));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const tl = this.grid[y * W + x];
      ctx.fillStyle = tl === ROAD ? '#4a4f57' : tl === WALK ? '#d6d0c4' : tl === PARK ? '#7ec27a' : tl === WATER ? '#4aa3df' : '#cfc6b4';
      ctx.fillRect(Math.floor(X(x)), Math.floor(Y(y)), Math.ceil(S) + 1, Math.ceil(S) + 1);
    }
    // Yol çizgileri
    ctx.fillStyle = '#f2d36b';
    for (const ry of ROADS_Y) for (let x = x0; x <= x1; x += 1) if (x % 2 === 0 && this.tile(x, ry) === ROAD && this.tile(x, ry + 1) === ROAD && !ROADS_X.some((rx) => x === rx || x === rx + 1)) ctx.fillRect(X(x + 0.2), Y(ry + 1) - S * 0.03, S * 0.6, S * 0.06);
    for (const rx of ROADS_X) for (let y = y0; y <= y1; y += 1) if (y % 2 === 0 && !ROADS_Y.some((ry) => y === ry || y === ry + 1)) ctx.fillRect(X(rx + 1) - S * 0.03, Y(y + 0.2), S * 0.06, S * 0.6);
    // Binalar
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const b of this.buildings) {
      if (X(b.x1 + 1) < 0 || X(b.x0) > cw || Y(b.y1 + 1) < 0 || Y(b.y0) > ch) continue;
      if (b.kind === 'park') {
        for (const [tx, ty] of b.trees) {
          ctx.fillStyle = '#2f7d3a';
          ctx.beginPath(); ctx.arc(X(tx), Y(ty), S * 0.45, 0, 7); ctx.fill();
          ctx.fillStyle = '#3f9d4a';
          ctx.beginPath(); ctx.arc(X(tx) - S * 0.1, Y(ty) - S * 0.1, S * 0.3, 0, 7); ctx.fill();
        }
        continue;
      }
      const bx = X(b.x0) + S * 0.1, by = Y(b.y0) + S * 0.1, bw = (b.x1 - b.x0 + 1) * S - S * 0.2, bh = (b.y1 - b.y0 + 1) * S - S * 0.2;
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.fillRect(bx + S * 0.15, by + S * 0.2, bw, bh);
      ctx.fillStyle = b.roof;
      ctx.fillRect(bx, by, bw, bh);
      ctx.fillStyle = b.color;
      ctx.fillRect(bx + S * 0.18, by + S * 0.18, bw - S * 0.36, bh - S * 0.36);
      // Kapı
      ctx.fillStyle = b.venue ? '#6b3f1f' : '#8a6a4a';
      ctx.fillRect(X(b.door.x) - S * 0.3, Y(b.door.y - 1) - S * 0.05, S * 0.6, S * 0.2);
      if (b.venue) {
        ctx.font = `${Math.round(S * 1.1)}px system-ui`;
        ctx.fillText(b.venue.emoji, bx + bw / 2, by + bh / 2 - S * 0.25);
        ctx.font = `800 ${Math.round(S * 0.36)}px system-ui`;
        const label = b.venue.name.length > 22 ? `${b.venue.name.slice(0, 21)}…` : b.venue.name;
        const tw = ctx.measureText(label).width + S * 0.3;
        ctx.fillStyle = 'rgba(255,255,255,0.88)';
        ctx.fillRect(bx + bw / 2 - tw / 2, by + bh / 2 + S * 0.45, tw, S * 0.5);
        ctx.fillStyle = '#222';
        ctx.fillText(label, bx + bw / 2, by + bh / 2 + S * 0.7);
        const n = this.waiting(b.venue);
        if (n) {
          ctx.fillStyle = '#e03131';
          ctx.beginPath(); ctx.arc(bx + bw - S * 0.2, by + S * 0.2, S * 0.3, 0, 7); ctx.fill();
          ctx.fillStyle = '#fff';
          ctx.fillText(String(n), bx + bw - S * 0.2, by + S * 0.22);
        }
      } else {
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        for (let i = 0; i < b.windows; i++) ctx.fillRect(bx + S * 0.45 + i * S * 0.7, by + S * 0.45, S * 0.35, S * 0.35);
      }
    }
    // Arabalar
    for (const c of this.cars) this.drawCar(X(c.x), Y(c.y), c.horiz ? (c.dir > 0 ? 0 : Math.PI) : (c.dir > 0 ? Math.PI / 2 : -Math.PI / 2), c.color, 0.85);
    // Kasabalılar
    for (const n of this.npcs) {
      const px = X(n.x), py = Y(n.y);
      if (px < -S || py < -S || px > cw + S || py > ch + S) continue;
      this.drawPerson(px, py, n.shirt, n.skin, 0.8);
    }
    // Oyuncu
    const px = X(this.pos.x), py = Y(this.pos.y);
    if (this.mode === 'car') this.drawCar(px, py, this.face ?? 0, '#111', 1.1, true);
    else {
      ctx.fillStyle = 'rgba(255,210,63,0.35)';
      ctx.beginPath(); ctx.arc(px, py, S * 0.55, 0, 7); ctx.fill();
      this.drawPerson(px, py, this.game.avatar?.gender === 'f' ? '#d6336c' : '#1c7ed6', '#f1c27d', 1);
    }
    // Konuşma balonları
    ctx.font = `700 ${Math.round(S * 0.36)}px system-ui`;
    for (const n of this.npcs) {
      if (!n.say) continue;
      const bx = X(n.x), by = Y(n.y) - S * 0.9;
      const tw = ctx.measureText(n.say.text).width + S * 0.5;
      ctx.fillStyle = n.say.good ? '#fff' : '#ffe3e3';
      roundRect(ctx, bx - tw / 2, by - S * 0.35, tw, S * 0.62, S * 0.2);
      ctx.fill();
      ctx.beginPath(); ctx.moveTo(bx - S * 0.12, by + S * 0.26); ctx.lineTo(bx, by + S * 0.5); ctx.lineTo(bx + S * 0.12, by + S * 0.26); ctx.fill();
      ctx.fillStyle = n.say.good ? '#1b5e20' : '#b02525';
      ctx.fillText(n.say.text, bx, by);
    }
  }

  drawPerson(x, y, shirt, skin, k) {
    const ctx = this.ctx, S = this.scale * k;
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.beginPath(); ctx.ellipse(x, y + S * 0.28, S * 0.26, S * 0.1, 0, 0, 7); ctx.fill();
    ctx.fillStyle = shirt;
    ctx.beginPath(); ctx.arc(x, y + S * 0.05, S * 0.24, 0, 7); ctx.fill();
    ctx.fillStyle = skin;
    ctx.beginPath(); ctx.arc(x, y - S * 0.2, S * 0.16, 0, 7); ctx.fill();
  }

  drawCar(x, y, a, color, k, me = false) {
    const ctx = this.ctx, S = this.scale * k;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a);
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    roundRect(ctx, -S * 0.55 + S * 0.08, -S * 0.3 + S * 0.1, S * 1.1, S * 0.6, S * 0.15); ctx.fill();
    ctx.fillStyle = color;
    roundRect(ctx, -S * 0.55, -S * 0.3, S * 1.1, S * 0.6, S * 0.15); ctx.fill();
    ctx.fillStyle = me ? '#8fb8de' : 'rgba(200,230,255,0.85)';
    ctx.fillRect(S * 0.12, -S * 0.22, S * 0.22, S * 0.44);
    ctx.fillRect(-S * 0.38, -S * 0.2, S * 0.16, S * 0.4);
    ctx.restore();
  }

  renderBar() {
    this.modeBtn.innerHTML = this.mode === 'car' ? `🚶 ${t('Arabadan in')}` : `🚗 ${t('Arabaya bin')}`;
  }

  onClick(e) {
    const b = e.target.closest('button');
    if (!b) return;
    const g = this.game;
    if (b.dataset.home !== undefined) return this.home();
    if (b.dataset.enter !== undefined && this.near) return this.enter(this.near.venue.id, this.near.venue.vars);
    if (b.dataset.mode !== undefined) {
      if (this.mode === 'walk') {
        // Arabaya binmek için yolda ya da yolun kenarında ol: araba en yakın yol karesine çıkar
        const spot = this.nearestRoad();
        if (!spot) return g.hud.toast(`🚗 ${t('Arabaya binmek için yola yaklaş')}`);
        this.pos = spot;
        this.mode = 'car';
      } else {
        const spot = this.nearestWalk();
        if (spot) this.pos = spot;
        this.mode = 'walk';
      }
      g.audio.play('click', 0.5);
      this.renderBar();
    }
  }

  nearestRoad() {
    for (let r = 0; r <= 2; r += 0.5) for (const [dx, dy] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]) {
      const x = Math.floor(this.pos.x + dx) + 0.5, y = Math.floor(this.pos.y + dy) + 0.5;
      if (this.canStand(x, y, 'car')) return { x, y };
    }
    return null;
  }

  nearestWalk() {
    for (let r = 0; r <= 3; r += 0.5) for (const [dx, dy] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]) {
      const x = this.pos.x + dx, y = this.pos.y + dy;
      if (this.tile(x, y) === WALK && this.canStand(x, y, 'walk')) return { x, y };
    }
    return null;
  }
}

function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.max(0, Math.min(255, Math.round(v * (1 + f)))));
  return `rgb(${c.join(',')})`;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function esc(s) {
  return String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}
