using System;
using System.Collections.Generic;

namespace Jomo.PlanetWorkbench.Generation
{
    /// <summary>steps/planet/history.ts</summary>
    static class History
    {
        sealed class Draft
        {
            public string Type;
            public int Date;
            public List<string> Refs;
        }

        /// <summary>
        /// Planet history: 3 to 5 events in chronological order. Origin fixes
        /// the opening beats (colonization, contact, a lost colony's collapse);
        /// the rest are drawn from the planet-scope event table. Countries are
        /// linked in once the landscape is known.
        /// </summary>
        public static void Roll(Gen g, PlanetBundle bundle, Rng rng)
        {
            var p = bundle.Planet;
            var natives = p.NativeSpeciesId != null ? new List<string> { p.NativeSpeciesId } : new List<string>();
            var colonists = new List<string>();
            foreach (var s in p.Species)
                if (!natives.Contains(s.SpeciesId)) colonists.Add(s.SpeciesId);
            var total = rng.Int(g.Config.Planet.HistoryEvents);
            var fixedDrafts = new List<Draft>();
            int earliest;

            switch (p.SettlementOrigin)
            {
                case E.SettlementOrigin.Native:
                    earliest = -rng.Int(1500, 4000);
                    break;
                case E.SettlementOrigin.Mixed:
                {
                    earliest = -rng.Int(1200, 3000);
                    var date = -rng.Int(80, 600);
                    var refs = new List<string>(natives) { rng.Pick(colonists) };
                    fixedDrafts.Add(new Draft { Type = E.HistoricalEventType.Contact, Date = date, Refs = refs });
                    break;
                }
                case E.SettlementOrigin.Colonial:
                {
                    var date = -rng.Int(40, 500);
                    earliest = date;
                    fixedDrafts.Add(new Draft { Type = E.HistoricalEventType.Colonization, Date = date, Refs = colonists.GetRange(0, Math.Min(2, colonists.Count)) });
                    break;
                }
                case E.SettlementOrigin.LostColony:
                {
                    var date = -rng.Int(400, 1500);
                    earliest = date;
                    fixedDrafts.Add(new Draft { Type = E.HistoricalEventType.Colonization, Date = date, Refs = colonists.GetRange(0, Math.Min(2, colonists.Count)) });
                    fixedDrafts.Add(new Draft { Type = E.HistoricalEventType.Collapse, Date = date + rng.Int(20, 200), Refs = new List<string>() });
                    break;
                }
                default:
                    throw new InvalidOperationException($"History has no opening for settlement origin {p.SettlementOrigin}");
            }

            var ctx = g.PlanetContext(p);
            var history = g.C.History;
            var used = new HashSet<string>();
            foreach (var f in fixedDrafts) used.Add(f.Type);
            var drafts = new List<Draft>(fixedDrafts);
            var fillRng = rng.Fork("fill");
            var religionIds = p.DominantReligionsOrIdeologies.ConvertAll(r => r.ReligionId);
            var speciesIds = p.Species.ConvertAll(s => s.SpeciesId);
            while (drafts.Count < total)
            {
                var pool = new List<WeightedEntry<string>>();
                foreach (var t in g.Values(E.HistoricalEventType.Key))
                {
                    var def = history.HistoricalEventTable[t];
                    if (def.Unique && used.Contains(t)) continue;
                    if (!g.C.Meets(def.Constraints, ctx)) continue;
                    pool.Add(new WeightedEntry<string>(t, def.Weights.GetOr("planet", 0)));
                }
                var type = fillRng.Weighted(pool);
                used.Add(type);
                var refs = new List<string>();
                if (Array.IndexOf(history.FaithEvents, type) >= 0 && religionIds.Count > 0 && fillRng.Chance(0.7)) refs.Add(fillRng.Pick(religionIds));
                if (Array.IndexOf(history.SpeciesEvents, type) >= 0 && fillRng.Chance(0.6)) refs.Add(fillRng.Pick(speciesIds));
                drafts.Add(new Draft { Type = type, Date = -fillRng.Int(5, -earliest), Refs = refs });
            }

            // Chronological order with distinct years.
            Js.Sort(drafts, (a, b) => a.Date - b.Date);
            for (var i = 1; i < drafts.Count; i++)
                if (drafts[i].Date <= drafts[i - 1].Date) drafts[i].Date = drafts[i - 1].Date + 1;
            var outRng = rng.Fork("outcomes");
            var outcomes = g.Values(E.EventOutcome.Key);
            p.History = new List<HistoricalEvent>();
            for (var i = 0; i < drafts.Count; i++)
            {
                var d = drafts[i];
                var refs = new List<string>();
                foreach (var r in d.Refs)
                    if (!refs.Contains(r)) refs.Add(r);
                p.History.Add(new HistoricalEvent
                {
                    Id = $"event_planet_{i}",
                    Date = Math.Min(-1, d.Date),
                    EventType = d.Type,
                    InvolvedRefs = refs,
                    Outcome = outRng.Weighted(Gen.Biased(outcomes, history.HistoricalEventTable[d.Type].Outcomes)),
                    ParentEventId = null,
                });
            }
        }
    }

    /// <summary>steps/planet/names.ts</summary>
    static class PlanetNames
    {
        /// <summary>
        /// Naming pass. Runs after all structure is rolled, so names never
        /// influence logic. Native names use the dominant language; the catalog
        /// name and star system use a galactic surveyor language.
        /// </summary>
        public static void Roll(Gen g, PlanetBundle bundle, Rng rng)
        {
            var p = bundle.Planet;
            var naming = new Naming(g);
            var words = g.C.Words;
            var patterns = g.C.Patterns;
            var ph = bundle.Languages[p.DominantLanguages[0]].Phonology;

            // Surveyors' language: colonists' style if any, otherwise anyone's.
            var sRng = rng.Fork("surveyor");
            var colonistKeys = new List<string>();
            foreach (var s in p.Species)
            {
                var key = bundle.Species[s.SpeciesId].ContentKey;
                if (key != null) colonistKeys.Add(key);
            }
            var styles = g.Values(E.LanguageStyle.Key);
            var surveyorStyle = colonistKeys.Count > 0 && sRng.Chance(0.6)
                ? sRng.WeightedBy(styles, st => g.C.Species.GalacticSpecies[colonistKeys[0]].Styles.GetOr(st, 0))
                : sRng.Pick(styles);
            var surveyor = naming.BuildPhonology(surveyorStyle, sRng.Fork("phonology"));

            var nRng = rng.Fork("planet");
            p.StarSystem = Naming.FillPattern(Naming.PickPattern(nRng, patterns.StarSystemPatterns), new Dictionary<string, Func<string>>
            {
                ["root"] = () => naming.MakeRoot(surveyor, nRng, 2, 2),
                ["adjective"] = () => nRng.Pick(words.Adjectives),
            });
            p.NativeName = naming.MakePlaceName(ph, nRng.Fork("native"));
            var numeral = words.Roman[Math.Min(words.Roman.Length, p.OrbitalPosition) - 1];
            if (p.SettlementOrigin != E.SettlementOrigin.Native && nRng.Chance(0.5))
            {
                // Colonists usually call the world what they named it.
                p.Name = p.NativeName;
            }
            else
            {
                p.Name = Naming.FillPattern(Naming.PickPattern(nRng, patterns.PlanetNamePatterns), new Dictionary<string, Func<string>>
                {
                    ["root"] = () => naming.MakeRoot(surveyor, nRng, 2, 3),
                    ["system"] = () => p.StarSystem,
                    ["numeral"] = () => numeral,
                    ["adjective"] = () => nRng.Pick(words.Adjectives),
                });
            }

            for (var i = 0; i < p.Moons.Count; i++)
            {
                var r = rng.Fork($"moon:{i}");
                p.Moons[i].Name = Naming.FillPattern(Naming.PickPattern(r, patterns.MoonNamePatterns), new Dictionary<string, Func<string>>
                {
                    ["root"] = () => naming.MakeRoot(ph, r, 1, 3),
                    ["adjective"] = () => r.Pick(words.Adjectives),
                });
            }

            if (p.WorldGovernment != null)
            {
                var r = rng.Fork("world-government");
                var kind = p.PoliticalStructure == E.PoliticalStructure.Federation ? "federation" : "unified";
                p.WorldGovernment.Name = Naming.FillPattern(Naming.PickPattern(r, patterns.WorldGovernmentPatterns), new Dictionary<string, Func<string>>
                {
                    ["native"] = () => p.NativeName,
                    ["gov"] = () => r.Pick(words.GovernmentNouns[kind]),
                    ["adjective"] = () => r.Pick(words.Adjectives),
                });
                p.WorldGovernment.LeaderTitle = r.Pick(words.WorldLeaderTitles[kind]);
            }
        }
    }
}
