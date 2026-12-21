using System;
using System.Collections.Generic;

namespace Jomo.PlanetWorkbench.Generation
{
    /// <summary>steps/planet/physical.ts</summary>
    static class Physical
    {
        /// <summary>
        /// Roll physical traits. Order: type, size, gravity, atmosphere, orbit
        /// (solved from the type's target temperature), rotation, seasons,
        /// water, temperature spread, moons.
        /// </summary>
        public static void Roll(Gen g, Planet p, Rng rng)
        {
            var planets = g.C.Planet;

            // Type
            p.PlanetType = rng.Fork("type").WeightedBy(g.Values(E.PlanetType.Key), t => planets.PlanetTypeTable[t].Weight);
            var def = planets.PlanetTypeTable[p.PlanetType];

            // Size
            var sizeRng = rng.Fork("size");
            var sizes = g.Values(E.SizeClass.Key);
            p.SizeClass = def.Sizes != null
                ? sizeRng.WeightedKeys(sizes, def.Sizes)
                : sizeRng.WeightedBy(sizes, s => planets.SizeClassTable[s].Weight);
            var radius = planets.SizeClassTable[p.SizeClass].RadiusKm;
            p.RadiusKm = (int)Js.Round(sizeRng.Float(radius.Min, radius.Max));

            // Gravity: derived from radius and density.
            var gRng = rng.Fork("gravity");
            p.Gravity = Gen.Round(g.ExpectedGravity(p) * gRng.Float(0.92, 1.08), 2);

            // Atmosphere: small bodies cannot usually hold thick air.
            var aRng = rng.Fork("atmosphere");
            var composition = aRng.Weighted(Gen.Biased(g.Values(E.AtmosphereComposition.Key), def.Atmospheres));
            var pressures = g.Values(E.AtmospherePressure.Key);
            var pressure = E.AtmospherePressure.None;
            if (composition != E.AtmosphereComposition.None)
            {
                var sizeIdx = g.IndexOf(E.SizeClass.Key, p.SizeClass);
                var standard = g.IndexOf(E.AtmospherePressure.Key, E.AtmospherePressure.Standard);
                var weights = new List<WeightedEntry<string>>();
                var anyPositive = false;
                for (var i = 0; i < pressures.Count; i++)
                {
                    var pr = pressures[i];
                    var w = pr == E.AtmospherePressure.None ? 0 : def.Pressures.GetOr(pr, 0);
                    if (sizeIdx == 0 && i >= standard) w = 0;
                    if (sizeIdx == 1 && pr == E.AtmospherePressure.Crushing) w = 0;
                    if (w > 0) anyPositive = true;
                    weights.Add(new WeightedEntry<string>(pr, w));
                }
                pressure = anyPositive ? aRng.Weighted(weights) : sizeIdx == 0 ? E.AtmospherePressure.Trace : E.AtmospherePressure.Thin;
            }
            // Air so thick that even the faintest sunlight leaves the world too hot for its type is thinned.
            var bias = def.TempBias ?? 0;
            double Coldest(string pr) => Gen.BaseEquilibriumK * Math.Pow(0.02, 0.25)
                + planets.PressureGreenhouse[pr] * planets.CompositionGreenhouse[composition] + bias - 273.15;
            while (pressure != E.AtmospherePressure.None && Coldest(pressure) > def.MeanTemp.Max)
                pressure = pressures[g.IndexOf(E.AtmospherePressure.Key, pressure) - 1];
            p.Atmosphere = new Atmosphere { Composition = composition, Pressure = pressure };

            // Orbit: pick a target mean temperature for the type, then solve for insolation.
            var oRng = rng.Fork("orbit");
            var target = oRng.Float(def.MeanTemp.Min, def.MeanTemp.Max);
            var greenhouse = planets.PressureGreenhouse[pressure] * planets.CompositionGreenhouse[composition];
            var kelvinNeeded = target + 273.15 - greenhouse - bias;
            var insolation = kelvinNeeded > 0 ? Math.Pow(kelvinNeeded / Gen.BaseEquilibriumK, 4) : 0.02;
            insolation = Gen.Clamp(insolation, 0.02, 6);
            var mean = Gen.BaseEquilibriumK * Math.Pow(insolation, 0.25) + greenhouse + bias - 273.15;
            var luminosity = oRng.Float(0.3, 2.5);
            var au = Math.Sqrt(luminosity / insolation);
            p.Insolation = Gen.Round(insolation, 3);
            p.OrbitalDistanceAu = Gen.Round(au, 2);
            p.OrbitalPosition = (int)Gen.Clamp(Js.Round(1 + Math.Log(au / 0.35) / Math.Log(1.6)), 1, 12);
            var starMass = Math.Pow(luminosity, 1 / 3.5);
            p.YearLengthDays = (int)Js.Round(365.25 * Math.Pow(au, 1.5) / Math.Sqrt(starMass));

            // Rotation
            var rotRng = rng.Fork("rotation");
            p.TidallyLocked = (insolation > 2.5 && rotRng.Chance(0.25)) || rotRng.Chance(0.03);
            p.DayLengthHours = p.TidallyLocked
                ? p.YearLengthDays * 24
                : Gen.Round(Gen.Clamp(Math.Exp(rotRng.Normal(Math.Log(26), 0.5)), 6, 200), 1);

            // Seasons
            var sRng = rng.Fork("seasons");
            p.AxialTilt = p.TidallyLocked ? Gen.Round(sRng.Float(0, 3), 1) : Gen.Round(Gen.Clamp(Math.Abs(sRng.Normal(20, 15)), 0, 90), 1);
            foreach (var s in planets.SeasonalityByTilt)
            {
                if (p.AxialTilt < s.MaxTilt)
                {
                    p.Seasonality = s.Value;
                    break;
                }
            }
            if (!p.TidallyLocked && sRng.Chance(0.03)) p.Seasonality = E.Seasonality.Erratic;

            // Water (before spread: oceans moderate climate)
            var wRng = rng.Fork("water");
            var water = wRng.Float(def.Water.Min, def.Water.Max);
            if (mean > 100) water *= 0.05;
            p.WaterCoverage = Gen.Round(water, 3);

            // Temperature spread
            var tRng = rng.Fork("temperature");
            var spread = 40
                * planets.SpreadByPressure[pressure]
                * (1 - 0.5 * p.WaterCoverage)
                * (p.TidallyLocked ? 2.5 : 1)
                * planets.SpreadBySeason[p.Seasonality]
                * tRng.Float(0.85, 1.15);
            p.TemperatureRange = new TemperatureRange
            {
                Min = (int)Js.Round(mean - spread * 0.55),
                Mean = (int)Js.Round(mean),
                Max = (int)Js.Round(mean + spread * 0.45),
            };

            // Moons
            var mRng = rng.Fork("moons");
            var maxMoons = planets.SizeClassTable[p.SizeClass].MaxMoons;
            var count = p.PlanetType == E.PlanetType.MoonWorld
                ? (mRng.Chance(0.15) ? 1 : 0)
                : Gen.PickCount(mRng, planets.MoonCountWeights, maxMoons);
            var planetSize = g.IndexOf(E.SizeClass.Key, p.SizeClass);
            p.Moons = new List<Moon>();
            for (var i = 0; i < count; i++)
            {
                var r = mRng.Fork($"moon:{i}");
                var type = r.WeightedBy(g.Values(E.MoonType.Key), t => planets.MoonTypeTable[t].Weight);
                var fitting = new List<string>();
                foreach (var s in planets.MoonTypeTable[type].Sizes)
                    if (g.IndexOf(E.SizeClass.Key, s) < Math.Max(1, planetSize)) fitting.Add(s);
                p.Moons.Add(new Moon { Name = "", SizeClass = fitting.Count > 0 ? r.Pick(fitting) : E.SizeClass.Tiny, MoonType = type });
            }
        }
    }
}
