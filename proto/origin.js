// Dönem 0 · Başlangıç hikâyesi (prototip)
// Doğum ve aile rastgele gelir; çocukluk, gençlik ve kırılma anında yapılan 3 seçim puan toplar,
// en yüksek puanlı senaryo oyuncunun hikâyesi olur. Oyuncu listeyi görmez.

const ORIGINS = {
  bakkal: {
    emoji: '🧓', name: 'Bakkalın Torunu', not: ['yurt'],
    breakEmoji: '🕯️', breakText: 'Dedeni kaybettin. Bakkalın kepengi ilk kez bir salı sabahı açılmadı.',
    story: '{ad}, dedenin bakkalının anahtarı hâlâ cebinde. Kasabalılar dükkânın önünden geçerken başlarını eğiyor. Kepengi yeniden kaldırmaya karar verdin: önce küçük bir market, sonra kim bilir…',
    perk: 'Müşteri memnuniyeti daha hızlı artar (+%10).',
    later: 'Dedenin müdavimi Fatma Teyze seni hiç unutmayacak.',
    bg: 'linear-gradient(180deg, #f6c98a, #fff1dc)',
  },
  koy: {
    emoji: '🚜', name: 'Köyden Gelen', not: ['yurt', 'gurbet'],
    breakEmoji: '🌾', breakText: 'Kuraklık yılı geldi. Tüccar köyün bütün ürününü yarı fiyata istedi; köylülerin yüzü düştü.',
    story: '{ad}, köyün domatesi de marulu da kasabada kimsenin bilmediği kadar taze. Aracı istemiyorsun: köyün ürününü kasabada sen satacaksın.',
    perk: 'Sebze tedarik maliyeti daha düşük (−%10).',
    later: 'Bir gün köyün yolunu sen yaptıracaksın; babanın traktörü hâlâ çalışıyor.',
    bg: 'linear-gradient(180deg, #b9e29a, #f3fbe9)',
  },
  muhendis: {
    emoji: '🏙️', name: 'Şehirden Kaçan Mühendis',
    breakEmoji: '🔥', breakText: 'Gece ikide, plazanın 23. katında ekrana bakarken elinin titrediğini fark ettin. Ertesi sabah istifa ettin.',
    story: '{ad}, bir tatilde gördüğün bu sakin kasabaya yerleştin. Mühendis aklınla küçük bir marketi saat gibi işletebileceğini düşünüyorsun.',
    perk: 'Çalışanlar biraz daha hızlı (+%5).',
    later: 'Eski patronun bir gün kapını çalıp seni geri isteyecek.',
    bg: 'linear-gradient(180deg, #a9c4e8, #eef4fc)',
  },
  kepenk: {
    emoji: '🔒', name: 'Kepenk Kapatanın Çocuğu', not: ['yurt', 'gurbet', 'memur'],
    breakEmoji: '🏬', breakText: 'Kasabaya dev bir Macros mağazası açıldı. Altı ay sonra babanın dükkânı kepenk kapattı.',
    story: '{ad}, babanın tezgâhını kendi ellerinle söktün. Aynı sokakta küçük bir market açıyorsun. İçinden bir söz verdin: "Bir gün Macros\'u alacağım."',
    perk: 'Daha az parayla başlarsın ama tecrübe daha hızlı gelir (+%10).',
    later: 'Macros\'la hesabın bitmedi: intikam mı, barış mı, Baron döneminde göreceğiz.',
    bg: 'linear-gradient(180deg, #d9b3a0, #faeee8)',
  },
  burslu: {
    emoji: '📚', name: 'Burslu Çocuk',
    breakEmoji: '🎓', breakText: 'Mezuniyet günü vakfın yaşlı kurucusu elini sıktı: "Bu kasabaya bir şey bırak, evlat."',
    story: '{ad}, seni okutan kasabaya borcunu ödemek için geldin. Cebinde az para, kafanda büyük bir fikir: herkesin uğradığı bir market.',
    perk: 'Kasabalılar sana baştan güvenir: memnuniyet ve halk desteği bonusu.',
    later: 'Yıllar sonra sen de birilerini okutacak mısın? Miras döneminde karar senin.',
    bg: 'linear-gradient(180deg, #c7b8f0, #f4f0ff)',
  },
  pazarci: {
    emoji: '📣', name: 'Pazarcının Çocuğu',
    breakEmoji: '🚧', breakText: 'Belediye semt pazarını kaldırdı. Tezgâhlar bir gecede söküldü.',
    story: '{ad}, pazarın müşterileri seni sesinden tanır. Onları kapalı bir dükkâna taşıyacaksın: "Gel abla gel, en tazesi bizde!"',
    perk: 'Kasa ve satış biraz daha hızlı (+%5).',
    later: 'Pazar esnafı seçim günü arkanda olacak.',
    bg: 'linear-gradient(180deg, #ffb08a, #fff0e8)',
  },
  futbolcu: {
    emoji: '⚽', name: 'Yarım Kalan Futbolcu',
    breakEmoji: '🩼', breakText: 'Kupa maçında dizin bir daha düzelmemek üzere kırıldı. Tribün adını bağırıyordu.',
    story: '{ad}, stadyumun iki sokak ötesinde bir dükkân kiraladın. Maç günleri taraftar sana uğrayacak; belki bir gün kulübe başka bir kapıdan döneceksin.',
    perk: 'Maç günleri ek müşteri gelir.',
    later: 'Kasaba Spor seni hatırlıyor: sponsor, yönetici, belki başkan.',
    bg: 'linear-gradient(180deg, #9fdcb6, #ecfbf1)',
  },
  gurbet: {
    emoji: '✈️', name: 'Gurbetten Dönen',
    breakEmoji: '🧳', breakText: 'Yıllarca yurt dışında çalıştın. Bir akşam pencereden bakarken "Artık dönme vakti" dedin.',
    story: '{ad}, yıllarca biriktirdiğin parayla kasabada bir iş kuracaksın. İki dil biliyorsun, iki dünyanın en iyisini rafına koymak istiyorsun.',
    perk: 'Biraz daha fazla başlangıç parası.',
    later: 'Yurt dışındaki akraban ithal ürün ve yatırım fırsatlarıyla geri dönecek.',
    bg: 'linear-gradient(180deg, #9ed4ee, #eef9ff)',
  },
  ogretmen: {
    emoji: '🍎', name: 'Atanan Öğretmen',
    breakEmoji: '📮', breakText: 'Atama yazın geldi: hiç adını duymadığın bir kasaba. İlk hafta okulun kantini kapandı, işletecek kimse yoktu.',
    story: '{ad}, kantini sen devraldın; öğrenciler, veliler, öğretmenler… Kantin büyüdü, sokağa taştı. Artık bir market zamanı.',
    perk: 'İtibar ve nüfuz daha kolay kazanılır.',
    later: 'Eski öğrencilerin bir gün seçmenin, çalışanın, rakibin olacak.',
    bg: 'linear-gradient(180deg, #f5df8c, #fffbe6)',
  },
};

// Doğum: rastgele aile (başlangıç puanı)
const FAMILIES = [
  { id: 'esnaf', emoji: '🏪', t: 'Kasabada, esnaf bir ailenin ilk çocuğu olarak doğdun.', s: { bakkal: 3, kepenk: 3, pazarci: 2, futbolcu: 2 } },
  { id: 'ciftci', emoji: '🐄', t: 'Kasabaya yarım saat uzaklıkta, çiftçi bir ailenin evinde doğdun.', s: { koy: 3, pazarci: 1 } },
  { id: 'memur', emoji: '🏢', t: 'Büyük şehirde, bir apartman dairesinde, memur bir ailede doğdun.', s: { muhendis: 3, ogretmen: 3, koy: 1 } },
  { id: 'gurbet', emoji: '🌍', t: 'Yurt dışında çalışan bir ailenin çocuğu olarak, uzak bir ülkede doğdun.', s: { gurbet: 3, muhendis: 1 } },
  { id: 'yurt', emoji: '🏠', t: 'Anneni ve babanı hiç tanımadın; kasabadaki yetiştirme yurdunda büyüdün.', s: { burslu: 3, ogretmen: 1 } },
];

const CHILD = {
  q: 'Çocukken en çok nerede vakit geçirirdin?',
  o: [
    ['🧺', 'Ailemin ya da dedemin tezgâhının arkasında', { bakkal: 2, kepenk: 2, pazarci: 1 }, { yurt: 'Yurdun yanındaki bakkalda, tezgâhın arkasında', memur: 'Dedemin kasabadaki dükkânında, yaz tatillerinde', gurbet: 'Ailemin gurbetteki küçük dükkânında' }],
    ['⚽', 'Mahallenin toprak sahasında', { futbolcu: 3 }],
    ['🌱', 'Tarlada, bahçede, hayvanların yanında', { koy: 2, pazarci: 1 }, { yurt: 'Yurdun bahçesinde, sebze tarhlarında', memur: 'Köydeki anneannemin bahçesinde', gurbet: 'Tatillerde dedemin köydeki tarlasında' }],
    ['📖', 'Kütüphanede, kitapların arasında', { burslu: 2, ogretmen: 2, muhendis: 1 }],
  ],
};
const YOUTH = {
  q: 'Gençliğin nasıl geçti?',
  o: [
    ['🗣️', 'Pazarda ve dükkânda çalışarak para kazandım', { pazarci: 2, bakkal: 1, kepenk: 1 }],
    ['🏟️', 'Kulübün altyapısında top koşturdum', { futbolcu: 2 }],
    ['✏️', 'Gece gündüz sınavlara çalıştım', { muhendis: 2, ogretmen: 2, burslu: 1 }],
    ['🌐', 'Yazları yurt dışında akrabaların yanında çalıştım', { gurbet: 3 }, { yurt: 'Yazları yurt dışında mevsimlik işlerde çalıştım', gurbet: 'Okuldan sonra ailemin yanında, gurbette çalıştım' }],
  ],
};

const STEPS = ['name', 'birth', 'child', 'youth', 'break', 'arrive'];
const st = { step: 0, name: 'Ahmet', family: null, score: {}, origin: null, rerolled: false };
const $ = (s) => document.querySelector(s);
const el = () => $('#o-body');

function add(points) {
  for (const [k, v] of Object.entries(points)) st.score[k] = (st.score[k] ?? 0) + v;
}
function top(n) {
  // Puanı yüksekten düşüğe; eşitlikte rastgele
  return Object.keys(ORIGINS).filter((k) => !st.family || !ORIGINS[k].not?.includes(st.family.id)).sort((a, b) => (st.score[b] ?? 0) - (st.score[a] ?? 0) || Math.random() - 0.5).slice(0, n);
}
function dots() {
  $('#o-dots').innerHTML = STEPS.map((_, i) => `<i class="${i <= st.step ? 'on' : ''}"></i>`).join('');
}
function debug() {
  const s = top(9).map((k) => `${k} ${st.score[k] ?? 0}`).join(' · ');
  return `<div class="o-debug">prototip · puanlar: ${s}</div>`;
}
function setBg(bg) { document.querySelector('.era0').style.setProperty('--bg', bg); }

function render() {
  dots();
  const step = STEPS[st.step];
  const body = el();
  body.style.animation = 'none';
  void body.offsetWidth;
  body.style.animation = '';
  if (step === 'name') {
    setBg('linear-gradient(180deg, #ffd9a8, #fff3e0)');
    body.innerHTML = `<div class="o-art">🌅</div><div class="o-kicker">BİR HAYAT BAŞLIYOR</div><h2>Her imparatorluk bir isimle başlar</h2>
      <p>Bu kasabada bir gün herkes senin adını bilecek. Ama önce, nereden geldiğini görelim.</p>
      <input class="o-name" id="o-name" value="${st.name}" maxlength="18" aria-label="Adın">
      <button class="o-next" data-next>Hikâyeme başla</button>`;
    return;
  }
  if (step === 'birth') {
    if (!st.family) { st.family = FAMILIES[Math.floor(Math.random() * FAMILIES.length)]; add(st.family.s); }
    setBg('linear-gradient(180deg, #ffe3ef, #fff7fb)');
    body.innerHTML = `<div class="o-art">👶${st.family.emoji}</div><div class="o-kicker">DOĞUM</div><h2>${st.name} dünyaya geldi</h2>
      <p>${st.family.t}</p><p style="opacity:.7;font-size:14.5px">Ailemizi biz seçmeyiz. Gerisini sen seçeceksin.</p>
      <button class="o-next" data-next>Büyü</button>${debug()}`;
    return;
  }
  if (step === 'child' || step === 'youth') {
    const d = step === 'child' ? CHILD : YOUTH;
    setBg(step === 'child' ? 'linear-gradient(180deg, #fff0b3, #fffbe8)' : 'linear-gradient(180deg, #cfe6ff, #f3f9ff)');
    body.innerHTML = `<div class="o-art">${step === 'child' ? '🧒' : '🧑'}</div><div class="o-kicker">${step === 'child' ? 'ÇOCUKLUK' : 'GENÇLİK'}</div><h2>${d.q}</h2>
      <div class="o-opts">${d.o.map(([e, l, , alt], i) => `<button data-pick="${i}"><span>${e}</span>${alt?.[st.family.id] ?? l}</button>`).join('')}</div>${debug()}`;
    return;
  }
  if (step === 'break') {
    // En olası 4 hikâyenin kırılma anı seçenek olarak gelir
    setBg('linear-gradient(180deg, #c9ccd6, #f1f2f6)');
    const opts = top(4);
    body.innerHTML = `<div class="o-art">⚡</div><div class="o-kicker">KIRILMA ANI</div><h2>Hayatını değiştiren gün</h2>
      <p style="font-size:14.5px;opacity:.75">Hangisi senin hikâyene daha yakın?</p>
      <div class="o-opts">${opts.map((k) => `<button data-break="${k}"><span>${ORIGINS[k].breakEmoji}</span>${ORIGINS[k].breakText}</button>`).join('')}</div>${debug()}`;
    return;
  }
  if (step === 'arrive') {
    const o = ORIGINS[st.origin];
    setBg(o.bg);
    body.innerHTML = `<div class="o-art">${o.emoji}</div><div class="o-kicker">KASABAYA HOŞ GELDİN</div><h2>${o.name}</h2>
      <p>${o.story.replaceAll('{ad}', st.name)}</p>
      <div class="o-perk"><b>BAŞLANGIÇ</b>${o.perk}</div>
      <div class="o-perk"><b>İLERİDE</b>${o.later}</div>
      <div class="o-row"><button data-again>${st.rerolled ? '↺ Baştan' : '↺ Başka bir hayat'}</button><button class="main" data-done>Bu benim hikâyem ›</button></div>`;
  }
}

el().addEventListener('click', (e) => {
  const t = e.target.closest('button');
  if (!t) return;
  if (t.dataset.next !== undefined) {
    if (STEPS[st.step] === 'name') st.name = ($('#o-name').value.trim() || 'Ahmet');
    st.step++;
  } else if (t.dataset.pick !== undefined) {
    const d = STEPS[st.step] === 'child' ? CHILD : YOUTH;
    add(d.o[+t.dataset.pick][2]);
    st.step++;
  } else if (t.dataset.break) {
    // Kırılma anı en güçlü işaret: seçilen hikâye kesinleşir
    st.origin = t.dataset.break;
    st.step++;
  } else if (t.dataset.again !== undefined) {
    Object.assign(st, { step: 1, family: null, score: {}, origin: null, rerolled: true });
  } else if (t.dataset.done !== undefined) {
    // Esnaf prototipi hikâyeyi ilk günlere yansıtır
    window.protoOrigin = { id: st.origin, name: ORIGINS[st.origin].name, emoji: ORIGINS[st.origin].emoji, ad: st.name };
    window.dispatchEvent(new Event('origin'));
    window.showEra?.('1');
    return;
  }
  render();
});
$('#o-skip').addEventListener('click', () => {
  // Atla: rastgele aile + rastgele senaryo, doğrudan varış ekranı
  st.family = FAMILIES[Math.floor(Math.random() * FAMILIES.length)];
  st.score = {};
  add(st.family.s);
  st.origin = top(3)[Math.floor(Math.random() * 3)];
  st.step = STEPS.length - 1;
  render();
});
render();

// Test için: window.originSim(n) → n rastgele oyunda hangi senaryolar çıkıyor
window.originSim = (n = 2000) => {
  const count = {};
  for (let i = 0; i < n; i++) {
    st.score = {};
    st.family = FAMILIES[Math.floor(Math.random() * FAMILIES.length)];
    add(st.family.s);
    add(CHILD.o[Math.floor(Math.random() * 4)][2]);
    add(YOUTH.o[Math.floor(Math.random() * 4)][2]);
    const opts = top(4);
    const pick = opts[Math.floor(Math.random() * opts.length)];
    count[pick] = (count[pick] ?? 0) + 1;
    if (ORIGINS[pick].not?.includes(st.family.id)) count.HATA = (count.HATA ?? 0) + 1;
  }
  Object.assign(st, { step: 0, family: null, score: {}, origin: null });
  render();
  return count;
};
