import { t } from './i18n.js';
import { CLUB, PATRON, DAY, FINANCE } from './config.js';
import { formatMoney } from './hud.js';

// Plan 2.0 §2 · "Patron telefonu" (şehir modu ana ekranı). Plaza açılınca 3D ofis yerine tek ekran panel:
// üstte ölçüler ve saat, canlı market kutusu (2B kamera ya da ciro grafiği), sekmeler
// Bugün · İşletmeler · Kulüp · Siyaset · Hayatım · Haberler, altta markete/şehre/ofise git.
// 3D çizilmez (game.render atlar). "🏢 Ofis" eski 3D plazayı açar (options.hub = 'office').

const TABS = ['today', 'market', 'society', 'biz', 'club', 'politics', 'life', 'legacy', 'news'];

export class PatronPanel {
  constructor(game) {
    this.game = game;
    this.tab = 'today';
    this.live = 'cam';
    this.tick = 0;
    this.el = document.createElement('div');
    this.el.id = 'patron';
    this.el.className = 'hidden';
    this.el.innerHTML = `<div class="pt-top"></div>
      <div class="pt-mon"><button class="pt-live" data-live><canvas width="360" height="120"></canvas><small></small></button>
        <div class="pt-stats"></div><div class="pt-dots"></div></div>
      <div class="pt-tabs"></div>
      <div class="pt-body"></div>
      <div class="pt-bottom"></div>`;
    this.el.addEventListener('pointerdown', (e) => { e.stopPropagation(); this.busy = true; });
    this.el.addEventListener('pointerup', () => { this.busy = false; });
    this.el.addEventListener('click', (e) => this.onClick(e));
    document.body.appendChild(this.el);
    this.top = this.el.querySelector('.pt-top');
    this.tabsEl = this.el.querySelector('.pt-tabs');
    this.body = this.el.querySelector('.pt-body');
    this.bottom = this.el.querySelector('.pt-bottom');
    this.canvas = this.el.querySelector('canvas');
    this.liveNote = this.el.querySelector('.pt-live small');
    this.statsEl = this.el.querySelector('.pt-stats');
    this.dotsEl = this.el.querySelector('.pt-dots');
    this.page = 0;
    // Takip ekranı: yana kaydırınca sıradaki sayfa (toplam → market → işletmeler → borsa)
    const mon = this.el.querySelector('.pt-mon');
    mon.addEventListener('pointerdown', (e) => { this.swipeX = e.clientX; });
    mon.addEventListener('pointerup', (e) => {
      const dx = e.clientX - (this.swipeX ?? e.clientX);
      this.swipeX = null;
      if (Math.abs(dx) > 40) {
        this.swiped = true;
        this.turnPage(dx < 0 ? 1 : -1);
      }
    });
  }

  /** Takip ekranı sayfaları (banka uygulaması gibi): toplam → market → işletmeler → borsa ve yatırım. */
  get pages() {
    return ['total', 'market', 'biz', 'fin'];
  }

  turnPage(d) {
    const n = this.pages.length;
    this.page = (this.page + d + n) % n;
    this.game.audio.play('click', 0.4);
    this.drawLive();
  }

  get open() {
    return !this.el.classList.contains('hidden');
  }

  show() {
    this.el.classList.remove('hidden');
    this.render();
  }

  hide() {
    this.el.classList.add('hidden');
  }

  update(dt) {
    if (!this.open) return;
    this.tick += dt;
    if (this.tick < 0.5) return;
    this.tick = 0;
    this.renderTop();
    this.drawLive();
    if (this.tab !== 'news') this.renderBody(true);
  }

  render() {
    this.renderTop();
    this.renderTabs();
    this.renderBody();
    this.renderBottom();
    this.drawLive();
  }

  // ---- Üst: ölçüler ----

  meters() {
    const g = this.game;
    const m = [[`💵`, `$${formatMoney(Math.round(g.money))}`, t('Nakit')]];
    if (g.politics?.started) {
      m.push(['🏛️', g.politics.popularity, t('Nüfuz')]);
      m.push(['❤️', g.politics.satisfaction, t('Halk')]);
    }
    if (g.social) for (const x of g.social.meters()) m.push(x);
    if (g.politics?.started || g.legal.risk > 0) m.push(['⚖️', g.legal.levelText, t('Hukuki risk')]);
    if (g.club?.unlocked) m.push(['⚽', `${g.club.position}.`, t(CLUB.leagues[g.club.tier].name)]);
    if (g.baron?.unlocked) m.push(['🥂', Math.round(g.baron.party), t('Parti')]);
    return m;
  }

  renderTop() {
    const g = this.game;
    const fin = g.finishDaysLeft > 0 ? `⏭️ ${t('Günü bitir')}` : `⏭️ 💎${g.finishGemCost}`;
    const html = `<div class="pt-meters">${this.meters().map(([e, v, l]) => `<div><b>${e} ${v}</b><small>${l}</small></div>`).join('')}</div>
      <div class="pt-clock"><span>${t('Gün {n}', { n: g.day.day })} · ${g.day.clockText}</span><button data-act="speed">⏩ ${g.options.speed ?? 1}×</button><button data-act="finish">${fin}</button></div>`;
    if (html !== this.lastTop) {
      this.lastTop = html;
      this.top.innerHTML = html;
    }
  }

  renderTabs() {
    const g = this.game;
    const n = g.events.pending('ceo');
    const label = {
      today: `📥 ${t('Bugün')}${n ? ` <i class="badge">${n}</i>` : ''}`,
      biz: `🏢 ${t('İşletmeler')}`,
      club: `⚽ ${t('Kulüp')}`,
      politics: `🗳️ ${t('Siyaset')}`,
      life: `👤 ${t('Hayatım')}`,
      market: `📈 ${t('Piyasa')}`,
      society: `🥂 ${t('Sosyete')}`,
      legacy: `📜 ${t('Miras')}`,
      news: `📰 ${t('Haberler')}`,
    };
    const shown = TABS.filter((k) => (k !== 'club' || g.club?.unlocked) && (k !== 'politics' || g.politics?.unlocked)
      && (!['market', 'society'].includes(k) || g.baron?.unlocked) && (k !== 'legacy' || g.fate?.unlocked));
    if (!shown.includes(this.tab)) this.tab = 'today';
    this.tabsEl.innerHTML = shown.map((k) => `<button data-tab="${k}" class="${this.tab === k ? 'on' : ''}">${label[k]}</button>`).join('');
  }

  renderBody(soft = false) {
    if (soft && this.busy) return;
    const g = this.game;
    let html = '';
    if (this.tab === 'today') {
      const cards = g.events.agendaHtml('ceo');
      const intro = !g.plaza.patronIntro ? `<div class="pt-card intro"><b>🏢 ${t('Ofisin yeni binaya taşındı')}</b><p>${t('Artık esnaf işleriyle uğraşmayacaksın: market müdürlerine emanet. Sen holdingi bu masadan, şehirdeki görüşmelerden ve panellerden yöneteceksin.')}</p><b>📱 ${t('Patron telefonu')}</b><p>${t('Artık bir patronsun. Günün kararları burada sırayla düşer; mekâna gitmen gerekenlerde şoför seni götürür. Markete ya da şehre istediğin an inebilirsin.')}</p><button data-act="introok">${t('Anladım')}</button></div>` : '';
      html = intro + (g.tempo?.html() ?? '') + (cards || `<p class="note">${g.day.phase === 'open' ? t('Bugünün gündemi tamam. Yarın yeni konular gelecek.') : t('Gece: gündem sabah açılır.')}</p>`);
      if (g.events.log.length) html += `<h4>📜 ${t('Bugün ne yaptın')}</h4>${g.ceoDesk.logHtml(6)}`;
    } else if (this.tab === 'biz') {
      html = `${g.ceoDesk.dossierHtml()}<div class="pt-row"><button data-act="tablet">💼 ${t('Tableti aç')}</button><button data-act="bank">🏦 ${t('Banka')}</button></div>`;
    } else if (this.tab === 'club') {
      const c = g.club;
      const L = CLUB.leagues[c.tier];
      const next = c.isMatchDay ? `🏟️ ${t('Bugün maç günü!')}` : t('Sıradaki maç yarın');
      html = `<div class="pt-card"><b>⚽ ${t('Kasaba Spor')} · ${t(L.name)}</b><p>${t('{pos}. sıra · {n}/{max} maç', { pos: c.position, n: c.played, max: CLUB.season })} · ${next}</p>
        <p>🏦 ${t('Kulüp kasası')}: <b>${c.cash < 0 ? '−' : ''}$${formatMoney(Math.abs(Math.round(c.cash)))}</b> · 📣 ${t('%{n}', { n: Math.round(c.fans) })} · 💪 ${c.strength}</p>
        ${c.results.length ? `<p class="note">${c.results.slice(0, 3).map((r) => `${r.gf}–${r.ga} ${r.opp}`).join(' · ')}</p>` : ''}
        <button data-act="club">${t('Kulübe git')}</button></div>`;
    } else if (this.tab === 'politics') {
      const p = g.politics;
      if (!p.started) html = `<div class="pt-card"><b>🗳️ ${t('Siyaset')}</b><p>${t('Seçimlere girmek için siyaset panelini aç.')}</p><button data-act="politics">${t('Siyasete gir')}</button></div>`;
      else {
        const poll = p.poll();
        html = `<div class="pt-card"><b>🗳️ ${p.mayor ? t('Belediye başkanısın') : t('Seçime {n} gün', { n: p.daysLeft })}</b>
          <div class="pt-poll"><i class="me" style="width:${poll.me}%">${t('Sen %{n}', { n: poll.me })}</i><i class="rv" style="width:${poll.main}%">${poll.mainName} %${poll.main}</i></div>
          <p>🏛️ ${t('Nüfuz')} ${p.popularity} · ❤️ ${t('Halk')} %${p.satisfaction} · ⚖️ ${g.legal.levelText}</p>
          <p class="note">${t('Kartlarda üç yol var: temiz (yavaş, güvenli), kirli (hızlı, risk ↑) ve ifşa (rakibin usulsüzlüğünü yakala).')}</p>
          <button data-act="politics">${t('Siyaset paneli')}</button></div>`;
      }
    } else if (this.tab === 'life') {
      html = g.social.html();
    } else if (this.tab === 'market') {
      html = g.baron.marketHtml();
    } else if (this.tab === 'society') {
      html = g.baron.societyHtml();
    } else if (this.tab === 'legacy') {
      html = g.fate.html();
    } else if (this.tab === 'news') html = g.plaza.tvHtml();
    if (soft && html === this.lastBody) return;
    this.lastBody = html;
    const sc = this.body.scrollTop;
    this.body.innerHTML = html;
    this.body.scrollTop = sc;
    this.body.classList.toggle('dark', this.tab === 'market');
    if (this.tab === 'market') g.baron.drawChart(this.body);
    if (soft) this.renderTabs();
  }

  renderBottom() {
    const items = [['city', '🏙️', t('Şehre çık')], ['office', '🏢', t('Ofis')], ['quests', '🎯', t('Görevler')], ['menu', '☰', t('Menü')]];
    this.bottom.innerHTML = items.map(([id, e, l]) => `<button data-act="${id}"><span>${e}</span><b>${l}</b></button>`).join('');
  }

  // ---- Takip ekranı: 4 sayfa (toplam, market, işletmeler, borsa) ----

  /** Marketin beklenen günlük cirosu: genel müdür varsa onun tahmini, yoksa son günlerin ortalaması. */
  get expectedRevenue() {
    const g = this.game;
    if (g.gm?.active) return g.gm.dailyRevenue;
    const h = (g.plaza.hist ?? []).slice(-5).map((d) => d.rev);
    const src = h.length ? h : (g.gm?.log ?? []).map((d) => d.revenue);
    return src.length ? src.reduce((a, b) => a + b, 0) / src.length : 0;
  }

  /** İşletmeler gruplar halinde (tek tek değil): son günün toplam kârı (kâr gün sonunda yazılır). */
  bizGroups() {
    const g = this.game;
    const G = [
      { e: '🌾', l: t('Üretim'), v: 0, n: 0 },
      { e: '⚡', l: t('Enerji'), v: 0, n: 0 },
      { e: '🚚', l: t('Lojistik'), v: 0, n: 0 },
      { e: '🏬', l: t('Şube ve hizmet'), v: 0, n: 0 },
    ];
    for (const b of g.holding.owned) {
      const k = b.def.kind;
      const i = b.def.energy || ['solar', 'wind', 'hydro'].includes(k) ? 1
        : ['garage', 'port', 'airport'].includes(k) ? 2
          : ['shop', 'media', 'hotel', 'restaurant', 'mall'].includes(k) ? 3 : 0;
      G[i].v += b.yesterday?.profit ?? 0;
      G[i].n++;
    }
    return G.filter((x) => x.n);
  }

  drawLive() {
    const g = this.game;
    const pages = this.pages;
    if (this.page >= pages.length) this.page = 0;
    const page = pages[this.page];
    this.dotsEl.innerHTML = pages.map((p, i) => `<button data-page="${i}" class="${i === this.page ? 'on' : ''}" aria-label="${i + 1}"></button>`).join('');
    this.statsEl.innerHTML = this.statsHtml(page);
    const c = this.canvas;
    const ctx = c.getContext('2d');
    const W = c.width, H = c.height;
    const money = (n) => `${n < 0 ? '−' : ''}$${formatMoney(Math.abs(Math.round(n)))}`;
    const hist = g.plaza.hist ?? [];
    ctx.fillStyle = '#1f2a24';
    ctx.fillRect(0, 0, W, H);
    ctx.textBaseline = 'alphabetic';
    // Ortak: başlık + büyük rakam + çizgi grafik
    const head = (label, value, color = '#d7f5dc') => {
      ctx.fillStyle = '#9fb3a3';
      ctx.font = '600 12px system-ui';
      ctx.fillText(label, 14, 22);
      ctx.fillStyle = color;
      ctx.font = '800 26px system-ui';
      ctx.fillText(value, 14, 52);
    };
    const line = (vals, x0, y0, w, h, col) => {
      if (vals.length < 2) {
        ctx.fillStyle = '#6f8f73';
        ctx.font = '600 11px system-ui';
        ctx.fillText(t('Grafik gün sonlarıyla dolacak'), x0, y0 + h - 4);
        return;
      }
      const min = Math.min(...vals), max = Math.max(...vals);
      const span = max - min || 1;
      ctx.strokeStyle = col;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      vals.forEach((v, i) => {
        const x = x0 + (i / (vals.length - 1)) * w, y = y0 + h - ((v - min) / span) * h;
        if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
      });
      ctx.stroke();
      ctx.lineTo(x0 + w, y0 + h);
      ctx.lineTo(x0, y0 + h);
      ctx.closePath();
      ctx.globalAlpha = 0.15;
      ctx.fillStyle = col;
      ctx.fill();
      ctx.globalAlpha = 1;
    };
    if (page === 'total') {
      const worth = g.money + g.finance.companyValue - g.bank.totalDebt;
      head(`💼 ${t('Net değer')}`, money(worth), worth < 0 ? '#ff8a8a' : '#d7f5dc');
      const vals = [...hist.map((d) => d.worth), worth];
      line(vals, 14, 62, W - 28, H - 88, '#5fbf7a');
      if (vals.length > 1) {
        const ch = vals[vals.length - 1] - vals[0];
        ctx.fillStyle = ch >= 0 ? '#5fbf7a' : '#ff8a8a';
        ctx.font = '700 12px system-ui';
        ctx.textAlign = 'right';
        ctx.fillText(`${ch >= 0 ? '▲' : '▼'} ${money(Math.abs(ch))} · ${t('{n} gün', { n: vals.length - 1 })}`, W - 14, 22);
        ctx.textAlign = 'left';
      }
      this.liveNote.textContent = `🏦 ${t('Toplam varlık')} · ${t('kaydır: market, işletmeler, borsa')}`;
    } else if (page === 'market') {
      // Beklenen (kesikli) ve gerçekleşen (dolu) gün içi ciro
      const exp = this.expectedRevenue;
      const real = g.day.today.revenue ?? 0;
      const curve = (g.plaza.curveDay === g.day.day ? g.plaza.curve : null) ?? [[DAY.openHour, 0]];
      const pts = [...curve, [Math.min(DAY.closeHour, g.day.hour), real]];
      const x0 = 14, y0 = 30, w = W - 28, h = H - 62;
      const maxV = Math.max(1, exp, real) * 1.08;
      const X = (hr) => x0 + ((hr - DAY.openHour) / (DAY.closeHour - DAY.openHour)) * w;
      const Y = (v) => y0 + h - (v / maxV) * h;
      ctx.fillStyle = '#9fb3a3';
      ctx.font = '600 12px system-ui';
      ctx.fillText(`🛒 ${t('Beklenen')} ${money(exp)}`, 14, 20);
      ctx.fillStyle = '#ffd23f';
      ctx.textAlign = 'right';
      ctx.fillText(`${t('Gerçekleşen')} ${money(real)}`, W - 14, 20);
      ctx.textAlign = 'left';
      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.lineWidth = 1;
      for (let hr = DAY.openHour; hr <= DAY.closeHour; hr += 2) { ctx.beginPath(); ctx.moveTo(X(hr), y0); ctx.lineTo(X(hr), y0 + h); ctx.stroke(); }
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = '#9fb3a3';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(X(DAY.openHour), Y(0)); ctx.lineTo(X(DAY.closeHour), Y(exp)); ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = '#ffd23f';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      pts.forEach(([hr, v], i) => (i ? ctx.lineTo(X(hr), Y(v)) : ctx.moveTo(X(hr), Y(v))));
      ctx.stroke();
      const [lh, lv] = pts[pts.length - 1];
      ctx.fillStyle = '#ffd23f';
      ctx.beginPath(); ctx.arc(X(lh), Y(lv), 4, 0, 7); ctx.fill();
      ctx.fillStyle = '#6f8f73';
      ctx.font = '600 10px system-ui';
      ctx.fillText(`${DAY.openHour}:00`, x0, y0 + h + 12);
      ctx.textAlign = 'right';
      ctx.fillText(`${DAY.closeHour}:00`, x0 + w, y0 + h + 12);
      ctx.textAlign = 'left';
      this.liveNote.textContent = `🛒 ${t('Market · beklenen ve gerçekleşen ciro')}`;
    } else if (page === 'biz') {
      const G = this.bizGroups();
      const total = G.reduce((a, x) => a + x.v, 0);
      head(`🏢 ${t('İşletmelerin dünkü kârı')}`, money(total), total < 0 ? '#ff8a8a' : '#d7f5dc');
      const max = Math.max(1, ...G.map((x) => Math.abs(x.v)));
      const bw = (W - 28) / Math.max(G.length, 1);
      G.forEach((x, i) => {
        const bx = 14 + i * bw;
        const bh = (Math.abs(x.v) / max) * (H - 112);
        ctx.fillStyle = x.v < 0 ? '#e05555' : '#5fbf7a';
        ctx.fillRect(bx + 6, H - 40 - bh, bw - 12, Math.max(2, bh));
        ctx.fillStyle = '#d7f5dc';
        ctx.font = '600 10px system-ui';
        ctx.textAlign = 'center';
        ctx.fillText(`${x.e} ${x.l} (${x.n})`, bx + bw / 2, H - 27);
        ctx.fillText(money(x.v), bx + bw / 2, H - 44 - bh);
        ctx.textAlign = 'left';
      });
      if (!G.length) { ctx.fillStyle = '#6f8f73'; ctx.font = '600 12px system-ui'; ctx.fillText(t('Henüz işletmen yok'), 14, H - 20); }
      this.liveNote.textContent = `🏢 ${t('İşletmeler · toplu özet')}`;
    } else {
      const F = g.finance;
      const assets = F.portfolio + (g.housing?.value ?? 0) + (g.bank.deposit ?? 0);
      head(`📈 ${t('Yatırımlar: borsa, gayrimenkul, mevduat')}`, money(assets));
      if (!F.unlocked) {
        ctx.fillStyle = '#9fb3a3';
        ctx.font = '600 12px system-ui';
        ctx.fillText(`🔒 ${t('Borsa açılınca: Sv.{n}', { n: FINANCE.fromLevel })}`, 14, 80);
      } else line([...hist.map((d) => d.port), F.portfolio], 14, 62, W - 28, H - 88, '#4dabf7');
      this.liveNote.textContent = `📈 ${t('Yatırımlar · toplu özet')}`;
    }
  }

  /** Takip ekranının altındaki sayılar. */
  statsHtml(page) {
    const g = this.game;
    const cell = (e, v, l) => `<div><b>${e} ${v}</b><small>${l}</small></div>`;
    const money = (n) => `${n < 0 ? '−' : ''}$${formatMoney(Math.abs(Math.round(n)))}`;
    if (page === 'total') {
      return cell('💵', money(g.money), t('Nakit'))
        + cell('🏦', money(g.bank.totalDebt), t('Borç'))
        + cell('🏢', money(g.finance.companyValue), t('Holding değeri'));
    }
    if (page === 'market') {
      const staff = g.workers.filter((w) => w.role).length;
      return cell('👥', g.customers.length, t('Anlık müşteri'))
        + cell('🎯', money(this.expectedRevenue), t('Beklenen ciro'))
        + cell('💵', money(g.day.today.revenue ?? 0), t('Gerçekleşen'))
        + cell('👷', staff, t('Aktif personel'));
    }
    if (page === 'biz') {
      const own = g.holding.owned;
      const staff = own.reduce((a, b) => a + b.workers + (b.manager ? 1 : 0), 0);
      const best = [...own].sort((a, b) => (b.yesterday?.profit ?? 0) - (a.yesterday?.profit ?? 0))[0];
      return cell('🏭', own.length, t('İşletme'))
        + cell('👷', staff, t('Personel'))
        + (best ? cell(best.def.emoji ?? '🏆', money(best.yesterday?.profit ?? 0), t('En kârlı')) : '');
    }
    const F = g.finance;
    if (!F.unlocked) {
      return cell('🏘️', money(g.housing?.value ?? 0), t('Gayrimenkul'))
        + cell('🏦', money(g.bank.deposit ?? 0), t('Mevduat'))
        + cell('📈', '🔒', t('Borsa'));
    }
    const held = Object.values(F.stocks).filter((s) => s.owned > 0).length;
    return cell('📈', money(F.portfolio), t('Portföy'))
      + cell('🧾', held, t('Hisse alınan şirket'))
      + cell('🏦', F.bank ? money(F.bankIncome) : '—', t('Banka geliri/gün'))
      + cell('🏘️', money(g.housing?.value ?? 0), t('Gayrimenkul'));
  }

  // ---- Tıklamalar ----

  onClick(e) {
    const g = this.game;
    this.busy = false;
    if (g.events.handleAgendaClick(e)) {
      this.renderBody();
      this.renderTabs();
      return;
    }
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    if (b.dataset.live !== undefined) {
      // Dokununca sıradaki sayfa (kaydırma zaten çevirdiyse tekrar çevirme)
      if (this.swiped) { this.swiped = false; return; }
      return this.turnPage(1);
    }
    if (b.dataset.page !== undefined) {
      this.page = Number(b.dataset.page);
      return this.drawLive();
    }
    if (b.dataset.tab) {
      this.tab = b.dataset.tab;
      g.audio.play('click', 0.5);
      this.renderTabs();
      this.renderBody();
      return;
    }
    if (b.dataset.soc) {
      g.social.action(b.dataset.soc);
      this.renderTop();
      return this.renderBody();
    }
    if (g.baron.click(b) || g.fate.click(b)) {
      g.audio.play('click', 0.5);
      this.renderTop();
      return this.renderBody();
    }
    const act = b.dataset.act;
    if (!act) return;
    g.audio.play('click', 0.5);
    if (act === 'introok') { g.plaza.patronIntro = true; g.save(); return this.renderBody(); }
    if (act === 'speed') { document.getElementById('speed-btn').click(); return this.renderTop(); }
    if (act === 'finish') { g.finishDay(); return this.render(); }
    if (act === 'tablet') return g.holding.open('biz');
    if (act === 'bank') return g.holding.open('bank');
    if (act === 'fin') return g.holding.open('fin');
    if (act === 'club') return g.club.open();
    if (act === 'politics') return g.politics.open();
    if (act === 'quests') return document.getElementById('quest-btn').click();
    if (act === 'menu') return document.getElementById('menu-btn').click();
    if (act === 'market') return g.plaza.goMarket();
    if (act === 'city') return g.plaza.goCity();
    if (act === 'office') {
      g.options.hub = 'office';
      g.saveOptions();
      g.plaza.hide();
      return g.plaza.show();
    }
  }
}
