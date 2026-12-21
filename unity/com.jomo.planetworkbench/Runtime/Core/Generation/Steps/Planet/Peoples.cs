using System;
using System.Collections.Generic;
using System.Text.RegularExpressions;

namespace Jomo.PlanetWorkbench.Generation
{
    /// <summary>steps/planet/peoples.ts</summary>
    static class Peoples
    {
        public static Language AddLanguage(Gen g, PlanetBundle bundle, Rng rng, string style, string origin, List<string> speakers)
        {
            var naming = new Naming(g);
            var id = Ids.Make(Ids.Language, bundle.Languages.Count);
            var lRng = rng.Fork(id);
            var phonology = naming.BuildPhonology(style, lRng.Fork("phonology"));
            var lang = new Language
            {
                Id = id,
                Name = naming.MakeLanguageName(phonology, style, lRng.Fork("name")),
                Style = style,
                Origin = origin,
                SpeakerSpeciesIds = speakers,
                Phonology = phonology,
            };
            bundle.Languages.Add(id, lang);
            return lang;
        }

        static readonly Regex KeepsPlural = new Regex("[sx']$", RegexOptions.IgnoreCase);

        /// <summary>
        /// Species present on the planet, their languages, and the planet's faiths.
        /// Natives come first; colonists are drawn from the galactic pool, weighted
        /// by how comfortable the world is for them.
        /// </summary>
        public static void Roll(Gen g, PlanetBundle bundle, Rng rng)
        {
            var p = bundle.Planet;
            var naming = new Naming(g);
            var speciesContent = g.C.Species;
            var styles = g.Values(E.LanguageStyle.Key);
            var shareIds = new List<string>();
            var shareWeights = new List<double>();
            var nativeId = Ids.Make(Ids.Species, 0);

            // Native species and their language(s)
            if (p.NativeSapients)
            {
                var nRng = rng.Fork("natives");
                IReadOnlyTable<double> biologyWeights = null;
                if (speciesContent.NativeBiologyByType.TryGetValue(p.PlanetType, out var byType)) biologyWeights = byType;
                else if (speciesContent.NativeBiologyByBiosphere.TryGetValue(p.Biosphere, out var byBiosphere)) biologyWeights = byBiosphere;
                else biologyWeights = new Table<double> { { E.Biology.Carbon, 1 } };
                var biology = nRng.Weighted(Gen.Biased(g.Values(E.Biology.Key), biologyWeights));
                var bdef = speciesContent.NativeBiologyTable[biology];
                var style = nRng.Weighted(Gen.Biased(styles, bdef.Styles));
                var lang = AddLanguage(g, bundle, nRng, style, E.LanguageOrigin.Native, new List<string> { nativeId });
                var root = naming.MakeRoot(lang.Phonology, nRng.Fork("species-name"), 1, 2);
                var name = nRng.Chance(0.6) ? Naming.AttachSuffix(root, nRng.Pick(speciesContent.SpeciesNameSuffixes)) : root;
                var plural = KeepsPlural.IsMatch(name) || nRng.Chance(0.4) ? name : name + "s";
                double mean = p.TemperatureRange.Mean;
                var breathes = new List<string> { p.Atmosphere.Composition };
                foreach (var b in bdef.BreathesExtra)
                    if (!breathes.Contains(b)) breathes.Add(b);
                var species = new Species
                {
                    Id = nativeId,
                    ContentKey = null,
                    Name = name,
                    PluralName = plural,
                    Origin = E.SpeciesOrigin.Native,
                    Biology = biology,
                };
                // Object literal order: these roll in turn.
                species.BodyPlan = nRng.Weighted(Gen.Biased(g.Values(E.BodyPlan.Key), bdef.BodyPlans));
                species.GenderSystem = nRng.Weighted(Gen.Biased(g.Values(E.GenderSystem.Key), bdef.Genders));
                species.LifespanYears = Js.Round(nRng.Float(bdef.Lifespan.Min, bdef.Lifespan.Max) / 5) * 5;
                species.ComfortTemperature = new[] { Js.Round(mean - bdef.ComfortSpread / 2), Js.Round(mean + bdef.ComfortSpread / 2) };
                species.Breathes = breathes;
                bundle.Species.Add(nativeId, species);
                shareIds.Add(nativeId);
                shareWeights.Add(1);
                // A second (related or unrelated) native tongue.
                if (nRng.Chance(0.4))
                {
                    var secondStyle = nRng.Chance(0.6) ? style : nRng.Weighted(Gen.Biased(styles, bdef.Styles));
                    AddLanguage(g, bundle, nRng.Fork("second"), secondStyle, E.LanguageOrigin.Native, new List<string> { nativeId });
                }
            }

            // Colonist species
            if (p.SettlementOrigin != E.SettlementOrigin.Native)
            {
                var cRng = rng.Fork("colonists");
                var countWeights = p.SettlementOrigin == E.SettlementOrigin.LostColony ? new double[] { 0, 6, 2 }
                    : p.SettlementOrigin == E.SettlementOrigin.Mixed ? new double[] { 0, 5, 2, 1 } : new double[] { 0, 5, 3, 1.5 };
                var countEntries = new List<WeightedEntry<int>>();
                for (var i = 0; i < countWeights.Length; i++) countEntries.Add(new WeightedEntry<int>(i, countWeights[i]));
                var count = cRng.Weighted(countEntries);
                double mean = p.TemperatureRange.Mean;
                var pool = new List<WeightedEntry<string>>();
                foreach (var pair in speciesContent.GalacticSpecies)
                {
                    var d = pair.Value;
                    var comfy = mean >= d.Comfort.Min && mean <= d.Comfort.Max ? 1 : 0.15;
                    var breathes = Array.IndexOf(d.Breathes, p.Atmosphere.Composition) >= 0 ? 1 : 0.3;
                    pool.Add(new WeightedEntry<string>(pair.Key, d.Weight * d.Favors.GetOr(p.PlanetType, 1) * comfy * breathes));
                }
                var chosen = cRng.WeightedSample(pool, count);
                var colonistWeights = cRng.Shares(chosen.Count, 0.7);
                var nativeShare = p.NativeSapients ? cRng.Float(0.4, 0.9) : 0;
                if (p.NativeSapients) shareWeights[0] = nativeShare;
                for (var i = 0; i < chosen.Count; i++)
                {
                    var key = chosen[i];
                    var d = speciesContent.GalacticSpecies[key];
                    var id = Ids.Make(Ids.Species, bundle.Species.Count);
                    bundle.Species.Add(id, new Species
                    {
                        Id = id,
                        ContentKey = key,
                        Name = d.Name,
                        PluralName = d.Plural,
                        Origin = E.SpeciesOrigin.Galactic,
                        Biology = d.Biology,
                        BodyPlan = d.BodyPlan,
                        GenderSystem = d.GenderSystem,
                        LifespanYears = d.Lifespan,
                        ComfortTemperature = new[] { d.Comfort.Min, d.Comfort.Max },
                        Breathes = new List<string>(d.Breathes),
                    });
                    shareIds.Add(id);
                    shareWeights.Add((1 - nativeShare) * colonistWeights[i]);
                    var sRng = cRng.Fork($"lang:{key}");
                    var style = sRng.Weighted(Gen.Biased(styles, d.Styles));
                    AddLanguage(g, bundle, sRng, style, E.LanguageOrigin.Colonial, new List<string> { id });
                    // Large colonist populations sometimes keep two tongues.
                    if (bundle.Languages.Count < g.Config.Planet.MaxLanguages && colonistWeights[i] > 0.5 && sRng.Chance(0.25))
                    {
                        var secondRng = sRng.Fork("second");
                        AddLanguage(g, bundle, secondRng, sRng.Weighted(Gen.Biased(styles, d.Styles)), E.LanguageOrigin.Colonial, new List<string> { id });
                    }
                }
                // Contact zones breed creoles.
                if (p.SettlementOrigin == E.SettlementOrigin.Mixed && cRng.Chance(0.3) && bundle.Languages.Count < g.Config.Planet.MaxLanguages)
                {
                    var langs = new List<Language>();
                    foreach (var pair in bundle.Languages) langs.Add(pair.Value);
                    var style = cRng.Pick(langs).Style;
                    var others = new List<string>();
                    foreach (var sid in bundle.Species.Keys)
                        if (sid != nativeId) others.Add(sid);
                    var partner = cRng.Pick(others);
                    AddLanguage(g, bundle, cRng.Fork("creole"), style, E.LanguageOrigin.Creole, new List<string> { nativeId, partner });
                }
            }

            var shareValues = Rng.NormalizeShares(shareWeights);
            var shares = new List<SpeciesShare>();
            for (var i = 0; i < shareIds.Count; i++) shares.Add(new SpeciesShare { SpeciesId = shareIds[i], Share = shareValues[i] });
            Js.Sort(shares, (a, b) => b.Share - a.Share);
            p.Species = shares;
            p.NativeSpeciesId = p.NativeSapients ? nativeId : null;

            // Dominant languages: estimate speakers from species shares.
            var languages = new List<Language>();
            foreach (var pair in bundle.Languages) languages.Add(pair.Value);
            double SpeakerWeight(Language lang)
            {
                double w = 0;
                foreach (var sid in lang.SpeakerSpeciesIds)
                {
                    var found = p.Species.Find(s => s.SpeciesId == sid);
                    var share = found?.Share ?? 0;
                    var tongues = languages.FindAll(l => l.SpeakerSpeciesIds.Contains(sid)).Count;
                    w += share / tongues;
                }
                return lang.Origin == E.LanguageOrigin.Creole ? w * 0.35 : w;
            }
            var ranked = new List<(string id, double w)>();
            foreach (var l in languages) ranked.Add((l.Id, SpeakerWeight(l)));
            Js.Sort(ranked, (a, b) => b.w - a.w != 0 ? b.w - a.w : string.CompareOrdinal(a.id, b.id));
            p.DominantLanguages = new List<string>();
            for (var i = 0; i < ranked.Count; i++)
                if (i == 0 || (i < 3 && ranked[i].w >= 0.15)) p.DominantLanguages.Add(ranked[i].id);

            RollReligions(g, bundle, rng.Fork("religions"));
        }

        /// <summary>Create a faith of the given kind, named in the given language, and add it to the bundle.</summary>
        public static Religion AddReligion(Gen g, PlanetBundle bundle, Rng rng, string kind, Language lang)
        {
            var naming = new Naming(g);
            var id = Ids.Make(Ids.Religion, bundle.Religions.Count);
            var r = rng.Fork(id);
            var def = g.C.Religion.ReligionKindTable[kind];
            var ph = lang.Phonology;
            var focus = def.HasFocus ? naming.MakeGivenName(ph, r.Fork("focus"), "none") : null;
            var words = g.C.Words;
            var name = Naming.FillPattern(Naming.PickPattern(r, g.C.Patterns.ReligionNamePatterns[def.Family]), new Dictionary<string, Func<string>>
            {
                ["focus"] = () => focus ?? naming.MakeRoot(ph, r, 1, 2),
                ["root"] = () => naming.MakeRoot(ph, r, 1, 2),
                ["adjective"] = () => r.Pick(words.Adjectives),
                ["noun"] = () => r.Pick(words.Nouns),
            });
            var tenetPool = Gen.Biased(g.Values(E.ReligionTenet.Key), def.Tenets);
            var tenets = r.WeightedSample(tenetPool, r.Int(2, 3));
            var origin = lang.Origin == E.LanguageOrigin.Creole || (bundle.Planet.SettlementOrigin == E.SettlementOrigin.Mixed && r.Chance(0.2))
                ? "syncretic"
                : lang.Origin == E.LanguageOrigin.Native ? "native" : "imported";
            var religion = new Religion { Id = id, Name = name, Kind = kind, Tenets = tenets, FocusName = focus, Origin = origin, ChurchOrgId = null };
            bundle.Religions.Add(id, religion);
            return religion;
        }

        static void RollReligions(Gen g, PlanetBundle bundle, Rng rng)
        {
            var p = bundle.Planet;
            var pool = g.C.Eligible(g.Values(E.ReligionKind.Key), g.C.Religion.ReligionKindTable, g.PlanetContext(p));
            var count = rng.Weighted(new List<WeightedEntry<int>>
            {
                new WeightedEntry<int>(1, 3), new WeightedEntry<int>(2, 4), new WeightedEntry<int>(3, 2), new WeightedEntry<int>(4, 1),
            });
            var kinds = rng.WeightedSample(pool, Math.Min(count, g.Config.Planet.Religions.IntMax));
            var dominant = p.DominantLanguages.ConvertAll(id => bundle.Languages[id]);
            var allLanguages = new List<Language>();
            foreach (var pair in bundle.Languages) allLanguages.Add(pair.Value);

            var religions = new List<Religion>();
            for (var i = 0; i < kinds.Count; i++)
            {
                var r = rng.Fork(Ids.Make(Ids.Religion, i));
                var lang = r.Chance(0.75) ? r.Pick(dominant) : r.Pick(allLanguages);
                religions.Add(AddReligion(g, bundle, r, kinds[i], lang));
            }

            // Shares of the population; the remainder is unaffiliated.
            var affiliated = rng.Float(0.6, 0.98);
            var weights = new List<double>();
            foreach (var _ in religions) weights.Add(Math.Pow(rng.Float(0.1, 1), 1.5));
            var shares = Rng.NormalizeShares(weights, Js.Round(affiliated * 1000) / 1000);
            var result = new List<ReligionShare>();
            for (var i = 0; i < religions.Count; i++) result.Add(new ReligionShare { ReligionId = religions[i].Id, Share = shares[i] });
            Js.Sort(result, (a, b) => b.Share - a.Share);
            p.DominantReligionsOrIdeologies = result;
        }
    }
}
