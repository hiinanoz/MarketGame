import { t } from './i18n.js';
import { LEGACY } from './config.js';
import { formatMoney } from './hud.js';
import { CARDS } from './eventcards.js';

// Plan 2.0 §9–10 · Miras dönemi (Sv.85+), anılma ve Erken Veda.
// Hayat boyunca biriken gizli puanlar: Servet, Vicdan, Aile, Halk, Sağlık, Miras (+ parti).
// Sv.100'de (şehrin tamamı alınınca) en baskın birleşime göre 7 anılmadan biri; sağlığı ihmal edip
// aşırı parti yapan Sv.80–85 arasında en az iki uyarıdan sonra "⚡ Erken Veda" ile ölebilir.

const clamp = (v) => Math.max(0, Math.min(100, v));

const ENDINGS = [
  { id: 'benefactor', e: '🕊️', n: t('Kasabanın Velinimeti'), ep: t('"Aldığından fazlasını bıraktı."'), news: t('Kasaba yasta: binlerce kişi velinimetini son yolculuğuna uğurladı'), spoke: t('Burslu öğrencilerinden biri'), crowd: 4200,
    score: (s) => s.conscience * 1.2 + s.legacy * 1.3 - Math.max(0, 50 - s.conscience) * 2 },
  { id: 'legend', e: '👑', n: t('Efsanevi Patron'), ep: t('"Tek kasadan bir imparatorluk kurdu."'), news: t('Bir devrin sonu: kasabanın en büyük patronu hayatını kaybetti'), spoke: t('Belediye başkanı'), crowd: 3100,
    score: (s) => s.wealth * 1.3 + s.people * 1.1 - Math.abs(s.conscience - 55) * 0.6 },
  { id: 'family', e: '👨‍👩‍👧', n: t('Sevilen Aile Büyüğü'), ep: t('"En büyük serveti, sofrasındaki kalabalıktı."'), news: t('Torunlarından duygusal veda: "Her pazar oradaydı"'), spoke: t('En küçük torunu'), crowd: 600,
    score: (s) => s.family * 2 + s.health * 0.4 },
  { id: 'people', e: '🏛️', n: t('Halkın Adamı'), ep: t('"Kapısı herkese açıktı."'), news: t('Meydanda anma: esnaf kepenk kapattı'), spoke: t('Mahalle muhtarı'), crowd: 6800,
    score: (s) => s.people * 1.9 + s.conscience * 0.4 },
  { id: 'baron', e: '🦈', n: t('Acımasız Baron'), ep: t('"Kazandı. Her seferinde. Bedelini başkaları ödedi."'), news: t('Tartışmalı iş insanı öldü: mirası mahkemelik olabilir'), spoke: t('Avukatı'), crowd: 140,
    score: (s) => s.wealth * 1.2 + (100 - s.conscience) * 1.4 },
  { id: 'lonely', e: '🕴️', n: t('Yalnız Zengin'), ep: t('"Her şeyi vardı. Kimsesi yoktu."'), news: t('Kasabanın en zengini sessizce toprağa verildi'), spoke: t('Kimse'), crowd: 35,
    score: (s) => s.wealth * 1.2 + (100 - s.family) * 1.3 + (100 - s.people) * 0.3 },
  { id: 'forgotten', e: '🌫️', n: t('Unutulan Patron'), ep: t('"Bir zamanlar burada bir market vardı."'), news: t('Kısa bir haber: eski market sahibi vefat etti'), spoke: t('Eski kasiyeri'), crowd: 20,
    score: (s) => 160 - Math.max(s.wealth, s.conscience, s.family, s.people, s.health, s.legacy) * 0.8 + (100 - s.wealth) * 0.9 },
];
const EARLY = { id: 'early', e: '⚡', n: t('Erken Veda'), ep: t('"Hızlı yaşadı, erken gitti."') };
const CAUSES = {
  yacht: { e: '🛥️', how: t('Yat partisinde denize düştü.'), news: t('Sosyete şokta: ünlü iş insanı parti gecesi hayatını kaybetti') },
  car: { e: '🏎️', how: t('Sahil yolunda spor arabasıyla kaza yaptı.'), news: t('Sahil yolunda feci kaza: holding patronu kurtarılamadı') },
  ill: { e: '🏥', how: t('Yıllarca ertelediği hastalığa yenildi.'), news: t('Kontrollere hiç gitmemişti: kasabanın patronu hastanede öldü') },
  heart: { e: '💔', how: t('Toplantı masasında kalp krizi geçirdi.'), news: t('Yönetim kurulunda kalp krizi: patron masasında öldü') },
};
const HEIRS = {
  child: [t('👦 Çocuğun'), t('holdingi aile sürdürür')],
  foundation: [t('🏛️ Vakıf'), t('servet hayır işine')],
  city: [t('🏙️ Belediye'), t('kasabaya park ve okul')],
  none: [t('🤐 Kimse'), t('vasiyet yok, mahkemelik')],
};

export class Legacy {
  constructor(game) {
    this.game = game;
    this.conscience = 50;   // gizli vicdan
    this.legacy = 0;        // vakıf, üniversite, burs
    this.heir = null;       // child | foundation | city | none
    this.built = {};        // foundation, university
    this.scholarships = 0;
    this.warnings = 0;
    this.lastWarn = -99;
    this.dead = null;       // { cause, day }
  }

  get unlocked() {
    return this.game.level >= LEGACY.fromLevel;
  }

  point(axis, n) {
    if (axis === 'conscience') this.conscience = clamp(this.conscience + n);
    else if (axis === 'legacy') this.legacy = clamp(this.legacy + n);
  }

  // ---- Gizli puanlar ----

  get netWorth() {
    const g = this.game;
    return g.money + g.bank.deposit - g.bank.debt + (g.finance?.companyValue ?? 0);
  }

  axes() {
    const g = this.game;
    const P = g.politics;
    const wealth = clamp((Math.log10(Math.max(1, this.netWorth)) - 5) * 33);
    const wins = P?.history?.filter((h) => h.won).length ?? 0;
    const people = P?.started ? clamp((P.satisfaction + Math.min(100, P.popularity)) / 2 + wins * 4 + (P.mayor ? 10 : 0)) : 30;
    const heirBonus = { child: 10, foundation: 15, city: 12, none: -10 }[this.heir] ?? 0;
    const legacy = clamp(this.legacy + heirBonus + (g.legacy === 'foundation' ? 10 : 0));
    return {
      wealth: Math.round(wealth),
      conscience: Math.round(this.conscience),
      family: Math.round(g.social?.family ?? 50),
      people: Math.round(people),
      health: Math.round(g.social?.health ?? 60),
      legacy: Math.round(legacy),
      party: Math.round(Math.max(g.baron?.party ?? 0, (g.baron?.partyPeak ?? 0) * 0.7)),
    };
  }

  /** Gizli ölüm riski: düşük sağlık, parti, hız, stres, atlanan kontroller. */
  get deathRisk() {
    const g = this.game;
    const s = g.social;
    const b = g.baron;
    if (!s) return 0;
    let r = Math.max(0, 60 - s.health) * 1.1 + (b?.party ?? 0) * 0.35 + (b?.partyPeak ?? 0) * 0.15 + (b?.speed ?? 0) * 0.5 + Math.max(0, s.stress - 55) * 0.5;
    if (g.day.day - s.checkup > 15) r += 8;
    return Math.round(r);
  }

  cause() {
    const b = this.game.baron;
    const s = this.game.social;
    if ((b?.party ?? 0) >= 60) return 'yacht';
    if ((b?.speed ?? 0) >= 30) return 'car';
    if ((s?.health ?? 50) < 15) return 'ill';
    return 'heart';
  }

  // ---- Miras dönemi işleri ----

  build(kind) {
    const g = this.game;
    const L = LEGACY[kind];
    if (!L || (kind !== 'scholarship' && this.built[kind]) || g.money < L.cost) return;
    g.spend(L.cost);
    if (kind === 'scholarship') this.scholarships++;
    else this.built[kind] = g.day.day;
    this.point('legacy', L.legacy);
    this.point('conscience', L.conscience);
    if (g.politics) g.politics.temp += kind === 'university' ? 8 : 3;
    g.goals?.event('legacy');
    g.audio.play('unlock');
    g.hud.toast({ foundation: `🏛️ ${t('Vakfın kuruldu. Adın her yıl bursiyerlerle anılacak.')}`, university: `🎓 ${t('Üniversitenin temeli atıldı. Kasabanın gençleri artık burada okuyacak.')}`, scholarship: `📚 ${t('Bu yıl yirmi öğrenci senin bursunla okuyor.')}` }[kind]);
    g.save();
  }

  setHeir(id) {
    if (!HEIRS[id]) return;
    if (id === 'child' && !this.game.social?.kids.length) return;
    this.heir = id;
    this.game.save();
  }

  html() {
    const g = this.game;
    const a = this.axes();
    const bar = (v, col) => `<div class="soc-bar"><i style="width:${v}%;background:${col}"></i></div>`;
    const btn = (kind, emoji, label) => {
      const L = LEGACY[kind];
      const done = kind !== 'scholarship' && this.built[kind];
      return `<button data-leg="${kind}" ${done || g.money < L.cost ? 'disabled' : ''}>${emoji}<b>${label}</b><small>${done ? t('kuruldu') : `$${formatMoney(L.cost)}`}</small></button>`;
    };
    const heirs = Object.entries(HEIRS).map(([id, [n, s]]) => `<button data-heir="${id}" class="${this.heir === id ? 'on' : ''}" ${id === 'child' && !g.social?.kids.length ? 'disabled' : ''}><b>${n}</b><small>${s}</small></button>`).join('');
    return `<div class="soc-meters"><div><b>😇 ${t('Vicdan')}</b>${bar(a.conscience, '#58a6ff')}</div><div><b>📜 ${t('Miras')}</b>${bar(a.legacy, '#c48a00')}</div><div><b>🩺 ${t('Sağlık')}</b>${bar(a.health, '#3aa35b')}</div></div>
      <div class="pt-card"><b>📜 ${t('Geride ne bırakacaksın?')}</b><p>${t('Vakıf, üniversite ve burslar mirasını büyütür. Anılman bu dönemde kesinleşir.')}</p>
      <div class="soc-acts">${btn('foundation', '🏛️', t('Vakıf kur'))}${btn('university', '🎓', t('Üniversite kur'))}${btn('scholarship', '📚', t('Burs ver'))}</div></div>
      <div class="pt-card"><b>✍️ ${t('Vasiyet: servetin kime kalsın?')}</b><div class="leg-heirs">${heirs}</div></div>
      <p class="note">${t('Sağlık bu dönemde belirleyici: düşükse olaylar hastane kartlarına döner.')}</p>`;
  }

  click(b) {
    if (b.dataset.leg) { this.build(b.dataset.leg); return true; }
    if (b.dataset.heir) { this.setHeir(b.dataset.heir); return true; }
    return false;
  }

  // ---- Gün sonu: uyarılar ve Erken Veda ----

  endOfDay(today) {
    const g = this.game;
    if (this.dead || g.city?.finished || !g.social?.unlocked) return;
    const E = LEGACY.early;
    const risk = this.deathRisk;
    if (g.level >= E.from - 6 && risk >= E.warnAt && this.warnings < 3 && g.day.day - this.lastWarn >= E.warnGap) {
      const id = ['end_warn_doctor', 'end_warn_family', 'end_warn_near'][this.warnings];
      g.events.later.push({ id, day: g.day.day + 1 });
      this.warnings++;
      this.lastWarn = g.day.day;
    }
    // Uyarısız ölüm olmaz: en az iki uyarı gelmiş olmalı
    if (g.level >= E.from && g.level <= E.to && this.warnings >= 2 && risk >= E.deathAt && Math.random() < E.chance) {
      today.early = true;
      g.later.push({ t: 0.5, fn: () => this.die() });
    }
  }

  die() {
    const g = this.game;
    if (this.dead || g.city.finished) return;
    this.dead = { cause: this.cause(), day: g.day.day, level: g.level };
    g.city.finished = true;
    g.city.finishDay = g.day.day;
    g.city.showFinal();
    g.save();
  }

  // ---- Anılma ----

  pick() {
    if (this.dead) return EARLY;
    const s = this.axes();
    return ENDINGS.reduce((a, b) => (b.score(s) > a.score(s) ? b : a));
  }

  memorialHtml() {
    const g = this.game;
    const en = this.pick();
    const s = this.axes();
    const name = g.playerName || t('Patron');
    const facts = [];
    let headline, epitaph = en.ep, emoji = en.e, sub = '';
    if (this.dead) {
      const c = CAUSES[this.dead.cause] ?? CAUSES.heart;
      const loved = s.conscience + s.people > 120;
      emoji = `⚡${c.e}`;
      headline = c.news;
      sub = t('Vasiyet yok: servet mahkemelik, çocuklar ve ortaklar arasında paylaşım kavgası. Holding bölünüyor.');
      epitaph = `${en.ep} ${c.how}`;
      facts.push([t('Cenazeye gelen'), loved ? t('{n} kişi', { n: formatMoney(2600) }) : t('{n} kişi', { n: 90 })]);
      facts.push([t('Konuşmayı yapan'), loved && g.social?.partner ? t('Eşi {name}', { name: g.social.partner.name }) : t('Avukatı')]);
      facts.push([t('Miras'), `⚖️ ${t('mahkemelik')}`]);
      facts.push([t('Seviye'), `Sv.${this.dead.level}`]);
    } else {
      headline = en.news;
      const crowd = Math.round(en.crowd * (0.7 + s.people / 200));
      facts.push([t('Cenazeye gelen'), t('{n} kişi', { n: formatMoney(crowd) })]);
      facts.push([t('Konuşmayı yapan'), en.spoke]);
      if (this.heir) facts.push([t('Vasiyet'), HEIRS[this.heir][0]]);
      if (this.built.university) facts.push([t('Adını taşıyan'), `🎓 ${t('Üniversite')}`]);
      else if (this.built.foundation) facts.push([t('Adını taşıyan'), `🏛️ ${t('Vakıf')}`]);
    }
    const axes = [['wealth', '💰', t('Servet')], ['conscience', '😇', t('Vicdan')], ['family', '👪', t('Aile')], ['people', '🏛️', t('Halk')], ['health', '🩺', t('Sağlık')], ['legacy', '📜', t('Miras')]];
    return `<div class="memorial">
      <div class="mem-emoji">${emoji}</div>
      <p class="mem-title">${en.n}</p>
      <p class="mem-name">${name} · ${t('1. gün – {n}. gün', { n: g.day.day })}</p>
      <div class="mem-paper"><small>${t('KASABA GAZETESİ')}</small><b>${headline}</b>${sub ? `<p>${sub}</p>` : ''}</div>
      <p class="mem-ep">🪦 ${epitaph}</p>
      <div class="stats">${facts.map(([a, b]) => `<div><span>${a}</span><b>${b}</b></div>`).join('')}</div>
      <div class="mem-axes">${axes.map(([k, e, l]) => `<div><span>${e} ${l}</span><i style="width:${s[k]}%"></i></div>`).join('')}</div>
    </div>`;
  }

  serialize() {
    const { conscience, legacy, heir, built, scholarships, warnings, lastWarn, dead } = this;
    return { conscience, legacy, heir, built, scholarships, warnings, lastWarn, dead };
  }

  restore(d) {
    if (!d) return;
    Object.assign(this, d);
    this.built ??= {};
  }
}

// ---- Miras dönemi kartları ve uyarılar ----

const LG = (g) => g.fate;
export const LEGACY_CARDS = [
  {
    id: 'end_warn_doctor', emoji: '🩺', need: 'social', followup: true,
    title: t('Doktorun yüzü ciddi'),
    text: t('"Tahliller iyi değil. Bu tempoyla, bu partilerle devam edersen kalbin dayanmayacak. Ciddiyim."'),
    choices: [
      { label: t('Söz, yavaşlayacağım'), do: (g, E) => { E.health(10); E.stress(-10); if (g.baron) g.baron.addParty(-15, E); g.social.checkup = g.day.day; } },
      { label: t('Abartıyorsun doktor'), do: (g, E) => { E.stress(4); } },
    ],
  },
  {
    id: 'end_warn_family', emoji: '😟', need: 'social', followup: true,
    vars: (g) => ({ name: g.social.partner?.name ?? g.social.kids[0]?.name ?? t('Annen') }),
    title: t('{name} ağlıyor'),
    text: t('"Seni kaybetmekten korkuyorum. Geceleri eve gelmiyorsun, gelince de nefes nefesesin."'),
    choices: [
      { label: t('Bir hafta izin al'), hours: 4, do: (g, E) => { E.family(10); E.health(8); E.stress(-15); } },
      { label: t('"Merak etme, iyiyim"'), do: (g, E) => { E.family(-4); } },
    ],
  },
  {
    id: 'end_warn_near', emoji: '🚑', need: 'social', followup: true,
    title: t('Ucuz atlattın'),
    text: t('Gece yarısı direksiyonda göğsün sıkıştı; araba bariyere sürtüp durdu. Hastanede uyandın.'),
    choices: [
      { label: t('Her şeyi değiştir: spor, kontrol, şoför'), do: (g, E) => { E.cash(-5000); E.health(15); if (g.baron) { g.baron.speed = 0; g.baron.addParty(-20, E); } g.social.checkup = g.day.day; } },
      { label: t('Taburcu olunca işe dön'), do: (g, E) => { E.stress(6); } },
    ],
  },
  {
    id: 'leg_tests', emoji: '🏥', need: 'social', minLevel: 85, once: true,
    title: t('Tahlil sonuçları'),
    text: t('Doktor kalbinin yorulduğunu söylüyor: "İş temposunu bırakırsan uzun yıllar, bırakmazsan kısa."'),
    choices: [
      { label: t('Holdingi devret, emekli ol'), do: (g, E) => { E.health(15); E.family(8); LG(g).point('legacy', 5); } },
      { label: t('Yarı zamanlı devam'), do: (g, E) => { E.health(5); } },
      { label: t('Hiçbir şey değişmesin'), do: (g, E) => { E.health(-10); E.stress(6); } },
    ],
  },
  {
    id: 'leg_found', emoji: '🎓', need: 'social', minLevel: 85, once: true,
    title: t('Vakıf mı, üniversite mi?'),
    text: t('Kasabanın gençleri büyük şehre gidiyor. Bir rektör adayı, adını taşıyacak bir üniversite öneriyor.'),
    choices: [
      { label: t('Üniversite kur'), when: (g) => !LG(g).built.university && g.money >= 1500000, do: (g) => { LG(g).build('university'); } },
      { label: t('Burs vakfı kur'), when: (g) => !LG(g).built.foundation && g.money >= 400000, do: (g) => { LG(g).build('foundation'); } },
      { label: t('Kurma, para aile kalsın'), do: (g, E) => { E.family(4); LG(g).point('conscience', -6); } },
    ],
  },
  {
    id: 'leg_rival', emoji: '🚪', need: 'social', minLevel: 86, once: true,
    title: t('Eski rakip kapıda'),
    text: t('Yıllar önce piyasadan sildiğin Macros\'un kurucusu. Yaşlanmış, hasta. Sadece konuşmak istiyor.'),
    choices: [
      { label: t('İçeri al, özür dile'), hours: 2, do: (g, E) => { LG(g).point('conscience', 12); E.health(2); E.stress(-6); } },
      { label: t('Kapıyı açma'), do: (g) => { LG(g).point('conscience', -5); } },
    ],
  },
  {
    id: 'leg_lastrun', emoji: '🗳️', need: 'politics', minLevel: 87, once: true,
    title: t('Son seçim mi?'),
    text: t('Parti son bir kez aday olmanı istiyor. Eşin "artık bize zaman ayır" diyor.'),
    choices: [
      { label: t('Son bir kez aday ol'), do: (g, E) => { E.influence(8); E.stress(10); E.family(-5); } },
      { label: t('Siyaseti bırak, veda konuşması yap'), do: (g, E) => { E.happy(4); E.family(8); E.stress(-10); LG(g).point('legacy', 4); } },
    ],
  },
  {
    id: 'leg_heir', emoji: '✍️', need: 'social', minLevel: 88, once: true, when: (g) => !LG(g).heir,
    title: t('Noter randevusu'),
    text: t('Avukatın vasiyetnameyi hazırlamış, tek bir boşluk kalmış: servetin kime kalacak?'),
    choices: [
      { label: t('Çocuğuma'), when: (g) => g.social.kids.length > 0, hideIfNot: true, do: (g, E) => { LG(g).setHeir('child'); E.family(6); } },
      { label: t('Vakfa'), do: (g) => { LG(g).setHeir('foundation'); LG(g).point('conscience', 4); } },
      { label: t('Belediyeye: kasabaya park ve okul'), do: (g, E) => { LG(g).setHeir('city'); E.happy(4); } },
      { label: t('Henüz karar vermedim'), do: () => '' },
    ],
  },
  {
    id: 'leg_grandkids', emoji: '🧸', need: 'social', minLevel: 89, cooldown: 12, when: (g) => g.social.kids.some((k) => g.day.day - k.born >= 24),
    title: t('Torunlar hafta sonu geliyor'),
    text: t('Bahçeye salıncak kurulmuş, mutfakta kek kokusu var. Bir de yönetim kurulu toplantısı.'),
    choices: [
      { label: t('Torunlarla kal'), hours: 4, do: (g, E) => { E.family(12); E.health(3); E.stress(-8); } },
      { label: t('Toplantıya git'), do: (g, E) => { E.family(-6); E.cash(20000); } },
    ],
  },
  {
    id: 'leg_hospital', emoji: '🛏️', need: 'social', minLevel: 85, cooldown: 6, when: (g) => g.social.health < 40,
    title: t('Yine hastanedesin'),
    text: t('Hemşireler seni artık adınla tanıyor. Doktor "bu sefer gerçekten dinlenmelisin" diyor.'),
    choices: [
      { label: t('Tam tedavi, bir hafta yat'), hours: 6, do: (g, E) => { E.cash(-15000); E.health(20); E.stress(-15); } },
      { label: t('Taburcu ol, işler bekliyor'), do: (g, E) => { E.health(-6); } },
    ],
  },
  {
    id: 'leg_memoir', emoji: '📖', need: 'social', minLevel: 90, once: true,
    title: t('Anılarını yazma teklifi'),
    text: t('Bir yayınevi hayat hikâyeni kitap yapmak istiyor. Editör "biraz süsleyelim mi?" diye soruyor.'),
    choices: [
      { label: t('Her şeyi dürüstçe anlat'), do: (g, E) => { LG(g).point('conscience', 6); LG(g).point('legacy', 4); E.risk(4); } },
      { label: t('Kahramanca bir hikâye olsun'), do: (g, E) => { E.happy(3); LG(g).point('legacy', 3); } },
      { label: t('Yazma'), do: () => '' },
    ],
  },
];
CARDS.push(...LEGACY_CARDS);
