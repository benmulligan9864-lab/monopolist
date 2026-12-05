// ===== Government, antitrust and the Back Room (dirty tricks) =====
const LOBBY = [0, 10e3, 50e3, 200e3, 1e6];
const LOBBY_FX = [0, 0.5, 1.2, 2.2, 3.5];
const LOBBY_NAMES = ['None', 'A few dinners', 'Campaign donations', 'Army of lobbyists', 'Own the capitol'];

function dirtyRisk(base) {
  let r = base;
  if (hasTrait('ruthless')) r *= 0.7;
  if (P().execs.some(e => e.trait === 'Ruthless')) r *= 0.75;
  return r;
}
// Try something shady. If it backfires you get a scandal.
function dirtyRoll(risk, ok, failExtra) {
  S.stats.dirty++;
  if (chance(dirtyRisk(risk))) { Gov.scandal(); if (failExtra) failExtra(); return 'It BACKFIRED. A huge scandal broke out!'; }
  return ok();
}
// Sell a fraction of all your assets (used by investigations)
function divest(frac) {
  const c = P();
  for (const city in c.assets) c.assets[city].forEach((n, t) => {
    const k = Math.round(n * frac); c.assets[city][t] -= k; c.cash += k * tierCost(t) * 0.7;
  });
}

const Gov = {
  tick() {
    const g = S.gov, sh = P().last.share;
    const law = S.year >= 1890 ? 1 : 0.3; // no antitrust law before 1890
    const strict = DIFF().strict * law;
    let d = sh > 0.3 ? (sh - 0.3) * 14 * strict : -1.2;
    d += Math.max(0, 50 - S.ceo.reputation) / 40;
    d -= LOBBY_FX[g.lobby];
    d -= execBonus(P(), 'legal') * 12;
    if (g.lobby) spend(P(), LOBBY[g.lobby] * pl());
    g.scrutiny = clamp(g.scrutiny + d, 0, 100);
    if (g.cool > 0) g.cool--;
    if (g.scrutiny >= 100) this.breakup();
    else if (g.scrutiny >= 80 && g.cool === 0) { S.queue.push({ id: 'lawsuit', ctx: {} }); g.cool = 12; Sound.play('alert'); }
    else if (g.scrutiny >= 50 && g.cool === 0) { S.queue.push({ id: 'investigation', ctx: {} }); g.cool = 10; Sound.play('alert'); }
    // timers for dirty effects
    for (const k in S.fx) if (S.fx[k] > 0) S.fx[k]--;
  },

  scandal() {
    addRep(-20); addScrutiny(20);
    const fine = Math.max(50e3 * pl(), P().cash * (0.05 + rand() * 0.1));
    spend(P(), fine); P().brand = Math.max(0.5, P().brand - 0.1);
    S.stats.scandals++;
    News.add(`🚨 SCANDAL! ${P().name} caught red-handed. Fined ${money(fine)}.`, 'gov');
    UI.toast('🚨 SCANDAL!', `You were caught! Fined ${money(fine)}, reputation −20.`, 'bad'); Sound.play('bad');
  },

  breakup() {
    const c = P();
    const name = `${pick(REGIONS)} ${IND().noun} Co.`;
    const used = S.rivals.map(r => r.color);
    const spin = newCompany({ id: 'r' + (S.nextRid++), name, personality: 'cautious', color: RIVAL_COLORS.find(x => !used.includes(x)) || pick(RIVAL_COLORS), public: true, maxTier: c.maxTier, quality: c.quality });
    for (const city in c.assets) c.assets[city].forEach((n, t) => {
      const k = Math.round(n * 0.35); c.assets[city][t] -= k; assetArr(spin, city)[t] += k;
    });
    spin.cash = c.cash * 0.2; c.cash *= 0.8;
    const n = S.hist.dates.length; for (const k in spin.hist) spin.hist[k] = new Array(n).fill(null);
    spin.sharePrice = valuation(spin) / spin.shares;
    S.rivals.push(spin);
    S.gov.scrutiny = 25; S.gov.cool = 12; S.stats.breakups++;
    News.add(`🔨 BROKEN UP! The courts split off a third of ${c.name} into a new company: ${name}.`, 'gov');
    UI.toast('🔨 Company broken up!', `A third of your assets became ${name}.`, 'bad'); Sound.play('bad');
  },

  donate(frac, fromCompany) {
    const amt = fromCompany ? P().cash * frac : S.ceo.wealth * frac;
    if (amt <= 0) return UI.toast('Nothing to give', 'You need money to donate.', 'bad');
    if (fromCompany) spend(P(), amt); else S.ceo.wealth -= amt;
    const pts = Math.min(15, 2 + Math.log10(1 + amt / (20e3 * pl())) * 4);
    addRep(pts); addScrutiny(-pts / 3);
    News.add(`🎗️ ${fromCompany ? P().name : S.ceo.name} donates ${money(amt)} to charity.`, 'you');
    Sound.play('cash');
  },
};

// ===== Back Room dirty tricks =====
const DIRTY = [
  { id: 'pricefix', icon: '🤝', name: 'Price-Fixing Pact', target: false, cost: 50e3, risk: 0.25,
    desc: 'Secretly agree with rivals to raise prices together for a year. Big margins, all round.',
    run: () => { S.fx.priceFix = 12; return 'The rivals agreed. Prices go up across the market for 12 months.'; } },
  { id: 'unionbust', icon: '🔨', name: 'Union Busting', target: false, cost: 30e3, risk: 0.2,
    desc: 'Crush the unions and cut wages by 25% for a year. Morale will tank.',
    run: () => { S.fx.unionBust = 12; return 'The unions are broken. Wages −25% for 12 months.'; } },
  { id: 'sabotage', icon: '🧨', name: 'Sabotage', target: true, city: true, cost: 100e3, risk: 0.3,
    desc: 'Shut down a rival\'s operations in one city for 3 months.',
    run: (r, city) => { r.sabotage = { city, months: 3 }; return `${r.name}'s operations in ${cityName(city)} are mysteriously shut down.`; } },
  { id: 'rumor', icon: '🗣️', name: 'Spread Rumors', target: true, cost: 40e3, risk: 0.2,
    desc: 'Tank a rival\'s stock price and brand with juicy gossip.',
    run: (r) => { r.sharePrice *= 0.75; r.brand = Math.max(0.5, r.brand - 0.15); return `Rumors hammer ${r.name}. Their stock is down 25%.`; } },
  { id: 'poach', icon: '🎣', name: 'Poach Talent', target: true, cost: 150e3, risk: 0.1,
    desc: 'Steal a top executive from a rival. Their product gets a bit worse.',
    run: (r) => { const e = Staff.gen(pick(Object.keys(EXEC_ROLES))); e.skill = randInt(7, 10); e.salary = Math.round(Math.pow(e.skill, 1.7) * 900 * pl()); const old = execOf(P(), e.role); if (old) P().execs = P().execs.filter(x => x !== old); P().execs.push(e); r.quality = Math.max(0.7, r.quality - 0.05); return `${e.name} (skill ${e.skill}) defects from ${r.name} to become your ${EXEC_ROLES[e.role].short}.`; } },
  { id: 'bribe', icon: '💰', name: 'Bribe an Official', target: false, cost: 250e3, risk: 0.35,
    desc: 'Make the regulators look the other way. Scrutiny −35.',
    run: () => { addScrutiny(-35); return 'The official suddenly lost interest in you.'; } },
  { id: 'cook', icon: '📒', name: 'Cook the Books', target: false, cost: 80e3, risk: 0.3, needPublic: true,
    desc: 'Fake your earnings to pump your stock 30% for 6 months.',
    run: () => { S.fx.cookBooks = 6; return 'The numbers look AMAZING. Investors love you.'; } },
];
const Backroom = {
  run(id, targetId, city) {
    const d = DIRTY.find(x => x.id === id); if (!d) return;
    const cost = d.cost * pl();
    if (d.needPublic && !P().public) return UI.toast('Not public', 'You need to be on the stock market first.', 'bad');
    if (P().cash < cost) return UI.toast('Not enough cash', `This costs ${money(cost)}.`, 'bad');
    let r = null;
    if (d.target) { r = coById(targetId); if (!r || !r.alive) return UI.toast('Pick a target', 'Choose a rival first.', 'bad'); }
    if (d.city && !city) return UI.toast('Pick a city', 'Choose a city first.', 'bad');
    spend(P(), cost);
    const msg = dirtyRoll(d.risk, () => d.run(r, city));
    News.add(`🕶️ ${d.name}: ${msg}`, 'you');
    UI.toast(`🕶️ ${d.name}`, msg, msg.includes('BACKFIRED') ? 'bad' : 'good');
  },
};
