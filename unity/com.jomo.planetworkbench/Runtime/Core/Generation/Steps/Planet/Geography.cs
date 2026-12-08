using System;
using System.Collections.Generic;

namespace Jomo.PlanetWorkbench.Generation
{
    /// <summary>steps/planet/geography.ts</summary>
    static class Geography
    {
        /// <summary>Assign biome shares. Sea biomes take the water share; land biomes split the rest.</summary>
        public static void RollBiomes(Gen g, Planet p, Rng rng)
        {
            var def = g.C.Planet.PlanetTypeTable[p.PlanetType];
            var biomeTable = g.C.Biomes.BiomeTable;
            var t = p.TemperatureRange;
            double min = t.Min, mean = t.Mean, max = t.Max;
            var water = p.WaterCoverage;
            // Without real air pressure, surface water can only exist as ice.
            var airless = p.Atmosphere.Pressure == E.AtmospherePressure.None || p.Atmosphere.Pressure == E.AtmospherePressure.Trace;
            var liquidState = water < 0.005 ? "none" : mean < -20 || airless ? "frozen" : mean > 100 ? "boiled" : "liquid";
            var liquid = liquidState == "liquid";

            var shares = new List<WeightedEntry<string>>();

            // Sea biomes
            if (water >= 0.005)
            {
                if (liquid)
                {
                    var iceFraction = Clamp01((-min - 10) / 80) * 0.5;
                    var ice = water * iceFraction;
                    var open = water - ice;
                    var sRng = rng.Fork("sea");
                    var reefFraction = mean > 18 ? sRng.Float(0.03, 0.15) : 0;
                    var shallowFraction = sRng.Float(0.08, 0.3);
                    shares.Add(new WeightedEntry<string>(E.Biome.Ocean, open * (1 - reefFraction - shallowFraction)));
                    shares.Add(new WeightedEntry<string>(E.Biome.ShallowSea, open * shallowFraction));
                    if (reefFraction > 0) shares.Add(new WeightedEntry<string>(E.Biome.Reef, open * reefFraction));
                    if (ice > 0.005) shares.Add(new WeightedEntry<string>(E.Biome.IceSheet, ice));
                }
                else if (liquidState == "frozen")
                {
                    shares.Add(new WeightedEntry<string>(E.Biome.IceSheet, water));
                }
                // "boiled" water was already reduced to near zero in the physical step.
            }

            // Land biomes
            double seaTotal = 0;
            foreach (var s in shares) seaTotal += s.Weight;
            var land = 1 - seaTotal;
            var lRng = rng.Fork("land");
            var biomes = g.Values(E.Biome.Key);
            var candidates = new List<string>();
            foreach (var b in biomes)
            {
                var bd = biomeTable[b];
                if (bd.Water == "sea") continue;
                if (def.Biomes.GetOr(b, 0) <= 0) continue;
                if (bd.Water == "wet" && !liquid) continue;
                if (bd.Temp.Min <= max && bd.Temp.Max >= min) candidates.Add(b);
            }
            if (land > 0.005)
            {
                var pool = new List<WeightedEntry<string>>();
                foreach (var b in candidates) pool.Add(new WeightedEntry<string>(b, def.Biomes[b]));
                if (pool.Count == 0)
                {
                    // Nothing fits the climate: fall back to the type's most typical dry biome.
                    var dry = new List<string>();
                    foreach (var b in biomes)
                        if (biomeTable[b].Water != "sea" && biomeTable[b].Water != "wet") dry.Add(b);
                    Js.Sort(dry, (a, b) => def.Biomes.GetOr(b, 0) - def.Biomes.GetOr(a, 0));
                    pool.Add(new WeightedEntry<string>(dry[0], 1));
                }
                var n = Math.Min(pool.Count, lRng.Int(2, 6));
                var chosen = lRng.WeightedSample(pool, n);
                var weights = new List<double>(chosen.Count);
                foreach (var b in chosen) weights.Add(def.Biomes.GetOr(b, 1) * lRng.Float(0.3, 1.6));
                var landShares = Rng.NormalizeShares(weights, land);
                for (var i = 0; i < chosen.Count; i++) shares.Add(new WeightedEntry<string>(chosen[i], landShares[i]));
            }

            var raw = new List<double>(shares.Count);
            foreach (var s in shares) raw.Add(s.Weight);
            var normalized = Rng.NormalizeShares(raw);
            var result = new List<BiomeShare>();
            for (var i = 0; i < shares.Count; i++)
                if (normalized[i] > 0) result.Add(new BiomeShare { Biome = shares[i].Value, Share = normalized[i] });
            Js.Sort(result, (a, b) => b.Share - a.Share);
            p.Biomes = result;
        }

        /// <summary>
        /// Assign terrain shares, independently of the biomes except for water: the
        /// sea terrains cover exactly what the sea biomes do, so run this after
        /// <see cref="RollBiomes"/>.
        /// </summary>
        public static void RollTerrains(Gen g, Planet p, Rng rng)
        {
            var def = g.C.Planet.PlanetTypeTable[p.PlanetType];
            var terrainTable = g.C.Terrains.TerrainTable;
            double BiomeShare(params string[] of)
            {
                double sum = 0;
                foreach (var b in p.Biomes)
                    if (Array.IndexOf(of, b.Biome) >= 0) sum += b.Share;
                return sum;
            }

            var shares = new List<WeightedEntry<string>>();
            void Sea(string terrain, double share)
            {
                if (share > 0) shares.Add(new WeightedEntry<string>(terrain, share));
            }
            Sea(E.Terrain.OceanBasin, BiomeShare(E.Biome.Ocean));
            Sea(E.Terrain.Shelf, BiomeShare(E.Biome.ShallowSea, E.Biome.Reef));
            Sea(E.Terrain.IcePack, BiomeShare(E.Biome.IceSheet));

            double land = 0;
            foreach (var b in p.Biomes)
                if (g.C.Biomes.BiomeTable[b.Biome].Water != "sea") land += b.Share;
            if (land > 0)
            {
                var pool = new List<WeightedEntry<string>>();
                foreach (var t in g.Values(E.Terrain.Key))
                    if (terrainTable[t].Water == "land" && def.Terrains.GetOr(t, 0) > 0)
                        pool.Add(new WeightedEntry<string>(t, def.Terrains[t]));
                if (pool.Count == 0) pool.Add(new WeightedEntry<string>(E.Terrain.Plains, 1));
                var chosen = rng.WeightedSample(pool, Math.Min(pool.Count, rng.Int(2, 5)));
                var weights = new List<double>(chosen.Count);
                foreach (var t in chosen) weights.Add(def.Terrains.GetOr(t, 1) * rng.Float(0.3, 1.6));
                var landShares = Rng.NormalizeShares(weights, land);
                for (var i = 0; i < chosen.Count; i++) shares.Add(new WeightedEntry<string>(chosen[i], landShares[i]));
            }

            var raw = new List<double>(shares.Count);
            foreach (var s in shares) raw.Add(s.Weight);
            var normalized = Rng.NormalizeShares(raw);
            var result = new List<TerrainShare>();
            for (var i = 0; i < shares.Count; i++)
                if (normalized[i] > 0) result.Add(new TerrainShare { Terrain = shares[i].Value, Share = normalized[i] });
            Js.Sort(result, (a, b) => b.Share - a.Share);
            p.Terrains = result;
        }

        static double Clamp01(double x) => Math.Min(1, Math.Max(0, x));

        public static void RollHazards(Gen g, Planet p, Rng rng)
        {
            var def = g.C.Planet.PlanetTypeTable[p.PlanetType];
            var hazardPool = g.C.Eligible(g.Values(E.HazardType.Key), g.C.Geography.HazardTable, g.PlanetContext(p),
                (k, d) => d.Weight * def.HazardBias.GetOr(k, 1));
            var hazards = rng.WeightedSample(hazardPool, rng.Int(g.Config.Planet.Hazards));
            var severities = g.Values(E.Severity.Key);
            double[] severityWeights = { 4, 4, 2, 0.5 };
            p.Hazards = new List<Hazard>();
            foreach (var type in hazards)
            {
                var entries = new List<WeightedEntry<string>>();
                for (var i = 0; i < severities.Count; i++) entries.Add(new WeightedEntry<string>(severities[i], i < severityWeights.Length ? severityWeights[i] : 0));
                p.Hazards.Add(new Hazard { Type = type, Severity = rng.Weighted(entries) });
            }
        }
    }
}
