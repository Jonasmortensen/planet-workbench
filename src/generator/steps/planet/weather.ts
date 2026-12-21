import { CLOUD_BY_PRESSURE, HAZARD_TABLE, HAZE_BY_COMPOSITION, PLANET_TYPE_TABLE, STORM_BY_PRESSURE } from '../../content';
import type { Rng } from '../../rng';
import { isSeaBiome } from '../../rules/physical';
import type { Planet } from '../../types/entities';
import { SEASONALITY_LEVELS, SEVERITY_LEVELS } from '../../types/enums';
import { clamp, round } from '../util';

/**
 * Cloud cover and storminess, from the air, water, temperature and spin the
 * planet already has, plus its weather hazards. Both are 0..1. Runs after
 * the hazards, which it reads.
 */
export function rollWeather(p: Planet, rng: Rng): void {
  const def = PLANET_TYPE_TABLE[p.planet_type];
  const { min, mean, max } = p.temperature_range;
  const { composition, pressure } = p.atmosphere;

  // Moisture: open sea evaporates, more so when warm; ice adds a little.
  const sea = p.biomes.filter((b) => isSeaBiome(b.biome)).reduce((a, b) => a + b.share, 0);
  const warmth = clamp((mean + 20) / 50, 0, 1);
  const moisture = clamp(sea * (0.5 + 0.5 * warmth) + Math.max(0, p.water_coverage - sea) * 0.15, 0, 1);

  // Cloud: water clouds and hazes (smog, sulfur, spores) overlap; the air sets how much it can carry.
  const haze = HAZE_BY_COMPOSITION[composition];
  const cloudy = 1 - (1 - moisture) * (1 - haze);
  const cloud = CLOUD_BY_PRESSURE[pressure] * (0.15 + 0.85 * cloudy) * (def.cloudBias ?? 1)
    * Math.exp(rng.fork('cloud').normal(0, 0.2));
  p.cloud_cover = round(clamp(cloud, 0, 1), 2);

  // Storms: the air sets how much energy weather can have; moisture, seasons,
  // temperature contrast and fast spin (or the fixed day-night contrast of a
  // tidally locked world) drive it. Weather hazards add their share by severity.
  const season = SEASONALITY_LEVELS.indexOf(p.seasonality) / (SEASONALITY_LEVELS.length - 1);
  const contrast = clamp((max - min) / 120, 0, 1);
  const spin = p.tidally_locked ? 0.7 : clamp(24 / p.day_length_hours, 0, 2) / 2;
  const drivers = 0.2 + 0.4 * moisture + 0.15 * season + 0.15 * contrast + 0.1 * spin;
  const hazardStorm = p.hazards.reduce(
    (a, h) => a + (HAZARD_TABLE[h.type].storminess ?? 0) * (SEVERITY_LEVELS.indexOf(h.severity) + 1) / SEVERITY_LEVELS.length,
    0,
  );
  const storm = STORM_BY_PRESSURE[pressure] * drivers * (def.stormBias ?? 1) * Math.exp(rng.fork('storm').normal(0, 0.2))
    + hazardStorm;
  p.storminess = round(clamp(storm, 0, 1), 2);
}
