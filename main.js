// ===== New-game setup screen =====
const Setup = {
  o: { industry: 'railroad', company: '', ceo: '', color: PLAYER_COLORS[0], hq: null, difficulty: 'normal', trait: 'shrewd', tutorial: true },

  show() {
    $('#setup').hidden = false;
    this.render();
  },

  bigCities(ind) {
    return CITIES.map(c => ({ c, p: cityPop(c, ind.year) })).filter(x => x.p >= 0.05).sort((a, b) => b.p - a.p);
  },

  render() {
    const o = this.o, ind = INDUSTRIES[o.industry];
    document.body.dataset.era = eraFor(ind.year);
    const cities = this.bigCities(ind);
    if (!o.hq || !cities.some(x => x.c.id === o.hq)) o.hq = cities[0].c.id;
    const saves = ['auto', '1', '2', '3'].map(s => ({ s, i: Save.info(s) })).filter(x => x.i);
    $('#setup').innerHTML = `
    <div class="setup">
      <header class="hero"><div class="hero-logo">🎩</div><h1>MONOPOLIST</h1><p>Pick an industry. Build an empire. Crush every rival. Become a legend.</p>
        ${App.canInstall() ? '<button class="btn primary" data-act="install">📲 Install as an app</button>' : ''}</header>
      ${saves.length ? `<section class="card"><h3>📂 Continue</h3><div class="row gap wrap">${saves.map(x => `<button class="btn" data-act="load" data-slot="${x.s}">${x.s === 'auto' ? 'Autosave' : 'Slot ' + x.s}: ${esc(x.i.company)} ${INDUSTRIES[x.i.industry].icon} ${x.i.date}</button>`).join('')}
        <label class="btn">⬆ Import file<input type="file" accept=".json" hidden data-in="importSave"></label></div></section>` : ''}
      <section class="card"><h3>1. What will you monopolize?</h3>
        <div class="ind-grid">${INDUSTRY_LIST.map(id => { const I = INDUSTRIES[id]; return `<button class="ind ${o.industry === id ? 'on' : ''}" data-act="setInd" data-id="${id}"><span class="ind-icon">${I.icon}</span><b>${I.name}</b><small class="mono">${I.year} · ${ERAS[eraFor(I.year)].name}</small></button>`; }).join('')}</div>
        <p class="ind-desc">${ind.icon} <b>${ind.name}, ${ind.year}.</b> ${ind.desc} Your rivals: ${ind.rivals.join(', ')}.</p>
      </section>
      <div class="grid two">
        <section class="card"><h3>2. Your company</h3>
          <label class="field"><span>Company name</span><input id="su-company" maxlength="32" value="${esc(o.company)}" placeholder="e.g. ${esc(this.suggest())}" data-live="suCompany"></label>
          <label class="field"><span>Your name (the founder)</span><input id="su-ceo" maxlength="28" value="${esc(o.ceo)}" placeholder="e.g. ${esc(this.ceoSuggest || (this.ceoSuggest = randomName()))}" data-live="suCeo"></label>
          <div class="field"><span>Logo color</span><div class="swatches">${PLAYER_COLORS.map(c => `<button class="sw ${o.color === c ? 'on' : ''}" style="background:${c}" data-act="setColor" data-c="${c}" aria-label="color ${c}"></button>`).join('')}<input type="color" value="${o.color}" data-in="suColor" title="Custom color"></div></div>
          <label class="field"><span>Headquarters city</span><select data-in="suHq">${cities.map(x => `<option value="${x.c.id}" ${o.hq === x.c.id ? 'selected' : ''}>${x.c.name} (${x.p.toFixed(2)}M people)</option>`).join('')}</select></label>
        </section>
        <section class="card"><h3>3. Who are you?</h3>
          <div class="trait-grid">${Object.keys(CEO_TRAITS).map(k => { const t = CEO_TRAITS[k]; return `<button class="trait ${o.trait === k ? 'on' : ''}" data-act="setTrait" data-id="${k}"><b>${t.icon} ${t.name}</b><small>${t.desc}</small></button>`; }).join('')}</div>
          <h3>4. Difficulty</h3>
          <div class="row gap wrap">${Object.keys(DIFFICULTY).map(k => { const D = DIFFICULTY[k]; return `<button class="btn ${o.difficulty === k ? 'primary' : ''}" data-act="setDiff" data-id="${k}">${D.name} · ${money(D.cash)} start</button>`; }).join('')}</div>
          <label class="check"><input type="checkbox" ${o.tutorial ? 'checked' : ''} data-in="suTut"> Show the tutorial</label>
        </section>
      </div>
      <button class="btn primary huge" data-act="startGame">🚀 Found ${esc(o.company || 'your company')} in ${ind.year}</button>
      <p class="muted small center">Tip: run <code>python3 server.py</code> to play online with friends. See README.md.</p>
    </div>`;
  },

  suggest() { const o = this.o; return this.sug && this.sug.ind === o.industry ? this.sug.v : (this.sug = { ind: o.industry, v: `${pick(LAST_NAMES)} ${INDUSTRIES[o.industry].noun}` }).v; },

  start() {
    const o = this.o;
    const company = (o.company || this.suggest()).trim().slice(0, 32);
    const ceo = (o.ceo || this.ceoSuggest || randomName()).trim().slice(0, 28);
    $('#setup').hidden = true;
    Game.newGame({ industry: o.industry, company, ceo, color: o.color, hq: o.hq, difficulty: o.difficulty, trait: o.trait, tutorial: o.tutorial });
  },
};

Object.assign(A, {
  setInd(d) { Setup.o.industry = d.id; Setup.render(); },
  setColor(d) { Setup.o.color = d.c; Setup.render(); },
  setTrait(d) { Setup.o.trait = d.id; Setup.render(); },
  setDiff(d) { Setup.o.difficulty = d.id; Setup.render(); },
  startGame() { Setup.start(); },
});
Object.assign(IN, {
  suCompany(v) { Setup.o.company = v; },
  suCeo(v) { Setup.o.ceo = v; },
  suColor(v) { Setup.o.color = v; if (!S) Setup.render(); },
  suHq(v) { Setup.o.hq = v; },
  suTut(v, d, el) { Setup.o.tutorial = el.checked; },
});

// ===== Boot =====
UI.init();
App.init();
Setup.show();
