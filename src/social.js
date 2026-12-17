import { t } from './i18n.js';
import { SOCIAL } from './config.js';
import { formatMoney } from './hud.js';
import { CARDS } from './eventcards.js';

// Plan 2.0 §3 · Sosyal hayat (Sv.40+): sevgili → eş, çocuklar, eski arkadaş, sağlık ve stres.
// Ölçüler: 👪 Aile, 🩺 Sağlık (Patron panelinde), stres gizli. Hikâye zincirleri olay kartlarıyla
// (need: 'social', ajandada); Hayatım sekmesinde kişiler ve günlük işler (vakit geçir, spor, doktor).
// Sağlık son dönemde belirleyici: ihmal ve aşırı parti "Erken Veda" sonuna götürebilir (bkz. ending).

// Eş adayları oyuncunun cinsiyetine göre: kadın oyuncuya erkek, erkek oyuncuya kadın adaylar
const NAMES_F = [t('Defne'), t('Elif'), t('Zeynep'), t('Ada'), t('Mira'), t('Nehir')];
const NAMES_M = [t('Kerem'), t('Emir'), t('Can'), t('Arda'), t('Bora'), t('Deniz')];
const partnerNames = (g) => (g.avatar?.gender === 'f' ? NAMES_M : NAMES_F);
const TRAITS = [t('mimar, sakin ve düzenli'), t('gazeteci, meraklı ve hızlı'), t('veteriner, hayvanlara düşkün'), t('müzisyen, gece kuşu'), t('avukat, keskin zekâlı'), t('öğretmen, sabırlı ve neşeli')];
const FRIENDS = [t('Sinan'), t('Tolga'), t('Gökhan'), t('Burcu'), t('Pınar'), t('Ozan')];
const rnd = (arr) => arr[Math.floor(Math.random() * arr.length)];
const clamp = (v) => Math.max(0, Math.min(100, v));

export class Social {
  constructor(game) {
    this.game = game;
    this.family = 60;
    this.health = 80;
    this.stress = 30;
    this.partner = null;     // { name, trait, stage: 'dating' | 'engaged' | 'married', rel, since }
    this.kids = [];          // { name, born, school, rel }
    this.friend = null;      // { name, lent, stage }
    this.checkup = 0;        // son doktor kontrolü (gün)
    this.today = {};         // bugün yapılanlar: { time, gym, doctor }
    this.todayDay = 0;
    this.parties = 0;        // Baron dönemi parti sayacı (ending için)
  }

  get unlocked() {
    return this.game.level >= SOCIAL.fromLevel;
  }

  meters() {
    if (!this.unlocked) return [];
    return [['👪', Math.round(this.family), t('Aile')], ['🩺', Math.round(this.health), t('Sağlık')]];
  }

  add(key, n) {
    this[key] = clamp(this[key] + n);
  }

  freshDay() {
    const d = this.game.day.day;
    if (this.todayDay !== d) {
      this.todayDay = d;
      this.today = {};
    }
  }

  // ---- Hayatım sekmesi ----

  html() {
    const g = this.game;
    if (!this.unlocked) return `<p class="note">${t('Sosyal hayat Sv.{n}\'da açılır.', { n: SOCIAL.fromLevel })}</p>`;
    this.freshDay();
    const bar = (v, col) => `<div class="soc-bar"><i style="width:${Math.round(v)}%;background:${col}"></i></div>`;
    const parts = [];
    parts.push(`<div class="soc-meters"><div><b>👪 ${t('Aile')}</b>${bar(this.family, '#e0457b')}</div><div><b>🩺 ${t('Sağlık')}</b>${bar(this.health, '#3aa35b')}</div><div><b>🔥 ${t('Stres')}</b>${bar(this.stress, '#e0a040')}</div></div>`);
    const p = this.partner;
    if (p) {
      const st = { dating: t('sevgilin'), engaged: t('nişanlın'), married: t('eşin') }[p.stage];
      parts.push(`<div class="soc-p"><span>💞</span><div><b>${p.name}</b> · ${st}<small>${p.trait}</small>${bar(p.rel, '#e0457b')}</div></div>`);
    } else if (g.level >= SOCIAL.partnerFrom) parts.push(`<p class="note">💞 ${t('Hayatında kimse yok. Davetlerde yeni insanlarla tanışabilirsin.')}</p>`);
    for (const k of this.kids) {
      const age = g.day.day - k.born;
      parts.push(`<div class="soc-p"><span>${age < 8 ? '👶' : age < 16 ? '🧒' : '🧑'}</span><div><b>${k.name}</b> · ${t('çocuğun')}${k.school ? ` · ${k.school}` : ''}<small>${t('{n} günlük', { n: age })}</small>${bar(k.rel, '#2f7be5')}</div></div>`);
    }
    if (this.friend) parts.push(`<div class="soc-p"><span>🤝</span><div><b>${this.friend.name}</b> · ${t('eski okul arkadaşın')}<small>${{ lent: t('sana borçlu'), paid: t('borcunu ödedi'), gone: t('ortadan kayboldu'), partner: t('ortağın') }[this.friend.stage] ?? ''}</small></div></div>`);
    const giftCost = SOCIAL.gift + g.level * 40;
    const docCost = SOCIAL.doctor + g.level * 20;
    const since = g.day.day - this.checkup;
    parts.push(`<div class="soc-acts">
      <button data-soc="time" ${this.today.time ? 'disabled' : ''}>🏡<b>${t('Aileyle vakit')}</b><small>${this.today.time ? t('bugün yapıldı') : t('2 saat · aile +, stres −')}</small></button>
      <button data-soc="gym" ${this.today.gym ? 'disabled' : ''}>🏋️<b>${t('Spor salonu')}</b><small>${this.today.gym ? t('bugün yapıldı') : t('1 saat · sağlık +')}</small></button>
      <button data-soc="doctor" ${this.today.doctor || g.money < docCost ? 'disabled' : ''}>🩺<b>${t('Doktor kontrolü')}</b><small>$${formatMoney(docCost)} · ${since > SOCIAL.checkupEvery ? t('gecikti!') : t('{n} gün önce', { n: since })}</small></button>
      ${p ? `<button data-soc="gift" ${this.today.gift || g.money < giftCost ? 'disabled' : ''}>🎁<b>${t('Hediye al')}</b><small>$${formatMoney(giftCost)}</small></button>` : ''}
    </div>`);
    parts.push(`<p class="note">${t('Çok çalışmak ve skandallar stresi artırır; stres sağlığı düşürür. Sağlık son dönemde belirleyici olacak.')}</p>`);
    return parts.join('');
  }

  action(id) {
    const g = this.game;
    this.freshDay();
    if (this.today[id]) return;
    if (id === 'time') {
      this.today.time = true;
      g.goals?.event('family');
      this.add('family', 8);
      this.add('stress', -6);
      if (this.partner) this.partner.rel = clamp(this.partner.rel + 5);
      for (const k of this.kids) k.rel = clamp(k.rel + 5);
      g.fastForward?.(2, `🏡 ${t('Aileyle vakit')}`);
    } else if (id === 'gym') {
      this.today.gym = true;
      g.spend(SOCIAL.gym);
      this.add('health', 3);
      this.add('stress', -5);
      g.fastForward?.(1, `🏋️ ${t('Spor salonu')}`);
    } else if (id === 'doctor') {
      this.today.doctor = true;
      g.goals?.event('doctor');
      g.spend(SOCIAL.doctor + g.level * 20);
      this.checkup = g.day.day;
      this.add('health', 8);
    } else if (id === 'gift' && this.partner) {
      this.today.gift = true;
      g.spend(SOCIAL.gift + g.level * 40);
      this.partner.rel = clamp(this.partner.rel + 8);
      this.add('family', 4);
    }
    g.hud.setMoney(g.money);
    g.save();
  }

  // ---- Gün sonu ----

  endOfDay(today) {
    const g = this.game;
    if (!this.unlocked) return;
    this.freshDay();
    // Aile: vakit ayrılmazsa erir (eş ve çocuk varsa daha hızlı)
    if (!this.today.time) this.add('family', -(0.6 + (this.partner ? 0.8 : 0) + this.kids.length * 0.5));
    if (this.partner && !this.today.time) this.partner.rel = clamp(this.partner.rel - 1.5);
    // Stres: günün kararları ve işletme sayısı
    const work = g.events.log.filter((l) => l.day === g.day.day).length;
    this.add('stress', 1.5 + work * 1.2 + (g.holding?.owned?.length ?? 0) * 0.15 - (this.today.time ? 3 : 0) - (this.today.gym ? 3 : 0));
    // Sağlık: stres ve ihmal
    let dh = -0.3 - Math.max(0, this.stress - 50) / 30;
    if (g.day.day - this.checkup > SOCIAL.checkupEvery) dh -= 0.6;
    if (this.today.gym) dh += 0.8;
    this.add('health', dh);
    today.social = { family: Math.round(this.family), health: Math.round(this.health) };
  }

  serialize() {
    const { family, health, stress, partner, kids, friend, checkup, parties } = this;
    return { family, health, stress, partner, kids, friend, checkup, parties };
  }

  restore(d) {
    if (!d) {
      this.checkup = this.game.day.day;
      return;
    }
    Object.assign(this, d);
    this.kids ??= [];
  }
}

// ---- Hikâye zincirleri (olay kartları, need: 'social') ----

const S = (g) => g.social;
// Aynı gün ayrılık olursa bekleyen eş kartı boşa düşmesin
const P = (g) => g.social.partner ?? { rel: 0, name: '' };
const K = (g, name) => g.social.kids.find((x) => x.name === name) ?? { rel: 0 };
const L = (n) => (g) => g.level >= n && g.social?.unlocked;
export const SOCIAL_CARDS = [
  {
    id: 'soc_meet', emoji: '💞', need: 'social', cooldown: 12, when: (g) => L(42)(g) && !S(g).partner,
    vars: (g) => {
      const names = [...partnerNames(g)].sort(() => Math.random() - 0.5);
      const traits = [...TRAITS].sort(() => Math.random() - 0.5);
      return { a: names[0], b: names[1], c: names[2], ta: traits[0], tb: traits[1], tc: traits[2] };
    },
    title: t('Bir davette üç ilginç insanla tanıştın'),
    text: t('{a} ({ta}), {b} ({tb}) ve {c} ({tc}). Gece bitmeden biriyle numara değiştin mi?'),
    choices: [
      { label: t('{a} ile'), do: (g, E, v) => { S(g).partner = { name: v.a, trait: v.ta, stage: 'dating', rel: 35, since: g.day.day }; E.family(4); } },
      { label: t('{b} ile'), do: (g, E, v) => { S(g).partner = { name: v.b, trait: v.tb, stage: 'dating', rel: 35, since: g.day.day }; E.family(4); } },
      { label: t('{c} ile'), do: (g, E, v) => { S(g).partner = { name: v.c, trait: v.tc, stage: 'dating', rel: 35, since: g.day.day }; E.family(4); } },
      { label: t('Şimdilik işim var'), do: (g, E) => { E.stress(2); } },
    ],
  },
  {
    id: 'soc_date', emoji: '🍷', need: 'social', cooldown: 5, when: (g) => S(g)?.partner?.stage === 'dating', vars: (g) => ({ name: S(g).partner.name }),
    title: t('{name} akşam yemeğine çağırıyor'),
    text: t('"Bu akşam sahildeki yerde? Telefonunu da evde bırak."'),
    choices: [
      { label: t('Git, telefonu bırak'), hours: 2, do: (g, E) => { const p = P(g); p.rel = clamp(p.rel + 14); E.family(5); E.stress(-6); if (p.rel >= 70) E.later('soc_propose', 2); } },
      { label: t('Çiçek gönder, gelemem'), do: (g, E) => { E.cash(-500); P(g).rel = clamp(P(g).rel + 3); } },
      { label: t('İşim var'), do: (g, E) => { P(g).rel = clamp(P(g).rel - 10); if (S(g).partner && S(g).partner.rel < 15) { const n = S(g).partner.name; S(g).partner = null; return t('{name} ayrılmaya karar verdi', { name: n }); } return ''; } },
    ],
  },
  {
    id: 'soc_propose', emoji: '💍', need: 'social', followup: true, vars: (g) => ({ name: S(g).partner?.name ?? '' }),
    title: t('{name} ile evlenme zamanı mı?'),
    text: t('Bir yıldır birliktesiniz. Kuyumcunun vitrininde bir yüzük gözüne takıldı.'),
    choices: [
      { label: t('Teklif et'), do: (g, E) => { if (!S(g).partner) return ''; S(g).partner.stage = 'engaged'; E.family(8); E.later('soc_wedding', 3); return t('"Evet!" dedi.'); } },
      { label: t('Biraz daha bekle'), do: () => '' },
    ],
  },
  {
    id: 'soc_wedding', emoji: '💒', need: 'social', followup: true, vars: (g) => ({ name: S(g).partner?.name ?? '' }),
    title: t('Düğün hazırlıkları'),
    text: t('{name} ile düğün tarihi belli. Bütün kasaba davet bekliyor.'),
    choices: [
      { label: t('Bütün kasabaya büyük düğün'), do: (g, E) => { if (!S(g).partner) return ''; E.cash(-30000); E.happy(4); E.influence(3); E.family(15); S(g).partner.stage = 'married'; S(g).partner.since = g.day.day; } },
      { label: t('Sade nikâh, yakın dostlar'), do: (g, E) => { if (!S(g).partner) return ''; E.cash(-4000); E.family(12); S(g).partner.stage = 'married'; S(g).partner.since = g.day.day; } },
    ],
  },
  {
    id: 'soc_spouse_angry', emoji: '😠', need: 'social', cooldown: 8, when: (g) => S(g)?.partner?.stage === 'married' && S(g).family < 40, vars: (g) => ({ name: S(g).partner.name }),
    title: t('{name}: "Bu evde bir yabancı gibisin"'),
    text: t('Akşam yemeği soğumuş, çocuklar uyumuş. Masada bir not var.'),
    choices: [
      { label: t('Akşamı tamamen ona ayır'), hours: 3, do: (g, E) => { E.family(15); P(g).rel = clamp(P(g).rel + 10); } },
      { label: t('Pahalı bir hediye al'), do: (g, E) => { E.cash(-6000); E.family(5); } },
      { label: t('Tartış: "Bunları kimin için yapıyorum?"'), do: (g, E) => { E.family(-10); E.stress(8); P(g).rel = clamp(P(g).rel - 12); } },
    ],
  },
  {
    id: 'soc_baby', emoji: '👶', need: 'social', cooldown: 14, when: (g) => S(g)?.partner?.stage === 'married' && S(g).kids.length < 2 && g.day.day - S(g).partner.since >= 6,
    vars: () => ({ kid: rnd([...NAMES_F, ...NAMES_M]) }),
    title: t('Ailenize yeni biri katılıyor!'),
    text: t('Hastane koridorunda saatlerdir yürüyorsun. Sonunda kapı açıldı: adı {kid} olacak.'),
    choices: [
      { label: t('Bir hafta işi bırak'), do: (g, E, v) => { S(g).kids.push({ name: v.kid, born: g.day.day, school: null, rel: 70 }); E.family(15); E.cash(-2000); } },
      { label: t('Ertesi gün ofise dön'), do: (g, E, v) => { S(g).kids.push({ name: v.kid, born: g.day.day, school: null, rel: 50 }); E.family(5); } },
    ],
  },
  {
    id: 'soc_school', emoji: '🎒', need: 'social', when: (g) => S(g)?.kids.some((k) => !k.school && g.day.day - k.born >= 8),
    vars: (g) => ({ kid: S(g).kids.find((k) => !k.school && g.day.day - k.born >= 8).name }),
    title: t('Okul seçimi: {kid}'),
    text: t('Kayıt haftası geldi. Her okulun broşürü ayrı bir gelecek vaat ediyor.'),
    choices: [
      { label: t('Kasabanın devlet okulu'), do: (g, E, v) => { const k = K(g, v.kid); k.school = t('devlet okulu'); E.happy(2); k.rel = clamp(k.rel + 4); } },
      { label: t('Özel okul'), do: (g, E, v) => { const k = K(g, v.kid); k.school = t('özel okul'); E.cash(-12000); } },
      { label: t('Yurt dışında yatılı okul'), do: (g, E, v) => { const k = K(g, v.kid); k.school = t('yurt dışı'); E.cash(-40000); E.family(-6); k.rel = clamp(k.rel - 8); } },
    ],
  },
  {
    id: 'soc_teen', emoji: '🧑‍🎤', need: 'social', cooldown: 14, when: (g) => S(g)?.kids.some((k) => k.school && g.day.day - k.born >= 16),
    vars: (g) => ({ kid: S(g).kids.find((k) => k.school && g.day.day - k.born >= 16).name }),
    title: t('{kid} okulda kavga etti'),
    text: t('Müdür arıyor: "Diğer çocuğun babası belediye meclis üyesi, haberiniz olsun."'),
    choices: [
      { label: t('Okula git, dinle'), hours: 2, do: (g, E, v) => { const k = K(g, v.kid); k.rel = clamp(k.rel + 10); E.family(8); } },
      { label: t('Telefonla hallet'), do: (g, E) => { E.family(-3); } },
      { label: t('Cezalandır'), do: (g, E, v) => { const k = K(g, v.kid); k.rel = clamp(k.rel - 10); E.family(-4); } },
    ],
  },
  {
    id: 'soc_friend', emoji: '🤝', need: 'social', cooldown: 30, when: (g) => L(40)(g) && !S(g).friend, vars: (g) => ({ name: rnd(FRIENDS), n: formatMoney(5000 + g.level * 200) }),
    title: t('Eski okul arkadaşın {name} borç istiyor'),
    text: t('"Bir işe girdim, batmak üzere. ${n} yeter, söz üç haftada öderim."'),
    choices: [
      { label: t('Ver'), do: (g, E, v) => { const n = 5000 + g.level * 200; g.money -= Math.min(g.money, n); S(g).friend = { name: v.name, lent: n, stage: 'lent' }; E.later('soc_friend_back', 8); return `💵 −$${formatMoney(n)}`; } },
      { label: t('Ortak ol, işi birlikte kurtaralım'), do: (g, E, v) => { const n = 5000 + g.level * 200; g.money -= Math.min(g.money, n); S(g).friend = { name: v.name, lent: n, stage: 'partner' }; E.later('soc_friend_back', 10); return `💵 −$${formatMoney(n)}`; } },
      { label: t('Kibarca reddet'), do: (g, E, v) => { S(g).friend = { name: v.name, lent: 0, stage: 'gone' }; } },
    ],
  },
  {
    id: 'soc_friend_back', emoji: '📞', need: 'social', followup: true, vars: (g) => ({ name: S(g).friend?.name ?? '' }),
    title: t('{name} geri döndü'),
    text: t('Kapıda elinde bir zarfla duruyor. Ya da bir gazeteyle.'),
    choices: [
      { label: t('Kapıyı aç'), do: (g, E) => {
        const f = S(g).friend;
        if (!f) return '';
        if (Math.random() < (f.stage === 'partner' ? 0.55 : 0.65)) {
          const back = Math.round(f.lent * (f.stage === 'partner' ? 2.2 : 1.1));
          g.money += back;
          f.stage = 'paid';
          E.family(3);
          return t('Borcunu fazlasıyla ödedi: +${n}', { n: formatMoney(back) });
        }
        f.stage = 'gone';
        E.influence(-3);
        E.stress(8);
        return t('Parayı ödemedi; üstelik seni gazeteye "eski dostunu yüzüstü bırakan patron" diye anlattı');
      } },
    ],
  },
  {
    id: 'soc_checkup', emoji: '🩺', need: 'social', cooldown: 6, when: (g) => L(45)(g) && g.day.day - S(g).checkup > SOCIAL.checkupEvery,
    title: t('Doktor kontrolün gecikti'),
    text: t('Hemşire Selin aradı: "Tahlil sonuçlarını konuşmamız lazım. Kaçırmayın."'),
    choices: [
      { label: t('Bugün git'), hours: 2, do: (g, E) => { E.cash(-1500); S(g).checkup = g.day.day; E.health(10); } },
      { label: t('Ertele, iş çok'), do: (g, E) => { E.health(-4); E.stress(3); } },
    ],
  },
  {
    id: 'soc_stress', emoji: '😵', need: 'social', cooldown: 7, when: (g) => L(40)(g) && S(g).stress > 60,
    title: t('Gece uyuyamıyorsun'),
    text: t('Saat 03.40. Tavana bakıp yarınki toplantıları sayıyorsun.'),
    choices: [
      { label: t('Hafta sonu tatile çık'), hours: 4, do: (g, E) => { E.cash(-8000); E.stress(-30); E.health(8); E.family(10); } },
      { label: t('Spora başla'), do: (g, E) => { E.stress(-12); E.health(4); } },
      { label: t('Kahveyle devam'), do: (g, E) => { E.stress(10); E.health(-6); } },
    ],
  },
  {
    id: 'soc_ill', emoji: '🤒', need: 'social', cooldown: 10, when: (g) => L(40)(g) && S(g).health < 35,
    title: t('Hastalandın'),
    text: t('Toplantının ortasında başın döndü. Doktor "dinlenmezsen daha kötü olacak" diyor.'),
    choices: [
      { label: t('Hastaneye yat'), hours: 6, do: (g, E) => { E.cash(-6000); E.health(25); E.stress(-15); } },
      { label: t('Ayakta geçir'), do: (g, E) => { E.health(-8); E.stress(6); } },
    ],
  },
  {
    id: 'soc_reunion', emoji: '🎓', need: 'social', once: true, when: L(48),
    title: t('Mezunlar buluşması'),
    text: t('Eski sınıf arkadaşların seni görünce "Marketçi!" diye bağırdı. Hepsi bir şey istiyor gibi.'),
    choices: [
      { label: t('Katıl, eğlen'), hours: 3, do: (g, E) => { E.happy(2); E.stress(-8); E.family(2); } },
      { label: t('Okula bağış yap'), do: (g, E) => { E.cash(-10000); E.influence(3); E.happy(2); } },
      { label: t('Gitme'), do: () => '' },
    ],
  },
];
CARDS.push(...SOCIAL_CARDS);
