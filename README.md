# 🎩 MONOPOLIST

Pick an industry, build an empire, crush every rival, and climb from Bronze to **Legend** league.

## How to play

**Solo:** double-click `index.html` to open it in your browser. That's it.

**Online with friends:** one person runs the server (needs Python 3, nothing to install):

```bash
python3 server.py
```

Then everyone opens the address it prints:
- On the same computer: `http://localhost:8777`
- Friends on the same Wi-Fi: `http://<your IP>:8777` (the server prints it)

Go to the **🌐 Online** tab and hit **Connect**. Friends on other networks need the website version below.

## ⏱️ How time works
Each month has 4 weeks. The clock moves **one week every 20 real minutes** by itself (like a Minecraft day), but only while the game is open. Press **Next week ▶** or **Next month ⏭** to jump ahead whenever you want. Sales, profits and big events land at the end of each month. ⏸ or Space stops the clock.

The game autosaves every minute, every week, and whenever you close it.

## 📲 Install it as an app (phone, tablet or computer)
Open the website version (see below) and press **📲 Install** on the start screen or in the top bar. You can also use your browser menu → **Install app** / **Add to Home Screen**. It gets its own icon, opens full screen and works offline.

## 🖥️ Desktop app (Windows / Mac / Linux)
Needs [Node.js](https://nodejs.org) installed once. Then, in this folder:

```bash
npm install
```
```bash
npm start
```
`npm start` opens the game in its own window. To build a program you can share:
```bash
npm run dist
```
The finished app appears in the `dist/` folder (an `.AppImage` on Linux, an `.exe` on Windows, a `.dmg` on Mac; build on the system you want the app for).

## 🌍 Put it on the web
**Step 1: GitHub.** Put this folder in a GitHub repository.

**Step 2a: GitHub Pages (free, game only).** Repo → Settings → Pages → Deploy from branch `main`, folder `/ (root)`. Your game is live at `https://<you>.github.io/<repo>/`. Online features need step 2b too.

**Step 2b: Render (game + multiplayer).** On [render.com](https://render.com): New → Blueprint → pick the repo. It reads `render.yaml` and gives you a link like `https://monopolist.onrender.com` where everything works, multiplayer included. The free plan sleeps when nobody is playing (the first visit takes ~30 seconds to wake up) and resets the leaderboard when it restarts.

**Step 3: Connect everything to Render.** Put your Render link in `config.js` (`onlineServer: 'https://…onrender.com'`) so the GitHub Pages site and the desktop app use the same multiplayer server. When you change the game later, bump `VERSION` in `service-worker.js` so installed apps update.

## What's in the game

| | |
|---|---|
| 🏭 **11 industries** | Railroads 1870, Steel 1885, Oil 1905, Banking 1920, Real Estate 1925, Food 1955, Airlines 1965, Media 1980, Pharma 1990, Tech 2005, Energy 2015 |
| 🎨 **5 era themes** | Gilded Age (parchment), Roaring Deco (black & gold), Atomic Age (cream & teal), Neon Eighties (synthwave), Digital Age (StockForge dark). The look changes as the years pass. |
| ⏱️ **Weekly clock** | 1 week = 20 real minutes, plus Next week and Next month buttons |
| 🗺️ **Map** | 19 cities that grow over time. Build in any city and see who owns each market. |
| 🤺 **5 AI rivals** | Aggressive, Cautious, Sneaky, Innovator, Expansionist. New challengers appear when rivals die. |
| 🏗️ **Operations** | 4 asset tiers, workers, wages, morale, strikes |
| 💲 **Pricing & ads** | Price slider, era-specific ad campaigns, brand power |
| 👔 **Executives** | COO, CMO, CFO, General Counsel, CTO with skills and traits |
| 🔬 **Research tree** | 9 techs per industry |
| 🔗 **Supply chain** | Buy 3 suppliers to cut costs |
| 📈 **Stock market** | IPO, share offerings, buybacks, dividends, buy rivals' stock, hostile takeovers, and rivals buying YOU |
| 🏦 **Loans** | Credit limits and interest rates tied to the economy |
| 🏛️ **Government** | Antitrust scrutiny → investigations → lawsuits → break-ups. Lobbying and charity help. |
| 🕶️ **Back Room** | Price fixing, union busting, sabotage, rumors, poaching, bribes, cooking the books |
| 🎩 **Life & family** | Age, health, marriage, kids with traits, heirs, estate tax, mansions, yachts, sports teams, islands |
| 📰 **Newspaper** | A different paper for each era, plus a live news ticker |
| 📜 **Real history** | Panics of 1873/1893/1907, the 1929 Crash, the World Wars, the Oil Crisis, Black Monday, the Dot-com bust, 2008, the pandemic |
| 🏆 **Trophies & leagues** | Bronze → Silver → Gold → Crystal → Master → Champion → Titan → Legend, and 29 achievements |
| 🌐 **Online** | Global leaderboard, chat, raids with shields |
| 💾 **Saves** | 3 slots, constant autosave, and export/import to a file |
| 🔊 **Sound**, 🎓 **Tutorial**, 📉 **Stats** | |

## How you lose
- **Bankrupt:** out of cash and credit
- **Hostile takeover:** a rival buys control of your company
- **Dynasty ends:** you die with no children

There's no "you win" screen. Just be the best. 👑

## Files
Everything sits in one folder, so you can upload it all to GitHub in one go.
- `index.html`: open this to play
- `style.css`: all 5 era themes
- `cities.js`, `industries.js`, `event-list.js`: game data
- `config.js`: settings (online server address)
- the other `.js` files: game engine and screens
- `*.png`, `manifest.webmanifest`, `service-worker.js`: app icon, install and offline support
- `electron.js`, `package.json`: desktop app
- `server.py`, `render.yaml`: multiplayer server and Render hosting
