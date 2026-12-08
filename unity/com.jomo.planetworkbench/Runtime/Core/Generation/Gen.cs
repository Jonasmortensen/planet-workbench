using System;
using System.Collections.Generic;

namespace Jomo.PlanetWorkbench.Generation
{
    /// <summary>
    /// What every generator step works with: the content, plus the shared
    /// helpers of the TypeScript <c>steps/util.ts</c>, <c>rules/*.ts</c> and
    /// constraint contexts. One per generation run.
    /// </summary>
    sealed class Gen
    {
        public readonly ContentSet C;
        public readonly GeneratorConfig Config;

        public Gen(ContentSet content)
        {
            C = content;
            Config = content.Config;
        }

        public IReadOnlyList<string> Values(string enumKey) => C.Enums.Values(enumKey);
        public int IndexOf(string enumKey, string value) => C.Enums.IndexOf(enumKey, value);

        // -----------------------------------------------------------------
        // steps/util.ts

        /// <summary>Weights for the keys from a weight map (missing = 0), times optional bias multipliers (missing = 1).</summary>
        public static List<WeightedEntry<string>> Biased(IReadOnlyList<string> keys, IReadOnlyTable<double> weights, IReadOnlyTable<double> bias = null)
        {
            var output = new List<WeightedEntry<string>>(keys.Count);
            foreach (var k in keys) output.Add(new WeightedEntry<string>(k, weights.GetOr(k, 0) * bias.GetOr(k, 1)));
            return output;
        }

        /// <summary>Weighted pick of a count, where weights[i] is the weight for count i.</summary>
        public static int PickCount(Rng rng, IReadOnlyList<double> weights, double max = double.PositiveInfinity)
        {
            var entries = new List<WeightedEntry<int>>(weights.Count);
            for (var i = 0; i < weights.Count; i++) entries.Add(new WeightedEntry<int>(i, i <= max ? weights[i] : 0));
            return rng.Weighted(entries);
        }

        /// <summary>Round to n significant digits.</summary>
        public static double RoundSig(double x, int n = 3)
        {
            if (x == 0) return 0;
            var d = (int)Math.Floor(Math.Log10(Math.Abs(x))) + 1;
            // Divide by an exact power of ten for large numbers so results stay integral.
            if (d >= n)
            {
                var q = Math.Pow(10, d - n);
                return Js.Round(x / q) * q;
            }
            var p = Math.Pow(10, n - d);
            return Js.Round(x * p) / p;
        }

        /// <summary>Round down to n significant digits (never exceeds the input).</summary>
        public static double FloorSig(double x, int n = 3)
        {
            if (x <= 0) return 0;
            var d = (int)Math.Floor(Math.Log10(x)) + 1;
            if (d <= n) return Math.Floor(x);
            var q = Math.Pow(10, d - n);
            return Math.Floor(x / q) * q;
        }

        public static double Round(double x, int decimals = 0)
        {
            var p = Math.Pow(10, decimals);
            return Js.Round(x * p) / p;
        }

        public static double Clamp(double x, double lo, double hi) => Math.Min(hi, Math.Max(lo, x));
        public static int Clamp(int x, int lo, int hi) => Math.Min(hi, Math.Max(lo, x));

        /// <summary>Index into an ordered scale, clamped.</summary>
        public string ScaleAt(string enumKey, double index)
        {
            var scale = Values(enumKey);
            return scale[(int)Clamp(Js.Round(index), 0, scale.Count - 1)];
        }

        /// <summary>Shift a value on an ordered scale by a (possibly fractional) amount with noise, clamped.</summary>
        public string ShiftScale(Rng rng, string enumKey, string value, double shift, double sd = 0.6)
        {
            var idx = IndexOf(enumKey, value) + shift + rng.Normal(0, sd);
            return ScaleAt(enumKey, idx);
        }

        // -----------------------------------------------------------------
        // rules/physical.ts, rules/tech.ts

        /// <summary>Reference radius for 1.0 g at density 1.0.</summary>
        public const double StandardRadiusKm = 6371;

        /// <summary>Equilibrium temperature in kelvin at insolation 1.0 with no atmosphere.</summary>
        public const double BaseEquilibriumK = 255;

        static readonly string[] LiquidSeaBiomes = { E.Biome.Ocean, E.Biome.ShallowSea, E.Biome.Reef };

        public static bool HasLiquidWater(Planet p)
        {
            foreach (var b in p.Biomes)
                if (Array.IndexOf(LiquidSeaBiomes, b.Biome) >= 0 && b.Share > 0) return true;
            return false;
        }

        public int PressureIndex(Planet p) => IndexOf(E.AtmospherePressure.Key, p.Atmosphere.Pressure);

        public bool HasAtmosphere(Planet p) => PressureIndex(p) >= IndexOf(E.AtmospherePressure.Key, E.AtmospherePressure.Thin);

        public double ExpectedGravity(Planet p) => p.RadiusKm / StandardRadiusKm * C.Planet.PlanetTypeTable[p.PlanetType].Density;

        public int TechIndex(string tech) => IndexOf(E.TechLevel.Key, tech);

        // -----------------------------------------------------------------
        // rules/settlement.ts

        /// <summary>Biomes a settlement can stand on by default: land, plus frozen seas.</summary>
        public bool IsSettleableLand(string biome)
        {
            var def = C.Biomes.BiomeTable[biome];
            return def.Water != "sea" || def.Frozen;
        }

        /// <summary>Whether a biome and a terrain can be the same spot: both sea, or both land.</summary>
        public static bool SameGround(ContentSet content, string biome, string terrain) =>
            (content.Biomes.BiomeTable[biome].Water == "sea") == (content.Terrains.TerrainTable[terrain].Water == "sea");

        // -----------------------------------------------------------------
        // rules/habitability.ts

        /// <summary>
        /// 0..1, how well an area supports dense population: the geometric mean of
        /// what its biomes and its terrains allow, each averaged by share.
        /// </summary>
        public double Habitability(IReadOnlyList<BiomeShare> biomes, IReadOnlyList<TerrainShare> terrains)
        {
            double biomeTotal = 0, biomeSum = 0, terrainTotal = 0, terrainSum = 0;
            foreach (var b in biomes)
            {
                biomeTotal += b.Share;
                biomeSum += b.Share * C.Biomes.BiomeTable[b.Biome].Habitability;
            }
            foreach (var t in terrains)
            {
                terrainTotal += t.Share;
                terrainSum += t.Share * C.Terrains.TerrainTable[t.Terrain].Habitability;
            }
            var biomeAverage = biomeTotal > 0 ? biomeSum / biomeTotal : 0;
            var terrainAverage = terrainTotal > 0 ? terrainSum / terrainTotal : 0;
            return Math.Sqrt(biomeAverage * terrainAverage);
        }

        public bool PlanetHasLand(Planet p)
        {
            foreach (var b in p.Biomes)
                if (IsSettleableLand(b.Biome)) return true;
            return false;
        }

        // -----------------------------------------------------------------
        // Constraint contexts (steps/planet/geography.ts, steps/context.ts)

        public ConstraintContext PlanetContext(Planet p)
        {
            var biomes = new List<string>(p.Biomes.Count);
            foreach (var b in p.Biomes) biomes.Add(b.Biome);
            return new ConstraintContext
            {
                PlanetType = p.PlanetType,
                Biomes = biomes,
                HasAtmosphere = HasAtmosphere(p),
                Pressure = p.Atmosphere.Pressure,
                LiquidWater = HasLiquidWater(p),
                Biosphere = p.Biosphere,
                MeanTemp = p.TemperatureRange.Mean,
                SizeIndex = IndexOf(E.SizeClass.Key, p.SizeClass),
                Natives = p.NativeSapients,
                Colonists = p.SettlementOrigin != E.SettlementOrigin.Native,
                Origin = p.SettlementOrigin,
                Precursors = p.PrecursorPresence != E.PrecursorPresence.None,
                TechLevel = p.TechLevel,
            };
        }

        /// <summary>Planet facts plus the body plans of the species present.</summary>
        public ConstraintContext BundleContext(PlanetBundle bundle)
        {
            var ctx = PlanetContext(bundle.Planet);
            var plans = new List<string>();
            foreach (var s in bundle.Planet.Species) plans.Add(bundle.Species[s.SpeciesId].BodyPlan);
            ctx.BodyPlans = plans;
            return ctx;
        }
    }
}
