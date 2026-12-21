using System;
using System.Collections.Generic;
using System.Text.RegularExpressions;

namespace Jomo.PlanetWorkbench.Generation
{
    /// <summary>steps/countries.ts</summary>
    static class Countries
    {
        /// <summary>
        /// World stage: the nations. Each country inherits planet defaults with
        /// occasional deviation. Territory (area, center, biomes, neighbors) is
        /// left empty for the placement system to fill in.
        /// </summary>
        public static void Generate(Gen g, PlanetBundle bundle, Rng rng)
        {
            for (var i = 0; i < bundle.Planet.CountryCount; i++)
            {
                var id = Ids.Make(Ids.Country, i);
                bundle.Countries.Add(id, BuildCountry(g, bundle, rng.Fork(id), id));
            }
            AssignImperialAllegiance(g, bundle, rng.Fork("imperial_allegiance"));
        }

        /// <summary>
        /// Each nation's stance toward the empire. The planet's tech level picks
        /// a planet-wide pattern (config country.imperialPatterns); a
        /// space-faring nation always takes a side, whatever the pattern.
        /// </summary>
        static void AssignImperialAllegiance(Gen g, PlanetBundle bundle, Rng rng)
        {
            var countries = new List<Country>();
            foreach (var pair in bundle.Countries) countries.Add(pair.Value);
            var n = countries.Count;
            var indices = new List<int>(n);
            var stances = new string[n];
            for (var i = 0; i < n; i++)
            {
                indices.Add(i);
                stances[i] = E.ImperialAllegiance.Indifferent;
            }
            string Side() => rng.Chance(0.5) ? E.ImperialAllegiance.Ally : E.ImperialAllegiance.Enemy;
            var pattern = rng.WeightedKeys(g.Values(E.ImperialPattern.Key), g.Config.Country.ImperialPatterns[bundle.Planet.TechLevel]);
            switch (pattern)
            {
                case E.ImperialPattern.OneAlly:
                    // The empire presented itself as a god, and one nation believed it.
                    stances[rng.Int(0, n - 1)] = E.ImperialAllegiance.Ally;
                    break;
                case E.ImperialPattern.MostlyIndifferent:
                    // One nation, up to a third of them, each on its own side; at least one stays indifferent.
                    var k = Math.Min(rng.Int(1, Math.Max(1, n / 3)), n - 1);
                    foreach (var i in rng.Sample(indices, k)) stances[i] = Side();
                    break;
                case E.ImperialPattern.AllAlly:
                    for (var i = 0; i < n; i++) stances[i] = E.ImperialAllegiance.Ally;
                    break;
                case E.ImperialPattern.AllEnemy:
                    for (var i = 0; i < n; i++) stances[i] = E.ImperialAllegiance.Enemy;
                    break;
                case E.ImperialPattern.Mixed:
                    // Allies and enemies, at least one of each when there are two nations or more.
                    if (n == 1)
                    {
                        stances[0] = Side();
                        break;
                    }
                    for (var i = 0; i < n; i++) stances[i] = E.ImperialAllegiance.Enemy;
                    foreach (var i in rng.Sample(indices, rng.Int(1, n - 1))) stances[i] = E.ImperialAllegiance.Ally;
                    break;
            }
            for (var i = 0; i < n; i++)
            {
                countries[i].ImperialAllegiance = stances[i] == E.ImperialAllegiance.Indifferent && countries[i].TechLevel == E.TechLevel.SpaceFaring
                    ? Side()
                    : stances[i];
            }
        }

        /// <summary>
        /// Settlements stage, once the landscape is known: populations follow
        /// territory size and habitability, and planet history is linked to
        /// the countries (wars and treaties prefer neighbors).
        /// </summary>
        public static void Settle(Gen g, PlanetBundle bundle, Rng rng)
        {
            AllocatePopulation(g, bundle, rng.Fork("population"));
            LinkHistory(g, bundle, rng.Fork("history"));
        }

        // -----------------------------------------------------------------

        static Country BuildCountry(Gen g, PlanetBundle bundle, Rng rng, string id)
        {
            var p = bundle.Planet;
            var naming = new Naming(g);
            var unified = p.CountryCount == 1;
            var c = g.C;

            // Peoples: inherit planet mix, with deviation.
            var species = InheritSpecies(rng.Fork("species"), p.Species);
            var languages = CountryLanguages(g, bundle, rng.Fork("languages"), species);
            var lang = bundle.Languages[languages[0]];
            var religions = InheritReligions(g, bundle, rng.Fork("religions"), lang);

            // Tech
            var tRng = rng.Fork("tech");
            var tech = p.TechLevel;
            var techLevels = g.Values(E.TechLevel.Key);
            if (!unified && tRng.Chance(g.Config.Country.TechDeviationChance))
                tech = techLevels[Gen.Clamp(g.TechIndex(tech) + tRng.Pick(new[] { -1, -1, 1 }), 0, techLevels.Count - 1)];

            // Territory is not known yet, so content constraints see the planet's biomes.
            var ctx = g.BundleContext(bundle);
            ctx.TechLevel = tech;

            // Government
            var gRng = rng.Fork("government");
            var topReligion = religions.Count > 0 ? bundle.Religions[religions[0].ReligionId] : null;
            var devout = topReligion != null && religions[0].Share > 0.55 && c.Religion.ReligionKindTable[topReligion.Kind].Family != "secular";
            var govPool = c.Eligible(g.Values(E.GovernmentType.Key), c.Government.GovernmentTable, ctx, (_, d) =>
            {
                var w = d.Weight * d.Structures.GetOr(p.PoliticalStructure, 1) * d.Origins.GetOr(p.SettlementOrigin, 1);
                if (devout) w *= d.Devout ?? 1;
                return w;
            });
            var government = gRng.Weighted(govPool);
            var gov = c.Government.GovernmentTable[government];

            // Order and freedom
            var oRng = rng.Fork("order");
            var stability = g.ShiftScale(oRng, E.StabilityLevel.Key, p.Stability, gov.Stability, 0.8);
            var law = g.ShiftScale(oRng, E.LawLevel.Key, E.LawLevel.Moderate, gov.Law * 0.6, 0.6);
            var lawIdx = g.IndexOf(E.LawLevel.Key, law);
            var freedom = g.ScaleAt(E.FreedomLevel.Key, 3 - (lawIdx - 2) * 0.6 + gov.Freedom * 0.7 + oRng.Normal(0, 0.5));

            // Economy
            var eRng = rng.Fork("economy");
            var wealth = g.ShiftScale(eRng, E.WealthLevel.Key, p.WealthLevel, 0, 0.8);
            var industryPool = c.Eligible(g.Values(E.Industry.Key), c.Culture.IndustryTable, ctx);
            var industries = eRng.WeightedSample(industryPool, eRng.Int(g.Config.Country.Industries));
            // Insertion-ordered, like a JavaScript Map.
            var exportGoods = new List<string>();
            var exportWeights = new Dictionary<string, double>();
            foreach (var ind in industries)
            {
                foreach (var good in c.Culture.IndustryTable[ind].Goods)
                {
                    if (!exportWeights.ContainsKey(good))
                    {
                        exportGoods.Add(good);
                        exportWeights[good] = 0;
                    }
                    exportWeights[good] += 1.5;
                }
            }
            var exportPool = exportGoods.ConvertAll(good => new WeightedEntry<string>(good, exportWeights[good]));
            var exports = eRng.WeightedSample(exportPool, eRng.Int(2, 3));
            var importPool = new List<WeightedEntry<string>>();
            foreach (var good in g.Values(E.TradeGood.Key))
                if (!exports.Contains(good)) importPool.Add(new WeightedEntry<string>(good, 1));
            var imports = eRng.WeightedSample(importPool, eRng.Int(1, 3));

            // Military
            var mRng = rng.Fork("military");
            var doctrine = mRng.Weighted(c.Eligible(g.Values(E.MilitaryDoctrine.Key), c.Government.MilitaryDoctrineTable, ctx, (k, d) =>
            {
                var w = d.Weight;
                if (k == E.MilitaryDoctrine.Pacifist && topReligion != null && topReligion.Tenets.Contains(E.ReligionTenet.Pacifism)) w *= 6;
                w *= gov.Doctrines.GetOr(k, 1);
                return w;
            }));
            // Strength depends on population, which is allocated later; store a provisional score here.
            var militaryScore = g.IndexOf(E.WealthLevel.Key, wealth) * 0.3 + 0.3 + g.TechIndex(tech) * 0.45 + mRng.Normal(0, 0.6);

            // Culture
            var cRng = rng.Fork("culture");
            var valueWeights = new List<WeightedEntry<string>>();
            foreach (var v in g.Values(E.CultureValue.Key))
                valueWeights.Add(new WeightedEntry<string>(v,
                    c.Culture.CultureValueTable[v].Weight * (1 + gov.Values.GetOr(v, 0)) * (v == E.CultureValue.Faith && devout ? 3 : 1)));
            var values = cRng.WeightedSample(valueWeights, cRng.Int(g.Config.Country.Values));
            var customs = cRng.WeightedSample(c.Eligible(g.Values(E.Custom.Key), c.Culture.CustomTable, ctx), cRng.Int(g.Config.Country.Customs));
            var aesthetic = cRng.Weighted(c.Eligible(g.Values(E.Aesthetic.Key), c.Culture.AestheticTable, ctx));

            // Names and symbols
            var nRng = rng.Fork("names");
            var ph = lang.Phonology;
            var words = c.Words;
            var root = naming.MakePlaceName(ph, nRng.Fork("root"));
            var name = unified && p.WorldGovernment != null
                ? p.WorldGovernment.Name
                : Naming.FillPattern(Naming.PickPattern(nRng, c.Culture.CountryNamePatterns), new Dictionary<string, Func<string>>
                {
                    ["root"] = () => root,
                    ["state"] = () => nRng.Pick(gov.StateNouns),
                    ["adjective"] = () => nRng.Pick(words.Adjectives),
                });
            var demonym = MakeDemonym(g, nRng.Fork("demonym"), root);
            var motto = MakeMotto(g, nRng.Fork("motto"), values);
            var currency = Naming.FillPattern(Naming.PickPattern(nRng, c.Culture.CurrencyPatterns), new Dictionary<string, Func<string>>
            {
                ["root"] = () => naming.MakeRoot(ph, nRng, 1, 2),
                ["coin"] = () => nRng.Pick(c.Culture.CurrencyNouns),
                ["adjective"] = () => nRng.Pick(words.Adjectives),
            });

            return new Country
            {
                Id = id,
                Seed = rng.Seed,
                Name = name,
                Demonym = demonym,
                Motto = motto,
                Species = species,
                Languages = languages,
                ReligionsOrIdeologies = religions,
                GovernmentType = government,
                RulerTitle = gRng.Pick(gov.RulerTitles),
                Stability = stability,
                LawLevel = law,
                FreedomLevel = freedom,
                WealthLevel = wealth,
                TechLevel = tech,
                PrimaryIndustries = industries,
                Exports = exports,
                Imports = imports,
                CurrencyName = currency,
                // Provisional; finalized in AllocatePopulation once populations are known.
                MilitaryStrength = g.ScaleAt(E.MilitaryStrength.Key, militaryScore),
                MilitaryDoctrine = doctrine,
                Values = values,
                Customs = customs,
                Aesthetic = aesthetic,
            };
        }

        static List<SpeciesShare> InheritSpecies(Rng rng, List<SpeciesShare> planetSpecies)
        {
            var boosted = planetSpecies.Count > 1 && rng.Chance(0.15) ? rng.Pick(planetSpecies).SpeciesId : null;
            var weights = new List<double>();
            foreach (var s in planetSpecies)
            {
                var w = s.Share * Math.Exp(rng.Normal(0, 0.4));
                if (s.SpeciesId == boosted) w *= 4;
                // Small minorities are often absent from a given country.
                if (s.Share < 0.1 && rng.Chance(0.4)) w = 0;
                weights.Add(w);
            }
            if (!weights.Exists(w => w > 0)) weights[0] = 1;
            var kept = new List<string>();
            var keptWeights = new List<double>();
            for (var i = 0; i < planetSpecies.Count; i++)
            {
                if (!(weights[i] > 0)) continue;
                kept.Add(planetSpecies[i].SpeciesId);
                keptWeights.Add(weights[i]);
            }
            var shares = Rng.NormalizeShares(keptWeights);
            var result = new List<SpeciesShare>();
            for (var i = 0; i < kept.Count; i++) result.Add(new SpeciesShare { SpeciesId = kept[i], Share = shares[i] });
            Js.Sort(result, (a, b) => b.Share - a.Share);
            return result;
        }

        /// <summary>Languages whose speakers live here, most-spoken first; sometimes a local dialect of its own.</summary>
        static List<string> CountryLanguages(Gen g, PlanetBundle bundle, Rng rng, List<SpeciesShare> species)
        {
            var all = new List<Language>();
            foreach (var pair in bundle.Languages) all.Add(pair.Value);
            double Share(string sid) => species.Find(s => s.SpeciesId == sid)?.Share ?? 0;
            double Weight(Language l)
            {
                double sum = 0;
                foreach (var sid in l.SpeakerSpeciesIds) sum += Share(sid);
                return sum * (bundle.Planet.DominantLanguages.Contains(l.Id) ? 1.5 : 1) * (l.Origin == E.LanguageOrigin.Creole ? 0.5 : 1);
            }
            var ranked = new List<(string id, double w)>();
            foreach (var l in all)
            {
                var w = Weight(l) * rng.Float(0.7, 1.3);
                if (w > 0) ranked.Add((l.Id, w));
            }
            Js.Sort(ranked, (a, b) => b.w - a.w != 0 ? b.w - a.w : string.CompareOrdinal(a.id, b.id));
            var chosen = new List<string>();
            for (var i = 0; i < ranked.Count; i++)
                if (i == 0 || (i < 3 && ranked[i].w >= 0.12)) chosen.Add(ranked[i].id);
            if (rng.Chance(g.Config.Country.DialectChance) && all.Count < g.Config.Country.MaxLanguages)
            {
                var parent = bundle.Languages[chosen[0]];
                var dialect = Peoples.AddLanguage(g, bundle, rng.Fork("dialect"), parent.Style, parent.Origin, new List<string> { species[0].SpeciesId });
                chosen.Insert(0, dialect.Id);
            }
            return chosen;
        }

        static List<ReligionShare> InheritReligions(Gen g, PlanetBundle bundle, Rng rng, Language lang)
        {
            var planetShares = bundle.Planet.DominantReligionsOrIdeologies;
            double total = 0;
            foreach (var r in planetShares) total += r.Share;
            var affiliated = Gen.Clamp(total + rng.Normal(0, 0.08), 0.3, 1);
            // All the noise first, then the filter's rolls, as map() then filter() do.
            var weighed = new List<(string id, double w)>();
            foreach (var r in planetShares) weighed.Add((r.ReligionId, r.Share * Math.Exp(rng.Normal(0, 0.5))));
            var entries = weighed.FindAll(r => r.w > 0.03 || rng.Chance(0.5));
            if (rng.Chance(g.Config.Country.LocalFaithChance) && bundle.Religions.Count < g.Config.Country.MaxReligions)
            {
                var kinds = g.C.Eligible(g.Values(E.ReligionKind.Key), g.C.Religion.ReligionKindTable, g.BundleContext(bundle));
                var faith = Peoples.AddReligion(g, bundle, rng.Fork("local-faith"), rng.Weighted(kinds), lang);
                entries.Add((faith.Id, rng.Float(0.2, 0.7)));
            }
            var result = new List<ReligionShare>();
            if (entries.Count == 0) return result;
            var shares = Rng.NormalizeShares(entries.ConvertAll(e => e.w), Js.Round(affiliated * 1000) / 1000);
            for (var i = 0; i < entries.Count; i++) result.Add(new ReligionShare { ReligionId = entries[i].id, Share = shares[i] });
            Js.Sort(result, (a, b) => b.Share - a.Share);
            return result;
        }

        static readonly Regex WordBreak = new Regex("[ \\-]");
        static readonly Regex TrailingApostrophe = new Regex("'$");
        static readonly Regex VowelEnd = new Regex("[aeiouy]$", RegexOptions.IgnoreCase);

        static string MakeDemonym(Gen g, Rng rng, string root)
        {
            var b = TrailingApostrophe.Replace(WordBreak.Split(root)[0], "");
            var suffixes = g.C.Culture.DemonymSuffixes;
            return Naming.AttachSuffix(b, rng.Pick(VowelEnd.IsMatch(b) ? suffixes.Vowel : suffixes.Consonant));
        }

        static string MakeMotto(Gen g, Rng rng, List<string> values)
        {
            var nouns = values.ConvertAll(v => g.C.Culture.CultureValueTable[v].Noun);
            var patterns = new List<NamePattern>();
            foreach (var pt in g.C.Culture.MottoPatterns)
                if (!(pt.Pattern.Contains("{value3}") && nouns.Count < 3)) patterns.Add(pt);
            var text = Naming.FillPattern(Naming.PickPattern(rng, patterns), new Dictionary<string, Func<string>>
            {
                ["value1"] = () => nouns[0],
                ["value2"] = () => nouns.Count > 1 ? nouns[1] : nouns[0],
                ["value3"] = () => nouns.Count > 2 ? nouns[2] : nouns[0],
            });
            return text.Length == 0 ? text : char.ToUpperInvariant(text[0]) + text.Substring(1);
        }

        // -----------------------------------------------------------------

        /// <summary>Split the planet population across countries by area and habitability. Countries never exceed the planet.</summary>
        static void AllocatePopulation(Gen g, PlanetBundle bundle, Rng rng)
        {
            var countries = new List<Country>();
            foreach (var pair in bundle.Countries) countries.Add(pair.Value);
            var total = Math.Floor(bundle.Planet.Population * rng.Float(0.9, 0.99));
            var weights = new List<double>();
            foreach (var c in countries)
            {
                var hab = g.Habitability(c.Biomes, c.Terrains);
                weights.Add(c.AreaShare * Math.Max(0.05, hab) * rng.Float(0.6, 1.4));
            }
            double sum = 0;
            foreach (var w in weights) sum += w;
            for (var i = 0; i < countries.Count; i++)
            {
                var c = countries[i];
                c.Population = (long)Math.Max(100, Gen.FloorSig(total * weights[i] / sum, 3));
                var score = (Math.Log10(c.Population) - 4) * 0.45
                    + g.IndexOf(E.WealthLevel.Key, c.WealthLevel) * 0.3 + 0.25 + g.TechIndex(c.TechLevel) * 0.35 + rng.Normal(0, 0.5);
                var strength = g.C.Government.MilitaryDoctrineTable[c.MilitaryDoctrine].Strength;
                c.MilitaryStrength = g.ScaleAt(E.MilitaryStrength.Key, Gen.Clamp(score * strength, 0, 5));
            }
            // Guard against tiny planets where the 100-person floor overshoots.
            double allocated = 0;
            foreach (var c in countries) allocated += c.Population;
            double planetPopulation = bundle.Planet.Population;
            if (allocated > planetPopulation)
                foreach (var c in countries) c.Population = (long)Math.Floor(c.Population * planetPopulation / allocated);
        }

        /// <summary>
        /// Founding dates and key events. Planet events after a country's
        /// founding pull in the countries involved; each involved country gets
        /// a key event pointing at the planet event via parent_event_id.
        /// </summary>
        static void LinkHistory(Gen g, PlanetBundle bundle, Rng rng)
        {
            var p = bundle.Planet;
            var history = g.C.History;
            var outcomes = g.Values(E.EventOutcome.Key);
            var countries = new List<Country>();
            foreach (var pair in bundle.Countries) countries.Add(pair.Value);
            var colonization = p.History.Find(e => e.EventType == E.HistoricalEventType.Colonization);
            var earliest = colonization != null
                ? colonization.Date + 1
                : (p.History.Count > 0 ? p.History[0].Date : -1000) - rng.Int(50, 600);
            var unification = p.History.FindLast(e => e.EventType == E.HistoricalEventType.Unification);

            foreach (var c in countries)
            {
                var r = rng.Fork($"founding:{c.Id}");
                if (countries.Count == 1 && unification != null) c.FoundingDate = unification.Date;
                else c.FoundingDate = earliest + (int)Math.Floor((-10 - earliest) * Math.Pow(r.Next(), 1.6));
            }

            var linked = new Dictionary<string, List<HistoricalEvent>>();
            foreach (var c in countries) linked[c.Id] = new List<HistoricalEvent>();
            foreach (var e in p.History)
            {
                var r = rng.Fork($"link:{e.Id}");
                var available = countries.FindAll(c => c.FoundingDate < e.Date);
                var count = 0;
                if (Array.IndexOf(history.MultiCountryEvents, e.EventType) >= 0)
                    count = available.Count >= 2
                        ? Math.Min(available.Count, e.EventType == E.HistoricalEventType.Unification ? r.Int(2, 5) : r.Int(2, 3))
                        : 0;
                else if (Array.IndexOf(history.SingleCountryEvents, e.EventType) >= 0)
                    count = Math.Min(available.Count, r.Int(1, 2));
                if (count == 0) continue;
                var involved = r.Sample(available, count);
                foreach (var c in involved)
                    if (!e.InvolvedRefs.Contains(c.Id)) e.InvolvedRefs.Add(c.Id);
                foreach (var c in involved)
                {
                    linked[c.Id].Add(new HistoricalEvent
                    {
                        Id = "",
                        Date = e.Date,
                        EventType = e.EventType,
                        InvolvedRefs = e.InvolvedRefs.FindAll(reference => reference != c.Id),
                        Outcome = r.Fork(c.Id).Weighted(Gen.Biased(outcomes, history.HistoricalEventTable[e.EventType].Outcomes)),
                        ParentEventId = e.Id,
                    });
                }
            }

            var eventTypes = g.Values(E.HistoricalEventType.Key);
            foreach (var c in countries)
            {
                var r = rng.Fork($"events:{c.Id}");
                var target = r.Int(g.Config.Country.KeyEvents);
                var founding = new HistoricalEvent
                {
                    Id = "",
                    Date = c.FoundingDate,
                    EventType = E.HistoricalEventType.Founding,
                    Outcome = r.Weighted(Gen.Biased(outcomes, history.HistoricalEventTable[E.HistoricalEventType.Founding].Outcomes)),
                };
                // Keep the most recent linked events if there are too many (slice(-(target - 1))).
                var all = linked[c.Id];
                var keep = target - 1;
                var fromPlanet = keep <= 0 || keep >= all.Count ? new List<HistoricalEvent>(all) : all.GetRange(all.Count - keep, keep);
                var own = new List<HistoricalEvent>();
                while (1 + fromPlanet.Count + own.Count < target && c.FoundingDate < -2)
                {
                    var type = r.WeightedBy(eventTypes, t =>
                    {
                        var def = history.HistoricalEventTable[t];
                        return def.Unique ? 0 : def.Weights.GetOr("country", 0);
                    });
                    var date = -r.Int(1, -c.FoundingDate - 1);
                    // Wars and treaties need a counterpart that existed at the time: a neighbor if possible.
                    var existing = countries.FindAll(o => o.Id != c.Id && o.FoundingDate < date);
                    var near = existing.FindAll(o => c.NeighborIds.Contains(o.Id));
                    var partner = near.Count > 0 ? r.Pick(near) : existing.Count > 0 ? r.Pick(existing) : null;
                    var multi = Array.IndexOf(history.MultiCountryEvents, type) >= 0;
                    var eventType = multi && partner == null
                        ? (type == E.HistoricalEventType.War || type == E.HistoricalEventType.Invasion ? E.HistoricalEventType.CivilWar : E.HistoricalEventType.Reform)
                        : type;
                    own.Add(new HistoricalEvent
                    {
                        Id = "",
                        Date = date,
                        EventType = eventType,
                        InvolvedRefs = multi && partner != null ? new List<string> { partner.Id } : new List<string>(),
                        Outcome = r.Weighted(Gen.Biased(outcomes, history.HistoricalEventTable[eventType].Outcomes)),
                    });
                }
                var events = new List<HistoricalEvent> { founding };
                events.AddRange(fromPlanet);
                events.AddRange(own);
                Js.Sort(events, (a, b) => a.Date - b.Date);
                for (var i = 0; i < events.Count; i++) events[i].Id = $"event_{c.Id}_{i}";
                c.KeyEvents = events;
            }
        }
    }
}
