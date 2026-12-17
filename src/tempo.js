import { t } from './i18n.js';
import { TEMPO, LEVELS, FINANCE } from './config.js';

// Plan 2.0 §7 · Geç oyun temposu. Her dönemin hedefleri var; yeterince tamamlanmadan Sv.66 (Baron)
// ve Sv.85 (Miras) kapısı açılmaz (tecrübe birikir, seviye bekler). Sv.66'dan sonra pasif tecrübe
// yarıya iner; her karar seviye aralığının bir kısmı kadar tecrübe verir.

const ERA_GOALS = {
  66: {
    name: t('Patron dönemi hedefleri'), need: 4, goals: [
      { e: '🏢', text: t('4 işletmen olsun'), done: (g) => g.holding.owned.length >= 4 },
      { e: '📥', text: t('Ajandada 30 karar ver'), done: (g) => g.tempo.decisions >= 30 },
      { e: '🗳️', text: t('Bir seçim kazan'), done: (g) => !!(g.politics?.mayor || g.politics?.history?.some((h) => h.won)) },
      { e: '⚽', text: t('Kulübü bir üst lige çıkar'), done: (g) => (g.club?.tier ?? 2) <= 1 },
      { e: '💞', text: t('Bir hayat arkadaşın olsun'), done: (g) => !!g.social?.partner },
    ],
  },
  85: {
    name: t('Baron dönemi hedefleri'), need: 4, goals: [
      { e: '🏆', text: t('Bir şirkette kontrolü al (%51)'), done: (g) => Object.keys(FINANCE.companies).some((id) => g.finance.controls(id)) },
      { e: '🏦', text: t('Kendi bankanı kur'), done: (g) => !!g.finance.bank },
      { e: '📈', text: t('Kârla kapanan 3 pozisyon'), done: (g) => (g.baron?.stats.wins ?? 0) >= 3 },
      { e: '🥂', text: t('5 sosyete etkinliğine katıl'), done: (g) => (g.baron?.stats.society ?? 0) >= 5 },
      { e: '🏙️', text: t('3 şehir mülkü al'), done: (g) => (g.city?.ownedCount ?? 0) >= 3 },
    ],
  },
};

export class Tempo {
  constructor(game) {
    this.game = game;
    this.decisions = 0;
    this.passed = {};    // geçilen kapılar
    this.warned = {};
  }

  /** Sıradaki kapı (seviye) ya da null. */
  get nextGate() {
    const g = this.game;
    return TEMPO.gates.find((l) => g.level < l && g.level >= l - 26) ?? null;
  }

  status(gate) {
    const E = ERA_GOALS[gate];
    const list = E.goals.map((x) => { let ok = false; try { ok = x.done(this.game); } catch { ok = false; } return { ...x, ok }; });
    return { name: E.name, need: E.need, list, n: list.filter((x) => x.ok).length };
  }

  /** Bu seviyeye geçiş hedefler yüzünden kapalı mı? */
  blocks(level) {
    if (!ERA_GOALS[level] || this.passed[level]) return false;
    const s = this.status(level);
    if (s.n >= s.need) {
      this.passed[level] = true;
      return false;
    }
    if (!this.warned[level]) {
      this.warned[level] = true;
      this.game.hud.toast(`🚧 ${t('Sv.{n} için dönem hedeflerini tamamla ({a}/{b})', { n: level, a: s.n, b: s.need })}`);
    }
    return true;
  }

  /** Sv.66+ pasif tecrübe çarpanı. */
  scale(n, decision) {
    if (decision || this.game.level < TEMPO.gates[0]) return n;
    return Math.max(n > 0 ? 1 : 0, Math.round(n * TEMPO.lateXp));
  }

  onDecision() {
    const g = this.game;
    this.decisions++;
    if (g.level >= TEMPO.gates[0]) {
      const span = (LEVELS[g.level] ?? 0) - (LEVELS[g.level - 1] ?? 0);
      g.gainXp(Math.round(span * TEMPO.decisionXp), { decision: true });
    }
  }

  endOfDay() {
    const g = this.game;
    const gate = this.nextGate;
    // Kapı açıldıysa bekleyen tecrübe seviyeyi hemen ilerletsin
    if (gate && g.level === gate - 1 && !this.blocks(gate) && g.xp >= LEVELS[g.level]) g.gainXp(1);
  }

  html() {
    const gate = this.nextGate;
    if (!gate) return '';
    const s = this.status(gate);
    const done = s.n >= s.need;
    return `<div class="pt-card era-goals ${done ? 'ok' : ''}"><b>🎯 ${s.name} · ${s.n}/${s.list.length}</b>
      <p class="note">${done ? t('Hazırsın: Sv.{n} kapısı açık.', { n: gate }) : t('Sv.{n} için en az {k} hedef gerekli.', { n: gate, k: s.need })}</p>
      <ul>${s.list.map((x) => `<li class="${x.ok ? 'ok' : ''}">${x.ok ? '✅' : '⬜'} ${x.e} ${x.text}</li>`).join('')}</ul></div>`;
  }

  serialize() {
    const { decisions, passed } = this;
    return { decisions, passed };
  }

  restore(d) {
    if (!d) {
      // Eski kayıt: zaten geçilmiş kapılar açık sayılır
      for (const l of TEMPO.gates) if (this.game.level >= l) this.passed[l] = true;
      return;
    }
    Object.assign(this, d);
    this.passed ??= {};
    for (const l of TEMPO.gates) if (this.game.level >= l) this.passed[l] = true;
  }
}
