import { t } from './i18n.js';
import { CARDS } from './eventcards.js';

// 2.2 ajanda çeşitliliği: yol ağı, taraftar ve gençler, enerji / üretim tesisleri, şehir hayatı.
// Biçim eventcards.js ile aynı (when, vars, def, choices[].do(g, E, v); kind/place/window/steps etkinlikler için).
// Türkçe başlıkta yer tutucudan hemen sonra ek kullanma.

const owned = (g, kinds) => g.holding.owned.filter((b) => kinds.includes(b.def.kind));
const has = (kinds) => (g) => owned(g, kinds).length > 0;
const hasId = (id) => (g) => g.holding.owned.some((b) => b.id === id);
const pick = (kinds) => (g) => {
  const list = owned(g, kinds);
  const b = list[Math.floor(Math.random() * list.length)];
  return b ? { biz: b.name, id: b.id } : {};
};
const charity = (g) => { if (g.news) g.news.lastCharity = g.day.day; };

const MORE = [
  // ---- Yol ağı ve şehir girişi ----
  {
    id: 'roundabout_jam', emoji: '🚦', minLevel: 40, def: 2,
    title: t('Şehir girişindeki göbek kavşak tıkandı'),
    text: t('Otoyoldan gelen tırlar kavşakta dönemiyor. Kuyruk Doğu Bulvarı\'na kadar uzadı, kornalar marketten duyuluyor.'),
    choices: [
      { label: t('Trafik polisi ekibine bağış ($6K)'), cost: 6000, do: (g, E) => { E.cash(-6000); E.happy(2); E.customers(4, 3); } },
      { label: t('Kavşağa logonu koydur, düzenlemeyi sen yaptır ($15K)'), cost: 15000, do: (g, E) => { E.cash(-15000); E.customers(8, 10); E.influence(2); return t('Kavşağın adı artık senin markan'); } },
      { label: t('Belediyenin işi'), do: (g, E) => { E.customers(-4, 2); if (g.isMayor) { E.happy(-2); return t('Belediye başkanı sensin, halk sana kızdı'); } return ''; } },
    ],
  },
  {
    id: 'highway_billboard', emoji: '🛣️', minLevel: 41, def: 1,
    title: t('Otoyol girişine dev reklam panosu'),
    text: t('Reklam ajansı otoyolun şehre girdiği yere 20 metrelik bir pano kurmuş. İlk kiracıyı arıyorlar.'),
    choices: [
      { label: t('Panoyu bir ay kirala ($10K)'), cost: 10000, do: (g, E) => { E.cash(-10000); E.customers(10, 8); } },
      { label: t('Rakibe kaptırma, ama pazarlık et'), do: (g, E) => (E.chance(0.5) ? (E.cash(-5000), E.customers(8, 6), t('Yarı fiyatına kaptın')) : (E.customers(-5, 4), t('Ucuzcu Kardeşler panoyu aldı: "Daha ucuzu yok!"'))) },
      { label: t('Gerek yok'), do: () => '' },
    ],
  },
  {
    id: 'street_name', emoji: '🪧', minLevel: 45, once: true, def: 1,
    title: t('Belediye bir sokağa adını vermek istiyor'),
    text: t('Meclis üyeleri "Kasabaya iş açtı" diyerek yeni sokaklardan birine adını önermiş. Muhalefet "Daha yaşıyor!" diye itiraz ediyor.'),
    choices: [
      { label: t('Kabul et, tabela töreni yap ($8K)'), cost: 8000, do: (g, E) => { E.cash(-8000); E.influence(5); E.happy(1); E.rel('mayor', 6); } },
      { label: t('Mütevazı ol: "Kasabanın ilk bakkalının adı olsun"'), do: (g, E) => { E.influence(3); E.happy(3); return t('Halk bu inceliği konuşuyor'); } },
    ],
  },
  {
    id: 'truck_bypass', emoji: '🚛', minLevel: 42, def: 2,
    title: t('Çarşı Sokağı sakinleri kamyonlardan şikâyetçi'),
    text: t('Toptancı kamyonları kestirme diye Çarşı Sokağı\'ndan geçiyor. Bir teyze balkondan terlik fırlatmış.'),
    choices: [
      { label: t('Kamyonları Batı Bulvarı\'ndan dolaştır'), do: (g, E) => { E.cash(-2000); E.happy(2); E.biz('logistics', -5, 4); } },
      { label: t('Sokağa hız kesici ve ağaç diktir ($7K)'), cost: 7000, do: (g, E) => { E.cash(-7000); E.happy(3); E.influence(2); charity(g); } },
      { label: t('Ticaret böyle olur'), do: (g, E) => { E.happy(-2); E.rel('mayor', -3); } },
    ],
  },
  {
    id: 'speed_ticket', emoji: '📸', minLevel: 40, weight: 0.6, def: 0,
    title: t('Makam aracına hız cezası'),
    text: t('Enerji Yolu\'ndaki yeni radar seni 92 ile yakalamış. Şoför "Ben değildim, araba kendi gitti" diyor.'),
    choices: [
      { label: t('Cezayı öde'), do: (g, E) => { E.cash(-500); E.influence(1); return t('Gazete "kurallara uyan patron" diye yazdı'); } },
      { label: t('Emniyetteki tanıdığı ara'), do: (g, E) => { E.risk(6); return E.chance(0.7) ? t('Ceza kayboldu') : (E.influence(-3), t('Haber oldu: "Patron cezayı sildirdi"')); } },
    ],
  },
  {
    id: 'bus_line', emoji: '🚌', minLevel: 43, def: 1,
    title: t('Yeni otobüs hattı nereden geçsin?'),
    text: t('Belediye otoyol kavşağından şehre bir otobüs hattı açıyor. Durak için iki aday var: marketin önü ya da hastanenin önü.'),
    choices: [
      { label: t('Marketin önü (lobicilik $5K)'), cost: 5000, do: (g, E) => { E.cash(-5000); E.customers(7, 12); E.happy(-1); } },
      { label: t('Hastanenin önü olsun'), do: (g, E) => { E.happy(3); E.influence(2); } },
    ],
  },
  {
    id: 'old_plane_tree', emoji: '🌳', minLevel: 44, def: 1,
    title: t('Yol genişlerken 200 yıllık çınar kesilecek'),
    text: t('Kampüs Sokağı genişletiliyor ama ortada koca bir çınar var. Öğrenciler ağaca sarılıp nöbet tutuyor.'),
    choices: [
      { label: t('Yolu ağacın etrafından geçirt ($12K)'), cost: 12000, do: (g, E) => { E.cash(-12000); E.happy(4); E.influence(3); charity(g); } },
      { label: t('Öğrencilere çay simit gönder'), do: (g, E) => { E.cash(-500); E.happy(1); } },
      { label: t('Kalkınma için kesilsin'), do: (g, E) => { E.happy(-4); E.rel('editor', -3); } },
    ],
  },

  // ---- Taraftar, gençler, okul ----
  {
    id: 'away_bus_breakdown', emoji: '🚌', minLevel: 40, need: 'club', def: 1, when: (g) => g.club?.unlocked,
    title: t('Deplasman otobüsü yolda kaldı'),
    text: t('Taraftar otobüsü otoyolda bozuldu. 50 taraftar bariyerin kenarında marş söylüyor, maça iki saat var.'),
    choices: [
      { label: t('Yeni otobüs kirala ($4K)'), cost: 4000, fixed: true, do: (g, E) => { E.cash(-4000); E.fans(6); E.happy(1); return t('Taraftar maça yetişti, tribünde adın tezahürat oldu'); } },
      { label: t('Kulüp kasasından ödensin'), do: (g, E) => { E.clubCash(-3000); E.fans(1); } },
      { label: t('Bir dahakine'), do: (g, E) => { E.fans(-4); } },
    ],
  },
  {
    id: 'school_away_trip', emoji: '🎒', minLevel: 40, def: 1, when: (g) => g.club?.unlocked,
    title: t('Lise müdürü: "Çocuklar deplasmana gitmek istiyor"'),
    text: t('Lisenin futbol kulübü öğrencileri ilk kez deplasmana gitmek istiyor ama aileler bilet parasını denkleştiremiyor.'),
    choices: [
      { label: t('Biletleri ve otobüsü sen karşıla ($3K)'), cost: 3000, fixed: true, do: (g, E) => { E.cash(-3000); E.fans(5); E.happy(2); charity(g); g.club.donated += 3000; g.club.checkBoard?.(); return t('Öğrenciler formalarla teşekkür videosu çekti'); } },
      { label: t('Yarısını sen öde'), do: (g, E) => { E.cash(-1500); E.fans(2); E.happy(1); g.club.donated += 1500; } },
      { label: t('Okul aile birliğine yönlendir'), do: () => '' },
    ],
  },
  {
    id: 'fan_choreo', emoji: '🎨', minLevel: 41, need: 'club', def: 1, when: (g) => g.club?.unlocked,
    title: t('Tribün liderleri dev koreografi hazırlıyor'),
    text: t('Derbiye özel 80 metrelik bir koreografi: ortada kasabanın simgesi, köşede de… boş bir yer var. "Logon sığar" diyorlar.'),
    choices: [
      { label: t('Kumaş ve boya senden ($5K)'), cost: 5000, do: (g, E) => { E.cash(-5000); E.fans(6); E.customers(5, 3); } },
      { label: t('Logo olmasın, sadece destek ol ($3K)'), cost: 3000, do: (g, E) => { E.cash(-3000); E.fans(8); return t('Taraftar "reklam istemeyen patron" diye pankart açtı'); } },
      { label: t('İlgilenmiyorum'), do: (g, E) => { E.fans(-2); } },
    ],
  },
  {
    id: 'ultras_meeting', emoji: '📣', kind: 'meeting', place: 'stadium', window: [17, 21], minLevel: 42, when: (g) => g.club?.unlocked,
    title: t('Tribün liderleriyle görüşme'),
    text: t('Stadyumun altındaki derneğe çağrıldın. Duvarda eski kupalar, masada çekirdek ve dev bir semaver.'),
    skip: (g, E) => { E.fans(-2); },
    steps: {
      start: {
        choices: [
          { label: t('Git, dinle'), hours: 1, goto: 'demands', do: (g, E) => { E.fans(1); } },
          { label: t('Sekreteri gönder'), do: (g, E) => { E.fans(-1); } },
        ],
      },
      demands: {
        text: t('"Patron, tribün çatısı akıyor, deplasman otobüsleri pahalı, gençlere bilet lazım. Sen bizden misin?"'),
        choices: [
          { label: t('Deplasman otobüslerini bu sezon sen öde ($8K)'), cost: 8000, do: (g, E) => { E.cash(-8000); E.fans(10); g.club.donated += 8000; g.club.checkBoard?.(); } },
          { label: t('Gençlere 100 bilet ($4K)'), cost: 4000, do: (g, E) => { E.cash(-4000); E.fans(6); E.happy(1); g.club.donated += 4000; g.club.checkBoard?.(); charity(g); } },
          { label: t('Söz ver, sonra bakarız'), do: (g, E) => { E.fans(2); E.later('ultras_promise', 5); } },
        ],
      },
    },
  },
  {
    id: 'ultras_promise', emoji: '📣', followup: true, need: 'club', def: 1,
    title: t('Tribün liderleri sözünü hatırlatıyor'),
    text: t('Maçta "SÖZ VERDİN PATRON" yazan bir pankart açıldı. Kameralar pankarttan sonra seni gösterdi.'),
    choices: [
      { label: t('Sözünü tut ($6K)'), cost: 6000, do: (g, E) => { E.cash(-6000); E.fans(8); g.club.donated += 6000; g.club.checkBoard?.(); } },
      { label: t('Kulübün mali durumu kötü de'), do: (g, E) => { E.fans(-8); E.influence(-1); } },
    ],
  },
  {
    id: 'debate_team', emoji: '🎤', minLevel: 40, def: 1,
    title: t('Lise münazara takımı finale kaldı'),
    text: t('Konu: "Büyük marketler küçük esnafı bitiriyor mu?" Takım senin marketini örnek gösterecek, yol masrafı arıyorlar.'),
    choices: [
      { label: t('Masrafları karşıla ($2K)'), cost: 2000, fixed: true, do: (g, E) => { E.cash(-2000); E.happy(2); E.influence(1); charity(g); } },
      { label: t('Takıma koçluk yap'), do: (g, E) => (E.chance(0.5) ? (E.influence(3), t('Takım birinci oldu, teşekkür konuşmasında adın geçti')) : t('Takım ikinci oldu; jüri "patron etkisi" diye not düşmüş')) },
      { label: t('Zamanım yok'), do: () => '' },
    ],
  },
  {
    id: 'kids_tournament', emoji: '🥅', kind: 'event', place: 'stadium', window: [10, 14], minLevel: 41, weight: 1.2, when: (g) => g.club?.unlocked,
    title: t('Mahalle çocukları turnuvası'),
    text: t('Stadyumda 8 mahalle takımı kupa için oynuyor. Kupayı verecek "ünlü biri" aranıyor.'),
    choices: [
      { label: t('Kupayı sen ver, madalyaları sen yaptır ($2K)'), cost: 2000, fixed: true, hours: 2, do: (g, E) => { E.cash(-2000); E.fans(4); E.happy(2); charity(g); } },
      { label: t('Sadece izle'), hours: 1, do: (g, E) => { E.fans(1); } },
    ],
  },

  // ---- Enerji ve üretim tesisleri ----
  {
    id: 'wind_noise', emoji: '🌬️', minLevel: 40, when: hasId('wind'), def: 1,
    title: t('Köylüler rüzgâr türbinlerinin sesinden şikâyetçi'),
    text: t('Gece "vuuu vuuu" sesi yüzünden tavuklar yumurtlamıyormuş. Köy muhtarı bir sepet (az) yumurtayla geldi.'),
    choices: [
      { label: t('Ses yalıtımı yaptır ($9K)'), cost: 9000, do: (g, E) => { E.cash(-9000); E.happy(3); E.biz('wind', -5, 3); } },
      { label: t('Köye ücretsiz elektrik ver'), do: (g, E) => { E.biz('wind', -15, 7); E.happy(4); E.influence(2); } },
      { label: t('Bilimsel rapor göster'), do: (g, E) => { E.happy(-2); return t('Muhtar raporu yumurta sepetine koydu'); } },
    ],
  },
  {
    id: 'solar_hail', emoji: '🌨️', minLevel: 40, when: hasId('solar'), def: 0,
    title: t('Dolu güneş panellerini vurdu'),
    text: t('Ceviz büyüklüğünde dolu yağdı. Panellerin bir kısmı çatlak, teknisyenler şemsiyeyle sayım yapıyor.'),
    choices: [
      { label: t('Hemen yenile ($12K)'), cost: 12000, do: (g, E) => { E.cash(-12000); E.biz('solar', 5, 5); } },
      { label: t('Sigortayı bekle'), do: (g, E) => { E.biz('solar', -30, 4); return E.chance(0.6) ? (E.cash(8000), t('Sigorta ödedi')) : t('Sigorta "doğal afet" maddesini hatırlattı'); } },
    ],
  },
  {
    id: 'dam_fishermen', emoji: '🎣', minLevel: 41, when: hasId('dam'), def: 1,
    title: t('Balıkçılar baraj kapaklarına itiraz ediyor'),
    text: t('Su seviyesi düşünce dere balıkları azalmış. Balıkçılar oltalarıyla barajın önünde oturma eylemi yapıyor.'),
    choices: [
      { label: t('Balık geçidi yaptır ($15K)'), cost: 15000, do: (g, E) => { E.cash(-15000); E.happy(4); E.influence(2); } },
      { label: t('Kapakları gece aç'), do: (g, E) => { E.biz('dam', -10, 5); E.happy(2); } },
      { label: t('Üretim önce gelir'), do: (g, E) => { E.happy(-3); E.risk(4); } },
    ],
  },
  {
    id: 'plant_school_trip', emoji: '🔋', kind: 'event', place: 'biz', window: [10, 15], minLevel: 40, weight: 1.2, when: has(['solar', 'wind', 'hydro']), vars: pick(['solar', 'wind', 'hydro']),
    title: t('Okul gezisi: {biz}'),
    text: t('İlkokul öğrencileri santrali gezmeye geliyor. Öğretmen "Elektrik nereden geliyor?" sorusunu sana bırakmış.'),
    choices: [
      { label: t('Gezdir, herkese şapka hediye et ($1K)'), cost: 1000, fixed: true, hours: 2, do: (g, E) => { E.cash(-1000); E.happy(2); E.influence(1); charity(g); } },
      { label: t('Mühendis anlatsın'), hours: 1, do: (g, E) => { E.happy(1); } },
    ],
  },
  {
    id: 'harvest_festival', emoji: '🌽', kind: 'event', place: 'biz', window: [11, 18], minLevel: 40, when: has(['field', 'barn']), vars: pick(['field', 'barn']),
    title: t('Hasat şenliği: {biz}'),
    text: t('Traktörler süslendi, davul zurna geldi. Köylüler yılın ilk ürününü kesmen için seni bekliyor.'),
    skip: (g, E) => { E.happy(-1); },
    choices: [
      { label: t('Şenliğe katıl, halay çek'), hours: 2, do: (g, E, v) => { E.happy(2); E.biz(v.id, 10, 5); E.stress(-3); } },
      { label: t('Şenliği büyüt: konser ve ikram ($6K)'), cost: 6000, hours: 3, do: (g, E, v) => { E.cash(-6000); E.happy(4); E.customers(6, 3); E.biz(v.id, 10, 5); } },
    ],
  },
  {
    id: 'driver_shortage', emoji: '🪪', minLevel: 40, when: hasId('logistics'), def: 1,
    title: t('Hızlı Nakliyat\'ta şoför bulunamıyor'),
    text: t('Üç şoför aynı gün otoyol firmasına geçti. Kalanlar "Biz de gideriz" bakışı atıyor.'),
    choices: [
      { label: t('Maaşlara %10 zam'), do: (g, E) => { E.cash(-3000); E.biz('logistics', 10, 7); E.rel('union', 4); } },
      { label: t('Gençlere ehliyet kursu aç ($5K)'), cost: 5000, do: (g, E) => { E.cash(-5000); E.happy(2); E.later('driver_course_done', 4); } },
      { label: t('Seferleri azalt'), do: (g, E) => { E.biz('logistics', -20, 4); } },
    ],
  },
  {
    id: 'driver_course_done', emoji: '🎓', followup: true, def: 0,
    title: t('Ehliyet kursu mezunları göreve hazır'),
    text: t('Kursu bitiren 12 genç direksiyon başına geçti. İlk seferde biri kavşakta üç tur attı ama sonunda çıktı.'),
    choices: [
      { label: t('Hepsini işe al'), do: (g, E) => { E.biz('logistics', 15, 10); E.happy(2); } },
    ],
  },

  // ---- Market ve esnaf hayatı ----
  {
    id: 'lost_child', emoji: '🧸', minLevel: 40, def: 0,
    title: t('Markette kaybolan çocuk'),
    text: t('Güvenlik, oyuncak reyonunda ağlayan küçük bir çocuk buldu. Elinde yarım çikolata, ağzında "Annemi istiyorum".'),
    choices: [
      { label: t('Anons yaptır, ailesine hediye sepeti ver'), do: (g, E) => { E.cash(-300); E.rating(2); E.happy(1); return t('Anne gözyaşlarıyla geldi; video yerel sayfalarda yayıldı'); } },
      { label: t('Polisi ara'), do: (g, E) => { E.rating(1); } },
    ],
  },
  {
    id: 'old_grocer', emoji: '👴', minLevel: 42, once: true, def: 2,
    title: t('Kasabanın son eski bakkalı kepenk indiriyor'),
    text: t('Hayri Amca 48 yıldır açtığı dükkânı kapatıyor. "Seninle rekabet edemedim ama sana kızgın değilim" diyor.'),
    choices: [
      { label: t('Dükkânı nostalji köşesi olarak yaşat ($20K)'), cost: 20000, do: (g, E) => { E.cash(-20000); E.happy(5); E.influence(3); charity(g); return t('Hayri Amca her sabah dükkânın önünde çay içiyor'); } },
      { label: t('Hayri Amca\'yı markete danışman yap'), do: (g, E) => { E.cash(-2000); E.rating(3); E.happy(2); } },
      { label: t('Veda için çiçek gönder'), do: (g, E) => { E.happy(-1); } },
    ],
  },
  {
    id: 'supplier_gift', emoji: '🎁', minLevel: 43, def: 1,
    title: t('Tedarikçiden pahalı bir hediye'),
    text: t('Yeni ihaleden önce bir tedarikçi kapına altın kaplama bir saat bıraktı. Kartta sadece "Saygılarımla" yazıyor.'),
    choices: [
      { label: t('Kabul et'), do: (g, E) => { E.cash(3000); E.risk(12); } },
      { label: t('Geri gönder, ihaleden çıkar'), do: (g, E) => { E.influence(2); E.biz('all', -3, 3); } },
      { label: t('Geri gönder ama ihaleye devam etsin'), do: (g, E) => { E.influence(1); } },
    ],
  },
  {
    id: 'staff_wedding', emoji: '💍', kind: 'event', place: 'culture', window: [19, 23], minLevel: 40, weight: 1.2,
    title: t('Kasiyer Elif\'in düğünü'),
    text: t('Marketin ilk kasiyeri evleniyor ve seni nikâh şahidi olarak istiyor. Düğün kültür merkezinin salonunda.'),
    skip: (g, E) => { E.rating(-1); },
    choices: [
      { label: t('Şahit ol, takı tak ($2K)'), cost: 2000, fixed: true, hours: 3, do: (g, E) => { E.cash(-2000); E.rating(3); E.family(2); E.stress(-3); } },
      { label: t('Kısa uğra, tebrik et'), hours: 1, do: (g, E) => { E.rating(1); } },
    ],
  },
  {
    id: 'snow_storm', emoji: '❄️', minLevel: 40, weight: 0.7, def: 1,
    title: t('Kar fırtınası şehri kapattı'),
    text: t('Gece 40 santim kar yağdı. Otoyol kapalı, Enerji Yolu buz pisti. Müşteriler evden çıkamıyor.'),
    choices: [
      { label: t('İş makinelerinle yolları sen aç ($8K)'), cost: 8000, do: (g, E) => { E.cash(-8000); E.happy(5); E.influence(3); E.customers(-5, 1); } },
      { label: t('Online siparişe ücretsiz teslimat'), do: (g, E) => { E.cash(-3000); E.customers(-8, 1); E.rating(2); } },
      { label: t('Kar tatili: market öğlen açılsın'), do: (g, E) => { E.customers(-20, 1); E.stress(-2); } },
    ],
  },
  {
    id: 'radio_morning', emoji: '📻', kind: 'meeting', place: 'gazette', window: [8, 11], minLevel: 40,
    title: t('Sabah radyosunda canlı yayın'),
    text: t('Kasaba Radyosu "Patronla Kahvaltı" programına seni çağırdı. Dinleyiciler canlı yayında soru soracak.'),
    skip: (g, E) => { E.rel('editor', -2); },
    steps: {
      start: {
        choices: [
          { label: t('Yayına çık'), hours: 1, goto: 'call', do: () => '' },
          { label: t('Telefonla bağlan'), do: (g, E) => { E.influence(1); } },
        ],
      },
      call: {
        text: t('İlk dinleyici: "Patron, domatesin kilosu neden bu kadar? Bir de ben senin okul arkadaşınım, hatırladın mı?"'),
        choices: [
          { label: t('Bir haftalık domates indirimi sözü ver'), do: (g, E) => { E.cash(-2000); E.customers(8, 4); E.happy(2); } },
          { label: t('Okul anılarını anlat'), do: (g, E) => { E.influence(2); E.rel('editor', 3); return t('Program o gün rekor dinlendi'); } },
          { label: t('Konuyu kampanyaya getir'), do: (g, E) => { E.customers(5, 2); E.rel('editor', -1); } },
        ],
      },
    },
  },
  {
    id: 'food_bank', emoji: '🥫', minLevel: 40, def: 1,
    title: t('Gıda bankası raf istiyor'),
    text: t('Son kullanma tarihi yaklaşan ürünleri çöpe atmak yerine ihtiyaç sahiplerine vermek için bir dernek kapını çaldı.'),
    choices: [
      { label: t('Her akşam ürün bağışla'), do: (g, E) => { E.cash(-1500); E.happy(3); E.rating(2); charity(g); } },
      { label: t('Derneğe depo kirala ($6K)'), cost: 6000, do: (g, E) => { E.cash(-6000); E.happy(5); E.influence(2); charity(g); } },
      { label: t('İndirim reyonunda satalım'), do: (g, E) => { E.customers(3, 3); } },
    ],
  },
  {
    id: 'mystery_shopper', emoji: '🕵️', minLevel: 40, def: 0,
    title: t('Gizli müşteri denetimi'),
    text: t('Ulusal bir perakende dergisi "Yılın Marketi" için gizli müşteri gönderecekmiş. Kim olduğu belli değil; şapkalı bir amca çok şüpheli.'),
    choices: [
      { label: t('Normal çalışın'), do: (g, E) => (E.chance(0.2 + g.rating.value / 150) ? (E.customers(8, 6), E.influence(2), t('"Yılın Marketi" seçildin!')) : t('Dergi "ortalama" dedi')) },
      { label: t('Herkese fazla mesai, her yer pırıl pırıl ($3K)'), cost: 3000, do: (g, E) => { E.cash(-3000); E.customers(8, 6); return t('Şapkalı amca gerçekten denetçiymiş: ödül senin'); } },
    ],
  },
  {
    id: 'app_startup', emoji: '📱', minLevel: 46, def: 2,
    title: t('Üniversiteli gençler market uygulaması yaptı'),
    text: t('Üç öğrenci "Sıra Bekleme" diye bir uygulama yazmış: kasadaki kuyruğu telefondan gösteriyor. Yatırımcı arıyorlar.'),
    choices: [
      { label: t('%30 hisseye yatırım yap ($25K)'), cost: 25000, do: (g, E) => { E.cash(-25000); E.later('app_startup_result', 8); E.influence(1); } },
      { label: t('Sadece marketinde dene'), do: (g, E) => { E.rating(2); E.customers(3, 5); } },
      { label: t('Teşekkür et'), do: () => '' },
    ],
  },
  {
    id: 'app_startup_result', emoji: '📈', followup: true, def: 0,
    title: t('Gençlerin uygulaması ne oldu?'),
    text: t('Uygulama komşu şehirlerde yayıldı. Bir yazılım şirketi satın alma teklifi verdi.'),
    choices: [
      { label: t('Hisseni sat'), do: (g, E) => (E.chance(0.6) ? (E.cash(70000), t('Yatırımın neredeyse üç katına çıktı!')) : (E.cash(10000), t('Teklif düştü, küçük bir kârla çıktın'))) },
      { label: t('Tut, büyüsün'), do: (g, E) => { E.customers(5, 10); E.influence(2); } },
    ],
  },
  {
    id: 'ev_chargers', emoji: '🔌', minLevel: 41, when: has(['solar', 'wind', 'hydro']), def: 1,
    title: t('Otoparka elektrikli araç şarjı'),
    text: t('Santrallerinin elektriğiyle market otoparkına şarj istasyonu kurulabilir. Elektrikli araç sahipleri alışveriş yaparken şarj eder.'),
    choices: [
      { label: t('Kur ($14K)'), cost: 14000, do: (g, E) => { E.cash(-14000); E.customers(6, 15); E.influence(2); } },
      { label: t('Önce iki tane dene ($4K)'), cost: 4000, do: (g, E) => { E.cash(-4000); E.customers(2, 10); } },
      { label: t('Erken'), do: () => '' },
    ],
  },
  {
    id: 'tenant_repairs', emoji: '🏚️', minLevel: 40, when: (g) => g.housing?.plots?.some((p) => p.built), def: 1,
    title: t('Kiracılar çatı tamiri istiyor'),
    text: t('Doğu mahallesindeki evlerinde çatı akıyor. Kiracılar kovaları balkona dizip fotoğraf çekmiş.'),
    choices: [
      { label: t('Hemen tamir ettir ($5K)'), cost: 5000, do: (g, E) => { E.cash(-5000); E.happy(2); } },
      { label: t('Kirayı bu ay yarıya indir'), do: (g, E) => { E.cash(-2500); E.happy(1); } },
      { label: t('Sözleşmede yazmıyor'), do: (g, E) => { E.happy(-3); E.rel('editor', -2); } },
    ],
  },
  {
    id: 'night_market', emoji: '🏮', kind: 'event', place: 'market', window: [18, 22], minLevel: 42, weight: 1.2,
    title: t('Cumhuriyet Caddesi\'nde gece pazarı'),
    text: t('Belediye caddeyi trafiğe kapatıp gece pazarı kuruyor. Marketin önüne bir stant yeri ayrıldı.'),
    choices: [
      { label: t('Stant kur: sıcak simit ve çay ($2K)'), cost: 2000, hours: 2, do: (g, E) => { E.cash(-2000); E.customers(8, 2); E.happy(2); } },
      { label: t('Market geç saate kadar açık kalsın'), hours: 1, do: (g, E) => { E.cash(4000); E.stress(3); } },
      { label: t('Sadece gez'), hours: 1, do: (g, E) => { E.stress(-3); E.family(1); } },
    ],
  },
  {
    id: 'pothole_viral', emoji: '🕳️', minLevel: 40, def: 1,
    title: t('Liman Sokağı\'ndaki çukur ünlü oldu'),
    text: t('Biri çukura plastik ördek koyup "Kasabanın yeni gölü" diye paylaştı. Video 2 milyon izlendi.'),
    choices: [
      { label: t('Çukuru kapattır, ördeği müzeye koy ($3K)'), cost: 3000, do: (g, E) => { E.cash(-3000); E.happy(2); E.influence(2); } },
      { label: t('Ördekli reklam yap'), do: (g, E) => { E.cash(-1000); E.customers(6, 3); return t('"Ördek kampanyası" tuttu'); } },
      { label: t('Görmezden gel'), do: (g, E) => { if (g.isMayor) E.happy(-3); } },
    ],
  },
  {
    id: 'hospital_wing', emoji: '🏥', minLevel: 48, def: 1,
    title: t('Hastaneye yeni çocuk servisi'),
    text: t('Başhekim, çocuk servisinin yetersiz olduğunu anlatıyor. "Bir hayırsever çıksa adını kapıya yazarız" diyor.'),
    choices: [
      { label: t('Servisi baştan yaptır ($60K)'), cost: 60000, do: (g, E) => { E.cash(-60000); E.happy(6); E.influence(6); charity(g); } },
      { label: t('Oyuncak ve tıbbi cihaz bağışla ($10K)'), cost: 10000, do: (g, E) => { E.cash(-10000); E.happy(2); E.influence(2); charity(g); } },
      { label: t('Belediyeye yönlendir'), do: () => '' },
    ],
  },
  {
    id: 'former_teacher', emoji: '🍎', minLevel: 40, once: true, def: 0,
    title: t('İlkokul öğretmenin plazaya geldi'),
    text: t('Emekli öğretmenin Saadet Hanım resepsiyonda bekliyor. Elinde senin 3. sınıfta yazdığın "Büyüyünce ne olacağım" kompozisyonu var.'),
    choices: [
      { label: t('Odana davet et, çay söyle'), do: (g, E) => { E.stress(-5); E.family(2); return t('Kompozisyonda "bakkal olacağım" yazıyormuş'); } },
      { label: t('Okula kütüphane yaptır ($15K)'), cost: 15000, do: (g, E) => { E.cash(-15000); E.happy(3); E.influence(3); E.stress(-3); charity(g); } },
    ],
  },
];

CARDS.push(...MORE);
