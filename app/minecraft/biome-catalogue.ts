import type { Dimension } from "./data";

export type Biome = { id: number; name: string; color: string; dimension: Dimension; keywords?: string; cave?: boolean };

// Cubiomes IDs, not color guesses: closely related biomes may share a raster
// color but remain individually searchable in the raw-ID index.
const overworld: Omit<Biome, "dimension">[] = [
  { id: 0, name: "Ocean", color: "#2a528c" },
  { id: 1, name: "Plains", color: "#7ba748" },
  { id: 2, name: "Desert", color: "#d7bf67" },
  { id: 3, name: "Windswept Hills", color: "#77816f", keywords: "mountains" },
  { id: 4, name: "Forest", color: "#3e7b3a", keywords: "oak" },
  { id: 5, name: "Taiga", color: "#446f5c", keywords: "spruce" },
  { id: 6, name: "Swamp", color: "#4a6945" },
  { id: 7, name: "River", color: "#376ab5" },
  { id: 10, name: "Frozen Ocean", color: "#668fad" },
  { id: 11, name: "Frozen River", color: "#70a4c2" },
  { id: 12, name: "Snowy Plains", color: "#ceddde" },
  { id: 14, name: "Mushroom Fields", color: "#844c8b", keywords: "mooshroom island" },
  { id: 16, name: "Beach", color: "#ded28b" },
  { id: 21, name: "Jungle", color: "#2c8b36" },
  { id: 23, name: "Sparse Jungle", color: "#2c8b36" },
  { id: 24, name: "Deep Ocean", color: "#1c376c" },
  { id: 25, name: "Stony Shore", color: "#73776f" },
  { id: 26, name: "Snowy Beach", color: "#cdd8cd" },
  { id: 27, name: "Birch Forest", color: "#60914e" },
  { id: 29, name: "Dark Forest", color: "#2f5534", keywords: "dark oak roofed" },
  { id: 30, name: "Snowy Taiga", color: "#7a9791", keywords: "spruce" },
  { id: 32, name: "Old Growth Pine Taiga", color: "#446f5c", keywords: "spruce mega" },
  { id: 34, name: "Windswept Forest", color: "#77816f", keywords: "mountains" },
  { id: 35, name: "Savanna", color: "#b0ad4d", keywords: "acacia" },
  { id: 36, name: "Savanna Plateau", color: "#b0ad4d", keywords: "acacia" },
  { id: 37, name: "Badlands", color: "#ab5c37", keywords: "mesa terracotta" },
  { id: 38, name: "Wooded Badlands", color: "#ab5c37", keywords: "mesa terracotta" },
  { id: 44, name: "Warm Ocean", color: "#3484b5", keywords: "coral" },
  { id: 45, name: "Lukewarm Ocean", color: "#2d6fa3" },
  { id: 46, name: "Cold Ocean", color: "#325382" },
  { id: 48, name: "Deep Lukewarm Ocean", color: "#205284" },
  { id: 49, name: "Deep Cold Ocean", color: "#1f3e6c" },
  { id: 50, name: "Deep Frozen Ocean", color: "#668fad" },
  { id: 129, name: "Sunflower Plains", color: "#7ba748" },
  { id: 131, name: "Windswept Gravelly Hills", color: "#77816f", keywords: "mountains" },
  { id: 132, name: "Flower Forest", color: "#3e7b3a" },
  { id: 140, name: "Ice Spikes", color: "#ceddde" },
  { id: 155, name: "Old Growth Birch Forest", color: "#60914e", keywords: "tall birch" },
  { id: 160, name: "Old Growth Spruce Taiga", color: "#446f5c", keywords: "mega" },
  { id: 163, name: "Windswept Savanna", color: "#b0ad4d", keywords: "acacia" },
  { id: 165, name: "Eroded Badlands", color: "#ab5c37", keywords: "mesa terracotta" },
  { id: 168, name: "Bamboo Jungle", color: "#2c8b36", keywords: "panda" },
  { id: 174, name: "Dripstone Caves", color: "#6f4c37", cave: true },
  { id: 175, name: "Lush Caves", color: "#478f49", cave: true },
  { id: 177, name: "Meadow", color: "#6faf5b" },
  { id: 178, name: "Grove", color: "#85a17e" },
  { id: 179, name: "Snowy Slopes", color: "#becec9" },
  { id: 180, name: "Jagged Peaks", color: "#a1acac", keywords: "mountains" },
  { id: 181, name: "Frozen Peaks", color: "#a1acac", keywords: "mountains" },
  { id: 182, name: "Stony Peaks", color: "#77816f", keywords: "mountains" },
  { id: 183, name: "Deep Dark", color: "#143538", cave: true, keywords: "sculk underground" },
  { id: 184, name: "Mangrove Swamp", color: "#4a6945" },
  { id: 185, name: "Cherry Grove", color: "#de97b0", keywords: "pink" },
  { id: 186, name: "Pale Garden", color: "#8e9788", keywords: "pale oak creaking" },
];
const nether: Omit<Biome, "dimension">[] = [
  { id: 8, name: "Nether Wastes", color: "#692d2a" },
  { id: 170, name: "Soul Sand Valley", color: "#59453b" },
  { id: 171, name: "Crimson Forest", color: "#7d2639" },
  { id: 172, name: "Warped Forest", color: "#1e736c" },
  { id: 173, name: "Basalt Deltas", color: "#464448" },
];
const end: Omit<Biome, "dimension">[] = [
  { id: 9, name: "The End", color: "#aaa870", keywords: "central island" },
  { id: 40, name: "Small End Islands", color: "#5c5b43" },
  { id: 41, name: "End Midlands", color: "#b0ae74" },
  { id: 42, name: "End Highlands", color: "#c4c284" },
  { id: 43, name: "End Barrens", color: "#89865b" },
];

export const BIOMES: Biome[] = (Object.entries({ overworld, nether, end }) as [Dimension, Omit<Biome, "dimension">[]][])
  .flatMap(([dimension, biomes]) => biomes.map((biome) => ({ ...biome, dimension })))
  .sort((a, b) => a.name.localeCompare(b.name));

export function matchBiomes(dimension: Dimension, query: string) {
  const words = query.toLowerCase().trim().split(/\s+/);
  return BIOMES.filter((biome) => biome.dimension === dimension
    && words.every((word) => `${biome.name} ${biome.keywords ?? ""}`.toLowerCase().includes(word)));
}
