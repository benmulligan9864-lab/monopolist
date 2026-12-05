// ===== User interface: dashboard, tabs, modals =====
const TAB_LIST = [
  ['dash', '📊', 'Dashboard'], ['map', '🗺️', 'Map'], ['ops', '🏭', 'Operations'], ['sales', '📣', 'Pricing & Ads'],
  ['staff', '👔', 'Executives'], ['research', '🔬', 'Research'], ['supply', '🔗', 'Supply Chain'], ['stocks', '📈', 'Stock Market'],
  ['finance', '🏦', 'Finance'], ['gov', '🏛️', 'Government'], ['backroom', '🕶️', 'Back Room'], ['life', '🎩', 'Life & Family'],
  ['rivals', '🤺', 'Rivals'], ['news', '📰', 'Newspaper'], ['stats', '📉', 'Stats'], ['trophies', '🏆', 'Trophies'], ['online', '🌐', 'Online'],
];

function kpi(label, value, sub, cls = '') { return `<div class="kpi ${cls}"><small>${label}</small><b>${value}</b>${sub ? `<span>${sub}</span>` : ''}</div>`; }
function meter(v, cls = '') { return `<div class="meter ${cls}"><span style="width:${clamp(v, 0, 100)}%"></span></div>`; }
function signCls(v) { return v >= 0 ? 'up' : 'down'; }
function persTag(r) { const p = PERSONALITIES[r.personality]; return p ? `<span class="tag" title="${esc(p.desc)}">${p.icon} ${p.name}</span>` : ''; }

const UI = {
  tab: 'dash', selCity: null, pointerDown: false, lastTicker: -1,

  init() {
    document.addEventListener('click', e => {
      const el = e.target.closest('[data-act]'); if (!el || el.disabled) return;
      const fn = A[el.dataset.act]; if (!fn) return;
      Sound.play('click');
      fn(el.dataset, el);
      if (S && !el.dataset.norender) this.render();
    });
    document.addEventListener('change', e => {
      const el = e.target.closest('[data-in]'); if (!el) return;
      const fn = IN[el.dataset.in]; if (fn) fn(el.value, el.dataset, el, 'change');
      if (el.tagName !== 'INPUT' || el.type === 'range') el.blur();
      if (S && !el.dataset.norender) this.render();
    });
    document.addEventListener('input', e => {
      const el = e.target.closest('[data-live]'); if (!el) return;
      const fn = IN[el.dataset.live]; if (fn) fn(el.value, el.dataset, el, 'input');
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Enter' && e.target.id === 'chat-input') { A.chat(); }
      if (e.target.tagName === 'INPUT') return;
      if (!S || $('#app').hidden) return;
      if (e.code === 'Space') { e.preventDefault(); A.pause(); this.render(); }
    });
    document.addEventListener('pointerdown', () => this.pointerDown = true);
    document.addEventListener('pointerup', () => this.pointerDown = false);
    window.addEventListener('resize', () => { if (S && !$('#app').hidden) this.after(); });
  },

  isBusy() {
    const a = document.activeElement;
    return this.pointerDown || (a && $('#main') && $('#main').contains(a) && /INPUT|SELECT|TEXTAREA/.test(a.tagName));
  },

  render(fromTick) {
    if (!S || $('#app').hidden) return;
    document.body.dataset.era = eraFor(S.year);
    this.topbar(); this.nav(); this.ticker();
    if (fromTick && this.isBusy()) return;
    this.main();
  },

  main() {
    const m = $('#main'), y = m.scrollTop;
    const fn = TABS[this.tab] || TABS.dash;
    m.innerHTML = fn();
    m.scrollTop = y;
    this.after();
  },

  after() { $$('canvas[data-chart]').forEach(cv => { const f = CHARTS[cv.dataset.chart]; if (f) f(cv); }); },

  topbar() {
    const c = P(), L = leagueFor(S.trophies), era = ERAS[eraFor(S.year)];
    $('#topbar').innerHTML = `
      <div class="brand"><span class="logo" style="background:${c.color}">${esc(c.name[0] || '?')}</span>
        <div><b>${esc(c.name)}</b><small>${IND().icon} ${IND().name} · ${esc(S.ceo.name)}</small></div></div>
      <div class="clock"><b class="mono">${MONTHS[S.month]} ${S.year}</b><small>Week ${S.week + 1} of 4 · ${era.name}</small><div class="prog"><span id="prog"></span></div><small class="mono" id="countdown"></small></div>
      <div class="speed">
        <button class="btn icon ${S.paused ? 'on' : ''}" data-act="pause" title="${S.paused ? 'Start the clock' : 'Stop the clock'} (Space)">${S.paused ? '▶' : '⏸'}</button>
        <button class="btn" data-act="nextWeek" title="Skip to next week">Next week ▶</button>
        <button class="btn primary" data-act="nextMonth" title="Skip to the end of the month">Next month ⏭</button>
      </div>
      <div class="tstats">
        <div><small>Cash</small><b class="mono ${c.cash < 0 ? 'down' : ''}">${money(c.cash)}</b></div>
        <div><small>Net worth</small><b class="mono">${money(playerNW())}</b></div>
        <div><small>Market</small><b class="mono">${pct(c.last.share)}</b></div>
        <div class="league-chip" data-act="tab" data-tab="trophies" style="--lc:${L.color}"><span>${L.icon}</span><b class="mono">${S.trophies}</b></div>
      </div>
      <div class="tbtns">
        ${App.canInstall() ? '<button class="btn icon" data-act="install" title="Install as an app">📲</button>' : ''}
        <button class="btn icon" data-act="mute" title="Sound">${S.settings.muted ? '🔇' : '🔊'}</button>
        <button class="btn icon" data-act="menu" title="Save / Load / Settings">☰</button>
      </div>`;
  },

  progress() {
    if (!S) return;
    const p = $('#prog'), c = $('#countdown');
    if (p) p.style.width = (S.weekMs / WEEK_MS * 100).toFixed(2) + '%';
    if (c) {
      const left = Math.max(0, Math.ceil((WEEK_MS - S.weekMs) / 1000));
      c.textContent = S.paused ? 'clock stopped' : `next week in ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
    }
  },

  nav() {
    const alerts = { gov: S.gov.scrutiny >= 50, stocks: Stocks.rivalStakeInPlayer() > 0.15, research: P().research.cur === null && P().research.done.length < 9, ops: P().morale < 40 };
    $('#nav').innerHTML = TAB_LIST.map(([id, ic, name]) =>
      `<button class="nav-btn ${this.tab === id ? 'on' : ''}" data-act="tab" data-tab="${id}"><span>${ic}</span><em>${name}</em>${alerts[id] ? '<i class="ping"></i>' : ''}</button>`).join('');
  },

  ticker() {
    const top = S.news[0]; if (!top || top.id === this.lastTicker) return;
    this.lastTicker = top.id;
    const items = S.news.slice(0, 8).map(n => `<span class="tk-${n.type}">${esc(n.text)}</span>`).join('<b>◆</b>');
    $('#ticker').innerHTML = `<div class="tk-label">${ERAS[eraFor(S.year)].paper}</div><div class="tk-track"><div class="tk-move">${items}<b>◆</b>${items}</div></div>`;
  },

  // ---------- modals & toasts ----------
  modalOpen() { return !$('#modal').hidden; },
  modal(html, cls = '') { const m = $('#modal'); m.innerHTML = `<div class="modal ${cls}">${html}</div>`; m.hidden = false; },
  closeModal() { $('#modal').hidden = true; $('#modal').innerHTML = ''; },

  showQueued() {
    const q = S.queue[0]; if (!q) return;
    if (q.id === '__heir') return this.heirModal(q.ctx);
    const ev = EV[q.id]; if (!ev) { S.queue.shift(); return; }
    const title = q.id === '__hist' ? q.ctx.title : ev.title, icon = q.id === '__hist' ? q.ctx.icon : ev.icon;
    const text = typeof ev.text === 'function' ? ev.text(q.ctx) : ev.text;
    this.modal(`<div class="ev-icon">${icon}</div><h2>${esc(title)}</h2><p class="ev-date mono">${Game.dateStr()}</p><p>${esc(text)}</p>
      <div class="choices">${ev.choices.map((ch, i) => `<button class="btn ${i === 0 ? 'primary' : ''}" data-act="evChoice" data-i="${i}">${esc(typeof ch.label === 'function' ? ch.label(q.ctx) : ch.label)}</button>`).join('')}</div>`, 'event');
  },

  heirModal(ctx) {
    const kids = Life.adults();
    this.modal(`<div class="ev-icon">👑</div><h2>${ctx.reason === 'death' ? 'The Founder Has Died' : 'Passing the Torch'}</h2>
      <p>${ctx.reason === 'death' ? `${esc(S.ceo.name)} has passed away at ${S.ceo.age}. The family gathers. Who will lead the empire now?` : `${esc(S.ceo.name)} is stepping down. Choose who takes over.`}</p>
      <div class="heirs">${kids.map((k, i) => { const t = CEO_TRAITS[k.trait]; return `<button class="heir" data-act="heir" data-i="${i}" data-reason="${ctx.reason}"><b>${esc(k.name)}</b><span>Age ${childAge(k)}</span><span class="tag">${t.icon} ${t.name}</span><small>${t.desc}</small></button>`; }).join('')}</div>`, 'event');
  },

  toast(title, text, kind = '') {
    const t = document.createElement('div');
    t.className = 'toast ' + kind;
    t.innerHTML = `<b>${esc(title)}</b>${text ? `<span>${esc(text)}</span>` : ''}`;
    $('#toasts').prepend(t);
    while ($('#toasts').children.length > 4) $('#toasts').lastChild.remove();
    setTimeout(() => t.classList.add('out'), 4200);
    setTimeout(() => t.remove(), 4800);
  },

  gameOver(kind, title, text) {
    const L = leagueFor(S.trophies);
    this.modal(`<div class="ev-icon">${kind === 'sold' ? '🏝️' : kind === 'dynasty' ? '⚰️' : '💀'}</div><h2>${esc(title)}</h2><p>${esc(text)}</p>
      <div class="mini-kpis">
        <div><small>Final net worth</small><b>${money(playerNW())}</b></div>
        <div><small>Peak trophies</small><b>${L.icon} ${S.best || S.trophies}</b><small>${L.name} league</small></div>
        <div><small>Years in business</small><b>${Math.floor(S.monthIndex / 12)}</b></div>
      </div>
      <div class="choices"><button class="btn primary" data-act="newGame">New game</button><button class="btn" data-act="menu">Load a save</button></div>`, 'event');
  },

  menu() {
    const slots = ['1', '2', '3', 'auto'].map(s => {
      const i = Save.info(s);
      return `<div class="slot"><div class="grow"><b>${s === 'auto' ? 'Autosave' : 'Slot ' + s}</b><br><small class="muted">${i ? `${esc(i.company)} · ${INDUSTRIES[i.industry].icon} · ${i.date}` : 'Empty'}</small></div>
        ${s !== 'auto' && !S.over ? `<button class="btn small" data-act="save" data-slot="${s}">Save</button>` : ''}
        <button class="btn small ${i ? 'primary' : ''}" data-act="load" data-slot="${s}" ${i ? '' : 'disabled'}>Load</button></div>`;
    }).join('');
    this.modal(`<div class="row between"><h2>☰ Menu</h2><button class="btn icon" data-act="closeMenu">✕</button></div>
      <h4>Save & load</h4>${slots}
      <div class="row gap"><button class="btn small" data-act="exportSave">⬇ Export save file</button><label class="btn small">⬆ Import save file<input type="file" accept=".json" hidden data-in="importSave"></label></div>
      <h4>Settings</h4>
      <div class="row gap"><button class="btn small" data-act="mute">${S.settings.muted ? '🔇 Sound off' : '🔊 Sound on'}</button>
      <button class="btn small" data-act="tutorial">🎓 Replay tutorial</button>
      <button class="btn small danger" data-act="newGame">🆕 New game</button></div>
      <p class="muted small">Space bar = pause. The game autosaves every January.</p>`);
  },
};

// ================= TABS =================
const TABS = {
  dash() {
    const c = P(), L = c.last, E = S.economy, ph = PHASES[E.phase];
    const util = L.cap ? L.sales / L.cap : 0;
    const unmet = Math.max(0, S.market.lastDemand - S.market.lastSold);
    const alerts = [];
    if (S.gov.scrutiny >= 50) alerts.push(['bad', `🏛️ Regulators are circling (scrutiny ${Math.round(S.gov.scrutiny)}). Check the Government tab.`]);
    if (c.morale < 40) alerts.push(['bad', `✊ Worker morale is ${Math.round(c.morale)}. A strike may be coming. Raise pay on the Operations tab.`]);
    if (Stocks.rivalStakeInPlayer() > 0.15) alerts.push(['bad', `📈 Rivals own ${pct(Stocks.rivalStakeInPlayer())} of your stock. Buy it back before they take control!`]);
    if (util > 0.95) alerts.push(['good', `🏗️ You're running at ${pct(util, 0)} capacity. Customers are waiting, so build more!`]);
    if (unmet > S.market.lastDemand * 0.1) alerts.push(['good', `🗺️ ${pct(unmet / S.market.lastDemand, 0)} of customers nationwide have nobody serving them. Expand on the Map!`]);
    if (c.research.cur === null && c.research.done.length < 9) alerts.push(['', '🔬 Your labs are idle. Start some research.']);
    if (c.sabotage) alerts.push(['bad', `🔥 Operations in ${cityName(c.sabotage.city)} are shut down for ${c.sabotage.months} more month(s).`]);
    if (!alerts.length) alerts.push(['', '✅ All quiet. Keep growing.']);
    const cos = allCos().sort((a, b) => b.last.share - a.last.share);
    return `
    <div class="grid kpis">
      ${kpi('Cash', money(c.cash), `Debt ${money(debtOf(c))}`)}
      ${kpi('Revenue / mo', money(L.rev), `${num(L.sales)} ${IND().unit}`)}
      ${kpi('Profit / mo', money(L.profit), L.profit >= 0 ? 'in the black' : 'losing money', signCls(L.profit))}
      ${kpi('Market share', pct(L.share), `#${cos.indexOf(c) + 1} of ${cos.length}`)}
      ${kpi('Net worth', money(playerNW()), `Personal ${money(S.ceo.wealth)}`)}
      ${kpi(c.public ? 'Share price' : 'Company value', c.public ? money(c.sharePrice, 2) : money(marketCap(c)), c.public ? `You own ${pct(c.founderStake, 0)}` : 'Private company')}
    </div>
    <div class="grid two">
      <section class="card"><h3>Market share race</h3><canvas data-chart="shareAll" class="chart"></canvas>${Charts.legend(allCos().map(x => ({ name: x.name, color: x.color })))}</section>
      <section class="card">
        <h3>${ph.icon} Economy: ${ph.name}</h3>
        <div class="mini-kpis">
          <div><small>Inflation</small><b>${pct(E.inflation)}</b></div>
          <div><small>Interest</small><b>${pct(E.interest)}</b></div>
          <div><small>Demand</small><b>${pct(E.mult, 0)}</b></div>
        </div>
        <div class="mini-kpis">
          <div><small>Capacity used</small><b>${pct(util, 0)}</b></div>
          <div><small>Worker morale</small><b>${Math.round(c.morale)}</b></div>
          <div><small>Scrutiny</small><b class="${S.gov.scrutiny > 50 ? 'down' : ''}">${Math.round(S.gov.scrutiny)}</b></div>
        </div>
        <h4>Advisor says</h4>
        <ul class="alerts">${alerts.map(([k, t]) => `<li class="${k}">${esc(t)}</li>`).join('')}</ul>
      </section>
    </div>
    <div class="grid two">
      <section class="card"><h3>Standings</h3>
        <table class="tbl"><tr><th>Company</th><th>Share</th><th>Price</th><th>Revenue/mo</th></tr>
        ${cos.map(x => `<tr class="${x.isPlayer ? 'me' : ''}"><td><span class="dot" style="background:${x.color}"></span>${esc(x.name)} ${x.isPlayer ? '<span class="tag">YOU</span>' : persTag(x)}</td><td class="mono">${pct(x.last.share)}</td><td class="mono">${pct(x.priceMult, 0)}</td><td class="mono">${money(x.last.rev)}</td></tr>`).join('')}
        </table></section>
      <section class="card"><h3>Latest headlines</h3><ul class="news-list">${S.news.slice(0, 9).map(n => `<li class="n-${n.type}"><small class="mono">${n.d}</small>${esc(n.text)}</li>`).join('')}</ul></section>
    </div>`;
  },

  map() {
    return `<div class="map-layout"><section class="card map-card"><div class="row between"><h3>${IND().icon} The Map</h3><small class="muted">Circle size = customers · colors = who serves them · ring = you're there</small></div>${MapView.svg()}</section>
      <div class="map-side">${MapView.panel(UI.selCity)}</div></div>`;
  },

  ops() {
    const c = P(), ind = IND();
    const cities = citiesWith(c);
    const util = c.last.cap ? c.last.sales / c.last.cap : 0;
    return `
    <div class="grid kpis">
      ${kpi('Assets', assetCount(c), `${cities.length} cities`)}
      ${kpi('Capacity / mo', num(totalCap(c)), ind.unit)}
      ${kpi('Capacity used', pct(util, 0), util > 0.95 ? 'build more!' : util < 0.6 ? 'too much capacity' : 'healthy')}
      ${kpi('Cost per unit', money(unitCost(c), 2), `price ${money(priceOf(c), 2)}`)}
      ${kpi('Workers', num(workersNeeded(c)), `${money(wagesOf(c))}/mo`)}
      ${kpi('Upkeep / mo', money(upkeepOf(c)), 'maintenance')}
    </div>
    <div class="grid two">
      <section class="card"><h3>🏗️ Quick build</h3>
        <div class="row gap wrap">
          <select id="qb-city">${CITIES.map(ci => `<option value="${ci.id}" ${ci.id === (UI.selCity || c.hq) ? 'selected' : ''}>${ci.name}</option>`).join('')}</select>
          <select id="qb-tier">${TIERS.map((T, t) => `<option value="${t}" ${t > c.maxTier ? 'disabled' : ''}>${ind.aicons[t]} ${ind.assets[t]}: ${money(tierCost(t))}${t > c.maxTier ? ' 🔒' : ''}</option>`).join('')}</select>
          <button class="btn primary" data-act="quickBuild">Build</button>
        </div>
        <p class="muted small">Tip: use the Map to see which cities have hungry customers nobody is serving.</p>
      </section>
      <section class="card"><h3>👷 Workforce</h3>
        <p>Morale <b>${Math.round(c.morale)}</b>/100. Happy workers produce more; unhappy ones strike.</p>
        ${meter(c.morale, c.morale < 40 ? 'bad' : 'good')}
        <div class="row gap wrap" style="margin-top:10px">${Object.keys(WAGE).map(k => `<button class="btn ${c.wageLevel === k ? 'primary' : ''}" data-act="wage" data-w="${k}">${WAGE[k].label} · ${money(250 * pl() * WAGE[k].mult)}/worker</button>`).join('')}</div>
        ${S.fx.unionBust > 0 ? `<p class="down small">🔨 Union busting active: wages −25% for ${S.fx.unionBust} more months.</p>` : ''}
      </section>
    </div>
    <section class="card"><h3>Your operations by city</h3>
      ${cities.length ? `<table class="tbl"><tr><th>City</th>${ind.assets.map((a, t) => `<th title="${a}">${ind.aicons[t]}</th>`).join('')}<th>Capacity</th><th>Sold</th><th>City share</th><th></th></tr>
      ${cities.map(id => { const a = c.assets[id], st = S.cityStats[id] || { by: {}, served: 0 }; const cap = capacityIn(c, id), sold = st.by.p || 0;
        return `<tr><td>${cityName(id)}${id === c.hq ? ' ★' : ''}</td>${a.map(n => `<td class="mono">${n || '·'}</td>`).join('')}<td class="mono">${num(cap)}</td><td class="mono">${num(sold)}</td><td class="mono">${st.served ? pct(sold / st.served, 0) : '—'}</td><td><button class="btn small" data-act="goCity" data-city="${id}">Open</button></td></tr>`; }).join('')}</table>` : '<p class="muted">No operations yet. Build something!</p>'}
    </section>`;
  },

  sales() {
    const c = P(), ind = IND(), era = eraFor(S.year);
    const rivals = liveRivals();
    const avg = rivals.length ? rivals.reduce((s, r) => s + r.priceMult, 0) / rivals.length : 1;
    return `
    <div class="grid two">
      <section class="card"><h3>💲 Set your price</h3>
        <p class="muted">Base price is <b>${money(P0(), 2)}</b> per ${ind.unit.replace(/s$/, '')}. Cheaper = more customers. Pricier = more profit per sale.</p>
        <div class="price-box"><b class="mono big" id="price-label">${money(priceOf(c), 2)}</b><span class="mono" id="price-pct">${pct(c.priceMult, 0)} of base</span></div>
        <input type="range" min="50" max="200" step="1" value="${Math.round(c.priceMult * 100)}" data-in="price" data-live="pricePreview" class="slider">
        <div class="row between small muted"><span>50% (price war)</span><span>100%</span><span>200% (luxury)</span></div>
        <div class="mini-kpis">
          <div><small>Rivals' average</small><b>${pct(avg, 0)}</b></div>
          <div><small>Your cost / unit</small><b>${money(unitCost(c), 2)}</b></div>
          <div><small>Margin</small><b class="${signCls(priceOf(c) - unitCost(c))}">${pct(1 - unitCost(c) / priceOf(c), 0)}</b></div>
        </div>
        ${S.fx.priceFix > 0 ? `<p class="up small">🤝 Price-fixing pact active (${S.fx.priceFix} months). Rivals are keeping prices high too.</p>` : ''}
      </section>
      <section class="card"><h3>✨ Brand power</h3>
        <p>Brand <b>${pct(c.brand, 0)}</b> · Quality <b>${pct(c.quality, 0)}</b> · Reputation <b>${Math.round(S.ceo.reputation)}</b></p>
        <p class="muted small">Customers pick companies by price × quality × brand × reputation. Brand slowly fades unless you keep advertising.</p>
        <table class="tbl"><tr><th>Company</th><th>Brand</th><th>Quality</th><th>Price</th></tr>
        ${allCos().map(x => `<tr class="${x.isPlayer ? 'me' : ''}"><td><span class="dot" style="background:${x.color}"></span>${esc(x.name)}</td><td class="mono">${pct(x.brand, 0)}</td><td class="mono">${pct(x.quality, 0)}</td><td class="mono">${pct(x.priceMult, 0)}</td></tr>`).join('')}</table>
      </section>
    </div>
    <section class="card"><h3>📣 Advertising campaigns: ${ERAS[era].name}</h3>
      <div class="grid three">${MARKETING[era].map(([name, icon], i) => `<div class="shop-item"><span class="big-icon">${icon}</span><b>${name}</b><small class="muted">Brand +${pct(MKT_STATS[i].boost, 0)}${execOf(c, 'cmo') ? ' (CMO bonus!)' : ''}</small><button class="btn primary" data-act="mkt" data-i="${i}" ${c.cash < Marketing.cost(i) ? 'disabled' : ''}>Launch · ${money(Marketing.cost(i))}</button></div>`).join('')}</div>
    </section>`;
  },

  staff() {
    const c = P();
    return `
    <section class="card"><h3>👔 Your executive team</h3>
      <div class="grid three">${Object.keys(EXEC_ROLES).map(role => {
        const R = EXEC_ROLES[role], e = execOf(c, role);
        return `<div class="exec ${e ? '' : 'empty'}"><div class="row between"><b>${R.icon} ${R.short}</b><small class="muted">${R.title}</small></div>
          ${e ? `<div class="ename">${esc(e.name)}</div><div class="stars">${'★'.repeat(e.skill)}${'☆'.repeat(10 - e.skill)}</div>
          ${e.trait ? `<span class="tag" title="${EXEC_TRAITS[e.trait]}">${e.trait}</span>` : ''}
          <small class="muted">${money(e.salary)}/mo · bonus +${pct(execBonus(c, role), 1)}</small>
          <button class="btn small danger" data-act="fire" data-role="${role}">Fire (${money(e.salary * 2)} severance)</button>` : `<p class="muted small">Vacant. ${R.desc}.</p>`}
        </div>`;
      }).join('')}</div>
    </section>
    <section class="card"><div class="row between"><h3>📋 Candidates</h3><button class="btn small" data-act="refreshCands">🔄 New candidates (${money(25e3 * pl())})</button></div>
      <div class="grid three">${S.candidates.map(e => `<div class="exec"><div class="row between"><b>${EXEC_ROLES[e.role].icon} ${EXEC_ROLES[e.role].short}</b>${e.trait ? `<span class="tag" title="${EXEC_TRAITS[e.trait]}">${e.trait}</span>` : ''}</div>
        <div class="ename">${esc(e.name)}</div><div class="stars">${'★'.repeat(e.skill)}${'☆'.repeat(10 - e.skill)}</div>
        <small class="muted">${EXEC_ROLES[e.role].desc}${e.trait ? ' · ' + EXEC_TRAITS[e.trait] : ''}</small>
        <small>Salary ${money(e.salary)}/mo · signing bonus ${money(e.salary * 3)}</small>
        <button class="btn small primary" data-act="hire" data-id="${e.id}">${execOf(c, e.role) ? 'Hire (replaces current)' : 'Hire'}</button></div>`).join('') || '<p class="muted">No candidates. Pay the headhunters for more.</p>'}</div>
    </section>`;
  },

  research() {
    const c = P(), ind = IND(), R = c.research;
    return `<section class="card"><div class="row between"><h3>🔬 Research lab</h3><small class="muted">Speed ×${Research.speed().toFixed(2)}${execOf(c, 'cto') ? ' (CTO)' : ''}${hasTrait('visionary') ? ' (Visionary)' : ''}</small></div>
      <p class="muted">Each column builds on the one before it. Unlock bigger assets, cut costs, and make your product the best.</p>
      <div class="tech-grid">${ind.techs.map((name, i) => {
        const done = R.done.includes(i), cur = R.cur === i, can = Research.canStart(i);
        const req = TECH_REQ[i].filter(r => !R.done.includes(r)).map(r => ind.techs[r]);
        const st = done ? 'done' : cur ? 'cur' : (TECH_REQ[i].every(r => R.done.includes(r)) ? 'avail' : 'locked');
        return `<div class="tech ${st}" style="grid-column:${[1, 1, 1, 2, 2, 2, 3, 4, 5][i]}">
          <small class="muted">${TECH_DESC[TECH_TYPES[i]]}</small><b>${done ? '✅ ' : cur ? '⏳ ' : st === 'locked' ? '🔒 ' : ''}${name}</b>
          ${cur ? `${meter(R.prog / TECH_MONTHS[i] * 100, 'good')}<small>${Math.max(0, Math.ceil((TECH_MONTHS[i] - R.prog) / Research.speed()))} months left</small>` :
          done ? '<small class="up">Complete</small>' :
          st === 'locked' ? `<small class="muted">Needs: ${req.join(', ')}</small>` :
          `<button class="btn small primary" data-act="research" data-i="${i}" ${can && c.cash >= Research.cost(i) ? '' : 'disabled'}>${R.cur !== null ? 'Lab busy' : `Research · ${money(Research.cost(i))} · ${TECH_MONTHS[i]}mo`}</button>`}
        </div>`;
      }).join('')}</div></section>`;
  },

  supply() {
    const c = P(), ind = IND();
    return `<section class="card"><h3>🔗 Supply chain</h3><p class="muted">Own your suppliers to cut what it costs you to make each unit. Suppliers also earn a little side income.</p>
      <div class="grid three">${ind.suppliers.map((name, i) => {
        const own = c.suppliers.includes(i), cost = SUPPLIER_STATS[i].cost * pl();
        return `<div class="shop-item ${own ? 'owned' : ''}"><span class="big-icon">${ind.sicons[i]}</span><b>${name}</b><small class="muted">Unit cost −${pct(SUPPLIER_STATS[i].cut, 0)} · income ${money(cost * 0.004)}/mo</small>
          ${own ? '<span class="tag">✅ Owned</span>' : `<button class="btn primary" data-act="supplier" data-i="${i}" ${c.cash < cost ? 'disabled' : ''}>Buy · ${money(cost)}</button>`}</div>`;
      }).join('')}</div>
      <p>Current cost per unit: <b class="mono">${money(unitCost(c), 2)}</b> (base ${money(P0() * 0.45, 2)})</p></section>`;
  },

  stocks() {
    const c = P();
    const stakes = liveRivals().filter(r => r.stakeInPlayer > 0);
    return `
    <div class="grid two">
      <section class="card"><h3>🔔 ${esc(c.name)} stock</h3>
        <div class="mini-kpis">
          <div><small>Share price</small><b>${money(c.sharePrice, 2)}</b></div>
          <div><small>Company value</small><b>${money(marketCap(c))}</b></div>
          <div><small>You own</small><b>${pct(c.founderStake, 0)}</b></div>
        </div>
        ${!c.public ? `<p>Your company is private. Going public sells 30% of it to investors for a big pile of cash. But then rivals can buy your shares too...</p>
          <button class="btn primary" data-act="ipo">🔔 IPO (raise about ${money(0.3 * marketCap(c) * 0.94)})</button>` :
        `<div class="row gap wrap">
          <button class="btn" data-act="offering">📄 Sell 10% more shares (${money(0.1 * marketCap(c) * 0.92)})</button>
          <button class="btn" data-act="buyback">♻️ Buy back 5% (${money(0.05 * marketCap(c) * 1.08)})</button>
        </div>
        <p class="small muted">Public float: ${pct(Stocks.playerFloat())} · Rivals hold: ${pct(Stocks.rivalStakeInPlayer())}. If a rival gets over 50%, or more than you own, you get kicked out!</p>
        ${stakes.map(r => `<div class="bar-row"><span class="dot" style="background:${r.color}"></span><span class="grow">${esc(r.name)} owns <b>${pct(r.stakeInPlayer)}</b></span><button class="btn small danger" data-act="greenmail" data-id="${r.id}">Buy it back · ${money(r.stakeInPlayer * marketCap(c) * 1.35)}</button></div>`).join('')}`}
        <h4>Pay a dividend (you personally get ${pct(c.founderStake, 0)}${S.taxOn ? ', minus 15% tax' : ''})</h4>
        <div class="row gap wrap">${[0.05, 0.1, 0.25].map(f => `<button class="btn small" data-act="dividend" data-f="${f}">${pct(f, 0)} of cash · ${money(c.cash * f)}</button>`).join('')}</div>
        <canvas data-chart="myPrice" class="chart short"></canvas>
      </section>
      <section class="card"><h3>🦈 Take over rivals</h3><p class="muted small">Buy over 50% of a rival and you swallow it whole: assets, cash and debt. Buying pushes the price up. A takeover bid gets you to 51% instantly at a 30% premium.</p>
        <table class="tbl"><tr><th>Rival</th><th>Price</th><th>Value</th><th>You own</th><th></th></tr>
        ${liveRivals().map(r => `<tr><td><span class="dot" style="background:${r.color}"></span>${esc(r.name)}<br><small class="muted">${pct(r.last.share)} market</small></td>
          <td class="mono">${money(r.sharePrice, 2)}</td><td class="mono">${money(marketCap(r))}</td><td class="mono">${pct(r.playerShares / r.shares)}</td>
          <td class="actions"><button class="btn small" data-act="buyStock" data-id="${r.id}" data-f="0.05">+5%</button><button class="btn small" data-act="buyStock" data-id="${r.id}" data-f="0.1">+10%</button>
          ${r.playerShares > 0 ? `<button class="btn small ghost" data-act="sellStock" data-id="${r.id}" data-f="0.05">−5%</button>` : ''}
          <button class="btn small primary" data-act="takeover" data-id="${r.id}" ${c.cash < Stocks.takeoverCost(r) ? 'disabled' : ''}>Takeover ${money(Stocks.takeoverCost(r))}</button></td></tr>`).join('')}
        </table>
        <canvas data-chart="allPrices" class="chart short"></canvas>${Charts.legend(liveRivals().map(r => ({ name: r.name, color: r.color })))}
      </section>
    </div>`;
  },

  finance() {
    const c = P(), pn = c.last.pnl || {};
    const row = (l, v, cls) => `<tr><td>${l}</td><td class="mono ${cls || ''}">${money(v)}</td></tr>`;
    return `
    <div class="grid two">
      <section class="card"><h3>🧾 Last month's profit & loss</h3>
        <table class="tbl pnl">
          ${row('Sales revenue', pn.rev || 0, 'up')}${row('Supplier income', pn.supInc || 0, 'up')}
          ${row('Production costs', -(pn.varCost || 0))}${row('Asset upkeep', -(pn.upkeep || 0))}${row('Wages', -(pn.wages || 0))}
          ${row('Executive salaries', -(pn.execs || 0))}${row('Loan interest', -(pn.interest || 0))}${row(S.taxOn ? 'Taxes (15%)' : 'Taxes (none yet!)', -(pn.tax || 0))}
          ${row('Ads, research, lobbying, CEO pay, etc.', -(pn.other || 0))}
          <tr class="total"><td>Profit</td><td class="mono ${signCls(c.last.profit)}">${money(c.last.profit)}</td></tr>
        </table>
      </section>
      <section class="card"><h3>🏦 Loans</h3>
        <div class="mini-kpis"><div><small>Total debt</small><b>${money(debtOf(c))}</b></div><div><small>Credit left</small><b>${money(Math.max(0, creditLimit(c)))}</b></div><div><small>Your rate</small><b>${pct(loanRate(c))}</b></div></div>
        <div class="row gap wrap">${[250e3, 1e6, 5e6, 25e6].map(a => a * pl()).map(a => `<button class="btn small" data-act="borrow" data-amt="${a}" ${creditLimit(c) < a ? 'disabled' : ''}>Borrow ${money(a)}</button>`).join('')}
          <button class="btn small" data-act="borrow" data-amt="${Math.max(0, creditLimit(c))}" ${creditLimit(c) < 1000 ? 'disabled' : ''}>Borrow max</button></div>
        ${c.loans.length ? `<table class="tbl"><tr><th>Amount</th><th>Rate</th><th>Interest/mo</th><th></th></tr>${c.loans.map((l, i) => `<tr><td class="mono">${money(l.amount)}</td><td class="mono">${pct(l.rate)}</td><td class="mono">${money(l.amount * l.rate / 12)}</td><td><button class="btn small" data-act="repay" data-i="${i}">Repay</button></td></tr>`).join('')}</table>` : '<p class="muted">No loans. Debt-free!</p>'}
      </section>
    </div>
    <section class="card"><h3>Revenue and profit history</h3><canvas data-chart="revProfit" class="chart"></canvas>${Charts.legend([{ name: 'Revenue', color: c.color }, { name: 'Profit', color: Charts.css('--warn') }])}</section>`;
  },

  gov() {
    const g = S.gov, s = g.scrutiny;
    return `
    <div class="grid two">
      <section class="card"><h3>🏛️ Antitrust scrutiny</h3>
        <div class="big-meter"><b class="mono">${Math.round(s)}</b><span>/100</span></div>
        ${meter(s, s > 80 ? 'bad' : s > 50 ? 'warn' : 'good')}
        <div class="row between small muted"><span>Safe</span><span>50 Investigation</span><span>80 Lawsuit</span><span>100 Break-up</span></div>
        <p>${S.year < 1890 ? '📜 There are no antitrust laws yet (they arrive in 1890), so regulators barely care what you do.' : '⚖️ Antitrust law is in force. Once you control more than 30% of the market, the government starts watching you.'}</p>
        <ul class="alerts"><li>Your market share: <b>${pct(P().last.share)}</b></li><li>Reputation: <b>${Math.round(S.ceo.reputation)}</b> (low reputation = more scrutiny)</li><li>Lawyer bonus: <b>${execOf(P(), 'legal') ? '−' + (execBonus(P(), 'legal') * 12).toFixed(1) + '/mo' : 'hire a General Counsel'}</b></li></ul>
      </section>
      <section class="card"><h3>🎩 Lobbying</h3><p class="muted">Spend every month to keep politicians friendly.</p>
        <div class="stack">${LOBBY.map((a, i) => `<button class="btn ${g.lobby === i ? 'primary' : ''}" data-act="lobby" data-i="${i}">${LOBBY_NAMES[i]} · ${a ? money(a * pl()) + '/mo' : 'free'} ${i ? `· scrutiny −${LOBBY_FX[i]}/mo` : ''}</button>`).join('')}</div>
        <h4>🎗️ Charity (raises reputation, lowers scrutiny)</h4>
        <div class="row gap wrap">
          <button class="btn small" data-act="donate" data-f="0.02" data-src="co">Company: 2% of cash (${money(P().cash * 0.02)})</button>
          <button class="btn small" data-act="donate" data-f="0.1" data-src="me">Personal: 10% (${money(S.ceo.wealth * 0.1)})</button>
        </div>
      </section>
    </div>`;
  },

  backroom() {
    const rivals = liveRivals();
    const risk = d => dirtyRisk(d.risk);
    return `<section class="card shady"><h3>🕶️ The Back Room</h3>
      <p class="muted">Nobody needs to know about this... If a trick backfires you get a <b>scandal</b>: reputation −20, scrutiny +20, and a big fine. ${hasTrait('ruthless') ? 'Your Ruthless nature lowers the risk.' : ''}</p>
      <div class="grid three">${DIRTY.map(d => `<div class="shop-item dirty"><span class="big-icon">${d.icon}</span><b>${d.name}</b><small class="muted">${d.desc}</small>
        ${d.target ? `<select id="dt-t-${d.id}">${rivals.map(r => `<option value="${r.id}">${esc(r.name)}</option>`).join('')}</select>` : ''}
        ${d.city ? `<select id="dt-c-${d.id}" data-norender="1">${CITIES.map(ci => `<option value="${ci.id}">${ci.name}</option>`).join('')}</select>` : ''}
        <small>Risk of getting caught: <b class="${risk(d) > 0.25 ? 'down' : ''}">${pct(risk(d), 0)}</b></small>
        <button class="btn danger" data-act="dirty" data-id="${d.id}" ${(d.needPublic && !P().public) ? 'disabled' : ''}>Do it · ${money(d.cost * pl())}</button></div>`).join('')}</div>
      ${Object.keys(S.fx).some(k => S.fx[k] > 0) ? `<p>Active: ${S.fx.priceFix ? `🤝 price-fixing ${S.fx.priceFix}mo ` : ''}${S.fx.unionBust ? `🔨 union-busting ${S.fx.unionBust}mo ` : ''}${S.fx.cookBooks ? `📒 cooked books ${S.fx.cookBooks}mo` : ''}</p>` : ''}
      <p class="small muted">Dirty tricks pulled: ${S.stats.dirty} · Scandals: ${S.stats.scandals}</p></section>`;
  },

  life() {
    const c = S.ceo, t = CEO_TRAITS[c.trait];
    return `
    <div class="grid two">
      <section class="card ceo-card"><div class="row gap"><span class="portrait">🎩</span><div><h3>${esc(c.name)}</h3><span class="tag">${t.icon} ${t.name}</span> <small class="muted">${t.desc}</small><br><small class="muted">Generation ${c.generation} · Age ${c.age}</small></div></div>
        <div class="mini-kpis"><div><small>Personal wealth</small><b>${money(c.wealth)}</b></div><div><small>Health</small><b>${Math.round(c.health)}</b></div><div><small>Happiness</small><b>${Math.round(c.happiness)}</b></div></div>
        <p>Reputation ${Math.round(c.reputation)}/100</p>${meter(c.reputation, c.reputation < 30 ? 'bad' : 'good')}
        <h4>Your salary (paid by the company each month)</h4>
        <div class="row gap wrap">${Object.keys(SALARY).map(k => `<button class="btn small ${c.salary === k ? 'primary' : ''}" data-act="salary" data-s="${k}">${k[0].toUpperCase() + k.slice(1)} · ${money(SALARY[k] * pl())}</button>`).join('')}</div>
        <p class="small muted">Want more personal money fast? Pay a dividend on the Stock Market tab.</p>
      </section>
      <section class="card"><h3>👨‍👩‍👧 Family</h3>
        <p>${c.spouse ? `💍 Married to <b>${esc(c.spouse.name)}</b> since ${c.spouse.year}.` : 'Single. Love may find you yet.'}</p>
        ${c.children.length ? `<div class="kids">${c.children.map(k => `<div class="kid"><b>${esc(k.name)}</b><small>Age ${childAge(k)}</small><span class="tag">${CEO_TRAITS[k.trait].icon} ${CEO_TRAITS[k.trait].name}</span></div>`).join('')}</div>` : '<p class="muted">No children yet. You need an heir for your dynasty to survive!</p>'}
        <p class="small muted">When you die, an adult child takes over (with ${S.year >= 1916 ? '35%' : '10%'} estate tax on your personal wealth). No heir means GAME OVER.</p>
        <button class="btn" data-act="retire" ${c.age < 55 || !Life.adults().length ? 'disabled' : ''}>👑 Retire and pass on the empire ${c.age < 55 ? '(age 55+)' : ''}</button>
      </section>
    </div>
    <section class="card"><h3>🛍️ The good life</h3><p class="muted">Bought with your personal money. Raises reputation and happiness; costs 0.4% of the price each month in upkeep.</p>
      <div class="grid four">${LIFESTYLE.map(it => {
        const own = c.items[it.id], cost = it.cost * pl();
        return `<div class="shop-item ${own ? 'owned' : ''}"><span class="big-icon">${itemIcon(it)}</span><b>${itemName(it)}</b><small class="muted">Rep +${it.rep} · Happy +${it.happy}</small>
          ${own ? `<span class="tag">✅ Owned since ${own}</span>` : `<button class="btn small primary" data-act="buyItem" data-id="${it.id}" ${c.wealth < cost ? 'disabled' : ''}>Buy · ${money(cost)}</button>`}</div>`;
      }).join('')}</div></section>`;
  },

  rivals() {
    return `<div class="grid three">${liveRivals().map(r => {
      const P_ = PERSONALITIES[r.personality];
      return `<section class="card rival" style="border-top:4px solid ${r.color}"><div class="row between"><h3>${esc(r.name)}</h3>${persTag(r)}</div>
        <p class="muted small">${P_ ? P_.desc : ''}</p>
        <div class="mini-kpis"><div><small>Market</small><b>${pct(r.last.share)}</b></div><div><small>Cash</small><b>${money(r.cash)}</b></div><div><small>Value</small><b>${money(marketCap(r))}</b></div></div>
        <div class="mini-kpis"><div><small>Price</small><b>${pct(r.priceMult, 0)}</b></div><div><small>Quality</small><b>${pct(r.quality, 0)}</b></div><div><small>Cities</small><b>${citiesWith(r).length}</b></div></div>
        <p class="small">Assets: ${r.assets ? assetCount(r) : 0} · Best tier: ${IND().assets[r.maxTier]}<br>You own <b>${pct(r.playerShares / r.shares)}</b> of them${r.stakeInPlayer > 0 ? ` · <span class="down">they own ${pct(r.stakeInPlayer)} of you!</span>` : ''}</p>
      </section>`;
    }).join('')}</div>
    ${S.rivals.filter(r => !r.alive).length ? `<section class="card"><h3>🪦 Fallen rivals</h3><p class="muted">${S.rivals.filter(r => !r.alive).map(r => esc(r.name) + (r.mergedInto ? ' (swallowed by you)' : ' (bankrupt)')).join(' · ')}</p></section>` : ''}`;
  },

  news() {
    const era = ERAS[eraFor(S.year)];
    const [lead, ...rest] = S.news;
    return `<section class="paper"><div class="masthead"><small>${Game.dateStr()} · Price: ${S.year < 1950 ? '2 cents' : S.year < 2000 ? '50 cents' : 'free with ads'}</small><h1>${era.paper}</h1><small>All the business news that's fit to print</small></div>
      ${lead ? `<h2 class="lead">${esc(lead.text)}</h2>` : ''}
      <div class="cols">${rest.slice(0, 40).map(n => `<article class="n-${n.type}"><small>${n.d}</small><p>${esc(n.text)}</p></article>`).join('')}</div></section>`;
  },

  stats() {
    return `<div class="grid two">
      <section class="card"><h3>Your net worth</h3><canvas data-chart="nw" class="chart"></canvas></section>
      <section class="card"><h3>Market share race</h3><canvas data-chart="shareAll" class="chart"></canvas>${Charts.legend(allCos().map(x => ({ name: x.name, color: x.color })))}</section>
      <section class="card"><h3>Revenue and profit</h3><canvas data-chart="revProfit" class="chart"></canvas></section>
      <section class="card"><h3>Your share price</h3><canvas data-chart="myPrice" class="chart"></canvas></section>
    </div>
    <section class="card"><h3>Career numbers</h3><div class="mini-kpis">
      <div><small>Years</small><b>${Math.floor(S.monthIndex / 12)}</b></div><div><small>Takeovers</small><b>${S.stats.takeovers}</b></div>
      <div><small>Dirty tricks</small><b>${S.stats.dirty}</b></div><div><small>Scandals</small><b>${S.stats.scandals}</b></div>
      <div><small>Break-ups</small><b>${S.stats.breakups}</b></div><div><small>Raids won</small><b>${S.stats.raidsWon}</b></div></div></section>`;
  },

  trophies() {
    const t = S.trophies, L = leagueFor(t), N = nextLeague(t), parts = Score.parts();
    const got = Object.keys(S.achievements).length;
    return `<div class="grid two">
      <section class="card league" style="--lc:${L.color}"><div class="league-big">${L.icon}</div><h2>${L.name} League</h2><p class="mono big">${t} 🏆</p>
        ${N ? `<p>${N.min - t} more trophies to reach ${N.icon} ${N.name}</p>${meter((t - L.min) / (N.min - L.min) * 100, 'good')}` : '<p>You are a LEGEND. Nobody is above you.</p>'}
        <p class="small muted">Best ever: ${S.best || t}</p></section>
      <section class="card"><h3>Where your trophies come from</h3><table class="tbl">
        <tr><td>💰 Net worth</td><td class="mono">${parts.wealth}</td></tr><tr><td>📊 Market share</td><td class="mono">${parts.share}</td></tr>
        <tr><td>🏅 Achievements (${got})</td><td class="mono">${parts.achievements}</td></tr><tr><td>🦈 Takeovers</td><td class="mono">${parts.takeovers}</td></tr>
        <tr><td>👑 Dynasty</td><td class="mono">${parts.dynasty}</td></tr><tr><td>⚔️ Online raids</td><td class="mono">${parts.raids}</td></tr></table>
        <div class="ladder">${LEAGUES.map(l => `<span class="${l === L ? 'on' : t >= l.min ? 'past' : ''}" title="${l.min}+">${l.icon}<small>${l.name}</small></span>`).join('')}</div></section>
    </div>
    <section class="card"><h3>Achievements ${got}/${ACHIEVEMENTS.length}</h3><div class="ach-grid">${ACHIEVEMENTS.map(a => `<div class="ach ${S.achievements[a.id] ? 'got' : ''}"><span>${a.icon}</span><b>${a.name}</b><small>${a.desc}</small>${S.achievements[a.id] ? `<small class="mono">${S.achievements[a.id]}</small>` : ''}</div>`).join('')}</div></section>`;
  },

  online() {
    const o = S.online, on = o.enabled && Online.status === 'online';
    return `<div class="grid two">
      <section class="card"><h3>🌐 Multiplayer</h3>
        <p class="muted small">Play against friends: climb the global leaderboard, chat, and raid other tycoons' cash. Someone has to run the server (see README). Status: <b class="${on ? 'up' : 'down'}">${esc(Online.status)}</b></p>
        <label class="field"><span>Your tycoon name</span><input id="on-name" value="${esc(o.name)}" maxlength="24"></label>
        <label class="field"><span>Server address</span><input id="on-server" value="${esc(o.server || Online.defaultServer())}" placeholder="http://192.168.1.5:8777"></label>
        <div class="row gap">${o.enabled ? '<button class="btn" data-act="onDisconnect">Disconnect</button><button class="btn" data-act="onSync">🔄 Refresh</button>' : '<button class="btn primary" data-act="onConnect">Connect</button>'}</div>
        ${o.enabled ? `<h4>⚔️ Raid budget</h4><select id="raid-f">${[0.02, 0.05, 0.1, 0.2].map(f => `<option value="${f}">${pct(f, 0)} of your cash · ${money(P().cash * f)}</option>`).join('')}</select>
        <p class="small muted">Win and you get your budget back plus loot (+25 🏆). Lose and the budget is gone (−10 🏆). Your defense: ${money(Online.defense())}. A raided player gets a 3-minute shield.</p>` : ''}
      </section>
      <section class="card"><h3>💬 Chat</h3><div class="chat">${Online.chat.slice(-40).map(m => `<div><b>${esc(m.name)}:</b> ${esc(m.text)}</div>`).join('') || '<p class="muted">No messages yet.</p>'}</div>
        ${o.enabled ? '<div class="row gap"><input id="chat-input" maxlength="200" placeholder="Say something…" class="grow"><button class="btn" data-act="chat">Send</button></div>' : ''}</section>
    </div>
    <section class="card"><h3>🏆 Global leaderboard</h3>
      ${Online.board.length ? `<table class="tbl"><tr><th>#</th><th>Tycoon</th><th>Company</th><th>League</th><th>Net worth</th><th></th></tr>${Online.board.map((p, i) => { const L = leagueFor(p.trophies); const me = p.id === o.id; const live = Online.online.some(x => x.id === p.id);
        return `<tr class="${me ? 'me' : ''}"><td>${i + 1}</td><td>${live ? '🟢' : '⚪'} ${esc(p.name)}</td><td><span class="dot" style="background:${/^#[0-9a-f]{6}$/i.test(p.color) ? p.color : '#888'}"></span>${esc(p.company)} ${INDUSTRIES[p.industry] ? INDUSTRIES[p.industry].icon : ''}</td><td>${L.icon} ${p.trophies}</td><td class="mono">${money(p.netWorth)}</td><td>${!me && o.enabled ? `<button class="btn small danger" data-act="raid" data-id="${esc(p.id)}">⚔️ Raid</button>` : ''}</td></tr>`; }).join('')}</table>` : '<p class="muted">Connect to a server to see the leaderboard.</p>'}
      ${Online.log.length ? `<h4>Raid log</h4><ul class="news-list">${Online.log.slice(0, 8).map(l => `<li>${esc(l)}</li>`).join('')}</ul>` : ''}
    </section>`;
  },
};

// ================= CHARTS =================
const CHARTS = {
  shareAll(cv) { Charts.line(cv, allCos().map(c => ({ name: c.name, color: c.color, data: c.hist.share, width: c.isPlayer ? 3 : 1.6 })), { min: 0, fmt: v => pct(v, 0), labels: S.hist.dates }); },
  nw(cv) { Charts.line(cv, [{ name: 'Net worth', color: P().color, data: P().hist.nw, fill: true, width: 2.5 }], { fmt: v => money(v), labels: S.hist.dates, zero: true }); },
  revProfit(cv) { Charts.line(cv, [{ name: 'Revenue', color: P().color, data: P().hist.rev, width: 2.5 }, { name: 'Profit', color: Charts.css('--warn'), data: P().hist.profit, width: 2 }], { fmt: v => money(v), labels: S.hist.dates, zero: true }); },
  myPrice(cv) { Charts.line(cv, [{ name: 'Price', color: P().color, data: P().hist.price, fill: true }], { fmt: v => money(v, 2), labels: S.hist.dates }); },
  allPrices(cv) { Charts.line(cv, liveRivals().map(r => ({ name: r.name, color: r.color, data: r.hist.price })), { fmt: v => money(v, 2), labels: S.hist.dates, min: 0 }); },
};

// ================= ACTIONS (buttons) =================
const A = {
  tab(d) { UI.tab = d.tab; $('#main').scrollTop = 0; },
  pause() { S.paused = !S.paused; },
  nextWeek() { Game.nextWeek(); },
  nextMonth() { Game.nextMonth(); },
  install() { App.install(); },
  mute() { S.settings.muted = !S.settings.muted; if (UI.modalOpen() && !S.over) UI.menu(); },
  menu() { UI.menu(); },
  closeMenu() { UI.closeModal(); },
  selCity(d) { UI.selCity = d.city; },
  goCity(d) { UI.selCity = d.city; UI.tab = 'map'; },
  build(d) { if (buildAsset(P(), d.city, +d.t)) { Sound.play('build'); if (+d.t >= 2) News.add(`🏗️ ${P().name} opens a ${IND().assets[+d.t]} in ${cityName(d.city)}.`, 'you'); } else UI.toast('Cannot build', 'Not enough cash, or you need more research.', 'bad'); },
  sell(d) { if (sellAsset(P(), d.city, +d.t)) Sound.play('cash'); },
  quickBuild() { A.build({ city: $('#qb-city').value, t: $('#qb-tier').value }); UI.selCity = $('#qb-city').value; },
  wage(d) { P().wageLevel = d.w; },
  mkt(d) { Marketing.run(+d.i); },
  hire(d) { Staff.hire(d.id); },
  fire(d) { Staff.fire(d.role); },
  refreshCands() { Staff.refresh(false); },
  research(d) { Research.start(+d.i); },
  supplier(d) { Suppliers.buy(+d.i); },
  ipo() { Stocks.ipo(); }, offering() { Stocks.offering(); }, buyback() { Stocks.buyback(); },
  greenmail(d) { Stocks.greenmail(d.id); }, dividend(d) { Stocks.dividend(+d.f); },
  buyStock(d) { Stocks.buy(d.id, +d.f); }, sellStock(d) { Stocks.sell(d.id, +d.f); }, takeover(d) { Stocks.takeover(d.id); },
  borrow(d) { Loans.borrow(+d.amt); }, repay(d) { Loans.repay(+d.i); },
  lobby(d) { S.gov.lobby = +d.i; },
  donate(d) { Gov.donate(+d.f, d.src === 'co'); },
  dirty(d) { const t = $('#dt-t-' + d.id), c = $('#dt-c-' + d.id); Backroom.run(d.id, t ? t.value : null, c ? c.value : null); },
  salary(d) { S.ceo.salary = d.s; },
  buyItem(d) { Life.buy(d.id); },
  retire() { Life.retire(); },
  evChoice(d) { Events.resolve(+d.i); },
  heir(d) { S.queue.shift(); UI.closeModal(); Life.chooseHeir(+d.i, d.reason); },
  save(d) { Save.save(d.slot); UI.menu(); },
  load(d) { UI.closeModal(); Save.load(d.slot); },
  exportSave() { Save.exportFile(); },
  newGame() { if (S && !S.over && !confirm('Start a new game? Unsaved progress will be lost.')) return; UI.closeModal(); clearInterval(Game.timer); Online.stop(); S = null; $('#app').hidden = true; Setup.show(); },
  tutorial() { UI.closeModal(); Tutorial.start(); },
  onConnect() { S.online.name = ($('#on-name').value || S.ceo.name).slice(0, 24); S.online.server = $('#on-server').value.trim(); Online.connect(); },
  onDisconnect() { Online.disconnect(); },
  onSync() { Online.sync(); },
  raid(d) { Online.raid(d.id, +($('#raid-f') ? $('#raid-f').value : 0.05)); },
  chat() { const i = $('#chat-input'); if (i && i.value.trim()) { Online.say(i.value.trim()); i.value = ''; } },
  tutNext() { Tutorial.next(); }, tutSkip() { Tutorial.end(); },
};

// ================= INPUTS =================
const IN = {
  price(v) { P().priceMult = clamp(+v / 100, 0.5, 2); },
  pricePreview(v) { const m = +v / 100; const l = $('#price-label'), p = $('#price-pct'); if (l) l.textContent = money(P0() * m, 2); if (p) p.textContent = pct(m, 0) + ' of base'; },
  importSave(v, d, el) { if (el.files && el.files[0]) { UI.closeModal(); Save.importFile(el.files[0]); } },
};
