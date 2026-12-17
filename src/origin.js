import { t } from './i18n.js';
import { BUSINESSES } from './config.js';

// Dönem 0 · Başlangıç hikâyesi (Plan 2.0 §1a). Yeni oyunda market adından önce gelir.
// Doğum ve aile rastgele; çocukluk, gençlik ve kırılma anında yapılan 3 seçim puan toplar.
// Kırılma anında en olası 4 hikâyenin olayı seçenek olarak gelir; seçilen kesinleşir.
// Oyuncu senaryo listesini görmez. Etkiler küçüktür (game.perk).

export const ORIGINS = {
  bakkal: {
    emoji: '🧓', name: t('Bakkalın Torunu'), not: ['yurt'],
    breakEmoji: '🕯️', breakText: t('Dedeni kaybettin. Bakkalın kepengi ilk kez bir salı sabahı açılmadı.'),
    story: t('{ad}, dedenin bakkalının anahtarı hâlâ cebinde. Kasabalılar dükkânın önünden geçerken başlarını eğiyor. Kepengi yeniden kaldırmaya karar verdin: önce küçük bir market, sonra kim bilir…'),
    perk: t('Müşteri memnuniyeti daha hızlı artar (+%10).'),
    later: t('Dedenin eski müşterileri seni hiç unutmayacak.'),
    bg: 'linear-gradient(180deg, #f6c98a, #fff1dc)', fx: { rating: 1.1 },
  },
  koy: {
    emoji: '🚜', name: t('Köyden Gelen'), not: ['yurt', 'gurbet'],
    breakEmoji: '🌾', breakText: t('Kuraklık yılı geldi. Tüccar köyün bütün ürününü yarı fiyata istedi; köylülerin yüzü düştü.'),
    story: t('{ad}, köyün domatesi de marulu da kasabada kimsenin bilmediği kadar taze. Aracı istemiyorsun: köyün ürününü kasabada sen satacaksın.'),
    perk: t('Sebze alış fiyatı daha düşük (−%10).'),
    later: t('Bir gün köyün yolunu sen yaptıracaksın; babanın traktörü hâlâ çalışıyor.'),
    bg: 'linear-gradient(180deg, #b9e29a, #f3fbe9)', fx: { veg: 0.9 },
  },
  muhendis: {
    emoji: '🏙️', name: t('Şehirden Kaçan Mühendis'),
    breakEmoji: '🔥', breakText: t('Gece ikide, plazanın 23. katında ekrana bakarken elinin titrediğini fark ettin. Ertesi sabah istifa ettin.'),
    story: t('{ad}, bir tatilde gördüğün bu sakin kasabaya yerleştin. Mühendis aklınla küçük bir marketi saat gibi işletebileceğini düşünüyorsun.'),
    perk: t('Çalışanlar biraz daha hızlı (+%5).'),
    later: t('Eski patronun bir gün kapını çalıp seni geri isteyecek.'),
    bg: 'linear-gradient(180deg, #a9c4e8, #eef4fc)', fx: { staff: 1.05 },
  },
  kepenk: {
    emoji: '🔒', name: t('Kepenk Kapatanın Çocuğu'), not: ['yurt', 'gurbet', 'memur'],
    breakEmoji: '🏬', breakText: t('Kasabaya dev bir Macros mağazası açıldı. Altı ay sonra babanın dükkânı kepenk kapattı.'),
    story: t('{ad}, babanın tezgâhını kendi ellerinle söktün. Aynı sokakta küçük bir market açıyorsun. İçinden bir söz verdin: "Bir gün Macros\'u alacağım."'),
    perk: t('Tecrübe daha hızlı gelir (+%10).'),
    later: t('Macros\'la hesabın bitmedi: intikam mı, barış mı, ileride göreceğiz.'),
    bg: 'linear-gradient(180deg, #d9b3a0, #faeee8)', fx: { xp: 1.1 },
  },
  burslu: {
    emoji: '📚', name: t('Burslu Çocuk'),
    breakEmoji: '🎓', breakText: t('Mezuniyet günü vakfın yaşlı kurucusu elini sıktı: "Bu kasabaya bir şey bırak, evlat."'),
    story: t('{ad}, seni okutan kasabaya borcunu ödemek için geldin. Cebinde az para, kafanda büyük bir fikir: herkesin uğradığı bir market.'),
    perk: t('Kasabalılar sana baştan güvenir: memnuniyet ve nüfuz biraz daha kolay artar.'),
    later: t('Yıllar sonra sen de birilerini okutacak mısın? Karar senin.'),
    bg: 'linear-gradient(180deg, #c7b8f0, #f4f0ff)', fx: { rating: 1.05, influence: 1.1 },
  },
  pazarci: {
    emoji: '📣', name: t('Pazarcının Çocuğu'),
    breakEmoji: '🚧', breakText: t('Belediye semt pazarını kaldırdı. Tezgâhlar bir gecede söküldü.'),
    story: t('{ad}, pazarın müşterileri seni sesinden tanır. Onları kapalı bir dükkâna taşıyacaksın: "Gel abla gel, en tazesi bizde!"'),
    perk: t('Kasada satış biraz daha hızlı (+%5).'),
    later: t('Pazar esnafı seçim günü arkanda olacak.'),
    bg: 'linear-gradient(180deg, #ffb08a, #fff0e8)', fx: { cash: 1.05 },
  },
  futbolcu: {
    emoji: '⚽', name: t('Yarım Kalan Futbolcu'),
    breakEmoji: '🩼', breakText: t('Kupa maçında dizin bir daha düzelmemek üzere kırıldı. Tribün adını bağırıyordu.'),
    story: t('{ad}, stadyumun iki sokak ötesinde bir dükkân kiraladın. Maç günleri taraftar sana uğrayacak; belki bir gün kulübe başka bir kapıdan döneceksin.'),
    perk: t('Maç günleri daha çok müşteri gelir (+%10).'),
    later: t('Kasaba Spor seni hatırlıyor: sponsor, yönetici, belki başkan.'),
    bg: 'linear-gradient(180deg, #9fdcb6, #ecfbf1)', fx: { match: 1.1 },
  },
  gurbet: {
    emoji: '✈️', name: t('Gurbetten Dönen'),
    breakEmoji: '🧳', breakText: t('Yıllarca yurt dışında çalıştın. Bir akşam pencereden bakarken "Artık dönme vakti" dedin.'),
    story: t('{ad}, yıllarca biriktirdiğin parayla kasabada bir iş kuracaksın. İki dil biliyorsun, iki dünyanın en iyisini rafına koymak istiyorsun.'),
    perk: t('Biraz daha fazla başlangıç parası (+$250).'),
    later: t('Yurt dışındaki akraban ithal ürün ve yatırım fırsatlarıyla geri dönecek.'),
    bg: 'linear-gradient(180deg, #9ed4ee, #eef9ff)', fx: { money: 250 },
  },
  ogretmen: {
    emoji: '🍎', name: t('Atanan Öğretmen'),
    breakEmoji: '📮', breakText: t('Atama yazın geldi: hiç adını duymadığın bir kasaba. İlk hafta okulun kantini kapandı, işletecek kimse yoktu.'),
    story: t('{ad}, kantini sen devraldın; öğrenciler, veliler, öğretmenler… Kantin büyüdü, sokağa taştı. Artık bir market zamanı.'),
    perk: t('Nüfuz daha kolay kazanılır (+%20).'),
    later: t('Eski öğrencilerin bir gün seçmenin, çalışanın, rakibin olacak.'),
    bg: 'linear-gradient(180deg, #f5df8c, #fffbe6)', fx: { influence: 1.2 },
  },
  // Kadın oyuncuya özel başlangıçlar (only: 'f')
  kooperatif: {
    emoji: '🧺', name: t('Kooperatifin Öncüsü'), only: 'f', not: ['gurbet', 'memur'],
    breakEmoji: '🫙', breakText: t('Köyün kadınlarıyla kurduğunuz kooperatifin reçelleri pazarda kapış kapış gitti. Ertesi hafta tüccar hepsini yok pahasına istedi.'),
    story: t('{ad}, kooperatifin ürünlerini aracısız satmak için kasabada bir dükkân açtın. Raflarda köyün reçeli, turşusu, salçası; arkanda yüz kadının emeği.'),
    perk: t('Kampanyalara daha çok müşteri gelir (+%10).'),
    later: t('Kooperatifin kadınları seçim günü ilk sırada olacak.'),
    bg: 'linear-gradient(180deg, #f2c2a0, #fff4ec)', fx: { campaign: 1.1 },
  },
  annedukkan: {
    emoji: '👩‍🍳', name: t('Annesinin Dükkânını Devralan'), only: 'f', not: ['yurt', 'gurbet'],
    breakEmoji: '🧾', breakText: t('Annen yıllarca tek başına çevirdiği dükkânın anahtarını avucuna bıraktı: "Artık senin sıran, kızım."'),
    story: t('{ad}, annenin tezgâhının arkasında büyüdün; veresiye defterindeki her ismi tanırsın. Şimdi o küçük dükkânı kasabanın en sevilen marketine çevireceksin.'),
    perk: t('Müşteri memnuniyeti daha hızlı artar (+%10).'),
    later: t('Annen her pazar dükkâna uğrayıp "Bu rafı böyle mi dizdin?" diyecek.'),
    bg: 'linear-gradient(180deg, #f7c6d6, #fff2f6)', fx: { rating: 1.1 },
  },
};

// Çiftlik ürünleri (Köyden Gelen'in indirimi)
export const VEG = new Set(BUSINESSES.farm.products);

const FAMILIES = [
  { id: 'esnaf', emoji: '🏪', t: t('Kasabada, esnaf bir ailenin ilk çocuğu olarak doğdun.'), s: { bakkal: 3, kepenk: 3, pazarci: 2, futbolcu: 2, annedukkan: 4 } },
  { id: 'ciftci', emoji: '🐄', t: t('Kasabaya yarım saat uzaklıkta, çiftçi bir ailenin evinde doğdun.'), s: { koy: 3, pazarci: 1, kooperatif: 4 } },
  { id: 'memur', emoji: '🏢', t: t('Büyük şehirde, bir apartman dairesinde, memur bir ailede doğdun.'), s: { muhendis: 3, ogretmen: 3, koy: 1 } },
  { id: 'gurbet', emoji: '🌍', t: t('Yurt dışında çalışan bir ailenin çocuğu olarak, uzak bir ülkede doğdun.'), s: { gurbet: 3, muhendis: 1 } },
  { id: 'yurt', emoji: '🏠', t: t('Anneni ve babanı hiç tanımadın; kasabadaki yetiştirme yurdunda büyüdün.'), s: { burslu: 3, ogretmen: 1 } },
];
const CHILD = {
  q: t('Çocukken en çok nerede vakit geçirirdin?'),
  o: [
    ['🧺', t('Ailemin ya da dedemin tezgâhının arkasında'), { bakkal: 2, kepenk: 2, pazarci: 1, annedukkan: 2 }, { yurt: t('Yurdun yanındaki bakkalda, tezgâhın arkasında'), memur: t('Dedemin kasabadaki dükkânında, yaz tatillerinde'), gurbet: t('Ailemin gurbetteki küçük dükkânında') }],
    ['⚽', t('Mahallenin toprak sahasında'), { futbolcu: 3 }],
    ['🌱', t('Tarlada, bahçede, hayvanların yanında'), { koy: 2, pazarci: 1, kooperatif: 2 }, { yurt: t('Yurdun bahçesinde, sebze tarhlarında'), memur: t('Köydeki anneannemin bahçesinde'), gurbet: t('Tatillerde dedemin köydeki tarlasında') }],
    ['📖', t('Kütüphanede, kitapların arasında'), { burslu: 2, ogretmen: 2, muhendis: 1 }],
  ],
};
const YOUTH = {
  q: t('Gençliğin nasıl geçti?'),
  o: [
    ['🗣️', t('Pazarda ve dükkânda çalışarak para kazandım'), { pazarci: 2, bakkal: 1, kepenk: 1, kooperatif: 1, annedukkan: 1 }],
    ['🏟️', t('Kulübün altyapısında top koşturdum'), { futbolcu: 2 }],
    ['✏️', t('Gece gündüz sınavlara çalıştım'), { muhendis: 2, ogretmen: 2, burslu: 1 }],
    ['🌐', t('Yazları yurt dışında akrabaların yanında çalıştım'), { gurbet: 3 }, { yurt: t('Yazları yurt dışında mevsimlik işlerde çalıştım'), gurbet: t('Okuldan sonra ailemin yanında, gurbette çalıştım') }],
  ],
};
const STEPS = ['name', 'birth', 'child', 'youth', 'break', 'arrive'];
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export class OriginStory {
  constructor(game) {
    this.game = game;
    this.el = document.getElementById('origin');
    this.body = document.getElementById('origin-body');
    this.dots = document.getElementById('origin-dots');
    this.el.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.body.addEventListener('click', (e) => this.onClick(e));
    document.getElementById('origin-skip').addEventListener('click', () => this.skip());
  }

  /** Yeni oyunda akışı başlat; bitince onDone(origin) çağrılır. */
  start(onDone) {
    this.onDone = onDone;
    this.st = { step: 0, name: this.game.playerName || '', gender: this.game.avatar?.gender ?? 'm', family: null, score: {}, origin: null, rerolled: false };
    this.el.classList.remove('hidden');
    this.render();
  }

  add(points) {
    for (const [k, v] of Object.entries(points)) this.st.score[k] = (this.st.score[k] ?? 0) + v;
  }

  top(n) {
    const { st } = this;
    return Object.keys(ORIGINS)
      .filter((k) => !st.family || !ORIGINS[k].not?.includes(st.family.id))
      .filter((k) => !ORIGINS[k].only || ORIGINS[k].only === st.gender)
      .sort((a, b) => (st.score[b] ?? 0) - (st.score[a] ?? 0) || Math.random() - 0.5)
      .slice(0, n);
  }

  render() {
    const { st, body } = this;
    const step = STEPS[st.step];
    this.dots.innerHTML = STEPS.map((_, i) => `<i class="${i <= st.step ? 'on' : ''}"></i>`).join('');
    body.classList.remove('o-in');
    void body.offsetWidth;
    body.classList.add('o-in');
    const bg = (v) => this.el.style.setProperty('--obg', v);
    const name = esc(st.name || t('Sen'));
    if (step === 'name') {
      bg('linear-gradient(180deg, #ffd9a8, #fff3e0)');
      body.innerHTML = `<div class="o-art">🌅</div><div class="o-kicker">${t('BİR HAYAT BAŞLIYOR')}</div><h2>${t('Her imparatorluk bir isimle başlar')}</h2>
        <p>${t('Bu kasabada bir gün herkes senin adını bilecek. Ama önce, nereden geldiğini görelim.')}</p>
        <input class="o-name" id="origin-name" value="${esc(st.name)}" maxlength="18" placeholder="${t('Adın')}" autocomplete="off">
        <div class="o-gender"><button data-gender="f" class="${st.gender === 'f' ? 'on' : ''}">👩 ${t('Kadın')}</button><button data-gender="m" class="${st.gender !== 'f' ? 'on' : ''}">👨 ${t('Erkek')}</button></div>
        <button class="o-next" data-next>${t('Hikâyeme başla')}</button>`;
      const input = document.getElementById('origin-name');
      input.addEventListener('keydown', (e) => { if (e.key === 'Enter') body.querySelector('[data-next]').click(); });
      return;
    }
    if (step === 'birth') {
      if (!st.family) { st.family = FAMILIES[Math.floor(Math.random() * FAMILIES.length)]; this.add(st.family.s); }
      bg('linear-gradient(180deg, #ffe3ef, #fff7fb)');
      body.innerHTML = `<div class="o-art">👶${st.family.emoji}</div><div class="o-kicker">${t('DOĞUM')}</div><h2>${t('{ad} dünyaya geldi', { ad: name })}</h2>
        <p>${st.family.t}</p><p class="o-soft">${t('Ailemizi biz seçmeyiz. Gerisini sen seçeceksin.')}</p>
        <button class="o-next" data-next>${t('Büyü')}</button>`;
      return;
    }
    if (step === 'child' || step === 'youth') {
      const d = step === 'child' ? CHILD : YOUTH;
      bg(step === 'child' ? 'linear-gradient(180deg, #fff0b3, #fffbe8)' : 'linear-gradient(180deg, #cfe6ff, #f3f9ff)');
      body.innerHTML = `<div class="o-art">${step === 'child' ? (st.gender === 'f' ? '👧' : '👦') : (st.gender === 'f' ? '👩' : '👨')}</div><div class="o-kicker">${step === 'child' ? t('ÇOCUKLUK') : t('GENÇLİK')}</div><h2>${d.q}</h2>
        <div class="o-opts">${d.o.map(([e, l, , alt], i) => `<button data-pick="${i}"><span>${e}</span>${alt?.[st.family.id] ?? l}</button>`).join('')}</div>`;
      return;
    }
    if (step === 'break') {
      bg('linear-gradient(180deg, #c9ccd6, #f1f2f6)');
      body.innerHTML = `<div class="o-art">⚡</div><div class="o-kicker">${t('KIRILMA ANI')}</div><h2>${t('Hayatını değiştiren gün')}</h2>
        <p class="o-soft">${t('Hangisi senin hikâyene daha yakın?')}</p>
        <div class="o-opts">${this.top(4).map((k) => `<button data-break="${k}"><span>${ORIGINS[k].breakEmoji}</span>${ORIGINS[k].breakText}</button>`).join('')}</div>`;
      return;
    }
    const o = ORIGINS[st.origin];
    bg(o.bg);
    body.innerHTML = `<div class="o-art">${o.emoji}</div><div class="o-kicker">${t('KASABAYA HOŞ GELDİN')}</div><h2>${o.name}</h2>
      <p>${o.story.replaceAll('{ad}', name)}</p>
      <div class="o-perk"><b>${t('BAŞLANGIÇ')}</b>${o.perk}</div>
      <div class="o-perk"><b>${t('İLERİDE')}</b>${o.later}</div>
      <div class="o-row">${st.rerolled ? '' : `<button data-again>↺ ${t('Başka bir hayat')}</button>`}<button class="main" data-done>${t('Bu benim hikâyem')} ›</button></div>`;
  }

  onClick(e) {
    const b = e.target.closest('button');
    if (!b) return;
    const { st } = this;
    this.game.audio?.play('click');
    if (b.dataset.gender) {
      st.name = document.getElementById('origin-name')?.value.trim().slice(0, 18) ?? st.name;
      st.gender = b.dataset.gender;
      return this.render();
    }
    if (b.dataset.next !== undefined) {
      if (STEPS[st.step] === 'name') st.name = document.getElementById('origin-name').value.trim().slice(0, 18);
      st.step++;
    } else if (b.dataset.pick !== undefined) {
      const d = STEPS[st.step] === 'child' ? CHILD : YOUTH;
      this.add(d.o[+b.dataset.pick][2]);
      st.step++;
    } else if (b.dataset.break) {
      st.origin = b.dataset.break;
      st.step++;
    } else if (b.dataset.again !== undefined) {
      Object.assign(st, { step: 1, family: null, score: {}, origin: null, rerolled: true });
    } else if (b.dataset.done !== undefined) {
      return this.finish();
    }
    this.render();
  }

  /** Atla: rastgele aile ve uygun bir hikâye, doğrudan varış ekranı. */
  skip() {
    const { st } = this;
    if (STEPS[st.step] === 'name') st.name = document.getElementById('origin-name')?.value.trim().slice(0, 18) ?? st.name;
    st.family = FAMILIES[Math.floor(Math.random() * FAMILIES.length)];
    st.score = {};
    this.add(st.family.s);
    const opts = this.top(3);
    st.origin = opts[Math.floor(Math.random() * opts.length)];
    st.step = STEPS.length - 1;
    this.render();
  }

  finish() {
    const g = this.game;
    const { st } = this;
    g.origin = st.origin;
    g.originFamily = st.family?.id ?? null;
    g.playerName = st.name;
    // Cinsiyet: karakter editörü bununla açılır (eş adayları da buna göre)
    if ((g.avatar?.gender ?? 'm') !== st.gender) g.avatar = { ...(g.avatar ?? {}), gender: st.gender, model: st.gender === 'f' ? 'Rogue' : 'Barbarian', hairStyle: 'short' };
    const add = ORIGINS[st.origin].fx.money ?? 0;
    if (add) {
      g.money += add;
      g.hud.setMoney(g.money);
    }
    this.el.classList.add('hidden');
    g.save();
    this.onDone?.(st.origin);
  }
}

/** Başlangıç etkisi çarpanı ya da eki (yoksa 1). */
export function originFx(game, key) {
  return ORIGINS[game.origin]?.fx[key] ?? 1;
}
