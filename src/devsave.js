import { UNLOCKS, LEVELS } from './config.js';

// Geliştirici test kaydı (sadece npm run dev, adres ?test): gerçek kayda dokunmadan ileri seviyeyi denemek için.
// ?test=45 → test kaydı yoksa (ya da ?test=45&new) Sv.45'te, nakitli ve ilerlemiş bir holding kurar.
// Kayıt 'marketgame-save-test' anahtarında durur; gerçek kayıt 'marketgame-save-v2' olduğu gibi kalır.

const KEY = 'marketgame-save-test';

/** Test kaydı gerekiyorsa kurar; kurduysa sayfayı yeniden yükler (true döner). */
export function maybeBuildTestSave(g) {
  const q = new URLSearchParams(location.search);
  const level = Math.max(2, Math.min(99, parseInt(q.get('test'), 10) || 45));
  if (localStorage.getItem(KEY) && !q.has('new')) return false;
  buildTestSave(g, level);
  q.delete('new');
  location.replace(`${location.pathname}?${q}`);
  return true;
}

export function buildTestSave(g, level = 45) {
  g.save = () => {}; // kurarken ara kayıt olmasın
  g.level = level;
  g.money = 5e6;
  // İşletmeler: seviyesi gelen her şeyi satın al (bağımlılıklar için birkaç tur)
  for (let pass = 0; pass < 4; pass++) for (const b of g.holding.businesses) if (!b.owned && b.def.level <= level) b.buy();
  g.level = level;
  if (level >= 40 && !g.ceoDesk.founded) g.ceoDesk.found(`${g.marketName || 'Test'} Holding`);
  if (level >= 15) g.politics.started = true;
  if (level >= 40) g.club.sponsor = true;
  delete g.save;
  g.save();
  const data = JSON.parse(localStorage.getItem(KEY));
  // Market açılımları: seviyesi gelen ve Premium kilidi olmayan her şey (sıra bağımlılıklara uygun)
  const ids = new Set();
  for (const def of UNLOCKS) {
    if ((def.level ?? 0) > level || g.premiumLocked?.(def)) continue;
    if ((def.requires ?? []).every((r) => ids.has(r))) ids.add(def.id);
  }
  data.unlocked = [...ids];
  data.pads = {};
  // Raflar dolu başlasın (fillStock kapasiteyle sınırlı)
  data.shelves = Object.fromEntries([...Object.keys(data.shelves ?? {}), ...UNLOCKS.filter((d) => d.type === 'shelf' && ids.has(d.id)).map((d) => d.target)].map((id) => [id, 99]));
  data.xp = LEVELS[level - 1] ?? data.xp;
  data.levelCache = level;
  data.money = 2_000_000;
  data.bank = { ...data.bank, debt: 0 };
  data.playerName ||= 'Test';
  // Geçilmiş perde/kapı sahneleri eski kayıt gibi açılsın (tekrar gösterilmez)
  delete data.esnaf;
  delete data.tempo;
  localStorage.setItem(KEY, JSON.stringify(data));
}
