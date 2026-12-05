// ===== Industries you can monopolise =====
// P0 = base price per unit, e = price elasticity (how much customers care about price), trend = yearly market growth
const INDUSTRIES = {
  railroad: { id: 'railroad', name: 'Railroads', icon: '🚂', year: 1870, P0: 12, unit: 'freight loads', e: 1.3, trend: 0.04, noun: 'Railway',
    desc: 'Lay track across a young nation and become the king of the iron horse.',
    assets: ['Branch Line', 'Main Line', 'Rail Hub', 'Transcontinental Trunk'], aicons: ['🛤️', '🚂', '🏗️', '🌎'],
    techs: ['Steel Rails', 'Standard Gauge', 'Pullman Sleeper Cars', 'Steam Superheaters', 'Air Brakes', 'Refrigerated Cars', 'Automatic Signals', 'Diesel Locomotives', 'High-Speed Rail'],
    suppliers: ['Coal Mine', 'Steel Mill', 'Locomotive Works'], sicons: ['⛏️', '🏭', '🔧'],
    rivals: ['Vandermeer Central', 'Goldline Pacific', 'Iron Horse & Co.', 'Great Prairie Rail', 'Atlantic Express'] },
  steel: { id: 'steel', name: 'Steel', icon: '🏭', year: 1885, P0: 30, unit: 'tons of steel', e: 1.2, trend: 0.035, noun: 'Steel',
    desc: 'Forge the beams that build skyscrapers, bridges and battleships.',
    assets: ['Forge', 'Bessemer Mill', 'Open-Hearth Works', 'Integrated Steel Plant'], aicons: ['🔥', '🏭', '🌋', '🏙️'],
    techs: ['Bessemer Process', 'Coke Ovens', 'Quality Assay Lab', 'Open-Hearth Furnace', 'Ore Freighters', 'Alloy Steel', 'Continuous Rolling', 'Basic Oxygen Furnace', 'Stainless Steel'],
    suppliers: ['Iron Ore Mine', 'Coke Plant', 'Ore Shipping Line'], sicons: ['⛏️', '🔥', '🚢'],
    rivals: ['Keystone Steel', 'Carver Iron Works', 'Monongahela Forge', 'Great Lakes Steel Co.', 'Ironclad Mills'] },
  oil: { id: 'oil', name: 'Oil', icon: '🛢️', year: 1905, P0: 8, unit: 'barrels', e: 1.1, trend: 0.045, noun: 'Petroleum',
    desc: 'Black gold powers the new century. Drill it, refine it, own it.',
    assets: ['Oil Well', 'Oil Field', 'Refinery', 'Petro Complex'], aicons: ['🛢️', '⛽', '🏭', '🌐'],
    techs: ['Rotary Drilling', 'Pipelines', 'Cracking Process', 'Thermal Cracking', 'Tanker Fleet', 'High-Octane Gasoline', 'Seismic Surveys', 'Catalytic Cracking', 'Synthetic Fuels'],
    suppliers: ['Pipeline Network', 'Tanker Fleet', 'Gas Station Chain'], sicons: ['🔩', '🚢', '⛽'],
    rivals: ['Lone Star Petroleum', 'Black Gold Oil', 'Gulf Coast Crude', 'Prairie Fire Oil', 'Northern Star Oil'] },
  banking: { id: 'banking', name: 'Banking', icon: '🏦', year: 1920, P0: 50, unit: 'accounts', e: 1.5, trend: 0.035, noun: 'Bank',
    desc: 'Money makes money. Control the vaults and you control everyone.',
    assets: ['Branch', 'Regional Bank', 'Trust Company', 'Financial Center'], aicons: ['🏦', '🏛️', '💼', '🏙️'],
    techs: ['Telegraph Wires', 'Adding Machines', 'Savings Accounts', 'Holding Companies', 'Mainframe Ledgers', 'Credit Cards', 'ATMs', 'Electronic Trading', 'Online Banking'],
    suppliers: ['Printing House', 'Armored Car Co.', 'Credit Bureau'], sicons: ['🖨️', '🚚', '📇'],
    rivals: ['First Granite Bank', 'Bulwark Trust', 'Merchants & Mariners', 'Columbia Savings', 'Sterling National'] },
  realestate: { id: 'realestate', name: 'Real Estate', icon: '🏢', year: 1925, P0: 400, unit: 'leases', e: 1.3, trend: 0.04, noun: 'Realty',
    desc: 'They are not making any more land. Buy it all and collect the rent.',
    assets: ['Rowhouses', 'Apartment Block', 'Office Tower', 'Skyscraper'], aicons: ['🏘️', '🏢', '🏬', '🏙️'],
    techs: ['Steel Frame Construction', 'Prefab Materials', 'Elevators', 'Reinforced Concrete', 'Property Managers', 'Air Conditioning', 'Zoning Lawyers', 'Glass Curtain Walls', 'Smart Buildings'],
    suppliers: ['Lumber Yard', 'Cement Works', 'Construction Crew'], sicons: ['🪵', '🧱', '👷'],
    rivals: ['Empire Holdings', 'Brick & Beam', 'Skyline Estates', 'Cornerstone Realty', 'Grandview Properties'] },
  food: { id: 'food', name: 'Food & Restaurants', icon: '🍔', year: 1955, P0: 2, unit: 'meals', e: 1.8, trend: 0.04, noun: 'Foods',
    desc: 'Fast food is the future. Put your burger on every corner.',
    assets: ['Burger Stand', 'Drive-In', 'Franchise District', 'Mega Kitchen'], aicons: ['🍔', '🚗', '🏪', '🏭'],
    techs: ['Assembly-Line Kitchen', 'Frozen Patties', 'Secret Sauce', 'Franchising', 'Factory Farms', "Kids' Meals", 'Drive-Thru Windows', 'Central Commissaries', 'Plant-Based Menu'],
    suppliers: ['Cattle Ranch', 'Potato Farm', 'Delivery Trucks'], sicons: ['🐄', '🥔', '🚚'],
    rivals: ['Big Bun Burgers', 'Golden Fry', "Chick'n Shack", 'Patty King', "Mama Rosa's Pizza"] },
  airlines: { id: 'airlines', name: 'Airlines', icon: '✈️', year: 1965, P0: 120, unit: 'seats', e: 1.6, trend: 0.05, noun: 'Airways',
    desc: 'The jet age is here. Rule the skies, coast to coast.',
    assets: ['Commuter Plane', 'Jet Airliner', 'Airport Terminal', 'Global Hub'], aicons: ['🛩️', '✈️', '🛫', '🌍'],
    techs: ['Jet Engines', 'Fuel Hedging', 'In-Flight Meals', 'Hub-and-Spoke', 'Computer Reservations', 'Frequent Flyer Miles', 'Jumbo Jets', 'Wide-Body Fleet', 'Supersonic Jets'],
    suppliers: ['Jet Fuel Depot', 'Aircraft Maintenance', 'Catering Kitchen'], sicons: ['⛽', '🔧', '🍱'],
    rivals: ['SkyKing Airways', 'Transcon Air', 'Bluebird Airlines', 'Polar Jet', 'Sunward Air'] },
  media: { id: 'media', name: 'Media', icon: '📺', year: 1980, P0: 15, unit: 'subscriptions', e: 1.4, trend: 0.04, noun: 'Media',
    desc: 'Whoever owns the screens owns the story. Make it yours.',
    assets: ['Local Station', 'Cable Channel', 'TV Network', 'Media Conglomerate'], aicons: ['📻', '📺', '📡', '🎬'],
    techs: ['Satellite Uplink', 'Syndication', 'Prime-Time Dramas', 'Cable Networks', 'Digital Editing', 'Reality TV', 'Streaming Servers', 'Global Streaming', 'AI Recommendations'],
    suppliers: ['Film Studio', 'Ad Agency', 'Satellite Company'], sicons: ['🎥', '📢', '🛰️'],
    rivals: ['Starburst Broadcasting', 'Channel Nine Media', 'Echo Networks', 'Pinnacle Pictures', 'Wavelength TV'] },
  pharma: { id: 'pharma', name: 'Pharma', icon: '💊', year: 1990, P0: 60, unit: 'prescriptions', e: 0.9, trend: 0.05, noun: 'Pharma',
    desc: 'Everyone gets sick eventually. Own the cure.',
    assets: ['Pharmacy', 'Research Lab', 'Drug Factory', 'Biotech Campus'], aicons: ['💊', '🧪', '🏭', '🧬'],
    techs: ['Clinical Trials', 'Generic Production', 'Blockbuster Drug', 'Genomics', 'Automated Labs', 'Vaccine Platform', 'Global Distribution', 'Gene Therapy', 'Cure Breakthrough'],
    suppliers: ['Chemical Plant', 'Lab Equipment Co.', 'Pharmacy Chain'], sicons: ['⚗️', '🔬', '🏪'],
    rivals: ['Vitalis Pharma', 'Helix Biotech', 'Meridian Health', 'Apex Remedies', 'NovaCure Labs'] },
  tech: { id: 'tech', name: 'Tech', icon: '💻', year: 2005, P0: 10, unit: 'subscriptions', e: 1.7, trend: 0.07, noun: 'Tech',
    desc: 'Code eats the world. Build the platform everyone is stuck on.',
    assets: ['Startup Garage', 'Dev Office', 'Data Center', 'Mega Campus'], aicons: ['🏠', '💻', '🗄️', '🌐'],
    techs: ['Cloud Hosting', 'Open Source', 'Smartphone App', 'Big Data', 'Automation', 'Social Features', 'Global CDN', 'AI Models', 'Quantum Computing'],
    suppliers: ['Chip Foundry', 'Server Factory', 'Undersea Cables'], sicons: ['🔌', '🖥️', '🌊'],
    rivals: ['Byteforge', 'Nimbus Systems', 'Pixelwave', 'Quantix Labs', 'Orbit Software'] },
  energy: { id: 'energy', name: 'Energy', icon: '⚡', year: 2015, P0: 25, unit: 'megawatt-hours', e: 0.8, trend: 0.04, noun: 'Power',
    desc: 'Keep the lights on and the whole country pays you every month.',
    assets: ['Solar Farm', 'Wind Farm', 'Power Plant', 'Smart Grid Hub'], aicons: ['☀️', '🌬️', '🏭', '⚡'],
    techs: ['Better Turbines', 'Bulk Panels', 'Battery Storage', 'Grid Interconnect', 'Predictive Maintenance', 'Green Certification', 'Offshore Wind', 'Smart Grid', 'Fusion Reactor'],
    suppliers: ['Panel Factory', 'Battery Plant', 'Transmission Lines'], sicons: ['🔆', '🔋', '🗼'],
    rivals: ['Voltaire Power', 'SunSpire Energy', 'Gridline Utilities', 'Tempest Wind', 'Atomix Energy'] },
};
const INDUSTRY_LIST = Object.keys(INDUSTRIES);

// ===== Asset tiers (shared by all industries; names come from the industry) =====
// cap = capacity in "tier-1 units", upkeep per month, workers needed
const TIERS = [
  { cost: 150e3,  cap: 1,   upkeep: 700,   workers: 5 },
  { cost: 600e3,  cap: 4.6, upkeep: 2600,  workers: 16 },
  { cost: 2.25e6, cap: 18,  upkeep: 9000,  workers: 55 },
  { cost: 7.5e6,  cap: 62,  upkeep: 28000, workers: 170 },
];

// ===== Research tree (9 techs per industry; names from industry.techs) =====
const TECH_TYPES = ['t2', 'eff1', 'q1', 't3', 'eff2', 'q2', 'cap', 't4', 'bt'];
const TECH_REQ = [[], [], [], [0], [1], [2], [3], [3, 6], [4, 5, 7]];
const TECH_COSTS = [250e3, 200e3, 200e3, 1e6, 800e3, 800e3, 1.5e6, 4e6, 10e6];
const TECH_MONTHS = [6, 4, 5, 10, 8, 8, 10, 14, 20];
const TECH_DESC = {
  t2: 'Unlocks tier-2 assets', t3: 'Unlocks tier-3 assets', t4: 'Unlocks tier-4 assets',
  eff1: 'Production costs −10%', eff2: 'Production costs −12%',
  q1: 'Product quality +15%', q2: 'Product quality +20%',
  cap: 'All capacity +15%', bt: 'Quality +30% and whole market +10%',
};

// ===== Supply chain =====
const SUPPLIER_STATS = [
  { cost: 400e3, cut: 0.06 },
  { cost: 1.2e6, cut: 0.08 },
  { cost: 3e6,   cut: 0.10 },
];

// ===== Eras & themes =====
const ERAS = {
  gilded: { name: 'Gilded Age', paper: 'The Daily Ledger', vehicle: ['Private Railcar', '🚃'] },
  deco:   { name: 'Roaring Deco', paper: 'The Evening Courier', vehicle: ['Luxury Motorcar', '🚗'] },
  atomic: { name: 'Atomic Age', paper: 'The Atomic Gazette', vehicle: ['Private Plane', '🛩️'] },
  neon:   { name: 'Neon Eighties', paper: 'Business Beat Weekly', vehicle: ['Helicopter', '🚁'] },
  modern: { name: 'Digital Age', paper: 'MarketPulse Live', vehicle: ['Private Jet', '✈️'] },
};
function eraFor(y) { return y >= 2000 ? 'modern' : y >= 1980 ? 'neon' : y >= 1946 ? 'atomic' : y >= 1915 ? 'deco' : 'gilded'; }

// ===== Marketing campaigns per era =====
const MKT_STATS = [
  { cost: 25e3,  boost: 0.06 },
  { cost: 100e3, boost: 0.15 },
  { cost: 400e3, boost: 0.35 },
];
const MARKETING = {
  gilded: [['Newspaper Ads', '📰'], ['Posters & Handbills', '📜'], ['Traveling Exhibition', '🎪']],
  deco:   [['Radio Spots', '📻'], ['Magazine Spreads', '📖'], ['Neon Billboards', '💡']],
  atomic: [['Highway Billboards', '🪧'], ['Catchy Jingle', '🎶'], ['TV Commercials', '📺']],
  neon:   [['Cable TV Blitz', '📺'], ['Celebrity Endorsement', '🌟'], ['Mall Promotions', '🛍️']],
  modern: [['Social Media Ads', '📱'], ['Influencer Deals', '🤳'], ['Big Game Ad', '🏈']],
};

// ===== Lifestyle shop =====
const LIFESTYLE = [
  { id: 'mansion',    name: 'Mansion',            icon: '🏰', cost: 800e3, rep: 4,  happy: 12 },
  { id: 'vehicle',    name: null,                 icon: null, cost: 2e6,   rep: 2,  happy: 10 },
  { id: 'yacht',      name: 'Yacht',              icon: '🛥️', cost: 4e6,   rep: 3,  happy: 12 },
  { id: 'art',        name: 'Art Collection',     icon: '🖼️', cost: 6e6,   rep: 6,  happy: 8 },
  { id: 'foundation', name: 'Charity Foundation', icon: '🎗️', cost: 15e6,  rep: 20, happy: 8 },
  { id: 'team',       name: 'Sports Team',        icon: '🏟️', cost: 40e6,  rep: 12, happy: 15 },
  { id: 'island',     name: 'Private Island',     icon: '🏝️', cost: 120e6, rep: 2,  happy: 25 },
];

// ===== AI rival personalities =====
const PERSONALITIES = {
  aggressive:   { name: 'Aggressive',   icon: '🔥', desc: 'Undercuts your prices, expands fast and buys up your stock.', price: 0.9,  expand: 0.18, buffer: 1.1, mkt: 0.04, innov: 0.15 },
  cautious:     { name: 'Cautious',     icon: '🛡️', desc: 'Hoards cash and keeps prices high. Slow, but very hard to kill.', price: 1.06, expand: 0.05, buffer: 2.5, mkt: 0.03, innov: 0.15 },
  sneaky:       { name: 'Sneaky',       icon: '🐍', desc: 'Plays dirty: sabotage, rumors, and poaching your executives.', price: 0.98, expand: 0.09, buffer: 1.5, mkt: 0.05, innov: 0.15 },
  innovator:    { name: 'Innovator',    icon: '💡', desc: 'Pours money into research to make a better product.', price: 1.04, expand: 0.08, buffer: 1.6, mkt: 0.04, innov: 0.4 },
  expansionist: { name: 'Expansionist', icon: '🗺️', desc: 'Plants a flag in every city and loves advertising.', price: 1.0,  expand: 0.14, buffer: 1.3, mkt: 0.1,  innov: 0.15 },
};
const RIVAL_COLORS = ['#ef476f', '#ffd166', '#4ea8de', '#9b5de5', '#f78c6b', '#06d6a0', '#e76f51', '#b5179e'];
const PLAYER_COLORS = ['#20d99a', '#4cc9f0', '#f72585', '#ff9f1c', '#a3e635', '#e9c46a', '#c77dff', '#f1faee'];
const STARTUP_PREFIX = ['Nova', 'Apex', 'Summit', 'Pioneer', 'Frontier', 'Liberty', 'Vanguard', 'Zenith', 'Crown', 'Eagle', 'Beacon', 'Keystone'];
const REGIONS = ['Northern', 'Southern', 'Eastern', 'Western', 'Pacific', 'Atlantic', 'Central', 'Midland'];

// ===== Executives =====
const EXEC_ROLES = {
  coo:   { title: 'Chief Operating Officer', short: 'COO',   icon: '⚙️', desc: 'Cuts production costs (up to −15%)' },
  cmo:   { title: 'Chief Marketing Officer', short: 'CMO',   icon: '📣', desc: 'Makes customers prefer you (up to +15%)' },
  cfo:   { title: 'Chief Financial Officer', short: 'CFO',   icon: '💹', desc: 'Cheaper loans and a higher stock value' },
  legal: { title: 'General Counsel',         short: 'Legal', icon: '⚖️', desc: 'Calms regulators and blocks rival dirty tricks' },
  cto:   { title: 'Chief Technology Officer', short: 'CTO',  icon: '🔬', desc: 'Speeds up research (up to +45%)' },
};
const EXEC_TRAITS = {
  Honest:   'Slowly improves your reputation',
  Ruthless: 'Dirty tricks are 25% less likely to backfire',
  Loyal:    'Cannot be poached by rivals',
  Genius:   'Skill bonus ×1.3',
  Greedy:   'Wants 30% more pay',
};

// ===== CEO traits (founder and heirs) =====
const CEO_TRAITS = {
  shrewd:      { name: 'Shrewd',      icon: '🧮', desc: 'Production costs −5%' },
  charismatic: { name: 'Charismatic', icon: '😎', desc: 'Customers like you more (+8% demand), reputation rises faster' },
  visionary:   { name: 'Visionary',   icon: '🔭', desc: 'Research 30% faster' },
  ruthless:    { name: 'Ruthless',    icon: '🗡️', desc: 'Dirty tricks are 30% less likely to backfire' },
  prudent:     { name: 'Prudent',     icon: '🏦', desc: 'Loans cost 1.5% less interest' },
  hardy:       { name: 'Hardy',       icon: '💪', desc: 'Lives a lot longer' },
};

const DIFFICULTY = {
  easy:   { name: 'Easy',   cash: 2e6,  rivalCash: 0.7e6, strict: 0.7,  rivalAgg: 0.75 },
  normal: { name: 'Normal', cash: 1e6,  rivalCash: 1e6,   strict: 1,    rivalAgg: 1 },
  hard:   { name: 'Hard',   cash: 0.5e6, rivalCash: 1.5e6, strict: 1.35, rivalAgg: 1.3 },
};

const FIRST_NAMES = ['Ada', 'August', 'Beatrice', 'Cornelius', 'Clara', 'Edmund', 'Eleanor', 'Felix', 'Grace', 'Harold', 'Iris', 'Jasper', 'June', 'Leopold', 'Lillian', 'Mabel', 'Milo', 'Nora', 'Oscar', 'Opal', 'Percy', 'Ruby', 'Silas', 'Stella', 'Theo', 'Vera', 'Walter', 'Winnie', 'Alex', 'Jordan', 'Morgan', 'Riley', 'Sam', 'Quinn', 'Avery', 'Rowan'];
const LAST_NAMES = ['Ashford', 'Blackwood', 'Carrington', 'Delacroix', 'Ellsworth', 'Fairbanks', 'Grayson', 'Hargrove', 'Ironside', 'Kingsley', 'Lockhart', 'Montague', 'Northcott', 'Pemberton', 'Quill', 'Rothwell', 'Sterling', 'Thornbury', 'Vance', 'Whitmore'];
