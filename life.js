// ===== Your character: wealth, lifestyle, family and heirs =====
const SALARY = { modest: 1.5e3, normal: 4e3, lavish: 20e3 };

function itemName(it) { return it.id === 'vehicle' ? ERAS[eraFor(S.year)].vehicle[0] : it.name; }
function itemIcon(it) { return it.id === 'vehicle' ? ERAS[eraFor(S.year)].vehicle[1] : it.icon; }
function childAge(k) { return S.year - k.born; }

const Life = {
  salary() { return SALARY[S.ceo.salary] * pl(); },

  tick() {
    const c = S.ceo;
    const sal = this.salary();
    spend(P(), sal);
    c.wealth += sal * (S.taxOn ? 0.75 : 1);
    // lifestyle upkeep
    const upkeep = LIFESTYLE.reduce((s, it) => s + (c.items[it.id] ? it.cost * pl() * 0.004 : 0), 0);
    c.wealth -= upkeep;
    // happiness
    let hp = 45 + LIFESTYLE.reduce((s, it) => s + (c.items[it.id] ? it.happy : 0), 0) + (c.spouse ? 10 : 0) + c.children.length * 3;
    if (c.wealth < 0) hp -= 25;
    c.happiness += (clamp(hp, 0, 100) - c.happiness) * 0.1;
    // reputation drifts back toward normal
    c.reputation += (50 - c.reputation) * 0.008;
    if (P().execs.some(e => e.trait === 'Honest')) addRep(0.1);
    if (hasTrait('charismatic')) addRep(0.05);
    if (c.salary === 'lavish' && P().last.profit < 0) addRep(-0.3);
    if (S.month === 0) this.yearly();
  },

  yearly() {
    const c = S.ceo;
    c.age++;
    c.health = clamp(100 - Math.max(0, c.age - 45) * 2.2 + (hasTrait('hardy') ? 15 : 0) + (c.healthBonus || 0) * 3, 1, 100);
    // romance & children
    if (!c.spouse && c.age < 55 && chance(0.25)) S.queue.push({ id: '__marry', ctx: { name: randomName() } });
    if (c.spouse && c.age < 52 && c.children.length < 5 && chance(0.3)) {
      const last = c.name.split(' ').slice(-1)[0];
      const k = { name: pick(FIRST_NAMES), born: S.year, trait: pick(Object.keys(CEO_TRAITS)), last };
      c.children.push(k);
      News.add(`👶 ${c.name} welcomes a new child: ${k.name}! (${CEO_TRAITS[k.trait].name})`, 'life');
      UI.toast('👶 A child is born!', `${k.name} joins the family.`, 'good');
    }
    // mortality
    if (c.age >= 60) {
      let p = Math.pow((c.age - 58) / 40, 2) * 0.6;
      if (hasTrait('hardy')) p *= 0.5;
      p *= 1 - (c.healthBonus || 0) * 0.05;
      if (chance(p)) this.succession('death');
    }
  },

  buy(id) {
    const it = LIFESTYLE.find(x => x.id === id); if (!it || S.ceo.items[id]) return;
    const cost = it.cost * pl();
    if (S.ceo.wealth < cost) return UI.toast('Not enough personal money', `You need ${money(cost)} of your own cash. Pay yourself a dividend or a bigger salary.`, 'bad');
    S.ceo.wealth -= cost; S.ceo.items[id] = S.year; addRep(it.rep);
    News.add(`${itemIcon(it)} ${S.ceo.name} buys a ${itemName(it)} for ${money(cost)}.`, 'life');
    Sound.play('cash');
  },

  marry(ctx, yes) {
    if (yes) {
      const cost = 50e3 * pl();
      S.ceo.wealth -= cost; S.ceo.spouse = { name: ctx.name, year: S.year }; S.ceo.happiness += 15;
      News.add(`💍 ${S.ceo.name} marries ${ctx.name} in a lavish ${money(cost)} wedding.`, 'life');
      return 'Congratulations! A grand wedding.';
    }
    return 'You stayed focused on the business.';
  },

  adults() { return S.ceo.children.filter(k => childAge(k) >= 18); },

  retire() {
    if (S.ceo.age < 55) return UI.toast('Too young', 'You can retire at 55.', 'bad');
    if (!this.adults().length) return UI.toast('No heir', 'You need an adult child to hand the company to.', 'bad');
    this.succession('retire');
  },

  succession(reason) {
    if (!this.adults().length) {
      if (S.ceo.children.length) {
        // a young child inherits with a regent running things
        const k = S.ceo.children.slice().sort((a, b) => a.born - b.born)[0];
        k.born = Math.min(k.born, S.year - 18);
        News.add(`👑 ${S.ceo.name} has died. Until ${k.name} comes of age, a trusted regent will run things.`, 'life');
      } else {
        Game.over('dynasty', 'The Dynasty Ends', `${S.ceo.name} died at ${S.ceo.age} with no heir. The empire is sold off at auction.`);
        return;
      }
    }
    S.queue.unshift({ id: '__heir', ctx: { reason } });
    Sound.play('alert');
  },

  chooseHeir(i, reason) {
    const k = this.adults()[i]; if (!k) return;
    const c = S.ceo, old = c.name;
    const tax = reason === 'death' && S.year >= 1916 ? 0.35 : 0.1;
    c.wealth *= 1 - tax;
    c.name = `${k.name} ${k.last || old.split(' ').slice(-1)[0]}`;
    c.age = childAge(k); c.trait = k.trait;
    c.children = []; c.spouse = null; c.generation++;
    c.health = 100; c.happiness = 60; c.healthBonus = 0;
    c.reputation = c.reputation * 0.5 + 25;
    News.add(`👑 ${reason === 'death' ? old + ' has died.' : old + ' retires.'} ${c.name} (${CEO_TRAITS[c.trait].name}) takes over as generation ${c.generation} of the dynasty.`, 'life');
    UI.toast('👑 New CEO', `${c.name} now runs the empire.`, 'gold');
  },
};
