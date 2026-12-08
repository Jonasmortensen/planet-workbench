import { CONFIG } from '../../config';
import {
  BIOME_TABLE, DENSITY_BY_TECH, PLANET_TYPE_TABLE, POLITICAL_STRUCTURE_TABLE, TECH_WEIGHTS_BY_ORIGIN, TERRAIN_TABLE,
} from '../../content';
import type { Rng } from '../../rng';
import { habitability } from '../../rules/habitability';
import type { PlanetBundle } from '../../types/entities';
import { POLITICAL_STRUCTURES, STABILITY_LEVELS, TECH_LEVELS, WEALTH_LEVELS } from '../../types/enums';
import { biased, clamp, roundSig, scaleAt } from '../util';
import { techIndex } from '../../rules/tech';

export function rollTech(bundle: PlanetBundle, rng: Rng): void {
  const p = bundle.planet;
  const minTech = PLANET_TYPE_TABLE[p.planet_type].minTech ?? 'primitive';
  const byOrigin = TECH_WEIGHTS_BY_ORIGIN[p.settlement_origin];
  const weights = TECH_LEVELS.map((t) => ({ value: t, weight: techIndex(t) >= techIndex(minTech) ? byOrigin[t] : 0 }));
  p.tech_level = weights.some((w) => w.weight > 0) ? rng.weighted(weights) : minTech;
}

/** Population, political structure and stability. */
export function rollSociety(bundle: PlanetBundle, rng: Rng): void {
  const p = bundle.planet;
  const def = PLANET_TYPE_TABLE[p.planet_type];

  // Population
  const popRng = rng.fork('population');
  const area = 4 * Math.PI * p.radius_km * p.radius_km;
  const landBiomes = p.biomes.filter((b) => BIOME_TABLE[b.biome].water !== 'sea');
  const landShare = landBiomes.reduce((a, b) => a + b.share, 0);
  const landTerrains = p.terrains.filter((t) => TERRAIN_TABLE[t.terrain].water !== 'sea');
  const livable = landShare > 0 ? habitability(landBiomes, landTerrains) : 0.05;
  const interior = p.planet_type === 'hollow' ? 2 : 1;
  const seaLiving = p.tech_level === 'space_faring' ? (1 - landShare) * 0.05 : 0;
  const originFactor = p.settlement_origin === 'colonial'
    ? popRng.float(0.01, 0.35)
    : p.settlement_origin === 'lost_colony' ? popRng.float(0.01, 0.2) : 1;
  const mainSpecies = bundle.species[p.species[0].species_id];
  const comfortable = p.temperature_range.mean >= mainSpecies.comfort_temperature[0]
    && p.temperature_range.mean <= mainSpecies.comfort_temperature[1];
  // Peoples who cannot breathe the air live in domes and habitats.
  const breathable = mainSpecies.breathes.includes(p.atmosphere.composition) ? 1 : 0.08;
  const airless = p.atmosphere.pressure === 'none' || p.atmosphere.pressure === 'trace' ? 0.5 : 1;
  const raw = area * (landShare * interior + seaLiving) * livable
    * DENSITY_BY_TECH[p.tech_level] * (def.populationFactor ?? 1) * originFactor
    * (comfortable ? 1 : 0.3) * breathable * airless * Math.exp(popRng.normal(0, 0.5));
  p.population = Math.max(5000, roundSig(raw, 3));

  // Political structure: tech sets the baseline; small populations rarely fragment.
  const polRng = rng.fork('politics');
  const structure = polRng.weightedBy(POLITICAL_STRUCTURES, (s) => {
    let w = POLITICAL_STRUCTURE_TABLE[s].weightByTech[p.tech_level];
    if (p.population < 200_000 && s === 'fragmented') w = 0;
    if (p.population < 200_000 && s === 'federation') w *= 0.3;
    if (p.population < 2_000_000 && s === 'unified') w *= 2;
    if (p.settlement_origin === 'lost_colony' && s === 'fragmented') w *= 1.5;
    return w;
  });
  p.political_structure = structure;
  const [cMin, cMax] = CONFIG.countryCount[structure];
  p.country_count = polRng.int(cMin, cMax);
  p.stability = polRng.weighted(biased(STABILITY_LEVELS, POLITICAL_STRUCTURE_TABLE[structure].stability));
  p.world_government = POLITICAL_STRUCTURE_TABLE[structure].hasWorldGovernment
    ? { name: '', leader_title: '', leader_npc_id: null }
    : null;

}

/** Wealth, from tech and stability. */
export function rollEconomy(bundle: PlanetBundle, rng: Rng): void {
  const p = bundle.planet;
  const wRng = rng.fork('wealth');
  const wealthScore = 0.7 + techIndex(p.tech_level) * 1.05 + STABILITY_LEVELS.indexOf(p.stability) * 0.25 - 1.6 + wRng.normal(0, 0.7);
  p.wealth_level = scaleAt(WEALTH_LEVELS, clamp(wealthScore, 0, WEALTH_LEVELS.length - 1));
}
