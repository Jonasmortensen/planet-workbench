import { LINK_TYPE_TABLE, SETTLEMENT_TYPE_TABLE, techWithin } from '../content';
import type { Rng } from '../rng';
import { hasLiquidWater } from '../rules/physical';
import { techIndex } from '../rules/tech';
import type { PlanetBundle, Settlement } from '../types/entities';
import { LINK_TYPES, TECH_LEVELS, type LinkType } from '../types/enums';
import type { Distribution } from '../types/placement';
import { dist, spanningTree } from './geometry';

/**
 * Society stage, first step: connections between settlements, from the
 * positions the distribution system chose. A spanning tree inside each
 * country plus a few extra short links, then border crossings between
 * neighboring countries. Always symmetric.
 */
export function generateConnectionsStep(bundle: PlanetBundle, rng: Rng, distribution: Distribution): void {
  const at = (s: Settlement) => distribution.settlements[s.id];
  const link = (a: Settlement, b: Settlement, r: Rng) => {
    if (a.id === b.id || a.connections.some((c) => c.settlement_id === b.id)) return;
    const type = linkType(a, b, bundle, r);
    a.connections.push({ settlement_id: b.id, link_type: type });
    b.connections.push({ settlement_id: a.id, link_type: type });
  };
  const surface = (s: Settlement) => s.settlement_type !== 'orbital_station';

  for (const country of Object.values(bundle.countries)) {
    const r = rng.fork(country.id);
    const all = Object.values(bundle.settlements).filter((s) => s.country_id === country.id);
    const ground = all.filter(surface);
    const points = ground.map(at);
    for (const [i, j] of spanningTree(points)) link(ground[i], ground[j], r);
    for (let i = 0; i < ground.length; i++) {
      for (let j = i + 1; j < ground.length; j++) {
        if (dist(points[i], points[j]) < 0.08 && r.chance(0.3)) link(ground[i], ground[j], r);
      }
    }
    // Orbital stations dock with the capital (or the nearest ground settlement).
    const capital = bundle.settlements[country.capital_settlement_id!];
    for (const st of all.filter((s) => !surface(s))) {
      const anchor = surface(capital) ? capital : ground[0] ?? capital;
      link(st, anchor, r);
    }
  }

  // Border crossings
  for (const country of Object.values(bundle.countries)) {
    for (const nid of country.neighbor_ids) {
      if (nid < country.id) continue;
      const r = rng.fork(`${country.id}:${nid}`);
      const mine = Object.values(bundle.settlements).filter((s) => s.country_id === country.id && surface(s));
      const theirs = Object.values(bundle.settlements).filter((s) => s.country_id === nid && surface(s));
      let best: [Settlement, Settlement] | null = null;
      let bestD = Infinity;
      for (const a of mine) for (const b of theirs) {
        const d = dist(at(a), at(b));
        if (d < bestD) { bestD = d; best = [a, b]; }
      }
      if (best) link(best[0], best[1], r);
    }
  }
}

function linkType(a: Settlement, b: Settlement, bundle: PlanetBundle, rng: Rng): LinkType {
  const p = bundle.planet;
  const tech = TECH_LEVELS[Math.min(techIndex(bundle.countries[a.country_id].tech_level), techIndex(bundle.countries[b.country_id].tech_level))];
  // Only what a settlement type implies (an orbital station is in orbit); local terrain is the placement system's.
  const terrains = [a, b].flatMap((s) => SETTLEMENT_TYPE_TABLE[s.settlement_type].terrains ?? []);
  const biomes = [a, b].flatMap((s) => bundle.countries[s.country_id].biomes.map((x) => x.biome));
  if (terrains.includes('orbit')) return tech === 'space_faring' ? 'orbital_shuttle' : 'air_route';
  const water = hasLiquidWater(p);
  return rng.weightedBy(LINK_TYPES, (t) => {
    const d = LINK_TYPE_TABLE[t];
    if (!techWithin(tech, d.minTech, d.maxTech)) return 0;
    let w = d.weight;
    if (t === 'orbital_shuttle') return 0;
    if (t === 'portal' && p.precursor_presence !== 'active_tech') return 0;
    if ((t === 'sea_route' || t === 'river') && !water) return 0;
    if (t === 'tunnel' && terrains.some((x) => x === 'underground' || x === 'submerged' || x === 'mountain')) w *= 6;
    if (t === 'sea_route' && terrains.some((x) => x === 'coastal' || x === 'island' || x === 'submerged' || x === 'delta')) w *= 4;
    if (t === 'river' && terrains.some((x) => x === 'riverside' || x === 'delta' || x === 'lakeside')) w *= 4;
    if (t === 'air_route' && terrains.includes('floating')) w *= 6;
    if (t === 'caravan_trail' && biomes.some((x) => ['desert', 'dunes', 'steppe', 'salt_flats', 'savanna'].includes(x))) w *= 3;
    return w;
  });
}
