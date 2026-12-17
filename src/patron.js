import { t } from './i18n.js';
import { CLUB, PATRON } from './config.js';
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
    // Takip ekranı: yana kaydırınca sıradaki sayfa (market → işletmeler → ciro grafiği)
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

  /** Takip ekranı sayfaları: market, sahip olunan her işletme, ciro grafiği. */
  get pages() {
    return ['market', ...this.game.holding.owned.map((b) => b.id), 'graph'];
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

  // ---- Canlı kutu: market kamerası ya da ciro grafiği ----

  drawLive() {
    const g = this.game;
    const pages = this.pages;
    if (this.page >= pages.length) this.page = 0;
    const page = pages[this.page];
    this.live = page === 'graph' ? 'graph' : page === 'market' ? 'cam' : 'biz';
    this.dotsEl.innerHTML = pages.map((p, i) => `<button data-page="${i}" class="${i === this.page ? 'on' : ''}" aria-label="${i + 1}"></button>`).join('');
    this.statsEl.innerHTML = this.statsHtml(page);
    const c = this.canvas;
    const ctx = c.getContext('2d');
    const W = c.width, H = c.height;
    ctx.fillStyle = '#1f2a24';
    ctx.fillRect(0, 0, W, H);
    if (this.live === 'cam') {
      const minX = g.room4Open ? -44 : g.room3Open ? -28 : -12, maxX = 28, minZ = -28, maxZ = 4;
      const s = Math.min(W / (maxX - minX), H / (maxZ - minZ));
      const ox = (W - (maxX - minX) * s) / 2;
      const X = (x) => ox + (x - minX) * s, Z = (z) => (z - minZ) * s;
      for (const sh of g.shelves) {
        const f = sh.capacity ? sh.count / sh.capacity : 0;
        ctx.fillStyle = f === 0 ? '#e05555' : f < 0.3 ? '#e0a040' : '#6f8f73';
        ctx.fillRect(X(sh.x) - 1.3 * s, Z(sh.z) - 0.5 * s, 2.6 * s, s);
      }
      for (const co of g.checkouts) {
        ctx.fillStyle = co.queue.length >= 4 ? '#ff6b6b' : '#9fb3a3';
        ctx.fillRect(X(co.x) - s, Z(co.z) - 0.5 * s, 2 * s, s);
      }
      const dot = (p, col) => { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(X(p.x), Z(p.z), 2, 0, 7); ctx.fill(); };
      for (const cu of g.customers) if (cu.position.z < maxZ + 2) dot(cu.position, '#e6efe7');
      for (const w of g.workers) if (w.position.z < maxZ + 2) dot(w.position, '#ffd23f');
      ctx.fillStyle = 'rgba(0,0,0,0.15)';
      for (let y = 0; y < H; y += 3) ctx.fillRect(0, y, W, 1);
      ctx.fillStyle = '#ff5d5d';
      ctx.font = '700 10px ui-monospace, Menlo, monospace';
      ctx.fillText('● REC', W - 44, 13);
      this.liveNote.textContent = `📹 ${t('Market canlı')} · ${t('kaydır: işletmeler')}`;
    } else if (this.live === 'biz') {
      const b = g.holding.get(page);
      // İşletme sayfası: dün ve bugünün kârı
      const vals = [b.yesterday?.profit ?? 0, b.today.profit ?? 0];
      const max = Math.max(1, ...vals.map(Math.abs));
      ctx.font = '700 40px system-ui';
      ctx.fillText(b.def.emoji ?? '🏢', 14, 60);
      ctx.fillStyle = '#d7f5dc';
      ctx.font = '800 16px system-ui';
      ctx.fillText(b.name, 72, 36);
      ctx.font = '600 12px system-ui';
      ctx.fillStyle = '#9fb3a3';
      ctx.fillText(t('Dün ↔ bugün kâr'), 72, 56);
      vals.forEach((v, i) => {
        const h = (Math.abs(v) / max) * 44;
        ctx.fillStyle = v < 0 ? '#e05555' : i === 1 ? '#ffd23f' : '#5fbf7a';
        ctx.fillRect(72 + i * 46, 110 - h, 36, h);
      });
      this.liveNote.textContent = `🏢 ${b.name}`;
    } else {
      const hist = (g.bank.history ?? []).slice(-PATRON.graphDays);
      const today = (g.day.today.revenue ?? 0) + (g.day.today.holding?.profit ?? 0);
      const vals = [...hist, today];
      const max = Math.max(1, ...vals);
      const bw = W / Math.max(vals.length, 1);
      vals.forEach((v, i) => {
        const h = (v / max) * (H - 26);
        ctx.fillStyle = i === vals.length - 1 ? '#ffd23f' : '#5fbf7a';
        ctx.fillRect(i * bw + 3, H - 6 - h, bw - 6, h);
      });
      this.liveNote.textContent = `📈 ${t('Günlük ciro · bugün ${n}', { n: formatMoney(Math.round(today)) })}`;
    }
  }

  /** Takip ekranının altındaki sayılar. */
  statsHtml(page) {
    const g = this.game;
    const cell = (e, v, l) => `<div><b>${e} ${v}</b><small>${l}</small></div>`;
    const money = (n) => `${n < 0 ? '−' : ''}$${formatMoney(Math.abs(Math.round(n)))}`;
    if (page === 'market') {
      const staff = g.workers.filter((w) => w.role).length;
      const online = g.online?.today?.orders ?? 0;
      return cell('👥', g.customers.length, t('Anlık müşteri'))
        + cell('💵', money(g.day.today.revenue ?? 0), t('Günlük ciro'))
        + cell('👷', staff, t('Personel'))
        + cell('📦', online, t('Online sipariş'));
    }
    if (page === 'graph') {
      const total = g.holding.owned.reduce((a, b) => a + (b.today.profit ?? 0), 0);
      return cell('🛒', money(g.day.today.revenue ?? 0), t('Market cirosu'))
        + cell('🏢', money(total), t('İşletmeler kârı'))
        + cell('🏭', g.holding.owned.length, t('İşletme'));
    }
    const b = g.holding.get(page);
    if (!b) return '';
    const T = b.today;
    return cell('💵', money(T.sales ?? 0), t('Bugün satış'))
      + cell('📊', money(T.profit ?? 0), t('Bugün kâr'))
      + cell('👷', b.workers + (b.manager ? 1 : 0), t('Personel'))
      + cell('📈', money(b.yesterday?.profit ?? 0), t('Dün kâr'));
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
