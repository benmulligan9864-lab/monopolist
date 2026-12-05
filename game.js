// ===== The game loop =====
let S = null; // the whole game state (saved as JSON)

const WEEK_MS = 20 * 60 * 1000;   // one game week = 20 real minutes (like a Minecraft day)
const WEEKS_PER_MONTH = 4;

const Game = {
  timer: null, last: 0, lastSave: 0,

  dateStr() { return MONTHS[S.month] + ' ' + S.year; },
  weekStr() { return `Week ${S.week + 1} · ${this.dateStr()}`; },

  newGame(o) {
    const ind = INDUSTRIES[o.industry];
    S = {
      v: 1, industry: o.industry, difficulty: o.difficulty,
      year: ind.year, month: 0, week: 0, weekMs: 0, monthIndex: 0, paused: false, priceLevel: 1, nextRid: 0,
      market: { size: 2.5e6 / ind.P0 },
      economy: { phase: 'stable', months: 0, mult: 1, stockMult: 1, inflation: 0.02, interest: 0.05, lock: 0, inflBoost: 0 },
      gov: { scrutiny: 0, lobby: 0, cool: 0 }, fx: { priceFix: 0, unionBust: 0, cookBooks: 0 },
      flags: { antitrust: ind.year >= 1890 },
      ceo: { name: o.ceo, age: 30, trait: o.trait, health: 100, happiness: 60, reputation: 50, wealth: 50e3 * 1, salary: 'normal', items: {}, spouse: null, children: [], generation: 1, founder: o.ceo },
      news: [], queue: [], achievements: {}, candidates: [], trophies: 0, best: 0, over: false,
      stats: { takeovers: 0, dirty: 0, raidsWon: 0, raidTrophies: 0, survivedDepression: false, scandals: 0, breakups: 0 },
      hist: { dates: [] }, cityStats: {},
      taxOn: ind.year >= 1913,
      online: { enabled: false, id: null, token: null, name: o.online || o.ceo, server: '' },
      settings: { muted: false }, lastEra: eraFor(ind.year), tutorialWanted: o.tutorial !== false,
    };
    S.player = newCompany({ id: 'p', name: o.company, color: o.color, isPlayer: true, cash: DIFF().cash, hq: o.hq });
    assetArr(S.player, o.hq)[0] = 1;
    S.rivals = Rivals.create();
    Staff.refresh(true);
    Market.simulate();
    allCos().forEach(c => { c.profitAvg = c.last.rev * 0.3; c.sharePrice = valuation(c) / c.shares; });
    News.add(`🎩 ${o.ceo} founds ${o.company} in ${cityName(o.hq)}. The ${ind.name.toLowerCase()} barons laugh. They won't be laughing for long.`, 'you');
    this.boot(true);
  },

  boot(isNew) {
    $('#setup').hidden = true; $('#app').hidden = false;
    UI.tab = 'dash'; UI.selCity = S.player.hq || null;
    UI.render();
    this.start();
    if (S.online.enabled) Online.connect(true);
    if (isNew && S.tutorialWanted !== false) Tutorial.start();
  },

  start() {
    clearInterval(this.timer);
    S.week = S.week || 0; S.weekMs = S.weekMs || 0;
    this.last = performance.now(); this.lastSave = this.last;
    this.timer = setInterval(() => this.loop(), 250);
  },

  // The clock: runs while the game is open and not paused
  loop() {
    const now = performance.now(), dt = Math.min(now - this.last, WEEK_MS); this.last = now;
    if (!S || S.over) return;
    if (now - this.lastSave > 60e3) { this.lastSave = now; Save.save('auto', true); }
    if (!UI.modalOpen() && S.queue.length) { UI.showQueued(); return; }
    if (S.paused || UI.modalOpen() || Tutorial.active) { UI.progress(); return; }
    S.weekMs += dt;
    if (S.weekMs >= WEEK_MS) this.advance(1);
    UI.progress();
  },

  // Jump ahead n weeks (the "Next week" / "Next month" buttons use this too)
  advance(n) {
    for (let i = 0; i < n && !S.over; i++) {
      S.weekMs = 0;
      Research.tick();
      S.week++;
      if (S.week >= WEEKS_PER_MONTH) { S.week = 0; this.tick(); }
      if (S.queue.length) break; // stop and show the popup
    }
    Save.save('auto', true);
    UI.render(true);
  },
  nextWeek() { if (!UI.modalOpen()) { this.advance(1); Sound.play('click'); } },
  nextMonth() { if (!UI.modalOpen()) { this.advance(WEEKS_PER_MONTH - S.week); Sound.play('whistle'); } },

  // One full month of business: sales, money, rivals, government, life, events
  tick() {
    S.month++; S.monthIndex++;
    const newYear = S.month > 11;
    if (newYear) { S.month = 0; S.year++; }

    Market.economyTick();
    Rivals.tick();
    Market.simulate();
    allCos().forEach(c => monthlyFinance(c));
    Gov.tick();
    Life.tick();
    if (newYear) Rivals.yearly();
    allCos().forEach(c => Stocks.updatePrice(c));
    Events.tick();
    Rivals.maybeSpawn();
    this.checkDanger();
    this.recordHistory();

    const era = eraFor(S.year);
    if (era !== S.lastEra) {
      S.lastEra = era;
      News.add(`✨ A new era begins: the ${ERAS[era].name}!`, 'econ');
      UI.toast('✨ New era!', `Welcome to the ${ERAS[era].name}.`, 'gold'); Sound.play('whistle');
    }
    Ach.check();
    S.trophies = Score.trophies();
    S.best = Math.max(S.best || 0, S.trophies);
  },

  checkDanger() {
    const c = P();
    if (c.cash < 0) {
      const need = -c.cash + 50e3 * pl();
      if (creditLimit(c) >= need) {
        c.loans.push({ amount: need, rate: loanRate(c) + 0.04 }); c.cash += need;
        News.add(`🏦 Out of cash! The bank gave ${c.name} an emergency loan of ${money(need)} at a nasty rate.`, 'you');
        UI.toast('🏦 Emergency loan', `You ran out of cash. The bank lent you ${money(need)} at a high rate.`, 'bad');
      } else {
        this.over('bankrupt', 'BANKRUPT', `${c.name} ran out of money and credit. The creditors take everything.`);
        return;
      }
    }
    liveRivals().forEach(r => {
      if (r.stakeInPlayer > 0.5 || (r.stakeInPlayer > c.founderStake && r.stakeInPlayer > 0.3)) {
        this.over('ousted', 'HOSTILE TAKEOVER', `${r.name} bought control of your company and the board voted you out.`);
      }
    });
  },

  recordHistory() {
    S.hist.dates.push(this.dateStr());
    [S.player].concat(S.rivals).forEach(c => {
      const h = c.hist;
      h.share.push(c.alive ? c.last.share : null);
      h.rev.push(c.alive ? c.last.rev : null);
      h.profit.push(c.alive ? c.last.profit : null);
      h.price.push(c.alive ? c.sharePrice : null);
      h.nw.push(c.alive ? (c.isPlayer ? playerNW() : marketCap(c)) : null);
    });
    if (S.hist.dates.length > 600) {
      S.hist.dates.shift();
      [S.player].concat(S.rivals).forEach(c => { for (const k in c.hist) c.hist[k].shift(); });
    }
  },

  over(kind, title, text) {
    if (S.over) return;
    S.over = true;
    S.trophies = Score.trophies();
    Online.sync();
    UI.gameOver(kind, title, text);
    Sound.play(kind === 'sold' ? 'achieve' : 'bad');
  },
};
