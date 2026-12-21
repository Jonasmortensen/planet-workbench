using System;
using System.Collections.Generic;
using System.Text.RegularExpressions;

namespace Jomo.PlanetWorkbench.Generation
{
    /// <summary>
    /// Words and names from a language's phonology (the TypeScript
    /// <c>naming/language.ts</c> and <c>naming/names.ts</c>).
    /// </summary>
    sealed class Naming
    {
        readonly Gen g;

        public Naming(Gen g) => this.g = g;

        // -----------------------------------------------------------------
        // Phonology

        List<WeightedEntry<string>> SamplePool(Rng rng, Table<double> pool, double keep, int minKeep)
        {
            var entries = new List<WeightedEntry<string>>(pool.Count);
            foreach (var pair in pool) entries.Add(new WeightedEntry<string>(pair.Key, pair.Value));
            var kept = new List<WeightedEntry<string>>();
            foreach (var e in entries)
                if (rng.Chance(keep)) kept.Add(e);
            if (kept.Count < minKeep) kept = rng.Shuffle(entries).GetRange(0, Math.Min(minKeep, entries.Count));
            // Keep the "empty" option whenever the style has one, so open syllables stay possible.
            var empty = entries.FindIndex(e => e.Value == "");
            if (empty >= 0 && kept.FindIndex(e => e.Value == "") < 0) kept.Add(entries[empty]);
            var output = new List<WeightedEntry<string>>(kept.Count);
            foreach (var e in kept) output.Add(new WeightedEntry<string>(e.Value, Js.Round(e.Weight * rng.Float(0.6, 1.6) * 100) / 100));
            return output;
        }

        /// <summary>
        /// A concrete phonology from a style. Two languages of the same style
        /// share sound tendencies but differ in which sounds they favor,
        /// their syllable shapes and their suffixes.
        /// </summary>
        public Phonology BuildPhonology(string style, Rng rng)
        {
            var def = g.C.Styles.NameStyles[style];
            double Jitter(double v) => Math.Min(1, Math.Max(0, Js.Round((v + rng.Float(-0.1, 0.1)) * 100) / 100));
            // Same order as the TypeScript object literal: each line rolls.
            var ph = new Phonology();
            ph.Onsets = SamplePool(rng, def.Onsets, def.Keep, 5);
            ph.Nuclei = SamplePool(rng, def.Nuclei, def.Keep, 3);
            ph.Codas = SamplePool(rng, def.Codas, def.Keep, 3);
            ph.Syllables = new List<WeightedEntry<int>>();
            foreach (var pair in def.Syllables) ph.Syllables.Add(new WeightedEntry<int>(int.Parse(pair.Key), pair.Value * rng.Float(0.6, 1.4)));
            ph.CodaChance = Jitter(def.CodaChance);
            ph.FinalCodaChance = Jitter(def.FinalCodaChance);
            ph.ApostropheChance = def.ApostropheChance > 0 ? Jitter(def.ApostropheChance) : 0;
            ph.ReduplicationChance = def.ReduplicationChance > 0 ? Jitter(def.ReduplicationChance) : 0;
            ph.PlaceSuffixes = rng.Sample(def.PlaceSuffixes, 3);
            ph.GivenEndingsFemale = rng.Sample(def.GivenFemale, 2);
            ph.GivenEndingsMale = rng.Sample(def.GivenMale, 2);
            ph.GivenEndingsNeutral = rng.Sample(def.GivenNeutral, 2);
            ph.FamilySuffixes = rng.Sample(def.FamilySuffixes, 3);
            return ph;
        }

        // -----------------------------------------------------------------
        // Words

        const string Vowels = "aeiouy";

        static readonly Regex Triples = new Regex(@"(.)\1{2,}");
        static readonly Regex LongVowelRuns = new Regex("([aeiouy]{3})[aeiouy]+");
        static readonly Regex Apostrophes = new Regex("'+");
        static readonly Regex EdgeApostrophes = new Regex("^'+|'+$");
        static readonly Regex NonLetters = new Regex("[^a-z]");

        static string Cleanup(string word)
        {
            var w = word.ToLowerInvariant();
            // No more than two identical letters in a row.
            w = Triples.Replace(w, "$1$1");
            // No more than three vowels in a row.
            w = LongVowelRuns.Replace(w, "$1");
            // Apostrophes: never leading or trailing, never doubled.
            w = EdgeApostrophes.Replace(Apostrophes.Replace(w, "'"), "");
            return w;
        }

        static string Capitalize(string w) => w.Length == 0 ? w : char.ToUpperInvariant(w[0]) + w.Substring(1);

        public bool IsBlocked(string word)
        {
            var lower = NonLetters.Replace(word.ToLowerInvariant(), "");
            foreach (var b in g.C.Styles.NameBlocklist)
                if (lower.Contains(b)) return true;
            return false;
        }

        /// <summary>A capitalized word built from the phonology.</summary>
        public string MakeRoot(Phonology ph, Rng rng, int minSyllables = 1, int maxSyllables = 4)
        {
            for (var attempt = 0; attempt < 30; attempt++)
            {
                var n = Math.Min(maxSyllables, Math.Max(minSyllables, rng.Weighted(ph.Syllables)));
                var parts = new string[n];
                for (var i = 0; i < n; i++)
                {
                    var last = i == n - 1;
                    var onset = rng.Weighted(ph.Onsets);
                    var nucleus = rng.Weighted(ph.Nuclei);
                    var coda = rng.Chance(last ? ph.FinalCodaChance : ph.CodaChance) ? rng.Weighted(ph.Codas) : "";
                    parts[i] = onset + nucleus + coda;
                }
                // Reduplication ("lalimo") only in longer words; "lili" would collide constantly.
                if (n >= 3 && rng.Chance(ph.ReduplicationChance)) parts[1] = parts[0];
                var word = parts[0];
                for (var i = 1; i < parts.Length; i++)
                {
                    var sep = rng.Chance(ph.ApostropheChance) ? "'" : "";
                    word += sep + parts[i];
                }
                word = Cleanup(word);
                if (word.Replace("'", "").Length < 2) continue;
                if (IsBlocked(word)) continue;
                return Capitalize(word);
            }
            // Extremely unlikely: fall back to a plain syllable pair.
            var onset2 = rng.Weighted(ph.Onsets);
            var nucleus1 = rng.Weighted(ph.Nuclei);
            var nucleus2 = rng.Weighted(ph.Nuclei);
            return Capitalize(Cleanup(onset2 + nucleus1 + nucleus2));
        }

        /// <summary>Join a root and a suffix without awkward vowel or letter collisions.</summary>
        public static string AttachSuffix(string root, string suffix)
        {
            if (string.IsNullOrEmpty(suffix)) return root;
            if (suffix[0] == ' ' || suffix[0] == '-' || suffix[0] == '\'') return root + suffix;
            var last = char.ToLowerInvariant(root[root.Length - 1]);
            var first = char.ToLowerInvariant(suffix[0]);
            if (Vowels.IndexOf(last) >= 0 && Vowels.IndexOf(first) >= 0) return root.Substring(0, root.Length - 1) + suffix;
            if (last == first) return root + suffix.Substring(1);
            return root + suffix;
        }

        // -----------------------------------------------------------------
        // Names

        /// <summary>Place name in a language: a root, often with one of the language's place suffixes.</summary>
        public string MakePlaceName(Phonology ph, Rng rng)
        {
            if (rng.Chance(0.45))
            {
                // Suffixed roots stay short: one syllable more than the language's shortest words.
                var shortest = int.MaxValue;
                foreach (var s in ph.Syllables) shortest = Math.Min(shortest, s.Value);
                var root = MakeRoot(ph, rng, 1, shortest + 1);
                return AttachSuffix(root, rng.Pick(ph.PlaceSuffixes));
            }
            return MakeRoot(ph, rng, 2, 4);
        }

        public string MakeGivenName(Phonology ph, Rng rng, string gender)
        {
            var endings = gender == E.Gender.Female ? ph.GivenEndingsFemale : gender == E.Gender.Male ? ph.GivenEndingsMale : ph.GivenEndingsNeutral;
            if (rng.Chance(0.5))
            {
                var root = MakeRoot(ph, rng, 1, 2);
                return AttachSuffix(root, rng.Pick(endings));
            }
            return MakeRoot(ph, rng, 1, 3);
        }

        public string MakeFamilyName(Phonology ph, Rng rng)
        {
            if (rng.Chance(0.5))
            {
                var root = MakeRoot(ph, rng, 1, 2);
                return AttachSuffix(root, rng.Pick(ph.FamilySuffixes));
            }
            return MakeRoot(ph, rng, 1, 3);
        }

        /// <summary>A bare root with no suffix, for compound names ("the {root} Canyon").</summary>
        public string MakeBareName(Phonology ph, Rng rng, int maxSyllables = 3) => MakeRoot(ph, rng, 1, maxSyllables);

        public string MakeLanguageName(Phonology ph, string style, Rng rng)
        {
            var root = MakeRoot(ph, rng, 1, 2);
            return AttachSuffix(root, rng.Pick(g.C.Styles.NameStyles[style].LanguageSuffixes));
        }

        // JavaScript's \w is ASCII only.
        static readonly Regex Slot = new Regex(@"\{([A-Za-z0-9_]+)\}");

        /// <summary>
        /// Fill a "{slot}" pattern. Slot providers run lazily, left to right,
        /// only for slots the pattern uses. Unknown slots are left as written.
        /// </summary>
        public static string FillPattern(string pattern, IReadOnlyDictionary<string, Func<string>> slots) =>
            Slot.Replace(pattern, m => slots.TryGetValue(m.Groups[1].Value, out var provide) ? provide() : m.Value);

        public static string PickPattern(Rng rng, IReadOnlyList<NamePattern> patterns)
        {
            var entries = new List<WeightedEntry<string>>(patterns.Count);
            foreach (var p in patterns) entries.Add(new WeightedEntry<string>(p.Pattern, p.Weight));
            return rng.Weighted(entries);
        }
    }
}
