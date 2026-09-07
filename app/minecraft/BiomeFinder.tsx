"use client";

import { useEffect, useMemo, useState } from "react";
import { DIMENSION_LABELS, type Dimension } from "./data";
import { BIOMES, matchBiomes, type Biome } from "./biome-catalogue";
import { BIOME_COVERAGE, decodeBiomeIndex, distanceToCoverageEdge, findNearestBiomes } from "./biome-search.mjs";

type Point = { x: number; z: number };
type BiomeIndex = ReturnType<typeof decodeBiomeIndex>;
export type BiomeResult = { biome: Biome; dimension: Dimension; x: number; z: number; distance: number };
type LookupState = { dimension: Dimension; index?: BiomeIndex; error?: string };
const indexes = new Map<Dimension, Promise<BiomeIndex>>();

function loadIndex(dimension: Dimension) {
  const cached = indexes.get(dimension);
  if (cached) return cached;
  const request = fetch(`/minecraft-layers/${dimension}-biome-index.bin`).then(async (response) => {
    if (!response.ok) throw new Error(`Biome data could not be loaded (${response.status}).`);
    return decodeBiomeIndex(new Uint8Array(await response.arrayBuffer()), dimension);
  });
  indexes.set(dimension, request);
  void request.catch(() => { if (indexes.get(dimension) === request) indexes.delete(dimension); });
  return request;
}

export function useBiomeSearch(dimension: Dimension, origin: Point) {
  const [state, setState] = useState<LookupState>({ dimension });
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    let cancelled = false;
    loadIndex(dimension).then(
      (index) => { if (!cancelled) setState({ dimension, index }); },
      () => { if (!cancelled) setState({ dimension, error: "The biome index could not be loaded. Check your connection and retry." }); },
    );
    return () => { cancelled = true; };
  }, [dimension, revision]);
  const index = state.dimension === dimension ? state.index : undefined;
  const results = useMemo<BiomeResult[]>(() => index ? findNearestBiomes(index, origin).flatMap((result) => {
    const biome = BIOMES.find((item) => item.id === result.biomeId && item.dimension === dimension);
    return biome ? [{ biome, dimension, x: result.x, z: result.z, distance: result.distance }] : [];
  }) : [], [index, dimension, origin]);
  return {
    results,
    loading: !index && !(state.dimension === dimension && state.error),
    error: state.dimension === dimension ? state.error : undefined,
    coverage: BIOME_COVERAGE[dimension],
    edgeDistance: distanceToCoverageEdge(BIOME_COVERAGE[dimension], origin),
    retry: () => {
      indexes.delete(dimension);
      setState({ dimension });
      setRevision((value) => value + 1);
    },
  };
}

type Props = {
  dimension: Dimension;
  origin: Point;
  currentX: string;
  currentZ: string;
  setCurrentX: (value: string) => void;
  setCurrentZ: (value: string) => void;
  setCurrentLocation: () => void;
  useMapCentre: () => void;
  search: ReturnType<typeof useBiomeSearch>;
  selectedId: number | null;
  onShow: (result: BiomeResult) => void;
  onClear: () => void;
  onRoute: (result: BiomeResult) => void;
};

export default function BiomeFinder({ dimension, origin, currentX, currentZ, setCurrentX, setCurrentZ, setCurrentLocation, useMapCentre, search, selectedId, onShow, onClear, onRoute }: Props) {
  const [queries, setQueries] = useState<Record<Dimension, string>>({ overworld: "", nether: "", end: "" });
  const query = queries[dimension];
  const [selections, setSelections] = useState<Record<Dimension, number[]>>({ overworld: [29], nether: [172], end: [42] });
  const [message, setMessage] = useState("");
  const selected = selections[dimension];
  const choices = matchBiomes(dimension, query);
  const chosenBiomes = BIOMES.filter((biome) => biome.dimension === dimension && selected.includes(biome.id));
  const results = search.results.filter((result) => selected.includes(result.biome.id));
  const missing = chosenBiomes.filter((biome) => !search.results.some((result) => result.biome.id === biome.id));
  const format = (number: number) => new Intl.NumberFormat("en-GB", { maximumFractionDigits: 0 }).format(number);
  const maxX = search.coverage.minX + (search.coverage.width - 1) * search.coverage.step;
  const maxZ = search.coverage.minZ + (search.coverage.height - 1) * search.coverage.step;
  const validCoordinates = currentX.trim() !== "" && currentZ.trim() !== ""
    && Number.isFinite(Number(currentX)) && Number.isFinite(Number(currentZ));
  const locationChanged = Number(currentX) !== origin.x || Number(currentZ) !== origin.z;

  function toggle(id: number) {
    setSelections((previous) => ({ ...previous, [dimension]: previous[dimension].includes(id)
      ? previous[dimension].filter((item) => item !== id) : [...previous[dimension], id] }));
    if (selectedId === id) onClear();
  }

  async function copy(result: BiomeResult) {
    try {
      await navigator.clipboard.writeText(`${result.x} ${result.z}`);
      setMessage(`${result.biome.name} coordinates copied.`);
    } catch {
      setMessage(`Copy unavailable. Select these coordinates: ${result.x} ${result.z}`);
    }
  }

  return (
    <div className="biome-finder">
      <p className="biome-intro">Pick biomes to find their nearest mapped locations from your current position.</p>
      <form className="biome-location" onSubmit={(event) => { event.preventDefault(); setCurrentLocation(); }}>
        <label htmlFor="biome-current-x">Your X<input id="biome-current-x" inputMode="decimal" required value={currentX} onChange={(event) => setCurrentX(event.target.value)} /></label>
        <label htmlFor="biome-current-z">Your Z<input id="biome-current-z" inputMode="decimal" required value={currentZ} onChange={(event) => setCurrentZ(event.target.value)} /></label>
        <button type="submit" disabled={!validCoordinates}>Set current location</button>
        <button type="button" onClick={useMapCentre}>Use map centre</button>
      </form>
      {!validCoordinates && <p className="biome-warning" role="status">Enter valid X and Z numbers. Results still use your last saved position.</p>}
      {validCoordinates && locationChanged && <p className="biome-note" role="status">Press “Set current location” to search from these coordinates.</p>}
      <p className="origin-readout biome-origin"><strong>{DIMENSION_LABELS[dimension]} origin</strong><span>X {format(origin.x)}, Z {format(origin.z)}</span></p>
      <p className="biome-note">Uses your saved location (initially the dimension’s spawn/origin). Enter your in-game coordinates to update it.</p>

      <label className="field-label" htmlFor="biome-query">Pick biomes<input id="biome-query" type="search" placeholder="Search biomes or trees…" value={query} onChange={(event) => setQueries((previous) => ({ ...previous, [dimension]: event.target.value }))} /></label>
      <div className="biome-selection-summary"><span>{selected.length} selected</span><button onClick={() => { setSelections((previous) => ({ ...previous, [dimension]: [] })); onClear(); }}>Clear selection</button></div>
      <div className="biome-options" role="group" aria-label={`${DIMENSION_LABELS[dimension]} biomes`}>
        {choices.map((biome) => (
          <label key={biome.id} className={selected.includes(biome.id) ? "chosen" : ""}>
            <input type="checkbox" checked={selected.includes(biome.id)} onChange={() => toggle(biome.id)} />
            <i className="biome-swatch" style={{ background: biome.color }} aria-hidden="true" />
            <span>{biome.name}{biome.cave && <small>Map samples only · underground search incomplete</small>}</span>
          </label>
        ))}
        {!choices.length && <p className="biome-note">No matching biomes in {DIMENSION_LABELS[dimension]}. Try another name or clear the search.</p>}
      </div>
      {chosenBiomes.length > 0 && <div className="biome-chips">{chosenBiomes.map((biome) => <button key={biome.id} onClick={() => toggle(biome.id)} aria-label={`Remove ${biome.name}`}>{biome.name} <span aria-hidden="true">×</span></button>)}</div>}

      <h3 className="biome-results-heading">Closest biomes <small>Predicted</small></h3>
      <p className="biome-note">Nearest sampled X/Z for each selection, sorted by straight-line distance. {search.coverage.step}-block sampling; biome edges may be closer.</p>
      <p className="biome-note">Map predictions use a generation baseline older than Java 26.2.</p>
      {search.edgeDistance === 0 && <p className="biome-warning">Your position is at or outside the indexed area. Results only cover the map range below; closer biomes may exist beyond it.</p>}
      {search.loading && <p className="biome-note" role="status">Loading {DIMENSION_LABELS[dimension]} biome data…</p>}
      {search.error && <div className="biome-error" role="alert"><p>{search.error}</p><button onClick={search.retry}>Retry biome search</button></div>}
      {!selected.length && <p className="biome-note">Select a biome above to find its closest mapped location.</p>}
      {!search.loading && !search.error && (
        <>
          <ol className="closest-list biome-results" aria-label="Closest selected biomes">
            {results.map((result) => (
              <li key={result.biome.id} className={selectedId === result.biome.id ? "selected" : ""}>
                <button className="closest-main" onClick={() => onShow(result)}>
                  <i style={{ background: result.biome.color }} aria-hidden="true">♧</i>
                  <span><strong>{result.biome.name}</strong><small>{DIMENSION_LABELS[dimension]} · X {result.x}, Z {result.z}</small><em>{format(result.distance)} blocks from you</em></span>
                </button>
                {result.biome.cave && <p className="biome-note">Cave-biome map sample; Y unknown. This does not locate the nearest cave at every depth.</p>}
                {result.distance > search.edgeDistance && <p className="biome-note">A closer match may exist beyond map coverage.</p>}
                <div className="closest-actions">
                  <button onClick={() => onShow(result)}>Show on map</button>
                  <button onClick={() => void copy(result)}>Copy X/Z</button>
                  {dimension === "overworld" && <button onClick={() => onRoute(result)}>Nether route</button>}
                </div>
              </li>
            ))}
          </ol>
          {missing.map((biome) => <p className="biome-note" key={biome.id}><strong>{biome.name}:</strong> no matching sample in this mapped area. This does not mean the biome is absent from your world.</p>)}
        </>
      )}
      <p className="biome-copy-message" role="status">{message}</p>
      <details className="biome-coverage">
        <summary>Search coverage & accuracy</summary>
        <p>X {format(search.coverage.minX)} to {format(maxX)} · Z {format(search.coverage.minZ)} to {format(maxZ)}.</p>
        <p>Source: the site’s Cubiomes biome index, using the exact seed text. Biome IDs are searched individually, even when map colours are shared.</p>
        <p>{dimension === "overworld" ? "Surface-approximation samples, not a full underground search. Destination Y is unknown." : "Biome samples at Y 64; this is not a safe arrival-height recommendation."}</p>
        <p>The generation baseline predates Java 26.2. These are map predictions, not exact 26.2 world exports.</p>
      </details>
    </div>
  );
}
