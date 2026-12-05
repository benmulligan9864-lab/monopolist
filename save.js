// ===== Save / load (browser storage + files) =====
const Save = {
  key(slot) { return 'monopolist_save_' + slot; },

  save(slot, quiet) {
    try {
      localStorage.setItem(this.key(slot), JSON.stringify(S));
      if (!quiet) UI.toast('💾 Saved', slot === 'auto' ? 'Autosaved.' : `Saved to slot ${slot}.`, 'good');
    } catch (e) { if (!quiet) UI.toast('Save failed', e.message, 'bad'); }
  },

  info(slot) {
    try {
      const raw = localStorage.getItem(this.key(slot)); if (!raw) return null;
      const d = JSON.parse(raw);
      return { company: d.player.name, industry: d.industry, date: MONTHS[d.month] + ' ' + d.year, over: d.over };
    } catch (e) { return null; }
  },

  boot(data) {
    if (!data || !data.player || !INDUSTRIES[data.industry]) return UI.toast('Bad save', 'That save file could not be read.', 'bad');
    clearInterval(Game.timer); Online.stop();
    S = data;
    S.queue = S.queue || []; S.over = false;
    UI.lastTicker = -1;
    Game.boot(false);
    UI.toast('📂 Loaded', `${S.player.name}, ${Game.dateStr()}`, 'good');
  },

  load(slot) {
    try { const raw = localStorage.getItem(this.key(slot)); if (raw) this.boot(JSON.parse(raw)); }
    catch (e) { UI.toast('Load failed', e.message, 'bad'); }
  },

  exportFile() {
    const blob = new Blob([JSON.stringify(S)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `monopolist-${S.player.name.replace(/[^a-z0-9]+/gi, '-')}-${S.year}.json`;
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  },

  importFile(file) {
    const fr = new FileReader();
    fr.onload = () => { try { this.boot(JSON.parse(fr.result)); } catch (e) { UI.toast('Import failed', 'Not a valid save file.', 'bad'); } };
    fr.readAsText(file);
  },
};
