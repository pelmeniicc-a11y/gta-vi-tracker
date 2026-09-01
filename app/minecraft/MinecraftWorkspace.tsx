"use client";

import {
  type ChangeEvent,
  type PointerEvent as ReactPointerEvent,
  type WheelEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import {
  DIMENSION_LABELS,
  type Dimension,
  type Marker,
  NETHER_SPAWN_EQUIVALENT,
  SEEDSGG_URL,
  SEEDLANDER_URL,
  unavailableCategories,
  VERIFIED_ON,
  WORLD_EDITION,
  WORLD_SEED,
  WORLD_SPAWN,
  WORLD_VERSION,
  categories,
  markers,
} from "./data";

type Point = { x: number; z: number };
type LootFilter = "all" | "unlooted" | "looted";
type OriginMode = "spawn" | "custom" | "centre";
type PortalMode = "overworld-nether" | "nether-overworld";
type SavedPortal = {
  id: string;
  label: string;
  overworld: Point;
  nether: Point;
  createdAt: string;
};

const PROGRESS_KEY = `minecraft-progress:${WORLD_SEED}:${WORLD_EDITION}:${WORLD_VERSION}`;
const PORTALS_KEY = `minecraft-portals:${WORLD_SEED}:${WORLD_EDITION}:${WORLD_VERSION}`;
const defaultCentre: Record<Dimension, Point> = {
  overworld: WORLD_SPAWN,
  nether: NETHER_SPAWN_EQUIVALENT,
  end: { x: 0, z: 0 },
};
const defaultScale: Record<Dimension, number> = { overworld: 10, nether: 3, end: 5 };
const JAVA_RANDOM_MULTIPLIER = 0x5deece66dn;
const JAVA_RANDOM_ADDEND = 0xbn;
const JAVA_RANDOM_MASK = (1n << 48n) - 1n;
const WORLD_SEED_BIGINT = BigInt(WORLD_SEED);

function javaInt(value: number) {
  return BigInt(value | 0);
}

function isSlimeChunk(chunkX: number, chunkZ: number) {
  const mixedSeed = (
    WORLD_SEED_BIGINT
    + javaInt(Math.imul(Math.imul(chunkX, chunkX), 4_987_142))
    + javaInt(Math.imul(chunkX, 5_947_611))
    + javaInt(Math.imul(chunkZ, chunkZ)) * 4_392_871n
    + javaInt(Math.imul(chunkZ, 389_711))
  ) ^ 987_234_911n;
  let randomState = (mixedSeed ^ JAVA_RANDOM_MULTIPLIER) & JAVA_RANDOM_MASK;
  const next = (bits: number) => {
    randomState = (randomState * JAVA_RANDOM_MULTIPLIER + JAVA_RANDOM_ADDEND) & JAVA_RANDOM_MASK;
    return Number(randomState >> BigInt(48 - bits));
  };
  let bits = 0;
  let value = 0;
  do {
    bits = next(31);
    value = bits % 10;
  } while (bits - value + 9 >= 2_147_483_648);
  return value === 0;
}

function loadLootedProgress() {
  try {
    const saved = JSON.parse(localStorage.getItem(PROGRESS_KEY) || "null");
    if (saved?.seed === WORLD_SEED && Array.isArray(saved.lootedIds)) {
      return new Set<string>(saved.lootedIds.filter((id: unknown) => typeof id === "string"));
    }
  } catch {
    // Invalid local data is ignored; importing a valid export can restore it.
  }
  return new Set<string>();
}

function loadSavedPortals() {
  try {
    const saved = JSON.parse(localStorage.getItem(PORTALS_KEY) || "[]");
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function formatNumber(value: number, decimals = 0) {
  return new Intl.NumberFormat("en-GB", {
    maximumFractionDigits: decimals,
    minimumFractionDigits: decimals,
  }).format(value);
}

function distance(a: Point, b: Point) {
  return Math.hypot(a.x - b.x, a.z - b.z);
}

function roundNearest(value: number) {
  return value < 0 ? -Math.round(-value) : Math.round(value);
}

function validNumber(value: string) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function copyText(value: string) {
  return navigator.clipboard.writeText(value);
}

function downloadJson(filename: string, value: unknown) {
  const blob = new Blob([JSON.stringify(value, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export default function MinecraftWorkspace() {
  const [dimension, setDimension] = useState<Dimension>("overworld");
  const [centres, setCentres] = useState<Record<Dimension, Point>>(defaultCentre);
  const [scales, setScales] = useState<Record<Dimension, number>>(defaultScale);
  const centre = centres[dimension];
  const blocksPerPixel = scales[dimension];
  const [mapSize, setMapSize] = useState({ width: 900, height: 620 });
  const [cursor, setCursor] = useState<Point | null>(null);
  const [goX, setGoX] = useState(String(WORLD_SPAWN.x));
  const [goZ, setGoZ] = useState(String(WORLD_SPAWN.z));
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [highlightedId, setHighlightedId] = useState<string | null>(null);
  const [spawnSelected, setSpawnSelected] = useState(false);
  const [showSlimeChunks, setShowSlimeChunks] = useState(false);
  const [looted, setLooted] = useState<Set<string>>(new Set());
  const [lootFilter, setLootFilter] = useState<LootFilter>("all");
  const [activeTypes, setActiveTypes] = useState<Set<string>>(
    new Set(categories.filter((category) => category.available).map((category) => category.id)),
  );
  const [filtersOpen, setFiltersOpen] = useState(true);
  const [closestOpen, setClosestOpen] = useState(true);
  const [originMode, setOriginMode] = useState<OriginMode>("spawn");
  const [customOrigins, setCustomOrigins] = useState<Record<Dimension, Point>>({
    overworld: WORLD_SPAWN,
    nether: NETHER_SPAWN_EQUIVALENT,
    end: { x: 0, z: 0 },
  });
  const [typeFilter, setTypeFilter] = useState("all");
  const [resultCount, setResultCount] = useState(10);
  const [portalMode, setPortalMode] = useState<PortalMode>("overworld-nether");
  const [portalX, setPortalX] = useState("0");
  const [portalZ, setPortalZ] = useState("0");
  const [portalY, setPortalY] = useState("");
  const [portalBaseY, setPortalBaseY] = useState("128");
  const [portalLabel, setPortalLabel] = useState("");
  const [savedPortals, setSavedPortals] = useState<SavedPortal[]>([]);
  const [progressMessage, setProgressMessage] = useState("");
  const mapRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const dragRef = useRef<null | { pointerId: number; px: number; py: number; centre: Point }>(null);
  const storageReadyRef = useRef(false);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      setLooted(loadLootedProgress());
      setSavedPortals(loadSavedPortals());
      storageReadyRef.current = true;
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    if (!storageReadyRef.current) return;
    localStorage.setItem(
      PROGRESS_KEY,
      JSON.stringify({
        schemaVersion: 1,
        seed: WORLD_SEED,
        edition: WORLD_EDITION,
        version: WORLD_VERSION,
        lootedIds: [...looted],
        updatedAt: new Date().toISOString(),
      }),
    );
  }, [looted]);

  useEffect(() => {
    if (!storageReadyRef.current) return;
    localStorage.setItem(PORTALS_KEY, JSON.stringify(savedPortals));
  }, [savedPortals]);

  useEffect(() => {
    if (!mapRef.current) return;
    const observer = new ResizeObserver(([entry]) => {
      setMapSize({ width: entry.contentRect.width, height: entry.contentRect.height });
    });
    observer.observe(mapRef.current);
    return () => observer.disconnect();
  }, []);

  const dimensionCategories = useMemo(
    () => categories.filter((category) => category.dimension === dimension),
    [dimension],
  );

  const dimensionMarkers = useMemo(
    () => markers.filter((marker) => marker.dimension === dimension),
    [dimension],
  );

  const displayedMarkers = useMemo(
    () =>
      dimensionMarkers.filter((marker) => {
        if (!activeTypes.has(marker.type)) return false;
        if (lootFilter === "looted" && !looted.has(marker.id)) return false;
        if (lootFilter === "unlooted" && looted.has(marker.id)) return false;
        return true;
      }),
    [activeTypes, dimensionMarkers, lootFilter, looted],
  );

  const selectedMarker = useMemo(
    () => markers.find((marker) => marker.id === selectedId) || null,
    [selectedId],
  );

  const listOrigin = useMemo(() => {
    if (originMode === "centre") return centre;
    if (originMode === "custom") return customOrigins[dimension];
    return defaultCentre[dimension];
  }, [centre, customOrigins, dimension, originMode]);

  const closestMarkers = useMemo(
    () =>
      dimensionMarkers
        .filter((marker) => !looted.has(marker.id) && (typeFilter === "all" || marker.type === typeFilter))
        .map((marker) => ({ marker, distance: distance(marker, listOrigin) }))
        .sort((a, b) => a.distance - b.distance)
        .slice(0, resultCount),
    [dimensionMarkers, listOrigin, looted, resultCount, typeFilter],
  );

  const projectedClusters = useMemo(() => {
    const cells = new Map<string, { markers: Marker[]; sx: number; sy: number }>();
    for (const marker of displayedMarkers) {
      const sx = mapSize.width / 2 + (marker.x - centre.x) / blocksPerPixel;
      const sy = mapSize.height / 2 + (marker.z - centre.z) / blocksPerPixel;
      if (sx < -60 || sy < -60 || sx > mapSize.width + 60 || sy > mapSize.height + 60) continue;
      const key = `${Math.floor(sx / 44)}:${Math.floor(sy / 44)}`;
      const cell = cells.get(key);
      if (cell) cell.markers.push(marker);
      else cells.set(key, { markers: [marker], sx, sy });
    }
    return [...cells.values()];
  }, [blocksPerPixel, centre, displayedMarkers, mapSize]);

  const grid = useMemo(() => {
    const target = blocksPerPixel * 120;
    const power = 10 ** Math.floor(Math.log10(target));
    const normal = target / power;
    const step = (normal < 2 ? 2 : normal < 5 ? 5 : 10) * power;
    const minX = centre.x - (mapSize.width / 2) * blocksPerPixel;
    const maxX = centre.x + (mapSize.width / 2) * blocksPerPixel;
    const minZ = centre.z - (mapSize.height / 2) * blocksPerPixel;
    const maxZ = centre.z + (mapSize.height / 2) * blocksPerPixel;
    const vertical: Array<{ value: number; px: number }> = [];
    const horizontal: Array<{ value: number; px: number }> = [];
    for (let x = Math.ceil(minX / step) * step; x <= maxX; x += step) {
      vertical.push({ value: x, px: mapSize.width / 2 + (x - centre.x) / blocksPerPixel });
    }
    for (let z = Math.ceil(minZ / step) * step; z <= maxZ; z += step) {
      horizontal.push({ value: z, px: mapSize.height / 2 + (z - centre.z) / blocksPerPixel });
    }
    return { vertical, horizontal, step };
  }, [blocksPerPixel, centre, mapSize]);

  const slimeLayer = useMemo(() => {
    if (!showSlimeChunks || dimension !== "overworld") {
      return { chunks: [] as Array<{ chunkX: number; chunkZ: number; left: number; top: number; size: number }>, tooDense: false };
    }
    const minX = centre.x - (mapSize.width / 2) * blocksPerPixel;
    const maxX = centre.x + (mapSize.width / 2) * blocksPerPixel;
    const minZ = centre.z - (mapSize.height / 2) * blocksPerPixel;
    const maxZ = centre.z + (mapSize.height / 2) * blocksPerPixel;
    const minChunkX = Math.floor(minX / 16) - 1;
    const maxChunkX = Math.floor(maxX / 16) + 1;
    const minChunkZ = Math.floor(minZ / 16) - 1;
    const maxChunkZ = Math.floor(maxZ / 16) + 1;
    const candidateCount = (maxChunkX - minChunkX + 1) * (maxChunkZ - minChunkZ + 1);
    if (candidateCount > 12_000) return { chunks: [], tooDense: true };
    const chunks: Array<{ chunkX: number; chunkZ: number; left: number; top: number; size: number }> = [];
    const size = 16 / blocksPerPixel;
    for (let chunkZ = minChunkZ; chunkZ <= maxChunkZ; chunkZ += 1) {
      for (let chunkX = minChunkX; chunkX <= maxChunkX; chunkX += 1) {
        if (!isSlimeChunk(chunkX, chunkZ)) continue;
        chunks.push({
          chunkX,
          chunkZ,
          left: mapSize.width / 2 + (chunkX * 16 - centre.x) / blocksPerPixel,
          top: mapSize.height / 2 + (chunkZ * 16 - centre.z) / blocksPerPixel,
          size,
        });
      }
    }
    return { chunks, tooDense: false };
  }, [blocksPerPixel, centre, dimension, mapSize, showSlimeChunks]);

  const parsedPortal = useMemo(() => {
    const x = validNumber(portalX);
    const z = validNumber(portalZ);
    if (x === null || z === null) return null;
    if (portalMode === "overworld-nether") {
      return {
        input: { x, z },
        exact: { x: x / 8, z: z / 8 },
        rounded: { x: roundNearest(x / 8), z: roundNearest(z / 8) },
        outputDimension: "Nether",
      };
    }
    return {
      input: { x, z },
      exact: { x: x * 8, z: z * 8 },
      rounded: { x: roundNearest(x * 8), z: roundNearest(z * 8) },
      outputDimension: "Overworld",
    };
  }, [portalMode, portalX, portalZ]);

  const portalConflicts = useMemo(() => {
    if (!parsedPortal) return [];
    const target = parsedPortal.exact;
    const radius = portalMode === "overworld-nether" ? 16 : 128;
    return savedPortals.filter((portal) =>
      distance(portalMode === "overworld-nether" ? portal.nether : portal.overworld, target) <= radius,
    );
  }, [parsedPortal, portalMode, savedPortals]);

  function updateCentre(next: Point) {
    setCentres((current) => ({ ...current, [dimension]: next }));
  }

  function updateScale(next: number) {
    setScales((current) => ({ ...current, [dimension]: Math.min(80, Math.max(0.08, next)) }));
  }

  function changeDimension(next: Dimension) {
    setDimension(next);
    setTypeFilter("all");
    setSelectedId(null);
    setSpawnSelected(false);
    setHighlightedId(null);
    setGoX(String(Math.round(centres[next].x)));
    setGoZ(String(Math.round(centres[next].z)));
  }

  function goTo(x: number, z: number) {
    updateCentre({ x, z });
    setGoX(String(x));
    setGoZ(String(z));
  }

  function submitGoTo() {
    const x = validNumber(goX);
    const z = validNumber(goZ);
    if (x !== null && z !== null) goTo(x, z);
  }

  function pointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if ((event.target as HTMLElement).closest("button, input, select, a")) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = { pointerId: event.pointerId, px: event.clientX, py: event.clientY, centre };
  }

  function pointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    setCursor({
      x: Math.round(centre.x + (event.clientX - rect.left - rect.width / 2) * blocksPerPixel),
      z: Math.round(centre.z + (event.clientY - rect.top - rect.height / 2) * blocksPerPixel),
    });
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    updateCentre({
      x: drag.centre.x - (event.clientX - drag.px) * blocksPerPixel,
      z: drag.centre.z - (event.clientY - drag.py) * blocksPerPixel,
    });
  }

  function pointerUp(event: ReactPointerEvent<HTMLDivElement>) {
    if (dragRef.current?.pointerId === event.pointerId) dragRef.current = null;
  }

  function wheelZoom(event: WheelEvent<HTMLDivElement>) {
    event.preventDefault();
    const rect = event.currentTarget.getBoundingClientRect();
    const px = event.clientX - rect.left;
    const py = event.clientY - rect.top;
    const world = {
      x: centre.x + (px - rect.width / 2) * blocksPerPixel,
      z: centre.z + (py - rect.height / 2) * blocksPerPixel,
    };
    const next = Math.min(80, Math.max(0.08, blocksPerPixel * (event.deltaY > 0 ? 1.22 : 0.82)));
    setScales((current) => ({ ...current, [dimension]: next }));
    setCentres((current) => ({
      ...current,
      [dimension]: {
        x: world.x - (px - rect.width / 2) * next,
        z: world.z - (py - rect.height / 2) * next,
      },
    }));
  }

  function toggleType(type: string) {
    setActiveTypes((current) => {
      const next = new Set(current);
      if (next.has(type)) next.delete(type);
      else next.add(type);
      return next;
    });
  }

  function toggleLooted(marker: Marker) {
    setLooted((current) => {
      const next = new Set(current);
      if (next.has(marker.id)) next.delete(marker.id);
      else next.add(marker.id);
      return next;
    });
  }

  function showMarker(marker: Marker) {
    if (marker.dimension !== dimension) changeDimension(marker.dimension);
    setCentres((current) => ({ ...current, [marker.dimension]: { x: marker.x, z: marker.z } }));
    setScales((current) => ({ ...current, [marker.dimension]: Math.min(current[marker.dimension], 2.2) }));
    setSelectedId(marker.id);
    setSpawnSelected(false);
    setHighlightedId(marker.id);
    setTimeout(() => setHighlightedId(null), 1800);
  }

  function sendToCalculator(marker: Marker) {
    if (marker.dimension !== "overworld") return;
    setPortalMode("overworld-nether");
    setPortalX(String(marker.x));
    setPortalZ(String(marker.z));
    setPortalLabel(marker.name);
    document.getElementById("portal-calculator")?.scrollIntoView({ behavior: "smooth" });
  }

  function showSpawn() {
    if (dimension !== "overworld") changeDimension("overworld");
    setCentres((current) => ({ ...current, overworld: WORLD_SPAWN }));
    setScales((current) => ({ ...current, overworld: Math.min(current.overworld, 2.2) }));
    setGoX(String(WORLD_SPAWN.x));
    setGoZ(String(WORLD_SPAWN.z));
    setSelectedId(null);
    setSpawnSelected(true);
  }

  function sendSpawnToCalculator() {
    setPortalMode("overworld-nether");
    setPortalX(String(WORLD_SPAWN.x));
    setPortalZ(String(WORLD_SPAWN.z));
    setPortalLabel("World spawn");
    document.getElementById("portal-calculator")?.scrollIntoView({ behavior: "smooth" });
  }

  function exportProgress() {
    downloadJson("minecraft-looted-progress.json", {
      schemaVersion: 1,
      seed: WORLD_SEED,
      edition: WORLD_EDITION,
      version: WORLD_VERSION,
      exportedAt: new Date().toISOString(),
      lootedIds: [...looted],
      portals: savedPortals,
    });
    setProgressMessage("Progress JSON exported.");
  }

  async function importProgress(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      if (parsed.seed !== WORLD_SEED || parsed.edition !== WORLD_EDITION || parsed.version !== WORLD_VERSION) {
        throw new Error("The file belongs to a different seed, edition or version.");
      }
      if (!Array.isArray(parsed.lootedIds)) throw new Error("The file has no valid lootedIds list.");
      const knownIds = new Set(markers.map((marker) => marker.id));
      setLooted(new Set(parsed.lootedIds.filter((id: unknown) => typeof id === "string" && knownIds.has(id))));
      if (Array.isArray(parsed.portals)) setSavedPortals(parsed.portals);
      setProgressMessage("Progress imported and synchronised.");
    } catch (error) {
      setProgressMessage(error instanceof Error ? error.message : "Progress import failed.");
    }
  }

  function resetProgress() {
    if (!window.confirm("Reset all looted markers for this seed? Saved portals will remain.")) return;
    setLooted(new Set());
    setProgressMessage("Looted progress reset.");
  }

  function savePortalPair() {
    if (!parsedPortal) return;
    const overworld = portalMode === "overworld-nether" ? parsedPortal.input : parsedPortal.exact;
    const nether = portalMode === "overworld-nether" ? parsedPortal.rounded : parsedPortal.input;
    const saved: SavedPortal = {
      id: `${Date.now()}-${overworld.x}-${overworld.z}`,
      label: portalLabel.trim() || `Portal ${savedPortals.length + 1}`,
      overworld,
      nether,
      createdAt: new Date().toISOString(),
    };
    setSavedPortals((current) => [...current, saved]);
    setPortalLabel("");
  }

  const originLabel =
    originMode === "spawn"
      ? dimension === "overworld"
        ? "Predicted world spawn"
        : dimension === "nether"
          ? "World-spawn Nether equivalent"
          : "End default origin"
      : originMode === "centre"
        ? "Current map centre"
        : "Custom coordinates";

  return (
    <main className="minecraft-shell">
      <header className="minecraft-header">
        <Link className="minecraft-brand" href="/" aria-label="Back to Pelmeniicc Wiki">
          <span>P</span>
          <strong>Pelmeniicc Wiki</strong>
        </Link>
        <nav aria-label="Main navigation">
          <Link href="/">Home</Link>
          <Link href="/bmw">BMW</Link>
          <Link className="active" href="/minecraft">Minecraft</Link>
        </nav>
        <div className="world-badge">
          <span>Java {WORLD_VERSION}</span>
          <code>{WORLD_SEED}</code>
        </div>
      </header>

      <section className="minecraft-intro">
        <div>
          <p className="minecraft-eyebrow">Personal survival map · verified {VERIFIED_ON}</p>
          <h1>Minecraft world control room</h1>
          <p>
            Pan and zoom the verified marker map, track looted structures, find the nearest unlooted destination and calculate Nether-roof portal coordinates. The seed is retained as text and BigInt-safe data; it is never converted to a JavaScript Number.
          </p>
        </div>
        <div className="source-summary">
          <strong>{markers.length}</strong>
          <span>SeedLander coordinates loaded</span>
          <a href={SEEDLANDER_URL} target="_blank" rel="noreferrer">Open primary source ↗</a>
          <a href={SEEDSGG_URL} target="_blank" rel="noreferrer">Open Seeds.gg layers ↗</a>
        </div>
      </section>

      <section className="accuracy-banner">
        <span>Accuracy boundary</span>
        Verified structure markers still use SeedLander. Seeds.gg now supplies direct terrain, biome and provisional-feature references; its approximate or potential locations are not mixed into the verified nearest list. Slime chunks are calculated locally from the exact 64-bit seed and cross-checked against two independent viewers.
      </section>

      <div className="dimension-tabs" role="tablist" aria-label="Dimension selector">
        {(Object.keys(DIMENSION_LABELS) as Dimension[]).map((item) => (
          <button
            key={item}
            className={dimension === item ? "active" : ""}
            onClick={() => changeDimension(item)}
            role="tab"
            aria-selected={dimension === item}
          >
            {DIMENSION_LABELS[item]}
            <small>{markers.filter((marker) => marker.dimension === item).length}</small>
          </button>
        ))}
      </div>

      <section className="map-workspace">
        <aside className={`map-panel filter-panel ${filtersOpen ? "open" : "collapsed"}`}>
          <button className="panel-title" onClick={() => setFiltersOpen((value) => !value)} aria-expanded={filtersOpen}>
            <span>Layers & structures</span><b>{filtersOpen ? "−" : "+"}</b>
          </button>
          {filtersOpen && (
            <div className="panel-content">
              <div className="layer-statuses">
                <a href={SEEDSGG_URL} target="_blank" rel="noreferrer"><span>▧</span>Terrain<small>Seeds.gg ↗</small></a>
                <a href={SEEDSGG_URL} target="_blank" rel="noreferrer"><span>◒</span>Biomes<small>Seeds.gg ↗</small></a>
                <button className="active" onClick={showSpawn}><span>⌖</span>Spawn Point<small>SeedLander</small></button>
                <button
                  className={showSlimeChunks && dimension === "overworld" ? "active" : ""}
                  disabled={dimension !== "overworld"}
                  onClick={() => setShowSlimeChunks((value) => !value)}
                ><span>◌</span>Slime Chunks<small>{dimension === "overworld" ? "3-source checked" : "Overworld only"}</small></button>
              </div>
              <label className="field-label" htmlFor="loot-filter">Marker status</label>
              <select id="loot-filter" value={lootFilter} onChange={(event) => setLootFilter(event.target.value as LootFilter)}>
                <option value="unlooted">Unlooted only</option>
                <option value="looted">Looted only</option>
                <option value="all">Show all</option>
              </select>
              <div className="filter-actions">
                <button onClick={() => setActiveTypes((current) => new Set([...current, ...dimensionCategories.filter((c) => c.available).map((c) => c.id)]))}>All</button>
                <button onClick={() => setActiveTypes((current) => {
                  const next = new Set(current);
                  dimensionCategories.forEach((category) => next.delete(category.id));
                  return next;
                })}>None</button>
              </div>
              <div className="structure-filters">
                {dimensionCategories.map((category) => category.available ? (
                  <button key={category.id} className={activeTypes.has(category.id) ? "active" : ""} onClick={() => toggleType(category.id)} title={category.hint}>
                    <i style={{ background: category.color }}>{category.icon}</i>
                    <span>{category.name}</span>
                    <small>{dimensionMarkers.filter((marker) => marker.type === category.id).length}</small>
                  </button>
                ) : category.referenceUrl ? (
                  <a key={category.id} href={category.referenceUrl} target="_blank" rel="noreferrer" title={category.limitation}>
                    <i style={{ background: category.color }}>{category.icon}</i>
                    <span>{category.name}</span>
                    <small>Seeds.gg ↗</small>
                  </a>
                ) : (
                  <button key={category.id} disabled title={category.limitation}>
                    <i style={{ background: category.color }}>{category.icon}</i>
                    <span>{category.name}</span>
                    <small>—</small>
                  </button>
                ))}
              </div>
              <details className="limitations">
                <summary>Unavailable layers and why</summary>
                {dimensionCategories.filter((category) => !category.available).map((category) => (
                  <p key={category.id}><strong>{category.name}:</strong> {category.limitation} {category.referenceUrl && <a href={category.referenceUrl} target="_blank" rel="noreferrer">Open finder ↗</a>}</p>
                ))}
              </details>
              <div className="progress-tools">
                <button onClick={exportProgress}>Export progress</button>
                <button onClick={() => fileRef.current?.click()}>Import progress</button>
                <button className="danger" onClick={resetProgress}>Reset looted progress</button>
                <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={importProgress} />
              </div>
              {progressMessage && <p className="tool-message">{progressMessage}</p>}
            </div>
          )}
        </aside>

        <div className="map-column">
          <div className="map-toolbar">
            <div className="coordinate-search">
              <label>X<input inputMode="numeric" value={goX} onChange={(event) => setGoX(event.target.value)} /></label>
              <label>Z<input inputMode="numeric" value={goZ} onChange={(event) => setGoZ(event.target.value)} /></label>
              <button onClick={submitGoTo}>Go to X/Z</button>
            </div>
            <button onClick={() => dimension === "overworld" ? showSpawn() : goTo(defaultCentre[dimension].x, defaultCentre[dimension].z)}>⌖ {dimension === "end" ? "Origin" : "Spawn"}</button>
            <div className="zoom-controls">
              <button aria-label="Zoom in" onClick={() => updateScale(blocksPerPixel * 0.72)}>+</button>
              <button aria-label="Zoom out" onClick={() => updateScale(blocksPerPixel * 1.38)}>−</button>
            </div>
          </div>

          <div
            className={`world-map dimension-${dimension}`}
            ref={mapRef}
            onPointerDown={pointerDown}
            onPointerMove={pointerMove}
            onPointerUp={pointerUp}
            onPointerCancel={pointerUp}
            onPointerLeave={() => setCursor(null)}
            onWheel={wheelZoom}
            aria-label={`${DIMENSION_LABELS[dimension]} interactive coordinate map`}
          >
            <svg className="map-grid" width={mapSize.width} height={mapSize.height} aria-hidden="true">
              {grid.vertical.map((line) => (
                <g key={`x-${line.value}`}>
                  <line x1={line.px} y1="0" x2={line.px} y2={mapSize.height} className={line.value === 0 ? "axis" : "grid-line"} />
                  <text x={line.px + 5} y="18">X {formatNumber(line.value)}</text>
                </g>
              ))}
              {grid.horizontal.map((line) => (
                <g key={`z-${line.value}`}>
                  <line x1="0" y1={line.px} x2={mapSize.width} y2={line.px} className={line.value === 0 ? "axis" : "grid-line"} />
                  <text x="8" y={line.px - 6}>Z {formatNumber(line.value)}</text>
                </g>
              ))}
            </svg>

            {showSlimeChunks && dimension === "overworld" && (
              <div className="slime-layer" aria-hidden="true">
                {slimeLayer.chunks.map((chunk) => (
                  <span
                    key={`${chunk.chunkX}:${chunk.chunkZ}`}
                    style={{ left: chunk.left, top: chunk.top, width: chunk.size, height: chunk.size }}
                  />
                ))}
              </div>
            )}

            {showSlimeChunks && slimeLayer.tooDense && (
              <div className="layer-notice">Zoom in to display individual 16 × 16 slime chunks.</div>
            )}

            {dimension === "overworld" && (
              <button
                className={`spawn-marker ${spawnSelected ? "highlighted" : ""}`}
                style={{
                  left: mapSize.width / 2 + (WORLD_SPAWN.x - centre.x) / blocksPerPixel,
                  top: mapSize.height / 2 + (WORLD_SPAWN.z - centre.z) / blocksPerPixel,
                }}
                onClick={() => { setSelectedId(null); setSpawnSelected(true); }}
                aria-label={`World spawn at X ${WORLD_SPAWN.x}, Z ${WORLD_SPAWN.z}`}
                title={`Predicted world spawn: ${WORLD_SPAWN.x}, ${WORLD_SPAWN.z}`}
              ><span>⌖</span><small>Spawn</small></button>
            )}

            {projectedClusters.map((cluster) => {
              if (cluster.markers.length > 1) {
                const x = cluster.markers.reduce((sum, marker) => sum + marker.x, 0) / cluster.markers.length;
                const z = cluster.markers.reduce((sum, marker) => sum + marker.z, 0) / cluster.markers.length;
                return (
                  <button
                    key={`cluster-${cluster.sx}-${cluster.sy}`}
                    className="map-cluster"
                    style={{ left: cluster.sx, top: cluster.sy }}
                    onClick={() => { goTo(Math.round(x), Math.round(z)); updateScale(blocksPerPixel * 0.48); }}
                    title={`${cluster.markers.length} nearby markers`}
                  >{cluster.markers.length}</button>
                );
              }
              const marker = cluster.markers[0];
              const isLooted = looted.has(marker.id);
              return (
                <button
                  key={marker.id}
                  className={`map-marker ${isLooted ? "looted" : ""} ${highlightedId === marker.id ? "highlighted" : ""}`}
                  style={{ left: cluster.sx, top: cluster.sy, background: marker.color }}
                  onClick={() => { setSpawnSelected(false); setSelectedId(marker.id); }}
                  title={`${marker.name}: X ${marker.x}, Z ${marker.z}`}
                  aria-label={`${marker.name} at X ${marker.x}, Z ${marker.z}${isLooted ? ", looted" : ""}`}
                >{marker.icon}</button>
              );
            })}

            {selectedMarker && selectedMarker.dimension === dimension && (
              <article className="marker-popup">
                <button className="popup-close" aria-label="Close marker details" onClick={() => setSelectedId(null)}>×</button>
                <div className="popup-title"><i style={{ background: selectedMarker.color }}>{selectedMarker.icon}</i><span><strong>{selectedMarker.name}</strong><small>{DIMENSION_LABELS[selectedMarker.dimension]} · Predicted</small></span></div>
                <div className="coordinate-pair"><code>X {selectedMarker.x}</code><code>Z {selectedMarker.z}</code></div>
                <dl>
                  <div><dt>Status</dt><dd>{looted.has(selectedMarker.id) ? "Looted" : "Unlooted"}</dd></div>
                  <div><dt>Distance</dt><dd>{formatNumber(distance(selectedMarker, listOrigin))} blocks</dd></div>
                  <div><dt>Coordinate source</dt><dd><a href={selectedMarker.source.url} target="_blank" rel="noreferrer">SeedLander ↗</a></dd></div>
                  <div><dt>Y coordinate</dt><dd>Unknown</dd></div>
                </dl>
                <p className="survival-hint">{selectedMarker.hint}</p>
                <div className="popup-actions">
                  <button className={looted.has(selectedMarker.id) ? "secondary" : "primary"} onClick={() => toggleLooted(selectedMarker)}>{looted.has(selectedMarker.id) ? "Undo looted" : "Mark as looted"}</button>
                  <button onClick={() => copyText(`${selectedMarker.x} ${selectedMarker.z}`)}>Copy coordinates</button>
                  {selectedMarker.dimension === "overworld" && <button onClick={() => sendToCalculator(selectedMarker)}>Nether route</button>}
                </div>
                <details>
                  <summary>Internal verification record</summary>
                  <p>Verified {selectedMarker.source.verifiedOn}. SeedLander reported X {selectedMarker.x}, Z {selectedMarker.z}; final coordinates are unchanged. Method: direct from the exact seed, Java Edition and 26.2 map.</p>
                </details>
              </article>
            )}

            {spawnSelected && dimension === "overworld" && (
              <article className="marker-popup spawn-popup">
                <button className="popup-close" aria-label="Close spawn details" onClick={() => setSpawnSelected(false)}>×</button>
                <div className="popup-title"><i className="spawn-popup-icon">⌖</i><span><strong>World Spawn</strong><small>Overworld · Predicted and cross-checked</small></span></div>
                <div className="coordinate-pair"><code>X {WORLD_SPAWN.x}</code><code>Z {WORLD_SPAWN.z}</code></div>
                <dl>
                  <div><dt>Status</dt><dd>Distance origin</dd></div>
                  <div><dt>Coordinate source</dt><dd><a href={SEEDLANDER_URL} target="_blank" rel="noreferrer">SeedLander ↗</a></dd></div>
                  <div><dt>Cross-check</dt><dd><a href={SEEDSGG_URL} target="_blank" rel="noreferrer">Seeds.gg ↗</a></dd></div>
                  <div><dt>Y coordinate</dt><dd>Unknown</dd></div>
                </dl>
                <p className="survival-hint">This is the default origin used by the closest-unlooted list. A compass points toward world spawn, but the exact safe standing block can vary slightly with nearby terrain.</p>
                <div className="popup-actions">
                  <button onClick={() => copyText(`${WORLD_SPAWN.x} ${WORLD_SPAWN.z}`)}>Copy coordinates</button>
                  <button onClick={sendSpawnToCalculator}>Nether route</button>
                </div>
                <details><summary>Verification record</summary><p>SeedLander supplied X {WORLD_SPAWN.x}, Z {WORLD_SPAWN.z} for the exact seed, Java Edition and version 26.2. Seeds.gg independently reports the same predicted spawn. The SeedLander coordinates remain final.</p></details>
              </article>
            )}

            <div className="map-readout">
              <span>{cursor ? `X ${cursor.x} · Z ${cursor.z}` : "Move cursor over map"}</span>
              <span>{formatNumber(blocksPerPixel, 2)} blocks/px · grid {formatNumber(grid.step)}</span>
            </div>
            <div className="map-legend">
              <span><i className="legend-dot unlooted-dot" />Unlooted</span>
              <span><i className="legend-dot looted-dot" />Looted</span>
              <span><i className="legend-dot source-dot" />SeedLander predicted</span>
              {showSlimeChunks && dimension === "overworld" && <span><i className="legend-dot slime-dot" />Slime chunk</span>}
            </div>
          </div>
        </div>

        <aside className={`map-panel closest-panel ${closestOpen ? "open" : "collapsed"}`}>
          <button className="panel-title" onClick={() => setClosestOpen((value) => !value)} aria-expanded={closestOpen}>
            <span>Closest unlooted structures</span><b>{closestOpen ? "−" : "+"}</b>
          </button>
          {closestOpen && (
            <div className="panel-content">
              <div className="origin-switch">
                <label><input type="radio" checked={originMode === "spawn"} onChange={() => setOriginMode("spawn")} />World spawn</label>
                <label><input type="radio" checked={originMode === "custom"} onChange={() => setOriginMode("custom")} />Custom</label>
                <label><input type="radio" checked={originMode === "centre"} onChange={() => setOriginMode("centre")} />Map centre</label>
              </div>
              {originMode === "custom" && (
                <div className="custom-origin">
                  <label>X<input inputMode="numeric" value={customOrigins[dimension].x} onChange={(event) => setCustomOrigins((current) => ({ ...current, [dimension]: { ...current[dimension], x: Number(event.target.value) || 0 } }))} /></label>
                  <label>Z<input inputMode="numeric" value={customOrigins[dimension].z} onChange={(event) => setCustomOrigins((current) => ({ ...current, [dimension]: { ...current[dimension], z: Number(event.target.value) || 0 } }))} /></label>
                </div>
              )}
              <p className="origin-readout"><strong>{originLabel}</strong><span>X {Math.round(listOrigin.x)}, Z {Math.round(listOrigin.z)}</span></p>
              <div className="list-filters">
                <label>Dimension<select value={dimension} onChange={(event) => changeDimension(event.target.value as Dimension)}>{(Object.keys(DIMENSION_LABELS) as Dimension[]).map((item) => <option key={item} value={item}>{DIMENSION_LABELS[item]}</option>)}</select></label>
                <label>Type<select value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)}><option value="all">All structures</option>{dimensionCategories.filter((category) => category.available && dimensionMarkers.some((marker) => marker.type === category.id)).map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
                <label>Results<select value={resultCount} onChange={(event) => setResultCount(Number(event.target.value))}><option>5</option><option>10</option><option>20</option><option>50</option></select></label>
              </div>
              <ol className="closest-list">
                {closestMarkers.map(({ marker, distance: markerDistance }) => (
                  <li key={marker.id} className={selectedId === marker.id ? "selected" : ""}>
                    <button className="closest-main" onClick={() => showMarker(marker)}>
                      <i style={{ background: marker.color }}>{marker.icon}</i>
                      <span><strong>{marker.name}</strong><small>{DIMENSION_LABELS[marker.dimension]} · X {marker.x}, Z {marker.z}</small><em>{formatNumber(markerDistance)} blocks · SeedLander</em></span>
                    </button>
                    <div className="closest-actions">
                      <button onClick={() => showMarker(marker)}>Show on map</button>
                      <button onClick={() => copyText(`${marker.x} ${marker.z}`)}>Copy</button>
                      {marker.dimension === "overworld" && <button onClick={() => sendToCalculator(marker)}>Nether route</button>}
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </aside>
      </section>

      <section className="portal-section" id="portal-calculator">
        <div className="section-heading">
          <p className="minecraft-eyebrow">Travel planning</p>
          <h2>Nether-roof portal calculator</h2>
          <p>For an Overworld destination, X and Z are divided by 8. Y is never divided; the separate frame-base field defaults to Y 128.</p>
        </div>
        <div className="portal-grid">
          <div className="calculator-card">
            <div className="mode-switch">
              <button className={portalMode === "overworld-nether" ? "active" : ""} onClick={() => setPortalMode("overworld-nether")}>Overworld → Nether</button>
              <button className={portalMode === "nether-overworld" ? "active" : ""} onClick={() => setPortalMode("nether-overworld")}>Nether → Overworld</button>
            </div>
            <div className="calculator-inputs">
              <label>X<input inputMode="decimal" value={portalX} onChange={(event) => setPortalX(event.target.value)} /></label>
              <label>Z<input inputMode="decimal" value={portalZ} onChange={(event) => setPortalZ(event.target.value)} /></label>
              <label>Destination Y <small>optional, unchanged</small><input inputMode="decimal" placeholder="Unknown" value={portalY} onChange={(event) => setPortalY(event.target.value)} /></label>
              <label>Portal frame base Y<input inputMode="numeric" value={portalBaseY} onChange={(event) => setPortalBaseY(event.target.value)} /></label>
            </div>
            {parsedPortal ? (
              <div className="portal-result">
                <span>{parsedPortal.outputDimension} ideal equivalent</span>
                <div><code>X {formatNumber(parsedPortal.exact.x, 3)}</code><code>Z {formatNumber(parsedPortal.exact.z, 3)}</code></div>
                <p>Rounded block position: <strong>X {parsedPortal.rounded.x}, Z {parsedPortal.rounded.z}</strong></p>
                <p>Destination Y: <strong>{portalY.trim() || "Unknown"}</strong> · frame base Y: <strong>{portalBaseY || "128"}</strong></p>
                <button onClick={() => copyText(`${parsedPortal.rounded.x} ${portalBaseY || 128} ${parsedPortal.rounded.z}`)}>Copy calculated coordinates</button>
              </div>
            ) : <p className="tool-message">Enter valid X and Z coordinates.</p>}
            <div className="portal-save">
              <input placeholder="Portal label" value={portalLabel} onChange={(event) => setPortalLabel(event.target.value)} />
              <button onClick={savePortalPair} disabled={!parsedPortal}>Save portal pair</button>
            </div>
            {portalConflicts.length > 0 && (
              <div className="conflict-warning"><strong>Possible linking conflict</strong>{portalConflicts.map((portal) => <span key={portal.id}>{portal.label} is already near the calculated target.</span>)}</div>
            )}
            <p className="calculator-note">These X/Z values are the ideal equivalent location. Existing nearby portals can still take priority during portal search and linking. Nether scaling does not apply to End locations.</p>
          </div>

          <div className="saved-portals-card">
            <h3>Saved portal pairs</h3>
            {savedPortals.length ? (
              <ul>{savedPortals.map((portal) => (
                <li key={portal.id}><span><strong>{portal.label}</strong><small>OW {portal.overworld.x}, {portal.overworld.z} · Nether {portal.nether.x}, {portal.nether.z}</small></span><button onClick={() => setSavedPortals((current) => current.filter((item) => item.id !== portal.id))}>Remove</button></li>
              ))}</ul>
            ) : <p>No portal pairs saved yet. Saving them enables nearby-link conflict warnings.</p>}
          </div>
        </div>
      </section>

      <section className="verification-section">
        <div className="section-heading"><p className="minecraft-eyebrow">Verification record</p><h2>Coordinate coverage and limitations</h2></div>
        <div className="verification-grid">
          <article><strong>Primary source</strong><p>Every enabled marker was copied directly from SeedLander for seed <code>{WORLD_SEED}</code>, Java Edition and version {WORLD_VERSION}. SeedLander coordinates were not replaced with another generator.</p></article>
          <article><strong>Spawn verification</strong><p>World spawn remains X {WORLD_SPAWN.x}, Z {WORLD_SPAWN.z} from SeedLander. <a href={SEEDSGG_URL} target="_blank" rel="noreferrer">Seeds.gg</a> independently reports the same predicted spawn for the exact seed and version.</p></article>
          <article><strong>Slime chunks</strong><p>The interactive overlay reproduces Java&apos;s seeded slime-chunk RNG without converting the world seed to a Number. Nearby results were cross-checked against <a href="https://www.seeds.gg/slime-chunk-finder" target="_blank" rel="noreferrer">Seeds.gg</a>, <a href="https://mcseedview.com/tools/slime-chunk-finder" target="_blank" rel="noreferrer">MC Seed View</a> and an independent Java-RNG calculation. The nearest checked chunks begin at chunk −32, −10 (block −512, −160) and chunk −30, −8 (block −480, −128).</p></article>
          <article><strong>Seeds.gg reference layers</strong><p><a href={SEEDSGG_URL} target="_blank" rel="noreferrer">Terrain and biomes</a> open the exact seeded Seeds.gg map. Ravine, geode, dungeon and fossil links open their specialist finders; their approximate or potential points are intentionally excluded from verified markers.</p></article>
          <article><strong>Alternative-source structure markers</strong><p>None. No missing structure type completed three independent Java 26.2 coordinate checks, so Seeds.gg-only structure predictions are not shown in the closest-unlooted list.</p></article>
          <article><strong>Unresolved types</strong><ul>{unavailableCategories.map((category) => <li key={category.id}><b>{category.name}</b> — {category.limitation}</li>)}</ul></article>
          <article><strong>Stored verification data</strong><p>Each marker retains the source URL, verification date, SeedLander-reported X/Z pair, unchanged final X/Z pair and direct-source method.</p></article>
        </div>
      </section>

      <footer className="minecraft-footer">Pelmeniicc Wiki · Minecraft Java {WORLD_VERSION} · Seed stored exactly as <code>{WORLD_SEED}</code></footer>
    </main>
  );
}
