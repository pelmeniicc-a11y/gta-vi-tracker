export const WORLD_SEED = "-764520313751052375" as const;
export const WORLD_EDITION = "Java" as const;
export const WORLD_VERSION = "26.2" as const;
export const SEEDLANDER_URL =
  "https://www.seedlander.com/map?map_seed=-764520313751052375&edition=java&version=26.2&x=1071&z=492&zoom=17&dim=0";
export const SEEDSGG_URL =
  "https://www.seeds.gg/26-2-java/-764520313751052375";
export const SEEDSGG_FINDERS = {
  amethyst_geode: "https://www.seeds.gg/amethyst-geode-finder",
  dungeon: "https://www.seeds.gg/dungeon-finder",
  fossil: "https://www.seeds.gg/fossil-finder",
  ravine: "https://www.seeds.gg/ravine-finder",
  fossil_nether: "https://www.seeds.gg/nether-fossil-finder",
} as const;
export const VERIFIED_ON = "2026-09-01";

export type Dimension = "overworld" | "nether" | "end";
export type Coordinate = readonly [number, number];

export type StructureCategory = {
  id: string;
  name: string;
  dimension: Dimension;
  icon: string;
  color: string;
  hint: string;
  available: boolean;
  limitation?: string;
  referenceUrl?: string;
};

export type Marker = {
  id: string;
  type: string;
  name: string;
  dimension: Dimension;
  x: number;
  z: number;
  icon: string;
  color: string;
  hint: string;
  predicted: true;
  source: {
    compact: "SeedLander";
    name: "SeedLander";
    url: string;
    verifiedOn: string;
    reports: Array<{ source: "SeedLander"; url: string; x: number; z: number }>;
    final: { x: number; z: number };
    method: "direct";
  };
};

export const DIMENSION_LABELS: Record<Dimension, string> = {
  overworld: "Overworld",
  nether: "Nether",
  end: "End",
};

export const WORLD_SPAWN = { x: -512, z: -128 } as const;
export const NETHER_SPAWN_EQUIVALENT = { x: -64, z: -16 } as const;

export const categories: StructureCategory[] = [
  { id: "ancient_city", name: "Ancient Cities", dimension: "overworld", icon: "◈", color: "#607d8b", available: true, hint: "Underground in the deep dark. Bring wool to block vibrations, move carefully around shriekers, and avoid fighting the Warden; Swift Sneak books and echo shards are the main rewards." },
  { id: "amethyst_geode", name: "Amethyst Geodes", dimension: "overworld", icon: "◆", color: "#b388ff", available: false, referenceUrl: SEEDSGG_FINDERS.amethyst_geode, limitation: "Seeds.gg exposes approximate decoration-seed candidates for Java 26.2, but explicitly labels them approximate. They remain outside the verified marker and nearest-structure lists.", hint: "Usually underground. Bring an iron-or-better pickaxe for calcite and amethyst blocks, but never mine budding amethyst if you want renewable clusters." },
  { id: "buried_treasure", name: "Buried Treasure", dimension: "overworld", icon: "✦", color: "#f6b73c", available: true, hint: "Bring a shovel and search the beach or shallow seabed around the marker. The chest can be buried under sand, gravel, sandstone or stone and is the reliable source of a Heart of the Sea." },
  { id: "desert_pyramid", name: "Desert Pyramids", dimension: "overworld", icon: "△", color: "#e6c15a", available: true, hint: "Enter with blocks and a pickaxe. Do not step on the stone pressure plate below the centre: break it first before opening the four chests above the TNT trap." },
  { id: "desert_well", name: "Desert Wells", dimension: "overworld", icon: "◉", color: "#d8b45c", available: true, hint: "A small surface landmark rather than a loot structure. Bring a brush if you want to excavate suspicious sand beneath it for archaeology items." },
  { id: "dungeon", name: "Dungeons", dimension: "overworld", icon: "▦", color: "#7d8790", available: false, referenceUrl: SEEDSGG_FINDERS.dungeon, limitation: "Seeds.gg calculates potential dungeon rooms at selectable Y levels, but these candidates are not guaranteed to generate and did not complete three-source coordinate verification.", hint: "Underground cobblestone rooms with a spawner. Bring torches, a shield and blocks; light the room before opening chests or converting it into an XP farm." },
  { id: "fossil", name: "Fossils", dimension: "overworld", icon: "⌇", color: "#d7c6a4", available: false, referenceUrl: SEEDSGG_FINDERS.fossil, limitation: "Seeds.gg supplies fossil predictions, but the exact points have not completed the required three independent Java 26.2 checks and are not published as verified markers.", hint: "Underground and easy to miss. Bring a pickaxe and spare inventory space; fossils contain bone blocks and, below Y 0, can include deepslate diamond ore." },
  { id: "igloo", name: "Igloos", dimension: "overworld", icon: "⌂", color: "#dce9f2", available: true, hint: "Check under the carpet for a trapdoor; some igloos have a basement with a brewing stand, golden apple and zombie villager curing setup." },
  { id: "jungle_temple", name: "Jungle Temples", dimension: "overworld", icon: "▰", color: "#5aa469", available: true, hint: "Bring an axe, pickaxe and torches. Watch for tripwires connected to arrow dispensers, then disarm them and inspect the lever puzzle and hidden chest." },
  { id: "mineshaft", name: "Mineshafts", dimension: "overworld", icon: "⌘", color: "#b07b4f", available: true, hint: "Underground and sprawling. Bring many torches, food, a shield and shears or a sword for cobwebs; cave-spider spawners can poison you and corridors are easy to lose track of." },
  { id: "ocean_monument", name: "Ocean Monuments", dimension: "overworld", icon: "⬟", color: "#35b7b0", available: true, hint: "Underwater. Bring milk for Mining Fatigue, water breathing, night vision, doors or another Java-compatible air source, strong armour and blocks for temporary cover from guardians." },
  { id: "ocean_ruin", name: "Ocean Ruins", dimension: "overworld", icon: "≈", color: "#55a9c8", available: true, hint: "Underwater and often guarded by drowned. Bring water breathing or doors for air, a brush for suspicious gravel, and check beneath blocks for the buried chest." },
  { id: "pillager_outpost", name: "Pillager Outposts", dimension: "overworld", icon: "♜", color: "#d0794d", available: true, hint: "Expect crossbow fire and repeated pillager spawns. Bring a shield, ranged weapon and milk if you accidentally receive Bad Omen; do not carry the effect into a village unless you want a raid." },
  { id: "ravine", name: "Ravines", dimension: "overworld", icon: "╱", color: "#8c6f5c", available: false, referenceUrl: SEEDSGG_FINDERS.ravine, limitation: "Seeds.gg exposes a ravine finder for the exact version, but its candidates have not completed three independent Java 26.2 checks and remain reference-only.", hint: "A terrain feature rather than a generated structure. Bring water, blocks and Feather Falling if available; light ledges before descending and watch for exposed caves and drops." },
  { id: "ruined_portal", name: "Ruined Portals", dimension: "overworld", icon: "◫", color: "#b15bb5", available: true, hint: "Bring a diamond pickaxe if crying obsidian blocks completion, plus spare obsidian and flint and steel. The nearby chest may contain gold gear, obsidian and fire charges." },
  { id: "shipwreck", name: "Shipwrecks", dimension: "overworld", icon: "⚑", color: "#4f91c7", available: true, hint: "Bring doors or another Java-compatible method of creating an air pocket underwater, plus water breathing if deep. Search all sections for supply, treasure and map chests." },
  { id: "stronghold", name: "Strongholds", dimension: "overworld", icon: "◎", color: "#9aa0a6", available: true, hint: "Underground and maze-like. Bring Eyes of Ender to activate the portal, food, armour, blocks and spare tools; the marker points to the stronghold area, not necessarily the portal room." },
  { id: "swamp_hut", name: "Swamp Huts", dimension: "overworld", icon: "♨", color: "#6f9252", available: true, hint: "Witches use poison, harming and slowing potions. Bring food, armour and a ranged weapon; record the hut position before altering it if you may build a witch farm later." },
  { id: "trail_ruins", name: "Trail Ruins", dimension: "overworld", icon: "▥", color: "#bd7d53", available: true, hint: "Mostly buried. Bring several brushes and excavate gently around suspicious gravel; avoid breaking archaeology blocks with normal tools if you want pottery sherds and rare armour trims." },
  { id: "trial_chambers", name: "Trial Chambers", dimension: "overworld", icon: "✣", color: "#d67b32", available: true, hint: "Underground combat structure. Bring strong armour, shield, ranged weapon, food, blocks and inventory space; trial keys open vaults, while ominous bottles can enable harder ominous trials." },
  { id: "village", name: "Villages", dimension: "overworld", icon: "⌂", color: "#63c174", available: true, hint: "Bring emeralds and protect villagers before using the area as a base. Light the village, block unsafe drops and secure at least two villagers if you plan long-term trading or breeding." },
  { id: "woodland_mansion", name: "Woodland Mansions", dimension: "overworld", icon: "▤", color: "#8e6bb3", available: true, hint: "Large, dark and dangerous. Bring enchanted armour, shield, bow, food, blocks and a bed placed safely outside; evokers drop Totems of Undying and vindicators hit hard." },
  { id: "bastion_remnant", name: "Bastion Remnants", dimension: "nether", icon: "⬢", color: "#8d6e63", available: true, hint: "Wear at least one gold armour piece for ordinary piglins, but piglin brutes remain hostile. Bring Fire Resistance, blocks, a shield and a secure escape route; never open containers without cover." },
  { id: "nether_fortress", name: "Nether Fortresses", dimension: "nether", icon: "▥", color: "#a33b36", available: true, hint: "Bring Fire Resistance, gold armour, a shield, ranged weapon and marked navigation blocks. Blaze rods and nether wart are essential, while wither skeletons can inflict Wither." },
  { id: "fossil_nether", name: "Nether Fossils", dimension: "nether", icon: "⌇", color: "#d7c6a4", available: false, referenceUrl: SEEDSGG_FINDERS.fossil_nether, limitation: "Seeds.gg exposes a Nether-fossil finder, but no candidate completed the required three independent Java 26.2 checks, so the layer remains reference-only.", hint: "Usually exposed in soul sand valleys. Wear gold armour, carry Fire Resistance and watch for ghasts while collecting bone blocks." },
  { id: "ruined_portal_nether", name: "Ruined Portals in the Nether", dimension: "nether", icon: "◫", color: "#d24d57", available: true, hint: "Wear gold armour and carry Fire Resistance, spare obsidian and flint and steel. Secure the area before using the chest or completing the portal because lava and hostile mobs can surround it." },
  { id: "end_city", name: "End Cities", dimension: "end", icon: "♜", color: "#c18ee8", available: true, hint: "Outer End islands only. Bring Slow Falling potions, ender pearls, blocks, a bow and good armour; shulkers cause levitation, and only some cities include an End Ship with elytra." },
  { id: "end_gateway", name: "End Gateways", dimension: "end", icon: "◌", color: "#52d7d3", available: true, hint: "Use an ender pearl to pass through the one-block gateway safely. Build a protected platform or path before repeated use, and remember Nether coordinate scaling does not apply in the End." },
];

const coordinateData: Record<Dimension, Record<string, Coordinate[]>> = {
  overworld: {
    ancient_city: [[-936,136],[1608,-2120],[2456,-2552],[1944,-2920],[2904,-2632],[2328,-2920],[3272,-2632],[3192,-2824],[4760,2408],[3256,-3224],[5080,2376],[2712,4632]],
    buried_treasure: [[1161,313],[1449,9],[1401,-343],[105,505],[1353,-823],[-135,-215],[1817,-999],[1849,-1063],[1753,2169],[1865,-1159],[2601,-551],[-647,-663],[3129,873],[3129,-87],[2361,2233],[3129,-247]],
    desert_pyramid: [[-4312,-6376],[-3000,8360],[-4888,-6328],[-4856,-6888],[-5560,-6376],[-6008,-6120],[-5768,-6648],[-4744,-7576],[-5928,-7064],[-6536,-8904],[-6936,-9064]],
    desert_well: [[2746,1709],[-2106,179],[6405,-389],[6596,-686],[-4506,-5249],[-2968,8353],[-3279,8274],[-4816,-6561],[-5431,-6007],[-3366,8547],[-5590,-6180],[-4531,-7313]],
    igloo: [[584,2680],[280,3848],[1320,4264],[1704,4280],[2424,4104],[632,4424],[1896,4888],[2200,4824],[2568,4808],[-2488,3448],[-3000,2840],[5336,2648]],
    jungle_temple: [[-1400,-840],[-1688,-344],[-2792,-808],[-3432,-1304],[7416,40],[7304,-1240],[7992,-664],[7880,2696],[-3864,-7160],[-3912,8776],[-8632,2360],[8280,-7448],[7288,-8888]],
    mineshaft: [[1080,424],[1208,536],[1032,696],[856,552],[888,744],[1048,808],[1352,280],[712,408],[1080,872],[1240,120],[856,856],[1400,216],[1496,376],[728,808],[1224,-8],[1496,856]],
    ocean_monument: [[1304,696],[696,152],[824,-312],[2344,232],[1064,-872],[232,-712],[1096,-1272],[888,-1272],[1832,2280],[152,-1384],[2920,-1256],[-1768,1576],[3144,2776],[-2424,680],[-264,-2760],[-1128,-2808]],
    ocean_ruin: [[1048,456],[1064,792],[744,728],[664,424],[1400,760],[1064,56],[1608,440],[1336,984],[1000,1080],[456,392],[648,24],[1624,168],[648,984],[1112,-184],[1736,776],[376,184]],
    pillager_outpost: [[2328,2712],[3848,40],[4168,-472],[3688,3640],[568,-3768],[-2712,-2216],[5704,8],[3624,-3416],[1128,5944],[-3496,3640],[3864,-4488],[4408,5400]],
    ruined_portal: [[1320,216],[840,824],[824,120],[1592,840],[1032,-296],[344,904],[1544,-264],[184,328],[696,1416],[1400,1544],[2136,168],[1944,1320],[136,-328],[136,1320],[2264,920],[-344,232]],
    shipwreck: [[1080,456],[1432,472],[1192,136],[1288,808],[1032,40],[568,680],[792,1000],[1640,280],[1736,664],[1688,840],[1048,-248],[392,136],[440,968],[296,312],[1320,-280],[1400,1272]],
    stronghold: [[820,2564],[1636,-1708],[-1660,-428],[4804,292],[2372,4676],[2628,-4108],[-2284,-4316],[-3132,4804],[-5452,-252],[7540,-876],[7124,3876],[3652,7684],[5876,-5692],[-5548,5284],[-1532,8324],[1380,-7836]],
    swamp_hut: [[-1384,5400],[-680,5768],[-1992,5240],[-1304,5992],[-4536,-1800],[-4552,-2344],[-4936,-1976],[24,-7096],[24,-7368],[8920,-2200],[216,-7976],[5880,-6840]],
    trail_ruins: [[8,2264],[-1000,264],[-712,-888],[-1464,232],[-1288,-520],[-696,2728],[-2024,-328],[3320,-2088],[1320,4104],[3336,-2536],[2392,-3064],[-1224,3560],[-2408,2216],[-184,4200],[-3000,776],[1880,4504]],
    trial_chambers: [[1257,745],[1177,135],[857,871],[631,55],[1735,297],[1751,713],[743,1175],[279,231],[1111,1399],[215,839],[551,-311],[1337,-489],[1641,1351],[1129,1639],[1847,-359],[153,1273]],
    village: [[1384,248],[1128,1432],[2760,600],[184,1960],[1256,2248],[2040,1976],[2488,1864],[-936,840],[952,2552],[2792,1704],[88,2360],[-1032,1096],[3304,1192],[2504,2424],[936,2904],[-1336,744],[2040,2776],[1928,-1848],[3656,104],[-248,-1912],[2472,3000],[1736,-2328],[4040,600],[4152,88]],
    woodland_mansion: [[-936,2008],[-872,5816],[-5848,2072],[8200,4456],[-8392,520]],
  },
  nether: {
    bastion_remnant: [[984,248],[472,504],[1000,-104],[1352,-232],[1528,1176],[248,136],[136,776],[2056,520],[1080,1592],[1768,-376],[1448,-632],[136,-328],[1736,-568],[2296,168],[792,-808],[1784,1640],[-296,632],[1480,1816],[-248,40],[152,-600],[-104,-328],[1016,-968],[264,1768],[440,1960]],
    nether_fortress: [[1032,792],[712,168],[920,968],[1464,104],[1592,744],[664,1016],[792,-312],[1880,1000],[1384,1400],[2024,360],[72,1000],[520,1560],[2264,-88],[-168,1016],[1208,-856],[232,1576],[2440,584],[936,1864],[2328,1112],[680,-1032],[2440,1320],[-520,776],[-120,1640],[264,-1000]],
    ruined_portal_nether: [[1320,216],[840,824],[824,120],[1592,840],[1032,-296],[344,904],[1544,-264],[184,328],[696,1416],[1400,1544],[2136,168],[1944,1320],[136,-328],[136,1320],[2264,920],[-344,232],[2104,-600],[888,-1048],[1448,-1032],[760,2152],[1576,2152],[-600,968],[-504,-312],[2840,376]],
  },
  end: {
    end_city: [[1944,1000],[88,1032],[1688,-552],[72,1672],[2056,-872],[1320,-1192],[2296,-920],[3224,376],[440,2632],[-1224,1384],[2936,-1192],[1944,2968],[-232,-2168],[1352,-2520],[-1192,-1864],[-1848,1992],[664,3864],[344,-2872],[4552,1032],[3912,2936],[-2824,40],[-2808,-312],[-2824,-888],[5224,2040]],
    end_gateway: [[91,29],[77,56],[96,0],[56,77],[91,-30],[29,91],[77,-57],[0,96],[56,-78],[-30,91],[29,-92],[-57,77],[-1,-96],[-78,56],[-30,-92],[-92,29],[-57,-78],[-96,0],[-78,-57],[-92,-30]],
  },
};

const categoryById = new Map(categories.map((category) => [category.id, category]));

export const markers: Marker[] = (Object.keys(coordinateData) as Dimension[]).flatMap(
  (dimension) =>
    Object.entries(coordinateData[dimension]).flatMap(([type, coordinates]) => {
      const category = categoryById.get(type);
      if (!category) return [];
      return coordinates.map(([x, z]) => ({
        id: [WORLD_SEED, WORLD_EDITION, WORLD_VERSION, dimension, type, x, z].join("|"),
        type,
        name: category.name,
        dimension,
        x,
        z,
        icon: category.icon,
        color: category.color,
        hint: category.hint,
        predicted: true as const,
        source: {
          compact: "SeedLander" as const,
          name: "SeedLander" as const,
          url: SEEDLANDER_URL,
          verifiedOn: VERIFIED_ON,
          reports: [{ source: "SeedLander" as const, url: SEEDLANDER_URL, x, z }],
          final: { x, z },
          method: "direct" as const,
        },
      }));
    }),
);

export const unavailableCategories = categories.filter((category) => !category.available);
