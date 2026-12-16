# Plan 2.0 — Dört dönem, dört arayüz

**Kararlar (16 Aralık):** yaş sınırı 12+ (kumar ve metres yok; yerine kaldıraçlı/riskli yatırım ve sosyete israfı),
Sv.40+ ana ekran panel + küçük 2B canlı market görünümü, ilk adım tarayıcı prototipleri, anma sonuçlarında Kumarbaz yerine Unutulan Patron.

Kaynak: kullanıcının 16 Aralık 2026 notları. Kural: önce plan + tarayıcı prototipi, onaydan sonra oyuna eklenir.

## 0. Bugünkü sorunlar (tespit)

| Sorun | Sebep (koddan) | Çözüm |
|---|---|---|
| Sv.45+ haritada kasma | Plaza + 3D şehir + mekân sahneleri + kasabalılar + trafik aynı anda çiziliyor; ekranın çoğu artık 3D'ye gerek duymuyor | Dönem 2'den itibaren ana ekran 2B panel; 3D market yalnız "Markete git" deyince ya da küçük canlı önizleme olarak |
| Borsada "Ucuzcu" hissen %0 | Tablette alınan şube `BUSINESSES.branch3` ("Ucuzcu Kardeşler Market") ile borsadaki `FINANCE.companies.ucuzcu` ayrı kayıtlar | Borsadaki şirketin adı **Macros Market Zinciri** olur (ayrı, büyük rakip zincir); karışıklık biter |
| Görevler tutarsız ("Kasadan para topla" holding patronuna) | `goals.rollQuests` tek havuzdan seçiyor, seviye/genel müdür durumuna bakmıyor | Her dönemin kendi görev havuzu; genel müdür varken market görevleri çıkmaz |
| Günlük kararlar tekrar ediyor, bazen saçma | 121 kart tek havuzda; yakın zamanda görülen kart hafızası yok, koşullar zayıf | Seviye bandı + "son N günde görüldü" yasağı + hikâye zincirleri + değişkenli kartlar (bkz. §4) |
| Önemli açılımlar anlaşılmıyor | Reyon açılması ile holding kurulması aynı küçük bildirimle geliyor | Büyük açılımlar için tam ekran "Yeni dönem / Yeni güç" sahnesi + Gelişmeler zaman çizelgesi |
| Sv.66+ "Günü tamamla" ile hızla geçiliyor, Sv.85+ yapacak şey yok | Tecrübe pasif ciroyla geliyor; geç oyunda içerik az | Geç dönemde tecrübe kararlardan ve hedeflerden gelir; dönem hedefleri tamamlanmadan dönem geçilmez |
| Arsa, inşaat, kira sabit | `HOUSING.plotPrice` 3000 sabit, `types[].cost/rent` sabit | §5'teki ölçekleme |

## 1. Dört dönem

Oyunun yaşı = seviye. Her dönemin kendi ekranı, hikâyesi, görevleri ve karar havuzu var.

| Dönem | Seviye | Hikâye | Ana ekran | Ölçüler (üst çubuk) |
|---|---|---|---|---|
| 0 · Başlangıç | yeni oyun | Doğum, eğitim, aile, kasabaya varış (§1a) | Resimli hikâye ekranları | — |
| 1 · Esnaf | 1–40 | Marketi kendi kendine para kazanır hâle getir | Bugünkü 3D market (değişmez) | Para, memnuniyet, müşteri |
| 2 · Patron | 40–66 | Holding, kulüp (lig, kasa), siyaset (kaos, usulsüzlük), sosyal hayat | **Telefon/Ofis paneli** (2B kartlar) | Para, Nüfuz, Halk, İlişkiler, Sağlık, Risk |
| 3 · Baron | 66–85 | Borsa, kaldıraçlı işlem, manipülasyon, sosyete, güç oyunları | **Finans terminali** (koyu, grafikli) | Servet, Risk (hukuk), İtibar, Sağlık, İlişkiler |
| 4 · Miras | 85–100 | Sağlık, aile, vakıf/üniversite, son siyasi kararlar | **Hayat günlüğü / zaman çizelgesi** (sakin, kâğıt dokulu) | Sağlık, Aile, Vicdan, Miras |
| Son | 100 | Ölüm ve anılma | Anma sahnesi + hayat özeti | — |

### Bu tür oyunlardan alınan arayüz kalıpları (kopya değil, tür kalıbı)
- **Hayat simülasyonları (yaş = ilerleme):** her gün birkaç olay kartı, alt kısımda kategoriler (İşler, İlişkiler, Varlıklar, Aktiviteler), üstte durum çubukları. Dönem 2 ve 4'e uygun.
- **Kaydırmalı karar oyunları:** tek kart, iki seçenek, 4 dengeli ölçü; ölçü sıfıra/aşırıya giderse kötü sonuç. Hızlı günlük kararlar için uygun.
- **Menajerlik oyunlarının gelen kutusu:** e-posta gibi sıralanan haberler ve kararlar, okunmamış rozeti, "yanıt bekleyen" etiketi. Haberler + işletme kararları için.
- **Tycoon panoları:** işletme kartları, günlük gelir oku, tek dokunuşla yükseltme. Holding sekmesi için.
- **Borsa uygulamaları:** mum grafiği, portföy dağılım halkası, al/sat hızlı düğmeleri. Dönem 3 için.

## 1a. Dönem 0 · Başlangıç hikâyesi (yeni oyun, karakter editöründen önce)

Amaç: oyuncu marketi açmadan önce kim olduğunu, neden bu kasabada olduğunu bilsin; karaktere bağ kursun.
Süre 1–2 dakika, her ekran bir resim + 2–3 cümle (+ gerekirse seçim). İstenirse "Atla".
Akış: **İsim → Dönem 0 (5 kısa ekran) → Karakter editörü (görünüm hikâyeye uygun gelir) → Sv.1 market.**

Ekranlar: 1) Doğum ve aile · 2) Çocukluk · 3) Okul/gençlik · 4) Kırılma anı · 5) Kasabaya varış ve "kendi işimi kuracağım" kararı.

**Seçim yöntemi (karar, 16 Aralık): hayat seçimleriyle.** Doğum ve aile rastgele (esnaf, çiftçi, şehirli memur, gurbetçi, yetiştirme yurdu).
Çocukluk ve gençlikte 4'er seçenek puan toplar; kırılma anında en olası 4 senaryonun kırılma olayı seçenek olarak gelir ve seçilen kesinleşir.
Oyuncu senaryo listesini görmez. Seçenek metinleri aileye uyar (yurtta büyüyene "ailemin tezgâhı" denmez), aileyle çelişen senaryolar
elenir (ör. Kepenk Kapatanın Çocuğu yurt, gurbet ve şehirli memur ailede çıkmaz). Sonda bir kez "Başka bir hayat" denebilir; "Atla" rastgele atar.
Rastgele seçimle 9.000 denemede her senaryo %7–15 arası çıkıyor, çelişki yok (prototip: `proto/origin.js`, `originSim()`).

### 9 başlangıç senaryosu

| # | Senaryo | Doğum, aile | Eğitim, gençlik | Kırılma anı | Neden kasaba, neden market | Başlangıç etkisi (küçük) | İleride geri dönüş |
|---|---|---|---|---|---|---|---|
| 1 | 🧓 Bakkalın Torunu | Kasabada, dedenin bakkalının üstündeki evde | Okuldan sonra tezgâhta; müşterilerin adını bilirsin | Dede vefat eder, bakkal kepenk kapatır | Dükkânı yeniden açmaya dönersin | Memnuniyet hızlı artar | Dedenin müdavimi Fatma Teyze kartları |
| 2 | 🚜 Köyden Gelen | Komşu köyde çiftçi ailesi | Tarla, hayvan, pazar yolu; ziraat lisesi | Kuraklık yılı; ailenin ürünü elde kalır | Köyün ürününü kasabada sen satacaksın | Sebze tedarik maliyeti düşük | "Köy yolu" projesi, babanın traktörü |
| 3 | 🏙️ Şehirden Kaçan Mühendis | Büyük şehirde memur ailesi | Mühendislik, plaza işi, fazla mesai | Tükenmişlik; bir sabah istifa | Tatilde gördüğün sakin kasabaya yerleşirsin | Çalışanlar biraz daha hızlı | Eski patron Dönem 2'de iş teklifiyle gelir |
| 4 | 🔒 Kepenk Kapatanın Çocuğu | Kasabada esnaf aile | Babanın dükkânında büyürsün | Büyük zincir **Macros** açılır, baban batar | "Bir gün Macros'u alacağım" | Başlangıçta biraz daha az para, daha çok tecrübe | Dönem 3'te Macros'u devralma hikâyesi (intikam ya da barış) |
| 5 | 📚 Burslu Çocuk | Yetiştirme yurdunda büyürsün | Kasabadaki bir vakfın bursuyla okursun | Mezuniyette vakfın kurucusu "Bu kasabaya bir şey bırak" der | Borcunu kasabaya ödemek için gelirsin | Halk/memnuniyet desteği | Dönem 4'te vakıf/burs kararı; Velinimet sonuna yakınlık |
| 6 | 📣 Pazarcının Çocuğu | Semt pazarında tezgâh ailesi | Bağırarak fiyat söylemeyi pazarda öğrenirsin | Belediye pazarı kaldırır | Pazarın müşterilerini kapalı dükkâna taşırsın | Kasa ve satış biraz hızlı | Pazar esnafının seçim desteği (Dönem 2) |
| 7 | ⚽ Yarım Kalan Futbolcu | Kasabada, maç günleri stadyumda | Kasaba Spor altyapısında yıldız adayı | Diz sakatlığı; kariyer biter | Stadyumun yakınına dükkân açarsın | Maç günleri ek müşteri | Dönem 2'de kulübe dönüş: sponsor, başkan |
| 8 | ✈️ Gurbetten Dönen | Yurt dışında çalışan ailenin çocuğu | İki dil, iki kültür; tatillerde kasaba | Aile "artık memlekete dönelim" der | Birikimle aile kasabasında iş kurarsın | Başlangıç parası biraz fazla | Yurt dışındaki akraba: ithal ürün ve yatırım kartları |
| 9 | 🍎 Atanan Öğretmen | Başka şehirde öğretmen ailesi | Öğretmen olursun, kasabaya atanırsın | Okulun kantinini işletme teklifi | Kantin büyür, markete dönüşür | Nüfuz/itibar desteği | Eski öğrenciler seçmen ve çalışan olur (Dönem 2) |

Kurallar:
- Etkiler küçük tutulur (%5–10 civarı); hiçbir senaryo diğerinden açıkça güçlü değildir.
- Senaryo `game.origin` olarak saklanır: ajanda kartları, haberler, Dönem 4 anıları ve Sv.100 anma konuşması ona atıf yapar (ör. Bakkalın Torunu: "Dedesinin bakkalından bir imparatorluk çıkardı").
- Karakter editörü senaryoya uygun varsayılanla açılır (futbolcu forma rengi, öğretmen gözlük vb.); oyuncu değiştirebilir.

## 1b. Dönem 1 · Esnaf (Sv.1–40) iyileştirmeleri

3D market aynen kalır; üstüne hikâye, insanlar ve sonraki dönemlere hazırlık eklenir (prototip: `proto/esnaf.js`).

1. **Müdavimler ve veresiye defteri:** 8 adlı müdavim (Ayşe Teyze, Rıza Hoca, Mert, Kamil Usta, Hemşire Selin, Hasan Ağa, Gülsüm Hanım, "Yeni yüz"). Markette başlarında simgeyle dolaşır, ♥ ilişki puanı, her birinin ileriki dönemlere bağlantısı var. Veresiye defteri: kim ne kadar borçlu, kaç gündür; Hatırlat (ödeme ihtimali kişiliğe bağlı) / Sil (vicdan ↑, ♥ ↑) / defteri kapat.
2. **Rakip Macros (Sv.15):** "Yeni yüz"ün Macros'un pazar araştırmacısı olduğu ortaya çıkar. Üstte pazar payı göstergesi; günde bir hamle (fiyat eşitle, sadakat kartı, yerel ürün haftası). Macros'un hamleleri günün kararı olarak gelir (toptancını ister, kasiyerine teklif yapar). Sv.40'ta payın %60+ ise Macros kasaba şubesini kapatır (Patron'da ilk şube olarak devralınır), değilse hesaplaşma sonraki dönemlere kalır.
3. **Dört perde:** Bakkal (1–10), Market (11–20), Süpermarket (21–30), Zincirin eşiği (31–40). Her perdenin 3 hedefi ve sonunda gazete kupürü + müdavim sözüyle kısa sahne; açılan yenilikler sahnede anlatılır.
4. **Günde bir karar:** seviye bandına ve takvime bağlı, 20 gün tekrar etmeyen kartlar (harçlık yetmedi, SKT yakın ürün, yağmur, küçük hırsız, köyün domatesi, Kamil Usta'nın borcu, bayram arifesi, Macros hamleleri, Mert'in iş başvurusu, genel müdür adayı…).
5. **Esnaf görevleri:** günlük 3 görev yalnız market dilinde (Ayşe Teyze'nin sabah servisi, veresiye tahsilatı, Macros'tan müşteri geri kazan…).
6. **Küçük eklemeler:** takvim ve hava (yağmur, kar, sıcak, okul açılışı, bayram, panayır: talebi değiştirir), müşteri istek defteri (3 istek → ürün açılır), çalışan kişilikleri ve ⭐ yıldız çalışan (ileride müdür/GM), başlangıç hikâyesinin ilk güne yansıması (9 senaryonun her birine özel ilk gün sahnesi ve küçük etki).

### Sv.30–40 görünüm alternatifleri

Sorun: Sv.30'dan sonra dört salon + depo tek kamerada; her şey küçülüyor, telefon ısınıyor, oyuncu darboğazı göremiyor.

| Seçenek | Nasıl | Artı | Eksi |
|---|---|---|---|
| **A · Kat planı** | Sv.30+ ana görünüm üstten 2D plan; renkler darboğaz (kırmızı boş raf, uzun kuyruk); dokununca 3D o bölüme yaklaşır | En hafif; yönetim hissi | 3D'nin sıcaklığı azalır |
| **B · Yarım ekran** | Üstte tek salon 3D, altta bölüm kartları (raf %, kuyruk, depo); karta dokununca kamera o salona geçer | Görüntü + kontrol birlikte; 3D yalnız tek salon çizilir | Ekran bölünür |
| **C · Kameralar** | Dört bölüm küçük "güvenlik kamerası" kutularında; dokunulan büyür (B'ye geçer) | Patron dönemindeki kamera paneline doğal köprü; düşük çözünürlüklü kutular ucuz | Küçük kutular detay göstermez |

**Öneri: B + C birlikte** (varsayılan B, tek dokunuşla C'ye; Sv.40'ta C, Patron panelindeki kameraya dönüşür). A, ayarlarda "performans modu" olarak kalabilir.

## 2. Dönem 2 arayüzü (40–66): "Patron telefonu"

Ofis/plaza/3D şehir yerine tek ekran:

```
┌──────────────────────────────────────────┐
│ 💵 $1.2M  🏛️ Nüfuz 62  ❤️ Halk 71  👪 78  🩺 85 │  ← ölçüler
│ Gün 214 · 14:20  [⏩] [⏭️ 💎8]                  │
├──────────────────────────────────────────┤
│ 📥 Bugün (3 karar · 1 haber · 1 davet)          │
│  ┌ kart: "Kızın okulda kavga etti" [Git][Ara] ┐ │
│  ┌ kart: "Gazeteci arıyor" [Konuş][Reddet]   ┐ │
├──────────────────────────────────────────┤
│ 🏢 İşletmeler  ⚽ Kulüp  🗳️ Siyaset  👤 Hayatım  📰 Haberler │ ← alt sekmeler
└──────────────────────────────────────────┘
```

- **Bugün:** günün kararları ajanda sırasıyla; saat ilerledikçe yeni kart düşer. Mekâna gitmek = karttaki "Git" (şoför, 20 dk), mekân iç sahnesi küçük resim/illüstrasyon olarak.
- **Hayatım:** eş/sevgili, çocuklar, arkadaşlar, doktor, spor salonu, kişisel bakım, tatil, sosyete etkinlikleri (ev/yat partisi). Her kişi bir kart: ilişki çubuğu + aksiyonlar (vakit geçir, hediye, tartış...).
- **Canlı market kutusu:** panelin üstünde küçük 2B görünüm: güvenlik kamerası (kuşbakışı noktalar hâlinde müşteriler, kasa kuyruğu) ya da günün ciro grafiği; dokununca ikisi arasında geçer. 3D çizilmez.
- **Markete git:** 3D market yalnız buradan açılır; dönünce panel. Kasma sorunu burada çözülür.
- Kararların seçilen yöne göre dallanması: siyasete ağırlık verirsen siyaset kartları, kulübe ağırlık verirsen spor kartları sıklaşır ("ilgi ağırlığı").

## 3. Sosyal hayat (Dönem 2'den itibaren)

| Alan | Açılır | Örnek akış | Etkiler |
|---|---|---|---|
| Sevgili → eş | Sv.42 | Tanışma (3 aday) → randevular → evlilik teklifi → düğün (masraf + Halk) | İlişkiler, Mutluluk |
| Çocuk | evlilikten sonra | Doğum → okul seçimi (devlet/özel/yurt dışı) → ergenlik krizleri → çocuğun meslek seçimi (Dönem 4'te varis) | Aile, miras |
| Arkadaş | Sv.40 | Eski okul arkadaşı borç ister / ortaklık önerir / ihanet eder | Para, güven |
| Sosyete | Sv.50 | Ev partisi → yat partisi → gala; bazen yatırımcı/politikacı bağlantısı (network), çoğunlukla para israfı, aile ihmali ve "şımarık zengin" haberi | Para, Nüfuz (+/−), Aile, Halk |
| Sağlık | Sv.45 | Doktor kontrolü atlanırsa hastalık riski artar; stres = çok çalışma + skandal | Sağlık (Dönem 4'te belirleyici) |
| Spor / bakım | Sv.40 | Spor salonu, berber, terzi: küçük masraf, Sağlık ve Halk'a etki | Sağlık, İtibar |
| Riskli yatırım | Sv.66 | Kaldıraçlı işlem, kripto benzeri spekülatif fon, "kesin bilgi" tüyosu; büyük kazanç ya da batış + risk iştahı sayacı | Para, Risk, Aile |

Her alan 3–6 adımlık **hikâye zinciri**: adımlar günlere yayılır, önceki seçim sonraki kartı belirler (`followup` mekanizması zaten var).

## 3a. Siyaset (Dönem 2'de ayrıntılı): kaos ve usulsüzlük

Siyaset sekmesi: anket, seçim takvimi, meclis dengesi, belediye bütçesi ve **hukuki risk** (⚖️, Dönem 2 ölçülerine eklenir).
Kartların çoğunda üç tür yol var: **temiz** (yavaş, pahalı, güvenli), **kirli** (hızlı, kârlı, risk ↑) ve **ihbar/ifşa** (rakibin usulsüzlüğünü yakala).

| Tür | Örnek kartlar | Kirli yol | Temiz / ifşa yolu |
|---|---|---|---|
| Kaos | Sel felaketi, çöp grevi, meclis kavgası, sokak protestosu, elektrik kesintisi, seçim gecesi itiraz | Suçu rakibe at, basını sustur | Sahaya in, şeffaf açıklama, yardım kampanyası |
| Seçim usulsüzlüğü | Oy satın alma teklifi, seçmen listesine hayalet seçmen, sandık görevlisi ayarlama | Kabul: oy ↑, risk ↑↑, sonra "seçim iptali" takip kartı | Reddet ya da kanıtla YSK'ya bildir |
| İhale | Belediye ihalesini yakın firmaya, kömür/erzak dağıtımı, imar affı | Komisyon al: para ↑, risk ↑, gazeteci takip kartı | Açık ihale, canlı yayın |
| Kayırma | Akrabaya kadro, yandaş gazeteye ilan, meclis üyesine villa izni | Sadakat ↑, halk ↓ (yakalanırsa) | Liyakat, halk ↑ yavaş |
| Rakibin usulsüzlüğü | Muhalefet adayının sahte diploması, rakip belediyenin kayıp bütçesi | Şantaj: rakip çekilir ama sana borçlu | İfşa et: halk ↑, rakip düşman olur, misilleme riski |

Takip zinciri: kirli seçim → 3–10 gün sonra gazeteci → savcılık → dava (mevcut `legal` hapis/kayyum akışı). Temiz seçimlerin ödülü gecikmeli "dürüst başkan" haberleri ve seçimde güven oyu.

## 3b. Spor kulübü: lig sistemi ve ayrı kulüp kasası

- **Ligler:** 3. Lig → 2. Lig → 1. Lig, her biri 8 takım. Sezon 7 maç (tek devre), maç her 2 günde (sezon 14 gün ≈ 7 ay).
  Her ligde **ilk 2 takım üst lige çıkar, son 2 takım düşer**. Kulüp 3. Lig'den başlar.
- **Avrupa:** 1. Lig'i 1. veya 2. bitirince gelecek sezon Avrupa kupası: 3 eleme turu + final (her tur ayrı maç kartı, büyük ödül ve taraftar).
- **Kulüp kasası (oyuncunun parasından ayrı):** gelirler bağışlar (iş insanları, taraftar derneği), reklam/sponsor anlaşmaları, forma satışı (taraftar sevgisine ve lige bağlı), bilet, lig ve kupa ödülleri, şampiyonluk primi, Avrupa ödülleri. Giderler maaş, transfer, tesis.
  Oyuncu kendi cebinden para koyamaz; kasa eksiye düşerse yönetim krizi kartları (puan silme, satış zorunluluğu, kayyum heyeti).
- **Transfer:** sezon arası transfer penceresi: kulüp kasasıyla oyuncu al/sat; oyuncunun gücü, maaşı, sakatlık riski. Şampiyonlukla gelen nakit transfere gider.
- **Roller:** taraftar/sponsor → yönetim kurulu üyesi → kulüp başkanı (her sezon sonu seçim). Başkanken transfer ve bütçe kararları senin.
- **3 dönem kuralı:** 3 sezon yönetimde ya da başkanlıkta kalınca usulsüzlük kartları açılır:
  - Yapma fırsatları: menajerden transfer komisyonu, bilet gelirini gizleme, stadyum ihalesi, maç sonucu ayarlama teklifi (en ağır risk).
  - Yakalama fırsatları: başka bir yöneticinin komisyonunu fark etme → federasyona bildir (itibar ↑, düşman), sus (sadakat), şantaj (risk).
  - Yakalanırsan: kulübe puan silme cezası, küme düşme, kendi siyasi itibarına yansıma.

## 4. Karar motoru: tekrar ve saçmalığı önleme

1. **Seviye bandı:** her kart `minLevel/maxLevel`; dönem dışı kart çıkmaz.
2. **Görüldü hafızası:** kart bir kez çıkınca `cooldown` gün (varsayılan 20) tekrar gelmez; tek seferlik kartlar `once: true`.
3. **Koşul ağı:** kart, durumla tutarlı olmalı (`when`): eşin yoksa "eşin kızdı" gelmez, kulüp yoksa maç kartı gelmez.
4. **Değişkenler:** isim, tutar, mekân, kişi havuzu → aynı kart farklı hikâye gibi okunur.
5. **Zincirler:** tek tek kart yerine çok adımlı hikâyeler (seçim → 2 gün sonra sonuç).
6. **İlgi ağırlığı:** oyuncunun sık seçtiği alanın kartları daha sık çıkar.
7. **Hedef sayı:** Dönem 2 ≈ 90, Dönem 3 ≈ 70, Dönem 4 ≈ 50 kart + sosyal hayat zincirleri (~25 zincir). Bugünkü 121 kart dönemlere dağıtılır, saçma olanlar ayıklanır.

## 5. Ekonomi ölçekleme

- **Arsa fiyatı:** `plotPrice × (1 + 2 × satılan/toplam)` → ilk arsa $3K, son arsa ~$9K; ayrıca seviye çarpanı `1 + 0.04 × (Sv − 36)`.
- **İnşaat maliyeti:** `cost × (1 + 0.035 × (Sv − tür.level))` (inşaat şirketi indirimi korunur).
- **Kira:** `rent × (1 + 0.03 × (Sv − tür.level))` + okul/klinik bonusu; eski binalar da yeni seviyeye göre kira alır (yenileme şartıyla).
- Rakamlar `HOUSING.scale` altında tek yerden ayarlanır.

## 6. Görevler ve açılımlar

- **Dönem görev havuzları:** Dönem 1 market görevleri (bugünkü); Dönem 2 "Bir işletmeyi büyüt", "Kulüp maçına git", "Eşinle akşam yemeği", "Basın açıklaması yap"; Dönem 3 "Portföyü %10 büyüt", "Bir şirkette kontrolü al"; Dönem 4 "Doktor kontrolüne git", "Vakıf bursu ver".
- Genel müdür varken market görevleri hiç çıkmaz.
- **Büyük açılım sahnesi** (tam ekran, illüstrasyon + 2–3 cümle + "Ne yapabilirim?" listesi): holding, genel müdür, kulüp, siyasete giriş, başkan adaylığı, borsa, kendi banka, halka arz, vakıf, son dönem. Küçük açılımlar (reyon, çalışan) bugünkü gibi bildirim.
- **Gelişmeler** sayfası: açılan her şeyin zaman çizelgesi, dokununca "nasıl kullanılır".

## 7. Geç oyun temposu (66+)

- Tecrübe artık pasif cirodan değil; kararlar, zincir sonuçları ve dönem hedeflerinden gelir.
- Her dönemin 4–6 **dönem hedefi** var; tamamlanmadan bir sonraki döneme (66, 85) geçilmez.
- "Günü tamamla" geç dönemde kararları otomatik "cevapsız" geçer → olumsuz sonuçlar; yani hızla geçmek bedava değil.

## 8. Dönem 3 (66–85): "Finans terminali"

- Koyu tema, üstte portföy değeri ve günlük değişim, ortada seçili hissenin grafiği.
- **Borsa oyunları:** al/sat, açığa satış, içeriden bilgi (hukuk riski), söylenti yayma (manipülasyon: gazeteye para ver → fiyat düşer → topla), birleşme/devralma.
- **Kaldıraç:** pozisyon açarken 1×/2×/5×/10× seçimi; fiyat ters giderse teminat çağrısı, kapatılmazsa pozisyon tasfiye. Risk iştahı sayacı yükseldikçe aile ve sağlık kartları tetiklenir. "Kumar" kelimesi kullanılmaz.
- **Sosyete:** yat partisi, gala, özel jet; network şansı ile israf arasında seçim.
- Alt sekmeler (her dönem aynı iskelet): **Bugün** (borsa, siyaset, kulüp, aile, sağlık kartları tek listede) · **Piyasa** (borsa + güç oyunları) · **Şehir** (siyaset, kulüp, holding özeti) · **Sosyete** · **Hayatım** (aile, arkadaşlar, sağlık).
- Baron dönemine özgü kartlar: kampanyaya "bağış" karşılığı ihale, 3. dönem için kural değiştirme, kulübe yıldız transferi, çocuğun yurt dışı eğitimi, borsa yüzünden uykusuzluk.
- **Siyaset ve kulüp devam eder ama seyrekleşir:** Dönem 2'deki ayrıntılı süreçler (seçim, kaos, usulsüzlük, lig, transfer, Avrupa) sürer; bu kartların günlük çıkma ağırlığı yarıya iner (günde en fazla 1 siyaset + 1 kulüp kartı). Sezonlar ve seçimler arka planda işler, yalnız önemli anlar (final, seçim gecesi, soruşturma) karta düşer.
- **Sosyete (genişletilmiş):** çoğu israf, bazıları bağlantı (network), bazıları sağlığı yorar. Her etkinlik **parti sayacını** artırır.

| Etkinlik | Maliyet | Olası kazanç | Olası zarar |
|---|---|---|---|
| 🛥️ Yat partisi | çok yüksek | bakan/yatırımcı bağlantısı | israf haberi, aile ihmali, sağlık |
| 🎨 Sanat müzayedesi | yüksek | eser değerlenir ya da sahte çıkar | dolandırılma |
| 🏇 Yarış atı sahibi olmak | yüksek + bakım | kupa, prestij, network | at sakatlanır, sürekli gider |
| ⛳ Golf/yat kulübü üyeliği | yıllık aidat | haftalık "kulüpte tanıştığın" fırsat kartları | aidat, zaman |
| 🏝️ Özel ada tatili | çok yüksek | aile ↑ (aile götürülürse) | basın: "halk zorda, o adada" |
| 🏎️ Lüks araba koleksiyonu | yüksek | itibar | hız tutkusu → kaza riski |
| 📸 Magazin röportajı / ünlü dostluk | düşük | tanınırlık, halk ↑ | skandal, aile kıskançlığı |
| 🥂 Sabaha kadar gala | orta | tek gecelik bağlantı | sağlık ↓, ertesi gün kararlar kötü |
| 🎗️ Hayır gecesi | bağış | vicdan ↑, itibar ↑ | yok (en "temiz" etkinlik) |

## 9. Dönem 4 (85–100): "Hayat günlüğü"

- Sakin, kâğıt dokulu zaman çizelgesi: her gün 1–3 anlamlı karar.
- Seçmeli yollar: vakıf kur / kurma, üniversite kur, mirası kime bırak (çocuk, vakıf, devlet, kimse), son seçim kampanyası ya da siyasetten çekilme, eski düşmanlarla barışma.
- Sağlık belirleyici: sağlık düşükse olaylar hastane kartlarına döner.

## 10. Sv.100: ölüm ve anılma

Hayat boyunca biriken gizli puanlar: **Servet, Vicdan (iyi/kötü), Aile, Halk/Nüfuz, Sağlık, Miras (vakıf/bağış)**. Son ekranda en baskın birleşime göre anılma (taslak, 7 sonuç):

| Sonuç | Koşul (özet) |
|---|---|
| 🕊️ Kasabanın Velinimeti | Vicdan yüksek + Miras yüksek (vakıf/üniversite) |
| 👑 Efsanevi Patron | Servet çok yüksek + Halk yüksek + Vicdan orta |
| 👨‍👩‍👧 Sevilen Aile Büyüğü | Aile çok yüksek, Servet orta |
| 🏛️ Halkın Adamı | Nüfuz/Halk çok yüksek, uzun başkanlık |
| 🦈 Acımasız Baron | Servet yüksek + Vicdan düşük (manipülasyon, rüşvet) |
| 🕴️ Yalnız Zengin | Servet yüksek + Aile ve İlişkiler düşük |
| 🌫️ Unutulan Patron | Hiçbir alan öne çıkmamış ya da servet erimiş (riskli yatırım, israf); cenazeye az kişi gelir |

Anma ekranı: cenaze konuşması (kim konuştu: çocuğun / rakibin / kimse), gazete manşeti, mezar taşı yazısı, hayat zaman çizelgesi; mevcut `game.legacy` ve derece buraya bağlanır.

### 10a. Erken veda (8. son): sağlığı ihmal ve aşırı parti

- Gizli **ölüm riski**: düşük sağlık, yüksek parti sayacı, lüks araba/hız seçimleri, stres (kaldıraç, soruşturma) ve atlanan doktor kontrolleriyle artar; spor, izin, check-up ile azalır.
- **Önce uyarı:** risk yükselince en az 2 uyarı kartı gelir (doktor, eşin, bir kaza atlatma). Uyarısız ölüm olmaz.
- **Ne zaman:** Sv.80–85 arası (Baron sonu) ve Miras dönemine geçişte kontrol. Ölürsen Miras dönemi oynanmaz; vasiyet ve vakıf seçilemez.
- **Biçimler:** 🏎️ trafik kazası (hız/araba), 💔 kalp krizi (stres, sağlık), 🛥️ yat partisinde kaza (parti), 🏥 ihmal edilen hastalık (kontroller).
- **Sonuç ekranı "⚡ Erken Veda":** "Mirası seçilemedi": servet mahkemelik, çocuklar ve ortaklar arasında paylaşım kavgası, holding bölünür (haber manşetleriyle anlatılır). Mezar taşı: "Hızlı yaşadı, erken gitti." Anma yine yaşanan hayata göre renklenir (ör. vicdanı yüksekse kalabalık cenaze).
- Derece cezası: erken vedada en fazla ⭐⭐.

## 11. Uygulama sırası (her adım ayrı onayla)

1. ✅ **Hızlı düzeltmeler** (17 Aralık): borsadaki zincir "Macros Market Zinciri"; günlük görevler döneme göre (`goals.js → eraOf`; Sv.40+ ajanda kararı, işletme büyütme, inşaat, mekân, borsa, banka sermayesi, şehir mülkü; genel müdür varken market görevi yok); arsa/inşaat/kira ölçekleme (`HOUSING.scale`, `housing.plotPrice/costOf/rentFor`). Ekonomi: mevduat %0,3, kendi banka %1,5 ve kredi −%50, banka ekranı gerçek oranlar (`bank.rateFactor/dailyInterest`).
2. ✅ **Tarayıcı prototipleri** (`proto/`): Başlangıç, Esnaf, Patron (kulüp ligi, siyaset), Baron (sosyete), Miras, Son (8 sonuç).
3. **Dönem 0 · Başlangıç:** yeni oyunda isimden sonra hayat hikâyesi (`game.origin`), karakter editöründen önce; 9 senaryonun küçük etkileri.
4. **Dönem 1 · Esnaf:** müdavimler + veresiye defteri, Macros rakibi (Sv.15), dört perde ve sahneleri, günde bir karar, istek defteri, çalışan kişilikleri, takvim/hava; Sv.30–40 görünüm (B + C).
5. **Dönem 2 arayüzü:** plaza ve 3D şehir yerine panel (kamera/ciro kutusu, Bugün/İşletmeler/Kulüp/Siyaset/Hayatım); kulüp ligi ve kulüp kasası; siyaset kaos/usulsüzlük kartları.
6. **Karar motoru + sosyal hayat zincirleri** (aile, arkadaş, sağlık).
7. **Dönem 3 · Baron:** finans terminali, kaldıraç, güç oyunları, sosyete ve parti sayacı.
8. **Dönem 4 · Miras + Sv.100 sonu** (7 anma + Erken Veda).
9. **Tempo:** dönem hedefleri, geç oyunda tecrübe kaynağı.

## 12. App Store yaş sınırı: 12+

- Kumar, kumarhane, bahis yok (App Store "simüle kumar" sayar). Para riske atma kaldıraçlı/spekülatif yatırımla anlatılır.
- Metres/aldatma yok. Yerine sosyete etkinlikleri (ev/yat partisi, gala): ağırlıkla ekonomik ve sosyal zarar, bazen network.
