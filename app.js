// ===== App features: install button, offline support, save on close =====
const App = {
  prompt: null,
  isDesktop: navigator.userAgent.includes('Electron'),
  installed: window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true,

  init() {
    // offline support (only works on a real website, not when opened as a file)
    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
      navigator.serviceWorker.register('service-worker.js').catch(() => {});
    }
    window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); this.prompt = e; this.refresh(); });
    window.addEventListener('appinstalled', () => {
      this.prompt = null; this.installed = true;
      UI.toast('🎩 Installed!', 'Monopolist is now an app on this device.', 'good'); this.refresh();
    });
    // never lose progress when the window closes or the phone switches apps
    const saveNow = () => { if (S && !S.over) Save.save('auto', true); };
    document.addEventListener('visibilitychange', () => { if (document.hidden) saveNow(); });
    window.addEventListener('pagehide', saveNow);
  },

  // show the Install button when the browser allows it (or always on phones, with instructions)
  canInstall() { return !this.isDesktop && !this.installed && (this.prompt || /iphone|ipad|android/i.test(navigator.userAgent)); },

  async install() {
    if (!this.prompt) return UI.toast('📲 Install Monopolist', this.howTo());
    this.prompt.prompt();
    await this.prompt.userChoice.catch(() => {});
    this.prompt = null; this.refresh();
  },

  howTo() {
    if (/iphone|ipad/i.test(navigator.userAgent)) return 'Tap the Share button, then "Add to Home Screen".';
    return 'Open your browser menu (⋮) and choose "Install app" or "Add to Home screen".';
  },

  refresh() {
    if (S && !$('#app').hidden) UI.topbar();
    else if (!$('#setup').hidden) Setup.render();
  },
};
