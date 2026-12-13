# Devam notu (Claude Code için) — 14 Aralık 2026

Bu dosya uzun geliştirme sohbetinin kaldığı yeri özetler; yeni oturum (ör. kullanıcının bilgisayarında) buradan devam eder.
Genel kurallar ve sistemler: `CLAUDE.md`. Planlar: `docs/PLAN-1.1.md`, `docs/PLAN-1.2.md`. Seviye tasarımı: `docs/LEVELS.md`.
Kullanıcıyla Türkçe konuşulur; büyük değişiklikten önce seçenekler sorulur, onaydan sonra yapılır ("önce sor, sonra yap").

## Durum

- Son sürüm **1.3** (`main`, TestFlight iş akışı #58 başarılı).
  - 1.1: Salon 4, genel müdür, holding/CEO masası, siyaset 2.0 (iftira, hukuki risk, hapis), spor kulübü.
  - 1.2: harita sol taraf + uzun yol, ⚙️ Yönet alanı, tablette banka, genel müdür 2.0, plaza ofisi + sekreter + günlük ajanda +
    ilişkiler, makam aracı + Şehir Bulvarı + mekân iç sahneleri, haber sistemi (gazete, Manşet TV), toplam 121 ajanda maddesi.
  - 1.3: plazada CEO çubuğu, serbest sürüş, Sv.40+ günü elmasla tamamla (14 Aralık'tan beri her seviyede, saat başı 💎1), seçim dönemi 24 gün, kulüp adaylığı.
  - 9 Aralık (yerel oturum, Mac mini): ajanda kartı para çarpanı en fazla `CEO.scaleMax` (5×), büyük projeler `fixed: true`
    (çarpılmaz), etiketli seçeneklerde `cost` → düğmede gerçek tutar (`events.labelOf`), yetmeyen seçenek kapalı ("Yetersiz
    bakiye", `events.canPay`: nakit + mevduat + kalan kredi); `E.cash` nakdi eksiye düşürmez (önce mevduat, kalanı banka borcu),
    nakliye ücreti de. Sebep: Sv.80+ şirket değeri ~$15M → çarpan ~38 → "Metro ($300K)" $11M çekiyor, nakit eksiye düşünce
    maaş ödenemiyor ve işe alma kapanıyordu. Sesler: j_quest/j_levelup/j_party/j_reward yanlış ("kaybettin") melodilerdi,
    Kenney Music Jingles'tan yükselenlerle değişti; başarıma ses (`achieve` → j_achieve). Kutlamada disko müziği
    `music.cue('party')` ile hemen başlar (kutlama sırasında `game.update` erken döndüğü için `react` çağrılmıyordu).
  - 14 Aralık (dal `feat/depo-iade-elmas-kutlama-sac`): depo köşesindeki boş kasaların yanında ↩️ iade alanı (`ReturnSpot`,
    `Pallet.takeBack`): elindeki kasalar kendi paletine uçar, palet doluysa uyarı. Günü tamamla: ücretsiz hak bitince her
    seviyede kapanışa kalan her saat 💎1 (`game.finishGemCost`, `day.closeHourLeft`, `PREMIUM.finishGemsPerHour`).
    Kutlama: açık menü/paneller kapanır, plazadan markete geçilir (bitince plaza geri açılır), kamera müşterilerin ortasına
    döner (`party.focus`), kenarlar kararır, ipucu gizlenir. Saç: eklenen saç modelleri artık başa ikinci kubbe koymuyor;
    Büyücünün siyah saçı da seçilen renge boyanır, kel Kaptan'a ince saç tabanı, kasabalıya eklenen saç modelin kendi renginde.
- Yerel geliştirme (Mac mini): Node `~/.local/node`, gh `~/.local/bin` (PATH `~/.zprofile`), depo `~/Desktop/CLAUDE/MarketGame`.
- TestFlight gönderimi: önce `main`'e push (simülatör derlemesi), o bitince
  `gh api -X POST repos/hiinanoz/MarketGame/actions/workflows/ios.yml/dispatches -f ref=main -F 'inputs[testflight]=true'`.
  Aynı anda `main`'e push yapma (eşzamanlılık kuralı çalışan TestFlight işini iptal eder).
- Çeviriler: `node tools/i18n-check.mjs en` eksikleri listeler, `python3 tools/i18n-add.py dosya.json` ekler (`{ "TR": [en, de, es, fr, it, ko, ja] }`).

## Kullanıcının kararını bekleyenler

1. **Sv.40 sonrası arayüzü baştan planlamak** (kullanıcı istedi; henüz kod değişikliği yok). Sebep: geç oyunda klasik 3D harita
   kasıyor. Ölçüm (tarayıcı, 390×844): Sv.1 268 çizim çağrısı / 821 nesne; Sv.92 market önü 436 / 2.465, 42 trafik aracı;
   uzak zoom 1.342 çağrı / ~477 bin üçgen; plaza 46 çağrı. Karar belgesi sayfası:
   https://claude.ai/artifact/6MCLGvvyYkmNZgS2hVqQA6 (`docs/SENARYO-40.md` kayboldu, yeniden üretilecek; 121 kartın tablosu
   oyundan `game.events.allCards()` ile çıkarılabilir). Kararlar (öneriler kalın):
   - K1 ana ekran: **plaza + 2D şehir haritası** / sade 3D şehir / bugünkü gibi
   - K2 markete dönüş: **market bir mekân (yalnız salonlar çizilir)** / dönüş yok / bugünkü gibi
   - K3 gezme: **haritadan "git" (şoför)** / araç kalsın / ikisi
   - K4 menüler: **tek sekmeli CEO paneli** / bugünkü
   - K5 boş bekleme: **Sv.40+ gün 240→150 sn + ücretsiz "Akşama geç"** / ajanda bitince gün biter / bugünkü
   - K6 mekân içleri: **3D küçük oda kalsın** / 2D kart
   - K7 grafik: **Sv.40+ otomatik "Dengeli"** / değişmesin
   - K8 içerik: benzer maddeleri birleştirme, madde değişiklikleri (numarayla)
2. **Borsa ve borç** (kullanıcı sordu, düzeltme önerildi, onay bekliyor): hisse alınca nakit hissede kalıyor, gün sonu ödemeleri
   yalnız nakit + mevduattan; muhasebeci kredi çekiyor; hisseler kredi limitine sayılmıyor (`bank.limitParts`); hisse alımı gün
   özetinde "Mal alımı"na yazılıyor. Öneri: A) portföyün %50'si kredi limitine, B) muhasebeci nakit yetmezse önce hisse satsın
   (ayar), D) hisse alım/satımı özette ayrı satır; C) alımda "gün sonu ödemelerine yetmez" uyarısı isteğe bağlı.
3. **Reklamlar (Aşama 1):** AdMob App ID ve geçiş reklamı birim kimliği bekleniyor (Sv.5'ten önce yok, en az 3 dk arayla, Premium reklamsız).
4. **Game Center:** başarı adları App Store Connect'te girilecek.

## Test

- `npm run build`, `npx vite preview --port 4174`, Playwright betikleri (yeni oyun: `#home-continue` → `#intro-start` →
  `#avatar-done`; sonra `window.game` ile seviye/para ver, `game.update(0.05)` döngüsüyle simüle et).
- Kartların hepsini denemek: `game.events.allCards()` üzerinde her seçeneğin `do(g, game.events.effects(vars), vars)` çağrısı.
