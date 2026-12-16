// Dönem 2 · Kulüp (lig sistemi, ayrı kulüp kasası, transfer, Avrupa, 3. dönem usulsüzlük) ve Siyaset (kaos, usulsüzlük)
const $ = (s) => document.querySelector(s);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = (a, b) => a + Math.random() * (b - a);
const money = (n) => {
  const a = Math.abs(n);
  const s = a >= 1e6 ? `${(a / 1e6).toFixed(2)}M` : a >= 1e3 ? `${Math.round(a / 1e3)}K` : `${Math.round(a)}`;
  return `${n < 0 ? '−' : ''}$${s}`;
};
const apply2 = (fx) => window.apply2?.(fx) ?? '';
const toast = (h) => window.toast?.(h);

// ------------------------------------------------------------------ Kulüp
const LEAGUES = [
  { name: '1. Lig', base: [62, 80], ticket: 90000, shirt: 70000, prize: [3e6, 1.8e6, 1e6, 6e5, 4e5, 3e5, 2e5, 1e5], teams: ['Başkent Gücü', 'Liman Spor', 'Kuzey Yıldızı', 'Sahil FK', 'Ova Spor', 'Dağ Kartalları', 'Şehir Birlik'] },
  { name: '2. Lig', base: [50, 66], ticket: 35000, shirt: 25000, prize: [1.2e6, 8e5, 4e5, 2.5e5, 1.5e5, 1e5, 8e4, 5e4], teams: ['Dere Gücü', 'Yaylaspor', 'Değirmen FK', 'Çarşı Gençlik', 'Taşocağı Spor', 'Köprübaşı', 'Fırıncılar İY'] },
  { name: '3. Lig', base: [38, 54], ticket: 12000, shirt: 8000, prize: [4e5, 2.5e5, 1.2e5, 8e4, 5e4, 3e4, 2e4, 1e4], teams: ['Bahçeli Spor', 'Sanayi Gücü', 'Pınarbaşı', 'Gölyaka FK', 'Tren İstasyonu SK', 'Mahalle Birlik', 'Tuğla Spor'] },
];
const C = {
  tier: 2,           // 0: 1. Lig, 1: 2. Lig, 2: 3. Lig (başlangıç)
  season: 1,
  role: 'board',     // board | president
  terms: 1,          // yönetimde geçen sezon sayısı
  cash: 650000,
  strength: 47,
  fans: 52,
  played: 0,
  table: [],
  europe: null,      // { round, out }
  income: { bağış: 0, reklam: 0, forma: 0, bilet: 0, ödül: 0 },
  log: [],
  transferOpen: true,
  sponsorDone: false,
  bought: new Set(),
  crime: null,
};
function newTable() {
  const L = LEAGUES[C.tier];
  C.table = [{ n: 'Kasaba Spor', me: true, s: C.strength, p: 0, w: 0, d: 0, l: 0 }, ...L.teams.map((n) => ({ n, s: Math.round(rnd(...L.base)), p: 0, w: 0, d: 0, l: 0 }))];
  C.played = 0;
}
newTable();
const sorted = () => [...C.table].sort((a, b) => b.p - a.p || b.w - a.w || b.s - a.s);

function result(a, b) {
  const pw = clamp(0.38 + (a.s - b.s) / 70, 0.08, 0.85);
  const r = Math.random();
  if (r < pw) return 'w';
  if (r < pw + 0.24) return 'd';
  return 'l';
}
function rec(t, r) {
  if (r === 'w') { t.p += 3; t.w++; } else if (r === 'd') { t.p += 1; t.d++; } else t.l++;
}
function playRound() {
  if (C.played >= 7) return;
  const L = LEAGUES[C.tier];
  const me = C.table[0];
  me.s = C.strength;
  // Bu hafta rakip: sırayla
  const opp = C.table[1 + C.played];
  const r = result(me, opp);
  rec(me, r); rec(opp, r === 'w' ? 'l' : r === 'l' ? 'w' : 'd');
  // Diğer maçlar
  const others = C.table.filter((t) => t !== me && t !== opp).sort(() => Math.random() - 0.5);
  for (let i = 0; i + 1 < others.length; i += 2) { const x = result(others[i], others[i + 1]); rec(others[i], x); rec(others[i + 1], x === 'w' ? 'l' : x === 'l' ? 'w' : 'd'); }
  // Gelir: bilet + forma (taraftar sevgisine bağlı)
  const bilet = Math.round(L.ticket * (0.6 + C.fans / 100));
  const forma = Math.round(L.shirt * (0.4 + C.fans / 80) * (r === 'w' ? 1.3 : 1));
  C.cash += bilet + forma;
  C.income.bilet += bilet; C.income.forma += forma;
  C.fans = clamp(C.fans + (r === 'w' ? 3 : r === 'l' ? -3 : 0), 0, 100);
  C.played++;
  const word = { w: 'kazandık', d: 'berabere', l: 'kaybettik' }[r];
  C.log.unshift(`${C.played}. hafta · ${opp.n}: ${word} · kasa +${money(bilet + forma)}`);
  if (C.played === 7) endSeason();
}
function endSeason() {
  const L = LEAGUES[C.tier];
  const pos = sorted().findIndex((t) => t.me) + 1;
  const prize = L.prize[pos - 1];
  C.cash += prize; C.income.ödül += prize;
  C.finalTier = C.tier;
  C.europe = null; // Avrupa hakkı bir sezonluk; yeniden kazanılırsa aşağıda açılır
  let msg = `${L.name}'i <b>${pos}.</b> bitirdik · ödül ${money(prize)}`;
  let kind = 'mid';
  if (pos <= 2 && C.tier > 0) {
    const bonus = C.tier === 2 ? 3e5 : 9e5;
    C.cash += bonus; C.income.ödül += bonus;
    msg += `<br>🎉 <b>${LEAGUES[C.tier - 1].name}'e yükseldik!</b> Yükselme primi ${money(bonus)}. Transfer penceresi açıldı.`;
    C.tier--; kind = 'up';
    C.fans = clamp(C.fans + 12, 0, 100);
    apply2({ pub: 4, inf: 3 });
  } else if (pos <= 2 && C.tier === 0) {
    msg += `<br>🏆 Avrupa kupasına katılma hakkı kazandık!`;
    C.europe = { round: 0, out: false };
    kind = 'eu';
    apply2({ pub: 5, inf: 4 });
  } else if (pos >= 7 && C.tier < 2) {
    msg += `<br>😞 <b>${LEAGUES[C.tier + 1].name}'e düştük.</b> Sponsorlar sözleşmeyi gözden geçiriyor.`;
    C.tier++; kind = 'down';
    C.fans = clamp(C.fans - 15, 0, 100);
    apply2({ pub: -3, inf: -2 });
  }
  C.seasonEnd = { msg, kind };
  C.season++; C.terms++;
  C.transferOpen = true;
  C.sponsorDone = false;
  // Tablo, "Yeni sezona geç" denene kadar son hâliyle görünür
}

const PLAYERS = [
  { id: 'kaleci', e: '🧤', n: 'Deneyimli kaleci', s: 3, price: 2.5e5, wage: '8K/hafta' },
  { id: 'forvet', e: '⚡', n: 'Golcü forvet', s: 6, price: 7e5, wage: '20K/hafta' },
  { id: 'genc', e: '🌱', n: 'Altyapıdan genç yıldız', s: 2, price: 6e4, wage: '2K/hafta' },
  { id: 'yildiz', e: '⭐', n: 'Eski milli yıldız', s: 10, price: 2.2e6, wage: '60K/hafta' },
];
const INCOME_ACTS = [
  { id: 'sponsor', e: '📝', n: 'Forma sponsoru imzala', s: 'reklam geliri, sezonda 1', run: () => { const amt = [1.8e6, 6e5, 1.5e5][C.tier]; C.cash += amt; C.income.reklam += amt; C.sponsorDone = true; return `Sponsor: ${money(amt)} (${LEAGUES[C.tier].name} fiyatı)`; } },
  { id: 'gala', e: '🥂', n: 'İş insanlarıyla bağış gecesi', s: 'bağış, nüfuzuna bağlı', run: () => { const amt = Math.round(rnd(1.2e5, 3.5e5) * (C.tier === 0 ? 3 : C.tier === 1 ? 1.8 : 1)); C.cash += amt; C.income.bağış += amt; apply2({ inf: 1 }); return `Bağış gecesi: ${money(amt)} toplandı`; } },
  { id: 'forma', e: '👕', n: 'Yeni forma kampanyası', s: 'taraftar sevgisine bağlı', run: () => { const amt = Math.round(LEAGUES[C.tier].shirt * 2 * (0.5 + C.fans / 100)); C.cash += amt; C.income.forma += amt; return `Forma satışı: ${money(amt)}`; } },
];

const CRIMES = [
  { id: 'komisyon', kind: 'YAPMA FIRSATI', t: 'Menajerden transfer komisyonu', p: 'Forvetin menajeri "Bonservisi $200K şişirelim, farkı ikimiz paylaşalım" diyor.', o: [
    ['Kabul et', '+$100K senin cebine · risk +12', { money: 1e5, risk: 12 }, 'Para hesabına geçti. Kulüp kasası $200K fazla ödedi. Muhasebeci bir şey sezdi…'],
    ['Reddet, menajeri değiştir', '', { inf: 1 }, 'Temiz transfer. Menajer kasabada senin hakkında konuşuyor.'],
    ['Federasyona bildir', 'itibar ↑', { pub: 3, inf: -1 }, 'Menajerin lisansı askıya alındı. Bazı kulüpler seninle çalışmak istemiyor.'],
  ] },
  { id: 'bilet', kind: 'YAKALAMA FIRSATI', t: 'Bilet gelirinde açık', p: 'Kasadaki rakamlar tutmuyor: mali işlerden sorumlu yönetici Ercan Bey her maç biletlerin bir kısmını kayıt dışı satıyor.', o: [
    ['Yönetim kuruluna ifşa et', 'itibar ↑ · düşman', { pub: 4, inf: 2 }, 'Ercan Bey istifa etti, para kasaya döndü (+$180K). Yeni bir düşmanın var.', { cash: 1.8e5 }],
    ['Sessiz kal, karşılığında destek iste', 'risk +6', { inf: 3, risk: 6 }, 'Ercan Bey başkanlık seçiminde arkanda. Ama artık sen de suç ortağısın.'],
    ['Payını iste', 'risk +15', { money: 6e4, risk: 15 }, 'Her maç $10K. Bir gün bu defter açılacak.'],
  ] },
  { id: 'sike', kind: 'EN AĞIR RİSK', t: 'Son hafta "anlaşma" teklifi', p: 'Rakip kulübün başkanı arıyor: "Son maçı bize bırakın, siz de düşmeyin, biz de çıkalım. Kimse bilmez."', o: [
    ['Kabul et', 'risk +30', { risk: 30, inf: 2 }, 'Maç "berabere" bitti. Bahis şirketi olağandışı hareket bildirdi…'],
    ['Reddet ve kaydet', 'ifşa', { pub: 6, risk: -2 }, 'Ses kaydını federasyona verdin. Rakip kulübe puan silme cezası. Ulusal haber oldun.'],
  ] },
];

function card(inner, cls = '') { return `<div class="card ${cls}">${inner}</div>`; }
function renderClub() {
  const L = LEAGUES[C.tier];
  const tbl = sorted();
  const ladder = ['🌍 Avrupa', ...LEAGUES.map((l) => l.name)].map((n, i) => {
    const on = (i === 0 && C.europe) || i - 1 === C.tier;
    return `<div class="lad ${on ? 'on' : ''}">${n}${i - 1 === C.tier ? ' ← biz' : ''}</div>`;
  }).join('');
  const roleTxt = C.role === 'president' ? '👑 Kulüp başkanı' : '🪑 Yönetim kurulu üyesi';
  let html = `<div class="card hero club-hero"><div class="club-badge">⚽</div><div style="flex:1"><b>Kasaba Spor</b><small>${L.name} · Sezon ${C.season} · ${roleTxt} · ${C.terms}. dönem</small></div><div class="ladder">${ladder}</div></div>`;

  if (C.seasonEnd) {
    html += card(`<b>Sezon bitti</b><p class="se">${C.seasonEnd.msg}</p><button class="btn primary" data-c="seasonok">Yeni sezona geç</button>`, `season-${C.seasonEnd.kind}`);
  }

  // Kulüp kasası
  const inc = Object.entries(C.income).filter(([, v]) => v).map(([k, v]) => `<span>${k} ${money(v)}</span>`).join('') || '<span>henüz gelir yok</span>';
  html += card(`<div class="cash-row"><div><small>🏦 Kulüp kasası</small><b class="big">${money(C.cash)}</b></div><div class="note">Senin paran değil · bağış, reklam, forma, bilet, ödül</div></div><div class="inc">${inc}</div>
    <div class="grid3">${INCOME_ACTS.map((a) => `<button class="tile sm" data-c="inc:${a.id}" ${a.id === 'sponsor' && C.sponsorDone ? 'disabled' : ''}>${a.e}<b>${a.n}</b><small>${a.id === 'sponsor' && C.sponsorDone ? 'bu sezon imzalandı' : a.s}</small></button>`).join('')}</div>`);

  // Maç ve tablo
  const opp = C.table[1 + C.played];
  const tierShown = C.played >= 7 ? (C.finalTier ?? C.tier) : C.tier;
  html += card(`<div class="match-head"><b>${C.played < 7 ? `${C.played + 1}. hafta · ${opp.n}` : `Sezon tamam · ${LEAGUES[C.finalTier ?? C.tier].name} son tablo`}</b><small>takım gücü ${C.strength} · taraftar %${C.fans}</small></div>
    <div class="row"><button class="btn primary" data-c="play" ${C.played >= 7 ? 'disabled' : ''}>▶ Maçı oyna</button><button class="btn" data-c="season" ${C.played >= 7 ? 'disabled' : ''}>⏩ Sezonu bitir</button></div>
    <table class="ltable"><tr><th>#</th><th>Takım</th><th>G</th><th>B</th><th>M</th><th>P</th></tr>${tbl.map((t, i) => `<tr class="${t.me ? 'me' : ''} ${i < 2 ? (tierShown > 0 ? 'upz' : 'euz') : ''} ${i >= 6 && tierShown < 2 ? 'downz' : ''}"><td>${i + 1}</td><td>${t.n}</td><td>${t.w}</td><td>${t.d}</td><td>${t.l}</td><td><b>${t.p}</b></td></tr>`).join('')}</table>
    <small class="legend">${tierShown > 0 ? '🟩 ilk 2 üst lige çıkar' : '🟦 ilk 2 Avrupa\'ya gider'}${tierShown < 2 ? ' · 🟥 son 2 düşer' : ''}</small>
    ${C.log.length ? `<div class="mlog">${C.log.slice(0, 3).map((l) => `<div>${l}</div>`).join('')}</div>` : ''}`);

  // Avrupa
  if (C.europe) {
    const rounds = ['1. eleme', '2. eleme', 'Çeyrek final', 'Final'];
    html += card(`<b>🌍 Avrupa kupası</b><small>${C.europe.out ? 'Elendik. Ödüller kasada.' : C.europe.round >= 4 ? '🏆 KUPAYI KAZANDIK!' : `Sıradaki: ${rounds[C.europe.round]}`}</small>
      ${!C.europe.out && C.europe.round < 4 ? `<button class="btn primary" style="margin-top:8px;width:100%" data-c="eu">▶ ${rounds[C.europe.round]} maçını oyna</button>` : ''}`, 'eu-card');
  }

  // Transfer
  html += card(`<b>🔁 Transfer ${C.transferOpen ? '<span class="tag ok">pencere açık</span>' : '<span class="tag">kapalı</span>'}</b><small>Yalnız kulüp kasasıyla. Yükselince ve şampiyonlukla gelen nakit buraya.</small>
    ${PLAYERS.map((p) => { const own = C.bought.has(p.id); const can = C.cash >= p.price && C.transferOpen && !own; return `<div class="pl"><span>${p.e}</span><div><b>${p.n}</b><small>güç +${p.s} · maaş ${p.wage}</small></div><button class="btn ${can ? 'primary' : ''}" data-c="buy:${p.id}" ${can ? '' : 'disabled'}>${own ? 'Kadroda' : money(p.price)}</button></div>`; }).join('')}`);

  // Yönetim ve usulsüzlük
  if (C.terms >= 3) {
    html += `<h3 class="sec">⚠️ Yönetimde ${C.terms}. dönem <small>usulsüzlük kartları açıldı</small></h3>`;
    html += CRIMES.map((c, i) => `<div class="dcard" style="--c:${c.kind === 'YAKALAMA FIRSATI' ? '#2f7be0' : '#e03a2f'}"><div class="dk"><span>${c.kind}</span><span>kulüp</span></div><h4>${c.t}</h4>${c.done ? `<div class="result">${c.done}</div>` : `<p>${c.p}</p><div class="opts">${c.o.map(([l, s], j) => `<button data-c="crime:${i}:${j}"><span>${l}</span><small>${s}</small></button>`).join('')}</div>`}</div>`).join('');
  } else {
    html += card(`<b>🪑 Yönetim</b><small>Usulsüzlük yapma ya da yakalama fırsatları 3. dönemden sonra açılır (şu an ${C.terms}. dönem).</small>
      <div class="row" style="margin-top:8px">${C.role === 'board' ? '<button class="btn" data-c="runpres">Başkanlığa aday ol</button>' : ''}<button class="btn" data-c="skip3">⏩ 3. döneme atla (deneme)</button></div>`);
  }
  $('#club2').innerHTML = html;
}

$('#club2').addEventListener('click', (e) => {
  const b = e.target.closest('[data-c]');
  if (!b || b.disabled) return;
  const [cmd, a, c2] = b.dataset.c.split(':');
  if (cmd === 'play') playRound();
  else if (cmd === 'season') { for (let i = 0; i < 7 && C.played < 7; i++) playRound(); }
  else if (cmd === 'seasonok') { C.seasonEnd = null; newTable(); C.transferOpen = true; C.income = { bağış: 0, reklam: 0, forma: 0, bilet: 0, ödül: 0 }; C.log = []; }
  else if (cmd === 'inc') toast(INCOME_ACTS.find((x) => x.id === a).run());
  else if (cmd === 'buy') {
    const p = PLAYERS.find((x) => x.id === a);
    C.cash -= p.price; C.strength += p.s; C.bought.add(p.id); C.table[0].s = C.strength;
    toast(`${p.e} ${p.n} transfer edildi · güç ${C.strength}`);
  } else if (cmd === 'eu') {
    const opp = 70 + C.europe.round * 5;
    const win = Math.random() < clamp(0.45 + (C.strength - opp) / 60, 0.1, 0.8);
    const prize = [8e5, 1.5e6, 3e6, 8e6][C.europe.round];
    if (win) { C.cash += prize; C.income.ödül += prize; C.europe.round++; C.fans = clamp(C.fans + 6, 0, 100); apply2({ pub: 3, inf: 2 }); toast(`🌍 Turu geçtik! Kasa +${money(prize)}`); }
    else { C.europe.out = true; toast('🌍 Avrupa\'dan elendik. Taraftar yine de gururlu.'); }
  } else if (cmd === 'runpres') {
    const win = Math.random() < 0.45 + C.fans / 200;
    if (win) { C.role = 'president'; apply2({ inf: 5, pub: 2 }); toast('👑 Kulüp başkanı seçildin!'); } else { apply2({ inf: -2 }); toast('Seçimi kaybettin. Gelecek sezon tekrar dene.'); }
  } else if (cmd === 'skip3') { C.terms = 3; }
  else if (cmd === 'crime') {
    const cr = CRIMES[+a];
    const [label, , fx, text, clubFx] = cr.o[+c2];
    const sum = apply2(fx);
    if (clubFx?.cash) { C.cash += clubFx.cash; }
    if (cr.id === 'komisyon' && +c2 === 0) C.cash -= 2e5;
    cr.done = `✔️ ${label} — ${text}<div class="tagline">${sum}</div>`;
  }
  renderClub();
});

// ------------------------------------------------------------------ Siyaset
const POL = { poll: 41, rival: 35, days: 18, budget: 4.2e6 };
const POLCARDS = [
  { kind: 'KAOS', col: '#e0457b', t: '🌊 Sel felaketi', p: 'Gece yağan yağmurla dere taştı. Aşağı mahallede 40 ev su altında. Muhalefet "altyapı yapılmadı" diyor.', o: [
    ['Sahaya in, çizmeyle çamura gir', '3 saat', { pub: 6, inf: 2, health: -2 }, 'Kameralar seni kurtarma ekipleriyle gördü.'],
    ['Belediye bütçesinden acil yardım', '$800K bütçe', { pub: 4 }, 'Evler kurutuldu, bütçe zorlandı.', { budget: -8e5 }],
    ['Suçu eski başkana at', 'risk +4', { pub: -3, inf: 1, risk: 4 }, 'Kendi seçmenin inandı, diğerleri öfkeli.'],
  ] },
  { kind: 'KAOS', col: '#e0457b', t: '🗑️ Çöp grevi', p: 'Temizlik işçileri 3 aydır zam bekliyor. Sokaklarda çöp birikti, koku başladı.', o: [
    ['Zammı ver', '$300K bütçe', { pub: 3 }, 'Grev bitti; bütçe sıkıştı.', { budget: -3e5 }],
    ['Taşerona ver, grevi kır', 'risk +6', { pub: -5, inf: 2, risk: 6 }, 'Çöpler toplandı. Sendika seni hedef gösterdi.'],
    ['Pazarlık masası kur', '2 gün', { pub: 1, inf: 1 }, 'Yarı zamla anlaşıldı. İki gün daha koku.'],
  ] },
  { kind: 'SEÇİM USULSÜZLÜĞÜ', col: '#c48a00', t: '🗳️ Oy karşılığı kömür', p: 'İl başkanın, seçimden önce mahallelere "belediye yardımı" adıyla kömür ve erzak dağıtmayı öneriyor.', o: [
    ['Dağıt, logoyla', 'anket +4 · risk +14', { pub: 2, risk: 14 }, 'Anket yükseldi. Muhalefet fotoğrafları topluyor.', { poll: 4 }],
    ['Dağıt, logosuz ve kayıtlı', '$200K bütçe', { pub: 3 }, 'İhtiyaç sahiplerine ulaştı, kimse bir şey diyemedi.', { budget: -2e5, poll: 1 }],
    ['Reddet', '', { inf: -1 }, 'İl başkanı kırgın.'],
  ] },
  { kind: 'İHALE', col: '#7b61ff', t: '🏗️ Kapalı otopark ihalesi', p: 'Eniştenin inşaat firması ihaleyi istiyor. "Fiyat aynı, aileden olsun" diyor.', o: [
    ['Pazarlık usulüyle eniştene ver', 'risk +12', { risk: 12, rel: 4 }, 'Aile mutlu. Rakip firma itiraz dilekçesi verdi.'],
    ['Açık ihale, canlı yayın', '', { pub: 4, rel: -3, inf: 1 }, 'Başka firma kazandı; enişten pazar kahvaltısına gelmedi.'],
  ] },
  { kind: 'İFŞA FIRSATI', col: '#2f7be0', t: '📁 Rakibin kayıp bütçesi', p: 'Belediyedeki eski bir memur, rakip adayın başkan yardımcılığı döneminden $2M\'lık açığı gösteren belgeler getirdi.', o: [
    ['Savcılığa ve basına ver', 'anket +6 · misilleme riski', { pub: 4, inf: 2 }, 'Rakip ifadeye çağrıldı. Onun gazetesi senin hakkında araştırma başlattı.', { poll: 6, rival: -6 }],
    ['Şantaj: adaylıktan çekilsin', 'risk +20', { risk: 20, inf: 4 }, 'Rakip "sağlık sebebiyle" çekildi. Ama belgeler hâlâ birinin elinde.', { poll: 10, rival: -20 }],
    ['Belgeleri imha et, borçlu kalsın', 'risk +8', { risk: 8, inf: 3 }, 'Bir gün bu iyiliği isteyeceksin.'],
  ] },
];
function renderPol() {
  const und = Math.max(0, 100 - POL.poll - POL.rival);
  $('#pol2').innerHTML = `<div class="card hero" style="display:block"><b>🗳️ Belediye seçimi · ${POL.days} gün</b>
      <div class="poll" style="margin-top:8px"><div style="width:${POL.poll}%" class="me">Sen %${POL.poll}</div><div style="width:${POL.rival}%" class="rival">Rakip %${POL.rival}</div><div style="width:${und}%" class="und">%${und}</div></div>
      <div class="polfacts"><span>🏛️ Meclis: 9 / 17 sandalye</span><span>💰 Belediye bütçesi ${money(POL.budget)}</span></div></div>
    <h3 class="sec">📌 Gündem <small>temiz · kirli · ifşa</small></h3>
    ${POLCARDS.map((c, i) => `<div class="dcard" style="--c:${c.col}"><div class="dk"><span>${c.kind}</span><span>siyaset</span></div><h4>${c.t}</h4>${c.done ? `<div class="result">${c.done}</div>` : `<p>${c.p}</p><div class="opts">${c.o.map(([l, s], j) => `<button data-p="${i}:${j}"><span>${l}</span><small>${s}</small></button>`).join('')}</div>`}</div>`).join('')}
    <div class="grid2">
      <button class="tile">📣<b>Miting</b><small>anket +2 · $40K</small></button>
      <button class="tile">📺<b>TV röportajı</b><small>nüfuz +3</small></button>
    </div>`;
}
$('#pol2').addEventListener('click', (e) => {
  const b = e.target.closest('[data-p]');
  if (!b) return;
  const [i, j] = b.dataset.p.split(':').map(Number);
  const c = POLCARDS[i];
  const [label, , fx, text, pfx] = c.o[j];
  const sum = apply2(fx);
  if (pfx) { POL.budget += pfx.budget ?? 0; POL.poll = clamp(POL.poll + (pfx.poll ?? 0), 0, 90); POL.rival = clamp(POL.rival + (pfx.rival ?? 0), 0, 90); }
  c.done = `✔️ ${label} — ${text}<div class="tagline">${sum}</div>`;
  toast(`${label}<br><small>${sum}</small>`);
  renderPol();
});

renderClub();
renderPol();
window.clubState = C;
