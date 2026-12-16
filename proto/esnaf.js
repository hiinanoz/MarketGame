// Dönem 1 · Esnaf (Sv.1–40) prototipi: müdavimler, veresiye defteri, Macros rakibi, dört perde,
// günde bir küçük karar, esnaf görevleri, takvim ve hava, müşteri istekleri, çalışan kişilikleri,
// başlangıç hikâyesi bağlantısı ve Sv.30–40 için üç görünüm alternatifi.
// Oyunda 3D market aynen kalır; buradaki çizim yalnız taslak.
const $ = (s) => document.querySelector(s);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const usd = (n) => `$${Math.round(n).toLocaleString('tr-TR')}`;
const toast = (h) => window.toast?.(h);

// ------------------------------------------------------------------ durum
const E = {
  day: 9, level: 12, money: 1840, rep: 64, conscience: 0,
  macros: null,            // { share } Sv.15'te gelir
  weather: null,
  view: 'normal',
  splitRoom: 0,
  actsSeen: new Set([1]),
  used: new Map(),         // karar kimliği → son gün (tekrar önleme)
  todayCard: null,
  macrosActed: false,
  originShown: false,
  log: [],
};

// ------------------------------------------------------------------ müdavimler
const REG = [
  { id: 'ayse', e: '👵', n: 'Ayşe Teyze', h: 3, pay: 0.9, trait: 'Her sabah 8\'de süt ve ekmek. Borcunu ayın 15\'inde kuruşu kuruşuna öder.', hook: 'Patron döneminde mahalle muhtarlığına aday olur; desteğin ona bağlı.', lines: ['Evladım ayran yok mu?', 'Bugün ekmekler çok güzel.', 'Macros\'a gitmem ben, burası bizim dükkân.'] },
  { id: 'riza', e: '👴', n: 'Rıza Hoca', h: 2, pay: 1, trait: 'Emekli öğretmen. Gazetesini alır, istemeden tavsiye verir.', hook: 'Gençlerin yarısı onun öğrencisi; seçimlerde sözü geçer.', lines: ['Fiyat etiketlerini büyüt, gözüm görmüyor.', 'Simit de satsan ya.', 'Bir esnaf önce güven satar.'] },
  { id: 'mert', e: '🧒', n: 'Mert', h: 2, pay: 0.45, trait: 'Lise öğrencisi. Harçlığı hep yetmez, veresiyeyi sever, geç öder.', hook: 'Sv.25\'te iş başvurusu yapar; ileride genel müdürün olabilir.', lines: ['Abi/abla yarın veririm söz!', 'Kırtasiye de olsa süper olur.', 'Macros\'ta enerji içeceği ucuzmuş…'] },
  { id: 'kamil', e: '👷', n: 'Kamil Usta', h: 1, pay: 0.55, trait: 'İnşaatçı. Toplu alır, "ay sonu" der ve unutur.', hook: 'İnşaat şirketin kurulunca ilk ustabaşın olur.', lines: ['Yaz deftere, ay sonu hallederiz.', 'Rafın vidası gevşemiş, bakarım.', 'Çimento da satsan ya!'] },
  { id: 'selin', e: '👩‍⚕️', n: 'Hemşire Selin', h: 2, pay: 0.95, trait: 'Gece vardiyasından çıkınca gelir. Kapalı bulursa üzülür.', hook: 'Miras döneminde doktorun; sağlık kartlarında seni uyarır.', lines: ['Gece açık olsanız keşke.', 'Meyve çok taze, sağ ol.'] },
  { id: 'hasan', e: '🧑‍🌾', n: 'Hasan Ağa', h: 1, pay: 0.8, trait: 'Köylü. Kendi domatesini sana satmak istiyor.', hook: 'Sv.22\'deki çiftliğin sahibi; aranız iyiyse ucuza devreder.', lines: ['Benim domates bunlardan iyi.', 'Toptancı bizi eziyor be evladım.'] },
  { id: 'gulsum', e: '💁‍♀️', n: 'Gülsüm Hanım', h: 2, pay: 0.85, trait: 'Mahallenin haber merkezi. Memnunsa herkese söyler, değilse daha çok.', hook: 'Memnuniyeti müşteri sayısını ±%5 etkiler.', lines: ['Duydun mu, Macros geliyormuş!', 'Kasiyer kız çok tatlı.', 'Kuyruk uzundu bugün, söyleyeyim.'] },
  { id: 'yeni', e: '🕶️', n: 'Yeni yüz', h: 0, pay: 1, secret: true, trait: 'Her gün rafları inceleyip not alıyor, hiçbir şey almıyor…', hook: 'Sv.15\'te kim olduğu ortaya çıkar.', lines: ['…', '(not defterine bir şey yazdı)'] },
];
const reg = (id) => REG.find((r) => r.id === id);
const hearts = (n) => '♥'.repeat(clamp(n, 0, 5)) + '♡'.repeat(5 - clamp(n, 0, 5));

// ------------------------------------------------------------------ veresiye defteri
const LEDGER = [
  { id: 'ayse', amt: 34, days: 3 },
  { id: 'mert', amt: 18, days: 9 },
  { id: 'kamil', amt: 120, days: 17 },
];
const ledgerTotal = () => LEDGER.reduce((a, l) => a + l.amt, 0);
E.creditOpen = true;

// ------------------------------------------------------------------ takvim ve hava
const WEATHER = [
  { e: '☀️', n: 'Güneşli', fx: 'normal gün', cust: 1 },
  { e: '🌧️', n: 'Yağmurlu', fx: 'müşteri −%15 · şemsiye satılır', cust: 0.85 },
  { e: '❄️', n: 'Karlı', fx: 'müşteri −%30 · sepet +%40', cust: 0.95 },
  { e: '🌡️', n: 'Çok sıcak', fx: 'soğuk içecek ×2', cust: 1.05 },
];
const CALENDAR = { 12: { e: '🎒', n: 'Okul açılışı', fx: 'kırtasiye ve atıştırmalık ×2', cust: 1.1 }, 18: { e: '🌙', n: 'Bayram arifesi', fx: 'şeker ve çikolata ×3', cust: 1.3 }, 26: { e: '🎪', n: 'Kasaba panayırı', fx: 'ziyaretçi +%25', cust: 1.25 }, 33: { e: '🌙', n: 'Bayram arifesi', fx: 'şeker ve çikolata ×3', cust: 1.3 } };
function rollWeather() {
  E.weather = CALENDAR[E.day] ? { ...CALENDAR[E.day], special: true } : pick(Math.random() < 0.55 ? [WEATHER[0]] : WEATHER);
}

// ------------------------------------------------------------------ müşteri istekleri
const REQUESTS = [
  { p: '🥛 Ayran', n: 2, by: ['ayse', 'riza'] },
  { p: '🥯 Simit', n: 1, by: ['riza'] },
  { p: '✏️ Kırtasiye', n: 1, by: ['mert'] },
  { p: '🌙 Gece açık kasa', n: 0, by: [] },
];
const NEED = 3;

// ------------------------------------------------------------------ kadro
const STAFF = [
  { e: '👩', n: 'Zeynep', role: 'Kasiyer', trait: '😊 Güler yüzlü: kuyruktakiler daha sabırlı', s: 3, star: true },
  { e: '🧑‍🔧', n: 'Cem', role: 'Depocu', trait: '⚡ Hızlı ama dalgın: arada yanlış rafa koyar', s: 2 },
  { e: '🧔', n: 'Burak', role: 'Raf görevlisi', trait: '🐢 Yavaş ama hatasız', s: 1 },
];

// ------------------------------------------------------------------ perdeler
const ACTS = [
  { n: 1, name: 'Bakkal', from: 1, to: 10, emoji: '🏪', goals: ['İlk çalışanı al', 'İkinci kasayı aç', '5 müdavimle tanış'],
    scene: { kicker: 'KASABA GAZETESİ', head: 'Çarşıdaki küçük bakkal büyüyor', quote: ['ayse', '"Kırk yıldır buradayım, böyle güler yüzlü esnaf görmedim."'], open: ['🛒 Perde 2 · Market', '🏬 2. salon ve depo', '📣 Kampanyalar'] } },
  { n: 2, name: 'Market', from: 11, to: 20, emoji: '🛒', goals: ['2. salonu aç', 'İlk kampanyayı yap', 'Macros\'a karşı payın %55 üstünde kalsın'],
    scene: { kicker: 'KASABA GAZETESİ', head: 'Macros geldi ama mahalle marketinden vazgeçmedi', quote: ['riza', '"Bir esnaf önce güven satar. Bu çocuk bunu anlamış."'], open: ['🏬 Perde 3 · Süpermarket', '📦 Online sipariş', '🅿️ Otopark'] } },
  { n: 3, name: 'Süpermarket', from: 21, to: 30, emoji: '🏬', goals: ['Online siparişi başlat', 'Otoparkı aç', 'Mert\'i işe al'],
    scene: { kicker: 'KASABA GAZETESİ', head: 'Kasabanın en kalabalık adresi: o market', quote: ['gulsum', '"Ben söylemiştim! Herkese söylemiştim!"'], open: ['🏢 Perde 4 · Zincirin eşiği', '🧑‍💼 Genel müdür', '🏪 İlk şube'] } },
  { n: 4, name: 'Zincirin eşiği', from: 31, to: 40, emoji: '🏢', goals: ['Genel müdür ata', 'İlk şubeyi aç', 'Macros\'u kasabada geç'],
    scene: null },
];
const actOf = (lv) => ACTS.find((a) => lv >= a.from && lv <= a.to) ?? ACTS[3];

// ------------------------------------------------------------------ esnaf görevleri (günlük)
const QUESTS = [
  { t: 'Ayşe Teyze\'ye sabah servisini kaçırma', who: 'ayse' },
  { t: 'Veresiyeden $50 tahsil et' },
  { t: 'Öğlen yoğunluğunda kampanya başlat', min: 11 },
  { t: 'Gün boyu boş raf kalmasın' },
  { t: 'Hasan Ağa\'dan domates al', who: 'hasan', min: 8 },
  { t: 'Macros\'tan bir müşteriyi geri kazan', macros: true },
  { t: 'Gülsüm Hanım\'ı memnun gönder', who: 'gulsum' },
  { t: 'Kasada 1 dakikadan uzun kuyruk olmasın' },
  { t: 'Online siparişte 10 paket gönder', min: 25 },
];
let quests = [];
function rollQuests() {
  const pool = QUESTS.filter((q) => (q.min ?? 0) <= E.level && (!q.macros || E.macros));
  quests = [...pool].sort(() => Math.random() - 0.5).slice(0, 3).map((q) => ({ ...q, done: false, gem: pick([1, 1, 2]) }));
}

// ------------------------------------------------------------------ günün kararı (seviyeye göre, tekrar etmez)
const CARDS = [
  { id: 'mert_credit', min: 1, who: 'mert', t: 'Harçlık yetmedi', p: 'Mert kasada cebini karıştırıyor: "Abi/abla 6 dolar eksik, yarın getiririm?"', o: [
    ['Deftere yaz', 'veresiye +$6', (g) => { addDebt('mert', 6); heart('mert', 1); return 'Mert sevinçle çıktı. Defterde bir satır daha.'; }],
    ['Bu seferlik hediye', '−$6', (g) => { g.money -= 6; heart('mert', 2); g.conscience += 1; return 'Mert bunu unutmayacak.'; }],
    ['Olmaz', '', () => { heart('mert', -1); return 'Mert ürünleri geri bıraktı.'; }],
  ] },
  { id: 'expiry', min: 4, t: 'Son kullanma tarihi yakın', p: 'Toptancı, SKT\'sine 3 gün kalmış 40 yoğurdu yarı fiyata veriyor.', o: [
    ['Al, indirim rafına koy', '+$60 kâr · şikâyet riski', (g) => { g.money += 60; if (Math.random() < 0.3) { heart('gulsum', -1); return 'Gülsüm Hanım bozuk bir tane buldu. Bütün mahalle duydu.'; } return 'Yarım saatte bitti.'; }],
    ['Al, aşevine bağışla', '−$40', (g) => { g.money -= 40; g.conscience += 2; g.rep += 3; return 'Aşevi teşekkür mektubu yolladı; vitrine astın.'; }],
    ['Alma', '', () => 'Toptancı omuz silkti.'],
  ] },
  { id: 'rain', min: 1, weather: '🌧️', t: 'Yağmur bastırdı', p: 'Dışarıda sağanak var. Yoldan geçenler saçak altına sığınıyor.', o: [
    ['Kapıya şemsiye standı', '−$40 · satış +', (g) => { g.money += 80; return '22 şemsiye sattın; ıslananlar içeri girdi.'; }],
    ['Sığınanlara sıcak çay', '−$15', (g) => { g.money -= 15; REG.forEach((r) => !r.secret && heart(r.id, 0.5)); g.rep += 4; return 'Mahalle bunu konuşuyor.'; }],
    ['Bir şey yapma', '', () => 'Yağmur dindi, sokak boşaldı.'],
  ] },
  { id: 'thief', min: 5, t: 'Küçük hırsız', p: 'Sekiz yaşında bir çocuk cebine iki çikolata koyarken yakalandı. Ağlıyor.', o: [
    ['Velisini ara', '', (g) => { g.rep += 1; return 'Annesi utanarak parasını ödedi, özür diledi.'; }],
    ['Raf silsin, ödeşelim', '', (g) => { g.conscience += 1; heart('riza', 1); return 'Rıza Hoca gördü: "Ceza değil ders verdin."'; }],
    ['Polise haber ver', '', (g) => { g.rep -= 4; heart('gulsum', -1); return 'Mahalle bunu sert buldu.'; }],
  ] },
  { id: 'hasan_tomato', min: 7, who: 'hasan', t: 'Köyün domatesi', p: 'Hasan Ağa bir kamyonet domatesle kapıda: "Toptancıdan iyi, fiyat da senin dediğin."', o: [
    ['Al, "yerel ürün" etiketiyle', '−$90 · Macros\'a karşı +', (g) => { g.money -= 90; heart('hasan', 2); g.share(2); return 'Raf bir günde boşaldı. Hasan Ağa her hafta gelmek istiyor.'; }],
    ['Pazarlık et', '−$60', (g) => { g.money -= 60; heart('hasan', -1); return 'Aldın ama Hasan Ağa biraz kırgın.'; }],
    ['Reddet', '', () => { heart('hasan', -1); return 'Hasan Ağa domatesleri Macros\'a götürdü.'; }],
  ] },
  { id: 'kamil_debt', min: 9, who: 'kamil', t: 'Kamil Usta\'nın borcu', p: 'Kamil Usta\'nın defterde 17 gündür borcu var. Bugün yine toplu alışverişe geldi.', o: [
    ['Kibarca hatırlat', '', (g) => { if (Math.random() < 0.6) { payDebt('kamil', 60); return 'Yarısını hemen ödedi: "Kusura bakma, unutmuşum."'; } heart('kamil', -1); return 'Bozuldu: "Kaçmıyoruz ya!"'; }],
    ['Borca karşılık raf montajı', 'borç −$120', (g) => { payDebt('kamil', 999); heart('kamil', 1); return 'Kamil Usta yeni rafları bedavaya kurdu.'; }],
    ['Borcu sil', '−$120', (g) => { clearDebt('kamil'); heart('kamil', 3); g.conscience += 2; return 'Kamil Usta\'nın gözleri doldu. Bunu unutmayacak.'; }],
  ] },
  { id: 'gulsum_queue', min: 12, who: 'gulsum', t: 'Gülsüm Hanım kuyrukta', p: 'Gülsüm Hanım 4 dakikadır kasada bekliyor ve yüksek sesle söyleniyor.', o: [
    ['Kendin kasaya geç', '', (g) => { heart('gulsum', 1); return '"Patron kendisi geldi!" Bütün mahalle duyacak.'; }],
    ['Özür dile, küçük ikram', '−$5', (g) => { g.money -= 5; heart('gulsum', 1); return 'Bir paket bisküvi her şeyi çözdü.'; }],
    ['Görmezden gel', '', (g) => { heart('gulsum', -2); g.rep -= 3; return 'Akşama kadar 30 kişiye anlattı.'; }],
  ] },
  { id: 'macros_supplier', min: 16, macros: true, t: 'Macros toptancına göz dikti', p: 'Toptancın fısıldıyor: "Macros bütün sütü alacakmış, sana kalmayabilir."', o: [
    ['Sadakat sözleşmesi imzala', '−$300', (g) => { g.money -= 300; return 'Süt bir yıl garantide.'; }],
    ['Hasan Ağa\'nın köyünden al', '', (g) => reg('hasan').h >= 3 ? (g.share(2), 'Köy sütü raflarda; "yerel" etiketi tuttu.') : (g.share(-2), 'Hasan Ağa yardım etmedi; iki gün süt yoktu.')],
    ['Bırak, görürüz', 'stok krizi riski', (g) => { g.share(-3); return 'Bir hafta süt rafı boş kaldı. Müşteriler Macros\'a gitti.'; }],
  ] },
  { id: 'macros_poach', min: 18, macros: true, t: 'Kasiyerine teklif', p: 'Macros, kasiyerin Zeynep\'e iki katı maaş teklif etmiş. Zeynep kararsız.', o: [
    ['Maaşını artır', '−$25/gün', (g) => { STAFF[0].s = 3; return 'Zeynep kaldı: "Burası ailem gibi."'; }],
    ['Gitsin, Mert\'i al', '', (g) => { STAFF[0] = { e: '🧒', n: 'Mert', role: 'Kasiyer', trait: '🌱 Acemi ama hevesli', s: 1, star: true }; heart('mert', 2); g.share(-1); return 'Mert ilk günü üç kez para üstünü yanlış verdi ama gülümsedi.'; }],
    ['Gitsin', '', (g) => { STAFF.shift(); g.share(-2); return 'Zeynep gitti, müdavimlerin bir kısmı da onunla.'; }],
  ] },
  { id: 'school', min: 12, weather: '🎒', t: 'Okullar açılıyor', p: 'Yarın okullar açılıyor. Veliler kırtasiye için şehre gitmek zorunda.', o: [
    ['Bir haftalık kırtasiye köşesi', '−$200 · +$450', (g) => { g.money += 250; heart('mert', 1); return 'Defterler bir günde bitti.'; }],
    ['Velilere indirim kartı', '', (g) => { g.rep += 5; return 'Okul önünde adın konuşuluyor.'; }],
  ] },
  { id: 'bayram', min: 1, weather: '🌙', t: 'Bayram arifesi', p: 'Yarın bayram. Şeker ve çikolata talebi patlayacak.', o: [
    ['Bol stok yap', '−$300 · +$700', (g) => { g.money += 400; return 'Kasalar akşama kadar boşalmadı.'; }],
    ['Kapıda bayram ikramı', '−$60', (g) => { g.money -= 60; g.rep += 6; REG.forEach((r) => !r.secret && heart(r.id, 0.5)); return 'Çocuklar kuyruk oldu; veliler de içeri girdi.'; }],
  ] },
  { id: 'loan', min: 22, t: 'Bankadan kredi teklifi', p: 'Banka müdürü yeni salon için kredi öneriyor: "Faizi şimdilik düşük."', o: [
    ['Kredi çek, hemen büyü', '+$5.000 · günlük faiz', (g) => { g.money += 5000; return 'Salon yarın açılıyor. Faiz her akşam kasadan çıkacak.'; }],
    ['Kendi kazancımla büyürüm', '', (g) => { g.conscience += 0; return 'Yavaş ama borçsuz.'; }],
  ] },
  { id: 'mert_job', min: 25, who: 'mert', t: 'Mert iş istiyor', p: 'Mert liseyi bitirdi. Elinde özgeçmişi, kapıda bekliyor.', o: [
    ['İşe al', '', (g) => { STAFF.push({ e: '🧒', n: 'Mert', role: 'Raf görevlisi', trait: '🌱 Acemi ama hevesli: hızla öğrenir', s: 1, star: true }); heart('mert', 2); return 'Mert\'in yıldızı parlıyor. Bir gün senin yerini yönetebilir.'; }],
    ['Üniversiteye gitmesini öner', '', (g) => { heart('mert', 1); heart('riza', 1); g.conscience += 1; return 'Mert okumaya gitti. Rıza Hoca gururlu.'; }],
  ] },
  { id: 'gm_offer', min: 32, t: 'Genel müdür adayı', p: 'Rıza Hoca\'nın eski öğrencisi, işletme mezunu Ece kapıda: "Marketinizi ben yönetebilirim."', o: [
    ['Deneme süresiyle al', '', () => 'Ece ilk haftada kasaları yeniden düzenledi.'],
    ['Zeynep\'i terfi ettir', '', () => { STAFF[0].role = 'Market müdürü'; return 'Zeynep\'in yıldızı parladı.'; }],
  ] },
];
const pickCard = () => {
  const ok = CARDS.filter((c) => c.min <= E.level && (!c.macros || E.macros) && (!c.weather || c.weather === E.weather?.e) && !(E.used.has(c.id) && E.day - E.used.get(c.id) < 20));
  const fit = ok.filter((c) => c.weather); // takvime bağlı kart önce
  return fit.length ? fit[0] : ok.length ? pick(ok) : null;
};

// ------------------------------------------------------------------ yardımcılar
function heart(id, n) { const r = reg(id); if (r) r.h = clamp(r.h + n, 0, 5); }
function addDebt(id, n) { const l = LEDGER.find((x) => x.id === id); if (l) l.amt += n; else LEDGER.push({ id, amt: n, days: 0 }); }
function payDebt(id, n) { const l = LEDGER.find((x) => x.id === id); if (!l) return 0; const p = Math.min(n, l.amt); l.amt -= p; E.money += p; if (!l.amt) LEDGER.splice(LEDGER.indexOf(l), 1); return p; }
function clearDebt(id) { const i = LEDGER.findIndex((x) => x.id === id); if (i >= 0) LEDGER.splice(i, 1); }
E.share = (n) => { if (E.macros) E.macros.share = clamp(E.macros.share + n, 10, 90); };

// ------------------------------------------------------------------ üst kısım
function renderTop() {
  $('#e1-money').textContent = usd(E.money);
  $('#e1-day').textContent = `Gün ${E.day} · ${E.weather.e} ${E.weather.n}`;
  $('#e1-lv').textContent = `Sv.${E.level}`;
  const a = actOf(E.level);
  const pct = ((E.level - a.from) / (a.to - a.from + 1)) * 100;
  $('#e1-act').innerHTML = `<b>${a.emoji} Perde ${a.n} · ${a.name}</b><span>Sv.${a.from}–${a.to}</span><div class="e1-pbar"><i style="width:${pct}%"></i></div>`;
  $('#e1-weather').innerHTML = `${E.weather.e} <b>${E.weather.n}</b><small>${E.weather.fx}</small>`;
  $('#e1-weather').classList.toggle('special', !!E.weather.special);
  $('#e1-rival').innerHTML = E.macros ? `<b>🏪 Macros</b><div class="e1-share"><i style="width:${E.macros.share}%"></i></div><small>Sen %${E.macros.share} · Macros %${100 - E.macros.share}</small>` : '';
  $('#e1-rival').classList.toggle('hidden', !E.macros);
  $('#e1-vbadge').textContent = LEDGER.length ? usd(ledgerTotal()) : '';
  const left = quests.filter((q) => !q.done).length;
  $('#e1-gbadge').textContent = left || '';
}

// ------------------------------------------------------------------ alt sayfalar
const SHEETS = {
  veresiye() {
    const rows = LEDGER.map((l) => { const r = reg(l.id); const late = l.days > 14; return `<div class="e1-led ${late ? 'late' : ''}"><span class="e">${r.e}</span><div><b>${r.n}</b><small>${l.days} gündür · ${r.pay > 0.8 ? 'düzenli öder' : r.pay > 0.5 ? 'gecikir' : 'çok gecikir'}</small></div><b class="amt">${usd(l.amt)}</b>
      <div class="e1-ledbtn"><button data-a="remind:${l.id}">Hatırlat</button><button data-a="forgive:${l.id}">Sil</button></div></div>`; }).join('') || '<p class="e1-empty">Defter temiz. Kimsenin borcu yok.</p>';
    return `<h3>📒 Veresiye defteri</h3><p class="e1-note">Müdavimler veresiye ister. Her açık hesap sadakat getirir ama para kasada değil defterde durur. Tahsil etmek ilişkiyi, silmek kasayı yorar.</p>
      <div class="e1-ledtot"><span>Toplam alacak</span><b>${usd(ledgerTotal())}</b></div>${rows}
      <label class="e1-switch"><input type="checkbox" data-a="credit" ${E.creditOpen ? 'checked' : ''}> Veresiye açık <small>kapatırsan müdavimler biraz kırılır, para hemen kasaya girer</small></label>`;
  },
  people() {
    return `<h3>👥 Müdavimler</h3><p class="e1-note">Kasabanın tanıdık yüzleri. Marketin içinde başlarında simgeyle görünürler. Aynı kişiler sonraki dönemlerde seçmen, çalışan, taraftar ya da rakip olarak geri döner.</p>
      ${REG.map((r) => `<div class="e1-reg ${r.secret && E.macros ? 'reveal' : ''}"><span class="e">${r.secret && E.macros ? '🕵️' : r.e}</span><div><b>${r.secret && E.macros ? 'Emre · Macros pazar araştırmacısı' : r.n}</b> <span class="hearts">${r.secret ? '' : hearts(r.h)}</span><small>${r.secret && E.macros ? 'Haftalardır fiyatlarını kopyalıyordu. Artık açıkça rakibin.' : r.trait}</small><small class="hook">🔮 ${r.hook}</small></div></div>`).join('')}
      <h3 style="margin-top:14px">📝 İstek defteri</h3><p class="e1-note">"Burada … yok mu?" diyen müşteriler. ${NEED} istek birikince ürün açılır.</p>
      ${REQUESTS.map((q) => `<div class="e1-req ${q.n >= NEED ? 'ok' : ''}"><b>${q.p}</b><div class="e1-reqbar"><i style="width:${Math.min(100, (q.n / NEED) * 100)}%"></i></div><small>${q.n >= NEED ? '✅ açıldı' : `${q.n}/${NEED} · ${q.by.map((id) => reg(id).e).join(' ')}`}</small></div>`).join('')}`;
  },
  rival() {
    if (!E.macros) return `<h3>🏪 Rakip</h3><p class="e1-note">Kasabada şimdilik rakibin yok. Ama kasabanın öbür ucunda boş bir arsaya inşaat çiti çekildi… (Sv.15)</p><button class="btn" data-a="jump:15">⏩ Sv.15'e atla (deneme)</button>`;
    const s = E.macros.share;
    const goal = actOf(E.level).n >= 4 ? 'Perde 4 hedefi: Macros\'u kasabada geç (%60+)' : 'Hedef: payın %55 üstünde kalsın';
    return `<h3>🏪 Macros Market</h3><p class="e1-note">Ülke çapında zincir. Fiyatları ucuz, ama kimseyi adıyla tanımıyor. Kasabanın öbür ucunda.</p>
      <div class="e1-duel"><div><span>🛒</span><b>Sen</b><big>%${s}</big></div><div class="vs">vs</div><div><span>🏪</span><b>Macros</b><big>%${100 - s}</big></div></div>
      <div class="e1-share big"><i style="width:${s}%"></i></div><p class="e1-note">${goal}</p>
      <h4>Bugünkü hamlen ${E.macrosActed ? '<small>(yapıldı)</small>' : ''}</h4>
      <div class="e1-acts">
        <button data-a="m:price" ${E.macrosActed ? 'disabled' : ''}>🏷️<b>Fiyat eşitle</b><small>bugün kâr −%8 · pay +3</small></button>
        <button data-a="m:card" ${E.macrosActed ? 'disabled' : ''}>💳<b>Sadakat kartı</b><small>−$150 · müdavim ♥ · pay +2</small></button>
        <button data-a="m:local" ${E.macrosActed ? 'disabled' : ''}>🧺<b>Yerel ürün haftası</b><small>Hasan Ağa ♥3+ ise pay +4</small></button>
      </div>
      <p class="e1-note">Macros da hamle yapar: fiyat kırar, toptancını ister, çalışanına teklif yapar. Bunlar günün kararı olarak gelir.</p>`;
  },
  goals() {
    return `<h3>🎯 Bugünün görevleri</h3><p class="e1-note">Yalnız esnaf işleri. Holding patronuna "kasadan para topla" görevi gelmez; her dönemin kendi görev havuzu var.</p>
      ${quests.map((q, i) => `<button class="e1-quest ${q.done ? 'done' : ''}" data-a="quest:${i}"><span>${q.done ? '✅' : '⬜'}</span><b>${q.t}</b><small>💎${q.gem}</small></button>`).join('')}
      <p class="e1-note">(denemede göreve dokununca tamamlanır)</p>`;
  },
  staff() {
    return `<h3>👷 Kadro</h3><p class="e1-note">Her çalışanın adı ve bir özelliği var. ⭐ yıldızlı çalışan ileride market müdürü ya da genel müdür olabilir.</p>
      ${STAFF.map((s) => `<div class="e1-reg"><span class="e">${s.e}</span><div><b>${s.n}</b> <small style="display:inline">${s.role}</small> ${s.star ? '<span class="star">⭐ yıldız</span>' : ''}<small>${s.trait}</small><small>${'★'.repeat(s.s)}${'☆'.repeat(3 - s.s)} tecrübe</small></div></div>`).join('')}`;
  },
  story() {
    const o = window.protoOrigin;
    return `<h3>📜 Hikâye</h3>
      <div class="e1-origin">${o ? `${o.emoji} <b>${o.ad} · ${o.name}</b><small>Başlangıç hikâyen ilk günlere yansıdı.</small>` : '🌱 <b>Başlangıç hikâyesi seçilmedi</b><small>"0 · Başlangıç" ekranından geçince burada görünür.</small>'}</div>
      ${ACTS.map((a) => { const st = E.level > a.to ? 'past' : E.level >= a.from ? 'now' : 'next'; return `<div class="e1-actc ${st}"><div class="h"><span>${a.emoji}</span><b>Perde ${a.n} · ${a.name}</b><small>Sv.${a.from}–${a.to}</small></div>
        ${st === 'next' ? '<small class="lock">🔒 Henüz değil</small>' : `<ul>${a.goals.map((g, i) => `<li class="${st === 'past' || (st === 'now' && i < Math.floor(((E.level - a.from) / 10) * 3 + 0.5)) ? 'ok' : ''}">${g}</li>`).join('')}</ul>`}</div>`; }).join('')}
      <div class="row" style="margin-top:8px"><button class="btn" data-a="jump:+5">⏩ Sv +5 (deneme)</button><button class="btn" data-a="scene:${actOf(E.level).n}">▶ Perde sahnesi</button></div>`;
  },
};
let sheetOpen = null;
function openSheet(k) {
  sheetOpen = k;
  $('#e1-sheet-body').innerHTML = SHEETS[k]();
  $('#e1-sheet').classList.remove('hidden');
  document.querySelectorAll('#e1-bar button').forEach((b) => b.classList.toggle('on', b.dataset.sheet === k));
}
function closeSheet() { sheetOpen = null; $('#e1-sheet').classList.add('hidden'); document.querySelectorAll('#e1-bar button').forEach((b) => b.classList.remove('on')); }
const refresh = () => { renderTop(); if (sheetOpen) $('#e1-sheet-body').innerHTML = SHEETS[sheetOpen](); };

$('#e1-bar').addEventListener('click', (e) => { const b = e.target.closest('[data-sheet]'); if (b) sheetOpen === b.dataset.sheet ? closeSheet() : openSheet(b.dataset.sheet); });
$('#e1-close').addEventListener('click', closeSheet);
$('#e1-sheet').addEventListener('click', (e) => {
  if (e.target.id === 'e1-sheet') return closeSheet();
  const b = e.target.closest('[data-a]');
  if (!b || b.disabled) return;
  const [a, v] = b.dataset.a.split(':');
  if (a === 'remind') {
    const r = reg(v);
    if (Math.random() < r.pay) { const p = payDebt(v, 999); toast(`${r.e} ${r.n} ${usd(p)} ödedi`); } else { heart(v, -1); toast(`${r.e} ${r.n}: "Ay sonu hallederiz…" (♥ −1)`); }
  } else if (a === 'forgive') {
    const l = LEDGER.find((x) => x.id === v); const r = reg(v);
    clearDebt(v); heart(v, 2); E.conscience += 1;
    toast(`${r.e} ${r.n}'nin ${usd(l.amt)} borcu silindi · ♥ +2`);
  } else if (a === 'credit') {
    E.creditOpen = b.checked;
    if (!E.creditOpen) { const sum = LEDGER.reduce((s, l) => s + Math.round(l.amt * reg(l.id).pay), 0); LEDGER.forEach((l) => heart(l.id, -1)); E.money += sum; LEDGER.length = 0; toast(`Defter kapandı: ${usd(sum)} tahsil edildi, müdavimler kırgın`); }
  } else if (a === 'm') {
    E.macrosActed = true;
    if (v === 'price') { E.share(3); E.money -= 120; toast('🏷️ Fiyatlar eşitlendi · pay +3'); }
    if (v === 'card') { E.share(2); E.money -= 150; REG.forEach((r) => !r.secret && heart(r.id, 0.5)); toast('💳 Sadakat kartı basıldı · pay +2'); }
    if (v === 'local') { const ok = reg('hasan').h >= 3; E.share(ok ? 4 : 1); toast(ok ? '🧺 Yerel ürün haftası tuttu · pay +4' : '🧺 Hasan Ağa ürün vermedi, az etki · pay +1'); }
  } else if (a === 'quest') {
    const q = quests[+v]; if (!q.done) { q.done = true; toast(`✅ ${q.t} · 💎${q.gem}`); }
  } else if (a === 'jump') {
    const to = v.startsWith('+') ? E.level + +v.slice(1) : +v;
    while (E.level < Math.min(40, to)) levelUp();
  } else if (a === 'scene') showActScene(+v, true);
  refresh();
});

// ------------------------------------------------------------------ günün kararı kartı
function showCard(c) {
  if (!c) return;
  E.todayCard = c;
  E.used.set(c.id, E.day);
  const r = c.who ? reg(c.who) : null;
  $('#e1-card').innerHTML = `<div class="dcard" style="--c:#e08a2f"><div class="dk"><span>GÜNÜN KARARI</span><span>${r ? `${r.e} ${r.n}` : 'dükkân'}</span></div><h4>${c.t}</h4><p>${c.p}</p><div class="opts">${c.o.map(([l, s], i) => `<button data-o="${i}"><span>${l}</span><small>${s}</small></button>`).join('')}</div></div>`;
  $('#e1-card').classList.remove('hidden');
}
$('#e1-card').addEventListener('click', (e) => {
  const b = e.target.closest('[data-o]');
  if (b) {
    const c = E.todayCard;
    const [label, , fn] = c.o[+b.dataset.o];
    const text = fn(E);
    $('#e1-card .dcard').innerHTML = `<div class="dk"><span>GÜNÜN KARARI</span><span>✔️</span></div><h4>${c.t}</h4><div class="result">✔️ ${label} — ${text}</div><button class="btn" style="margin-top:8px;width:100%" data-ok>Tamam</button>`;
    E.rep = clamp(E.rep, 0, 100);
    renderTop();
  } else if (e.target.closest('[data-ok]')) $('#e1-card').classList.add('hidden');
});

// ------------------------------------------------------------------ sahneler (perde, Macros, başlangıç)
function scene({ kicker, head, quote, open, btn = 'Devam', after }) {
  const q = quote ? reg(quote[0]) : null;
  $('#e1-scene').innerHTML = `<div class="e1-paper"><div class="k">${kicker}</div><h2>${head}</h2>${q ? `<div class="q"><span>${q.e}</span><div><b>${q.n}</b><p>${quote[1]}</p></div></div>` : ''}
    ${open ? `<ul>${open.map((x) => `<li>${x}</li>`).join('')}</ul>` : ''}<button class="btn primary" data-scene-ok>${btn}</button></div>`;
  $('#e1-scene').classList.remove('hidden');
  $('#e1-scene [data-scene-ok]').onclick = () => { $('#e1-scene').classList.add('hidden'); after?.(); };
}
function showActScene(n, replay = false) {
  const a = ACTS.find((x) => x.n === n - (replay ? 0 : 1)) ?? ACTS[0];
  if (a.n === 4) {
    const won = E.macros && E.macros.share >= 60;
    scene({ kicker: 'KASABA GAZETESİ · ÖZEL BASKI', head: won ? 'Macros kasaba şubesini kapattı: "Bu kasabada tutunamadık"' : 'Macros kasabada kaldı, ama mahalle marketi de',
      quote: won ? ['ayse', '"Ben sana demiştim evladım, burası bizim dükkân."'] : ['riza', '"Rekabet seni büyüttü. Şimdi daha büyüğüne hazır ol."'],
      open: won ? ['🏆 Macros şubesini ucuza devralabilirsin (Patron döneminde ilk şubeye dönüşür)'] : ['⚔️ Macros\'la hesaplaşma Patron ve Baron dönemlerinde sürüyor'],
      btn: 'Yeni döneme geç', after: () => window.showUnlock?.('holding') });
    return;
  }
  scene({ ...a.scene, kicker: `${a.scene.kicker} · PERDE ${a.n} BİTTİ` });
}
function macrosArrives() {
  E.macros = { share: 62 };
  scene({ kicker: 'KASABA GAZETESİ', head: 'Dev zincir Macros kasabaya geliyor', quote: ['gulsum', '"Duydun mu? Kasabanın öbür ucuna kocaman bir market açılıyormuş! Hani o her gün rafları inceleyen adam var ya…"'],
    open: ['🏪 Rakip: Macros (pazar payı göstergesi üstte)', '🕵️ "Yeni yüz" Macros\'un pazar araştırmacısıymış', '⚔️ Macros\'un hamleleri günün kararı olarak gelecek'], btn: 'Meydan okumayı kabul et' });
}
const ORIGIN_HOOK = {
  bakkal: ['Dedenin tabelası', 'Depoyu temizlerken dedenin eski tabelası çıktı: "Yılmaz Bakkaliyesi · 1962".', 'ayse', '"O tabelayı görünce gözlerim doldu. Asacak mısın?"', '♥ Ayşe Teyze +2 · müdavimler seni hemen tanıyor'],
  koy: ['Köyden ilk kamyon', 'Köyden gelen kamyonet kapıda: sebze kasaları, üstünde annenin el yazısıyla notlar.', 'hasan', '"Senin köylüler bana da söyledi, sana hep ucuz veririz."', '🍅 Domates %20 ucuz · ♥ Hasan Ağa +2'],
  muhendis: ['Kendi yazdığın kasa', 'Kasa programını ilk gece kendin yazdın. Fişler artık tek tuşla çıkıyor.', 'riza', '"Bilgisayarı da bilen esnaf, bu kasabada ilk."', '⚡ Kasa %10 hızlı'],
  kepenk: ['Babanın müşterisi', 'İlk sabah kapıyı açınca Ayşe Teyze karşında: babanın en eski müşterisi.', 'ayse', '"Babanın dükkânı kapanınca çok üzülmüştüm. Bu sefer bırakmayacağız."', '♥ Ayşe Teyze +2 · Macros\'a karşı +%3'],
  burslu: ['Eski öğretmen', 'Rıza Hoca kapıda durdu, gözlüğünü düzeltti ve seni tanıdı.', 'riza', '"Bursunu ben yazmıştım. Bak nerelere geldin."', '♥ Rıza Hoca +3 · gençler seni dinler'],
  pazarci: ['Pazar komşuları', 'Pazardaki tezgâh komşuların ilk gün topluca alışverişe geldi.', 'gulsum', '"Pazarcı çocuğuymuş, pazarlıktan anlar bu!"', '💵 İlk gün ciro +%25'],
  futbolcu: ['Eski hoca', 'Kasaba Spor\'un eski antrenörü dükkâna uğradı, duvara bir forma astı.', 'mert', '"Sen gerçekten Kasaba Spor\'da mı oynadın?!"', '⚽ Gençler uğrak yeri yapıyor · ♥ Mert +2'],
  gurbet: ['Yabancı raf', 'Yurt dışından getirdiğin ürünler bir rafta: kasabada kimse görmemiş.', 'gulsum', '"Bu çikolata nereden? Herkese söyleyeceğim!"', '🌍 Meraklı müşteri +%10'],
  ogretmen: ['Veliler', 'Kasabadaki velilerin hepsi seni tanıyor. İlk gün kuyruk kapıya kadar.', 'riza', '"Öğretmen esnaf olunca kimse yanlış tartı beklemez."', '🤝 Güven +10 · veresiye daha güvenli'],
};
function showOrigin() {
  const o = window.protoOrigin;
  if (!o || E.originShown) return;
  E.originShown = true;
  const h = ORIGIN_HOOK[o.id];
  heart(h[2], 2);
  scene({ kicker: `İLK GÜN · ${o.emoji} ${o.name.toUpperCase()}`, head: h[0], quote: [h[2], h[3]], open: [h[1], h[4]], btn: 'Dükkânı aç' });
}
window.addEventListener('origin', () => setTimeout(showOrigin, 300));

// ------------------------------------------------------------------ gün döngüsü
function levelUp() {
  const before = actOf(E.level).n;
  E.level = Math.min(40, E.level + 1);
  if (E.level === 15 && !E.macros) macrosArrives();
  const now = actOf(E.level).n;
  if (now !== before && !E.actsSeen.has(now)) { E.actsSeen.add(now); showActScene(now); }
  if (E.level === 40 && !E.actsSeen.has(5)) { E.actsSeen.add(5); setTimeout(() => showActScene(4, true), 50); }
}
function nextDay() {
  // gün sonu: ciro, veresiye tahsilatı, Macros'un payı
  const base = 280 + E.level * 70;
  const f = E.weather.cust * (E.macros ? 0.5 + E.macros.share / 100 : 1) * (0.85 + E.rep / 400);
  const revenue = Math.round(base * f);
  E.money += revenue;
  let collected = 0;
  for (const l of [...LEDGER]) { l.days++; const r = reg(l.id); if (Math.random() < r.pay * 0.35) collected += payDebt(l.id, Math.ceil(l.amt / 2)); }
  if (E.creditOpen && Math.random() < 0.5) { const who = pick(['mert', 'kamil', 'ayse', 'gulsum']); addDebt(who, pick([5, 8, 12, 20])); }
  if (E.macros) E.share(E.rep > 70 ? 1 : -1);
  toast(`🌙 Gün ${E.day} bitti · ciro ${usd(revenue)}${collected ? ` · veresiye tahsil ${usd(collected)}` : ''}`);
  // yeni gün
  E.day++;
  E.macrosActed = false;
  rollWeather();
  rollQuests();
  // bir istek gelir
  const q = pick(REQUESTS.filter((x) => x.n < NEED));
  if (q) {
    const who = pick(REG.filter((r) => !r.secret)).id;
    q.n++; if (!q.by.includes(who)) q.by.push(who);
    if (q.n >= NEED) setTimeout(() => toast(`🆕 Müşteriler istedi, açıldı: <b>${q.p}</b>`), 900);
  }
  levelUp();
  renderTop();
  if (sheetOpen) refresh();
  $('#e1-card').classList.add('hidden');
  setTimeout(() => { if ($('#e1-scene').classList.contains('hidden')) showCard(pickCard()); else showCard(pickCard()); }, 400);
}
$('#e1-nextday').addEventListener('click', nextDay);

// ------------------------------------------------------------------ market çizimi ve görünümler
const cv = $('#e1-cam');
const ctx = cv.getContext('2d');
const ROOMS = ['Salon 1', 'Salon 2', 'Salon 3', 'Salon 4', 'Depo'];
const shelves = ROOMS.map(() => Array.from({ length: 6 }, () => 0.3 + Math.random() * 0.7));
const queues = ROOMS.map(() => Math.floor(Math.random() * 4));
const people = [];
function roomsShown() {
  if (E.view !== 'normal') return [0, 1, 2, 3, 4];
  if (E.level < 14) return [0, 4];
  if (E.level < 30) return [0, 1, 2, 4];
  return [0, 1, 2, 3, 4];
}
function spawn() {
  people.length = 0;
  const regs = REG.filter((r) => !r.secret || !E.macros);
  for (let i = 0; i < 46; i++) {
    const r = i < regs.length ? regs[i] : null;
    people.push({ room: i % 4, x: Math.random(), y: Math.random() * 0.8, tx: Math.random(), ty: Math.random() * 0.8, reg: r, sp: 0.08 + Math.random() * 0.08 });
  }
}
spawn();
const VIEW_TEXT = {
  normal: ['Bugünkü 3D', 'Sv.30\'dan sonra dört salon ve depo tek kamerada: her şey küçülüyor, kalabalık ve ağır.'],
  plan: ['A · Kat planı', 'Sv.30+ üstten 2D plan. Renk darboğazı gösterir (kırmızı = boş raf / uzun kuyruk). Bir bölüme dokununca 3D o bölüme yaklaşır. En hafif seçenek.'],
  split: ['B · Yarım ekran', 'Üstte tek salon 3D (sırayla ya da seçtiğin), altta bölüm kartları. Hem görüntü hem kontrol; orta ağırlık.'],
  cams: ['C · Kameralar', 'Dört bölüm küçük canlı kamera kutusunda; dokunduğun büyür. Patron dönemindeki güvenlik kamerasına köprü olur.'],
};
function setView(v) {
  E.view = v;
  document.querySelectorAll('#e1-viewbar button').forEach((b) => b.classList.toggle('on', b.dataset.view === v));
  const [h, p] = VIEW_TEXT[v];
  $('#e1-overlay').innerHTML = `<b>${h}</b><span>${p}</span>`;
  $('#e1-overlay').classList.remove('fade');
  clearTimeout(setView.t);
  setView.t = setTimeout(() => $('#e1-overlay').classList.add('fade'), 4500);
  document.querySelector('.era1').classList.toggle('split', v === 'split');
  document.querySelector('.era1').classList.toggle('compact', v === 'split' || v === 'cams');
  renderSplit();
}
$('#e1-viewbar').addEventListener('click', (e) => { const b = e.target.closest('[data-view]'); if (b) setView(b.dataset.view); });
function renderSplit() {
  if (E.view !== 'split') { $('#e1-split').innerHTML = ''; return; }
  $('#e1-split').innerHTML = ROOMS.map((n, i) => {
    const fill = i === 4 ? null : Math.round((shelves[i].reduce((a, b) => a + b, 0) / 6) * 100);
    const bad = fill !== null && fill < 40 || queues[i] >= 4;
    return `<button class="e1-dept ${bad ? 'bad' : ''} ${E.splitRoom === i ? 'on' : ''}" data-room="${i}"><b>${i === 4 ? '📦' : '🛒'} ${n}</b><small>${i === 4 ? 'stok 312 kasa · 2 kamyon yolda' : `raf %${fill} · kuyruk ${queues[i]}`}</small>${bad ? '<i>⚠️</i>' : ''}</button>`;
  }).join('');
}
$('#e1-split').addEventListener('click', (e) => { const b = e.target.closest('[data-room]'); if (b) { E.splitRoom = +b.dataset.room; renderSplit(); } });
cv.addEventListener('click', (e) => {
  const r = cv.getBoundingClientRect();
  const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
  if (E.view === 'cams') { const i = (y > 0.5 ? 2 : 0) + (x > 0.5 ? 1 : 0); E.view = 'split'; E.splitRoom = i; setView('split'); }
  else if (E.view === 'plan') { const i = y > 0.62 ? 4 : Math.min(3, Math.floor(x * 4)); toast(`📍 3D'de ${ROOMS[i]} bölümüne yaklaşılır`); }
});

function sizeCanvas() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = cv.clientWidth, h = cv.clientHeight;
  if (!w || !h) return;
  if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
function layout(W, H, list) {
  // salonlar üst sırada yan yana, depo altta
  const salons = list.filter((i) => i !== 4);
  const pad = 6, top = 26, dH = (H - top) * 0.3;
  const sw = (W - pad * (salons.length + 1)) / salons.length;
  const rects = {};
  salons.forEach((i, k) => { rects[i] = [pad + k * (sw + pad), top, sw, H - top - dH - pad * 2]; });
  if (list.includes(4)) rects[4] = [pad, H - dH - pad, W - pad * 2, dH];
  return rects;
}
function drawRoom(i, [x, y, w, h], style, t) {
  const plan = style === 'plan';
  const cam = style === 'cam';
  ctx.save();
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  ctx.fillStyle = plan ? '#0f2a4a' : cam ? '#26302a' : i === 4 ? '#d9c9a8' : '#f4efe4';
  ctx.fillRect(x, y, w, h);
  if (!plan && !cam) { ctx.fillStyle = 'rgba(0,0,0,0.035)'; for (let gx = x; gx < x + w; gx += 14) ctx.fillRect(gx, y, 1, h); }
  // raflar
  if (i !== 4) {
    const cols = 3, rows = 2;
    for (let k = 0; k < 6; k++) {
      const cx = x + w * (0.12 + (k % cols) * 0.3), cy = y + h * (0.12 + Math.floor(k / cols) * 0.32);
      const sw = w * 0.2, sh = h * 0.16, f = shelves[i][k];
      if (plan) {
        ctx.strokeStyle = f < 0.25 ? '#ff5d5d' : f < 0.5 ? '#ffc04d' : '#7fd3ff';
        ctx.lineWidth = f < 0.25 ? 2.2 : 1.2; ctx.strokeRect(cx, cy, sw, sh);
        ctx.fillStyle = f < 0.25 ? 'rgba(255,93,93,0.25)' : 'rgba(127,211,255,0.1)'; ctx.fillRect(cx, cy, sw * f, sh);
      } else {
        ctx.fillStyle = cam ? '#5d6b5f' : '#8a6d4b'; ctx.fillRect(cx, cy, sw, sh);
        ctx.fillStyle = cam ? '#a3b8a5' : ['#e2574c', '#f2b134', '#6abf69', '#4aa3df'][k % 4];
        ctx.fillRect(cx + 1.5, cy + 1.5, (sw - 3) * f, sh - 3);
      }
    }
    // kasa
    const kx = x + w * 0.62, ky = y + h * 0.82;
    ctx.fillStyle = plan ? 'transparent' : cam ? '#7a877b' : '#4a5568';
    if (plan) { ctx.strokeStyle = queues[i] >= 4 ? '#ff5d5d' : '#7fd3ff'; ctx.strokeRect(kx, ky, w * 0.22, h * 0.09); } else ctx.fillRect(kx, ky, w * 0.22, h * 0.09);
    if (plan && queues[i]) { ctx.fillStyle = queues[i] >= 4 ? '#ff5d5d' : '#7fd3ff'; ctx.font = '700 10px system-ui'; ctx.fillText(`kuyruk ${queues[i]}`, kx - 2, ky - 3); }
  } else {
    for (let k = 0; k < 8; k++) { ctx.fillStyle = plan ? 'transparent' : cam ? '#6d786e' : '#b08a55'; const px = x + 10 + k * (w - 20) / 8, py = y + h * 0.3; if (plan) { ctx.strokeStyle = '#7fd3ff'; ctx.strokeRect(px, py, (w - 20) / 8 - 6, h * 0.4); } else ctx.fillRect(px, py, (w - 20) / 8 - 6, h * 0.4); }
  }
  // insanlar
  const scale = Math.min(w, h) / 120;
  for (const p of people) {
    if (i === 4 || p.room !== i) continue;
    const px = x + p.x * w, py = y + 10 + p.y * (h - 20);
    ctx.fillStyle = plan ? '#e8f4ff' : cam ? '#d7e6d8' : p.reg ? '#e0457b' : '#3b6fd8';
    ctx.beginPath(); ctx.arc(px, py, Math.max(1.6, (plan ? 2 : 3.4) * scale), 0, 7); ctx.fill();
    if (p.reg && !plan && !cam && scale > 0.7) { ctx.font = `${Math.round(11 * scale)}px system-ui`; ctx.fillText(p.reg.e, px - 6 * scale, py - 5 * scale); }
  }
  // etiket
  ctx.font = '700 10px system-ui';
  ctx.fillStyle = plan ? '#7fd3ff' : cam ? '#c8ffcf' : 'rgba(0,0,0,0.5)';
  ctx.fillText(cam ? `KAM ${i + 1} · ${ROOMS[i].toUpperCase()}` : ROOMS[i], x + 5, y + 12);
  if (cam) {
    ctx.fillStyle = 'rgba(255,255,255,0.05)'; for (let s = y; s < y + h; s += 3) ctx.fillRect(x, s, w, 1);
    if (Math.floor(t * 1.5) % 2) { ctx.fillStyle = '#ff4d4d'; ctx.beginPath(); ctx.arc(x + w - 10, y + 9, 3.5, 0, 7); ctx.fill(); }
  }
  ctx.restore();
  if (plan) { ctx.strokeStyle = '#7fd3ff'; ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1); }
}
let lastT = 0;
function frame(ts) {
  requestAnimationFrame(frame);
  if (!document.querySelector('.era1.on')) return;
  sizeCanvas();
  const t = ts / 1000, dt = Math.min(0.05, t - lastT); lastT = t;
  for (const p of people) {
    const dx = p.tx - p.x, dy = p.ty - p.y, d = Math.hypot(dx, dy);
    if (d < 0.02) { p.tx = Math.random(); p.ty = Math.random() < 0.25 ? 0.86 : Math.random() * 0.75; } else { p.x += (dx / d) * p.sp * dt; p.y += (dy / d) * p.sp * dt; }
  }
  if (Math.random() < 0.02) { const i = Math.floor(Math.random() * 4), k = Math.floor(Math.random() * 6); shelves[i][k] = clamp(shelves[i][k] + (Math.random() < 0.55 ? -0.15 : 0.3), 0.05, 1); }
  if (Math.random() < 0.01) { const i = Math.floor(Math.random() * 4); queues[i] = clamp(queues[i] + (Math.random() < 0.5 ? -1 : 1), 0, 6); if (E.view === 'split') renderSplit(); }
  const W = cv.clientWidth, H = cv.clientHeight;
  ctx.clearRect(0, 0, W, H);
  if (E.view === 'normal') {
    ctx.fillStyle = '#9fd08a'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#7d8691'; ctx.fillRect(0, 0, W, 20);
    const rects = layout(W, H, roomsShown());
    for (const [i, r] of Object.entries(rects)) drawRoom(+i, r, 'warm', t);
  } else if (E.view === 'plan') {
    ctx.fillStyle = '#0b2140'; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(127,211,255,0.08)'; for (let g = 0; g < W; g += 16) { ctx.beginPath(); ctx.moveTo(g, 0); ctx.lineTo(g, H); ctx.stroke(); } for (let g = 0; g < H; g += 16) { ctx.beginPath(); ctx.moveTo(0, g); ctx.lineTo(W, g); ctx.stroke(); }
    ctx.fillStyle = '#7fd3ff'; ctx.font = '700 10px system-ui'; ctx.fillText('KAT PLANI · dokun → 3D yakınlaş', 8, 15);
    const rects = layout(W, H, [0, 1, 2, 3, 4]);
    for (const [i, r] of Object.entries(rects)) drawRoom(+i, r, 'plan', t);
  } else if (E.view === 'split') {
    const i = E.splitRoom;
    ctx.fillStyle = '#9fd08a'; ctx.fillRect(0, 0, W, H);
    drawRoom(i, [8, 8, W - 16, H - 16], i === 4 ? 'warm' : 'warm', t);
  } else {
    ctx.fillStyle = '#111'; ctx.fillRect(0, 0, W, H);
    const w = (W - 6) / 2, h = (H - 6) / 2;
    [0, 1, 2, 3].forEach((i, k) => drawRoom(i, [2 + (k % 2) * (w + 2), 2 + Math.floor(k / 2) * (h + 2), w, h], 'cam', t));
  }
}
requestAnimationFrame(frame);

// müdavim konuşma balonları
setInterval(() => {
  if (!document.querySelector('.era1.on') || E.view === 'plan' || E.view === 'cams') return;
  const req = pick(REQUESTS.filter((q) => q.n < NEED && q.by.length));
  const r = Math.random() < 0.35 && req ? reg(pick(req.by)) : pick(REG.filter((x) => !x.secret || !E.macros));
  const line = req && Math.random() < 0.35 ? `Burada ${req.p.split(' ').slice(1).join(' ').toLowerCase()} yok mu?` : pick(r.lines);
  $('#e1-bubble').innerHTML = `<span>${r.e}</span><b>${r.n}:</b> ${line}`;
  $('#e1-bubble').classList.remove('show'); void $('#e1-bubble').offsetWidth; $('#e1-bubble').classList.add('show');
}, 5200);

// ------------------------------------------------------------------ başlat
rollWeather();
rollQuests();
renderTop();
setView('normal');
setTimeout(() => showCard(pickCard()), 600);
window.esnaf = E;
