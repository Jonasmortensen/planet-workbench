import { CONFIG } from '../config';
import {
  ADJECTIVES, GOVERNMENT_SEATS, LAND_USE_BASE, LAND_USE_BY_GARRISON, LAND_USE_BY_INDUSTRY, LAND_USE_BY_MARKET, LAND_USE_BY_MILITARY_STRENGTH,
  LAND_USE_BY_TECH, NOUNS, POI_TABLE, SETTLEMENT_TYPE_TABLE, eligible,
} from '../content';
import { fillPattern, makeBareName, pickPattern } from '../naming';
import { normalizeShares, type Rng } from '../rng';
import { sizedSignificance } from '../rules/places';
import type { PlanetBundle, PointOfInterest, Settlement } from '../types/entities';
import { LAND_USES, POI_SIGNIFICANCES, POI_TYPES, type LandUse, type PoiType } from '../types/enums';
import { settlementContext } from './context';

/**
 * Settlements stage, after the settlements: each one's land use, and its key
 * buildings (factories, warehouses, barracks, the town hall), picked from
 * that land use, its industries and its country's tech. They are points of
 * interest marked key_building; the society stage puts people to work in
 * them rather than opening another of the same type.
 */
export function generateKeyBuildingsStep(bundle: PlanetBundle, rng: Rng): void {
  const ids = { poi: Object.keys(bundle.pois).length };
  for (const s of Object.values(bundle.settlements)) {
    const r = rng.fork(s.id);
    s.land_use = rollLandUse(bundle, r.fork('land_use'), s);
    placeKeyBuildings(bundle, r.fork('buildings'), s, ids);
  }
}

/** Shares of the area by use: type, tech, industries, market, garrison and the country's military, with some noise. */
function rollLandUse(b: PlanetBundle, rng: Rng, s: Settlement): Record<LandUse, number> {
  const country = b.countries[s.country_id];
  const def = SETTLEMENT_TYPE_TABLE[s.settlement_type];
  const weights = LAND_USES.map((u) => {
    let w = LAND_USE_BASE[u] * (def.landUse?.[u] ?? 1) * (LAND_USE_BY_TECH[country.tech_level][u] ?? 1);
    for (const ind of s.primary_industries) w += LAND_USE_BY_INDUSTRY[ind][u] ?? 0;
    if (u === 'commercial') w *= LAND_USE_BY_MARKET[s.market_size];
    if (u === 'military') w *= LAND_USE_BY_GARRISON[s.garrison_strength] * LAND_USE_BY_MILITARY_STRENGTH[country.military_strength];
    return w * Math.exp(rng.normal(0, 0.2));
  });
  const shares = normalizeShares(weights);
  return Object.fromEntries(LAND_USES.map((u, i) => [u, shares[i]])) as Record<LandUse, number>;
}

/**
 * Distinct key building types, more for bigger places. A town's seat of
 * government comes first, then a building for each of its industries; each
 * other building draws a land use by its share, then a type of that use by
 * its weight and the settlement's industries.
 */
function placeKeyBuildings(b: PlanetBundle, rng: Rng, s: Settlement, ids: { poi: number }): void {
  const size = SETTLEMENT_TYPE_TABLE[s.settlement_type].size;
  const candidates = POI_TYPES.filter((t) => POI_TABLE[t].key && !POI_TABLE[t].wildOnly && POI_TABLE[t].minSize <= size);
  const pool = eligible(candidates, POI_TABLE, settlementContext(b, s), (_t, d) => {
    const key = d.key!;
    const boost = s.primary_industries.reduce((a, i) => a + (key.industries?.[i] ?? 0), 0);
    return key.weight * (1 + boost);
  });
  const count = rng.int(...CONFIG.settlement.keyBuildings[size]);
  const types: PoiType[] = [];
  const seat = size >= 2 ? GOVERNMENT_SEATS[s.governing_body].find((t) => pool.some((e) => e.value === t)) : undefined;
  if (seat) types.push(seat);
  // Then a building for each of its industries, in order, while there is room.
  for (const ind of s.primary_industries) {
    if (types.length >= count) break;
    const serves = pool.filter((e) => !types.includes(e.value) && (POI_TABLE[e.value].key!.industries?.[ind] ?? 0) > 0);
    if (serves.length) types.push(rng.weightedBy(serves, (e) => e.weight * POI_TABLE[e.value].key!.industries![ind]!).value);
  }
  while (types.length < count) {
    const left = pool.filter((e) => !types.includes(e.value));
    const uses = LAND_USES.filter((u) => left.some((e) => POI_TABLE[e.value].key!.landUse === u));
    if (uses.length === 0) break;
    const use = rng.weightedBy(uses, (u) => s.land_use[u]);
    types.push(rng.weighted(left.filter((e) => POI_TABLE[e.value].key!.landUse === use)));
  }
  const ph = b.languages[s.languages[0]].phonology;
  const used = new Set(s.poi_ids.map((id) => b.pois[id].name));
  types.forEach((type, k) => {
    const pr = rng.fork(`building:${k}`);
    const def = POI_TABLE[type];
    let name = '';
    for (let i = 0; i < 6 && (!name || used.has(name)); i++) {
      const nr = pr.fork(`name:${i}`);
      name = fillPattern(pickPattern(nr, def.namePatterns), {
        adjective: () => nr.pick(ADJECTIVES), noun: () => nr.pick(NOUNS), noun2: () => nr.pick(NOUNS),
        root: () => makeBareName(ph, nr, 2), family: () => makeBareName(ph, nr, 2),
      });
    }
    used.add(name);
    const id = `poi_${ids.poi++}`;
    const poi: PointOfInterest = {
      id, seed: pr.childSeed(id), settlement_id: s.id, near_settlement_id: null, status: 'in_use', name, type,
      significance: POI_SIGNIFICANCES[Math.max(0, Math.min(3, sizedSignificance(type, size)))],
      owner_npc_id: null, organization_id: null, key_building: true, description: '',
    };
    b.pois[id] = poi;
    s.poi_ids.push(id);
  });
}
