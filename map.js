// ===== The map of cities =====
const MapView = {
  svg() {
    const c = P();
    const maxD = Math.max(...CITIES.map(ci => (S.cityStats[ci.id] || {}).demand || 0), 1);
    const mine = citiesWith(c);
    const hq = CITIES.find(x => x.id === c.hq) || CITIES.find(x => x.id === mine[0]);
    let links = '';
    if (hq) mine.forEach(id => {
      if (id === hq.id) return;
      const t = CITIES.find(x => x.id === id);
      links += `<line x1="${hq.x}" y1="${hq.y}" x2="${t.x}" y2="${t.y}" class="net" stroke="${c.color}"/>`;
    });
    const dots = CITIES.map(ci => {
      const st = S.cityStats[ci.id] || { demand: 0, served: 0, by: {} };
      const r = 7 + Math.sqrt(st.demand / maxD) * 26;
      let lead = null, best = 0;
      for (const id in st.by) if (st.by[id] > best) { best = st.by[id]; lead = id; }
      const leadCo = lead ? coById(lead) : null;
      const myShare = st.served ? (st.by.p || 0) / st.served : 0;
      const sel = UI.selCity === ci.id;
      // pie slices of who serves this city
      let slices = '', a0 = -Math.PI / 2;
      const tot = st.served || 0;
      if (tot > 0) {
        for (const id in st.by) {
          const co = coById(id); if (!co) continue;
          const frac = st.by[id] / tot; if (frac <= 0) continue;
          const a1 = a0 + frac * Math.PI * 2;
          if (frac > 0.999) slices += `<circle cx="${ci.x}" cy="${ci.y}" r="${r}" fill="${co.color}"/>`;
          else {
            const large = a1 - a0 > Math.PI ? 1 : 0;
            slices += `<path d="M${ci.x},${ci.y} L${ci.x + r * Math.cos(a0)},${ci.y + r * Math.sin(a0)} A${r},${r} 0 ${large} 1 ${ci.x + r * Math.cos(a1)},${ci.y + r * Math.sin(a1)} Z" fill="${co.color}"/>`;
          }
          a0 = a1;
        }
      }
      const unserved = st.demand > 0 ? 1 - Math.min(1, st.served / st.demand) : 1;
      return `<g class="city ${sel ? 'sel' : ''}" data-act="selCity" data-city="${ci.id}">
        <circle cx="${ci.x}" cy="${ci.y}" r="${r + 4}" class="halo" ${myShare > 0 ? `stroke="${c.color}"` : ''}/>
        <circle cx="${ci.x}" cy="${ci.y}" r="${r}" class="empty"/>
        <g opacity="${0.55 + 0.45 * (1 - unserved)}">${slices}</g>
        ${ci.id === c.hq ? `<text x="${ci.x}" y="${ci.y + 5}" class="hq">★</text>` : ''}
        <text x="${ci.x}" y="${ci.y - r - 8}" class="cname">${ci.name}</text>
        ${myShare > 0 ? `<text x="${ci.x}" y="${ci.y + r + 16}" class="cshare">${pct(myShare, 0)}</text>` : ''}
      </g>`;
    }).join('');
    return `<svg viewBox="0 0 1000 600" class="map-svg" role="img" aria-label="Map of cities">
      <path d="${LAND_PATH}" class="land"/>
      ${links}${dots}
    </svg>`;
  },

  panel(id) {
    const city = CITIES.find(c => c.id === id);
    if (!city) return `<div class="card"><h3>Pick a city</h3><p class="muted">Click any city on the map to see who's selling there and to build.</p></div>`;
    const st = S.cityStats[id] || { demand: 0, served: 0, by: {} };
    const c = P(), a = assetArr(c, id), ind = IND();
    const rows = Object.keys(st.by).map(cid => ({ co: coById(cid), v: st.by[cid] })).filter(x => x.co).sort((x, y) => y.v - x.v);
    const pop = cityPop(city, S.year);
    return `<div class="card">
      <div class="row between"><h3>${city.name} ${city.id === c.hq ? '<span class="tag">HQ</span>' : ''}</h3><span class="muted mono">${pop.toFixed(2)}M people</span></div>
      <div class="mini-kpis">
        <div><small>Demand / mo</small><b>${num(st.demand)}</b><small>${ind.unit}</small></div>
        <div><small>Served</small><b>${st.demand ? pct(Math.min(1, st.served / st.demand), 0) : '—'}</b><small>of customers</small></div>
        <div><small>Your capacity</small><b>${num(capacityIn(c, id))}</b><small>${ind.unit}</small></div>
      </div>
      <h4>Who sells here</h4>
      ${rows.length ? rows.map(x => `<div class="bar-row"><span class="dot" style="background:${x.co.color}"></span><span class="grow">${esc(x.co.name)}</span><div class="bar"><span style="width:${st.served ? x.v / st.served * 100 : 0}%;background:${x.co.color}"></span></div><span class="mono">${st.served ? pct(x.v / st.served, 0) : '0%'}</span></div>`).join('') : '<p class="muted">Nobody yet. Wide open market!</p>'}
      <h4>Build here</h4>
      <div class="build-list">
      ${TIERS.map((T, t) => {
        const locked = t > c.maxTier;
        return `<div class="build-item ${locked ? 'locked' : ''}">
          <span class="bi-icon">${ind.aicons[t]}</span>
          <div class="grow"><b>${ind.assets[t]}</b> <span class="muted">×${a[t]}</span><br><small class="muted">${locked ? '🔒 Needs research: ' + ind.techs[[0, 0, 3, 7][t]] : `+${num(T.cap * baseCap() * c.capBonus)} ${ind.unit}/mo · ${T.workers} workers`}</small></div>
          <button class="btn small primary" data-act="build" data-city="${id}" data-t="${t}" ${locked || c.cash < tierCost(t) ? 'disabled' : ''}>Build ${money(tierCost(t))}</button>
          ${a[t] > 0 ? `<button class="btn small ghost" data-act="sell" data-city="${id}" data-t="${t}" title="Sell for 60% of the cost">Sell</button>` : ''}
        </div>`;
      }).join('')}
      </div>
    </div>`;
  },
};
