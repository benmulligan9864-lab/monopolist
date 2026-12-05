// ===== AI rivals: 5 per industry, each with a personality =====
const Rivals = {
  make(name, personality, color, cash, units) {
    const r = newCompany({
      id: 'r' + (S.nextRid++), name, color, personality, cash,
      maxTier: 1, quality: 0.95 + rand() * 0.15, public: true,
    });
    // spread starting assets across cities, weighted toward big cities
    const pops = CITIES.map(c => ({ c, w: cityPop(c, S.year) }));
    let placed = 0;
    while (placed < units) {
      const t = (units - placed > 8 && chance(0.5)) ? 1 : 0;
      const city = weightedPick(pops, x => x.w).c;
      assetArr(r, city.id)[t]++; placed += TIERS[t].cap;
    }
    r.execs = shuffle(Object.keys(EXEC_ROLES)).slice(0, 2).map(role => Staff.gen(role));
    const n = S.hist.dates.length;
    for (const k in r.hist) r.hist[k] = new Array(n).fill(null);
    return r;
  },

  create() {
    const ind = IND();
    const pers = shuffle(Object.keys(PERSONALITIES));
    const units = S.market.size * 0.13 / baseCap();
    return ind.rivals.map((name, i) => this.make(name, pers[i], RIVAL_COLORS[i], DIFF().rivalCash * (0.6 + rand() * 0.8), units * (0.7 + rand() * 0.6)));
  },

  bestCity(r) {
    const P_ = PERSONALITIES[r.personality];
    return weightedPick(CITIES, city => {
      const st = S.cityStats[city.id] || { demand: 0, served: 0 };
      let caps = 0; allCos().forEach(c => caps += capacityIn(c, city.id));
      const unmet = Math.max(0, st.demand - caps);
      let w = unmet + st.demand * 0.15;
      if (r.personality === 'expansionist' && rawCapIn(r, city.id) === 0) w *= 2;
      return Math.max(0.0001, w * (0.6 + rand() * 0.8));
    });
  },

  tick() {
    const agg = DIFF().rivalAgg;
    liveRivals().forEach(r => {
      const PP = PERSONALITIES[r.personality];
      const util = r.last.cap ? r.last.sales / r.last.cap : 1;
      // --- pricing ---
      let target = PP.price;
      if (r.personality === 'aggressive' && P().priceMult < r.priceMult - 0.05) target = Math.max(0.7, P().priceMult - 0.02);
      if (util < 0.6) target -= 0.06;
      if (util > 0.97) target += 0.05;
      if (S.fx.priceFix > 0) target += 0.12;
      r.priceMult = clamp(r.priceMult + (target - r.priceMult) * 0.25, 0.6, 1.6);
      // --- expansion ---
      if (util > 0.85 || chance(PP.expand * agg)) {
        let tier = -1;
        for (let t = r.maxTier; t >= 0; t--) if (tierCost(t) * PP.buffer <= r.cash) { tier = t; break; }
        if (tier >= 0) {
          const city = this.bestCity(r);
          if (city && buildAsset(r, city.id, tier) && tier >= 2) News.add(`🏗️ ${r.name} opens a ${IND().assets[tier]} in ${city.name}.`, 'rival');
        }
      }
      // --- marketing ---
      if (chance(PP.mkt)) { const cost = 80e3 * pl(); if (r.cash > cost * 3) { r.cash -= cost; r.brand += 0.12 / r.brand; } }
      // --- dirty tricks against you ---
      if (r.personality === 'sneaky' && P().last.share > 0.08 && chance(0.03 * agg)) this.dirtyTrick(r);
      if (r.personality === 'aggressive' && P().last.share > 0.15 && chance(0.008 * agg)) this.dirtyTrick(r);
      // --- buying your stock ---
      if (P().public && (r.personality === 'aggressive' || r.personality === 'sneaky') && chance(0.05 * agg)) {
        const f = Math.min(0.03, Stocks.playerFloat());
        const cost = f * P().shares * P().sharePrice;
        if (f > 0.005 && r.cash > cost * 2 + 1e6 * pl()) {
          r.cash -= cost; r.stakeInPlayer += f;
          News.add(`📈 ${r.name} quietly buys ${pct(f)} of ${P().name}. They now own ${pct(r.stakeInPlayer)}.`, 'rival');
          if (r.stakeInPlayer > 0.2) UI.toast('⚠️ Hostile stake!', `${r.name} owns ${pct(r.stakeInPlayer)} of your company. Buy it back on the Stock Market tab!`, 'bad');
        }
      }
      // --- money trouble ---
      if (r.cash < -200e3 * pl()) {
        const cs = citiesWith(r);
        if (cs.length) { const city = pick(cs); const a = r.assets[city]; const t = a.findIndex(n => n > 0); sellAsset(r, city, t); }
        else this.bankrupt(r);
      }
    });
  },

  yearly() {
    liveRivals().forEach(r => {
      const PP = PERSONALITIES[r.personality];
      r.quality += chance(PP.innov) ? 0.06 : 0.02;
      if (r.maxTier < 3 && chance(PP.innov * 0.4)) r.maxTier++;
      r.effCost *= 0.985;
    });
  },

  dirtyTrick(r) {
    const legal = execBonus(P(), 'legal');
    if (chance(legal * 3)) { News.add(`⚖️ Your lawyers blocked a dirty trick by ${r.name}.`, 'you'); return; }
    const opts = ['sabotage', 'rumor', 'lawsuit'];
    if (P().execs.some(e => e.trait !== 'Loyal')) opts.push('poach');
    const kind = pick(opts);
    if (kind === 'sabotage') {
      const cs = citiesWith(P()); if (!cs.length) return;
      const city = pick(cs); P().sabotage = { city, months: 2 };
      News.add(`🔥 Suspicious fire shuts down ${P().name}'s operations in ${cityName(city)}! People whisper about ${r.name}...`, 'rival');
      UI.toast('🔥 Sabotage!', `Your ${cityName(city)} operations are shut for 2 months.`, 'bad'); Sound.play('bad');
    } else if (kind === 'rumor') {
      P().sharePrice *= 0.85; P().brand = Math.max(0.6, P().brand - 0.08);
      News.add(`🗣️ Nasty rumors about ${P().name} spread. Some say ${r.name} started them.`, 'rival');
    } else if (kind === 'lawsuit') {
      const a = Math.max(30e3 * pl(), P().cash * 0.02); spend(P(), a);
      News.add(`⚖️ ${r.name} sues ${P().name}. Legal fees: ${money(a)}.`, 'rival');
    } else {
      const e = pick(P().execs.filter(e => e.trait !== 'Loyal'));
      P().execs = P().execs.filter(x => x !== e); r.execs = r.execs.filter(x => x.role !== e.role); r.execs.push(e);
      News.add(`🎣 ${r.name} poached your ${EXEC_ROLES[e.role].short}, ${e.name}!`, 'rival');
      UI.toast('🎣 Executive poached!', `${e.name} left for ${r.name}.`, 'bad');
    }
  },

  bankrupt(r) {
    r.alive = false;
    News.add(`💀 ${r.name} goes BANKRUPT and closes its doors!`, 'rival');
    if (r.playerShares > 0) UI.toast('💀 Rival bankrupt', `Your shares in ${r.name} are now worthless.`, 'bad');
    if (r.stakeInPlayer > 0) { r.stakeInPlayer = 0; }
  },

  maybeSpawn() {
    if (liveRivals().length >= 5 || !chance(0.02)) return;
    const name = `${pick(STARTUP_PREFIX)} ${IND().noun}${chance(0.5) ? ' Co.' : ''}`;
    const used = S.rivals.map(r => r.color);
    const color = RIVAL_COLORS.find(c => !used.includes(c)) || pick(RIVAL_COLORS);
    const r = this.make(name, pick(Object.keys(PERSONALITIES)), color, 3e6 * pl(), S.market.size * 0.03 / baseCap());
    r.maxTier = Math.max(1, Math.min(3, Math.floor(S.monthIndex / 120)));
    S.rivals.push(r);
    News.add(`🌱 A new challenger appears: ${r.name} (${PERSONALITIES[r.personality].name}).`, 'rival');
  },
};
