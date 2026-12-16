import * as THREE from 'three';
import { t } from './i18n.js';
import { ROOM2, ROOM3, ROOM4, DEPOT, ROOMS_VIEW } from './config.js';

// Sv.30–40 bölüm görünümü (Plan 2.0 §1b, B + C):
// B · altta bölüm kartları (raf doluluğu, kuyruk, uyarı); dokununca kamera o salona geçer.
// C · 📹 kameralar: her bölüm küçük 2B "güvenlik kamerası" kutusunda; dokunulan B'ye geçer.
// 3D'ye ek çizim yok; kutular düşük hızda (ROOMS_VIEW.camFps) 2B kanvasa çizilir.

const ROOM1 = { minX: -12, maxX: 12, minZ: -16, maxZ: 4 };

export class RoomsView {
  constructor(game) {
    this.game = game;
    this.bar = document.getElementById('rooms-bar');
    this.cams = document.getElementById('rooms-cams');
    this.focus = null;     // seçili bölüm kimliği
    this.camT = 0;
    this.barT = 0;
    for (const el of [this.bar, this.cams]) el.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.bar.addEventListener('click', (e) => this.onBar(e));
    this.cams.addEventListener('click', (e) => this.onCams(e));
  }

  get rooms() {
    const g = this.game;
    const list = [{ id: 'r1', e: '🛒', n: t('Salon 1'), b: ROOM1 }];
    if (g.door2Open || g.shelves.some((s) => s.x > ROOM2.minX)) list.push({ id: 'r2', e: '🛒', n: t('Salon 2'), b: ROOM2 });
    if (g.room3Open) list.push({ id: 'r3', e: '🛒', n: t('Salon 3'), b: ROOM3 });
    if (g.room4Open) list.push({ id: 'r4', e: '🛒', n: t('Salon 4'), b: ROOM4 });
    list.push({ id: 'depot', e: '📦', n: t('Depo'), b: DEPOT });
    return list;
  }

  /** Görünüm açık mı (Sv.30+, şehir modu ve özel ekranlar dışında). */
  get enabled() {
    const g = this.game;
    return g.level >= ROOMS_VIEW.fromLevel && g.options.roomsView !== false && !g.viewMode && !g.cityMode && !g.drive?.active && !g.venues?.open;
  }

  /** Kameranın bakacağı nokta: seçili bölümün ortası (oyuncu yürüyünce bırakılır). */
  get target() {
    if (!this.focus) return null;
    const r = this.rooms.find((x) => x.id === this.focus);
    if (!r) return null;
    return (this._v ??= new THREE.Vector3()).set((r.b.minX + r.b.maxX) / 2, 0, (r.b.minZ + r.b.maxZ) / 2 + 2);
  }

  stats(r) {
    const g = this.game;
    const inR = (x, z) => x >= r.b.minX && x <= r.b.maxX && z >= r.b.minZ && z <= r.b.maxZ;
    if (r.id === 'depot') {
      const crates = [...(g.depot?.pallets?.values() ?? [])].reduce((a, p) => a + (p.stock ?? 0), 0);
      const trucks = g.depot?.trucks?.length ?? 0;
      return { text: `${t('{n} kasa', { n: crates })}${trucks ? ` · 🚚 ${trucks}` : ''}`, warn: crates < 10 ? t('stok az') : '', bad: crates < 10 };
    }
    const shelves = g.shelves.filter((s) => inR(s.x, s.z) && !s.id.startsWith('campaign'));
    const cap = shelves.reduce((a, s) => a + s.capacity, 0);
    const have = shelves.reduce((a, s) => a + s.count, 0);
    const fill = cap ? Math.round((have / cap) * 100) : 0;
    const empty = shelves.filter((s) => s.count === 0).length;
    const queue = g.checkouts.filter((c) => inR(c.x, c.z)).reduce((a, c) => a + c.queue.length, 0);
    const bad = empty > 0 || queue >= ROOMS_VIEW.longQueue;
    const warn = empty ? t('{n} raf boş', { n: empty }) : queue >= ROOMS_VIEW.longQueue ? t('uzun kuyruk') : '';
    return { text: `${t('raf %{n}', { n: fill })} · ${t('kuyruk {n}', { n: queue })}`, warn, bad };
  }

  update(dt) {
    const g = this.game;
    const on = this.enabled;
    document.body.classList.toggle('rooms-on', on);
    if (!on) {
      this.focus = null;
      if (!this.cams.classList.contains('hidden')) this.closeCams();
      return;
    }
    // Oyuncu yürümeye başlayınca kamera ona döner
    const m = g.input.move;
    if (this.focus && (Math.abs(m.x) > 0.1 || Math.abs(m.z) > 0.1)) {
      this.focus = null;
      this.renderBar();
    }
    this.barT -= dt;
    if (this.barT <= 0) {
      this.barT = 0.5;
      this.renderBar();
    }
    if (!this.cams.classList.contains('hidden')) {
      this.camT -= dt;
      if (this.camT <= 0) {
        this.camT = 1 / ROOMS_VIEW.camFps;
        this.drawCams();
      }
    }
  }

  renderBar() {
    const rooms = this.rooms;
    this.bar.innerHTML = `<button class="rb-cam" data-cams aria-label="${t('Kameralar')}">📹</button>${rooms.map((r) => {
      const s = this.stats(r);
      return `<button class="rb-card ${s.bad ? 'bad' : ''} ${this.focus === r.id ? 'on' : ''}" data-room="${r.id}"><b>${r.e} ${r.n}${s.bad ? ' ⚠️' : ''}</b><small>${s.warn || s.text}</small></button>`;
    }).join('')}`;
  }

  onBar(e) {
    const b = e.target.closest('button');
    if (!b) return;
    this.game.audio.play('click', 0.5);
    if (b.dataset.cams !== undefined) return this.openCams();
    this.focus = this.focus === b.dataset.room ? null : b.dataset.room;
    this.renderBar();
  }

  // ---- C · kameralar ----

  openCams() {
    const rooms = this.rooms;
    this.cams.innerHTML = `<div class="rc-head"><b>📹 ${t('Güvenlik kameraları')}</b><button data-close>✕</button></div><div class="rc-grid">${rooms.map((r) => `<button class="rc-box" data-room="${r.id}"><canvas width="240" height="150"></canvas><span>${r.e} ${r.n}</span><i>● REC</i></button>`).join('')}</div><p class="rc-note">${t('Bir kameraya dokun: kamera o bölüme geçer.')}</p>`;
    this.cams.classList.remove('hidden');
    this.camT = 0;
    this.drawCams();
  }

  closeCams() {
    this.cams.classList.add('hidden');
    this.cams.innerHTML = '';
  }

  onCams(e) {
    if (e.target === this.cams || e.target.closest('[data-close]')) return this.closeCams();
    const b = e.target.closest('[data-room]');
    if (!b) return;
    this.focus = b.dataset.room;
    this.game.audio.play('click', 0.5);
    this.closeCams();
    this.renderBar();
  }

  drawCams() {
    const g = this.game;
    const rooms = this.rooms;
    this.cams.querySelectorAll('.rc-box').forEach((box) => {
      const r = rooms.find((x) => x.id === box.dataset.room);
      if (!r) return;
      const c = box.querySelector('canvas');
      const ctx = c.getContext('2d');
      const W = c.width, H = c.height;
      const sx = W / (r.b.maxX - r.b.minX), sz = H / (r.b.maxZ - r.b.minZ);
      const X = (x) => (x - r.b.minX) * sx, Z = (z) => (z - r.b.minZ) * sz;
      const inR = (x, z) => x >= r.b.minX - 0.5 && x <= r.b.maxX + 0.5 && z >= r.b.minZ - 0.5 && z <= r.b.maxZ + 0.5;
      ctx.fillStyle = '#25302a';
      ctx.fillRect(0, 0, W, H);
      // Raflar: doluluğa göre renk
      for (const s of g.shelves) {
        if (!inR(s.x, s.z)) continue;
        const f = s.capacity ? s.count / s.capacity : 0;
        ctx.fillStyle = f === 0 ? '#e05555' : f < 0.3 ? '#e0a040' : '#7a9a7e';
        ctx.fillRect(X(s.x) - 1.4 * sx, Z(s.z) - 0.6 * sz, 2.8 * sx, 1.2 * sz);
      }
      // Depo paletleri: stok sayısıyla
      for (const p of g.depot?.pallets?.values() ?? []) {
        if (!inR(p.x, p.z)) continue;
        ctx.fillStyle = p.stock === 0 ? '#e05555' : '#b08a55';
        ctx.fillRect(X(p.x) - sx, Z(p.z) - sz, 2 * sx, 2 * sz);
        ctx.fillStyle = '#fff';
        ctx.font = '700 10px system-ui';
        ctx.fillText(String(p.stock), X(p.x) - 4, Z(p.z) + 4);
      }
      // Kasalar ve kuyruk
      for (const co of g.checkouts) {
        if (!inR(co.x, co.z)) continue;
        ctx.fillStyle = co.queue.length >= ROOMS_VIEW.longQueue ? '#ff6b6b' : '#9fb3a3';
        ctx.fillRect(X(co.x) - 1.1 * sx, Z(co.z) - 0.5 * sz, 2.2 * sx, sz);
        if (co.queue.length) {
          ctx.fillStyle = '#fff';
          ctx.font = '700 11px system-ui';
          ctx.fillText(String(co.queue.length), X(co.x) + 1.3 * sx, Z(co.z) + 4);
        }
      }
      // İnsanlar: müşteri, çalışan, oyuncu
      const dot = (p, col, rad) => { if (!inR(p.x, p.z)) return; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(X(p.x), Z(p.z), rad, 0, 7); ctx.fill(); };
      for (const cu of g.customers) dot(cu.position, cu.regular ? '#ff7eb0' : '#d7e6d8', 2.6);
      for (const w of g.workers) dot(w.position, '#ffd23f', 2.8);
      dot(g.player.position, '#ff4040', 3.4);
      // Tarama çizgileri
      ctx.fillStyle = 'rgba(0,0,0,0.12)';
      for (let y = 0; y < H; y += 3) ctx.fillRect(0, y, W, 1);
    });
  }
}
