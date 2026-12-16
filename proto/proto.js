// Plan 2.0 prototipleri — sahte verilerle tıklanabilir taslak (oyun koduna bağlı değil)
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const fmt = (n) => {
  const a = Math.abs(n);
  const s = a >= 1e6 ? `${(a / 1e6).toFixed(a >= 1e7 ? 1 : 2)}M` : a >= 1e3 ? `${Math.round(a / 1e3)}K` : `${Math.round(a)}`;
  return `${n < 0 ? '−' : ''}$${s}`;
};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = (a, b) => a + Math.random() * (b - a);

let toastT;
function toast(html) {
  const el = $('#toast');
  el.innerHTML = html;
  el.classList.remove('hidden');
  clearTimeout(toastT);
  toastT = setTimeout(() => el.classList.add('hidden'), 2600);
}

// ---------------------------------------------------------------- dönem seçici
let era = '2';
function showEra(e) {
  era = e;
  $$('.switcher nav button').forEach((b) => b.classList.toggle('on', b.dataset.era === e));
  $$('.era').forEach((s) => s.classList.toggle('on', s.dataset.screen === e));
  $('#unlock').classList.add('hidden');
  location.hash = e;
}
$$('.switcher nav button[data-era]').forEach((b) => b.addEventListener('click', () => showEra(b.dataset.era)));

// Alt sekmeler (her dönem kendi içinde)
$$('.era').forEach((sec) => {
  $$('.bottom button[data-go]', sec).forEach((b) => b.addEventListener('click', () => {
    $$('.bottom button', sec).forEach((x) => x.classList.toggle('on', x === b));
    $$('.tabpage', sec).forEach((p) => p.classList.toggle('on', p.dataset.tab === b.dataset.go));
    $('.scroll', sec).scrollTop = 0;
  }));
});

// ---------------------------------------------------------------- dönem geçiş sahnesi
const UNLOCKS = {
  holding: {
    emoji: '🏢', kicker: 'YENİ DÖNEM · SV.40', title: 'Patron',
    text: 'Market artık sensiz de dönüyor. Bundan sonra işin, şehirde güç ve ilişki kurmak.',
    list: ['🏢 Holding: işletmeleri tek panelden yönet', '🗳️ Siyaset: belediye seçimine aday olabilirsin', '⚽ Kulüp: sponsor ol, yönetime gir', '👤 Hayatım: aile, arkadaşlar, sağlık'],
    go: '2',
  },
  baron: {
    emoji: '📈', kicker: 'YENİ DÖNEM · SV.66', title: 'Baron',
    text: 'Paran parayı kazanıyor. Borsada riskli hamleler, sosyetede pahalı dostluklar seni bekliyor.',
    list: ['📈 Borsa ve kaldıraçlı işlem', '🕴️ Güç oyunları: söylenti, devralma', '🥂 Sosyete: yat partisi, gala', '⚠️ Hukuki risk artık daha önemli'],
    go: '3',
  },
  legacy: {
    emoji: '📖', kicker: 'YENİ DÖNEM · SV.85', title: 'Miras',
    text: 'Yıllar geçti. Artık ne bıraktığın, ne kazandığından daha önemli.',
    list: ['🩺 Sağlık her kararı etkiler', '👪 Aile ve varisler', '🏛️ Vakıf ya da üniversite kur (ya da kurma)', '🕯️ Sv.100: nasıl anılacağın, yaptıklarına bağlı'],
    go: '4',
  },
};
function showUnlock(id) {
  const u = UNLOCKS[id];
  $('#u-emoji').textContent = u.emoji;
  $('#u-kicker').textContent = u.kicker;
  $('#u-title').textContent = u.title;
  $('#u-text').textContent = u.text;
  $('#u-list').innerHTML = u.list.map((l) => `<li>${l}</li>`).join('');
  $('#u-ok').onclick = () => showEra(u.go);
  $('#unlock').classList.remove('hidden');
}
$$('[data-demo-unlock]').forEach((b) => b.addEventListener('click', () => showUnlock(b.dataset.demoUnlock)));

// ---------------------------------------------------------------- Dönem 2 · ölçüler
const M2 = { money: 1240000, inf: 62, pub: 71, rel: 78, health: 85, risk: 18 };
const M2_DEF = [
  ['inf', '🏛️', 'Nüfuz', '#7b61ff'], ['pub', '❤️', 'Halk', '#e0457b'], ['rel', '👪', 'İlişki', '#f29b30'], ['health', '🩺', 'Sağlık', '#3faa55'], ['risk', '⚖️', 'Risk', '#e03a2f'],
];
function renderM2(changed = []) {
  $('#e2-money').textContent = fmt(M2.money);
  $('#e2-meters').innerHTML = M2_DEF.map(([k, e, n, c]) => `<div class="meter ${changed.includes(k) ? 'bump' : ''}"><small>${e} ${n}</small><b>${M2[k]}</b><div class="mbar"><i style="width:${M2[k]}%;background:${c}"></i></div></div>`).join('');
  if (changed.length) setTimeout(() => $$('#e2-meters .bump').forEach((m) => m.classList.remove('bump')), 250);
}
function apply2(fx) {
  const ch = [];
  const parts = [];
  for (const [k, v] of Object.entries(fx)) {
    if (k === 'money') { M2.money += v; parts.push(`💵 ${v > 0 ? '+' : ''}${fmt(v)}`); continue; }
    M2[k] = clamp(M2[k] + v, 0, 100);
    ch.push(k);
    const d = M2_DEF.find((x) => x[0] === k);
    parts.push(`${d[1]} ${v > 0 ? '+' : ''}${v}`);
  }
  renderM2(ch);
  return parts.join(' · ');
}

// ---------------------------------------------------------------- Dönem 2 · bugünün kartları
const KINDS = { karar: ['KARAR', '#2f7be0'], haber: ['HABER', '#e0457b'], aile: ['AİLE', '#f29b30'], davet: ['DAVET', '#7b61ff'], saglik: ['SAĞLIK', '#3faa55'], sosyete: ['SOSYETE', '#c48a00'] };
const FEED = [
  {
    kind: 'karar', time: '09:00–12:00', title: 'Tedarikçi zam istiyor',
    text: 'Süt tedarikçisi Hasan Bey %12 zam istiyor. "Yoksa malı rakibe veririm" diyor.',
    opts: [
      ['Zammı kabul et', 'kâr −%3', { money: -18000 }, 'Hasan Bey memnun, raflar dolu.'],
      ['Pazarlık et', '1 saat', { money: -6000, inf: 1 }, 'Zam %5\'te kaldı. Hasan Bey biraz kırgın.'],
      ['Lojistik firmanla kendin getir', 'Sv.48+', { money: -2000, inf: 2 }, 'Kendi kamyonların devreye girdi.'],
    ],
  },
  {
    kind: 'aile', time: '13:00–17:00', title: 'Can okulda kavga etmiş',
    text: 'Oğlun Can\'ın müdürü arıyor: "Bugün gelip konuşabilir misiniz?" Saat 15:00\'te önemli bir toplantın var.',
    opts: [
      ['Okula git', '2 saat', { rel: 8, inf: -2 }, 'Can sana sarıldı. Toplantıyı genel müdür idare etti.'],
      ['Eşini gönder', '', { rel: -3 }, 'Elif gitti ama akşam "yine sen yoktun" dedi.'],
      ['Okula bağış yap, konu kapansın', '$25K', { money: -25000, rel: -6, pub: -2 }, 'Konu kapandı. Can\'ın sorunu çözülmedi.'],
    ],
  },
  {
    kind: 'haber', time: 'yarın sabah yayında', title: 'Gazeteci "fiyat oyunu" haberi hazırlıyor',
    text: 'Kasaba Gazetesi, marketindeki fiyat artışlarıyla ilgili bir haber yazıyor. Sekreterin önceden haber verdi.',
    opts: [
      ['Röportaj ver, anlat', 'gazeteye git', { pub: 3, inf: 1 }, 'Haber dengeli çıktı.'],
      ['Görmezden gel', '', { pub: -5 }, 'Manşet: "Kasabanın patronu sessiz".'],
      ['Gazeteye reklam ver', '$40K', { money: -40000, pub: 1 }, 'Haber iç sayfaya kaydı.'],
    ],
  },
  {
    kind: 'sosyete', time: 'Cumartesi akşamı', title: 'Belediye meclis üyesinden yat partisi daveti',
    text: 'Herkes orada olacak. Gitmek pahalı, gitmemek göze batar.',
    opts: [
      ['Git, en iyi şampanyayı götür', '$60K', { money: -60000, inf: 5, rel: -4, health: -2 }, 'İki yatırımcıyla tanıştın. Elif yalnız kaldı.'],
      ['Kısa uğra, erken dön', '$10K', { money: -10000, inf: 2 }, 'Yüzünü gösterdin, yeter.'],
      ['Gitme, ailenle kal', '', { rel: 6, inf: -2 }, 'Pazar kahvaltısı uzun sürdü.'],
    ],
  },
  {
    kind: 'saglik', time: 'bu hafta', title: 'Yıllık check-up zamanı',
    text: 'Doktorun Selin Hanım hatırlatıyor: tansiyonun geçen sefer sınırdaydı.',
    opts: [
      ['Kontrole git', '3 saat · $2K', { money: -2000, health: 6 }, 'Tansiyon ilacı başladı. Stres azalt dendi.'],
      ['Ertele', '', { health: -4 }, 'Bir dahaki sefere… (sağlık riski arttı)'],
    ],
  },
];
let feedDone = 0;
function renderFeed() {
  $('#feed').innerHTML = FEED.map((c, i) => {
    const [kn, col] = KINDS[c.kind];
    const body = c.done
      ? `<div class="result">✔️ ${c.done.choice} — ${c.done.text}<div class="tagline">${c.done.fx}</div></div>`
      : `<p>${c.text}</p><div class="opts">${c.opts.map(([l, s], j) => `<button data-card="${i}" data-opt="${j}"><span>${l}</span><small>${s}</small></button>`).join('')}</div>`;
    return `<div class="dcard ${c.done ? 'done' : ''}" style="--c:${col}"><div class="dk"><span>${kn}</span><span>${c.time}</span></div><h4>${c.title}</h4>${body}</div>`;
  }).join('');
  const left = FEED.filter((c) => !c.done).length;
  $('#e2-left').textContent = left ? `${left} konu bekliyor` : 'hepsi tamam ✔️';
  const badge = $('.era2 .bottom .badge');
  badge.textContent = left;
  badge.classList.toggle('hidden', !left);
}
$('#feed').addEventListener('click', (e) => {
  const b = e.target.closest('button[data-card]');
  if (!b) return;
  const c = FEED[b.dataset.card];
  const [label, , fx, text] = c.opts[b.dataset.opt];
  c.done = { choice: label, text, fx: apply2(fx) };
  feedDone++;
  renderFeed();
  toast(`${label}<br><small>${c.done.fx}</small>`);
});

// ---------------------------------------------------------------- Dönem 2 · canlı market kutusu
const cam = $('#cam');
const cx = cam.getContext('2d');
let liveMode = 'cam';
const SHELVES = [[60, 60, 200, 26], [60, 130, 200, 26], [60, 200, 200, 26], [330, 60, 26, 170], [400, 60, 26, 170], [470, 60, 26, 170]];
const TILLS = [[580, 70], [580, 150], [580, 230]];
const people = Array.from({ length: 23 }, () => newPerson());
function newPerson() {
  return { x: rnd(20, 520), y: rnd(250, 290), tx: rnd(40, 520), ty: rnd(40, 250), wait: 0, hue: Math.floor(rnd(0, 360)), state: 'shop' };
}
const hours = [3, 5, 9, 14, 18, 22, 19, 16, 13, 0, 0, 0, 0, 0];
function drawCam(t) {
  const W = cam.width, H = cam.height;
  cx.fillStyle = '#10151f';
  cx.fillRect(0, 0, W, H);
  if (liveMode === 'cam') {
    // zemin karoları
    cx.strokeStyle = 'rgba(120,160,200,0.07)';
    for (let x = 0; x < W; x += 30) { cx.beginPath(); cx.moveTo(x, 0); cx.lineTo(x, H); cx.stroke(); }
    for (let y = 0; y < H; y += 30) { cx.beginPath(); cx.moveTo(0, y); cx.lineTo(W, y); cx.stroke(); }
    cx.fillStyle = '#2b3a52';
    for (const [x, y, w, h] of SHELVES) cx.fillRect(x, y, w, h);
    cx.fillStyle = '#3f6b4a';
    for (const [x, y] of TILLS) cx.fillRect(x, y - 12, 44, 24);
    let queue = 0;
    for (const p of people) {
      const dx = p.tx - p.x, dy = p.ty - p.y;
      const d = Math.hypot(dx, dy);
      if (d < 3) {
        p.wait -= 1;
        if (p.wait <= 0) {
          if (p.state === 'shop' && Math.random() < 0.35) { const tl = TILLS[Math.floor(rnd(0, 3))]; p.state = 'till'; p.tx = tl[0] - 18 - rnd(0, 60); p.ty = tl[1] + rnd(-6, 6); p.wait = rnd(60, 160); }
          else if (p.state === 'till') { p.state = 'out'; p.tx = rnd(250, 330); p.ty = H + 20; }
          else if (p.state === 'out') Object.assign(p, newPerson(), { y: H + 10 });
          else { p.tx = rnd(40, 520); p.ty = rnd(40, 250); p.wait = rnd(20, 90); }
        }
      } else { p.x += (dx / d) * 1.3; p.y += (dy / d) * 1.3; }
      if (p.state === 'till' && d < 3) queue++;
      cx.fillStyle = `hsl(${p.hue} 70% 62%)`;
      cx.beginPath(); cx.arc(p.x, p.y, 7, 0, Math.PI * 2); cx.fill();
    }
    // çalışanlar (sarı şapka)
    cx.fillStyle = '#ffc928';
    for (const [x, y] of TILLS) { cx.beginPath(); cx.arc(x + 32, y, 7, 0, Math.PI * 2); cx.fill(); }
    // kamera yazıları
    cx.fillStyle = 'rgba(255,255,255,0.55)';
    cx.font = '600 16px ui-monospace, Menlo, monospace';
    cx.fillText(`CAM-01  ${new Date().toLocaleTimeString('tr-TR')}`, 12, H - 12);
    cx.fillStyle = 'rgba(0,0,0,0.25)';
    for (let y = (t / 20) % 6; y < H; y += 6) cx.fillRect(0, y, W, 1);
    $('#live-stat').textContent = `${people.filter((p) => p.state !== 'out').length} müşteri · kuyruk ${queue}`;
  } else {
    // günün ciro grafiği (saatlik)
    const n = hours.length, bw = (W - 60) / n;
    const max = 24;
    cx.strokeStyle = 'rgba(255,255,255,0.08)';
    for (let i = 1; i <= 4; i++) { const y = H - 30 - (H - 60) * i / 4; cx.beginPath(); cx.moveTo(40, y); cx.lineTo(W - 10, y); cx.stroke(); }
    hours.forEach((v, i) => {
      const h = (H - 60) * v / max;
      cx.fillStyle = i === 6 ? '#ffc928' : '#3d8bfd';
      cx.fillRect(44 + i * bw, H - 30 - h, bw - 8, h);
      cx.fillStyle = 'rgba(255,255,255,0.5)';
      cx.font = '13px -apple-system, sans-serif';
      cx.fillText(`${8 + i}`, 44 + i * bw + 4, H - 10);
    });
    cx.fillStyle = '#fff';
    cx.font = '700 18px -apple-system, sans-serif';
    cx.fillText('Bugün $142K  ·  dün aynı saatte $121K  ▲ %17', 44, 28);
    $('#live-stat').textContent = 'en yoğun saat 13:00–14:00';
  }
}
$('#live-seg').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  liveMode = b.dataset.live;
  $$('#live-seg button').forEach((x) => x.classList.toggle('on', x === b));
  $('#live-title').textContent = liveMode === 'cam' ? '📹 Kamera 1 · Merkez market' : '📈 Günün cirosu · saatlik';
});

// ---------------------------------------------------------------- Dönem 2 · işletmeler, hayatım
const BIZ = [
  ['🛒', 'Merkez Market', 'genel müdür: Ayşe', 41000, [3, 4, 4, 5, 6, 6, 7]],
  ['🏭', 'Kasaba Süt Fabrikası', '3. modül · 18 işçi', 22000, [2, 3, 3, 3, 4, 4, 4]],
  ['🚚', 'Hızlı Lojistik', '6 kamyon', 9000, [5, 4, 4, 5, 5, 6, 6]],
  ['☀️', 'Güneş Santrali', 'faturalar −%60', 6000, [2, 2, 3, 3, 3, 3, 3]],
  ['🏘️', 'Konutlar', '14 daire · %92 dolu', 6000, [4, 4, 5, 5, 5, 6, 6]],
];
$('#bizlist').innerHTML = BIZ.map(([e, n, s, inc], i) => `<div class="card biz"><div class="be">${e}</div><div class="bmain"><b>${n}</b><small>${s}</small></div><canvas data-spark="${i}" width="140" height="56"></canvas><div class="up">+${fmt(inc)}</div></div>`).join('') +
  '<div class="card"><b>⚙️ Yatırım fırsatı</b><small>Fabrikaya 4. modül: $90K · günlük +$7K · 2 gün inşaat</small><div class="row" style="margin-top:8px"><button class="btn primary">Yatırım yap</button><button class="btn">Sonra</button></div></div>';
$$('canvas[data-spark]').forEach((c) => {
  const v = BIZ[c.dataset.spark][4];
  const g = c.getContext('2d');
  g.strokeStyle = '#2c9a4a'; g.lineWidth = 4; g.beginPath();
  v.forEach((y, i) => { const X = 6 + i * (128 / (v.length - 1)), Y = 50 - y * 6; i ? g.lineTo(X, Y) : g.moveTo(X, Y); });
  g.stroke();
});

const PEOPLE = [
  ['👩', 'Elif', 'Eşin · 9 yıllık evlilik', 72, ['Akşam yemeği', 'Hediye al', 'Tatile git']],
  ['👦', 'Can', 'Oğlun · 14 yaşında', 58, ['Maça götür', 'Ders çalıştır', 'Harçlık ver']],
  ['🧔', 'Murat', 'Okul arkadaşın · ortaklık istiyor', 64, ['Kahve iç', 'Borç ver', 'Mesafe koy']],
  ['👩‍⚕️', 'Dr. Selin', 'Doktorun', 80, ['Randevu al']],
];
$('#people').innerHTML = PEOPLE.map(([e, n, s, r, acts]) => `<div class="card person"><div class="avatar">${e}</div><div class="pmain"><b>${n}</b><small>${s}</small><div class="bar"><i style="width:${r}%;background:#f29b30"></i></div><div class="pacts">${acts.map((a) => `<button data-act="${n}:${a}">${a}</button>`).join('')}</div></div></div>`).join('');
const ACTS = [
  ['🏋️', 'Spor salonu', '1 saat · $500', { health: 3, money: -500 }],
  ['💈', 'Berber + terzi', '$3K · görünüş', { pub: 1, money: -3000 }],
  ['🏖️', 'Aile tatili', '2 gün · $40K', { rel: 10, health: 4, money: -40000, inf: -2 }],
  ['🥂', 'Ev partisi ver', '$80K · network?', { money: -80000, inf: 4, rel: -3, pub: -2 }, true],
];
$('#acts').innerHTML = ACTS.map(([e, n, s, , neg], i) => `<button class="tile ${neg ? 'neg' : ''}" data-actv="${i}">${e}<b>${n}</b><small>${s}</small></button>`).join('');
$('#acts').addEventListener('click', (e) => {
  const b = e.target.closest('[data-actv]');
  if (!b) return;
  const [, n, , fx] = ACTS[b.dataset.actv];
  toast(`${n}<br><small>${apply2(fx)}</small>`);
});
$('#people').addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]');
  if (!b) return;
  const [who, what] = b.dataset.act.split(':');
  toast(`${who}: ${what}<br><small>${apply2({ rel: 3, money: -1000 })}</small>`);
});

// ---------------------------------------------------------------- Dönem 3 · finans terminali
const M3 = { worth: 48.6e6, risk: 34, rep: 61, health: 70, rel: 55, party: 22 };
const M3_DEF = [['risk', '⚖️ Risk', '#f85149'], ['rep', '🎩 İtibar', '#58a6ff'], ['health', '🩺 Sağlık', '#3fb950'], ['rel', '👪 İlişki', '#d29922'], ['party', '🥂 Parti', '#bc8cff']];
function renderM3() {
  $('#t-worth').textContent = fmt(M3.worth);
  $('#e3-meters').innerHTML = M3_DEF.map(([k, n, c]) => `<div class="t-meter"><span>${n}<b>${Math.round(M3[k])}</b></span><div class="mbar"><i style="width:${M3[k]}%;background:${c}"></i></div></div>`).join('');
}
const STOCKS = [
  { id: 'macros', e: '🛒', n: 'Macros Market Zinciri', p: 4212, own: 38, hist: [] },
  { id: 'otel', e: '🏨', n: 'Anadolu Otelcilik', p: 6120, own: 12, hist: [] },
  { id: 'tekstil', e: '🧵', n: 'Kasaba Tekstil', p: 4980, own: 0, hist: [] },
  { id: 'enerji', e: '⚡', n: 'Kuzey Enerji A.Ş.', p: 9030, own: 51, hist: [] },
  { id: 'banka', e: '🏦', n: 'Şehir Bankası', p: 15200, own: 4, hist: [] },
];
for (const s of STOCKS) {
  let p = s.p * 0.9;
  for (let i = 0; i < 80; i++) { p *= 1 + rnd(-0.012, 0.013); s.hist.push(p); }
  s.p = p;
  s.open = s.hist[s.hist.length - 30];
}
let sel = STOCKS[0];
let lev = 1;
const positions = [];
function pct(s) { return ((s.p - s.open) / s.open) * 100; }
function renderStocks() {
  $('#stocks').innerHTML = STOCKS.map((s) => {
    const c = pct(s);
    return `<div class="stock ${s === sel ? 'sel' : ''}" data-st="${s.id}"><span style="font-size:22px">${s.e}</span><div class="sn"><b>${s.n}</b><small>Hissen %${s.own}${s.own >= 51 ? ' · 🏆 kontrol' : ''}</small></div><div class="sp">$${Math.round(s.p).toLocaleString('tr-TR')}<small class="${c >= 0 ? 'up' : 'down'}">${c >= 0 ? '▲' : '▼'} %${Math.abs(c).toFixed(1)}</small></div></div>`;
  }).join('');
  $('#ticker').innerHTML = [...STOCKS, ...STOCKS].map((s) => { const c = pct(s); return `<span>${s.e} ${s.n.split(' ')[0].toUpperCase()} <b class="${c >= 0 ? 'up' : 'down'}">${c >= 0 ? '▲' : '▼'}${Math.abs(c).toFixed(1)}%</b></span>`; }).join('');
}
$('#stocks').addEventListener('click', (e) => {
  const r = e.target.closest('[data-st]');
  if (!r) return;
  sel = STOCKS.find((s) => s.id === r.dataset.st);
  renderStocks();
  drawChart();
});
const chart = $('#chart');
const ch = chart.getContext('2d');
function drawChart() {
  const W = chart.width, H = chart.height;
  const h = sel.hist.slice(-60);
  const lo = Math.min(...h) * 0.995, hi = Math.max(...h) * 1.005;
  const y = (v) => H - 20 - ((v - lo) / (hi - lo)) * (H - 40);
  ch.clearRect(0, 0, W, H);
  ch.strokeStyle = '#21262d';
  for (let i = 1; i < 4; i++) { ch.beginPath(); ch.moveTo(0, (H / 4) * i); ch.lineTo(W, (H / 4) * i); ch.stroke(); }
  const up = h[h.length - 1] >= h[0];
  const col = up ? '#3fb950' : '#f85149';
  const grd = ch.createLinearGradient(0, 0, 0, H);
  grd.addColorStop(0, up ? 'rgba(63,185,80,0.35)' : 'rgba(248,81,73,0.35)');
  grd.addColorStop(1, 'rgba(0,0,0,0)');
  ch.beginPath();
  h.forEach((v, i) => { const X = (i / (h.length - 1)) * W; i ? ch.lineTo(X, y(v)) : ch.moveTo(X, y(v)); });
  ch.lineTo(W, H); ch.lineTo(0, H); ch.closePath();
  ch.fillStyle = grd; ch.fill();
  ch.beginPath();
  h.forEach((v, i) => { const X = (i / (h.length - 1)) * W; i ? ch.lineTo(X, y(v)) : ch.moveTo(X, y(v)); });
  ch.strokeStyle = col; ch.lineWidth = 3; ch.stroke();
  // açık pozisyonların giriş çizgileri
  for (const p of positions.filter((q) => q.s === sel)) {
    ch.setLineDash([8, 6]); ch.strokeStyle = '#d29922'; ch.lineWidth = 2;
    ch.beginPath(); ch.moveTo(0, y(p.entry)); ch.lineTo(W, y(p.entry)); ch.stroke(); ch.setLineDash([]);
  }
  $('#t-name').textContent = `${sel.e} ${sel.n}`;
  $('#t-price').textContent = `$${Math.round(sel.p).toLocaleString('tr-TR')}`;
  $('#t-price').className = up ? 'up' : 'down';
}
$('#lev').addEventListener('click', (e) => {
  const b = e.target.closest('button[data-lev]');
  if (!b) return;
  lev = +b.dataset.lev;
  $$('#lev button').forEach((x) => x.classList.toggle('on', x === b));
  $('#lev-note').textContent = {
    1: '1×: kayıp en fazla yatırdığın kadar.',
    2: '2×: kazanç da kayıp da iki katı.',
    5: '5×: %20 ters hareket teminatı siler. Teminat çağrısı gelebilir.',
    10: '10×: %10 ters hareket = pozisyon tasfiye. Risk iştahı ve hukuki risk artar.',
  }[lev];
});
$$('[data-trade]').forEach((b) => b.addEventListener('click', () => {
  const margin = 1e6;
  if (M3.worth < margin) return toast('Yeterli nakit yok');
  M3.worth -= margin;
  positions.push({ s: sel, dir: b.dataset.trade === 'long' ? 1 : -1, entry: sel.p, margin, lev, warned: false });
  M3.risk = clamp(M3.risk + lev * 1.5, 0, 100);
  renderM3();
  renderPositions();
  drawChart();
  toast(`${b.dataset.trade === 'long' ? '▲ Yükseliş' : '▼ Düşüş'} pozisyonu açıldı · ${lev}× · ${sel.n}`);
}));
function pnl(p) { return p.margin * p.lev * p.dir * ((p.s.p - p.entry) / p.entry); }
function renderPositions() {
  if (!positions.length) { $('#positions').innerHTML = '<p class="empty">Henüz pozisyon yok.</p>'; return; }
  $('#positions').innerHTML = positions.map((p, i) => {
    const v = pnl(p);
    const warn = v < -p.margin * 0.6;
    return `<div class="pos ${warn ? 'warn' : ''}"><b>${p.dir > 0 ? '▲' : '▼'} ${p.s.n} · ${p.lev}×</b><span class="pnl ${v >= 0 ? 'up' : 'down'}">${v >= 0 ? '+' : ''}${fmt(v)}</span><small>teminat ${fmt(p.margin)} · giriş $${Math.round(p.entry).toLocaleString('tr-TR')}</small>${warn ? '<span class="margin">⚠️ Teminat çağrısı: kapat ya da teminat ekle</span>' : ''}<button data-close="${i}">Pozisyonu kapat</button></div>`;
  }).join('');
}
$('#positions').addEventListener('click', (e) => {
  const b = e.target.closest('[data-close]');
  if (!b) return;
  const p = positions.splice(+b.dataset.close, 1)[0];
  const v = pnl(p);
  M3.worth += p.margin + v;
  renderM3(); renderPositions(); drawChart();
  toast(`Pozisyon kapandı: ${v >= 0 ? '+' : ''}${fmt(v)}`);
});
function tick3() {
  for (const s of STOCKS) {
    // pozisyon açıkken oynaklık biraz artar (gösteri için)
    const vol = positions.some((p) => p.s === s) ? 0.02 : 0.008;
    s.p *= 1 + rnd(-vol, vol * 1.02);
    s.hist.push(s.p);
    if (s.hist.length > 200) s.hist.shift();
  }
  for (let i = positions.length - 1; i >= 0; i--) {
    const p = positions[i];
    if (pnl(p) <= -p.margin) {
      positions.splice(i, 1);
      M3.rel = clamp(M3.rel - 5, 0, 100);
      M3.health = clamp(M3.health - 3, 0, 100);
      toast(`💥 Pozisyon tasfiye edildi: ${p.s.n} ${p.lev}× · ${fmt(-p.margin)}<br><small>Elif: "Yine mi?" · 👪 −5 · 🩺 −3</small>`);
      renderM3();
    }
  }
  const day = STOCKS.reduce((a, s) => a + pct(s) * s.own, 0) / 100;
  $('#t-day').textContent = `${day >= 0 ? '▲' : '▼'} %${Math.abs(day).toFixed(1)} bugün`;
  $('#t-day').className = day >= 0 ? 'up' : 'down';
  if (era === '3') { renderStocks(); renderPositions(); drawChart(); }
}

const POWER = [
  { t: 'Macros\'ta kontrol için %13 eksik', p: 'Kurucu aile hisselerini satmak istemiyor. Fiyatı düşürüp toplamanın yolları var.', o: [
    ['Kötü haber söylentisi yay', 'risk +15', { risk: 15, rep: -4, worth: 2.5e6 }, 'Fiyat %9 düştü, %13\'ü topladın. Gazeteci iz sürüyor.', true],
    ['Aileye cömert teklif ver', '$8M', { worth: -8e6, rep: 4 }, 'Hisseler senin. Kurucu aile basına teşekkür etti.'],
    ['Bekle', '', {}, 'Fırsat başka bir zamana kaldı.'],
  ] },
  { t: 'İçeriden bilgi', p: 'Bankadaki tanıdığın, Kuzey Enerji\'nin devlet ihalesini kazandığını yarın açıklanmadan söylüyor.', o: [
    ['Bugün hisse al', 'risk +20', { risk: 20, worth: 4e6 }, '+$4M. SPK işlemlerini incelemeye aldı.', true],
    ['Teşekkür et, dokunma', '', { rep: 3 }, 'Temiz kaldın.'],
  ] },
];
const SOCIETY = [
  { t: '🛥️ Yat partisi ver', p: 'Kasabanın tüm zenginleri ve iki bakan yardımcısı davetli. Masraf büyük, getirisi belirsiz.', o: [
    ['Görkemli olsun', '$2M', { worth: -2e6, rep: 6, rel: -6, health: -3, party: 12 }, 'Bir bakan yardımcısıyla tanıştın. Gazete: "Kasabada israf gecesi".'],
    ['Sade olsun', '$400K', { worth: -4e5, rep: 2, party: 4 }, 'Kimse konuşmadı, kimse de unutmadı.'],
    ['Vazgeç', '', { rel: 3 }, 'Ailenle sessiz bir hafta sonu.'],
  ] },
  { t: '✈️ Özel jet', p: 'Satıcı "Senin seviyendeki herkeste var" diyor.', o: [
    ['Al', '$12M · bakım $40K/gün', { worth: -12e6, rep: 5, health: 2 }, 'Toplantılara zamanında yetişiyorsun. Gider kalemi büyüdü.'],
    ['Kirala, gerekince kullan', '$150K/sefer', { worth: -1.5e5 }, 'Akıllıca.'],
  ] },
  { t: '🎭 Hayır gecesi', p: 'Kanser vakfının gala yemeğinde masan hazır. Sosyetenin en "temiz" etkinliği.', o: [
    ['Bağış yap', '$1M', { worth: -1e6, rep: 8 }, 'Alkış aldın. Vicdan puanı arttı (gizli).'],
    ['Sadece katıl', '$50K', { worth: -5e4, rep: 2 }, 'Fotoğraflarda yer aldın.'],
  ] },
  { t: '🎨 Sanat müzayedesi', p: 'Ünlü bir ressamın "kayıp" tablosu açık artırmada. Galerici "yatırım" diyor.', o: [
    ['Pey ver, al', '$3M', { worth: -3e6, rep: 4, party: 3 }, 'Tablo salonunda. Bir uzman imzaya şüpheyle baktı… (değeri ya ikiye katlanacak ya sıfırlanacak)'],
    ['Uzman raporu iste', '$50K', { worth: -5e4 }, 'Rapor: sahte. Galerici kasabayı terk etti.'],
    ['İlgilenme', '', {}, 'Başka biri aldı.'],
  ] },
  { t: '🏇 Yarış atı', p: 'Şampiyon soyundan bir tay satışta. At sahipleri kulübüne üyelik de geliyor.', o: [
    ['Al, ahır kur', '$1.5M + $20K/gün', { worth: -1.5e6, rep: 5, party: 5 }, 'Her yarış günü locadasın; iş dünyası da orada.'],
    ['Ortak ol', '$400K', { worth: -4e5, rep: 2, party: 2 }, 'Masraf da şan da paylaşılıyor.'],
  ] },
  { t: '⛳ Golf ve yat kulübü', p: 'Yıllık aidat yüksek ama her hafta "kulüpte tanıştığın biri" fırsat kartı getirir.', o: [
    ['Üye ol', '$250K/yıl', { worth: -2.5e5, rep: 3, party: 4, health: 2 }, 'İlk hafta bir banka genel müdürüyle aynı masadasın.'],
    ['Gerek yok', '', { rel: 1 }, 'Hafta sonların sana kaldı.'],
  ] },
  { t: '🏝️ Özel ada tatili', p: 'Bir haftalık kiralık ada. Ekonomi zorda, gazeteler fotoğraf peşinde.', o: [
    ['Aileyle git', '$800K', { worth: -8e5, rel: 10, health: 5, rep: -4 }, 'Çocuklar seni yıllardır böyle görmemişti. Manşet: "Halk zorda, o adada".'],
    ['Arkadaşlarla parti adası', '$1.5M', { worth: -1.5e6, party: 15, health: -6, rel: -8, rep: -3 }, 'Üç gece uyumadın. Dönüşte Elif kapıyı açmadı.'],
    ['Kasabada kal', '', { rep: 2 }, '"Sade patron" haberi çıktı.'],
  ] },
  { t: '🏎️ Lüks araba koleksiyonu', p: 'Galerici yeni gelen spor arabayı "yalnız sizin için" ayırmış.', o: [
    ['Al, kendin sür', '$900K · kaza riski', { worth: -9e5, rep: 3, party: 6, health: -2 }, 'Sahil yolunda 220 km/s. Kalbin hâlâ hızlı atıyor. (gizli: kaza riski arttı)'],
    ['Al, şoför kullansın', '$900K', { worth: -9e5, rep: 3 }, 'Arka koltukta hız yok ama itibar var.'],
    ['Alma', '', {}, 'Galerici bir sonrakini bekliyor.'],
  ] },
  { t: '🥂 Sabaha kadar gala', p: 'Moda haftasının kapanış gecesi. Ertesi sabah 9\'da yönetim kurulu toplantın var.', o: [
    ['Sabaha kadar kal', '', { party: 10, health: -5, rep: 2 }, 'Toplantıda gözlerin kapanıyordu. Bir kararı yanlış imzaladın.'],
    ['Gece yarısı çık', '', { party: 3, rep: 1 }, 'Herkesle fotoğraf, yeterli uyku.'],
  ] },
];
// Konu etiketleri (Bugün listesinde renkli şerit)
const K3 = { borsa: ['BORSA', '#3fb950'], siyaset: ['SİYASET', '#58a6ff'], kulup: ['KULÜP', '#f0883e'], aile: ['AİLE', '#d29922'], saglik: ['SAĞLIK', '#f85149'], sosyete: ['SOSYETE', '#bc8cff'] };
const M3_NAME = { worth: '💵', risk: '⚖️ Risk', rep: '🎩 İtibar', health: '🩺 Sağlık', rel: '👪 İlişki', party: '🥂 Parti' };
function apply3(fx) {
  const parts = [];
  for (const [k, v] of Object.entries(fx)) {
    if (!v) continue;
    M3[k] = k === 'worth' ? M3[k] + v : clamp(M3[k] + v, 0, 100);
    parts.push(k === 'worth' ? `💵 ${v > 0 ? '+' : ''}${fmt(v)}` : `${M3_NAME[k]} ${v > 0 ? '+' : ''}${v}`);
  }
  renderM3();
  return parts.join(' · ');
}
function renderCards(el, list, key) {
  el.innerHTML = list.map((c, i) => {
    const [kn, col] = K3[c.kind] ?? [];
    const head = kn ? `<div class="dk"><span>${kn}</span><span>${c.time ?? ''}</span></div>` : '';
    const body = c.done
      ? `<div class="result ${c.done.bad ? 'bad' : ''}">${c.done.text}${c.done.fx ? `<div class="tagline">${c.done.fx}</div>` : ''}</div>`
      : `<div class="opts">${c.o.map(([l, s], j) => `<button data-${key}="${i}:${j}"><span>${l}</span><small>${s}</small></button>`).join('')}</div>`;
    return `<div class="pcard ${kn ? 'kind' : ''}" style="${col ? `--c:${col}` : ''}">${head}<h4>${c.t}</h4><p>${c.p}</p>${body}</div>`;
  }).join('');
}
function bindCards(el, list, key, after) {
  el.addEventListener('click', (e) => {
    const b = e.target.closest(`[data-${key}]`);
    if (!b) return;
    const [i, j] = b.dataset[key].split(':').map(Number);
    const [label, , fx, text, bad] = list[i].o[j];
    const sum = apply3(fx);
    list[i].done = { text, bad, fx: sum };
    renderCards(el, list, key);
    if (sum) toast(`${label}<br><small>${sum}</small>`);
    after?.();
  });
}
renderCards($('#power'), POWER, 'pw'); bindCards($('#power'), POWER, 'pw');
renderCards($('#society'), SOCIETY, 'so'); bindCards($('#society'), SOCIETY, 'so');

// Bugün: tüm konular tek listede (Baron dönemine özgü kartlar)
const FEED3 = [
  { kind: 'borsa', time: '09:30 · açılış', t: 'Macros\'ta sert düşüş', p: 'Gece gelen haberle Macros hissesi %8 düştü. 5× pozisyonun teminat sınırına yaklaştı.', o: [
    ['Teminat ekle', '$2M', { worth: -2e6, risk: -3 }, 'Pozisyon kurtuldu. Öğleden sonra fiyat toparlandı.'],
    ['Pozisyonu zararına kapat', '−$1.4M', { worth: -1.4e6 }, 'Zararı kestin. Akşam fiyat geri döndü, hayıflandın.', true],
    ['Bekle, döner', 'riskli', { risk: 6, health: -2 }, 'Gün boyu ekrana kilitlendin. Kalp çarpıntısı.', true],
  ] },
  { kind: 'siyaset', time: '11:00 · makam', t: 'Seçim kampanyasına "bağış"', p: 'İnşaat patronu Rıza Bey kampanyana $3M bağış öneriyor. Karşılığında liman ihalesini istiyor.', o: [
    ['Kabul et', '+$3M · risk +18', { worth: 3e6, risk: 18, rep: -3 }, 'Kampanya kasası doldu. Muhalefet "ihale" sözcüğünü fısıldamaya başladı.', true],
    ['Bağışı al, söz verme', 'risk +6', { worth: 3e6, risk: 6 }, 'Rıza Bey kırgın. Bir gün faturasını keser.'],
    ['Reddet, basına açıkla', '', { rep: 7 }, 'Manşet: "Başkan rüşveti geri çevirdi".'],
  ] },
  { kind: 'kulup', time: '14:00 · stadyum', t: 'Yıldız forvet teklifi', p: 'Şampiyonluk için bonservisi $9M olan bir forvet alınabilir. Kulübün borcu $6M.', o: [
    ['Cebinden al', '$9M', { worth: -9e6, rep: 6 }, 'Taraftar havaalanında karşıladı. Kulüp sevgisi zirvede.'],
    ['Kulübe borçla aldır', 'kulüp borcu +$9M', { rep: 3, risk: 4 }, 'Forvet geldi; denetçiler kulüp bütçesine baktı.'],
    ['Alma', '', { rep: -4 }, 'Tribün: "Başkan istifa!"'],
  ] },
  { kind: 'aile', time: '19:00 · ev', t: 'Can yurt dışında okumak istiyor', p: 'Oğlun Londra\'da işletme okumak istiyor. Elif karşı: "Burada kalsın, holdingi öğrensin."', o: [
    ['Gönder', '$400K/yıl', { worth: -4e5, rel: 4 }, 'Can havalimanında sarıldı. Elif birkaç gün küs.'],
    ['Holdingde staja başlat', '', { rel: -3 }, 'Can kırgın ama işi öğreniyor. Varis yolunda.'],
    ['Karar Can\'ın, sen karışma', '', { rel: 6 }, 'Can Londra\'yı seçti, kendi bursunu buldu.'],
  ] },
  { kind: 'saglik', time: 'bu hafta', t: 'Uykusuz geceler', p: 'Borsa ekranı gece de açık. Dr. Selin: "Stres testine gel."', o: [
    ['Teste git, akşamları ekran yok', '', { health: 7, worth: -2e5 }, 'Tansiyon düştü. Gece pozisyonları otomatik kapanıyor.'],
    ['Erteleme', '', { health: -5 }, 'Bir sabah göğsün sıkıştı. Geçti… şimdilik.', true],
  ] },
];
const updBadge3 = () => {
  const left = FEED3.filter((c) => !c.done).length;
  $('#e3-left').textContent = left ? `${left} konu bekliyor` : 'hepsi tamam ✔️';
  $('#e3-badge').textContent = left;
  $('#e3-badge').classList.toggle('hidden', !left);
};
renderCards($('#feed3'), FEED3, 'f3'); bindCards($('#feed3'), FEED3, 'f3', updBadge3); updBadge3();

// Şehir: siyaset + kulüp + holding özeti
const POL3 = [
  { t: '🏗️ Liman genişletme projesi', p: 'Meclis onayı senin elinde. Limanda payın olan bir şirket var: çıkar çatışması.', o: [
    ['Onayla, payını açıkla', '', { rep: 4, worth: 1.5e6 }, 'Şeffaflık övgü aldı; kazancın da oldu.'],
    ['Onayla, payını gizle', 'risk +15', { risk: 15, worth: 3e6 }, 'Kazanç büyük. Bir gazeteci şirket kayıtlarını istedi.', true],
    ['Projeyi ertele', '', { rep: -2 }, 'Esnaf hayal kırıklığında.'],
  ] },
  { t: '🗳️ 3. dönem kararı', p: 'Kanun iki dönem diyor. Meclisteki çoğunluğunla kuralı değiştirebilirsin.', o: [
    ['Kuralı değiştir, aday ol', 'otokrasi yolu', { risk: 10, rep: -8 }, 'Aday oldun. Meydanda ilk protesto.', true],
    ['Bırak, yerine adamını aday göster', '', { rep: 3 }, 'Perde arkasında güçlü kalıyorsun.'],
    ['Siyaseti bırak', '', { rel: 6, health: 4, rep: -2 }, 'Akşamları evdesin. Elif şaşkın.'],
  ] },
];
const CLUB3 = [
  { t: '🏟️ Yeni stadyum', p: 'Kulübün eski stadyumu küçük. Şehir arazisine 30.000 kişilik stadyum.', o: [
    ['Belediye arazisini kulübe ver', 'risk +10', { risk: 10, rep: 5 }, 'Taraftar bayram ediyor; muhalefet "yolsuzluk" diyor.'],
    ['Holding yapsın, adını alsın', '$25M', { worth: -25e6, rep: 8 }, '"Holding Arena" tabelası asıldı.'],
  ] },
];
renderCards($('#city-pol'), POL3, 'cp'); bindCards($('#city-pol'), POL3, 'cp');
renderCards($('#city-club'), CLUB3, 'cc'); bindCards($('#city-club'), CLUB3, 'cc');
$('#city-biz').innerHTML = `<div class="pcard">${[['🛒 Market zinciri (6 şube)', '+$210K/gün'], ['🏭 Fabrikalar', '+$95K/gün'], ['🏦 Kendi bankan', '+$60K/gün'], ['🏘️ Konutlar', '+$40K/gün'], ['⚡ Enerji', '+$25K/gün']].map(([a, b]) => `<div class="bizrow"><span>${a}</span><b class="up">${b}</b></div>`).join('')}</div>`;

// Hayatım: kişiler + sağlık
const PEOPLE3 = [
  { e: '👩', n: 'Elif', s: 'Eşin · "Seni artık hiç görmüyorum"', r: 52, acts: [['Akşam yemeği', { rel: 4 }], ['Sürpriz tatil', { rel: 9, worth: -3e5, health: 3 }], ['Pahalı hediye', { rel: 2, worth: -5e5 }]] },
  { e: '👦', n: 'Can', s: 'Oğlun · 19 yaşında, varis adayı', r: 61, acts: [['Maça götür', { rel: 4 }], ['Holdingde iş ver', { rel: 2 }], ['Araba al', { rel: 1, worth: -2e5 }]] },
  { e: '👧', n: 'Deniz', s: 'Kızın · 12 yaşında, piyano yarışması var', r: 78, acts: [['Yarışmaya git', { rel: 6, rep: -1 }], ['Telefonla ara', { rel: 1 }]] },
  { e: '🧔', n: 'Murat', s: 'Eski ortağın · borsada batmış, yardım istiyor', r: 40, acts: [['Borç ver', { rel: 5, worth: -1e6 }], ['İş ver', { rel: 4 }], ['Görmezden gel', { rel: -4, rep: -1 }]] },
];
function renderPeople3() {
  $('#people3').innerHTML = PEOPLE3.map((p, i) => `<div class="pcard p3"><div class="avatar">${p.e}</div><div class="pm"><b>${p.n}</b><small>${p.s}</small><div class="mbar"><i style="width:${p.r}%"></i></div><div class="acts">${p.acts.map(([a], j) => `<button data-p3="${i}:${j}">${a}</button>`).join('')}</div></div></div>`).join('');
}
$('#people3').addEventListener('click', (e) => {
  const b = e.target.closest('[data-p3]');
  if (!b) return;
  const [i, j] = b.dataset.p3.split(':').map(Number);
  const p = PEOPLE3[i];
  const [a, fx] = p.acts[j];
  p.r = clamp(p.r + (fx.rel ?? 0) * 1.5, 0, 100);
  toast(`${p.n}: ${a}<br><small>${apply3(fx)}</small>`);
  renderPeople3();
});
renderPeople3();
$('#health3').innerHTML = `<div class="pcard"><h4>Stres yüksek</h4><p>Açık pozisyonlar ve seçim takvimi uykunu bölüyor. Sağlık 50'nin altına inerse hastane kartları başlar.</p><div class="opts"><button data-h3="gym"><span>🏋️ Kişisel antrenör</span><small>$20K/hafta</small></button><button data-h3="rest"><span>🌿 Bir hafta tam izin</span><small>kararlar genel müdüre</small></button></div></div>`;
$('#health3').addEventListener('click', (e) => {
  const b = e.target.closest('[data-h3]');
  if (!b) return;
  toast(b.dataset.h3 === 'gym' ? `Antrenör başladı<br><small>${apply3({ health: 5, worth: -2e4 })}</small>` : `İzindesin<br><small>${apply3({ health: 10, rel: 5, rep: -2 })}</small>`);
});

// ---------------------------------------------------------------- Dönem 4 · hayat günlüğü
const M4 = { health: 48, family: 70, conscience: 62, legacy: 35 };
const M4_DEF = [['health', 'Sağlık'], ['family', 'Aile'], ['conscience', 'Vicdan'], ['legacy', 'Miras']];
function renderM4() {
  $('#e4-meters').innerHTML = M4_DEF.map(([k, n]) => `<div class="j-meter"><span>${n}<b>${M4[k]}</b></span><div class="mbar"><i style="width:${M4[k]}%"></i></div></div>`).join('');
}
const JOURNAL = [
  { when: 'Sabah, hastane', t: 'Tahlil sonuçları', p: 'Dr. Selin kalbinin yorulduğunu söylüyor. "İş temposunu bırakmazsan iki yıl, bırakırsan on yıl" diyor.', o: [
    ['Holdingi Can\'a devret, emekli ol', 'Sağlık +15', { health: 15, family: 8, legacy: 5 }, 'Can ilk yönetim kurulunu topladı. Sen bahçeyle ilgileniyorsun.'],
    ['Yarı zamanlı devam', '', { health: 5 }, 'Haftada üç gün ofis. Selin Hanım ikna olmadı.'],
    ['Hiçbir şey değişmesin', 'Sağlık −10', { health: -10, legacy: 2 }, 'Toplantılar sürüyor. Göğsündeki sıkışma da.'],
  ] },
  { when: 'Öğle, üniversite rektörlüğü', t: 'Vakıf mı, üniversite mi?', p: 'Kasabanın gençleri büyük şehre gidiyor. Rektör adayı, adını taşıyacak bir üniversite öneriyor.', o: [
    ['Üniversite kur', '$40M', { legacy: 30, conscience: 8 }, 'Temel atma töreni yapıldı. "Yılmaz Üniversitesi" tabelası asıldı.'],
    ['Burs vakfı kur', '$8M', { legacy: 15, conscience: 10 }, 'Her yıl 200 öğrenciye burs.'],
    ['Kurma, parayı aile tutsun', '', { family: 4, conscience: -6 }, 'Torunların hesabına aktarıldı.'],
  ] },
  { when: 'Akşam, eski mahalle', t: 'Eski rakip kapıda', p: 'Yıllar önce borsada batırdığın Macros\'un kurucusu Kemal Bey. Yaşlanmış, hasta. Sadece konuşmak istiyor.', o: [
    ['İçeri al, özür dile', '', { conscience: 12, health: 2 }, 'Saatlerce konuştunuz. Ayrılırken elini sıktı.'],
    ['Kapıyı açma', '', { conscience: -5 }, 'Ertesi gün mektubu geldi. Okumadın.'],
  ] },
];
function renderJournal() {
  $('#journal').innerHTML = JOURNAL.map((c, i) => `<div class="entry"><div class="when">${c.when}</div><h4>${c.t}</h4><p>${c.p}</p>${c.done ? `<div class="result">${c.done}</div>` : `<div class="opts">${c.o.map(([l, s], j) => `<button data-jr="${i}:${j}"><span>${l}</span><small>${s}</small></button>`).join('')}</div>`}</div>`).join('');
}
$('#journal').addEventListener('click', (e) => {
  const b = e.target.closest('[data-jr]');
  if (!b) return;
  const [i, j] = b.dataset.jr.split(':').map(Number);
  const [, , fx, text] = JOURNAL[i].o[j];
  for (const [k, v] of Object.entries(fx)) M4[k] = clamp(M4[k] + v, 0, 100);
  JOURNAL[i].done = text;
  renderM4(); renderJournal();
});
const HEIRS = [['👦 Can', 'oğlun, holdingi yönetiyor'], ['🏛️ Vakıf', 'servetin hayır işine'], ['🏙️ Belediye', 'kasabaya park ve okul'], ['🤐 Kimse', 'vasiyet yok, mahkemelik']];
$('#heirs').innerHTML = HEIRS.map(([n, s], i) => `<button data-heir="${i}" class="${i === 0 ? 'on' : ''}">${n}<small>${s}</small></button>`).join('');
$('#heirs').addEventListener('click', (e) => {
  const b = e.target.closest('[data-heir]');
  if (!b) return;
  $$('#heirs button').forEach((x) => x.classList.toggle('on', x === b));
});

// ---------------------------------------------------------------- Son · anma
const AXES = [['wealth', '💰 Servet'], ['conscience', '😇 Vicdan'], ['family', '👪 Aile'], ['people', '🏛️ Halk'], ['health', '🩺 Sağlık'], ['legacy', '📜 Miras'], ['party', '🥂 Parti']];
const S = { wealth: 70, conscience: 80, family: 60, people: 65, health: 55, legacy: 85, party: 20 };
const core = (s) => [s.wealth, s.conscience, s.family, s.people, s.health, s.legacy];
const ENDINGS = [
  { id: 'benefactor', e: '🕊️', n: 'Kasabanın Velinimeti', c: 'Vicdan + Miras yüksek',
    ep: '"Aldığından fazlasını bıraktı."', news: 'Kasaba yasta: üniversitenin kurucusu son yolculuğuna binlerce kişiyle uğurlandı', spoke: 'Burslu öğrencilerinden biri', crowd: '4.200 kişi',
    score: (s) => s.conscience * 1.2 + s.legacy * 1.3 - Math.max(0, 50 - s.conscience) * 2 },
  { id: 'legend', e: '👑', n: 'Efsanevi Patron', c: 'Servet + Halk yüksek, Vicdan orta',
    ep: '"Tek kasadan bir imparatorluk kurdu."', news: 'Bir devrin sonu: Kasabanın en büyük patronu hayatını kaybetti', spoke: 'Belediye başkanı', crowd: '3.100 kişi',
    score: (s) => s.wealth * 1.3 + s.people * 1.1 - Math.abs(s.conscience - 55) * 0.6 },
  { id: 'family', e: '👨‍👩‍👧', n: 'Sevilen Aile Büyüğü', c: 'Aile çok yüksek',
    ep: '"En büyük serveti, sofrasındaki kalabalıktı."', news: 'Torunlarından duygusal veda: "Dedemiz her pazar oradaydı"', spoke: 'En küçük torunu', crowd: '600 kişi',
    score: (s) => s.family * 2 + s.health * 0.4 },
  { id: 'people', e: '🏛️', n: 'Halkın Adamı', c: 'Halk/Nüfuz çok yüksek',
    ep: '"Kapısı herkese açıktı."', news: 'Eski başkan için meydanda anma: esnaf kepenk kapattı', spoke: 'Mahalle muhtarı', crowd: '6.800 kişi',
    score: (s) => s.people * 1.9 + s.conscience * 0.4 },
  { id: 'baron', e: '🦈', n: 'Acımasız Baron', c: 'Servet yüksek + Vicdan düşük',
    ep: '"Kazandı. Her seferinde. Bedelini başkaları ödedi."', news: 'Tartışmalı iş insanı öldü: mirası mahkemelik olabilir', spoke: 'Avukatı', crowd: '140 kişi',
    score: (s) => s.wealth * 1.2 + (100 - s.conscience) * 1.4 },
  { id: 'lonely', e: '🕴️', n: 'Yalnız Zengin', c: 'Servet yüksek + Aile düşük',
    ep: '"Her şeyi vardı. Kimsesi yoktu."', news: 'Kasabanın en zengini sessizce toprağa verildi', spoke: 'Kimse', crowd: '35 kişi',
    score: (s) => s.wealth * 1.2 + (100 - s.family) * 1.3 + (100 - s.people) * 0.3 },
  { id: 'forgotten', e: '🌫️', n: 'Unutulan Patron', c: 'Hiçbir alan öne çıkmadı ya da servet eridi',
    ep: '"Bir zamanlar burada bir market vardı."', news: 'Kısa bir haber: eski market sahibi vefat etti', spoke: 'Eski kasiyeri', crowd: '20 kişi',
    score: (s) => 160 - Math.max(...core(s)) * 0.8 + (100 - s.wealth) * 0.9 },
  { id: 'early', e: '⚡', n: 'Erken Veda', c: 'Sağlık çok düşük ya da aşırı parti: Miras dönemine gelemeden',
    ep: '"Hızlı yaşadı, erken gitti."', news: '', spoke: '', crowd: '',
    early: true, score: () => -1 },
];
// Erken vedanın biçimi: parti/hız ya da ihmal edilen sağlık
function earlyCause(s) {
  if (s.party >= 70) return { e: '🛥️', how: 'yat partisinde denize düştü', news: 'Sosyete şokta: ünlü iş insanı parti gecesi hayatını kaybetti' };
  if (s.party >= 50) return { e: '🏎️', how: 'sahil yolunda spor arabasıyla kaza yaptı', news: 'Sahil yolunda feci kaza: holding patronu kurtarılamadı' };
  if (s.health < 12) return { e: '🏥', how: 'yıllarca ertelediği hastalığa yenildi', news: 'Kontrollere hiç gitmemişti: kasabanın patronu hastanede öldü' };
  return { e: '💔', how: 'toplantı masasında kalp krizi geçirdi', news: 'Yönetim kurulunda kalp krizi: patron masasında öldü' };
}
const isEarly = (s) => s.health < 25 && (s.party >= 50 || s.health < 15);
let forced = null;
function pickEnding() {
  if (forced) return forced;
  if (isEarly(S)) return ENDINGS.find((x) => x.early);
  return ENDINGS.reduce((a, b) => (b.score(S) > a.score(S) ? b : a));
}
function renderEnd() {
  const en = pickEnding();
  $('#end-emoji').textContent = en.e;
  $('#end-title').textContent = en.n;
  $('#end-epitaph').textContent = en.ep;
  if (en.early) {
    // Erken veda: yine yaşanan hayata göre renklenir (vicdan yüksekse kalabalık cenaze), ama vasiyet yok
    const c = earlyCause(S);
    const loved = S.conscience + S.people > 120;
    $('#end-emoji').textContent = `⚡${c.e}`;
    $('#end-name').textContent = 'Ahmet Yılmaz · 1 gün – 1.214. gün (Sv.83)';
    $('#end-headline').innerHTML = `${c.news}<br><small style="font-size:13px;letter-spacing:0;opacity:.8">Vasiyet yok: servet mahkemelik, çocuklar ve ortaklar arasında paylaşım kavgası. Holding üçe bölünüyor.</small>`;
    $('#end-epitaph').textContent = `"Hızlı yaşadı, erken gitti." ${c.how[0].toUpperCase()}${c.how.slice(1)}.`;
    $('#end-facts').innerHTML = [['Cenazeye gelen', loved ? '2.600 kişi' : '90 kişi'], ['Konuşmayı yapan', loved ? 'Eşi Elif' : 'Avukatı'], ['Miras', '⚖️ mahkemelik'], ['Derece', '⭐⭐ (erken veda)']].map(([a, b]) => `<div>${a}<b>${b}</b></div>`).join('');
  } else {
    $('#end-name').textContent = 'Ahmet Yılmaz · 1 gün – 1.468. gün';
    $('#end-headline').textContent = en.news;
    $('#end-facts').innerHTML = [['Cenazeye gelen', en.crowd], ['Konuşmayı yapan', en.spoke], ['Hayat süresi', '1.468 gün'], ['Derece', S.wealth > 60 ? '⭐⭐⭐' : '⭐⭐']].map(([a, b]) => `<div>${a}<b>${b}</b></div>`).join('');
  }
  $$('#endings button').forEach((b) => b.classList.toggle('on', b.dataset.end === en.id));
}
$('#sliders').innerHTML = AXES.map(([k, n]) => `<label class="slider"><span>${n}</span><input type="range" min="0" max="100" value="${S[k]}" data-ax="${k}"><output>${S[k]}</output></label>`).join('');
$('#sliders').addEventListener('input', (e) => {
  const r = e.target.closest('input[data-ax]');
  if (!r) return;
  S[r.dataset.ax] = +r.value;
  r.nextElementSibling.textContent = r.value;
  forced = null;
  renderEnd();
});
$('#endings').innerHTML = ENDINGS.map((x) => `<button data-end="${x.id}"><span>${x.e}</span><div><b>${x.n}</b><small>${x.c}</small></div></button>`).join('');
$('#endings').addEventListener('click', (e) => {
  const b = e.target.closest('[data-end]');
  if (!b) return;
  forced = ENDINGS.find((x) => x.id === b.dataset.end);
  renderEnd();
  $('#phone .eraend .scroll').scrollTo({ top: 0, behavior: 'smooth' });
});

// ---------------------------------------------------------------- başlat
renderM2(); renderFeed(); renderM3(); renderStocks(); renderPositions(); drawChart(); renderM4(); renderJournal(); renderEnd();
let last = 0;
function loop(t) {
  if (era === '2') drawCam(t);
  if (t - last > 1000) { last = t; tick3(); }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
// Dönem 2'de saat ilerlesin (gösteri)
let min = 14 * 60 + 20;
setInterval(() => { min += 5; $('#e2-clock').textContent = `${String(Math.floor(min / 60) % 24).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`; }, 2000);
// Üstteki "Geçiş sahnesi": bu dönemin açılış sahnesini gösterir
window.showEra = showEra;
window.apply2 = apply2;
window.showUnlock = showUnlock;
window.toast = toast;
$('#scene-btn').addEventListener('click', () => showUnlock({ 0: 'holding', 1: 'holding', 2: 'holding', 3: 'baron', 4: 'legacy', end: 'legacy' }[era]));
showEra(location.hash.slice(1) || '2');
window.addEventListener('hashchange', () => { const h = location.hash.slice(1); if (h && h !== era) showEra(h); });
