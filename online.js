// ===== Online multiplayer client (talks to server.py) =====
const Online = {
  timer: null, status: 'offline', board: [], online: [], chat: [], log: [],

  defaultServer() { return CONFIG.onlineServer || (location.protocol.startsWith('http') ? location.origin : 'http://localhost:8777'); },
  server() { return (S.online.server || this.defaultServer()).replace(/\/+$/, ''); },

  async post(path, body) {
    const r = await fetch(this.server() + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(data.error || ('HTTP ' + r.status));
    return data;
  },

  async connect(quiet) {
    this.status = 'connecting…'; if (!quiet) UI.render();
    try {
      const r = await this.post('/api/hello', { id: S.online.id, token: S.online.token, name: S.online.name, company: P().name, industry: S.industry, color: P().color });
      S.online.id = r.id; S.online.token = r.token; S.online.enabled = true;
      this.status = 'online';
      clearInterval(this.timer); this.timer = setInterval(() => this.sync(), 8000);
      await this.sync();
      if (!quiet) UI.toast('🌐 Connected', 'You are on the global leaderboard!', 'good');
    } catch (e) {
      this.status = 'error: ' + (e.message === 'Failed to fetch' ? 'cannot reach the server' : e.message);
      if (!quiet) UI.toast('Could not connect', this.status, 'bad');
    }
    UI.render();
  },

  stop() { clearInterval(this.timer); this.timer = null; },
  disconnect() { this.stop(); S.online.enabled = false; this.status = 'offline'; },

  defense() { return 100e3 * pl() + Math.max(0, P().cash) * 0.04 + execBonus(P(), 'legal') * 2e6 * pl(); },

  async sync() {
    if (!S || !S.online.enabled) return;
    try {
      const r = await this.post('/api/sync', {
        id: S.online.id, token: S.online.token, name: S.online.name,
        trophies: S.trophies, netWorth: playerNW(), cash: Math.max(0, P().cash), share: P().last.share,
        year: S.year, industry: S.industry, company: P().name, color: P().color, defense: this.defense(),
      });
      this.board = r.leaderboard || []; this.online = r.online || []; this.chat = r.chat || [];
      (r.inbox || []).forEach(m => this.handle(m));
      this.status = 'online';
    } catch (e) { this.status = 'error: ' + (e.message === 'Failed to fetch' ? 'cannot reach the server' : e.message); }
    if (UI.tab === 'online' && !UI.isBusy() && S && !$('#app').hidden) UI.main();
  },

  handle(m) {
    if (m.type === 'raided') {
      P().cash -= m.loot; S.stats.raidTrophies += m.trophies;
      const t = `⚔️ ${m.by} raided you and stole ${money(m.loot)}!`;
      News.add(t, 'rival'); this.log.unshift(t); UI.toast('⚔️ You were raided!', t, 'bad'); Sound.play('bad');
    } else if (m.type === 'defended') {
      S.stats.raidTrophies += m.trophies;
      const t = `🛡️ You fought off a raid by ${m.by}! (+${m.trophies} 🏆)`;
      News.add(t, 'you'); this.log.unshift(t); UI.toast('🛡️ Raid defended!', t, 'good');
    }
  },

  async raid(targetId, frac) {
    const budget = Math.max(0, P().cash * frac);
    if (budget <= 0) return UI.toast('No cash', 'You need cash to fund a raid.', 'bad');
    try {
      const r = await this.post('/api/raid', { id: S.online.id, token: S.online.token, target: targetId, budget, power: budget * (1 + execBonus(P(), 'legal') * 3) });
      spend(P(), budget);
      S.stats.raidTrophies += r.trophies;
      let t;
      if (r.won) { gain(P(), budget + r.loot); S.stats.raidsWon++; t = `⚔️ Raid on ${r.target} WON! Looted ${money(r.loot)} (+${r.trophies} 🏆)`; Sound.play('takeover'); }
      else { t = `💥 Raid on ${r.target} failed. Lost ${money(budget)} (${r.trophies} 🏆)`; Sound.play('bad'); }
      this.log.unshift(t); News.add(t, 'you'); UI.toast(r.won ? 'Victory!' : 'Defeat', t, r.won ? 'gold' : 'bad');
      S.trophies = Score.trophies();
      this.sync();
    } catch (e) { UI.toast('Raid failed', e.message, 'bad'); }
    UI.render();
  },

  async say(text) {
    try { await this.post('/api/chat', { id: S.online.id, token: S.online.token, text }); await this.sync(); }
    catch (e) { UI.toast('Chat failed', e.message, 'bad'); }
  },
};
