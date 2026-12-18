import * as THREE from 'three';
import { t } from './i18n.js';
import { CLUB } from './config.js';
import { formatMoney } from './hud.js';
import { Character } from './character.js';
import { CHARACTER_NAMES } from './assets.js';

// Spor kulübü (Sv.40+): "Kasaba Spor". Sponsorluk (günlük ücret → müşteri + taraftar + nüfuz; ödeme kulüp
// kasasına reklam geliri) → yönetim kurulu, sezon sonunda başkanlık seçimi. Plan 2.0: 3. Lig'den başlar,
// ilk 2 çıkar / son 2 düşer, 1. Lig'de ilk 2 Avrupa kupasına. Kulüp kasası oyuncunun parasından ayrı:
// bilet, forma, sponsor sözleşmesi, bağış gecesi ve ödüllerle dolar; transfer ve maaş buradan.
// Yönetimde CLUB.crimeTerms sezondan sonra usulsüzlük kartları (eventcards.js) açılır.

const ROLES = { fan: 0, board: 1, president: 2 };

export class Club {
  constructor(game) {
    this.game = game;
    this.sponsor = false;
    this.donated = 0;
    this.role = 'fan';
    this.fans = 20;            // taraftarın sana sevgisi (0–100)
    this.strength = CLUB.strength;
    this.season = 1;
    this.played = 0;
    this.table = null;         // [{ name, pts, me }]
    this.results = [];         // son maçlar: { day, opp, gf, ga }
    this.history = [];         // sezon sonuçları: { season, pos, tier }
    this.tier = 2;             // 0: 1. Lig, 1: 2. Lig, 2: 3. Lig
    this.cash = CLUB.startCash; // kulüp kasası (oyuncunun parası değil)
    this.income = {};          // bu sezonun gelirleri
    this.sponsorPaid = 0;      // oyuncunun ödediği toplam sponsorluk
    this.terms = 0;            // yönetimde geçen sezon
    this.europe = null;        // { round, out }
    this.bought = [];          // transfer edilen oyuncular
    this.seasonDone = {};      // bu sezon yapılan gelir işleri
    this.penalty = 0;          // puan silme cezası (bu sezon)
    this.last = null;          // son sezon özeti
    this.gifts = {};           // bağış türü → son yapıldığı gün
    this.giftTotal = 0;        // taraftara / topluma yapılan bağışlar toplamı
    this.unseen = 0;
    this.btn = document.getElementById('club-btn');
    this.btn.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.btn.addEventListener('click', () => this.open());
    this.el = document.createElement('div');
    this.el.id = 'club';
    this.el.className = 'overlay hidden';
    this.el.innerHTML = `<div class="panel holding"><div class="sheet-head"><b>⚽ ${t('Kasaba Spor')}</b><button class="x" data-close aria-label="✕">✕</button></div><div class="club-body"></div></div>`;
    this.el.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.el.addEventListener('click', (e) => this.onClick(e));
    document.body.appendChild(this.el);
    this.body = this.el.querySelector('.club-body');
    this.root = new THREE.Group();
    this.root.position.set(CLUB.pos[0], 0, CLUB.pos[1]);
    game.scene.add(this.root);
    this.crowd = [];
    this.groundBuilt = null;
  }

  get unlocked() {
    return this.game.level >= CLUB.fromLevel;
  }

  get rank() {
    return ROLES[this.role] ?? 0;
  }

  get isMatchDay() {
    return this.game.day.day % CLUB.matchEvery === 0;
  }

  get involved() {
    return this.sponsor || this.rank > 0;
  }

  /** Market müşteri çarpanı. */
  get customerFactor() {
    if (!this.unlocked) return 1;
    let f = this.sponsor ? CLUB.sponsor.customers : 1;
    if (this.involved && this.isMatchDay && this.game.day.phase === 'open') f *= CLUB.matchCustomers;
    if (this.isMatchDay && this.game.day.phase === 'open') f *= this.game.perk?.('match') ?? 1; // Yarım Kalan Futbolcu
    return f;
  }

  /** Siyasete kalıcı nüfuz (yönetim kurulu / başkanlık). */
  get influence() {
    return this.role === 'president' ? CLUB.influence.president : this.role === 'board' ? CLUB.influence.board : 0;
  }

  sponsorCost() {
    return CLUB.sponsor.cost + this.game.level * CLUB.sponsor.perLevel;
  }

  transferCost() {
    return CLUB.transfer.cost + this.game.level * CLUB.transfer.perLevel;
  }

  get league() {
    return CLUB.leagues[this.tier];
  }

  ensureTable() {
    if (this.table) return;
    const L = this.league;
    const row = (name, extra) => ({ name, pts: 0, w: 0, d: 0, l: 0, ...extra });
    this.table = [row(t('Kasaba Spor'), { me: true, pts: -this.penalty }), ...L.teams.map((name) => row(name, { str: Math.round(L.base[0] + Math.random() * (L.base[1] - L.base[0])) }))];
  }

  sorted() {
    this.ensureTable();
    return [...this.table].sort((a, b) => b.pts - a.pts || b.w - a.w || (a.me ? -1 : 1));
  }

  get position() {
    return this.sorted().findIndex((x) => x.me) + 1;
  }

  addCash(n, kind) {
    this.cash += n;
    if (kind) this.income[kind] = (this.income[kind] ?? 0) + n;
  }

  // ---- İşlemler ----

  toggleSponsor() {
    this.sponsor = !this.sponsor;
    this.game.hud.toast(this.sponsor ? `⚽ ${t('Kasaba Spor sponsoru oldun: formanda logon, maç günleri marketine taraftar akını')}` : `⚽ ${t('Sponsorluk bitti')}`);
    this.game.save();
  }

  /** Bağışın bugünkü maliyeti (seviyeyle büyür). */
  giftCost(gift) {
    return Math.round((gift.cost + gift.perLevel * Math.max(0, this.game.level - CLUB.fromLevel)) / 100) * 100;
  }

  /** Bağış ne zaman tekrar yapılabilir (0 = şimdi). */
  giftWait(gift) {
    const last = this.gifts[gift.id];
    if (last === undefined) return 0;
    return Math.max(0, last + gift.every - this.game.day.day);
  }

  /** Taraftara / topluma bağış: para senden, taraftar sevgisi + halk + nüfuz; yönetim kurulu davetine sayılır. */
  give(id) {
    const g = this.game;
    const gift = CLUB.gifts.find((x) => x.id === id);
    if (!gift || this.giftWait(gift) > 0) return;
    const cost = this.giftCost(gift);
    if (g.money < cost) return;
    g.money -= cost;
    g.hud.setMoney(g.money);
    this.gifts[id] = g.day.day;
    this.donated += cost;
    this.giftTotal += cost;
    const E = g.events.effects({}, { fixed: true });
    E.fans(gift.fans);
    if (gift.happy && g.politics?.started) E.happy(gift.happy);
    if (gift.influence && g.politics?.started) E.influence(gift.influence);
    if (gift.club) E.clubCash(Math.round(cost * gift.club));
    if (gift.strength) {
      this.strength = Math.min(CLUB.transfer.max, this.strength + gift.strength);
      E.note(`💪 ${t('takım gücü +{n}', { n: gift.strength })}`);
    }
    if (g.news) g.news.lastCharity = g.day.day; // olumlu "hayır işi" haberi yapılabilir
    g.audio.play('coin');
    g.hud.toast(`${gift.e} ${t(gift.n)} · ${E.summary.join(' · ')}`);
    this.checkBoard();
    g.save();
  }

  /** Kulüp kasasına doğrudan bağış (her CLUB.fansPer = +1 taraftar sevgisi). */
  donate(n) {
    const g = this.game;
    if (!(n > 0) || g.money < n) return;
    g.money -= n;
    g.hud.setMoney(g.money);
    this.donated += n;
    this.addCash(n, 'bağış');
    this.fans = Math.min(100, this.fans + Math.max(1, Math.round(n / CLUB.fansPer)));
    g.audio.play('coin');
    g.hud.toast(`💝 ${t('Kulüp kasasına ${n} bağışladın', { n: formatMoney(n) })}`);
    this.checkBoard();
    g.save();
  }

  /** Sponsorluk ve bağışlar birikince yönetim kuruluna davet. */
  checkBoard() {
    const g = this.game;
    if (this.role !== 'fan' || this.sponsorPaid + this.donated < CLUB.boardAt) return;
    this.role = 'board';
    g.gainXp(200);
    g.hud.toast(`🎖️ ${t('Yönetim kuruluna davet edildin! Siyasette kalıcı nüfuz +{n}', { n: CLUB.influence.board })}`);
    g.audio.play('levelup');
  }

  /** Kulüp kasasına gelir işleri (yönetimdeyken, her biri sezonda bir). */
  incomeAct(id) {
    const g = this.game;
    if (this.rank < 1 || this.seasonDone[id]) return false;
    const L = this.league;
    let n = 0;
    if (id === 'sponsor') { n = L.sponsor; this.addCash(n, 'reklam'); }
    if (id === 'gala') { n = Math.round(L.gala * (0.7 + Math.random() * 0.6) * (1 + (g.politics?.popularity ?? 0) / 200)); this.addCash(n, 'bağış'); }
    if (id === 'shirt') { n = Math.round(L.shirt * 3 * (0.5 + this.fans / 100)); this.addCash(n, 'forma'); }
    this.seasonDone[id] = true;
    g.hud.toast(`🏦 ${t('Kulüp kasasına +${n}', { n: formatMoney(n) })}`);
    g.save();
    return true;
  }

  /** Transfer: yalnız kulüp kasasıyla, başkanken. */
  buyPlayer(id) {
    const g = this.game;
    const p = CLUB.players.find((x) => x.id === id);
    if (!p || this.role !== 'president' || this.cash < p.price || this.bought.includes(id)) return false;
    this.cash -= p.price;
    this.bought.push(id);
    this.strength = Math.min(CLUB.transfer.max, this.strength + p.s);
    this.fans = Math.min(100, this.fans + 3);
    g.hud.toast(`✍️ ${t('{name} transfer edildi · takım gücü {n}', { name: `${p.e} ${t(p.n)}`, n: this.strength })}`);
    g.save();
    return true;
  }

  changeCoach() {
    const g = this.game;
    if (this.role !== 'president' || this.cash < CLUB.coach.cost) return false;
    this.cash -= CLUB.coach.cost;
    const d = Math.round((Math.random() - 0.35) * 10);
    this.strength = Math.max(30, Math.min(CLUB.transfer.max, this.strength + d));
    g.hud.toast(`📋 ${d >= 0 ? t('Yeni teknik direktör takımı toparladı: güç +{n}', { n: d }) : t('Yeni teknik direktör tutmadı: güç −{n}', { n: -d })}`);
    g.save();
    return true;
  }

  /** Sezon sonuna (başkanlık seçimine) kalan gün. */
  get daysToElection() {
    const g = this.game;
    const left = Math.max(0, CLUB.season - this.played);
    if (!left) return 0;
    const first = g.day.day % CLUB.matchEvery === 0 ? g.day.day : g.day.day + (CLUB.matchEvery - (g.day.day % CLUB.matchEvery));
    return first + (left - 1) * CLUB.matchEvery - g.day.day;
  }

  /** Aday olunca kazanma ihtimali (kampanya dahil). */
  get winChance() {
    return Math.max(0.1, Math.min(0.9, 0.55 + (this.fans - CLUB.electionFans) / 60));
  }

  /** Yönetim kurulu üyesi sezon sonundaki seçime aday olur (kampanya ücreti şimdi). */
  declareCandidacy() {
    const g = this.game;
    if (this.role !== 'board' || this.candidate || g.money < CLUB.campaign) return false;
    g.spend(CLUB.campaign);
    this.candidate = true;
    g.hud.toast(`🗳️ ${t('Kulüp başkanlığına aday oldun! Seçim {n} gün sonra', { n: this.daysToElection })}`);
    g.save();
    return true;
  }

  /** Başkanlık seçimi sonucu. */
  runForPresident(extraChance = 0) {
    const p = Math.max(0.1, Math.min(0.9, 0.45 + (this.fans - CLUB.electionFans) / 60 + extraChance));
    const won = Math.random() < p;
    if (won) {
      this.role = 'president';
      this.game.gainXp(400);
      this.game.audio.play('levelup');
    }
    this.game.save();
    return won;
  }

  // ---- Zaman ----

  update(dt) {
    const g = this.game;
    const show = this.unlocked;
    this.btn.classList.toggle('hidden', !show);
    if (!show) return;
    this.buildGround();
    const crowd = this.isMatchDay && g.day.phase === 'open';
    if (crowd && !this.crowd.length) this.spawnCrowd();
    if (!crowd && this.crowd.length) this.removeCrowd();
    for (const c of this.crowd) c.update(dt);
    if (this.isOpen) {
      this.tick = (this.tick ?? 0) + dt;
      if (this.tick > 1.5) {
        this.tick = 0;
        this.render();
      }
    }
  }

  endOfDay(today) {
    const g = this.game;
    if (!this.unlocked) return;
    const info = {};
    if (this.sponsor) {
      const c = this.sponsorCost();
      if (g.money >= c) {
        g.money -= c;
        this.sponsorPaid += c;
        this.addCash(c, 'reklam');
        this.checkBoard();
        this.fans = Math.min(100, this.fans + CLUB.sponsor.fans);
        if (g.politics?.started) g.politics.temp += CLUB.sponsor.influence;
        info.sponsor = c;
      } else {
        this.sponsor = false;
        g.hud.toast(t('⚽ Sponsorluk ödenemedi, bitti'));
      }
    }
    if (this.isMatchDay) info.match = this.playMatch();
    if (this.played >= CLUB.season) info.season = this.endSeason();
    if (Object.keys(info).length) today.club = info;
  }

  playMatch() {
    this.ensureTable();
    const rivals = this.table.filter((x) => !x.me);
    const opp = rivals[this.played % rivals.length];
    const diff = this.strength - opp.str;
    const pWin = Math.max(0.08, Math.min(0.85, 0.38 + diff / 70));
    const r = Math.random();
    let gf; let ga;
    if (r < pWin) {
      ga = Math.floor(Math.random() * 2);
      gf = ga + 1 + Math.floor(Math.random() * 2);
    } else if (r < pWin + 0.25) {
      gf = ga = Math.floor(Math.random() * 3);
    } else {
      gf = Math.floor(Math.random() * 2);
      ga = gf + 1 + Math.floor(Math.random() * 2);
    }
    const me = this.table.find((x) => x.me);
    const rec = (row, res) => { if (res === 'w') { row.pts += 3; row.w++; } else if (res === 'd') { row.pts += 1; row.d++; } else row.l++; };
    const out = gf > ga ? 'w' : gf === ga ? 'd' : 'l';
    rec(me, out);
    rec(opp, out === 'w' ? 'l' : out === 'l' ? 'w' : 'd');
    // Diğer maçlar: kalan altı takım ikişer eşleşir
    const others = rivals.filter((x) => x !== opp).sort(() => Math.random() - 0.5);
    for (let i = 0; i + 1 < others.length; i += 2) {
      const a = others[i], b = others[i + 1];
      const p = Math.max(0.08, Math.min(0.85, 0.38 + (a.str - b.str) / 70));
      const q = Math.random();
      const x = q < p ? 'w' : q < p + 0.24 ? 'd' : 'l';
      rec(a, x);
      rec(b, x === 'w' ? 'l' : x === 'l' ? 'w' : 'd');
    }
    if (this.involved) this.fans = Math.max(0, Math.min(100, this.fans + (gf > ga ? 2 : gf < ga ? -1 : 0)));
    // Kulüp kasası: bilet + forma gelir, maaş gider
    const L = this.league;
    this.addCash(Math.round(L.ticket * (0.6 + this.fans / 100)), 'bilet');
    this.addCash(Math.round(L.shirt * (0.4 + this.fans / 80) * (out === 'w' ? 1.3 : 1)), 'forma');
    this.addCash(-Math.round(this.strength * CLUB.wage), 'maaş');
    this.played++;
    if (this.europe && !this.europe.out && this.europe.round < 4 && this.played % 2 === 1) this.playEurope();
    const res = { day: this.game.day.day, opp: opp.name, gf, ga };
    this.results.unshift(res);
    this.results.length = Math.min(this.results.length, 5);
    if (this.involved) this.game.hud.toast(`⚽ ${t('Kasaba Spor')} ${gf}–${ga} ${opp.name}`);
    return res;
  }

  /** Avrupa kupası turu (1. Lig'de ilk 2 bitirince gelecek sezon). */
  playEurope() {
    const g = this.game;
    const E = this.europe;
    const names = [t('1. eleme'), t('2. eleme'), t('Çeyrek final'), t('Final')];
    const opp = 70 + E.round * 5;
    const win = Math.random() < Math.max(0.1, Math.min(0.8, 0.45 + (this.strength - opp) / 60));
    if (win) {
      this.addCash(CLUB.europe[E.round], 'ödül');
      this.fans = Math.min(100, this.fans + 6);
      if (g.politics?.started) g.politics.temp += 2;
      E.round++;
      if (E.round >= 4) {
        g.gainXp(800);
        g.party?.start?.(`🏆 ${t('Kasaba Spor Avrupa şampiyonu!')}`, t('Bütün kasaba sokaklarda'), 8);
      } else g.hud.toast(`🌍 ${t('{round}: turu geçtik! Kulüp kasası +${n}', { round: names[E.round - 1], n: formatMoney(CLUB.europe[E.round - 1]) })}`);
    } else {
      E.out = true;
      g.hud.toast(`🌍 ${t('{round}: Avrupa\'dan elendik', { round: names[E.round] })}`);
    }
  }

  endSeason() {
    const g = this.game;
    const pos = this.position;
    const tier = this.tier;
    const L = this.league;
    this.addCash(L.prize[pos - 1] ?? 0, 'ödül');
    let kind = 'mid';
    this.europe = null;
    if (pos <= 2 && tier > 0) {
      this.addCash(CLUB.promotion[tier], 'ödül');
      this.tier--;
      kind = 'up';
      this.fans = Math.min(100, this.fans + 12);
      if (g.politics?.started) g.politics.temp += 3;
      g.party?.start?.(`🎉 ${t('Kasaba Spor yükseldi: {league}!', { league: t(CLUB.leagues[this.tier].name) })}`, t('Yükselme primi kulüp kasasında'), 6);
    } else if (pos <= 2 && tier === 0) {
      this.europe = { round: 0, out: false };
      kind = 'eu';
      if (g.politics?.started) g.politics.temp += 4;
      g.hud.toast(`🌍 ${t('Avrupa kupasına katılma hakkı kazandık!')}`);
    } else if (pos >= CLUB.teams - 1 && tier < 2) {
      this.tier++;
      kind = 'down';
      this.fans = Math.max(0, this.fans - 15);
      if (g.politics?.started && this.rank > 0) g.politics.temp -= 2;
      g.hud.toast(`😞 ${t('Kasaba Spor küme düştü: {league}', { league: t(CLUB.leagues[this.tier].name) })}`);
    }
    // Kasa eksideyse yönetim krizi: gelecek sezon puan silme
    this.penalty = this.cash < 0 ? 3 : 0;
    if (this.penalty) {
      this.fans = Math.max(0, this.fans - 10);
      g.hud.toast(`⚠️ ${t('Kulüp kasası eksi: federasyon gelecek sezon {n} puan sildi', { n: this.penalty })}`);
    }
    if (this.rank > 0) this.terms++;
    this.last = { season: this.season, pos, tier, kind, income: this.income };
    this.income = {};
    this.seasonDone = {};
    this.history.unshift({ season: this.season, pos, tier });
    this.history.length = Math.min(this.history.length, 6);
    const good = pos <= 3;
    const bad = pos >= CLUB.teams - 2;
    if (this.rank > 0 && g.politics?.started) {
      if (good) g.politics.temp += CLUB.influence.good;
      if (bad && this.role === 'president') g.politics.temp += CLUB.influence.bad;
    }
    if (this.role === 'president') this.fans = Math.max(0, Math.min(100, this.fans + (good ? 8 : bad ? -12 : 0)));
    if (pos === 1 && this.involved && kind !== 'up') {
      g.gainXp(300);
      g.party?.start?.(`🏆 ${t('Kasaba Spor şampiyon!')}`, t('Kupa marketin vitrininde'), 6);
    }
    // Sezon sonu: başkanlık seçimi (aday olduysan sonuç hemen)
    if (this.role === 'board') {
      if (this.candidate) {
        const won = this.runForPresident(0.1);
        g.hud.toast(won ? `🎉 ${t('Kulüp başkanı oldun!')}` : `😞 ${t('Kulüp başkanlığı seçimini kaybettin')}`);
      } else g.hud.toast(`⚽ ${t('Kulüpte mevcut başkan yeniden seçildi')}`);
      this.candidate = false;
    } else if (this.role === 'president' && bad) g.events.later.push({ id: 'club_noconfidence', day: g.day.day + 1 });
    this.season++;
    this.played = 0;
    this.table = null;
    // Rakipler güçlenir/zayıflar, takım biraz geriler (transfer gerekli)
    this.strength = Math.max(35, this.strength - 2);
    return { pos, season: this.season - 1 };
  }

  // ---- Harita ----

  buildGround() {
    const big = !!this.game.politics?.projects?.stadium;
    if (this.groundBuilt === big) return;
    this.groundBuilt = big;
    for (const c of [...this.root.children]) this.root.remove(c);
    if (big) return; // belediye stadyumu (politics.js) çiziliyor
    const mat = (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.9 });
    const pitch = new THREE.Mesh(new THREE.PlaneGeometry(14, 8.5), mat(0x4caf50));
    pitch.rotation.x = -Math.PI / 2;
    pitch.position.y = 0.03;
    pitch.receiveShadow = true;
    this.root.add(pitch);
    const line = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 8.5), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    line.rotation.x = -Math.PI / 2;
    line.position.y = 0.04;
    this.root.add(line);
    for (const x of [-7, 7]) {
      const goal = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.2, 2.6), mat(0xffffff));
      goal.position.set(x, 0.6, 0);
      this.root.add(goal);
    }
    // İki yanda basamaklı tribün
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const step = new THREE.Mesh(new THREE.BoxGeometry(13, 0.4 + i * 0.4, 0.9), mat(i % 2 ? 0xc62828 : 0xfafafa));
        step.position.set(0, (0.4 + i * 0.4) / 2, side * (5.2 + i * 0.9));
        step.castShadow = true;
        step.receiveShadow = true;
        this.root.add(step);
      }
    }
  }

  spawnCrowd() {
    const models = CHARACTER_NAMES.filter((n) => n !== 'Barbarian');
    for (let i = 0; i < 12; i++) {
      const c = new Character(this.game, models[i % models.length], { look: i % 6 });
      const side = i % 2 ? 1 : -1;
      const row = Math.floor(i / 6) % 3;
      c.position.set(CLUB.pos[0] - 5 + (i % 6) * 2, 0.4 + row * 0.4 + 0.4, CLUB.pos[1] + side * (5.2 + row * 0.9));
      c.root.position.copy(c.position);
      c.heading = side > 0 ? Math.PI : 0;
      c.root.rotation.y = c.heading;
      c.busyAnim = true;
      c.play(i % 3 ? 'Cheer' : 'Idle');
      this.game.scene.add(c.root);
      this.crowd.push(c);
    }
  }

  removeCrowd() {
    for (const c of this.crowd) this.game.scene.remove(c.root);
    this.crowd = [];
  }

  // ---- Panel ----

  get isOpen() {
    return !this.el.classList.contains('hidden');
  }

  open() {
    this.unseen = 0;
    this.syncBadge();
    this.el.classList.remove('hidden');
    this.render();
  }

  close() {
    this.el.classList.add('hidden');
  }

  syncBadge() {
    this.btn.classList.toggle('alert', this.unseen > 0);
  }

  render() {
    const g = this.game;
    const m = g.money;
    this.ensureTable();
    const L = this.league;
    const roleText = { fan: t('Taraftar'), board: t('Yönetim kurulu üyesi'), president: t('Kulüp başkanı') }[this.role];
    const parts = [];
    const ladder = [t('🌍 Avrupa'), ...CLUB.leagues.map((l) => t(l.name))].map((n, i) => `<span class="${(i === 0 && this.europe) || i - 1 === this.tier ? 'on' : ''}">${n}</span>`).join('');
    parts.push(`<div class="club-ladder">${ladder}</div>
      <div class="stats">
      <div><span>🎖️ ${t('Görevin')}</span><b>${roleText}${this.rank > 0 ? ` · ${t('{n}. dönem', { n: this.terms + 1 })}` : ''}</b></div>
      <div><span>📣 ${t('Taraftar sevgisi')}</span><b>${t('%{n}', { n: Math.round(this.fans) })}</b></div>
      <div><span>💪 ${t('Takım gücü')}</span><b>${this.strength}</b></div>
      <div><span>🏆 ${t('Sezon {n}', { n: this.season })}</span><b>${t('{pos}. sıra · {n}/{max} maç', { pos: this.position, n: this.played, max: CLUB.season })}</b></div>
    </div>`);
    if (this.last) {
      const k = { up: `🎉 ${t('Üst lige çıktık!')}`, down: `😞 ${t('Küme düştük.')}`, eu: `🌍 ${t('Avrupa kupasına gidiyoruz!')}`, mid: '' }[this.last.kind];
      parts.push(`<p class="note club-last">${t('Geçen sezon: {league} {pos}. sıra', { league: t(CLUB.leagues[this.last.tier].name), pos: this.last.pos })} ${k}</p>`);
    }
    // Gündem (holding yoksa kulüp kartları burada)
    const agenda = g.events.agendaHtml('club');
    if (agenda) parts.push(`<h4>🗂️ ${t('Kulüp gündemi')}</h4>${agenda}`);
    // Kulüp kasası
    const inc = Object.entries(this.income).filter(([, v]) => v).map(([k, v]) => `<span>${t(k)} ${v < 0 ? '−' : '+'}$${formatMoney(Math.abs(v))}</span>`).join('') || `<span>${t('henüz gelir yok')}</span>`;
    parts.push(`<div class="club-cash"><div><small>🏦 ${t('Kulüp kasası')}</small><b class="${this.cash < 0 ? 'neg' : ''}">${this.cash < 0 ? '−' : ''}$${formatMoney(Math.abs(Math.round(this.cash)))}</b></div><small>${t('Senin paran değil: bilet, forma, sponsor, bağış ve ödüller. Maaş ve transfer buradan.')}</small><div class="club-inc">${inc}</div></div>`);
    if (this.rank > 0) {
      const acts = [['sponsor', '📝', t('Forma sponsoru imzala'), `+$${formatMoney(L.sponsor)}`], ['gala', '🥂', t('İş insanlarıyla bağış gecesi'), t('nüfuzuna bağlı')], ['shirt', '👕', t('Yeni forma kampanyası'), t('taraftara bağlı')]];
      parts.push(`<div class="club-acts">${acts.map(([id, e, n, s]) => `<button data-income="${id}" ${this.seasonDone[id] ? 'disabled' : ''}>${e}<b>${n}</b><small>${this.seasonDone[id] ? t('bu sezon yapıldı') : s}</small></button>`).join('')}</div>`);
    }
    parts.push(`<p class="note">${this.isMatchDay ? `🏟️ ${t('Bugün maç günü!')}` : t('Maçlar {n} günde bir oynanır.', { n: CLUB.matchEvery })}${this.results.length ? ` · ${t('Son maçlar')}: ${this.results.slice(0, 3).map((r) => `${r.gf}–${r.ga} ${r.opp}`).join(' · ')}` : ''}</p>`);
    parts.push(`<div class="biz-row"><span>👕 ${t('Forma sponsorluğu')}</span><b>${this.sponsor ? t('var') : t('+%{n} müşteri', { n: Math.round((CLUB.sponsor.customers - 1) * 100) })}</b><button data-sponsor>${this.sponsor ? t('Bitir') : t('Başla ${n}/gün', { n: formatMoney(this.sponsorCost()) })}</button></div>
      <p class="note">${t('Sponsorluk markete reklamdır: ödemen kulüp kasasına girer. Sponsor ya da yönetimdeysen maç günleri markete {n} fazla müşteri gelir.', { n: t('%{n}', { n: Math.round((CLUB.matchCustomers - 1) * 100) }) })}</p>`);
    parts.push(this.giftsHtml());
    if (this.role === 'fan') {
      const pct = Math.min(100, Math.round(((this.sponsorPaid + this.donated) / CLUB.boardAt) * 100));
      parts.push(`<p class="note">${t('Sponsorluk ve bağışların toplamı ${n} olunca yönetim kuruluna davet edilirsin (siyasette kalıcı nüfuz).', { n: formatMoney(CLUB.boardAt) })} <b>$${formatMoney(this.sponsorPaid + this.donated)} / $${formatMoney(CLUB.boardAt)}</b></p><div class="progress"><i style="width:${pct}%"></i></div>`);
    } else if (this.role === 'board') {
      const d = this.daysToElection;
      const when = d === 0 ? t('bugün') : t('{n} gün sonra', { n: d });
      parts.push(`<div class="biz-row"><span>🗳️ ${t('Başkanlık seçimi')}</span><b>${when}</b>${this.candidate
        ? `<small>${t('Adaysın · kazanma şansı {n}', { n: t('%{n}', { n: Math.round(this.winChance * 100) }) })}</small>`
        : `<button data-candidate ${m < CLUB.campaign ? 'disabled' : ''}>${t('Aday ol ${n}', { n: formatMoney(CLUB.campaign) })}</button>`}</div>
        <p class="note">${this.candidate ? t('Taraftar sevgini artırdıkça şansın yükselir (sponsorluk, galibiyet).') : t('Aday olursan kazanma şansın şu an {n}. Taraftar sevgisi yükseldikçe artar.', { n: t('%{n}', { n: Math.round(this.winChance * 100) }) })}</p>`);
    } else {
      parts.push(`<h4>🔁 ${t('Transfer (kulüp kasasıyla)')}</h4>${CLUB.players.map((p) => { const own = this.bought.includes(p.id); return `<div class="biz-row"><span>${p.e} ${t(p.n)}</span><b>${t('güç +{n}', { n: p.s })}</b><button data-buy="${p.id}" ${own || this.cash < p.price ? 'disabled' : ''}>${own ? t('Kadroda') : `$${formatMoney(p.price)}`}</button></div>`; }).join('')}
        <div class="biz-row"><span>📋 ${t('Teknik direktörü değiştir')}</span><b>${t('riskli')}</b><button data-coach ${this.cash < CLUB.coach.cost ? 'disabled' : ''}>$${formatMoney(CLUB.coach.cost)}</button></div>
        <p class="note">${t('<b>Başkanlık</b> · iyi sezon siyasette artı, kötü sezon eksi yazar.')}</p>`);
    }
    if (this.europe) {
      const names = [t('1. eleme'), t('2. eleme'), t('Çeyrek final'), t('Final')];
      parts.push(`<p class="note">🌍 ${t('Avrupa kupası')}: ${this.europe.out ? t('elendik') : this.europe.round >= 4 ? `🏆 ${t('kupayı kazandık!')}` : t('sıradaki {round}', { round: names[this.europe.round] })}</p>`);
    }
    if (this.rank > 0 && this.terms < CLUB.crimeTerms) parts.push(`<p class="note">🪑 ${t('Yönetimde {n}. sezondan sonra kulüpteki usulsüzlükler gündeme gelmeye başlar.', { n: CLUB.crimeTerms })}</p>`);
    const rows = this.sorted();
    parts.push(`<div class="ceo-table"><table><thead><tr><th>#</th><th>${t(L.name)}</th><th>${t('G')}</th><th>${t('B')}</th><th>${t('M')}</th><th>${t('Puan')}</th></tr></thead><tbody>${rows.map((x, i) => `<tr class="${x.me ? 'me' : ''} ${i < 2 ? (this.tier > 0 ? 'upz' : 'euz') : ''} ${i >= CLUB.teams - 2 && this.tier < 2 ? 'downz' : ''}"><td>${i + 1}</td><td>${x.me ? '⚽ ' : ''}${x.name}</td><td>${x.w ?? 0}</td><td>${x.d ?? 0}</td><td>${x.l ?? 0}</td><td>${x.pts}</td></tr>`).join('')}</tbody></table></div>
      <p class="note">${this.tier > 0 ? `🟩 ${t('ilk 2 üst lige çıkar')}` : `🟦 ${t('ilk 2 Avrupa\'ya gider')}`}${this.tier < 2 ? ` · 🟥 ${t('son 2 düşer')}` : ''}</p>`);
    if (this.history.length) parts.push(`<p class="note">${t('Geçmiş sezonlar')}: ${this.history.map((h) => `${t('{s}. sezon {pos}.', { s: h.season, pos: h.pos })}${h.tier !== undefined ? ` (${t(CLUB.leagues[h.tier].name)})` : ''}`).join(' · ')}</p>`);
    this.body.innerHTML = parts.join('');
  }

  giftsHtml() {
    const m = this.game.money;
    const cards = CLUB.gifts.map((gf) => {
      const cost = this.giftCost(gf);
      const wait = this.giftWait(gf);
      const fx = [`📣 +${gf.fans}`, gf.happy ? `🙂 +${gf.happy}` : '', gf.strength ? `💪 +${gf.strength}` : ''].filter(Boolean).join(' ');
      return `<button class="gift" data-gift="${gf.id}" ${wait || m < cost ? 'disabled' : ''}>
        <span class="gift-e">${gf.e}</span><b>${t(gf.n)}</b><small>${t(gf.d)}</small>
        <span class="gift-foot"><span class="gift-fx">${fx}</span><i>${wait ? t('{n} gün sonra', { n: wait }) : `$${formatMoney(cost)}`}</i></span></button>`;
    }).join('');
    const cash = CLUB.donations.map((n) => `<button data-donate="${n}" ${m < n ? 'disabled' : ''}>💵 $${formatMoney(n)}</button>`).join('');
    return `<div class="club-gifts" id="club-gifts"><h4>💝 ${t('Bağışlar')}</h4>
      <p class="note">${t('Taraftara ve gençlere yapılan bağışlar seni sevdirir: taraftar sevgisi bilet, forma ve başkanlık seçimini etkiler, kasabalılar sokakta seni över.')}</p>
      <div class="gift-grid">${cards}</div>
      <div class="gift-cash"><span>🏦 ${t('Kulüp kasasına bağış')}</span>${cash}</div>
      ${this.giftTotal ? `<p class="note">${t('Bugüne kadar taraftara bağışın: ${n}', { n: formatMoney(this.giftTotal) })}</p>` : ''}</div>`;
  }

  onClick(e) {
    if (e.target.closest('[data-close]')) return this.close();
    if (this.game.events.handleAgendaClick(e)) return this.render();
    const btn = e.target.closest('button');
    if (!btn || btn.disabled) return;
    const d = btn.dataset;
    if (d.sponsor !== undefined) this.toggleSponsor();
    if (d.income) this.incomeAct(d.income);
    if (d.buy) this.buyPlayer(d.buy);
    if (d.coach !== undefined) this.changeCoach();
    if (d.candidate !== undefined) this.declareCandidacy();
    if (d.gift) this.give(d.gift);
    if (d.donate) this.donate(Number(d.donate));
    this.render();
  }

  serialize() {
    const { sponsor, donated, role, fans, strength, season, played, table, results, history, candidate, tier, cash, income, sponsorPaid, terms, europe, bought, seasonDone, penalty, last, gifts, giftTotal } = this;
    return { sponsor, donated, role, fans, strength, season, played, table, results, history, candidate, tier, cash, income, sponsorPaid, terms, europe, bought, seasonDone, penalty, last, gifts, giftTotal };
  }

  restore(d) {
    if (!d) return;
    const old = d.tier === undefined;
    Object.assign(this, d);
    this.results ??= [];
    this.history ??= [];
    if (old) {
      // Lig sistemi öncesi kayıt: yeni sezon 3. Lig'den, kulüp kasası açılır
      this.tier = 2;
      this.cash = CLUB.startCash;
      this.table = null;
      this.played = 0;
      this.terms = this.rank > 0 ? 1 : 0;
    }
    this.income ??= {};
    this.bought ??= [];
    this.seasonDone ??= {};
    this.sponsorPaid ??= 0;
    this.penalty ??= 0;
    this.gifts ??= {};
    this.giftTotal ??= 0;
  }
}
