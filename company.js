// ===== Companies: assets, money, research, stocks, staff =====
// The player and every AI rival use the same company object, so they all follow the same rules.
const BASE_REV = 14000; // monthly revenue of one tier-1 asset at full capacity and base price
const WAGE = {
  low:  { mult: 0.8, morale: 35, label: 'Low pay' },
  fair: { mult: 1.0, morale: 65, label: 'Fair pay' },
  high: { mult: 1.3, morale: 90, label: 'High pay' },
};

function IND() { return INDUSTRIES[S.industry]; }
function P() { return S.player; }
function pl() { return S.priceLevel; }
function DIFF() { return DIFFICULTY[S.difficulty]; }
function P0() { return IND().P0 * S.priceLevel; }
function baseCap() { return BASE_REV / IND().P0; }
function allCos() { return [S.player].concat(S.rivals.filter(r => r.alive)); }
function liveRivals() { return S.rivals.filter(r => r.alive); }
function coById(id) { return id === 'p' ? S.player : S.rivals.find(r => r.id === id); }
function hasTrait(t) { return S.ceo.trait === t; }

function newCompany(o) {
  return Object.assign({
    id: uid(), name: '', color: '#888', isPlayer: false, personality: null,
    cash: 0, loans: [], assets: {}, priceMult: 1, quality: 1, brand: 1, effCost: 1, capBonus: 1, maxTier: 0,
    research: { done: [], cur: null, prog: 0 }, suppliers: [], execs: [], wageLevel: 'fair', morale: 65,
    shares: 1e6, public: false, founderStake: 1, playerShares: 0, stakeInPlayer: 0, sharePrice: 1,
    sabotage: null, alive: true, spent: 0, profitAvg: 0,
    last: { rev: 0, profit: 0, sales: 0, cap: 0, demand: 0, share: 0 },
    hist: { nw: [], share: [], price: [], rev: [], profit: [] },
  }, o);
}

// ---------- Assets & capacity ----------
function tierCost(t) { return TIERS[t].cost * pl(); }
function assetArr(c, city) { return c.assets[city] || (c.assets[city] = [0, 0, 0, 0]); }
function assetCount(c) { let n = 0; for (const k in c.assets) n += c.assets[k].reduce((a, b) => a + b, 0); return n; }
function citiesWith(c) { return Object.keys(c.assets).filter(k => c.assets[k].some(n => n > 0)); }
function rawCapIn(c, city) { const a = c.assets[city]; if (!a) return 0; let u = 0; for (let t = 0; t < 4; t++) u += a[t] * TIERS[t].cap; return u; }
function moraleMult(c) { return 0.85 + c.morale / 100 * 0.25; }
function capacityIn(c, city) { if (c.sabotage && c.sabotage.city === city) return 0; return rawCapIn(c, city) * baseCap() * c.capBonus * moraleMult(c); }
function totalCap(c) { return CITIES.reduce((s, ci) => s + capacityIn(c, ci.id), 0); }
function workersNeeded(c) { let w = 0; for (const k in c.assets) c.assets[k].forEach((n, t) => w += n * TIERS[t].workers); return w; }
function upkeepOf(c) { let u = 0; for (const k in c.assets) c.assets[k].forEach((n, t) => u += n * TIERS[t].upkeep); return u * pl(); }
function wageRate(c) { return 250 * pl() * WAGE[c.wageLevel].mult * (c.isPlayer && S.fx.unionBust > 0 ? 0.75 : 1); }
function wagesOf(c) { return workersNeeded(c) * wageRate(c); }

// ---------- Executives ----------
function execOf(c, role) { return c.execs.find(e => e.role === role); }
function execBonus(c, role) { const e = execOf(c, role); if (!e) return 0; return e.skill / 10 * 0.15 * (e.trait === 'Genius' ? 1.3 : 1); }
function execSalaries(c) { return c.execs.reduce((s, e) => s + e.salary, 0); }

// ---------- Money ----------
function supplierCut(c) { return c.suppliers.reduce((s, i) => s + SUPPLIER_STATS[i].cut, 0); }
function unitCost(c) { return P0() * 0.45 * c.effCost * (1 - supplierCut(c)) * (1 - execBonus(c, 'coo')) * (c.isPlayer && hasTrait('shrewd') ? 0.95 : 1); }
function priceOf(c) { return P0() * c.priceMult; }
function debtOf(c) { return c.loans.reduce((s, l) => s + l.amount, 0); }
function assetBook(c) { let v = 0; for (const k in c.assets) c.assets[k].forEach((n, t) => v += n * tierCost(t) * 0.8); return v; }
function supplierBook(c) { return c.suppliers.reduce((s, i) => s + SUPPLIER_STATS[i].cost * pl() * 0.8, 0); }
function equityOf(c) { return c.cash - debtOf(c) + assetBook(c) + supplierBook(c); }
function valuation(c) {
  const e = equityOf(c), earn = Math.max(0, c.profitAvg * 12);
  let v = Math.max(e * 0.5, e + earn * 7);
  v *= S.economy.stockMult * (1 + execBonus(c, 'cfo'));
  if (c.isPlayer && S.fx.cookBooks > 0) v *= 1.3;
  return Math.max(v, 25e3 * pl());
}
function marketCap(c) { return c.sharePrice * c.shares; }
function spend(c, amt) { c.cash -= amt; c.spent += amt; }
function gain(c, amt) { c.cash += amt; }
function creditLimit(c) { return Math.max(300e3 * pl(), (assetBook(c) + supplierBook(c)) * 0.6 + Math.max(0, c.profitAvg) * 24) - debtOf(c); }
function loanRate(c) {
  const lev = debtOf(c) / Math.max(1, assetBook(c) + supplierBook(c));
  return Math.max(0.015, S.economy.interest + 0.02 + lev * 0.04 - execBonus(c, 'cfo') * 0.15 - (c.isPlayer && hasTrait('prudent') ? 0.015 : 0));
}
function itemsValue() { return LIFESTYLE.reduce((s, it) => s + (S.ceo.items[it.id] ? it.cost * pl() * 0.7 : 0), 0); }
function playerNW() {
  const c = P();
  let nw = S.ceo.wealth + marketCap(c) * c.founderStake + itemsValue();
  liveRivals().forEach(r => nw += r.playerShares * r.sharePrice);
  return nw;
}

function buildAsset(c, city, t) {
  const cost = tierCost(t);
  if (t > c.maxTier || c.cash < cost) return false;
  c.cash -= cost; assetArr(c, city)[t]++;
  return true;
}
function sellAsset(c, city, t) {
  const a = c.assets[city]; if (!a || a[t] < 1) return false;
  a[t]--; c.cash += tierCost(t) * 0.6; return true;
}

// Called once a month after the market simulation filled c.last.sales / c.last.rev
function monthlyFinance(c) {
  const L = c.last;
  const varCost = L.sales * unitCost(c);
  const upkeep = upkeepOf(c), wages = wagesOf(c), execs = execSalaries(c);
  const interest = c.loans.reduce((s, l) => s + l.amount * l.rate / 12, 0);
  const supInc = c.suppliers.reduce((s, i) => s + SUPPLIER_STATS[i].cost * pl() * 0.004, 0);
  let ops = L.rev + supInc - varCost - upkeep - wages - execs - interest;
  const tax = ops > 0 && S.taxOn ? ops * 0.15 : 0;
  ops -= tax;
  c.cash += ops;
  L.profit = ops - c.spent;
  L.pnl = { rev: L.rev, supInc, varCost, upkeep, wages, execs, interest, tax, other: c.spent };
  c.profitAvg = c.profitAvg * 0.85 + L.profit * 0.15;
  // morale drifts toward what the pay level deserves
  let target = WAGE[c.wageLevel].morale - (c.isPlayer && S.fx.unionBust > 0 ? 25 : 0);
  c.morale += (target - c.morale) * 0.15;
  c.morale = clamp(c.morale, 0, 100);
  c.brand = 1 + (c.brand - 1) * 0.96;
  if (c.sabotage && --c.sabotage.months <= 0) c.sabotage = null;
  c.spent = 0;
}

// ---------- Research ----------
const Research = {
  cost(i) { return TECH_COSTS[i] * pl(); },
  canStart(i) { const c = P(); return !c.research.done.includes(i) && c.research.cur === null && TECH_REQ[i].every(r => c.research.done.includes(r)); },
  speed() { return (1 + execBonus(P(), 'cto') * 3) * (hasTrait('visionary') ? 1.3 : 1); },
  start(i) {
    if (!this.canStart(i)) return;
    const cost = this.cost(i);
    if (P().cash < cost) return UI.toast('Not enough cash', `You need ${money(cost)} for this research.`, 'bad');
    spend(P(), cost); P().research.cur = i; P().research.prog = 0;
    News.add(`🔬 ${P().name} begins researching ${IND().techs[i]}.`, 'you');
  },
  tick() {
    const c = P(); if (c.research.cur === null) return;
    c.research.prog += this.speed() / WEEKS_PER_MONTH; // called once per game week
    const i = c.research.cur;
    if (c.research.prog >= TECH_MONTHS[i]) {
      applyTech(c, i); c.research.done.push(i); c.research.cur = null; c.research.prog = 0;
      News.add(`💡 BREAKTHROUGH: ${P().name} perfects ${IND().techs[i]}!`, 'you');
      UI.toast('💡 Research complete', `${IND().techs[i]}: ${TECH_DESC[TECH_TYPES[i]]}`, 'good'); Sound.play('achieve');
    }
  },
};
function applyTech(c, i) {
  switch (TECH_TYPES[i]) {
    case 't2': c.maxTier = Math.max(c.maxTier, 1); break;
    case 't3': c.maxTier = Math.max(c.maxTier, 2); break;
    case 't4': c.maxTier = Math.max(c.maxTier, 3); break;
    case 'eff1': c.effCost *= 0.9; break;
    case 'eff2': c.effCost *= 0.88; break;
    case 'q1': c.quality += 0.15; break;
    case 'q2': c.quality += 0.2; break;
    case 'cap': c.capBonus *= 1.15; break;
    case 'bt': c.quality += 0.3; S.market.size *= 1.1; break;
  }
}

// ---------- Marketing & suppliers ----------
const Marketing = {
  cost(i) { return MKT_STATS[i].cost * pl(); },
  run(i) {
    const c = P(), cost = this.cost(i);
    if (c.cash < cost) return UI.toast('Not enough cash', `This campaign costs ${money(cost)}.`, 'bad');
    spend(c, cost);
    c.brand += MKT_STATS[i].boost / c.brand * (1 + execBonus(c, 'cmo') * 2);
    const m = MARKETING[eraFor(S.year)][i];
    News.add(`${m[1]} ${c.name} launches a ${m[0]} campaign.`, 'you');
    Sound.play('cash');
  },
};
const Suppliers = {
  buy(i) {
    const c = P(), cost = SUPPLIER_STATS[i].cost * pl();
    if (c.suppliers.includes(i)) return;
    if (c.cash < cost) return UI.toast('Not enough cash', `You need ${money(cost)}.`, 'bad');
    c.cash -= cost; c.suppliers.push(i);
    News.add(`🔗 ${c.name} buys a ${IND().suppliers[i]}, cutting costs.`, 'you');
    Sound.play('build');
  },
};

// ---------- Executives ----------
const Staff = {
  gen(role) {
    const skill = clamp(Math.round(5 + gauss() * 2), 1, 10);
    const trait = chance(0.4) ? pick(Object.keys(EXEC_TRAITS)) : null;
    const salary = Math.round(Math.pow(skill, 1.7) * 900 * pl() * (trait === 'Greedy' ? 1.3 : 1) / 100) * 100;
    return { id: uid(), role, name: randomName(), skill, trait, salary };
  },
  refresh(free) {
    if (!free) {
      const cost = 25e3 * pl();
      if (P().cash < cost) return UI.toast('Not enough cash', 'Headhunters want ' + money(cost), 'bad');
      spend(P(), cost);
    }
    S.candidates = Object.keys(EXEC_ROLES).map(r => this.gen(r)).concat([this.gen(pick(Object.keys(EXEC_ROLES)))]);
  },
  hire(id) {
    const i = S.candidates.findIndex(e => e.id === id); if (i < 0) return;
    const e = S.candidates[i], bonus = e.salary * 3;
    if (P().cash < bonus) return UI.toast('Not enough cash', `Signing bonus is ${money(bonus)}.`, 'bad');
    const old = execOf(P(), e.role);
    if (old) P().execs = P().execs.filter(x => x !== old);
    spend(P(), bonus); P().execs.push(e); S.candidates.splice(i, 1);
    News.add(`👔 ${P().name} hires ${e.name} as ${EXEC_ROLES[e.role].title}.`, 'you');
    Sound.play('cash');
  },
  fire(role) {
    const e = execOf(P(), role); if (!e) return;
    spend(P(), e.salary * 2); P().execs = P().execs.filter(x => x !== e);
    News.add(`🚪 ${P().name} fires ${e.name}.`, 'you');
  },
};

// ---------- Loans ----------
const Loans = {
  borrow(amt) {
    const c = P(); amt = Math.min(amt, creditLimit(c));
    if (amt < 1000) return UI.toast('Bank says no', 'You have hit your credit limit.', 'bad');
    c.loans.push({ amount: amt, rate: loanRate(c) }); c.cash += amt;
    Sound.play('cash');
  },
  repay(i) {
    const c = P(), l = c.loans[i]; if (!l) return;
    const amt = Math.min(l.amount, c.cash);
    if (amt <= 0) return UI.toast('No cash', 'You have no cash to repay with.', 'bad');
    c.cash -= amt; l.amount -= amt;
    if (l.amount < 1) c.loans.splice(i, 1);
  },
};

// ---------- Stock market ----------
const Stocks = {
  updatePrice(c) {
    const target = valuation(c) / c.shares;
    c.sharePrice = Math.max(0.01, (c.sharePrice * 0.75 + target * 0.25) * (1 + gauss() * 0.03));
  },
  rivalStakeInPlayer() { return liveRivals().reduce((s, r) => s + r.stakeInPlayer, 0); },
  playerFloat() { return Math.max(0, 1 - P().founderStake - this.rivalStakeInPlayer()); },
  ipo() {
    const c = P();
    if (c.public) return;
    if (valuation(c) < 2e6 * pl()) return UI.toast('Too small', `Banks want a company value of at least ${money(2e6 * pl())} before an IPO.`, 'bad');
    const proceeds = 0.3 * c.shares * c.sharePrice * 0.94;
    c.public = true; c.founderStake = 0.7; c.cash += proceeds;
    News.add(`🔔 ${c.name} goes public! The IPO raised ${money(proceeds)}.`, 'you');
    UI.toast('🔔 IPO complete!', `You raised ${money(proceeds)} and still own 70%.`, 'good'); Sound.play('achieve');
  },
  offering() {
    const c = P(); if (!c.public) return;
    if (c.founderStake - 0.1 < 0.2) return UI.toast('Careful!', 'Selling more would risk losing control of your company.', 'bad');
    const proceeds = 0.1 * c.shares * c.sharePrice * 0.92;
    c.founderStake -= 0.1; c.cash += proceeds; c.sharePrice *= 0.95;
    News.add(`📄 ${c.name} sells more shares, raising ${money(proceeds)}.`, 'you'); Sound.play('cash');
  },
  buyback() {
    const c = P(); if (!c.public) return;
    const f = Math.min(0.05, this.playerFloat());
    if (f < 0.001) return UI.toast('Nothing to buy', 'No public shares are left on the market.', 'bad');
    const cost = f * c.shares * c.sharePrice * 1.08;
    if (c.cash < cost) return UI.toast('Not enough cash', `A buyback costs ${money(cost)}.`, 'bad');
    c.cash -= cost; c.founderStake += f; c.sharePrice *= 1.03; Sound.play('cash');
  },
  greenmail(id) {
    const r = coById(id); if (!r || r.stakeInPlayer <= 0) return;
    const cost = r.stakeInPlayer * P().shares * P().sharePrice * 1.35;
    if (P().cash < cost) return UI.toast('Not enough cash', `They want ${money(cost)} for their stake.`, 'bad');
    P().cash -= cost; r.cash += cost; P().founderStake += r.stakeInPlayer; r.stakeInPlayer = 0;
    News.add(`💸 ${P().name} pays ${r.name} ${money(cost)} to give back its shares.`, 'you');
  },
  dividend(frac) {
    const c = P(), amt = Math.max(0, c.cash * frac);
    if (amt <= 0) return;
    c.cash -= amt;
    const taxMul = S.taxOn ? 0.85 : 1;
    S.ceo.wealth += amt * c.founderStake * taxMul;
    liveRivals().forEach(r => r.cash += amt * r.stakeInPlayer);
    News.add(`💵 ${c.name} pays out a ${money(amt)} dividend.`, 'you'); Sound.play('cash');
  },
  buy(id, frac) {
    const r = coById(id); if (!r || !r.alive) return;
    const n = Math.min(frac * r.shares, r.shares - r.playerShares);
    if (n <= 0) return UI.toast('No shares left', 'You already own all of it.', 'bad');
    const f = n / r.shares, cost = n * r.sharePrice * (1 + f * 0.5);
    if (P().cash < cost) return UI.toast('Not enough cash', `That costs ${money(cost)}.`, 'bad');
    P().cash -= cost; r.playerShares += n; r.sharePrice *= 1 + f * 0.6;
    Sound.play('cash');
    if (r.playerShares / r.shares > 0.5) this.merge(r);
  },
  sell(id, frac) {
    const r = coById(id); if (!r) return;
    const n = Math.min(frac * r.shares, r.playerShares); if (n <= 0) return;
    const f = n / r.shares;
    P().cash += n * r.sharePrice * (1 - f * 0.5); r.playerShares -= n; r.sharePrice *= 1 - f * 0.5;
    Sound.play('cash');
  },
  takeoverCost(r) { return Math.max(0, 0.51 * r.shares - r.playerShares) * r.sharePrice * 1.3; },
  takeover(id) {
    const r = coById(id); if (!r || !r.alive) return;
    const cost = this.takeoverCost(r);
    if (P().cash < cost) return UI.toast('Not enough cash', `A takeover bid needs ${money(cost)}. Try a loan?`, 'bad');
    P().cash -= cost; r.playerShares = Math.max(r.playerShares, 0.51 * r.shares);
    this.merge(r);
  },
  merge(r) {
    const c = P();
    for (const city in r.assets) { const a = assetArr(c, city); r.assets[city].forEach((n, t) => a[t] += n); }
    c.cash += r.cash; c.loans = c.loans.concat(r.loans);
    c.founderStake += r.stakeInPlayer; r.stakeInPlayer = 0;
    r.alive = false; r.mergedInto = 'p';
    S.stats.takeovers++;
    addScrutiny(8 + r.last.share * 40);
    News.add(`🦈 TAKEOVER! ${c.name} swallows ${r.name} whole.`, 'you');
    UI.toast('🦈 Takeover complete!', `${r.name} is now part of your empire.`, 'gold'); Sound.play('takeover');
  },
};
