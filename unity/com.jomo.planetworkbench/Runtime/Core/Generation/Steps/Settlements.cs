using System;
using System.Collections.Generic;

namespace Jomo.PlanetWorkbench.Generation
{
    /// <summary>steps/settlements.ts</summary>
    static class Settlements
    {
        /// <summary>
        /// Settlements stage: per country, the count, the types (capital
        /// first), populations within the country's total, then names and
        /// history. Where each one stands is left to the distribution system.
        /// </summary>
        public static void Generate(Gen g, PlanetBundle bundle, Rng rng)
        {
            var counter = 0;
            var usedNames = new HashSet<string>();
            foreach (var pair in bundle.Countries)
                BuildCountrySettlements(g, bundle, rng.Fork(pair.Value.Id), pair.Value, ref counter, usedNames);
        }

        static int SettlementCount(Gen g, Rng rng, Country country, int countryCount)
        {
            var range = g.Config.Settlement.PerCountry;
            var relativeSize = country.AreaShare * countryCount;
            var popBonus = Gen.Clamp(Math.Log10(Math.Max(10, country.Population)) - 7, -1, 2) * 0.7;
            var count = Js.Round(2.5 + 2.5 * Math.Sqrt(relativeSize) + popBonus + rng.Normal(0, 0.7));
            return (int)Gen.Clamp(count, range.Min, range.Max);
        }

        static void BuildCountrySettlements(Gen g, PlanetBundle bundle, Rng rng, Country country, ref int counter, HashSet<string> usedNames)
        {
            var p = bundle.Planet;
            var table = g.C.Settlement.SettlementTypeTable;
            var count = SettlementCount(g, rng.Fork("count"), country, p.CountryCount);
            var ctx = g.CountryContext(bundle, country);

            // Types: a capital, then a weighted mix the country's tech, biomes and terrains allow.
            var typeRng = rng.Fork("types");
            var pool = new List<WeightedEntry<string>>();
            foreach (var t in g.Values(E.SettlementType.Key))
            {
                if (t == E.SettlementType.Capital) continue;
                if (g.CountrySiteProblems(t, country, p, ctx).Count > 0) continue;
                pool.Add(new WeightedEntry<string>(t, TypeWeight(g, t, country, bundle)));
            }
            var types = new List<string> { E.SettlementType.Capital };
            for (var i = 1; i < count; i++) types.Add(typeRng.Weighted(pool));
            // Big settlement types first so the capital and cities get the central spots.
            var order = new List<(string t, int i)>();
            for (var i = 0; i < types.Count; i++) order.Add((types[i], i));
            Js.Sort(order, (a, b) => table[b.t].Size - table[a.t].Size != 0 ? table[b.t].Size - table[a.t].Size : a.i - b.i);

            // Populations: capital and cities take shares of the urban population; the rest use fixed ranges.
            var popRng = rng.Fork("population");
            var urban = country.Population * g.Config.Settlement.UrbanFraction[country.TechLevel];
            var pops = new double[order.Count];
            for (var k = 0; k < order.Count; k++)
            {
                var def = table[order[k].t].Pop;
                pops[k] = def.UrbanShare != null ? urban * popRng.Float(def.UrbanShare) : popRng.Float(def.Fixed);
            }
            // The capital is the largest place unless it is a special form.
            double maxOther = 0;
            for (var k = 1; k < pops.Length; k++) maxOther = Math.Max(maxOther, pops[k]);
            if (pops[0] < maxOther) pops[0] = maxOther * popRng.Float(1.05, 1.6);
            var cap = country.Population * 0.95;
            double sum = 0;
            foreach (var x in pops) sum += x;
            var scale = sum > cap ? cap / sum : 1;

            string capitalId = null;
            for (var k = 0; k < order.Count; k++)
            {
                var id = Ids.Make(Ids.Settlement, counter++);
                if (k == 0) capitalId = id;
                var population = (long)Math.Max(5, Gen.FloorSig(pops[k] * scale, 3));
                bundle.Settlements.Add(id, BuildSettlement(g, bundle, rng.Fork($"settlement:{k}"), id, order[k].t, country, population, ctx, usedNames));
            }
            country.CapitalSettlementId = capitalId;
        }

        static double TypeWeight(Gen g, string t, Country country, PlanetBundle bundle)
        {
            var def = g.C.Settlement.SettlementTypeTable[t];
            var w = def.Weight;
            var p = bundle.Planet;
            if (t == E.SettlementType.Fortress && g.IndexOf(E.StabilityLevel.Key, country.Stability) <= 2) w *= 2.5;
            if (t == E.SettlementType.Underground && (p.Atmosphere.Pressure == E.AtmospherePressure.None || p.Atmosphere.Pressure == E.AtmospherePressure.Trace
                || Math.Abs(p.TemperatureRange.Mean - 15) > 35)) w *= 4;
            if (t == E.SettlementType.Village && country.TechLevel == E.TechLevel.SpaceFaring) w *= 0.3;
            if (t == E.SettlementType.City && country.TechLevel == E.TechLevel.Primitive) w *= 0.4;
            if (t == E.SettlementType.RuinTown && p.PrecursorPresence == E.PrecursorPresence.Ruins) w *= 2;
            w *= g.C.Government.GovernmentTable[country.GovernmentType].SettlementTypes.GetOr(t, 1);
            return w;
        }

        // -----------------------------------------------------------------

        static Settlement BuildSettlement(Gen g, PlanetBundle bundle, Rng rng, string id, string type, Country country,
            long population, ConstraintContext ctx, HashSet<string> usedNames)
        {
            var c = g.C;
            var def = c.Settlement.SettlementTypeTable[type];
            var gov = c.Government.GovernmentTable[country.GovernmentType];
            var size = def.Size;

            // Population mix
            var species = InheritSpecies(rng.Fork("species"), country.Species);
            var languages = new List<string>();
            for (var i = 0; i < country.Languages.Count; i++)
            {
                var lid = country.Languages[i];
                if (i == 0 || bundle.Languages[lid].SpeakerSpeciesIds.Exists(sid => (species.Find(s => s.SpeciesId == sid)?.Share ?? 0) >= 0.05))
                    languages.Add(lid);
            }
            var religions = InheritReligions(rng.Fork("religions"), country.ReligionsOrIdeologies);
            var socRng = rng.Fork("society");
            var socialStructures = g.Values(E.SocialStructure.Key);
            var social = socRng.Chance(0.75)
                ? socRng.Weighted(Gen.Biased(socialStructures, gov.SocialStructures))
                : socRng.Pick(socialStructures);

            // Governance
            var govRng = rng.Fork("governance");
            var bodyWeights = new Table<double>();
            if (gov.GoverningBodies != null)
                foreach (var pair in gov.GoverningBodies) bodyWeights[pair.Key] = pair.Value;
            if (type != E.SettlementType.Capital && def.GoverningBodies != null)
                foreach (var pair in def.GoverningBodies) bodyWeights[pair.Key] = bodyWeights.GetOr(pair.Key, 0) * 0.5 + pair.Value * 1.5;
            var body = govRng.WeightedKeys(bodyWeights.Keys, bodyWeights);
            var leaderTitle = govRng.Pick(c.Settlement.GoverningBodyTable[body].Titles);
            var law = g.ShiftScale(govRng, E.LawLevel.Key, country.LawLevel, 0, 0.5);
            var stabilityIdx = g.IndexOf(E.StabilityLevel.Key, country.Stability);
            var corruptionScore = 2 - (stabilityIdx - 3) * 0.5 - (g.IndexOf(E.LawLevel.Key, law) - 2) * 0.3
                + (size >= 4 ? 0.4 : 0) + govRng.Normal(0, 0.8);
            var corruption = g.ScaleAt(E.CorruptionLevel.Key, corruptionScore);

            // Economy
            var ecoRng = rng.Fork("economy");
            var sizeWealth = type == E.SettlementType.Capital ? 1 : size >= 4 ? 0.5 : size == 1 ? -0.7 : 0;
            var wealth = g.ShiftScale(ecoRng, E.WealthLevel.Key, country.WealthLevel, sizeWealth, 0.7);
            var industryPool = c.Eligible(g.Values(E.Industry.Key), c.Culture.IndustryTable, ctx, (k, d) =>
            {
                var typeAffinity = def.Industries.GetOr(k, 0);
                var countryAffinity = country.PrimaryIndustries.Contains(k) ? 2 : 0;
                return typeAffinity * 2 + countryAffinity + d.Weight * 0.15;
            });
            var industries = ecoRng.WeightedSample(industryPool, ecoRng.Int(1, size >= 4 ? 3 : 2));
            var goodsPool = new List<WeightedEntry<string>>();
            foreach (var ind in industries)
                foreach (var good in c.Culture.IndustryTable[ind].Goods) goodsPool.Add(new WeightedEntry<string>(good, 1));
            // Distinct, in first-picked order (a JavaScript Set).
            var goods = new List<string>();
            foreach (var good in ecoRng.WeightedSample(goodsPool, ecoRng.Int(1, 3)))
                if (!goods.Contains(good)) goods.Add(good);
            var marketThresholds = new[] { 50, 300, 5000, 100_000, 2_000_000 };
            var marketIdx = 0;
            foreach (var threshold in marketThresholds)
                if (population >= threshold) marketIdx++;
            var marketSize = g.Values(E.MarketSize.Key)[marketIdx];

            // Defense
            var dRng = rng.Fork("defense");
            var defenseBase = type == E.SettlementType.Fortress ? 3 : size >= 4 ? 2 : 1;
            var defenseCount = (int)Gen.Clamp(Js.Round(defenseBase + (stabilityIdx <= 2 ? 1 : 0) + dRng.Normal(0, 0.7)), 0, 4);
            var defensePool = c.Eligible(g.Values(E.DefenseType.Key), c.Settlement.DefenseTable, ctx, (k, d) =>
            {
                var w = d.Weight;
                if (k == E.DefenseType.NaturalBarrier && (type == E.SettlementType.CliffCity || type == E.SettlementType.Underground)) w *= 4;
                if (k == E.DefenseType.HiddenLocation && (type == E.SettlementType.Underground || type == E.SettlementType.Monastery)) w *= 4;
                if (k == E.DefenseType.OrbitalDefense && type != E.SettlementType.Capital && type != E.SettlementType.OrbitalStation) w *= 0.2;
                return w;
            });
            var defenses = dRng.WeightedSample(defensePool, defenseCount);
            var garrisonScore = size * 0.6 + (type == E.SettlementType.Fortress ? 2 : 0) + (g.IndexOf(E.MilitaryStrength.Key, country.MilitaryStrength) - 2) * 0.4
                + (stabilityIdx <= 2 ? 0.5 : 0) + dRng.Normal(0, 0.6) - 0.5;
            var garrison = g.ScaleAt(E.GarrisonStrength.Key, garrisonScore);

            // Names (language of the country)
            var nRng = rng.Fork("names");
            var naming = new Naming(g);
            var ph = bundle.Languages[country.Languages[0]].Phonology;
            var words = c.Words;
            string NameOf(Rng r) => Naming.FillPattern(Naming.PickPattern(r, def.NamePatterns), new Dictionary<string, Func<string>>
            {
                ["place"] = () => naming.MakePlaceName(ph, r),
                ["root"] = () => naming.MakeBareName(ph, r),
                ["suffixed"] = () => Naming.AttachSuffix(naming.MakeBareName(ph, r), r.Pick(ph.PlaceSuffixes)),
                ["adjective"] = () => r.Pick(words.Adjectives),
                ["noun"] = () => r.Pick(words.Nouns),
            });
            var name = NameOf(nRng);
            for (var attempt = 1; usedNames.Contains(name) && attempt < 8; attempt++) name = NameOf(nRng.Fork($"retry:{attempt}"));
            usedNames.Add(name);
            var nickname = Naming.FillPattern(Naming.PickPattern(nRng, c.Settlement.NicknamePatterns), new Dictionary<string, Func<string>>
            {
                ["adjective"] = () => nRng.Pick(words.Adjectives),
                ["epithetNoun"] = () => nRng.Pick(c.Settlement.NicknameNouns[size.ToString()]),
            });

            // Atmosphere
            var aRng = rng.Fork("atmosphere");
            var wealthIdx = g.IndexOf(E.WealthLevel.Key, wealth);
            var mood = aRng.WeightedBy(g.Values(E.Mood.Key), m =>
            {
                var w = c.Settlement.MoodByStability.TryGetValue(m, out var byStability) && stabilityIdx < byStability.Length ? byStability[stabilityIdx] : 1;
                if (m == E.Mood.Decadent) w *= wealthIdx >= 4 ? 2.5 : 0.3;
                if (m == E.Mood.Grim) w *= wealthIdx <= 1 ? 2 : 1;
                var govMood = gov.Moods.GetOr(m, 1);
                w *= m == E.Mood.Pious && type == E.SettlementType.Monastery ? Math.Max(4, govMood) : govMood;
                if (m == E.Mood.Militant) w *= type == E.SettlementType.Fortress ? 4 : 1;
                if (m == E.Mood.Bustling) w *= size >= 3 ? 1.5 : 0.4;
                if (m == E.Mood.Sleepy) w *= size <= 2 ? 2 : 0.5;
                return w;
            });
            var aesthetic = aRng.Chance(0.7)
                ? country.Aesthetic
                : aRng.Weighted(c.Eligible(g.Values(E.Aesthetic.Key), c.Culture.AestheticTable, ctx));
            var customs = aRng.Sample(country.Customs, aRng.Int(1, Math.Min(2, country.Customs.Count)));
            if (aRng.Chance(0.25))
            {
                var localPool = c.Eligible(g.Values(E.Custom.Key), c.Culture.CustomTable, ctx).FindAll(e => !customs.Contains(e.Value));
                customs.Add(aRng.Weighted(localPool));
            }

            // History
            var (founding, events) = SettlementHistory(g, rng.Fork("history"), id, type, country, bundle);

            return new Settlement
            {
                Id = id,
                CountryId = country.Id,
                Seed = rng.Seed,
                Name = name,
                Nickname = nickname,
                SettlementType = type,
                Population = population,
                Species = species,
                Languages = languages,
                ReligionsOrIdeologies = religions,
                SocialStructure = social,
                LeaderTitle = leaderTitle,
                GoverningBody = body,
                LawLevel = law,
                CorruptionLevel = corruption,
                WealthLevel = wealth,
                PrimaryIndustries = industries,
                NotableGoods = goods,
                MarketSize = marketSize,
                Defenses = defenses,
                GarrisonStrength = garrison,
                Mood = mood,
                Aesthetic = aesthetic,
                LocalCustoms = customs,
                FoundingDate = founding,
                KeyEvents = events,
            };
        }

        static List<SpeciesShare> InheritSpecies(Rng rng, List<SpeciesShare> parent)
        {
            var weights = new List<double>(parent.Count);
            foreach (var s in parent)
            {
                var w = s.Share * Math.Exp(rng.Normal(0, 0.3));
                weights.Add(w * (s.Share < 0.08 && rng.Chance(0.5) ? 0 : 1));
            }
            if (!weights.Exists(w => w > 0)) weights[0] = 1;
            var kept = new List<SpeciesShare>();
            var keptWeights = new List<double>();
            for (var i = 0; i < parent.Count; i++)
            {
                if (weights[i] <= 0) continue;
                kept.Add(parent[i]);
                keptWeights.Add(weights[i]);
            }
            var shares = Rng.NormalizeShares(keptWeights);
            var output = new List<SpeciesShare>(kept.Count);
            for (var i = 0; i < kept.Count; i++) output.Add(new SpeciesShare { SpeciesId = kept[i].SpeciesId, Share = shares[i] });
            Js.Sort(output, (a, b) => b.Share - a.Share);
            return output;
        }

        static List<ReligionShare> InheritReligions(Rng rng, List<ReligionShare> parent)
        {
            if (parent.Count == 0) return new List<ReligionShare>();
            double total = 0;
            foreach (var r in parent) total += r.Share;
            var weights = parent.ConvertAll(r => r.Share * Math.Exp(rng.Normal(0, 0.3)));
            var shares = Rng.NormalizeShares(weights, Js.Round(Gen.Clamp(total + rng.Normal(0, 0.05), 0.2, 1) * 1000) / 1000);
            var output = new List<ReligionShare>(parent.Count);
            for (var i = 0; i < parent.Count; i++) output.Add(new ReligionShare { ReligionId = parent[i].ReligionId, Share = shares[i] });
            Js.Sort(output, (a, b) => b.Share - a.Share);
            return output;
        }

        static (int founding, List<HistoricalEvent> events) SettlementHistory(Gen g, Rng rng, string id, string type, Country country, PlanetBundle bundle)
        {
            var c = g.C;
            var history = c.History.HistoricalEventTable;
            var outcomes = g.Values(E.EventOutcome.Key);
            var colonization = bundle.Planet.History.Find(e => e.EventType == E.HistoricalEventType.Colonization);
            var floor = colonization != null ? colonization.Date + 1 : country.FoundingDate - 400;
            // Capitals often predate the country; other places are founded at any time since.
            int founding;
            if (type == E.SettlementType.Capital)
                founding = Math.Max(floor, country.FoundingDate - rng.Int(0, 150));
            else
            {
                var start = Math.Max(floor, country.FoundingDate - (rng.Chance(0.3) ? rng.Int(0, 200) : 0));
                founding = start + (int)Math.Floor((-3 - country.FoundingDate) * Math.Pow(rng.Next(), 1.3));
            }
            var foundingDate = Math.Min(founding, -2);

            var events = new List<HistoricalEvent>
            {
                new HistoricalEvent
                {
                    Id = "", Date = foundingDate, EventType = E.HistoricalEventType.Founding,
                    Outcome = rng.Weighted(Gen.Biased(outcomes, history[E.HistoricalEventType.Founding].Outcomes)),
                },
            };
            var target = rng.Int(g.Config.Settlement.KeyEvents);
            // Sometimes a country event touched this place.
            var countryEvents = country.KeyEvents.FindAll(e => e.EventType != E.HistoricalEventType.Founding && e.Date > foundingDate);
            if (countryEvents.Count > 0 && events.Count < target && rng.Chance(0.5))
            {
                var e = rng.Pick(countryEvents);
                events.Add(new HistoricalEvent
                {
                    Id = "", Date = e.Date, EventType = e.EventType, InvolvedRefs = new List<string> { country.Id },
                    Outcome = rng.Weighted(Gen.Biased(outcomes, history[e.EventType].Outcomes)), ParentEventId = e.Id,
                });
            }
            var eventTypes = g.Values(E.HistoricalEventType.Key);
            while (events.Count < target && foundingDate < -2)
            {
                var t = rng.WeightedBy(eventTypes, x => history[x].Unique ? 0 : history[x].Weights.GetOr("settlement", 0));
                var conflict = t == E.HistoricalEventType.War || t == E.HistoricalEventType.Invasion
                    || t == E.HistoricalEventType.CivilWar || t == E.HistoricalEventType.Uprising;
                var date = -rng.Int(1, -foundingDate - 1);
                events.Add(new HistoricalEvent
                {
                    Id = "", Date = date, EventType = t, InvolvedRefs = conflict ? new List<string> { country.Id } : new List<string>(),
                    Outcome = rng.Weighted(Gen.Biased(outcomes, history[t].Outcomes)),
                });
            }
            Js.Sort(events, (a, b) => a.Date - b.Date);
            for (var i = 0; i < events.Count; i++) events[i].Id = $"event_{id}_{i}";
            return (foundingDate, events);
        }
    }
}
