import * as THREE from 'three';
import { t, num } from './i18n.js';
import { prop } from './assets.js';
import { OFFICE, PRODUCTS, SPECIALS, specialsAt, CAMPAIGN, RENT, AD_TYPES, ACCOUNTANT_TIERS, SALE_DAY, CAMPAIGN_PROMO, CAMPAIGN_TYPES, GM, BANK, FINANCE } from './config.js';

// Günlük oranı yüzde olarak yaz (0.003 → 0,3)
const pct = (r) => num(Math.round(r * 10000) / 100);
import { formatMoney } from './hud.js';

// Muhasebe odası: mağazanın arka sağ köşesi. İçeri girince Sipariş / Banka / Kampanya paneli açılır.

export class Office {
  constructor(game) {
    this.game = game;
    const [dx, dz] = OFFICE.door;
    this.x = dx;
    this.z = dz;
    this.build();
    this.panel = new OfficePanel(game, this);
  }

  build() {
    const g = this.game;
    const s = g.scene;
    const O = OFFICE;
    const add = (name, x, z, rotY = 0, y = 0, scale = 1) => {
      const m = prop(name);
      m.position.set(x, y, z);
      m.rotation.y = rotY;
      m.scale.setScalar(scale);
      s.add(m);
      return m;
    };
    // Alçak bölme duvarlar (kapı sol önde)
    const w1 = add('wall', 10.65, O.maxZ, 0);
    w1.scale.set(0.675, 0.32, 1);
    g.nav.setBox('office-front', { minX: 9.3, maxX: 12, minZ: O.maxZ - 0.25, maxZ: O.maxZ + 0.25 });
    const w2 = add('wall', O.minX, -14.65, Math.PI / 2);
    w2.scale.set(0.675, 0.32, 1);
    g.nav.setBox('office-side', { minX: O.minX - 0.25, maxX: O.minX + 0.25, minZ: O.minZ, maxZ: -13.3 });
    // Halı, masa, sandalye, dolap, lamba, tablo
    add('rug_rectangle_A', 9.9, -13.4, Math.PI / 2);
    add('table_medium', 10.5, -13.6);
    add('chair_A', 11.3, -13.6, -Math.PI / 2);
    add('lamp_table', 10.9, -14.1, 0, 1.0, 0.55);
    add('cabinet_medium_decorated', 10.4, -15.45);
    add('book_set', 9.8, -13.2, 0.3, 1.25, 1);
    g.nav.setBox('office-desk', { minX: 9.5, maxX: 11.9, minZ: -16, maxZ: -12.6 });
    // Bilgisayar
    const pc = new THREE.Group();
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.5, 0.12), new THREE.MeshStandardMaterial({ color: 0x3c4552 }));
    base.position.y = 0.25;
    const screen = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.55, 0.9), new THREE.MeshStandardMaterial({ color: 0x9be7ff, emissive: 0x2a6f84 }));
    screen.position.y = 0.6;
    pc.add(base, screen);
    pc.position.set(10.3, 1.0, -13.6);
    pc.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    s.add(pc);
    // Kapıdaki etkileşim alanı
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = 'rgba(80,140,255,0.3)';
    ctx.strokeStyle = '#cfe1ff';
    ctx.lineWidth = 12;
    ctx.setLineDash([26, 16]);
    ctx.beginPath();
    ctx.roundRect(10, 10, 236, 236, 34);
    ctx.fill();
    ctx.stroke();
    ctx.font = '80px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🧾', 128, 100);
    ctx.font = 'bold 36px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#fff';
    ctx.fillText('Muhasebe', 128, 190);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const zone = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
    zone.rotation.x = -Math.PI / 2;
    zone.position.set(this.x, 0.03, this.z);
    zone.renderOrder = 1;
    s.add(zone);
  }

  inRange(p) {
    return Math.abs(p.x - this.x) < 1.0 && Math.abs(p.z - this.z) < 1.0;
  }

  update() {
    this.panel.update();
  }
}

// ---- Panel ---------------------------------------------------------------------------------

class OfficePanel {
  constructor(game, office) {
    this.game = game;
    this.office = office;
    this.el = document.getElementById('office-panel');
    this.tab = 'order';
    this.open = false;
    this.dismissed = false;
    this.campaignPick = SPECIALS[0];
    this.campaignQty = 60;

    this.el.addEventListener('pointerdown', (e) => e.stopPropagation());
    document.getElementById('office-close').addEventListener('click', () => this.hide(true));
    this.el.querySelectorAll('.tabs button').forEach((b) => b.addEventListener('click', () => this.setTab(b.dataset.tab)));
    document.getElementById('bank-sec').addEventListener('click', (e) => this.onBank(e));
    document.getElementById('campaign-sec').addEventListener('click', (e) => this.onCampaign(e));
    document.getElementById('acc-sec').addEventListener('click', (e) => {
      if (e.target.closest('[data-premium]')) {
        this.hide(true);
        this.game.menus?.showPremium();
        return;
      }
      const gmBtn = e.target.closest('[data-gm]');
      if (gmBtn && !gmBtn.disabled) {
        const gm = this.game.gm;
        const act = gmBtn.dataset.gm;
        if (act === 'std' || act === 'expert') gm.hire(act);
        else if (act === 'leave') gm.setActive(false);
        else if (act === 'back') gm.setActive(true);
        else if (act === 'fire') gm.dismiss();
        this.renderAccountant();
        return;
      }
      const b = e.target.closest('[data-tier]');
      if (b && !b.disabled && this.game.accountant) {
        this.game.accountant.setTier(b.dataset.tier);
        this.renderAccountant();
      }
    });
    document.getElementById('acc-sec').addEventListener('change', (e) => {
      const k = e.target.dataset.set;
      if (k && this.game.accountant) {
        this.game.accountant.settings[k] = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
        this.game.save();
        if (k === 'ads') this.renderAccountant();
      }
    });
  }

  get orders() {
    return this.game.depot.panel;
  }

  show() {
    this.game.audio.play('open', 0.6);
    this.open = true;
    this.el.classList.remove('hidden');
    this.setTab(this.tab);
  }

  hide(byUser = false) {
    this.open = false;
    this.dismissed = byUser;
    this.el.classList.add('hidden');
    this.orders.hide();
  }

  setTab(tab) {
    if (tab === 'acc' && !this.game.accountant) tab = 'order';
    this.tab = tab;
    this.el.querySelector('.tabs button[data-tab="acc"]').classList.toggle('hidden', !this.game.accountant);
    this.el.querySelectorAll('.tabs button').forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
    this.el.querySelectorAll('[data-sec]').forEach((sec) => sec.classList.toggle('hidden', sec.dataset.sec !== tab));
    if (tab === 'order') this.orders.show();
    else this.orders.hide();
    this.render();
  }

  update() {
    const inZone = this.office.inRange(this.game.player.position);
    if (inZone && !this.open && !this.dismissed) this.show();
    if (!inZone) {
      this.dismissed = false;
      if (this.open) this.hide();
    }
    if (this.open) {
      this.orders.update();
      this.tick = (this.tick ?? 0) + 1;
      // Banka/kampanya sekmesi sadece işlem sonrası yeniden çizilir (dokunurken butonlar değişmesin)
    }
  }

  render() {
    if (this.tab === 'bank') this.renderBank();
    if (this.tab === 'campaign') this.renderCampaign();
    if (this.tab === 'acc') this.renderAccountant();
  }

  renderAccountant() {
    const a = this.game.accountant;
    const sec = document.getElementById('acc-sec');
    if (!a) return;
    const opt = (k, label, desc) => `<label class="row toggle"><span>${label}<small>${desc}</small></span><input type="checkbox" data-set="${k}" ${a.settings[k] ? 'checked' : ''} /></label>`;
    const T = ACCOUNTANT_TIERS;
    const other = a.expert ? 'junior' : 'expert';
    sec.innerHTML = `${this.renderGm()}
      <div class="acc-tier">
        <b>${T[a.tier].emoji} ${T[a.tier].name}</b> · ${t('günlük ${n}', { n: a.wage })}
        <small>${a.expert ? t('Pazar araştırması yapar: kampanya talebini doğru bilir (az mağdur müşteri, az kalan stok), maaşı karşılanmayacak personeli almaz, akşam ödemelerine göre yedek tutar, tam ihtiyaç kadar kredi çeker.') : t('Ucuz ama tecrübesiz: kampanya stoğunu son kampanyaya bakarak tahmin eder (talep her gün değişir, sık yanılır), personeli parası yettikçe alır, kredi çekerken fazla çeker.')}</small>
        ${other !== 'expert' ? `<button data-tier="junior">🧑‍💼 ${t('Stajyere dön (${wage}/gün)', { wage: T.junior.wage })}</button>`
          : !this.game.premium ? `<button data-premium class="acc-prem"><span>👑 ${t('Tecrübeli muhasebeci Premium\'a özel')}</span><small>${t('İşe alım ${hire} · maaş ${wage}/gün — dokun, Premium\'u gör', { hire: T.expert.hire, wage: T.expert.wage })}</small></button>`
          : `<button data-tier="expert" ${this.game.money < T.expert.hire ? 'disabled' : ''}><span>🎓 ${t('Tecrübeli muhasebeciyle değiştir')}</span><small>${this.game.money < T.expert.hire ? t('Para yetmiyor: ${n} gerekli', { n: T.expert.hire }) : t('İşe alım ${hire} · maaş ${wage}/gün', { hire: T.expert.hire, wage: T.expert.wage })}</small></button>`}
      </div>
      <p class="note">${t('<b>Yetkiler</b> — kapattığın işi sen yaparsın.')}</p>
      ${opt('order', t('🚚 Siparişler'), t('Paletler %45 altına inince %85\'e tamamlar'))}
      ${this.game.gm.active ? `<p class="note">🧑‍💼 ${t('Genel müdür varken kampanyaları o kurar; senin kampanya ayarın izne çıkınca geçerli olur.')}</p>` : opt('campaign', t('📢 Kampanya seçimi'), t('Her akşam 19:00\'da yarın için 3\'e kadar kampanya hazırlar; öğleden sonra satış yavaşsa %25 ek indirim yapar'))}
      ${opt('online', t('🌐 Online sipariş'), t('Sv.{n}+: bütçe varsa online bölümünü açar, müdür yardımcısı, toplayıcı ve kurye alır', { n: 25 }))}
      ${opt('ads', t('📣 Reklam'), t('Her akşam yarın için seçtiğin kanaldan reklam verir (bütçe yetiyorsa)'))}
      <label class="row toggle sub-set ${a.settings.ads ? '' : 'off'}"><span>${t('Reklam kanalı')}</span><select data-set="adChannel">
        <option value="auto" ${a.settings.adChannel === 'auto' ? 'selected' : ''}>${t('Otomatik (bütçeye göre)')}</option>
        ${Object.entries(AD_TYPES).map(([k, ad]) => `<option value="${k}" ${a.settings.adChannel === k ? 'selected' : ''} ${this.game.level < ad.level ? 'disabled' : ''}>${ad.emoji} ${ad.name}${this.game.level < ad.level ? ` (${t('Sv.{n}', { n: ad.level })})` : ` · $${formatMoney(this.game.ads.cost(k))}`}</option>`).join('')}
      </select></label>
      ${opt('invest', t('🏗️ Alan yatırımları'), t('Reyon, raf, genişleme, otopark gibi alanları yedek bırakarak alır'))}
      ${opt('hire', t('👥 Personel alımı'), t('Kasiyer, reyon görevlisi, temizlik görevlisi, güvenlik… işe alır'))}
      ${opt('credit', t('🏦 Ödemeler için kredi'), t('Gün sonu kasa yetmezse eksik kadar kredi çeker — önce maaşlar tam ödensin'))}
      <p class="note">${t('<b>Kasada bırakılan en az para:</b> ${reserve} · bu akşamki ödemeler ${due}', { reserve: formatMoney(a.reserve), due: formatMoney(this.game.dueTonight) })}</p>
      <div class="acc-log">${a.log.length ? a.log.map((l) => `<div>${l}</div>`).join('') : `<div>${t('Henüz karar yok.')}</div>`}</div>`;
  }

  /** Genel müdür kartı (Sv.35+): işe al / izne çıkar / geri çağır. */
  renderGm() {
    const g = this.game;
    const gm = g.gm;
    if (g.level < GM.level) return '';
    const T = GM.tiers;
    if (!gm.hired) {
      const btn = (k) => {
        const d = T[k];
        if (d.premium && !g.premium) return `<button data-premium class="acc-prem"><span>👑 ${t('Tecrübeli genel müdür Premium\'a özel')}</span><small>${t('Referans cironun %{n}\'i · işe alım ${hire} · maaş ${wage}/gün', { n: Math.round(d.factor * 100), hire: formatMoney(d.hire), wage: d.wage })}</small></button>`;
        return `<button data-gm="${k}" ${gm.canHire(k) ? '' : 'disabled'}><span>${k === 'expert' ? '🎓 ' : ''}${k === 'expert' ? t('Tecrübeli genel müdür işe al') : t('Genel müdür işe al')}</span><small>${t('Referans cironun %{n}\'i · işe alım ${hire} · maaş ${wage}/gün', { n: Math.round(d.factor * 100), hire: formatMoney(d.hire), wage: d.wage })}</small></button>`;
      };
      return `<div class="acc-tier gm-card"><b>🧑‍💼 ${t('Genel müdür')}</b>
        <small>${t('Marketi diğer işletmeler gibi kendi kendine yönetir: sipariş, kampanya, reklam, personel, kasa. Müşteri kalabalığıyla ve seçimlerle uğraşmazsın; ciro son 3 günün ortalamasına göre hesaplanır.')}</small>
        ${btn('std')}${btn('expert')}</div>`;
    }
    const d = gm.def;
    return `<div class="acc-tier gm-card on"><b>🧑‍💼 ${gm.tier === 'expert' ? t('Tecrübeli genel müdür') : t('Genel müdür')} · ${t('maaş ${n}/gün', { n: d.wage })}</b>
      <small>${gm.active ? t('Marketi yönetiyor: günlük ~${n} ciro (bugün ${today})', { n: formatMoney(Math.round(gm.dailyRevenue)), today: formatMoney(Math.round(g.day.today.gmRevenue ?? 0)) }) : t('İzinde: market senin yönetiminde. Geri çağırınca son günlerin ortalamasıyla devam eder.')}</small>
      ${gm.active ? this.gmStats() : ''}
      ${gm.active ? `<button data-gm="leave"><span>🛒 ${t('İzne çıkar (markete dön)')}</span></button>` : `<button data-gm="back"><span>🧑‍💼 ${t('Geri çağır')}</span></button>`}
      <button data-gm="fire"><span>${t('İşten çıkar')}</span></button></div>`;
  }

  /** Genel müdür: verim, tavan, bugünkü kampanyalar ve son 7 gün. */
  gmStats() {
    const gm = this.game.gm;
    const pct = (v) => t('%{n}', { n: Math.round(v * 100) });
    const camps = gm.camps.map((c) => `${PRODUCTS[c.product].emoji} +${pct(c.boost)}`).join(' · ');
    const max = Math.max(1, ...gm.hist.map((h) => h.revenue));
    const bars = gm.hist.map((h) => `<i class="${h.change < 0 ? 'down' : ''}" style="height:${Math.max(8, Math.round((h.revenue / max) * 100))}%" title="${t('Gün {n}', { n: h.day })}"></i>`).join('');
    const best = gm.hist.length ? gm.hist.reduce((a, h) => (h.revenue > a.revenue ? h : a)) : null;
    const worst = gm.hist.length ? gm.hist.reduce((a, h) => (h.revenue < a.revenue ? h : a)) : null;
    return `<div class="gm-stats">
        <div><span>${t('Verim')}</span><b>${pct(gm.ratio)}</b><small>${t('tavan {n}', { n: pct(gm.cap) })}</small></div>
        <div><span>${t('Bugünkü kampanya')}</span><b>${camps || '—'}</b></div>
      </div>
      ${gm.hist.length ? `<div class="gm-bars">${bars}</div><small>${t('Son {n} gün', { n: gm.hist.length })} · ${t('en iyi ${a} · en kötü ${b}', { a: formatMoney(best.revenue), b: formatMoney(worst.revenue) })}</small>` : ''}`;
  }

  // ---- Banka ----

  renderBank() {
    document.getElementById('bank-sec').innerHTML = this.bankHtml();
  }

  /** Kredi faizi neden indirimli? */
  rateReasons() {
    const g = this.game;
    const f = g.finance;
    const out = [];
    if (f?.bank?.center) return [t('finans merkezi')];
    if (f?.bank) out.push(t('kendi bankan'));
    if (f?.controls?.('banka')) out.push(FINANCE.companies.banka.name);
    if ((g.relations?.bankRate ?? 1) < 1) out.push(t('banka müdürüyle iyi ilişki'));
    return out;
  }

  /** Banka ekranı (market ofisi ve 💼 tabletin 🏦 sekmesi aynı içeriği kullanır). */
  bankHtml() {
    const b = this.game.bank;
    const m = this.game.money;
    // Geç oyunda küçük tutarlar işe yaramaz: seviyeyle büyüyen düğmeler
    const amounts = this.game.level >= 40 ? [10000, 50000, 250000] : this.game.level >= 20 ? [2000, 10000, 50000] : [500, 2000, 10000];
    const step = amounts[0];
    const row = (label, value, cls = '') => `<div class="${cls}"><span>${label}</span><b>$${formatMoney(Math.round(value))}</b></div>`;
    return `
      <div class="stats">
        ${row(t('Nakit'), m)}
        ${row(t('Mevduat (+%{n}/gün)', { n: pct(BANK.depositRate) }), b.deposit)}
        ${row(t('Kredi borcu (%{n}/gün)', { n: pct(b.loanRate) }), b.debt, b.debt ? 'warn' : '')}
        ${b.startDebt ? row(t('Kuruluş kredisi (%{n}/gün)', { n: pct(b.startRate) }), b.startDebt, 'warn') : ''}
        ${row(t('Kullanılabilir kredi'), b.available)}
      </div>
      ${row(t('Günlük faiz (gün sonu nakitten)'), b.dailyInterest, b.missed ? 'warn' : '')}
      ${b.rateFactor < 1 ? `<p class="note">🏦 ${t('Kredi faizin indirimli: −%{n} ({why})', { n: Math.round((1 - b.rateFactor) * 100), why: this.rateReasons().join(', ') })}</p>` : ''}
      ${row(t('Günlük maaşlar (gün sonu)'), this.game.dailyPayroll)}
      ${b.missed ? `<p class="note warn">⚠️ ${t('Faiz {n} gündür ödenemedi. {left} gün daha ödenmezse banka en değersiz işletmene el koyar.', { n: b.missed, left: 3 - b.missed })}</p>` : ''}
      ${this.game.holding.businesses.some((x) => x.seized) ? `<p class="note">🏦 ${t('Bankaya geçen işletmeler borcun tamamen kapanınca 💼 tabletten geri alınabilir.')}</p>` : ''}
      ${this.renderRent()}
      <p class="note">${t('Kredi limiti ${limit} = seviye ${base} + işletmeler ${assets} + kazanç ${income}. Yeni işletme aldıkça ve kazancın arttıkça yükselir.', { limit: formatMoney(b.limit), base: formatMoney(b.limitParts.base), assets: formatMoney(b.limitParts.assets), income: formatMoney(b.limitParts.income) })}</p>
      <div class="bank-group"><span>${t('Kredi çek')}</span>
        ${amounts.map((n) => `<button data-act="borrow" data-n="${n}" ${b.available < n ? 'disabled' : ''}>+$${formatMoney(n)}</button>`).join('')}
      </div>
      <div class="bank-group"><span>${t('Borç öde')}</span>
        <button data-act="repay" data-n="${step}" ${!b.totalDebt || m <= 0 ? 'disabled' : ''}>$${formatMoney(Math.min(step, b.totalDebt, Math.max(0, Math.floor(m))))}</button>
        <button data-act="repay" data-n="all" ${!b.totalDebt || m <= 0 ? 'disabled' : ''}>${m >= b.totalDebt ? t('Borcun tamamı') : t('Elimdekini öde')} ($${formatMoney(Math.min(b.totalDebt, Math.max(0, Math.floor(m))))})</button>
      </div>
      <div class="bank-group"><span>${t('Para yatır')}</span>
        <button data-act="put" data-n="${step}" ${m < 1 ? 'disabled' : ''}>$${formatMoney(step)}</button>
        <button data-act="put" data-n="half" ${m < 2 ? 'disabled' : ''}>${t('Yarısı')}</button>
      </div>
      <div class="bank-group"><span>${t('Para çek')}</span>
        <button data-act="withdraw" data-n="${step}" ${!b.deposit ? 'disabled' : ''}>$${formatMoney(step)}</button>
        <button data-act="withdraw" data-n="all" ${!b.deposit ? 'disabled' : ''}>${t('Tümünü çek')}</button>
      </div>
      ${b.lastLog ? `<p class="note bank-log">${b.lastLog}</p>` : ''}`;
  }

  /** Market binası (kira / satın alma) ve haftalık kiralar. */
  renderRent() {
    const g = this.game;
    const r = g.rent;
    const left = r.daysLeft;
    const when = left === 0 ? t('bu akşam') : t('{n} gün sonra', { n: left });
    const lines = [];
    if (r.marketOwned) lines.push(`<p class="note">🏪 ${t('<b>{name}</b> binası senin.', { name: g.marketTitle })}</p>`);
    else {
      lines.push(`<p class="note">🔑 ${t('<b>{name}</b> kiralık: haftalık <b>${rent}</b> (dükkân büyüdükçe artar).', { name: g.marketTitle, rent: formatMoney(r.marketRent) })}</p>`);
      lines.push(r.canBuyMarket
        ? `<div class="bank-group"><span>${t('Binayı satın al')}</span><button class="primary" data-act="buymarket" ${g.money < r.marketPrice ? 'disabled' : ''}>$${formatMoney(r.marketPrice)}</button></div>`
        : `<p class="note">${t('Binayı satın alma seçeneği Seviye {n}\'de açılır.', { n: RENT.market.buyLevel })}</p>`);
    }
    if (r.weeklyTotal) lines.push(`<p class="note">${t('Haftalık kira toplamı ${n} · ödeme {when}.', { n: formatMoney(r.weeklyTotal), when })}</p>`);
    return lines.join('');
  }

  onBank(e) {
    if (this.bankAction(e)) this.renderBank();
  }

  /** Banka düğmesi tıklandıysa işlemi yapar (true döner). */
  bankAction(e) {
    const btn = e.target.closest('button[data-act]');
    if (!btn || btn.disabled) return false;
    if (btn.dataset.act === 'buymarket') {
      this.game.rent.buyMarket();
      return true;
    }
    const b = this.game.bank;
    const raw = btn.dataset.n;
    const n = raw === 'all' ? Infinity : raw === 'half' ? Math.floor(this.game.money / 2) : Number(raw);
    b[btn.dataset.act](n);
    this.game.hud.setMoney(this.game.money);
    return true;
  }

  // ---- Kampanya ----

  renderCampaign() {
    const c = this.game.campaign;
    const sec = document.getElementById('campaign-sec');
    const parts = [this.renderAds()];
    if (!c.unlocked) {
      sec.innerHTML = parts.join('') + `<p class="note">${t('Kampanyalar Seviye {n}\'te açılır.', { n: CAMPAIGN.fromLevel })}</p>`;
      return;
    }
    if (c.active.length) {
      // Bugünkü kampanyalar: satış durumu ve 12:00 sonrası ek promosyon
      const pct = Math.round((1 - CAMPAIGN_PROMO.price) * 100);
      const rows = c.active.map((a) => {
        const p = PRODUCTS[a.product];
        const left = c.leftOf(a);
        const slow = c.projectedLeft(a) > a.qty * 0.2;
        let action;
        if (a.promo) action = `<span class="promo-on">🏷️ ${t('−%{n} indirimde', { n: pct })}</span>`;
        else if (a.ended || left <= 0) action = `<span>${t('bitti ✅')}</span>`;
        else if (this.game.day.hour < CAMPAIGN_PROMO.fromHour) action = `<span class="muted">🏷️ ${t('ek promosyon 12:00\'de')}</span>`;
        else action = `<button data-promo="${a.product}" class="${slow ? 'warn' : ''}">🏷️ ${t('−%{n} ek indirim', { n: pct })}</button>`;
        return `<div class="camp-plan"><span>${p.emoji} ${t('<b>{sold}/{qty}</b> satıldı · {left} kaldı', { sold: a.sold, qty: a.qty, left })}${slow && !a.promo ? ` · <b class="neg">${t('yavaş')}</b>` : ''}</span>${action}</div>`;
      }).join('');
      parts.push(`<p class="note">${t('<b>Bugünkü kampanyalar</b> — satılmayan ürüne 12:00\'den sonra %{n} ek indirim yapılabilir; kalan stok kadar ek müşteri gelir.', { n: pct })}</p>${rows}`);
    }
    // Yarın için planlananlar
    for (const sch of c.scheduled) {
      const info = PRODUCTS[sch.product];
      const who = sch.by === 'accountant' ? ` (${t('muhasebeci')})` : '';
      const ty = CAMPAIGN_TYPES[sch.type ?? 'classic'];
      parts.push(`<div class="camp-plan"><span>${ty.e} ${info.emoji} <b>${info.name}</b> · ${t('{n} kasa', { n: sch.qty })}${sch.staff ? ' · 👥' : ''}${who}</span>
        <button data-cancel="${sch.product}">${t('İptal (${n} iade)', { n: formatMoney(sch.paid ?? 0) })}</button></div>`);
    }
    if (c.slotsFree <= 0) {
      parts.push(`<p class="note">${t('Yarın için en fazla {n} kampanya yapılabilir.', { n: c.maxCampaigns })}${this.game.premium ? '' : ` 👑 ${t('Premium ile 3 kampanya.')}`}</p>`);
      sec.innerHTML = parts.join('');
      return;
    }
    const options = specialsAt(this.game.level, this.game.esnaf?.early).filter((k) => !c.isScheduled(k));
    if (!options.includes(this.campaignPick)) this.campaignPick = options[0];
    const cards = options.map((k) => {
      const p = PRODUCTS[k];
      const last = c.lastResults[k];
      return `<button class="camp-card ${k === this.campaignPick ? 'active' : ''}" data-pick="${k}">
        <span class="e">${p.emoji}</span><span>${p.name}</span><small>$${p.cost} → $${p.price}${last ? ` · ${t('son: {sold}/{qty}', { sold: last.sold, qty: last.qty })}` : ''}</small></button>`;
    }).join('');
    this.campaignStaff ??= false;
    const types = c.typesAt();
    if (!types.includes(this.campaignType)) this.campaignType = 'classic';
    const nextType = Object.keys(CAMPAIGN_TYPES).find((k) => CAMPAIGN_TYPES[k].level > this.game.level);
    const typeCards = types.map((k) => {
      const ty = CAMPAIGN_TYPES[k];
      return `<button class="camp-type ${k === this.campaignType ? 'active' : ''}" data-ctype="${k}"><span class="e">${ty.e}</span><b>${ty.name}</b><small>${ty.desc}</small></button>`;
    }).join('') + (nextType ? `<div class="camp-type locked"><span class="e">🔒</span><b>${CAMPAIGN_TYPES[nextType].name}</b><small>${t('Sv.{n}', { n: CAMPAIGN_TYPES[nextType].level })}</small></div>` : '');
    const nextProd = SPECIALS.filter((k) => !options.includes(k) && !c.isScheduled(k)).sort((a, b) => (PRODUCTS[a].level ?? 0) - (PRODUCTS[b].level ?? 0))[0];
    const total = c.costFor(this.campaignPick, this.campaignQty, this.campaignStaff, this.campaignType);
    parts.push(`
      <p class="note">${t('Yarın için özel ürün ve stok seç ({used}/{max}{prem}). Her kampanyada <b>{min}–{maxExtra}</b> ek müşteri gelir, %{pct}\'si başka ürün de alır. Kalan stok gün sonunda zarar yazılır.', { used: c.scheduled.length, max: c.maxCampaigns, prem: this.game.premium ? '' : ' · 👑 Premium: 3', min: CAMPAIGN.extraMin, maxExtra: CAMPAIGN.extraMax, pct: Math.round(CAMPAIGN.extraShopping * 100) })}</p>
      <h4 class="camp-h">${t('Kampanya türü')}</h4>
      <div class="camp-types">${typeCards}</div>
      <h4 class="camp-h">${t('Ürün')}</h4>
      <div class="camp-cards">${cards}${nextProd ? `<div class="camp-card locked"><span class="e">🔒</span><span>${PRODUCTS[nextProd].name}</span><small>${t('Sv.{n}', { n: PRODUCTS[nextProd].level })}</small></div>` : ''}</div>
      <div class="bank-group"><span>${t('Stok')}</span>
        <button data-q="-100">−100</button><button data-q="-20">−20</button><b class="o-qty">${this.campaignQty}</b><button data-q="20">+20</button><button data-q="100">+100</button>
      </div>
      <label class="row toggle"><span>👥 ${t('Kampanya personeli (${n}/gün)', { n: CAMPAIGN.staffCost })}<small>${t('Standda satış ve ödeme alır, paletten hızlı doldurur: günde ~250 kişiye kadar. Ürün erken biterse sıradakilerden özür diler (memnuniyet az düşer).')}</small></span><input type="checkbox" id="camp-staff" ${this.campaignStaff ? 'checked' : ''} /></label>
      <div class="sheet-foot">
        <span class="o-total">${t('Hazırlık ${fee} + stok ${stock}', { fee: formatMoney(c.fee() * CAMPAIGN_TYPES[this.campaignType].fee), stock: formatMoney(this.campaignQty * PRODUCTS[this.campaignPick].cost) })}${this.campaignStaff ? ` + ${t('personel ${n}', { n: CAMPAIGN.staffCost })}` : ''}</span>
        <button id="camp-go" class="primary" ${this.game.money < total ? 'disabled' : ''}>${t('Hazırla ${n}', { n: formatMoney(total) })}</button>
      </div>`);
    sec.innerHTML = parts.join('');
  }

  /** Ücretli reklam (medya senin olunca ucuz). */
  renderAds() {
    const g = this.game;
    const a = g.ads;
    const tomorrow = a.targetDay !== g.day.day;
    const btns = Object.entries(AD_TYPES).map(([k, ad]) => {
      if (g.level < ad.level) return `<button disabled>${ad.emoji} 🔒 ${t('Sv.{n}', { n: ad.level })}</button>`;
      const done = a.has(k);
      return `<button data-ad="${k}" ${done || g.money < a.cost(k) ? 'disabled' : ''}>${ad.emoji} ${ad.name}<br><small>${done ? t('verildi') : `$${formatMoney(a.cost(k))} · +%${Math.round(ad.boost * 100)}`}</small></button>`;
    }).join('');
    const today = a.todayList;
    const S = SALE_DAY;
    const sale = g.level < S.level ? ''
      : `<div class="camp-plan sale-row"><span>🏷️ <b>${t('İndirim günü')}</b><small>${t('Yarın tüm fiyatlar −%{price}, müşteri +%{boost}', { price: Math.round((1 - S.price) * 100), boost: Math.round(S.boost * 100) })}${a.saleToday ? ` · <b>${t('bugün indirim günü')}</b>` : ''}</small></span>
        ${a.saleAnnounced ? `<span class="promo-on">${t('yarın ✅')}</span>` : `<button data-sale>${t('İlan et')}</button>`}</div>`;
    return `<p class="note">📣 <b>${t('Reklam ver')}</b> (${tomorrow ? t('yarın için') : t('bugün için')})${a.mediaOwned ? ` · 📰 ${t('medya senin: reklamlar %60 ucuz, müşteri +%15')}` : ''}${today.length ? ` · ${t('bugün yayında:')} ${today.map((x) => x.emoji).join(' ')}` : ''}</p>
      <div class="ad-btns">${btns}</div>${sale}`;
  }

  onCampaign(e) {
    const ad = e.target.closest('[data-ad]');
    if (ad && !ad.disabled) this.game.ads.buy(ad.dataset.ad);
    if (e.target.closest('[data-sale]')) this.game.ads.announceSale();
    const promo = e.target.closest('[data-promo]');
    if (promo) this.game.campaign.startPromo(promo.dataset.promo);
    const pick = e.target.closest('[data-pick]');
    if (pick) this.campaignPick = pick.dataset.pick;
    const ctype = e.target.closest('[data-ctype]');
    if (ctype) this.campaignType = ctype.dataset.ctype;
    const q = e.target.closest('[data-q]');
    if (q) this.campaignQty = Math.max(CAMPAIGN.minStock, Math.min(CAMPAIGN.maxStock, this.campaignQty + Number(q.dataset.q)));
    if (e.target.id === 'camp-staff') {
      this.campaignStaff = e.target.checked;
      this.renderCampaign();
      return;
    }
    if (e.target.closest('#camp-go')) this.game.campaign.prepare(this.campaignPick, this.campaignQty, { staff: this.campaignStaff, type: this.campaignType });
    const cancel = e.target.closest('[data-cancel]');
    if (cancel) this.game.campaign.cancel(cancel.dataset.cancel);
    this.renderCampaign();
  }

}
