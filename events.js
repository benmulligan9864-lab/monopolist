// ===== News, random events, achievements, trophies =====
const News = {
  add(text, type = 'info') {
    S.newsId = (S.newsId || 0) + 1;
    S.news.unshift({ id: S.newsId, d: Game.dateStr(), text, type });
    if (S.news.length > 200) S.news.length = 200;
  },
};

function addRep(n) { S.ceo.reputation = clamp(S.ceo.reputation + n, 0, 100); }
function addScrutiny(n) { S.gov.scrutiny = clamp(S.gov.scrutiny + n, 0, 100); }
function randomRival() { const l = liveRivals(); return l.length ? pick(l) : null; }
function playerCities() { return citiesWith(P()); }
function cityName(id) { const c = CITIES.find(c => c.id === id); return c ? c.name : id; }
function loseRandomAsset(c) {
  const cs = citiesWith(c); if (!cs.length) return 'nothing';
  const city = pick(cs), a = c.assets[city];
  const t = a.findIndex(n => n > 0); a[t]--;
  return `${IND().assets[t]} in ${cityName(city)}`;
}

const EV = {};
EVENTS.forEach(e => EV[e.id] = e);
// built-in popups that are not random events
EV.__hist = { id: '__hist', title: '', icon: '📜', text: c => c.text, choices: [{ label: 'Noted', fx: () => '' }] };
EV.__marry = { id: '__marry', title: 'Love Is in the Air', icon: '💘',
  text: c => `You've fallen for ${c.name}. Will you get married? (Wedding costs ${money(50e3 * pl())} of personal money. Children = heirs for your dynasty!)`,
  choices: [{ label: 'Pop the question 💍', fx: c => Life.marry(c, true) }, { label: 'Stay single', fx: c => Life.marry(c, false) }] };

const Events = {
  tick() {
    HISTORY.forEach(h => { if (h.year === S.year && h.month === S.month) this.history(h); });
    if (S.monthIndex < 3 || !chance(0.12)) return;
    const pool = EVENTS.filter(e => !e.special && (!e.ind || e.ind.includes(S.industry)) && (!e.cond || e.cond()));
    const ev = weightedPick(pool, e => e.weight || 1);
    if (ev) this.fire(ev.id);
  },
  fire(id) {
    const ev = EV[id];
    const ctx = ev.init ? ev.init() : {};
    if (ctx === null) return;
    if (ev.choices) { S.queue.push({ id, ctx }); Sound.play('alert'); }
    else {
      const msg = ev.fx(ctx);
      News.add(`${ev.icon} ${ev.title}: ${msg}`, 'event');
      UI.toast(`${ev.icon} ${ev.title}`, msg);
    }
  },
  resolve(i) {
    const q = S.queue.shift(); if (!q) return;
    const ev = EV[q.id], ch = ev.choices[i]; if (!ch) return;
    UI.closeModal();
    const msg = ch.fx(q.ctx) || '';
    if (msg && q.id !== '__hist') { News.add(`${ev.icon} ${ev.title}: ${msg}`, 'event'); if (!S.over) UI.toast(`${ev.icon} ${ev.title}`, msg); }
  },
  history(h) {
    if (h.phase) Market.forcePhase(h.phase, h.lock);
    if (h.fx) h.fx();
    if (h.title.includes('Antitrust')) S.flags.antitrust = true;
    News.add(`${h.icon} HISTORY: ${h.title}. ${h.text}`, 'econ');
    S.queue.push({ id: '__hist', ctx: { title: h.title, text: h.text, icon: h.icon } });
  },
};

const Ach = {
  check() {
    ACHIEVEMENTS.forEach(a => {
      if (S.achievements[a.id]) return;
      let ok = false; try { ok = a.check(); } catch (e) { ok = false; }
      if (ok) {
        S.achievements[a.id] = Game.dateStr();
        News.add(`🏆 Achievement unlocked: ${a.name}`, 'you');
        UI.toast(`${a.icon} ${a.name}`, a.desc, 'gold'); Sound.play('achieve');
      }
    });
  },
};

const Score = {
  parts() {
    const nw = playerNW();
    return {
      wealth: Math.max(0, Math.round(350 * Math.log10(Math.max(1, nw) / 250e3))),
      share: Math.round(1200 * P().last.share),
      achievements: 20 * Object.keys(S.achievements).length,
      takeovers: 60 * S.stats.takeovers,
      dynasty: 100 * (S.ceo.generation - 1),
      raids: S.stats.raidTrophies,
    };
  },
  trophies() { const p = this.parts(); return Math.max(0, Object.values(p).reduce((a, b) => a + b, 0)); },
};
function leagueFor(t) { let L = LEAGUES[0]; for (const l of LEAGUES) if (t >= l.min) L = l; return L; }
function nextLeague(t) { return LEAGUES.find(l => l.min > t) || null; }
