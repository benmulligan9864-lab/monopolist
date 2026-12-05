// Cities on the map. p0 = population (millions) in 1870, p1 = population in 2000.
const CITIES = [
  { id: 'sea', name: 'Seattle',       x: 115, y: 78,  p0: 0.003, p1: 3.0 },
  { id: 'sfo', name: 'San Francisco', x: 80,  y: 262, p0: 0.15,  p1: 4.1 },
  { id: 'lax', name: 'Los Angeles',   x: 138, y: 368, p0: 0.01,  p1: 12.4 },
  { id: 'phx', name: 'Phoenix',       x: 248, y: 392, p0: 0.002, p1: 3.3 },
  { id: 'den', name: 'Denver',        x: 385, y: 262, p0: 0.005, p1: 2.4 },
  { id: 'dal', name: 'Dallas',        x: 520, y: 428, p0: 0.007, p1: 5.0 },
  { id: 'hou', name: 'Houston',       x: 562, y: 486, p0: 0.01,  p1: 4.7 },
  { id: 'msp', name: 'Minneapolis',   x: 565, y: 125, p0: 0.02,  p1: 3.0 },
  { id: 'chi', name: 'Chicago',       x: 660, y: 196, p0: 0.3,   p1: 9.0 },
  { id: 'stl', name: 'St. Louis',     x: 625, y: 286, p0: 0.31,  p1: 2.6 },
  { id: 'msy', name: 'New Orleans',   x: 640, y: 474, p0: 0.19,  p1: 1.3 },
  { id: 'atl', name: 'Atlanta',       x: 770, y: 386, p0: 0.02,  p1: 4.5 },
  { id: 'mia', name: 'Miami',         x: 872, y: 540, p0: 0.003, p1: 5.0 },
  { id: 'det', name: 'Detroit',       x: 735, y: 168, p0: 0.08,  p1: 4.4 },
  { id: 'pit', name: 'Pittsburgh',    x: 812, y: 216, p0: 0.2,   p1: 2.4 },
  { id: 'was', name: 'Washington',    x: 858, y: 262, p0: 0.15,  p1: 5.0 },
  { id: 'phl', name: 'Philadelphia',  x: 884, y: 228, p0: 0.7,   p1: 5.5 },
  { id: 'nyc', name: 'New York',      x: 908, y: 190, p0: 1.5,   p1: 18.0 },
  { id: 'bos', name: 'Boston',        x: 945, y: 140, p0: 0.35,  p1: 4.4 },
];

function cityPop(c, year) {
  const t = Math.min(1.05, Math.max(0, (year - 1870) / 130));
  return c.p0 * Math.pow(c.p1 / c.p0, t);
}

// A stylised outline of the country for the map (viewBox 0 0 1000 600)
const LAND_PATH = 'M80,40 L330,50 L570,60 L610,85 L680,112 L720,128 L760,116 L850,100 L905,78 L960,52 L985,92 L955,135 L925,172 L905,200 L885,240 L878,282 L858,322 L828,352 L818,392 L840,440 L870,500 L898,548 L882,578 L852,562 L826,500 L800,462 L760,452 L705,462 L655,488 L605,495 L568,508 L535,565 L502,545 L475,488 L425,470 L382,452 L292,442 L222,428 L152,398 L102,348 L66,282 L50,200 L58,120 Z';
