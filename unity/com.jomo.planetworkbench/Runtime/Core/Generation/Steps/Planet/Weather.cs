using System;

namespace Jomo.PlanetWorkbench.Generation
{
    /// <summary>steps/planet/weather.ts</summary>
    static class Weather
    {
        /// <summary>
        /// Cloud cover and storminess, from the air, water, temperature and spin
        /// the planet already has, plus its weather hazards. Both are 0..1. Runs
        /// after the hazards, which it reads.
        /// </summary>
        public static void Roll(Gen g, Planet p, Rng rng)
        {
            var c = g.C.Planet;
            var def = c.PlanetTypeTable[p.PlanetType];
            var t = p.TemperatureRange;
            var composition = p.Atmosphere.Composition;
            var pressure = p.Atmosphere.Pressure;

            // Moisture: open sea evaporates, more so when warm; ice adds a little.
            double sea = 0;
            foreach (var b in p.Biomes)
                if (g.IsSeaBiome(b.Biome)) sea += b.Share;
            var warmth = Gen.Clamp((t.Mean + 20) / 50.0, 0, 1);
            var moisture = Gen.Clamp(sea * (0.5 + 0.5 * warmth) + Math.Max(0, p.WaterCoverage - sea) * 0.15, 0, 1);

            // Cloud: water clouds and hazes (smog, sulfur, spores) overlap; the air sets how much it can carry.
            var haze = c.HazeByComposition[composition];
            var cloudy = 1 - (1 - moisture) * (1 - haze);
            var cloud = c.CloudByPressure[pressure] * (0.15 + 0.85 * cloudy) * (def.CloudBias ?? 1)
                * Math.Exp(rng.Fork("cloud").Normal(0, 0.2));
            p.CloudCover = Gen.Round(Gen.Clamp(cloud, 0, 1), 2);

            // Storms: the air sets how much energy weather can have; moisture, seasons,
            // temperature contrast and fast spin (or the fixed day-night contrast of a
            // tidally locked world) drive it. Weather hazards add their share by severity.
            var seasons = g.Values(E.Seasonality.Key);
            var season = (double)g.IndexOf(E.Seasonality.Key, p.Seasonality) / (seasons.Count - 1);
            var contrast = Gen.Clamp((t.Max - t.Min) / 120.0, 0, 1);
            var spin = p.TidallyLocked ? 0.7 : Gen.Clamp(24 / p.DayLengthHours, 0, 2) / 2;
            var drivers = 0.2 + 0.4 * moisture + 0.15 * season + 0.15 * contrast + 0.1 * spin;
            var severities = g.Values(E.Severity.Key);
            double hazardStorm = 0;
            foreach (var h in p.Hazards)
                hazardStorm += (g.C.Geography.HazardTable[h.Type].Storminess ?? 0) * (g.IndexOf(E.Severity.Key, h.Severity) + 1) / severities.Count;
            var storm = c.StormByPressure[pressure] * drivers * (def.StormBias ?? 1) * Math.Exp(rng.Fork("storm").Normal(0, 0.2))
                + hazardStorm;
            p.Storminess = Gen.Round(Gen.Clamp(storm, 0, 1), 2);
        }
    }
}
