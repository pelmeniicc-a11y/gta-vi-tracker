// app/gta-vi/badges.js

const MS = name => `<img class="mg-svg" alt="" draggable="false" src="/gta-data/map/icons/${name}.svg">`;
const svg = inner => `<svg class="mg-svg" viewBox="0 0 24 24" aria-hidden="true">${inner}</svg>`;

const fish = svg(`<path d="M2 12c4-6 11-7 16-3l4-3v12l-4-3c-5 4-12 3-16-3z" fill="currentColor"/><circle cx="8" cy="11" r="1.3" fill="#fff"/>`);
const flamingo = svg(`<path d="M15 3c3 0 5 2 5 5 0 3-2 4-4 5l-2 8h-3l1-8c-3 0-5-2-5-5s2-5 5-5h3z" fill="currentColor"/><path d="M16 8l3 2M8 21h6v2H8z" fill="none" stroke="#171717" stroke-width="1.6"/>`);
const cards = svg(`<g stroke="#080808" stroke-width="1.5" fill="#ffda67">
  <rect x="3" y="6" width="12" height="16" rx="2" transform="rotate(-14 9 14)"/>
  <rect x="9" y="2" width="12" height="16" rx="2" transform="rotate(15 15 10)"/>
</g>`);
const book = svg(`<path d="M1 3Q7 2 12 6Q17 2 23 3V20Q17 19 12 22Q7 19 1 20ZM12 6V22" fill="white" stroke="black" stroke-width="1.6" stroke-linejoin="round"/>`);
const safe = svg(`<rect x="2" y="2" width="20" height="20" fill="white" stroke="black" stroke-width="1.6" rx="2"/><path d="M5 5H19V19H5ZM8 8L16 16M8 16L16 8" stroke="black" stroke-width="1.5" fill="none"/><circle cx="12" cy="12" r="3" fill="white" stroke="black" stroke-width="1.6"/>`);
const poolBall = svg(`<circle cx="12" cy="12" r="10.8" fill="white" stroke="black" stroke-width="1.4"/><circle cx="12" cy="12" r="7"/><text x="12" y="16" text-anchor="middle" fill="white" font-size="12" font-weight="900">8</text>`);
const car = svg(`<path d="M2 11L5 4Q6 3 8 3H16Q18 3 19 4L22 11V20H18V17H6V20H2Z" fill="#ffda67" stroke="black" stroke-width="1.6" stroke-linejoin="round"/><path d="M5 10L7 5H17L19 10Z"/><path d="M4 13H8M16 13H20" stroke="black" stroke-width="2"/>`);
const hoop = svg(`<path d="M4 3Q12 0 20 3V12H4ZM12 12V21M8 22H16M8 9H16L15 15H9Z" stroke="black" stroke-width="1.5" stroke-linejoin="round" fill="white"/>`);
const waink = svg(`<path d="M4 8V5h3M20 8V5h-3M4 16v3h3M20 16v3h-3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/>`);
const chest = svg(`<rect x="3" y="10" width="18" height="10" rx="2" fill="currentColor" stroke="#171717" stroke-width="1.8"/><path d="M3 10c0-4 4-6 9-6s9 2 9 6H3z" fill="#fff" stroke="#171717" stroke-width="1.8"/><rect x="10.5" y="11" width="3" height="4" fill="#ffd65c" stroke="#171717" stroke-width="1.2"/>`);
const meteor = svg(`<circle cx="15" cy="9" r="5" fill="currentColor" stroke="#171717" stroke-width="1.8"/><path d="M3 21l6-6M7 22l5-5M12 4l3-3" fill="none" stroke="#171717" stroke-width="2" stroke-linecap="round"/>`);
const trash = svg(`<path d="M6 7h12l-1 13H7z" fill="currentColor" stroke="#171717" stroke-width="1.8"/><path d="M5 7h14M9 7V4h6v3M10 11v6M14 11v6" fill="none" stroke="#171717" stroke-width="1.8" stroke-linecap="round"/>`);
const mural = svg(`<rect x="3" y="5" width="18" height="14" rx="2" fill="currentColor" stroke="#171717" stroke-width="1.8"/><circle cx="8" cy="10" r="2" fill="#ffd65c"/><path d="M4 17l5-4 4 3 3-2 4 3" fill="none" stroke="#171717" stroke-width="1.8"/>`);
const parachute = svg(`<path d="M3 11a9 9 0 0118 0H3z" fill="currentColor" stroke="#171717" stroke-width="1.8"/><path d="M3 11c3 3 6 3 9 0 3 3 6 3 9 0M12 11l3 9-3 1" fill="none" stroke="#171717" stroke-width="1.8"/>`);
const ramp = svg(`<path d="M3 19L21 7v4L7 19z" fill="currentColor" stroke="#171717" stroke-width="1.8"/><path d="M14 5l7-2-2 7" fill="none" stroke="#171717" stroke-width="2" stroke-linecap="round"/>`);
const bridge = svg(`<path d="M3 17h18M5 17c0-5 3-8 7-8s7 3 7 8M8 17v-4M16 17v-4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>`);
const plane = svg(`<path d="M12 3l2.5 7 6.5 2v2l-6.5-.5v4l2 1.5V21l-4.5-.8L7.5 21v-2l2-1.5v-4L3 14v-2l6.5-2z" fill="currentColor" stroke="#171717" stroke-width="1.5"/>`);
const coin = svg(`<circle cx="12" cy="12" r="8" fill="currentColor" stroke="#171717" stroke-width="1.8"/><path d="M12 7v10M9.5 9.5h4a1.5 1.5 0 010 3h-3a1.5 1.5 0 000 3h4" fill="none" stroke="#171717" stroke-width="1.6"/>`);
const diary = svg(`<rect x="5" y="3" width="14" height="18" rx="2" fill="currentColor" stroke="#171717" stroke-width="1.8"/><path d="M9 7h6M9 11h6M9 15h4" fill="none" stroke="#171717" stroke-width="1.6" stroke-linecap="round"/>`);
const mask = svg(`<path d="M5 5h14v7c0 5-3 8-7 10-4-2-7-5-7-10z" fill="currentColor" stroke="#171717" stroke-width="1.8"/><path d="M8 10c1-1 2-1 3 0M13 10c1-1 2-1 3 0M9 15c2 1 4 1 6 0" fill="none" stroke="#171717" stroke-width="1.6"/>`);
const gang = svg(`<path d="M12 2l9 4v7c0 5-4 8-9 9-5-1-9-4-9-9V6z" fill="currentColor" stroke="#171717" stroke-width="1.8"/><path d="M12 7v8M8 11h8" fill="none" stroke="#171717" stroke-width="2" stroke-linecap="round"/>`);
const gear = svg(`<circle cx="12" cy="12" r="3" fill="currentColor" stroke="#171717" stroke-width="1.5"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1" fill="none" stroke="#171717" stroke-width="2" stroke-linecap="round"/>`);
const heart = svg(`<path d="M12 20s-7-4.5-7-10a4 4 0 017-2.5A4 4 0 0119 10c0 5.5-7 10-7 10z" fill="currentColor" stroke="#171717" stroke-width="1.8"/>`);

const rules = [
  // WAiNK locations — cyan diamond with scanner icon
  { test: (c, t) => /waink|wa-link|wa link|wank it|landmark|curiosit|sculpture|peewee|noflusher|no flusher|billboard/.test(c + ' ' + t), shape: 'diamond', bg: '#7fe3e3', icon: waink, kind: 'waink' },

  // Fishing challenges — purple circle + fish + purple ring
  { test: (c, t) => /fishing|fish|grouper|snook|parrotfish|spadefish|tarpon|marlin|bass|trout|catfish/.test(t), shape: 'circle', bg: '#b388ff', icon: fish, ring: true, kind: 'fishing' },

  // Collectible cards — yellow card shape
  { test: (c, t) => /trading card|collectible card|playing card|cards?\b/.test(c), shape: 'card', bg: '#ffd65c', icon: cards, kind: 'cards' },

  // Flamingos
  { test: (c, t) => /flamingo/.test(t), shape: 'circle', bg: '#ffb3d1', icon: flamingo, kind: 'flamingo' },

  // Dive sites / underwater
  { test: (c, t) => /underwater|dive site|shipwreck|wreck|submarine|scuba/.test(t), shape: 'circle', bg: '#b388ff', icon: chest, kind: 'dive' },

  // Meteorites
  { test: (c, t) => /meteor/.test(t), shape: 'diamond', bg: '#ffb26b', icon: meteor, kind: 'meteor' },

  // Safes
  { test: (c, t) => /safe\b|lockbox/.test(t), shape: 'square', bg: '#9be7a6', icon: safe, kind: 'safe' },

  // Murals
  { test: (c, t) => /mural/.test(t), shape: 'square', bg: '#ffb3d1', icon: mural, kind: 'mural' },

  // Magazines / books
  { test: (c, t) => /magazine|book|comic/.test(t), shape: 'card', bg: '#bfe3ff', icon: book, kind: 'book' },

  // Kenton's treasures / doubloons — mapgenie doubloons icon
  { test: (c, t) => /doubloon|kenton|treasure|gold bar/.test(t), shape: 'circle', bg: '#ffd65c', icon: coin, kind: 'treasure' },

  // Geographies of Trash
  { test: (c, t) => /trash|armchair|bucket|cone|fridge|mattress|pallet|tire|tv\b|wheel|chair|container/.test(t), shape: 'circle', bg: '#d6d6d6', icon: trash, kind: 'trash' },

  // Illegal operations / gangs — mapgenie gang icons
  { test: (c, t) => /kingfisher|kolt|m7\b|polilla|san4san|ptt|guardia|crew|gang|illegal|stash/.test(t), shape: 'diamond', bg: '#ffd65c', icon: gang, kind: 'gang' },

  // Story / side missions — pink and purple pins
  { test: (c) => /main story|story mission|prologue/.test(c), shape: 'pin', bg: '#ff6fa5', icon: diary, kind: 'story' },
  { test: (c) => /side mission|side quest|stranger|contact|optional mission/.test(c), shape: 'pin', bg: '#b388ff', icon: mask, kind: 'side' },

  // Random encounters
  { test: (c) => /random|encounter/.test(c), shape: 'diamond', bg: '#ffd65c', icon: MS('warning'), kind: 'encounter' },

  // Safehouse / property — teal pin, mapgenie safe_house
  { test: (c, t) => /safehouse|apartment|house|home|property|residence|garage for sale|owned garage/.test(t), shape: 'pin', bg: '#4fd1c5', icon: MS('home'), kind: 'property' },

  // Stunts — mapgenie stunt_jumps icon
  { test: (c, t) => /stunt jump|stunt/.test(t), shape: 'diamond', bg: '#ffb26b', icon: ramp, kind: 'stunt' },
  { test: (c, t) => /base jump|basejump/.test(t), shape: 'diamond', bg: '#9be7a6', icon: parachute, kind: 'basejump' },
  { test: (c, t) => /knife flight|knife-flight/.test(t), shape: 'diamond', bg: '#bfe3ff', icon: plane, kind: 'knife' },
  { test: (c, t) => /under the bridge/.test(t), shape: 'circle', bg: '#bfe3ff', icon: bridge, kind: 'bridge' },

  // Activities — mapgenie activity_racing / mc_* icons
  { test: (c, t) => /race|racing|circuit|time trial|rally|derby|mudder/.test(t), shape: 'circle', bg: '#ffd65c', icon: MS('flag'), kind: 'race' },
  { test: (c, t) => /shooting range|shooting|range/.test(t), shape: 'circle', bg: '#ffb3b3', icon: MS('track_changes'), kind: 'shooting' },
  { test: (c, t) => /golf/.test(t), shape: 'circle', bg: '#9be7a6', icon: MS('golf_course'), kind: 'golf' },
  { test: (c, t) => /basketball|hoop/.test(t), shape: 'circle', bg: '#ffb26b', icon: hoop, kind: 'basketball' },
  { test: (c, t) => /pool|billiard|8-ball/.test(t), shape: 'circle', bg: '#171717', icon: poolBall, kind: 'pool' },
  { test: (c, t) => /gym|fitness|workout/.test(t), shape: 'circle', bg: '#ffb3d1', icon: MS('fitness_center'), kind: 'gym' },
  { test: (c, t) => /club|nightclub|disco/.test(t), shape: 'circle', bg: '#d9b3ff', icon: MS('nightlife'), kind: 'club' },
  { test: (c, t) => /arcade|gamepad|video game/.test(t), shape: 'circle', bg: '#c9b3ff', icon: MS('sports_esports'), kind: 'arcade' },
  { test: (c, t) => /meditation/.test(t), shape: 'circle', bg: '#c9b3ff', icon: MS('self_improvement'), kind: 'meditation' },
  { test: (c, t) => /drone/.test(t), shape: 'circle', bg: '#d6d6d6', icon: MS('flight'), kind: 'drone' },

  // Exploration
  { test: (c, t) => /exploration|point of interest|optional quest|pawn/.test(t), shape: 'diamond', bg: '#ffd65c', icon: MS('search'), kind: 'explore' },

  // Vehicles — mapgenie mod_shop / garages / pay_n_spray icons
  { test: (c, t) => /electric charger|ev charger|charging station|charger/.test(t), shape: 'square', bg: '#9be7a6', icon: MS('ev_station'), kind: 'charger' },
  { test: (c, t) => /gas station|fuel|petrol|gas\b/.test(t), shape: 'circle', bg: '#ffd65c', icon: MS('local_gas_station'), kind: 'gas' },
  { test: (c, t) => /car wash|carwash/.test(t), shape: 'circle', bg: '#9be7f2', icon: MS('local_car_wash'), kind: 'carwash' },
  { test: (c, t) => /mod shop|tuning|garage|mechanic|repair|workshop/.test(t), shape: 'circle', bg: '#c9b3ff', icon: gear, kind: 'modshop' },
  { test: (c, t) => /pay.?n.?spray|spray/.test(t), shape: 'circle', bg: '#d6d6d6', icon: MS('format_paint'), kind: 'spray' },
  { test: (c, t) => /bus stop|transit/.test(t), shape: 'circle', bg: '#bfe3ff', icon: MS('directions_bus'), kind: 'bus' },
  { test: (c, t) => /train station|train/.test(t), shape: 'circle', bg: '#bfe3ff', icon: MS('train'), kind: 'train' },
  { test: (c, t) => /ferry/.test(t), shape: 'circle', bg: '#9be7f2', icon: MS('directions_boat'), kind: 'ferry' },
  { test: (c, t) => /vehicle rental|rental/.test(t), shape: 'circle', bg: '#ffd37a', icon: MS('car_rental'), kind: 'rental' },
  { test: (c, t) => /standout vehicle|wyman|moses|randy|bonus vehicle|edition/.test(t), shape: 'circle', bg: '#c9b3ff', icon: car, kind: 'vehicle' },
  { test: (c, t) => /car\b|vehicle/.test(t), shape: 'circle', bg: '#c9b3ff', icon: car, kind: 'vehicle' },

  // Weapons — pale pink pin, mapgenie ammu_nations icon
  { test: (c, t) => /ammu|gun|weapon|rifle|pistol|smg/.test(t), shape: 'pin', bg: '#ffc6d9', icon: MS('gps_fixed'), kind: 'weapon' },

  // Style
  { test: (c, t) => /barber|haircut|salon|hair/.test(t), shape: 'circle', bg: '#ffc49b', icon: MS('content_cut'), kind: 'barber' },
  { test: (c, t) => /tattoo/.test(t), shape: 'pin', bg: '#ffb3d1', icon: heart, kind: 'tattoo' },
  { test: (c, t) => /clothing|clothes|wardrobe|outfit|shirt|sportswear|formal|thrift|swimwear/.test(t), shape: 'circle', bg: '#ffb3d1', icon: MS('checkroom'), kind: 'clothes' },
  { test: (c, t) => /footwear|shoe|sneaker/.test(t), shape: 'circle', bg: '#ffc49b', icon: MS('ice_skating'), kind: 'shoes' },
  { test: (c, t) => /electronics|headphone/.test(t), shape: 'circle', bg: '#d6d6d6', icon: MS('headphones'), kind: 'electronics' },
  { test: (c, t) => /watch/.test(t), shape: 'circle', bg: '#d6d6d6', icon: MS('watch'), kind: 'watch' },

  // Robberies / money — mapgenie banks / pawn icons
  { test: (c, t) => /bank|payday|jewel|pawn|robbery|stick-up|drop-off/.test(t), shape: 'circle', bg: '#9be7a6', icon: MS('account_balance'), kind: 'robbery' },
  { test: (c, t) => /atm|cash machine/.test(t), shape: 'circle', bg: '#bfe3ff', icon: MS('local_atm'), kind: 'atm' },

  // Food & drink — mapgenie fast_food / cafes / bar icons
  { test: (c, t) => /bar\b|cocktail|liquor|nightclub/.test(t), shape: 'circle', bg: '#d9b3ff', icon: MS('local_bar'), kind: 'bar' },
  { test: (c, t) => /cafe|coffee/.test(t), shape: 'circle', bg: '#e9dfcf', icon: MS('local_cafe'), kind: 'cafe' },
  { test: (c, t) => /fast food|burger|pizza|taco|restaurant|street food|food/.test(t), shape: 'circle', bg: '#ffd65c', icon: MS('restaurant'), kind: 'food' },
  { test: (c, t) => /convenience|grocery|store|supermarket|market/.test(t), shape: 'circle', bg: '#ffc49b', icon: MS('storefront'), kind: 'store' },

  // Health & services
  { test: (c, t) => /hospital|medical|clinic|doctor/.test(t), shape: 'square', bg: '#ffb3b3', icon: MS('local_hospital'), kind: 'hospital' },
  { test: (c, t) => /police|sheriff/.test(t), shape: 'diamond', bg: '#bfe3ff', icon: MS('local_police'), kind: 'police' },
  { test: (c, t) => /fire station|fire department/.test(t), shape: 'diamond', bg: '#ffb26b', icon: MS('local_fire_department'), kind: 'fire' },
  { test: (c, t) => /hotel|motel/.test(t), shape: 'square', bg: '#bfe3ff', icon: MS('hotel'), kind: 'hotel' },
  { test: (c, t) => /parking/.test(t), shape: 'square', bg: '#bfe3ff', icon: MS('local_parking'), kind: 'parking' },
  { test: (c, t) => /pharmacy|pill|medicine/.test(t), shape: 'square', bg: '#9be7a6', icon: MS('local_pharmacy'), kind: 'pharmacy' },
  { test: (c, t) => /marina|boat|dock|harbor/.test(t), shape: 'circle', bg: '#9be7f2', icon: MS('sailing'), kind: 'marina' },
  { test: (c, t) => /airport|plane|aircraft|flight/.test(t), shape: 'circle', bg: '#bfe3ff', icon: MS('flight'), kind: 'airport' },

  // Fallback — mapgenie default location marker
  { test: () => true, shape: 'pin', bg: '#e8dccb', icon: MS('location_on'), kind: 'default' },
];

// Prefer the recorded activity type over incidental words in a walkthrough.
const byKind = new Map(rules.map(rule => [rule.kind, rule]));
const types = {
  'Safes':'safe', 'Bus stops':'bus', 'Basketball hoops':'basketball',
  'Pool tables':'pool', 'EV chargers':'charger', 'Standout vehicles':'vehicle',
  'Bars and clubs':'bar', 'Ahol street art':'mural', 'Fishing spots':'fishing',
  'Convenience stores':'store', 'Street food and kiosks':'food',
  'Cafes and takeout':'cafe', 'Underwater discoveries':'dive',
  'Stunt jumps':'stunt', 'Gas stations':'gas', 'SCOOP containers':'trash'
};
const silhouettes = new Set(['cards','book','vehicle','basketball','pool','safe','dive','treasure','stunt','meteor','knife','basejump','trash','fishing','flamingo']);
const colors = {
  dive:'#c599fa', fishing:'#c599fa', treasure:'#ffda67', meteor:'#ffda67',
  trash:'#ffda67', flamingo:'#ff9aba', property:'#46e4c9', atm:'#8cde85',
  robbery:'#a6e2af', clothes:'#ffdad3', shoes:'#ffdad3', barber:'#ffdad3',
  weapon:'#ffdad3', tattoo:'#ffdad3', food:'#dbe9ff', cafe:'#dbe9ff',
  bar:'#dbe9ff', store:'#dbe9ff', club:'#b2c7fa', encounter:'#fff',
  bus:'#fff', charger:'#fff', gas:'#fff', stunt:'#fff', knife:'#fff', basejump:'#fff'
};

export function badgeFor(r) {
  const category = [r.category,r.subcategory].join(' ').toLowerCase();
  const label = category+' '+(r.name || '').toLowerCase();
  const type = r.cardSet ? 'cards' : types[r.subcategory];
  const hit = byKind.get(type) || rules.find(rule => rule.test(category, label));
  const shape = silhouettes.has(hit.kind) ? 'cutout' :
    ['story','side','encounter','default'].includes(hit.kind) ? 'circle' : 'square';
  return {...hit, shape, bg:colors[hit.kind] || hit.bg,
    missable:Boolean(r.latestSafeMission || r.missable || /missable/i.test(r.subcategory || ''))};
}
}
