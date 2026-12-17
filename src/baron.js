import { t } from './i18n.js';
import { BARON, FINANCE, CLUB } from './config.js';
import { formatMoney } from './hud.js';
import { CARDS } from './eventcards.js';

// Plan 2.0 §8 · Baron dönemi (Sv.66–85). Patron panelinde iki yeni sekme:
// 📈 Piyasa: finans terminali (gün içi fiyat, kaldıraçlı pozisyon 1×/2×/5×/10×, teminat çağrısı ve
// tasfiye, güç oyunları: söylenti, devralma) · 🥂 Sosyete: yat partisi, gala, jet, at, müzayede…
// Parti sayacı ve risk iştahı aile/sağlık kartlarını tetikler; ikisi de Erken Veda riskine eklenir.

const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a = 0, b = 100) => Math.max(a, Math.min(b, v));
const money = (n) => `${n < 0 ? '−' : ''}$${formatMoney(Math.abs(Math.round(n)))}`;

// Sosyete etkinlikleri. cost: taban tutar (seviyeyle büyür). fx: etkiler (influence, happy, family,
// health, stress, party, conscience, speed). own: kalıcı sahiplik (gün başı bakım), art/golf: özel sonuç.
const SOCIETY = [
  { id: 'yacht', emoji: '🛥️', title: t('Yat partisi ver'), text: t('Kasabanın tüm zenginleri ve iki bakan yardımcısı davetli. Masraf büyük, getirisi belirsiz.'), opts: [
    { label: t('Görkemli olsun'), cost: 60000, fx: { influence: 6, family: -6, health: -3, party: 12 }, res: t('Bir bakan yardımcısıyla tanıştın. Gazete: "Kasabada israf gecesi".') },
    { label: t('Sade olsun'), cost: 15000, fx: { influence: 2, party: 4 }, res: t('Kimse konuşmadı, kimse de unutmadı.') },
  ] },
  { id: 'charity', emoji: '🎗️', title: t('Hayır gecesi'), text: t('Vakfın gala yemeğinde masan hazır. Sosyetenin en "temiz" etkinliği.'), opts: [
    { label: t('Bağış yap'), cost: 40000, fx: { influence: 4, happy: 3, conscience: 6 }, res: t('Alkış aldın. Gazetede küçük ama sıcak bir haber.') },
    { label: t('Sadece katıl'), cost: 3000, fx: { influence: 1, party: 1 }, res: t('Fotoğraflarda yer aldın.') },
  ] },
  { id: 'jet', emoji: '✈️', title: t('Özel jet'), text: t('Satıcı "Senin seviyendeki herkeste var" diyor.'), own: true, opts: [
    { label: t('Satın al (günlük bakım)'), cost: 250000, upkeep: 1500, fx: { influence: 5, stress: -4 }, res: t('Toplantılara zamanında yetişiyorsun. Gider kalemi büyüdü.') },
    { label: t('Gerekince kirala'), cost: 6000, fx: { stress: -2 }, res: t('Akıllıca.') },
  ] },
  { id: 'auction', emoji: '🎨', title: t('Sanat müzayedesi'), text: t('Ünlü bir ressamın "kayıp" tablosu açık artırmada. Galerici "yatırım" diyor.'), opts: [
    { label: t('Pey ver, al'), cost: 80000, art: true, fx: { influence: 3, party: 3 }, res: t('Tablo salonunda. Bir uzman imzaya şüpheyle baktı… Birkaç gün içinde belli olur.') },
    { label: t('Uzman raporu iste'), cost: 2000, fx: { conscience: 1 }, res: t('Rapor: sahte. Galerici kasabayı terk etti.') },
  ] },
  { id: 'horse', emoji: '🏇', title: t('Yarış atı'), text: t('Şampiyon soyundan bir tay satışta. At sahipleri kulübüne üyelik de geliyor.'), own: true, opts: [
    { label: t('Al, ahır kur (günlük bakım)'), cost: 50000, upkeep: 800, fx: { influence: 4, party: 5 }, res: t('Her yarış günü locadasın; iş dünyası da orada.') },
    { label: t('Ortak ol'), cost: 14000, fx: { influence: 2, party: 2 }, res: t('Masraf da şan da paylaşılıyor.') },
  ] },
  { id: 'golf', emoji: '⛳', title: t('Golf ve yat kulübü'), text: t('Aidat yüksek ama her hafta "kulüpte tanıştığın biri" bir fırsat getirir.'), own: true, opts: [
    { label: t('Üye ol'), cost: 25000, golf: true, fx: { influence: 3, party: 4, health: 2 }, res: t('İlk hafta bir banka genel müdürüyle aynı masadasın.') },
  ] },
  { id: 'island', emoji: '🏝️', title: t('Özel ada tatili'), text: t('Bir haftalık kiralık ada. Ekonomi zorda, gazeteciler fotoğraf peşinde.'), opts: [
    { label: t('Aileyle git'), cost: 30000, fx: { family: 12, health: 5, stress: -15, happy: -3 }, res: t('Ailen seni yıllardır böyle görmemişti. Manşet: "Halk zorda, o adada".') },
    { label: t('Arkadaşlarla parti adası'), cost: 50000, fx: { party: 15, health: -6, family: -8, happy: -3 }, res: t('Üç gece uyumadın. Dönüşte evin kapısı kilitliydi.') },
  ] },
  { id: 'car', emoji: '🏎️', title: t('Lüks araba koleksiyonu'), text: t('Galerici yeni gelen spor arabayı "yalnız sizin için" ayırmış.'), opts: [
    { label: t('Al, kendin sür'), cost: 35000, fx: { influence: 3, party: 6, health: -2, speed: 15 }, res: t('Sahil yolunda 220 km/s. Kalbin hâlâ hızlı atıyor.') },
    { label: t('Al, şoför kullansın'), cost: 35000, fx: { influence: 3 }, res: t('Arka koltukta hız yok ama itibar var.') },
  ] },
  { id: 'gala', emoji: '🥂', title: t('Sabaha kadar gala'), text: t('Moda haftasının kapanış gecesi. Ertesi sabah yönetim kurulu toplantın var.'), opts: [
    { label: t('Sabaha kadar kal'), cost: 0, fx: { party: 10, health: -5, influence: 2, stress: 5 }, res: t('Toplantıda gözlerin kapanıyordu. Bir kararı yanlış imzaladın.') },
    { label: t('Gece yarısı çık'), cost: 0, fx: { party: 3, influence: 1 }, res: t('Herkesle fotoğraf, yeterli uyku.') },
  ] },
  { id: 'magazine', emoji: '📸', title: t('Magazin röportajı'), text: t('Ünlü bir dergi kapak röportajı istiyor. Fotoğrafçı evine gelmek istiyor.'), opts: [
    { label: t('Evini aç, aileyle poz ver'), cost: 0, fx: { happy: 3, influence: 2, family: -4 }, res: t('Kapak çok sevildi; çocuklar okulda alay konusu oldu.') },
    { label: t('Yalnız ofiste'), cost: 0, fx: { influence: 2, party: 2 }, res: t('"Kasabanın en yalnız patronu" başlığı biraz acıttı.') },
  ] },
];

export class Baron {
  constructor(game) {
    this.game = game;
    this.positions = [];   // { key, id, dir, entry, margin, lev, warned }
    this.nextKey = 1;
    this.drift = {};       // gün içi fiyat sapması (hisse kimliğine göre)
    this.boost = {};       // içeriden bilgi: ertesi gün fiyat sıçraması
    this.party = 0;        // parti sayacı (0–100)
    this.partyPeak = 0;
    this.speed = 0;        // hız tutkusu (Erken Veda riski)
    this.owned = {};       // jet / horse / golf
    this.done = {};        // sosyete etkinliği → son gün
    this.art = null;       // { paid, day }
    this.sel = 'ucuzcu';
    this.lev = 1;
    this.size = 1;         // BARON.sizes indeksi
    this.stats = { wins: 0, liquidated: 0, rumors: 0, society: 0, takeovers: 0 };
    this.acc = 0;
    this.trace = {};       // gün içi fiyat izi (grafik)
  }

  get unlocked() {
    return this.game.level >= BARON.fromLevel;
  }

  get costScale() {
    return 1 + Math.max(0, this.game.level - BARON.fromLevel) * 0.06;
  }

  // ---- Fiyat ve pozisyonlar ----

  price(id) {
    return this.game.finance.stocks[id].price * (1 + (this.drift[id] ?? 0));
  }

  change(id) {
    const h = this.game.finance.stocks[id].history;
    const prev = h[h.length - 2] ?? h[h.length - 1];
    return ((this.price(id) - prev) / prev) * 100;
  }

  pnl(p) {
    return p.margin * p.lev * p.dir * ((this.price(p.id) - p.entry) / p.entry);
  }

  get exposure() {
    return this.positions.reduce((a, p) => a + p.margin * p.lev, 0);
  }

  /** Risk iştahı (0–100): açık pozisyon büyüklüğünün servete oranı. */
  get appetite() {
    const g = this.game;
    const net = Math.max(1, g.money + g.finance.portfolio + this.positions.reduce((a, p) => a + p.margin, 0));
    return Math.round(clamp((this.exposure / net) * 50));
  }

  companies() {
    return Object.entries(FINANCE.companies).filter(([, c]) => this.game.level >= c.level);
  }

  open(dir) {
    const g = this.game;
    if (!g.finance.invest) return g.hud.toast(t('Önce yatırım şirketini kur (tablet → Finans)'));
    const margin = Math.max(BARON.minMargin, Math.round(g.money * BARON.sizes[this.size]));
    if (g.money < margin) return g.hud.toast(t('Yeterli nakit yok'));
    g.spend(margin);
    const id = this.sel;
    this.positions.push({ key: this.nextKey++, id, dir, entry: this.price(id), margin, lev: this.lev, warned: false });
    g.social?.add('stress', this.lev);
    if (this.lev >= 10) g.legal?.add(2);
    g.goals?.event('stockbuy');
    g.hud.toast(`${dir > 0 ? `▲ ${t('Yükseliş')}` : `▼ ${t('Düşüş')}`} · ${this.lev}× · ${FINANCE.companies[id].emoji} ${FINANCE.companies[id].name} · ${money(margin)}`);
    g.save();
  }

  close(key, { quiet = false } = {}) {
    const g = this.game;
    const i = this.positions.findIndex((p) => p.key === key);
    if (i < 0) return 0;
    const p = this.positions.splice(i, 1)[0];
    const v = this.pnl(p);
    g.money += Math.max(0, p.margin + v);
    if (v > 0) this.stats.wins++;
    g.hud.setMoney(g.money);
    if (!quiet) g.hud.toast(`${t('Pozisyon kapandı')}: ${v >= 0 ? '+' : ''}${money(v)}`);
    g.save();
    return v;
  }

  addMargin(key) {
    const g = this.game;
    const p = this.positions.find((x) => x.key === key);
    if (!p) return '';
    const add = Math.round(p.margin * 0.5);
    if (g.money < add) return t('Yeterli nakit yok');
    g.spend(add);
    // Teminat eklemek kaldıracı düşürür (aynı büyüklük, daha çok teminat)
    const size = p.margin * p.lev;
    p.margin += add;
    p.lev = Math.max(1, size / p.margin);
    p.warned = false;
    return `💵 −$${formatMoney(add)}`;
  }

  liquidate(p) {
    const g = this.game;
    this.positions.splice(this.positions.indexOf(p), 1);
    this.stats.liquidated++;
    g.social?.add('family', -5);
    g.social?.add('health', -3);
    g.social?.add('stress', 10);
    const name = g.social?.partner?.stage === 'married' ? g.social.partner.name : null;
    g.hud.toast(`💥 ${t('Pozisyon tasfiye edildi')}: ${FINANCE.companies[p.id].name} ${Math.round(p.lev)}× · ${money(-p.margin)}${name ? ` · ${t('{name}: "Yine mi?"', { name })}` : ''}`);
    g.save();
  }

  // ---- Güç oyunları ----

  rumor() {
    const g = this.game;
    const R = BARON.rumor;
    const cost = Math.round(R.cost * this.costScale);
    if (g.money < cost) return g.hud.toast(t('Yeterli nakit yok'));
    g.spend(cost);
    const id = this.sel;
    this.drift[id] = clamp((this.drift[id] ?? 0) - rand(...R.drop), -BARON.maxDrift, BARON.maxDrift);
    g.legal?.add(R.risk);
    g.legacyPoint?.('conscience', -4);
    g.relations?.change('editor', 4);
    this.stats.rumors++;
    g.hud.toast(`🗞️ ${t('Söylenti yayıldı: {name} düşüşte. Bir gazeteci iz sürüyor.', { name: FINANCE.companies[id].name })}`);
    g.save();
  }

  takeoverCost(id) {
    const s = this.game.finance.stocks[id];
    const need = FINANCE.control - s.owned;
    return need > 0 ? Math.round(need * s.price * BARON.takeover.premium) : 0;
  }

  takeover() {
    const g = this.game;
    const id = this.sel;
    const s = g.finance.stocks[id];
    if (s.owned < BARON.takeover.from || s.owned >= FINANCE.control) return;
    const cost = this.takeoverCost(id);
    if (g.money < cost) return g.hud.toast(t('Yeterli nakit yok'));
    const need = FINANCE.control - s.owned;
    const base = Math.round(need * s.price);
    g.spend(cost - base); // prim kurucu aileye
    g.finance.buy(id, need);
    this.stats.takeovers++;
    g.legacyPoint?.('conscience', 1);
    g.hud.toast(`🤝 ${t('Devralma tamam: kurucu aile hisselerini sattı')}`);
  }

  // ---- Sosyete ----

  societyCost(o) {
    return Math.round(o.cost * this.costScale);
  }

  societyWait(ev) {
    if (ev.own && this.owned[ev.id]) return Infinity;
    const last = this.done[ev.id];
    if (last === undefined) return 0;
    return Math.max(0, last + BARON.societyCooldown - this.game.day.day);
  }

  attend(id, i) {
    const g = this.game;
    const ev = SOCIETY.find((e) => e.id === id);
    const o = ev?.opts[i];
    if (!o || this.societyWait(ev) > 0) return;
    const cost = this.societyCost(o);
    if (cost && g.money + g.bank.deposit < cost) return g.hud.toast(t('Yeterli nakit yok'));
    const E = g.events.effects({}, { fixed: true });
    if (cost) E.cash(-cost);
    this.apply(E, o.fx);
    this.done[id] = g.day.day;
    this.stats.society++;
    if (o.upkeep) this.owned[id] = { upkeep: o.upkeep };
    if (o.golf) this.owned.golf = { upkeep: 0, since: g.day.day };
    if (o.art) this.art = { paid: cost, day: g.day.day + 3 };
    g.goals?.event('society');
    g.audio.play('coins', 0.5);
    g.hud.setMoney(g.money);
    g.hud.toast(`${ev.emoji} ${t(o.res)}${E.summary.length ? ` · ${E.summary.join(' · ')}` : ''}`);
    g.save();
  }

  apply(E, fx = {}) {
    const g = this.game;
    if (fx.influence) E.influence(fx.influence);
    if (fx.happy) E.happy(fx.happy);
    if (fx.family) E.family(fx.family);
    if (fx.health) E.health(fx.health);
    if (fx.stress) E.stress(fx.stress);
    if (fx.party) this.addParty(fx.party, E);
    if (fx.conscience) g.legacyPoint?.('conscience', fx.conscience);
    if (fx.speed) this.speed = clamp(this.speed + fx.speed);
  }

  addParty(n, E) {
    this.party = clamp(this.party + n);
    this.partyPeak = Math.max(this.partyPeak, this.party);
    E?.summary.push(`🥂 ${n >= 0 ? '+' : '−'}${Math.abs(n)} ${t('parti')}`);
  }

  // ---- Döngü ----

  update(dt) {
    if (!this.unlocked) return;
    this.acc += dt;
    if (this.acc < 1) return;
    this.acc = 0;
    const g = this.game;
    for (const [id] of this.companies()) {
      const vol = BARON.intraVol * (this.positions.some((p) => p.id === id) ? 1.6 : 1);
      this.drift[id] = clamp((this.drift[id] ?? 0) + rand(-vol, vol * 1.03), -BARON.maxDrift, BARON.maxDrift);
      const tr = (this.trace[id] ??= []);
      tr.push(this.price(id));
      if (tr.length > 90) tr.shift();
    }
    for (const p of [...this.positions]) {
      const v = this.pnl(p);
      if (v <= -p.margin) this.liquidate(p);
      else if (v <= -p.margin * BARON.marginCall && !p.warned) {
        p.warned = true;
        g.hud.toast(`⚠️ ${t('Teminat çağrısı: {name}', { name: FINANCE.companies[p.id].name })}`);
        g.events.addNow?.('bar_margin', { key: p.key, name: FINANCE.companies[p.id].name });
      }
    }
  }

  endOfDay(today) {
    const g = this.game;
    if (!this.unlocked) return;
    const st = g.finance.stocks;
    // Gün içi sapma kalıcı olur, içeriden bilgi sıçraması eklenir
    for (const [id, s] of Object.entries(st)) {
      const f = (1 + (this.drift[id] ?? 0)) * (1 + (this.boost[id] ?? 0));
      if (f !== 1) {
        s.price = Math.max(100, Math.round(s.price * f));
        s.history[s.history.length - 1] = s.price;
      }
    }
    this.drift = {};
    this.boost = {};
    this.trace = {};
    // Sahip olunanların bakımı
    let upkeep = 0;
    for (const o of Object.values(this.owned)) upkeep += Math.round((o.upkeep ?? 0) * this.costScale);
    if (upkeep) {
      g.money -= upkeep;
      today.baronUpkeep = upkeep;
    }
    if (this.owned.horse && Math.random() < 0.12) {
      g.politics && (g.politics.temp += 3);
      g.hud.toast(`🏆 ${t('Atın kupayı kazandı! Locada iş dünyası seni tebrik ediyor')}`);
    }
    if (this.art && g.day.day >= this.art.day) {
      if (Math.random() < 0.5) {
        g.money += this.art.paid * 2;
        g.hud.toast(`🎨 ${t('Tablo gerçek çıktı, değeri ikiye katlandı: +${n}', { n: formatMoney(this.art.paid * 2) })}`);
      } else g.hud.toast(`🎨 ${t('Tablo sahte çıktı. Galerici ortadan kayboldu.')}`);
      this.art = null;
    }
    if (this.owned.golf && (g.day.day - this.owned.golf.since) % 7 === 6) g.events.later.push({ id: 'bar_golf', day: g.day.day + 1 });
    // Parti erir; risk iştahı stres yapar
    this.party = clamp(this.party - BARON.partyDecay);
    this.speed = clamp(this.speed - 0.5);
    if (g.social) g.social.add('stress', this.appetite / 25);
    today.baron = { party: Math.round(this.party), positions: this.positions.length };
  }

  // ---- Arayüz (Patron paneli sekmeleri) ----

  marketHtml() {
    const g = this.game;
    const F = g.finance;
    if (!F.invest) {
      return `<div class="pt-card"><b>📈 ${t('Finans terminali')}</b><p>${t('Borsada pozisyon açmak için önce yatırım şirketini kur.')}</p><button data-act="fin">${t('Yatırım şirketi kur')}</button></div>`;
    }
    const posVal = this.positions.reduce((a, p) => a + p.margin + this.pnl(p), 0);
    const day = this.companies().reduce((a, [id]) => a + this.change(id) * F.stocks[id].owned, 0) / 100;
    const rows = this.companies().map(([id, c]) => {
      const ch = this.change(id);
      const own = F.stocks[id].owned;
      return `<button class="bt-stock ${id === this.sel ? 'on' : ''}" data-stk="${id}"><span>${c.emoji}</span><div><b>${c.name}</b><small>${t('Hissen %{n}', { n: own })}${own >= FINANCE.control ? ' · 🏆' : ''}</small></div><div class="bt-p">$${formatMoney(Math.round(this.price(id)))}<small class="${ch >= 0 ? 'up' : 'down'}">${ch >= 0 ? '▲' : '▼'} %${Math.abs(ch).toFixed(1)}</small></div></button>`;
    }).join('');
    const c = FINANCE.companies[this.sel];
    const s = F.stocks[this.sel];
    const note = { 1: t('1×: kayıp en fazla yatırdığın kadar.'), 2: t('2×: kazanç da kayıp da iki katı.'), 5: t('5×: %20 ters hareket teminatı siler.'), 10: t('10×: %10 ters hareket pozisyonu tasfiye eder. Hukuki risk artar.') }[this.lev];
    const margin = Math.max(BARON.minMargin, Math.round(g.money * BARON.sizes[this.size]));
    const pos = this.positions.length ? this.positions.map((p) => {
      const v = this.pnl(p);
      const warn = v < -p.margin * BARON.marginCall;
      return `<div class="bt-pos ${warn ? 'warn' : ''}"><b>${p.dir > 0 ? '▲' : '▼'} ${FINANCE.companies[p.id].emoji} ${FINANCE.companies[p.id].name} · ${Math.round(p.lev * 10) / 10}×</b><span class="${v >= 0 ? 'up' : 'down'}">${v >= 0 ? '+' : ''}${money(v)}</span><small>${t('teminat {m} · giriş {e}', { m: money(p.margin), e: `$${formatMoney(Math.round(p.entry))}` })}</small>${warn ? `<i>⚠️ ${t('Teminat çağrısı')}</i>` : ''}<button data-close="${p.key}">${t('Kapat')}</button></div>`;
    }).join('') : `<p class="note">${t('Açık pozisyon yok.')}</p>`;
    const tk = s.owned >= BARON.takeover.from && s.owned < FINANCE.control;
    return `<div class="baron-term">
      <div class="bt-head"><div><small>${t('Portföy')}</small><b>$${formatMoney(Math.round(F.portfolio + posVal))}</b></div><div class="${day >= 0 ? 'up' : 'down'}">${day >= 0 ? '▲' : '▼'} $${formatMoney(Math.abs(Math.round(day)))} ${t('bugün')}</div><div><small>⚖️ ${t('Risk iştahı')}</small><b>${this.appetite}</b></div><div><small>🥂 ${t('Parti')}</small><b>${Math.round(this.party)}</b></div></div>
      <div class="bt-list">${rows}</div>
      <div class="bt-chart"><b>${c.emoji} ${c.name}</b><canvas width="360" height="120"></canvas></div>
      <div class="bt-row">${BARON.levs.map((l) => `<button data-lev="${l}" class="${this.lev === l ? 'on' : ''}">${l}×</button>`).join('')}<span></span>${BARON.sizes.map((z, i) => `<button data-size="${i}" class="${this.size === i ? 'on' : ''}">%${Math.round(z * 100)}</button>`).join('')}</div>
      <p class="note">${note} ${t('Teminat: {m}', { m: money(margin) })}</p>
      <div class="bt-row"><button class="bt-long" data-trade="1">▲ ${t('Yükselişe oyna')}</button><button class="bt-short" data-trade="-1">▼ ${t('Düşüşe oyna')}</button></div>
      <h4>${t('Açık pozisyonlar')}</h4>${pos}
      <h4>🎲 ${t('Güç oyunları')}</h4>
      <div class="bt-row"><button data-pow="rumor">🗞️ ${t('Söylenti yay')}<small>$${formatMoney(Math.round(BARON.rumor.cost * this.costScale))} · ⚖️↑</small></button>
      <button data-pow="takeover" ${tk ? '' : 'disabled'}>🤝 ${t('Devralma teklifi')}<small>${tk ? `$${formatMoney(this.takeoverCost(this.sel))}` : t('%{a}–%{b} hissede', { a: BARON.takeover.from, b: FINANCE.control })}</small></button></div>
      <p class="note">${t('Söylenti fiyatı düşürür, sen ucuza toplarsın; ama hukuki risk ve vicdan bedeli var.')}</p>
    </div>`;
  }

  drawChart(root) {
    const cv = root.querySelector('.bt-chart canvas');
    if (!cv) return;
    const ctx = cv.getContext('2d');
    const W = cv.width, H = cv.height;
    const tr = this.trace[this.sel] ?? [];
    const h = tr.length > 8 ? tr : [...this.game.finance.stocks[this.sel].history.slice(0, -1), this.price(this.sel)];
    const lo = Math.min(...h) * 0.99, hi = Math.max(...h) * 1.01;
    const y = (v) => H - 10 - ((v - lo) / Math.max(1, hi - lo)) * (H - 20);
    ctx.fillStyle = '#0d1117';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#21262d';
    for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(0, (H / 4) * i); ctx.lineTo(W, (H / 4) * i); ctx.stroke(); }
    const up = h[h.length - 1] >= h[0];
    ctx.beginPath();
    h.forEach((v, i) => { const X = (i / Math.max(1, h.length - 1)) * W; i ? ctx.lineTo(X, y(v)) : ctx.moveTo(X, y(v)); });
    ctx.strokeStyle = up ? '#3fb950' : '#f85149';
    ctx.lineWidth = 3;
    ctx.stroke();
    for (const p of this.positions.filter((q) => q.id === this.sel)) {
      ctx.setLineDash([6, 5]);
      ctx.strokeStyle = '#d29922';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(0, y(p.entry)); ctx.lineTo(W, y(p.entry)); ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  societyHtml() {
    const g = this.game;
    const cards = SOCIETY.map((ev) => {
      const wait = this.societyWait(ev);
      const opts = wait === Infinity ? `<p class="note">✔️ ${t('Sahipsin')}</p>` : wait > 0 ? `<p class="note">${t('{n} gün sonra yeniden', { n: wait })}</p>`
        : ev.opts.map((o, i) => {
          const cost = this.societyCost(o);
          return `<button data-soc2="${ev.id}:${i}" ${cost > g.money + g.bank.deposit ? 'disabled' : ''}><span>${t(o.label)}</span><small>${cost ? `$${formatMoney(cost)}` : t('ücretsiz')}${o.upkeep ? ` + $${formatMoney(Math.round(o.upkeep * this.costScale))}/${t('gün')}` : ''}</small></button>`;
        }).join('');
      return `<div class="pt-card soc2"><b>${ev.emoji} ${t(ev.title)}</b><p>${t(ev.text)}</p><div class="soc2-opts">${opts}</div></div>`;
    }).join('');
    return `<div class="soc-meters"><div><b>🥂 ${t('Parti sayacı')}</b><div class="soc-bar"><i style="width:${Math.round(this.party)}%;background:#bc8cff"></i></div></div></div>
      <p class="note">${t('Çoğu etkinlik israf, bazıları bağlantı getirir. Parti sayacı yükseldikçe aile ve sağlık kartları gelir.')}</p>${cards}`;
  }

  /** Patron panelindeki tıklamalar. true dönerse işlendi. */
  click(b) {
    const d = b.dataset;
    if (d.stk) { this.sel = d.stk; return true; }
    if (d.lev) { this.lev = Number(d.lev); return true; }
    if (d.size) { this.size = Number(d.size); return true; }
    if (d.trade) { this.open(Number(d.trade)); return true; }
    if (d.close) { this.close(Number(d.close)); return true; }
    if (d.pow === 'rumor') { this.rumor(); return true; }
    if (d.pow === 'takeover') { this.takeover(); return true; }
    if (d.soc2) { const [id, i] = d.soc2.split(':'); this.attend(id, Number(i)); return true; }
    return false;
  }

  serialize() {
    const { positions, nextKey, party, partyPeak, speed, owned, done, art, stats } = this;
    return { positions, nextKey, party, partyPeak, speed, owned, done, art, stats };
  }

  restore(d) {
    if (!d) return;
    Object.assign(this, d);
    this.stats = { wins: 0, liquidated: 0, rumors: 0, society: 0, takeovers: 0, ...d.stats };
  }
}

// ---- Baron dönemine özgü kartlar (Sv.66+) ----

const B = (g) => g.baron;
const kidOf = (g, age) => g.social?.kids.find((k) => g.day.day - k.born >= age && !k.abroad);
export const BARON_CARDS = [
  {
    id: 'bar_margin', emoji: '📉', need: 'baron', followup: true,
    title: t('Teminat çağrısı: {name}'),
    text: t('Pozisyonun teminat sınırına yaklaştı. Banka ya teminat ister ya da pozisyonu kapatır.'),
    choices: [
      { label: t('Teminat ekle'), do: (g, E, v) => B(g).addMargin(v.key) },
      { label: t('Zararına kapat'), do: (g, E, v) => { const x = B(g).close(v.key, { quiet: true }); return `💵 ${x >= 0 ? '+' : '−'}$${formatMoney(Math.abs(Math.round(x)))}`; } },
      { label: t('Bekle, döner'), do: (g, E) => { E.stress(6); E.health(-2); } },
    ],
  },
  {
    id: 'bar_insider', emoji: '🕵️', need: 'baron', minLevel: 66, cooldown: 9, when: (g) => g.finance.invest,
    vars: (g) => { const list = B(g).companies(); const [id, c] = list[Math.floor(Math.random() * list.length)]; return { id, name: c.name }; },
    title: t('İçeriden bilgi'),
    text: t('Bankadaki bir tanıdığın, {name} hakkında yarın açıklanacak iyi bir haberi bugünden fısıldıyor.'),
    choices: [
      { label: t('Bugün hisse al'), do: (g, E, v) => { g.finance.buy(v.id, 5); B(g).boost[v.id] = 0.1; E.risk(15); g.legacyPoint?.('conscience', -4); return t('Hisseyi topladın. SPK işlemlere bakıyor.'); } },
      { label: t('Teşekkür et, dokunma'), do: (g, E) => { E.rel('banker', 3); g.legacyPoint?.('conscience', 3); return t('Temiz kaldın.'); } },
    ],
  },
  {
    id: 'bar_golf', emoji: '⛳', need: 'baron', followup: true,
    title: t('Kulüpte tanıştığın biri'),
    text: t('Golf sahasında bir yatırımcı yeni bir girişimden söz ediyor: "Ortak olursan ikimiz de kazanırız."'),
    choices: [
      { label: t('Ortak ol ($40K)'), cost: 40000, do: (g, E) => { E.cash(-40000); if (Math.random() < 0.6) { E.cash(72000); E.rel('investor', 4); return t('Girişim büyüdü, payını sattın.'); } return t('Girişim battı.'); } },
      { label: t('Kibarca geç'), do: () => '' },
    ],
  },
  {
    id: 'bar_donation', emoji: '💼', need: 'politics', minLevel: 66, cooldown: 14,
    title: t('Kampanyana "bağış" teklifi'),
    text: t('İnşaat patronu Rıza Bey kampanyana büyük bir bağış öneriyor. Karşılığında liman ihalesini istiyor.'),
    choices: [
      { label: t('Kabul et'), do: (g, E) => { E.cash(60000); E.influence(6); E.risk(18); g.legacyPoint?.('conscience', -5); } },
      { label: t('Bağışı al, söz verme'), do: (g, E) => { E.cash(60000); E.risk(6); E.rel('rival', -6); } },
      { label: t('Reddet, basına açıkla'), do: (g, E) => { E.happy(3); E.influence(3); g.legacyPoint?.('conscience', 4); } },
    ],
  },
  {
    id: 'bar_third_term', emoji: '🗳️', need: 'politics', minLevel: 70, once: true, when: (g) => g.politics.mayor,
    title: t('Üçüncü dönem kararı'),
    text: t('Kanun iki dönem diyor. Meclisteki çoğunluğunla kuralı değiştirebilirsin.'),
    choices: [
      { label: t('Kuralı değiştir, aday ol'), do: (g, E) => { E.influence(10); E.happy(-8); E.risk(10); g.legacyPoint?.('conscience', -6); return t('Meydanda ilk protesto.'); } },
      { label: t('Yerine güvendiğin birini aday göster'), do: (g, E) => { E.influence(3); g.legacyPoint?.('conscience', 2); } },
      { label: t('Siyaseti bırakmayı düşün'), do: (g, E) => { E.family(6); E.health(4); E.stress(-10); } },
    ],
  },
  {
    id: 'bar_port', emoji: '🏗️', need: 'politics', minLevel: 68, cooldown: 20, when: (g) => g.politics.mayor,
    title: t('Liman genişletme projesi'),
    text: t('Meclis onayı senin elinde. Limanda payın olan bir şirket var: çıkar çatışması.'),
    choices: [
      { label: t('Onayla, payını açıkla'), do: (g, E) => { E.cash(30000); E.influence(4); g.legacyPoint?.('conscience', 2); } },
      { label: t('Onayla, payını gizle'), do: (g, E) => { E.cash(70000); E.risk(15); g.legacyPoint?.('conscience', -5); } },
      { label: t('Projeyi ertele'), do: (g, E) => { E.happy(-2); } },
    ],
  },
  {
    id: 'bar_star', emoji: '⭐', need: 'club', minLevel: 66, cooldown: 16, when: (g) => g.club.role === 'president',
    title: t('Yıldız forvet teklifi'),
    text: t('Şampiyonluk için pahalı bir forvet alınabilir. Kulüp kasası bunu kaldırır mı?'),
    choices: [
      { label: t('Cebinden al ($90K)'), cost: 90000, do: (g, E) => { E.cash(-90000); g.club.strength = Math.min(CLUB.transfer.max, g.club.strength + 8); E.fans(6); } },
      { label: t('Kulübe borçla aldır'), do: (g, E) => { E.clubCash(-90000); g.club.strength = Math.min(CLUB.transfer.max, g.club.strength + 8); E.risk(4); } },
      { label: t('Alma'), do: (g, E) => { E.fans(-4); } },
    ],
  },
  {
    id: 'bar_stadium', emoji: '🏟️', need: 'club', minLevel: 70, once: true, when: (g) => g.club.role === 'president',
    title: t('Yeni stadyum'),
    text: t('Kulübün eski stadyumu küçük kaldı. Şehir arazisine büyük bir stadyum yapılabilir.'),
    choices: [
      { label: t('Belediye arazisini kulübe ver'), when: (g) => g.politics?.mayor, hideIfNot: true, do: (g, E) => { E.fans(10); E.risk(10); g.legacyPoint?.('conscience', -3); } },
      { label: t('Holding yapsın, adını taşısın ($250K)'), cost: 250000, do: (g, E) => { E.cash(-250000); E.fans(12); E.influence(5); } },
      { label: t('Şimdilik eski stat yeter'), do: (g, E) => { E.fans(-3); } },
    ],
  },
  {
    id: 'bar_abroad', emoji: '🎓', need: 'social', minLevel: 66, cooldown: 20, when: (g) => !!kidOf(g, 16),
    vars: (g) => ({ kid: kidOf(g, 16).name }),
    title: t('Yurt dışında okumak istiyor: {kid}'),
    text: t('Büyük şehirde işletme okumak istiyor. Eşin karşı: "Burada kalsın, holdingi öğrensin."'),
    choices: [
      { label: t('Gönder ($40K)'), cost: 40000, do: (g, E, v) => { const k = g.social.kids.find((x) => x.name === v.kid); if (k) { k.abroad = true; k.rel = clamp(k.rel + 6); } E.cash(-40000); E.family(2); } },
      { label: t('Holdingde staja başlat'), do: (g, E, v) => { const k = g.social.kids.find((x) => x.name === v.kid); if (k) { k.abroad = true; k.heir = true; k.rel = clamp(k.rel - 3); } return t('Kırgın ama işi öğreniyor. Varis yolunda.'); } },
      { label: t('Kararı ona bırak'), do: (g, E, v) => { const k = g.social.kids.find((x) => x.name === v.kid); if (k) { k.abroad = true; k.rel = clamp(k.rel + 10); } E.family(6); } },
    ],
  },
  {
    id: 'bar_sleepless', emoji: '🌙', need: 'social', minLevel: 66, cooldown: 6, when: (g) => B(g).appetite > 35 || B(g).positions.length >= 3,
    title: t('Borsa ekranı gece de açık'),
    text: t('Saat 04.00, grafikler hâlâ yanıp sönüyor. Doktorun "stres testine gel" mesajı okunmadı.'),
    choices: [
      { label: t('Teste git, akşamları ekran yok'), hours: 2, do: (g, E) => { E.cash(-2000); E.health(7); E.stress(-12); } },
      { label: t('Erteleme, piyasa beklemez'), do: (g, E) => { E.health(-5); E.stress(5); } },
    ],
  },
  {
    id: 'bar_press_party', emoji: '📰', need: 'baron', minLevel: 66, cooldown: 10, when: (g) => B(g).party > 40,
    title: t('Manşet: "Halk zorda, patron partide"'),
    text: t('Gazete son yat partinin fotoğraflarını basmış. Mahallede konuşulan tek şey bu.'),
    choices: [
      { label: t('Bir hayır gecesi düzenle ($20K)'), cost: 20000, do: (g, E) => { E.cash(-20000); E.happy(3); g.legacyPoint?.('conscience', 3); } },
      { label: t('Basın açıklaması yap'), do: (g, E) => { E.influence(-2); } },
      { label: t('Görmezden gel'), do: (g, E) => { E.happy(-4); E.influence(-3); } },
    ],
  },
  {
    id: 'bar_spouse_party', emoji: '💔', need: 'social', minLevel: 66, cooldown: 8, when: (g) => !!g.social.partner && B(g).party > 45,
    vars: (g) => ({ name: g.social.partner.name }),
    title: t('{name}: "Her gece başka bir davet"'),
    text: t('Sabah kahvaltısında kimse konuşmuyor. Çocuklar seni dergi kapaklarından tanıyor.'),
    choices: [
      { label: t('Partileri bırak'), do: (g, E) => { B(g).addParty(-20, E); E.family(10); } },
      { label: t('Bir sonrakine birlikte gidin'), do: (g, E) => { B(g).addParty(4, E); E.family(3); } },
      { label: t('Tartış'), do: (g, E) => { E.family(-10); E.stress(8); } },
    ],
  },
];
CARDS.push(...BARON_CARDS);
