import * as THREE from 'three';
import { t } from './i18n.js';
import { PRODUCTS, ESNAF } from './config.js';
import { formatMoney } from './hud.js';

// Dönem 1 · Esnaf (Sv.1–40, Plan 2.0 §1b): müdavimler ve veresiye defteri, rakip Macros (Sv.15),
// dört perde ve gazete sahneleri, günün kararı, hava ve takvim, istek defteri, çalışan kişilikleri.

const REG = {
  ayse: { e: '👵', n: t('Ayşe Teyze'), pay: 0.9, credit: 0.15, trait: t('Her sabah süt ve ekmek alır. Borcunu ayın 15\'inde kuruşu kuruşuna öder.'), hook: t('İleride mahalle muhtarlığına aday olur.'), lines: [t('Evladım bugün ekmekler çok güzel.'), t('Macros\'a gitmem ben, burası bizim dükkân.')] },
  riza: { e: '👴', n: t('Rıza Hoca'), pay: 1, credit: 0.05, trait: t('Emekli öğretmen. Gazetesini alır, istemeden tavsiye verir.'), hook: t('Gençlerin yarısı onun öğrencisi; seçimlerde sözü geçer.'), lines: [t('Fiyat etiketlerini büyüt, gözüm görmüyor.'), t('Bir esnaf önce güven satar.')] },
  mert: { e: '🧒', n: t('Mert'), pay: 0.45, credit: 0.35, trait: t('Lise öğrencisi. Harçlığı hep yetmez, veresiyeyi sever, geç öder.'), hook: t('Bir gün senin yanında çalışmak isteyecek.'), lines: [t('Yarın veririm, söz!'), t('Macros\'ta enerji içeceği ucuzmuş…')] },
  kamil: { e: '👷', n: t('Kamil Usta'), pay: 0.55, credit: 0.3, trait: t('İnşaatçı. Toplu alır, "ay sonu" der ve unutur.'), hook: t('İnşaat işlerine girince ilk ustabaşın olur.'), lines: [t('Yaz deftere, ay sonu hallederiz.'), t('Rafın vidası gevşemiş, bakarım.')] },
  selin: { e: '👩‍⚕️', n: t('Hemşire Selin'), pay: 0.95, credit: 0.05, trait: t('Gece vardiyasından çıkınca gelir.'), hook: t('Yıllar sonra sağlığın için seni uyaran o olacak.'), lines: [t('Meyveler çok taze, sağ ol.'), t('Gece açık olsanız keşke.')] },
  hasan: { e: '🧑‍🌾', n: t('Hasan Ağa'), pay: 0.8, credit: 0.1, trait: t('Köylü. Kendi domatesini sana satmak istiyor.'), hook: t('Aranız iyiyse köy ürünleri hep sana gelir.'), lines: [t('Benim domates bunlardan iyi.'), t('Toptancı bizi eziyor be evladım.')] },
  gulsum: { e: '💁‍♀️', n: t('Gülsüm Hanım'), pay: 0.85, credit: 0.1, trait: t('Mahallenin haber merkezi. Memnunsa herkese söyler, değilse daha çok.'), hook: t('Memnuniyeti müşteri sayısını etkiler.'), lines: [t('Kasiyer kız çok tatlı.'), t('Kuyruk uzundu bugün, söyleyeyim.')] },
  yeni: { e: '🕶️', n: t('Yeni yüz'), pay: 1, credit: 0, secret: true, trait: t('Her gün rafları inceleyip not alıyor, hiçbir şey almıyor…'), hook: t('Kim olduğu yakında ortaya çıkacak.'), lines: [t('(not defterine bir şey yazdı)')] },
};

const WEATHER = [
  { id: 'sun', e: '☀️', n: t('Güneşli'), fx: t('normal gün'), f: 1, w: 5 },
  { id: 'rain', e: '🌧️', n: t('Yağmurlu'), fx: t('müşteri −%15'), f: 0.85, w: 2 },
  { id: 'snow', e: '❄️', n: t('Karlı'), fx: t('müşteri −%20'), f: 0.8, w: 1 },
  { id: 'hot', e: '🌡️', n: t('Çok sıcak'), fx: t('müşteri +%5'), f: 1.05, w: 2 },
];
// Takvim: ayın günü (1 ay = 2 oyun günü değil, burada 30 günlük döngü)
const CALENDAR = {
  6: { id: 'school', e: '🎒', n: t('Okul açılışı'), fx: t('müşteri +%10'), f: 1.1 },
  14: { id: 'bayram', e: '🌙', n: t('Bayram arifesi'), fx: t('müşteri +%30'), f: 1.3 },
  23: { id: 'fair', e: '🎪', n: t('Kasaba panayırı'), fx: t('müşteri +%25'), f: 1.25 },
};

const PERSONAS = [
  [t('Zeynep'), t('😊 Güler yüzlü'), 1.0], [t('Cem'), t('⚡ Hızlı ama dalgın'), 1.08], [t('Burak'), t('🐢 Yavaş ama hatasız'), 0.95],
  [t('Elif'), t('📋 Düzenli'), 1.03], [t('Can'), t('💪 Çalışkan'), 1.06], [t('Ayla'), t('🎵 Şarkı söyleyerek çalışır'), 1.02],
  [t('Mehmet'), t('☕ Çay molasını sever'), 0.97], [t('Seda'), t('🧠 Her şeyi hatırlar'), 1.04], [t('Okan'), t('😴 Sabahları uykulu'), 0.98],
  [t('Derya'), t('🌟 Doğal lider'), 1.05], [t('Emre'), t('🔧 Her şeyi tamir eder'), 1.02], [t('Gül'), t('🤝 Müşteriler onu sever'), 1.03],
];

const ACT_LEVELS = [11, 21, 31, 40];

export class Esnaf {
  constructor(game) {
    this.game = game;
    this.hearts = { ayse: 3, riza: 2, mert: 2, kamil: 1, selin: 2, hasan: 1, gulsum: 2, yeni: 0 };
    this.ledger = {};          // id → borç
    this.creditOpen = true;
    this.macros = null;        // { share } Sv.15'te gelir
    this.macrosActed = 0;      // hamle yapılan gün
    this.macrosBeaten = false;
    this.acts = [];            // gösterilen perde sahneleri (seviye)
    this.used = {};            // karar kimliği → gün
    this.cardDay = 0;
    this.requests = 0;         // pizza istekleri
    this.early = new Set();    // istekle erken açılan kampanya ürünleri
    this.personas = {};        // çalışan unlockId → persona sırası
    this.weather = WEATHER[0];
    this.queue = [];           // gösterilecek sahneler
    this.el = document.getElementById('esnaf');
    this.card = document.getElementById('esnaf-card');
    this.scene = document.getElementById('esnaf-scene');
    this.btn = document.getElementById('esnaf-btn');
    this.tab = 'people';
    for (const el of [this.el, this.card, this.scene]) el.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.btn.addEventListener('click', () => this.open());
    this.el.addEventListener('click', (e) => this.onPanelClick(e));
    this.card.addEventListener('click', (e) => this.onCardClick(e));
  }

  get active() {
    return !this.game.gm?.active;
  }

  // ---- Müşteri çarpanı: hava, Macros, mahalle ----

  get customerFactor() {
    let f = this.weather?.f ?? 1;
    if (this.macros) f *= 0.7 + this.macros.share / 200; // %62 → ×1.01, %40 → ×0.9, %80 → ×1.1
    const avg = this.avgHeart;
    f *= 1 + (avg - 2) * ESNAF.heartFactor + (this.hearts.gulsum - 2) * ESNAF.gossipFactor;
    return f;
  }

  // ---- Müdavimler 3D'de ----

  /** Yeni müşteri: bazen tanıdık bir yüz olur (başında simge). */
  onSpawn(c) {
    if (!c || c.thief || c.slot || !this.active || Math.random() > ESNAF.regularChance) return;
    const inStore = new Set(this.game.customers.map((x) => x.regular).filter(Boolean));
    const ids = Object.keys(REG).filter((k) => !inStore.has(k) && !(k === 'yeni' && (this.macros || this.game.level < 8)));
    if (!ids.length) return;
    const id = ids[Math.floor(Math.random() * ids.length)];
    c.regular = id;
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: emojiTexture(REG[id].e), depthTest: false }));
    sprite.scale.setScalar(0.62);
    sprite.position.set(0, 2.55, 0);
    sprite.renderOrder = 6;
    c.root.add(sprite);
  }

  /** Müdavim ödedi: ilişki biraz artar, bazen veresiye yazdırır ya da bir şey ister. */
  onPaid(c) {
    const id = c?.regular;
    if (!id || REG[id].secret) return;
    const g = this.game;
    this.hearts[id] = Math.min(5, this.hearts[id] + 0.05);
    const r = REG[id];
    if (this.creditOpen && Math.random() < r.credit) {
      const amt = Math.max(3, Math.round((c.want ?? 1) * g.priceOf(c.shelf?.product ?? 'tomato')));
      if (g.money >= amt) {
        g.money -= amt;
        g.hud.setMoney(g.money);
        this.ledger[id] = (this.ledger[id] ?? 0) + amt;
        g.hud.toast(`📒 ${t('{name} veresiye yazdırdı: ${n}', { name: `${r.e} ${r.n}`, n: amt })}`);
        return;
      }
    }
    // İstek defteri (Sv.25+): pizza
    if (g.level >= ESNAF.requestFrom && !this.early.has('pizza') && g.level < (PRODUCTS.pizza.level ?? 40) && Math.random() < 0.25) {
      this.requests++;
      if (this.requests >= ESNAF.requestNeed) {
        this.early.add('pizza');
        g.hud.toast(`🆕 ${t('Müşteriler çok istedi: {item} kampanya listesinde erken açıldı!', { item: `${PRODUCTS.pizza.emoji} ${PRODUCTS.pizza.name}` })}`);
        g.audio.play('unlock');
      } else g.hud.toast(`${r.e} ${r.n}: ${t('"Burada pizza yok mu?"')} (${this.requests}/${ESNAF.requestNeed})`);
      return;
    }
    if (Math.random() < 0.12) g.hud.toast(`${r.e} ${r.n}: ${r.lines[Math.floor(Math.random() * r.lines.length)]}`);
  }

  // ---- Çalışan kişilikleri ----

  persona(w) {
    if (!w?.unlockId) return null;
    if (this.personas[w.unlockId] === undefined) this.personas[w.unlockId] = Object.keys(this.personas).length % PERSONAS.length;
    const [name, trait, speed] = PERSONAS[this.personas[w.unlockId]];
    return { name, trait, speed, star: this.personas[w.unlockId] === 9 || this.personas[w.unlockId] === 0 };
  }

  speedOf(w) {
    return this.persona(w)?.speed ?? 1;
  }

  // ---- Gün döngüsü ----

  startDay() {
    const g = this.game;
    const cal = CALENDAR[g.day.day % 30];
    if (cal) this.weather = cal;
    else {
      const total = WEATHER.reduce((a, w) => a + w.w, 0);
      let r = Math.random() * total;
      this.weather = WEATHER.find((w) => (r -= w.w) < 0) ?? WEATHER[0];
    }
    if (this.weather.id !== 'sun' && this.active) g.hud.toast(`${this.weather.e} ${this.weather.n}: ${this.weather.fx}`);
  }

  endOfDay(today) {
    const g = this.game;
    // Veresiye tahsilatı
    let got = 0;
    for (const [id, amt] of Object.entries(this.ledger)) {
      if (Math.random() < REG[id].pay * 0.35) {
        const p = Math.ceil(amt / 2);
        got += p;
        this.ledger[id] -= p;
        if (this.ledger[id] <= 0) delete this.ledger[id];
      }
    }
    if (got) {
      g.money += got;
      today.credit = got;
    }
    // Macros payı
    if (this.macros) {
      // İyi memnuniyet pay kazandırır, ortası korur, kötüsü kaybettirir
      const s = g.rating.stars;
      const d = s >= 4.2 ? 1 : s >= 3.5 ? 0 : -1;
      this.macros.share = clampShare(this.macros.share + d);
      today.macros = Math.round(this.macros.share);
    }
  }

  update() {
    const g = this.game;
    // Sahneler: seviye penceresi ve diğer paneller kapanınca
    if (this.queue.length && this.scene.classList.contains('hidden') && this.free()) this.showScene(this.queue.shift());
    // Günün kararı: sabah 10'dan sonra, günde bir
    if (g.level < 40 && this.active && !this.queue.length && this.scene.classList.contains('hidden') && this.cardDay !== g.day.day && g.day.isOpen && g.day.hour >= 10 && this.free() && this.card.classList.contains('hidden')) {
      this.cardDay = g.day.day;
      const c = this.pickCard();
      if (c) this.showCard(c);
    }
  }

  /** Ekranda başka bir pencere yok mu? */
  free() {
    const g = this.game;
    if (g.paused || g.simulating || g.party?.active) return false;
    return ['lvl-pop', 'summary', 'sheet', 'home', 'menu', 'esnaf', 'holding', 'office'].every((id) => document.getElementById(id)?.classList.contains('hidden') ?? true);
  }

  onLevel(level) {
    if (level >= ESNAF.macrosLevel && !this.macros) {
      this.macros = { share: ESNAF.macrosStart };
      this.queue.push('macros');
    }
    for (const L of ACT_LEVELS) if (level >= L && !this.acts.includes(L)) {
      this.acts.push(L);
      this.queue.push(`act${L}`);
    }
  }

  // ---- Günün kararı ----

  pickCard() {
    const g = this.game;
    const ok = CARDS.filter((c) => c.min <= g.level && (!c.max || g.level <= c.max) && (!c.macros || this.macros) && (!c.weather || c.weather === this.weather.id) && !(this.used[c.id] && g.day.day - this.used[c.id] < ESNAF.cardCooldown));
    const fit = ok.filter((c) => c.weather);
    if (fit.length) return fit[0];
    return ok.length ? ok[Math.floor(Math.random() * ok.length)] : null;
  }

  showCard(c) {
    this.current = c;
    this.used[c.id] = this.game.day.day;
    const r = c.who ? REG[c.who] : null;
    this.card.innerHTML = `<div class="ec-k"><span>${t('GÜNÜN KARARI')}</span><span>${r ? `${r.e} ${r.n}` : t('dükkân')}</span></div><h4>${c.title}</h4><p>${c.text}</p>
      <div class="ec-opts">${c.o.map((o, i) => `<button data-o="${i}"><span>${o.label}</span>${o.note ? `<small>${o.note}</small>` : ''}</button>`).join('')}</div>`;
    this.card.classList.remove('hidden');
    this.game.audio.play('open', 0.5);
  }

  onCardClick(e) {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.ok !== undefined) {
      this.card.classList.add('hidden');
      return;
    }
    const o = this.current.o[+b.dataset.o];
    const g = this.game;
    let text = '';
    try { text = o.do(g, this) ?? ''; } catch (err) { console.error(err); }
    g.hud.setMoney(g.money);
    this.card.innerHTML = `<div class="ec-k"><span>${t('GÜNÜN KARARI')}</span><span>✔️</span></div><h4>${this.current.title}</h4><div class="ec-res">✔️ ${o.label} — ${text}</div><button class="ec-ok" data-ok>${t('Tamam')}</button>`;
    g.audio.play('click');
    g.save();
  }

  heart(id, n) {
    this.hearts[id] = Math.max(0, Math.min(5, this.hearts[id] + n));
  }

  share(n) {
    if (this.macros) this.macros.share = clampShare(this.macros.share + n);
  }

  /** Müdavimlerin ortalama ♥ değeri (gizli "yeni yüz" hariç). */
  get avgHeart() {
    const ids = Object.keys(REG).filter((k) => !REG[k].secret);
    return ids.reduce((a, k) => a + this.hearts[k], 0) / ids.length;
  }

  /** Perde sahnesine sıradaki perdenin takip edilen hedefleri. */
  actGoals(gate) {
    const s = this.game.tempo?.status(gate);
    return s ? [t('🎯 Perde hedefleri ({k}/{n} gerekli · 📒 Hikâye):', { k: s.need, n: s.list.length }), ...s.list.map((x) => `${x.e} ${x.text}`)] : [];
  }

  // ---- Sahneler ----

  showScene(key) {
    const g = this.game;
    let s;
    if (key === 'macros') {
      s = { k: t('KASABA GAZETESİ'), h: t('Dev zincir Macros kasabaya geliyor'), q: ['gulsum', t('"Duydun mu? Kasabanın öbür ucuna kocaman bir market açılıyormuş! Hani o her gün rafları inceleyen adam var ya…"')],
        list: [t('🏪 Rakip: Macros. Pazar payın müşteri sayını etkiler (📒 panelinde).'), t('🕵️ "Yeni yüz" Macros\'un pazar araştırmacısıymış.'), t('⚔️ Macros\'un hamleleri günün kararı olarak gelecek.')], btn: t('Meydan okumayı kabul et') };
      if (g.origin === 'kepenk') s.list.push(t('🔒 Babanın dükkânını kapatan zincir… Bu sefer kaçmak yok.'));
    } else if (key === 'act11') {
      s = { k: t('KASABA GAZETESİ · 1. PERDE BİTTİ'), h: t('Çarşıdaki küçük bakkal büyüyor'), q: ['ayse', t('"Kırk yıldır buradayım, böyle güler yüzlü esnaf görmedim."')],
        list: [t('🛒 2. Perde · Market (Sv.11–20)'), ...this.actGoals(21)], btn: t('Devam') };
    } else if (key === 'act21') {
      s = { k: t('KASABA GAZETESİ · 2. PERDE BİTTİ'), h: t('Macros geldi ama mahalle marketinden vazgeçmedi'), q: ['riza', t('"Bir esnaf önce güven satar. Bu çocuk bunu anlamış."')],
        list: [t('🏬 3. Perde · Süpermarket (Sv.21–30)'), ...this.actGoals(31)], btn: t('Devam') };
    } else if (key === 'act31') {
      s = { k: t('KASABA GAZETESİ · 3. PERDE BİTTİ'), h: t('Kasabanın en kalabalık adresi: o market'), q: ['gulsum', t('"Ben söylemiştim! Herkese söylemiştim!"')],
        list: [t('🏢 4. Perde · Zincirin eşiği (Sv.31–40)'), ...this.actGoals(40)], btn: t('Devam') };
    } else if (key === 'act40') {
      const won = (this.macros?.share ?? 0) >= ESNAF.beatShare;
      this.macrosBeaten = won;
      s = won
        ? { k: t('KASABA GAZETESİ · ÖZEL BASKI'), h: t('Macros kasaba şubesini kapattı: "Bu kasabada tutunamadık"'), q: ['ayse', t('"Ben sana demiştim evladım, burası bizim dükkân."')], list: [t('🏆 Esnaf dönemi bitti: kasabanın marketi sensin.'), t('💼 Artık işin, şehirde güç ve ilişki kurmak.')], btn: t('Yeni döneme geç') }
        : { k: t('KASABA GAZETESİ · ÖZEL BASKI'), h: t('Macros kasabada kaldı, ama mahalle marketi de'), q: ['riza', t('"Rekabet seni büyüttü. Şimdi daha büyüğüne hazır ol."')], list: [t('⚔️ Macros\'la hesaplaşma ileride borsada sürecek.'), t('💼 Artık işin, şehirde güç ve ilişki kurmak.')], btn: t('Yeni döneme geç') };
      if (won) g.goals?.addGems?.(10, t('Macros yenildi'));
    } else return;
    const r = REG[s.q[0]];
    this.scene.innerHTML = `<div class="es-paper"><div class="es-k">${s.k}</div><h2>${s.h}</h2><div class="es-q"><span>${r.e}</span><div><b>${r.n}</b><p>${s.q[1]}</p></div></div><ul>${s.list.map((x) => `<li>${x}</li>`).join('')}</ul><button class="primary" data-ok>${s.btn}</button></div>`;
    this.scene.classList.remove('hidden');
    this.wasPaused = g.paused;
    g.paused = true;
    g.audio.play('unlock');
    this.scene.querySelector('[data-ok]').onclick = () => {
      this.scene.classList.add('hidden');
      g.paused = this.wasPaused ?? false;
      g.save();
    };
  }

  // ---- Panel ----

  open(tab) {
    if (tab) this.tab = tab;
    this.wasPausedPanel = this.game.paused;
    this.game.paused = true;
    this.render();
    this.el.classList.remove('hidden');
    this.game.audio.play('open', 0.6);
  }

  close() {
    this.el.classList.add('hidden');
    this.game.paused = this.wasPausedPanel ?? false;
    this.game.audio.play('close', 0.6);
  }

  render() {
    const g = this.game;
    const tabs = [['people', `👥 ${t('Müdavimler')}`], ['ledger', `📒 ${t('Veresiye')}`], ['rival', `🏪 ${t('Rakip')}`], ['staff', `👷 ${t('Kadro')}`], ['story', `📜 ${t('Hikâye')}`]];
    const body = {
      people: () => `<p class="note">${t('Kasabanın tanıdık yüzleri. Markette başlarında simgeyle görünürler. Mutlu müdavimler daha çok müşteri getirir.')}</p>
        ${Object.entries(REG).map(([id, r]) => { const reveal = r.secret && this.macros; return `<div class="es-reg"><span class="e">${reveal ? '🕵️' : r.e}</span><div><b>${reveal ? t('Emre · Macros pazar araştırmacısı') : r.n}</b> ${r.secret ? '' : `<span class="hearts">${hearts(this.hearts[id])}</span>`}<small>${reveal ? t('Haftalardır fiyatlarını kopyalıyordu. Artık açıkça rakibin.') : r.trait}</small><small class="hook">🔮 ${r.hook}</small></div></div>`; }).join('')}
        ${g.level >= ESNAF.requestFrom && g.level < 40 ? `<p class="note">📝 ${t('İstek defteri: pizza {n}/{max}', { n: Math.min(this.requests, ESNAF.requestNeed), max: ESNAF.requestNeed })}${this.early.has('pizza') ? ' ✅' : ''}</p>` : ''}`,
      ledger: () => {
        const rows = Object.entries(this.ledger).map(([id, amt]) => `<div class="es-led"><span class="e">${REG[id].e}</span><div><b>${REG[id].n}</b><small>${REG[id].pay > 0.8 ? t('düzenli öder') : REG[id].pay > 0.5 ? t('gecikir') : t('çok gecikir')}</small></div><b class="amt">$${formatMoney(amt)}</b><div class="es-ledbtn"><button data-remind="${id}">${t('Hatırlat')}</button><button data-forgive="${id}">${t('Sil')}</button></div></div>`).join('');
        const total = Object.values(this.ledger).reduce((a, b) => a + b, 0);
        return `<p class="note">${t('Müdavimler veresiye ister. Açık hesap sadakat getirir ama para kasada değil defterde durur. Her akşam bazıları öder.')}</p>
          <div class="es-ledtot"><span>${t('Toplam alacak')}</span><b>$${formatMoney(total)}</b></div>${rows || `<p class="note">${t('Defter temiz. Kimsenin borcu yok.')}</p>`}
          <button class="es-toggle" data-credit>${this.creditOpen ? `📕 ${t('Veresiyeyi kapat (borçlar tahsil edilir, müdavimler kırılır)')}` : `📗 ${t('Veresiyeyi aç')}`}</button>`;
      },
      rival: () => {
        if (!this.macros) return `<p class="note">${t('Kasabada şimdilik rakibin yok. Ama kasabanın öbür ucunda boş bir arsaya inşaat çiti çekildi… (Sv.{n})', { n: ESNAF.macrosLevel })}</p>`;
        const s = Math.round(this.macros.share);
        const acted = this.macrosActed === g.day.day;
        const costPrice = Math.round((g.bank.history?.at(-1) ?? 500) * 0.08);
        const costCard = 100 + g.level * 10;
        return `<div class="es-duel"><div><span>🛒</span><b>${t('Sen')}</b><big>%${s}</big></div><div class="vs">vs</div><div><span>🏪</span><b>Macros</b><big>%${100 - s}</big></div></div>
          <div class="es-share"><i style="width:${s}%"></i></div>
          <p class="note">${t('Pazar payın müşteri sayını etkiler (×{f}). Memnuniyet 4.2 yıldız ve üstündeyse her akşam pay kazanırsın, 3.5 altında kaybedersin. Sv.40\'ta %{n} ve üstü: Macros kasabadan çekilir.', { f: (0.7 + s / 200).toFixed(2), n: ESNAF.beatShare })}</p>
          <div class="es-acts">
            <button data-m="price" ${acted || g.money < costPrice ? 'disabled' : ''}>🏷️<b>${t('Fiyat eşitle')}</b><small>$${formatMoney(costPrice)} · ${t('pay +3')}</small></button>
            <button data-m="card" ${acted || g.money < costCard ? 'disabled' : ''}>💳<b>${t('Sadakat kartı')}</b><small>$${formatMoney(costCard)} · ${t('müdavim ♥ · pay +2')}</small></button>
            <button data-m="local" ${acted ? 'disabled' : ''}>🧺<b>${t('Yerel ürün haftası')}</b><small>${t('Hasan Ağa ♥3+ ise pay +4')}</small></button>
          </div>${acted ? `<p class="note">${t('Bugünkü hamleni yaptın.')}</p>` : ''}`;
      },
      staff: () => {
        const ws = g.workers.filter((w) => w.unlockId);
        return `<p class="note">${t('Her çalışanın adı ve bir özelliği var; özellik hızını biraz etkiler. ⭐ yıldızlı çalışan ileride yönetici olabilir.')}</p>
          ${ws.map((w) => { const p = this.persona(w); return `<div class="es-reg"><span class="e">${w.role === 'cashier' ? '🧾' : '👷'}</span><div><b>${p.name}</b> ${p.star ? '<span class="star">⭐</span>' : ''}<small>${p.trait} · ${t('hız ×{n}', { n: p.speed.toFixed(2) })}</small></div></div>`; }).join('') || `<p class="note">${t('Henüz çalışanın yok.')}</p>`}`;
      },
      story: () => {
        const acts = [[1, 10, '🏪', t('Bakkal')], [11, 20, '🛒', t('Market')], [21, 30, '🏬', t('Süpermarket')], [31, 40, '🏢', t('Zincirin eşiği')]];
        return `${acts.map(([a, b, e, n], i) => { const st = g.level > b ? 'past' : g.level >= a ? 'now' : 'next'; return `<div class="es-act ${st}"><span>${e}</span><b>${t('{n}. Perde · {name}', { n: i + 1, name: n })}</b><small>Sv.${a}–${b}${st === 'past' ? ' ✓' : ''}</small></div>`; }).join('')}
          ${g.level < 40 ? g.tempo?.html() ?? '' : ''}
          <p class="note">${this.weather.e} ${t('Bugün')}: ${this.weather.n} · ${this.weather.fx}</p>`;
      },
    };
    this.el.innerHTML = `<div class="panel esnaf-panel"><div class="sheet-head"><div class="tabs">${tabs.map(([k, l]) => `<button data-tab="${k}" class="${this.tab === k ? 'active' : ''}">${l}</button>`).join('')}</div><button class="close" data-close>✕</button></div><div class="es-body">${body[this.tab]()}</div></div>`;
  }

  onPanelClick(e) {
    const g = this.game;
    if (e.target === this.el || e.target.closest('[data-close]')) return this.close();
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    if (b.dataset.tab) this.tab = b.dataset.tab;
    else if (b.dataset.remind) {
      const id = b.dataset.remind;
      const r = REG[id];
      if (Math.random() < r.pay) {
        g.money += this.ledger[id];
        g.hud.toast(`${r.e} ${t('{name} borcunu ödedi: ${n}', { name: r.n, n: this.ledger[id] })}`);
        delete this.ledger[id];
      } else {
        this.heart(id, -1);
        g.hud.toast(`${r.e} ${r.n}: ${t('"Ay sonu hallederiz…"')} (♥ −1)`);
      }
    } else if (b.dataset.forgive) {
      const id = b.dataset.forgive;
      this.heart(id, 2);
      g.legacyPoint?.('conscience', 1);
      g.hud.toast(`${REG[id].e} ${t('{name} borcunu sildin · ♥ +2', { name: REG[id].n })}`);
      delete this.ledger[id];
    } else if (b.dataset.credit !== undefined) {
      this.creditOpen = !this.creditOpen;
      if (!this.creditOpen) {
        let sum = 0;
        for (const [id, amt] of Object.entries(this.ledger)) { sum += Math.round(amt * REG[id].pay); this.heart(id, -1); }
        this.ledger = {};
        g.money += sum;
        g.hud.toast(`📕 ${t('Defter kapandı: ${n} tahsil edildi, müdavimler kırgın', { n: sum })}`);
      }
    } else if (b.dataset.m) {
      this.macrosActed = g.day.day;
      if (b.dataset.m === 'price') { g.spend(Math.round((g.bank.history?.at(-1) ?? 500) * 0.08)); this.share(3); g.hud.toast(`🏷️ ${t('Fiyatlar eşitlendi · pay +3')}`); }
      if (b.dataset.m === 'card') { g.spend(100 + g.level * 10); this.share(2); for (const k of Object.keys(REG)) if (!REG[k].secret) this.heart(k, 0.5); g.hud.toast(`💳 ${t('Sadakat kartı basıldı · pay +2')}`); }
      if (b.dataset.m === 'local') { const ok = this.hearts.hasan >= 3; this.share(ok ? 4 : 1); g.hud.toast(ok ? `🧺 ${t('Yerel ürün haftası tuttu · pay +4')}` : `🧺 ${t('Hasan Ağa ürün vermedi, az etki · pay +1')}`); }
    }
    g.hud.setMoney(g.money);
    this.render();
    g.save();
  }

  // ---- Kayıt ----

  serialize() {
    return { hearts: this.hearts, ledger: this.ledger, creditOpen: this.creditOpen, macros: this.macros, macrosActed: this.macrosActed, macrosBeaten: this.macrosBeaten, acts: this.acts, used: this.used, cardDay: this.cardDay, requests: this.requests, early: [...this.early], personas: this.personas, weather: this.weather?.id };
  }

  restore(d) {
    const g = this.game;
    if (!d) {
      // Eski kayıt: geçilmiş perde ve Macros sahneleri tekrar gösterilmez
      this.acts = ACT_LEVELS.filter((L) => g.level >= L);
      if (g.level >= ESNAF.macrosLevel) this.macros = { share: ESNAF.macrosStart };
      return;
    }
    Object.assign(this.hearts, d.hearts ?? {});
    this.ledger = d.ledger ?? {};
    this.creditOpen = d.creditOpen ?? true;
    this.macros = d.macros ?? null;
    this.macrosActed = d.macrosActed ?? 0;
    this.macrosBeaten = !!d.macrosBeaten;
    this.acts = d.acts ?? [];
    this.used = d.used ?? {};
    this.cardDay = d.cardDay ?? 0;
    this.requests = d.requests ?? 0;
    this.early = new Set(d.early ?? []);
    this.personas = d.personas ?? {};
    this.weather = [...WEATHER, ...Object.values(CALENDAR)].find((w) => w.id === d.weather) ?? WEATHER[0];
  }
}

const clampShare = (v) => Math.max(10, Math.min(90, v));
const hearts = (n) => { const k = Math.round(Math.max(0, Math.min(5, n))); return '♥'.repeat(k) + '♡'.repeat(5 - k); };

const texCache = new Map();
function emojiTexture(e) {
  if (texCache.has(e)) return texCache.get(e);
  const c = document.createElement('canvas');
  c.width = c.height = 96;
  const ctx = c.getContext('2d');
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.beginPath();
  ctx.arc(48, 48, 44, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#e0457b';
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.font = '56px system-ui, "Apple Color Emoji", "Segoe UI Emoji", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(e, 48, 52);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  texCache.set(e, tex);
  return tex;
}

// ---- Günün kararları (seviye bandı, takvim, 20 gün tekrar yok) ----
const money = (g, n) => { g.money += n; };
const CARDS = [
  { id: 'mert_credit', min: 2, who: 'mert', title: t('Harçlık yetmedi'), text: t('Mert kasada cebini karıştırıyor: "6 dolar eksik, yarın getiririm?"'), o: [
    { label: t('Deftere yaz'), note: t('veresiye +$6'), do: (g, E) => { E.ledger.mert = (E.ledger.mert ?? 0) + 6; E.heart('mert', 1); return t('Mert sevinçle çıktı. Defterde bir satır daha.'); } },
    { label: t('Bu seferlik hediye'), note: '−$6', do: (g, E) => { money(g, -6); E.heart('mert', 2); return t('Mert bunu unutmayacak.'); } },
    { label: t('Olmaz'), do: (g, E) => { E.heart('mert', -1); return t('Mert ürünleri geri bıraktı.'); } },
  ] },
  { id: 'expiry', min: 4, title: t('Son kullanma tarihi yakın'), text: t('Toptancı, SKT\'sine 3 gün kalmış 40 yoğurdu yarı fiyata veriyor.'), o: [
    { label: t('Al, indirim rafına koy'), note: t('kâr · şikâyet riski'), do: (g, E) => { money(g, 20 + g.level * 4); if (Math.random() < 0.3) { E.heart('gulsum', -1); g.rating.add(-3); return t('Gülsüm Hanım bozuk bir tane buldu. Bütün mahalle duydu.'); } return t('Yarım saatte bitti.'); } },
    { label: t('Al, aşevine bağışla'), note: '−$40', do: (g, E) => { money(g, -40); g.rating.add(4); g.legacyPoint?.('conscience', 1); return t('Aşevi teşekkür mektubu yolladı; vitrine astın.'); } },
    { label: t('Alma'), do: () => t('Toptancı omuz silkti.') },
  ] },
  { id: 'rain', min: 2, weather: 'rain', title: t('Yağmur bastırdı'), text: t('Dışarıda sağanak var. Yoldan geçenler saçak altına sığınıyor.'), o: [
    { label: t('Kapıya şemsiye standı'), note: t('satış +'), do: (g) => { money(g, 30 + g.level * 5); return t('Şemsiyeler kapışıldı; ıslananlar içeri girdi.'); } },
    { label: t('Sığınanlara sıcak çay'), note: '−$15', do: (g, E) => { money(g, -15); for (const k of Object.keys(REG)) if (!REG[k].secret) E.heart(k, 0.5); g.rating.add(4); return t('Mahalle bunu konuşuyor.'); } },
    { label: t('Bir şey yapma'), do: () => t('Yağmur dindi, sokak boşaldı.') },
  ] },
  { id: 'thief_kid', min: 6, title: t('Küçük hırsız'), text: t('Sekiz yaşında bir çocuk cebine iki çikolata koyarken yakalandı. Ağlıyor.'), o: [
    { label: t('Velisini ara'), do: (g) => { g.rating.add(1); return t('Annesi utanarak parasını ödedi, özür diledi.'); } },
    { label: t('Raf silsin, ödeşelim'), do: (g, E) => { E.heart('riza', 1); g.legacyPoint?.('conscience', 1); return t('Rıza Hoca gördü: "Ceza değil ders verdin."'); } },
    { label: t('Polise haber ver'), do: (g, E) => { g.rating.add(-4); E.heart('gulsum', -1); return t('Mahalle bunu sert buldu.'); } },
  ] },
  { id: 'hasan_tomato', min: 7, who: 'hasan', title: t('Köyün domatesi'), text: t('Hasan Ağa bir kamyonet domatesle kapıda: "Toptancıdan iyi, fiyat da senin dediğin."'), o: [
    { label: t('Al, "yerel ürün" etiketiyle'), note: '−$60', do: (g, E) => { money(g, -60); E.heart('hasan', 2); E.share(2); g.depot.order({ tomato: 10 }, { free: true }); return t('10 kasa domates depoda. Hasan Ağa her hafta gelmek istiyor.'); } },
    { label: t('Pazarlık et'), note: '−$40', do: (g, E) => { money(g, -40); E.heart('hasan', -1); g.depot.order({ tomato: 10 }, { free: true }); return t('Aldın ama Hasan Ağa biraz kırgın.'); } },
    { label: t('Reddet'), do: (g, E) => { E.heart('hasan', -1); return t('Hasan Ağa domatesleri başka yere götürdü.'); } },
  ] },
  { id: 'kamil_debt', min: 9, who: 'kamil', title: t('Kamil Usta\'nın borcu'), text: t('Kamil Usta yine toplu alışverişe geldi. Defterde eski borcu da duruyor.'), o: [
    { label: t('Kibarca hatırlat'), do: (g, E) => { const d = E.ledger.kamil ?? 0; if (d && Math.random() < 0.6) { money(g, d); delete E.ledger.kamil; return t('Borcunu hemen ödedi: "Kusura bakma, unutmuşum."'); } E.heart('kamil', -1); return t('Bozuldu: "Kaçmıyoruz ya!"'); } },
    { label: t('Borcu sil'), do: (g, E) => { delete E.ledger.kamil; E.heart('kamil', 3); g.legacyPoint?.('conscience', 1); return t('Kamil Usta\'nın gözleri doldu. Bunu unutmayacak.'); } },
    { label: t('Bugün de yaz'), note: t('veresiye +$20'), do: (g, E) => { E.ledger.kamil = (E.ledger.kamil ?? 0) + 20; E.heart('kamil', 1); return t('Defter kalınlaşıyor.'); } },
  ] },
  { id: 'gulsum_queue', min: 12, who: 'gulsum', title: t('Gülsüm Hanım kuyrukta'), text: t('Gülsüm Hanım dakikalardır kasada bekliyor ve yüksek sesle söyleniyor.'), o: [
    { label: t('Kendin kasaya geç'), do: (g, E) => { E.heart('gulsum', 1); return t('"Patron kendisi geldi!" Bütün mahalle duyacak.'); } },
    { label: t('Özür dile, küçük ikram'), note: '−$5', do: (g, E) => { money(g, -5); E.heart('gulsum', 1); return t('Bir paket bisküvi her şeyi çözdü.'); } },
    { label: t('Görmezden gel'), do: (g, E) => { E.heart('gulsum', -2); g.rating.add(-3); return t('Akşama kadar 30 kişiye anlattı.'); } },
  ] },
  { id: 'school', min: 8, weather: 'school', title: t('Okullar açılıyor'), text: t('Veliler kırtasiye ve beslenme için alışverişe çıktı.'), o: [
    { label: t('Kapıya beslenme standı'), note: t('satış +'), do: (g, E) => { money(g, 40 + g.level * 8); E.heart('mert', 1); return t('Beslenme çantaları bir saatte doldu.'); } },
    { label: t('Velilere indirim kartı'), do: (g) => { g.rating.add(5); return t('Okul önünde adın konuşuluyor.'); } },
  ] },
  { id: 'bayram', min: 2, weather: 'bayram', title: t('Bayram arifesi'), text: t('Yarın bayram. Şeker ve çikolata talebi patlayacak.'), o: [
    { label: t('Kapıda bayram ikramı'), note: '−$30', do: (g, E) => { money(g, -30); g.rating.add(6); for (const k of Object.keys(REG)) if (!REG[k].secret) E.heart(k, 0.5); return t('Çocuklar kuyruk oldu; veliler de içeri girdi.'); } },
    { label: t('Fiyatları biraz artır'), note: t('kâr +'), do: (g, E) => { money(g, 50 + g.level * 6); E.heart('gulsum', -1); return t('Kasa doldu ama Gülsüm Hanım fark etti.'); } },
  ] },
  { id: 'fair', min: 10, weather: 'fair', title: t('Kasaba panayırı'), text: t('Meydanda panayır var. Belediye esnafa stant yeri satıyor.'), o: [
    { label: t('Stant kirala'), note: '−$80', do: (g) => { money(g, -80 + 60 + g.level * 8); return t('Stant akşama kadar boş kalmadı.'); } },
    { label: t('Dükkânda kal'), do: () => t('Panayırdan dönenler sana da uğradı.') },
  ] },
  { id: 'macros_supplier', min: 16, macros: true, title: t('Macros toptancına göz dikti'), text: t('Toptancın fısıldıyor: "Macros bütün sütü alacakmış, sana kalmayabilir."'), o: [
    { label: t('Sadakat sözleşmesi imzala'), note: '−$300', do: (g) => { money(g, -300); return t('Tedarik bir yıl garantide.'); } },
    { label: t('Hasan Ağa\'nın köyünden al'), do: (g, E) => (E.hearts.hasan >= 3 ? (E.share(2), t('Köy ürünleri raflarda; "yerel" etiketi tuttu.')) : (E.share(-2), t('Hasan Ağa yardım etmedi; iki gün raf boş kaldı.'))) },
    { label: t('Bırak, görürüz'), do: (g, E) => { E.share(-3); return t('Raflar boşalınca müşteriler Macros\'a gitti.'); } },
  ] },
  { id: 'macros_price', min: 18, macros: true, title: t('Macros fiyat kırdı'), text: t('Macros bu hafta temel gıdada %20 indirim ilan etti. Müdavimlerin soruyor.'), o: [
    { label: t('Sen de indir'), note: t('kâr −, pay +'), do: (g, E) => { money(g, -(30 + g.level * 6)); E.share(3); return t('Müşterilerin gitmedi.'); } },
    { label: t('Kaliteyi anlat'), do: (g, E) => (g.rating.stars >= 4.2 ? (E.share(1), t('"Ucuz etin yahnisi…" dedi Ayşe Teyze.')) : (E.share(-2), t('Pek inandırıcı olmadı.'))) },
    { label: t('Bekle'), do: (g, E) => { E.share(-2); return t('İndirim bitene kadar dükkân sakindi.'); } },
  ] },
  { id: 'macros_poach', min: 22, macros: true, title: t('Çalışanına teklif'), text: t('Macros, en iyi çalışanına iki katı maaş teklif etmiş. Kararsız.'), o: [
    { label: t('Prim ver, kalsın'), note: '−$200', do: (g) => { money(g, -200); return t('"Burası ailem gibi." Kaldı.'); } },
    { label: t('Gitmesine izin ver'), do: (g, E) => { E.share(-2); g.rating.add(-2); return t('Gitti; müdavimlerin bir kısmı da onunla.'); } },
  ] },
  { id: 'mert_job', min: 25, max: 39, who: 'mert', title: t('Mert iş istiyor'), text: t('Mert liseyi bitirdi. Elinde özgeçmişi, kapıda bekliyor.'), o: [
    { label: t('Part-time al'), note: '−$40', do: (g, E) => { money(g, -40); E.heart('mert', 2); return t('Mert\'in yıldızı parlıyor. Bir gün senin yerini yönetebilir.'); } },
    { label: t('Üniversiteye gitmesini öner'), do: (g, E) => { E.heart('mert', 1); E.heart('riza', 1); g.legacyPoint?.('conscience', 1); return t('Mert okumaya gitti. Rıza Hoca gururlu.'); } },
  ] },
  { id: 'night_shift', min: 14, who: 'selin', title: t('Gece açık olsa'), text: t('Hemşire Selin: "Nöbetten çıkınca her şey kapalı. Bir saat geç kapatsanız?"'), o: [
    { label: t('Bir hafta dene'), note: '−$50', do: (g, E) => { money(g, -50 + 30 + g.level * 4); E.heart('selin', 2); return t('Gece nöbetçileri artık sana uğruyor.'); } },
    { label: t('Kusura bakma'), do: (g, E) => { E.heart('selin', -1); return t('Selin anlayışla gülümsedi.'); } },
  ] },
  { id: 'riza_advice', min: 5, max: 30, who: 'riza', title: t('Rıza Hoca\'nın tavsiyesi'), text: t('Rıza Hoca: "Vitrinini düzenle, tabelanı aydınlat. Müşteri önce gözle alır."'), o: [
    { label: t('Dinle, vitrini düzenle'), note: '−$30', do: (g, E) => { money(g, -30); g.rating.add(5); E.heart('riza', 1); return t('Vitrin pırıl pırıl. Rıza Hoca memnun.'); } },
    { label: t('Teşekkür et, geç'), do: () => t('Hoca omuz silkti: "Gençlik işte."') },
  ] },
];
