// ===== First-game tutorial =====
const TUTORIAL = [
  { tab: 'dash', title: 'Welcome, Tycoon! 🎩', text: 'You just founded a tiny company. Five rival companies already control this industry. Your goal: crush them, buy them, and become the biggest monopolist the world has ever seen.' },
  { tab: 'dash', title: 'Time is money ⏱️', text: 'Each month has 4 weeks. On its own, the clock moves one week every 20 real minutes, like a Minecraft day. Want to go faster? Press "Next week ▶" or "Next month ⏭" whenever you are ready. Sales, profits and big events happen at the end of each month. ⏸ (or Space) stops the clock.' },
  { tab: 'map', title: 'The Map 🗺️', text: 'Each circle is a city. Bigger = more customers. Colors show who serves it. Click a city to see the details and BUILD assets there. Faded circles have hungry customers nobody is serving!' },
  { tab: 'sales', title: 'Price & ads 📣', text: 'Set your price: cheap steals customers, expensive makes more per sale. Ads raise your brand so people pick you over rivals.' },
  { tab: 'research', title: 'Research 🔬', text: 'Research unlocks bigger, more efficient assets and makes your product better. Keep your lab busy!' },
  { tab: 'stocks', title: 'Swallow your rivals 🦈', text: 'Buy over 50% of a rival\'s stock and you take over the whole company. Going public (IPO) raises cash, but rivals can then buy YOUR stock too.' },
  { tab: 'gov', title: 'Watch the government 🏛️', text: 'Once you own more than 30% of the market, regulators start watching. Too much scrutiny means lawsuits and maybe getting broken up. Lobby, hire lawyers, or... visit the Back Room 🕶️.' },
  { tab: 'life', title: 'Your life & dynasty 🎩', text: 'You get older every year. Get married, have kids, and pass the empire on. Spend your fortune on mansions, yachts, and sports teams.' },
  { tab: 'trophies', title: 'Be the best 🏆', text: 'Everything earns trophies. Climb from Bronze to LEGEND league. Go Online to battle friends on the global leaderboard and raid their cash. Good luck!' },
];

const Tutorial = {
  i: 0, active: false,
  start() { this.i = 0; this.active = true; this.show(); },
  show() {
    const s = TUTORIAL[this.i];
    UI.tab = s.tab; UI.render();
    const el = $('#tutorial');
    el.hidden = false;
    el.innerHTML = `<small class="mono">${this.i + 1} / ${TUTORIAL.length}</small><h3>${s.title}</h3><p>${s.text}</p>
      <div class="row between"><button class="btn small ghost" data-act="tutSkip" data-norender="1">Skip tutorial</button><button class="btn primary" data-act="tutNext" data-norender="1">${this.i === TUTORIAL.length - 1 ? "Let's go!" : 'Next →'}</button></div>`;
  },
  next() { this.i++; if (this.i >= TUTORIAL.length) this.end(); else this.show(); },
  end() { this.active = false; $('#tutorial').hidden = true; UI.tab = 'dash'; UI.render(); },
};
