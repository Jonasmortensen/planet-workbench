using System;
using System.Collections.Generic;

namespace Jomo.PlanetWorkbench.Generation
{
    /// <summary>steps/planet/life.ts and oddities.ts</summary>
    static class Life
    {
        /// <summary>Biosphere weights derived from water, air and temperature.</summary>
        static Dictionary<string, double> DerivedBiosphereWeights(Gen g, Planet p)
        {
            var liquid = Gen.HasLiquidWater(p);
            var air = g.HasAtmosphere(p);
            var mean = p.TemperatureRange.Mean;
            var tempOk = mean >= -25 && mean <= 55;
            var tempGood = mean >= 0 && mean <= 35;
            var comp = p.Atmosphere.Composition;
            var lifeFriendlyAir = comp == E.AtmosphereComposition.Breathable || comp == E.AtmosphereComposition.Tainted
                || comp == E.AtmosphereComposition.SporeLaden;

            Dictionary<string, double> w;
            if (!liquid && !air) w = new Dictionary<string, double> { ["none"] = 8, ["microbial"] = 2 };
            else if (!liquid) w = new Dictionary<string, double> { ["none"] = 4, ["microbial"] = 4, ["sparse"] = 1, ["exotic"] = 0.5 };
            else if (!air) w = new Dictionary<string, double> { ["none"] = 3, ["microbial"] = 5, ["sparse"] = 1 };
            else if (!tempOk) w = new Dictionary<string, double> { ["microbial"] = 4, ["sparse"] = 3, ["exotic"] = 1, ["none"] = 1 };
            else if (tempGood && lifeFriendlyAir) w = new Dictionary<string, double> { ["complex"] = 5, ["lush"] = 3, ["sparse"] = 2, ["dying"] = 0.5, ["microbial"] = 0.3 };
            else w = new Dictionary<string, double> { ["sparse"] = 4, ["complex"] = 3, ["microbial"] = 2, ["exotic"] = 1, ["dying"] = 0.5, ["none"] = 0.3 };

            if (comp == E.AtmosphereComposition.Exotic) w["exotic"] = (w.TryGetValue("exotic", out var e) ? e : 0.5) * 3;
            // Oxygen-rich air is made by life.
            if (comp == E.AtmosphereComposition.Breathable) w["none"] = 0;
            return w;
        }

        public static void Roll(Gen g, Planet p, Rng rng)
        {
            var def = g.C.Planet.PlanetTypeTable[p.PlanetType];
            var bRng = rng.Fork("biosphere");
            // A bias above 1 can introduce a biosphere the conditions alone would not
            // produce (machine worlds grow synthetic ecologies whatever the air).
            var derived = DerivedBiosphereWeights(g, p);
            // Complex life needs air, liquid water and survivable temperatures, whatever the planet type.
            var mean = p.TemperatureRange.Mean;
            var harsh = !g.HasAtmosphere(p) || !Gen.HasLiquidWater(p) || mean < -40 || mean > 70;
            var weights = new List<WeightedEntry<string>>();
            var anyPositive = false;
            foreach (var b in g.Values(E.Biosphere.Key))
            {
                var bias = def.BiosphereBias.GetOr(b, 1);
                var w = harsh && (b == E.Biosphere.Complex || b == E.Biosphere.Lush)
                    ? 0
                    : ((derived.TryGetValue(b, out var d) ? d : 0) + (bias > 1 ? 1 : 0)) * bias;
                if (w > 0) anyPositive = true;
                weights.Add(new WeightedEntry<string>(b, w));
            }
            p.Biosphere = anyPositive ? bRng.Weighted(weights) : E.Biosphere.Microbial;

            var nRng = rng.Fork("sapients");
            var bio = p.Biosphere;
            var rich = bio == E.Biosphere.Complex || bio == E.Biosphere.Lush || bio == E.Biosphere.Exotic || bio == E.Biosphere.Synthetic;
            var poor = bio == E.Biosphere.Sparse || bio == E.Biosphere.Dying;
            p.NativeSapients = rich
                ? nRng.Chance(g.Config.NativeSapientsChance.Rich)
                : poor && nRng.Chance(g.Config.NativeSapientsChance.Poor);

            var oRng = rng.Fork("origin");
            var originWeights = g.C.Civilization.SettlementOriginWeights;
            p.SettlementOrigin = oRng.Weighted(Gen.Biased(g.Values(E.SettlementOrigin.Key),
                p.NativeSapients ? originWeights.WithNatives : originWeights.WithoutNatives));
        }

        public static void RollPrecursors(Gen g, Planet p, Rng rng)
        {
            var exotic = g.C.Planet.PlanetTypeTable[p.PlanetType].Exotic;
            var weights = g.C.Oddities.PrecursorWeights;
            p.PrecursorPresence = rng.WeightedBy(g.Values(E.PrecursorPresence.Key),
                k => weights.Require(k, "precursor_weights") * (exotic && k != E.PrecursorPresence.None ? 3 : 1));
        }
    }

    /// <summary>steps/planet/civilization.ts</summary>
    static class Civilization
    {
        public static void RollTech(Gen g, PlanetBundle bundle, Rng rng)
        {
            var p = bundle.Planet;
            var minTech = g.C.Planet.PlanetTypeTable[p.PlanetType].MinTech ?? E.TechLevel.Primitive;
            var byOrigin = g.C.Civilization.TechWeightsByOrigin[p.SettlementOrigin];
            var weights = new List<WeightedEntry<string>>();
            var anyPositive = false;
            foreach (var t in g.Values(E.TechLevel.Key))
            {
                var w = g.TechIndex(t) >= g.TechIndex(minTech) ? byOrigin.Require(t, "tech_weights_by_origin") : 0;
                if (w > 0) anyPositive = true;
                weights.Add(new WeightedEntry<string>(t, w));
            }
            p.TechLevel = anyPositive ? rng.Weighted(weights) : minTech;
        }

        /// <summary>Population, political structure and stability.</summary>
        public static void RollSociety(Gen g, PlanetBundle bundle, Rng rng)
        {
            var p = bundle.Planet;
            var def = g.C.Planet.PlanetTypeTable[p.PlanetType];
            var biomeTable = g.C.Biomes.BiomeTable;

            // Population
            var popRng = rng.Fork("population");
            var area = 4 * Math.PI * p.RadiusKm * p.RadiusKm;
            double landShare = 0, habitabilitySum = 0;
            foreach (var b in p.Biomes)
            {
                if (biomeTable[b.Biome].Water == "sea") continue;
                landShare += b.Share;
            }
            foreach (var b in p.Biomes)
            {
                if (biomeTable[b.Biome].Water == "sea") continue;
                habitabilitySum += b.Share * biomeTable[b.Biome].Habitability;
            }
            var habitability = landShare > 0 ? habitabilitySum / landShare : 0.05;
            var interior = p.PlanetType == E.PlanetType.Hollow ? 2 : 1;
            var seaLiving = p.TechLevel == E.TechLevel.SpaceFaring ? (1 - landShare) * 0.05 : 0;
            var originFactor = p.SettlementOrigin == E.SettlementOrigin.Colonial
                ? popRng.Float(0.01, 0.35)
                : p.SettlementOrigin == E.SettlementOrigin.LostColony ? popRng.Float(0.01, 0.2) : 1;
            var mainSpecies = bundle.Species[p.Species[0].SpeciesId];
            var comfortable = p.TemperatureRange.Mean >= mainSpecies.ComfortTemperature[0]
                && p.TemperatureRange.Mean <= mainSpecies.ComfortTemperature[1];
            // Peoples who cannot breathe the air live in domes and habitats.
            var breathable = mainSpecies.Breathes.Contains(p.Atmosphere.Composition) ? 1 : 0.08;
            var airless = p.Atmosphere.Pressure == E.AtmospherePressure.None || p.Atmosphere.Pressure == E.AtmospherePressure.Trace ? 0.5 : 1;
            var raw = area * (landShare * interior + seaLiving) * habitability
                * g.C.Civilization.DensityByTech[p.TechLevel] * (def.PopulationFactor ?? 1) * originFactor
                * (comfortable ? 1 : 0.3) * breathable * airless * Math.Exp(popRng.Normal(0, 0.5));
            p.Population = (long)Math.Max(5000, Gen.RoundSig(raw, 3));

            // Political structure: tech sets the baseline; small populations rarely fragment.
            var polRng = rng.Fork("politics");
            var structures = g.C.Civilization.PoliticalStructureTable;
            var structure = polRng.WeightedBy(g.Values(E.PoliticalStructure.Key), s =>
            {
                var w = structures[s].WeightByTech.Require(p.TechLevel, "weightByTech");
                if (p.Population < 200_000 && s == E.PoliticalStructure.Fragmented) w = 0;
                if (p.Population < 200_000 && s == E.PoliticalStructure.Federation) w *= 0.3;
                if (p.Population < 2_000_000 && s == E.PoliticalStructure.Unified) w *= 2;
                if (p.SettlementOrigin == E.SettlementOrigin.LostColony && s == E.PoliticalStructure.Fragmented) w *= 1.5;
                return w;
            });
            p.PoliticalStructure = structure;
            p.CountryCount = polRng.Int(g.Config.CountryCount[structure]);
            p.Stability = polRng.Weighted(Gen.Biased(g.Values(E.StabilityLevel.Key), structures[structure].Stability));
            p.WorldGovernment = structures[structure].HasWorldGovernment ? new WorldGovernment() : null;
        }

        /// <summary>Wealth, from tech and stability.</summary>
        public static void RollEconomy(Gen g, PlanetBundle bundle, Rng rng)
        {
            var p = bundle.Planet;
            var wRng = rng.Fork("wealth");
            var wealthScore = 0.7 + g.TechIndex(p.TechLevel) * 1.05 + g.IndexOf(E.StabilityLevel.Key, p.Stability) * 0.25 - 1.6 + wRng.Normal(0, 0.7);
            p.WealthLevel = g.ScaleAt(E.WealthLevel.Key, Gen.Clamp(wealthScore, 0, g.Values(E.WealthLevel.Key).Count - 1));
        }
    }
}
