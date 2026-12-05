// ===== The market: customers, prices, the economy =====
const PHASES = {
  boom:       { name: 'Boom',       icon: '🚀', mult: 1.12, stock: 1.25, infl: 0.045, min: 12, next: { stable: 2, recession: 1 } },
  growth:     { name: 'Growth',     icon: '📈', mult: 1.05, stock: 1.1,  infl: 0.03,  min: 12, next: { boom: 1, stable: 2 } },
  stable:     { name: 'Stable',     icon: '⚖️', mult: 1.0,  stock: 1.0,  infl: 0.022, min: 12, next: { growth: 2, recession: 1 } },
  recession:  { name: 'Recession',  icon: '📉', mult: 0.86, stock: 0.8,  infl: 0.01,  min: 10, next: { stable: 2, growth: 1, depression: 0.15 } },
  depression: { name: 'Depression', icon: '🌪️', mult: 0.68, stock: 0.55, infl: -0.04, min: 18, next: { recession: 1 } },
};

function repFactor(c) {
  if (!c.isPlayer) return 1;
  return (0.85 + S.ceo.reputation / 100 * 0.3) * (hasTrait('charismatic') ? 1.08 : 1);
}
function attractiveness(c, price, p0, e) {
  return c.quality * c.brand * (1 + execBonus(c, 'cmo')) * repFactor(c) * Math.pow(p0 / price, e);
}

const Market = {
  // Split each city's customers between the companies that operate there
  simulate() {
    const ind = IND(), cos = allCos(), p0 = P0(), e = ind.e;
    const pops = CITIES.map(c => cityPop(c, S.year));
    const tp = pops.reduce((a, b) => a + b, 0);
    const season = 1 + 0.04 * Math.sin(S.month / 12 * 2 * Math.PI);
    const totalUnits = S.market.size * S.economy.mult * season;
    cos.forEach(c => { c.last = { rev: 0, sales: 0, cap: 0, demand: 0, share: 0, profit: 0 }; });
    S.cityStats = {};
    CITIES.forEach((city, i) => {
      const d = totalUnits * pops[i] / tp;
      const st = { demand: d, served: 0, by: {} };
      const pres = [];
      for (const c of cos) {
        const cap = capacityIn(c, city.id);
        if (cap > 0) { const price = priceOf(c); pres.push({ c, cap, price, a: attractiveness(c, price, p0, e) }); }
      }
      if (pres.length) {
        const A = pres.reduce((s, x) => s + x.a, 0);
        const avgP = pres.reduce((s, x) => s + x.price * x.a, 0) / A;
        const dEff = d * Math.pow(p0 / avgP, e * 0.5);
        pres.forEach(x => { x.want = dEff * x.a / A; x.sold = Math.min(x.want, x.cap); });
        // customers who could not be served try other companies (some just give up)
        const left = pres.reduce((s, x) => s + (x.want - x.sold), 0) * 0.6;
        const spare = pres.filter(x => x.cap > x.sold + 1e-6);
        const As = spare.reduce((s, x) => s + x.a, 0);
        if (left > 0 && As > 0) spare.forEach(x => { x.sold += Math.min(x.cap - x.sold, left * x.a / As); });
        pres.forEach(x => {
          x.c.last.sales += x.sold; x.c.last.rev += x.sold * x.price; x.c.last.cap += x.cap; x.c.last.demand += x.want;
          st.by[x.c.id] = x.sold; st.served += x.sold;
        });
      }
      S.cityStats[city.id] = st;
    });
    const tot = cos.reduce((s, c) => s + c.last.sales, 0) || 1;
    cos.forEach(c => c.last.share = c.last.sales / tot);
    S.market.lastDemand = totalUnits; S.market.lastSold = tot;
  },

  forcePhase(phase, lock) { S.economy.phase = phase; S.economy.months = 0; S.economy.lock = lock || 12; },

  economyTick() {
    const E = S.economy, ph = PHASES[E.phase];
    E.months++;
    if (E.lock > 0) E.lock--;
    else if (E.months >= ph.min && chance(0.08)) {
      const keys = Object.keys(ph.next);
      const nx = weightedPick(keys, k => ph.next[k]);
      if (nx && nx !== E.phase) {
        const was = E.phase;
        E.phase = nx; E.months = 0;
        News.add(`${PHASES[nx].icon} The economy shifts into ${PHASES[nx].name.toUpperCase()}.`, 'econ');
        if (was === 'depression') S.stats.survivedDepression = true;
      }
    }
    const tgt = PHASES[E.phase];
    E.mult += (tgt.mult - E.mult) * 0.2;
    E.stockMult += (tgt.stock - E.stockMult) * 0.15;
    E.inflation += (tgt.infl + (E.inflBoost || 0) - E.inflation) * 0.1;
    E.interest = clamp(0.03 + E.inflation * 0.9, 0.02, 0.18);
    S.priceLevel *= 1 + E.inflation / 12;
    S.market.size *= 1 + IND().trend / 12;
  },
};
