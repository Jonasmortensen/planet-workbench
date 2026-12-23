using System;
using System.Collections.Generic;
using System.IO;
using System.Security.Cryptography;
using System.Text;
using Newtonsoft.Json;
using Newtonsoft.Json.Linq;

namespace Jomo.PlanetWorkbench
{
    public sealed class ContentException : Exception
    {
        public ContentException(string message, Exception inner = null) : base(message, inner) { }
    }

    /// <summary><c>content/manifest.json</c>: every enum file and content file, by path without extension.</summary>
    public sealed class ContentManifest
    {
        [JsonProperty("format")] public int Format { get; set; }
        [JsonProperty("description")] public string Description { get; set; }
        [JsonProperty("enums")] public string[] Enums { get; set; }
        [JsonProperty("files")] public string[] Files { get; set; }
    }

    /// <summary>
    /// All generator content (see SPEC.md in the content folder), loaded from
    /// JSON text. Immutable: to swap content at runtime, build a new set with
    /// <see cref="WithFile"/> and generate with that.
    /// </summary>
    public sealed class ContentSet
    {
        /// <summary>The manifest format this port reads. Bumped in content whenever a change breaks readers.</summary>
        public const int SupportedFormat = 1;

        static readonly JsonSerializer Strict = JsonSerializer.Create(new JsonSerializerSettings
        {
            // A field the port does not know means the content moved on without it.
            MissingMemberHandling = MissingMemberHandling.Error,
            DateParseHandling = DateParseHandling.None,
            FloatParseHandling = FloatParseHandling.Double,
        });

        readonly Dictionary<string, string> texts;
        readonly Dictionary<string, JObject> raw = new Dictionary<string, JObject>(StringComparer.Ordinal);

        public ContentManifest Manifest { get; }
        public EnumRegistry Enums { get; }
        public GeneratorConfig Config { get; }

        public PlanetContent Planet { get; }
        public BiomesContent Biomes { get; }
        public TerrainsContent Terrains { get; }
        public GeographyContent Geography { get; }
        public SpeciesContent Species { get; }
        public CivilizationContent Civilization { get; }
        public OdditiesContent Oddities { get; }
        public HistoryContent History { get; }
        public EventsContent Events { get; }
        public ReligionContent Religion { get; }
        public GovernmentContent Government { get; }
        public CultureContent Culture { get; }
        public SettlementContent Settlement { get; }
        public PlacesContent Places { get; }
        public StylesContent Styles { get; }
        public WordsContent Words { get; }
        public PatternsContent Patterns { get; }

        ContentSet(Dictionary<string, string> texts)
        {
            this.texts = texts;
            Manifest = Parse<ContentManifest>("manifest.json");
            if (Manifest.Format != SupportedFormat)
                throw new ContentException($"Content format {Manifest.Format} is not supported; this package reads format {SupportedFormat}");

            var enumFiles = new List<EnumsFile>();
            foreach (var f in Manifest.Enums) enumFiles.Add(Parse<EnumsFile>(f + ".json"));
            Enums = new EnumRegistry(enumFiles);
            foreach (var f in Manifest.Files) raw[f] = ParseObject(f + ".json");

            Config = Typed<GeneratorConfig>("config");
            Planet = Typed<PlanetContent>("world/planet");
            Biomes = Typed<BiomesContent>("world/biomes");
            Terrains = Typed<TerrainsContent>("world/terrains");
            Geography = Typed<GeographyContent>("world/geography");
            Species = Typed<SpeciesContent>("world/species");
            Civilization = Typed<CivilizationContent>("world/civilization");
            Oddities = Typed<OdditiesContent>("world/oddities");
            History = Typed<HistoryContent>("world/history");
            Events = Typed<EventsContent>("world/events");
            Religion = Typed<ReligionContent>("society/religion");
            Government = Typed<GovernmentContent>("society/government");
            Culture = Typed<CultureContent>("society/culture");
            Settlement = Typed<SettlementContent>("society/settlement");
            Places = Typed<PlacesContent>("society/places");
            Styles = Typed<StylesContent>("naming/styles");
            Words = Typed<WordsContent>("naming/words");
            Patterns = Typed<PatternsContent>("naming/patterns");
        }

        /// <summary>
        /// Load content through a reader that returns a file's text by its path
        /// relative to the content folder (<c>"manifest.json"</c>,
        /// <c>"world/planet.json"</c>), or null when it does not exist.
        /// </summary>
        public static ContentSet Load(Func<string, string> readFile)
        {
            var texts = new Dictionary<string, string>(StringComparer.Ordinal);
            string Read(string path)
            {
                var text = readFile(path);
                if (text == null) throw new ContentException($"Content file {path} is missing");
                texts[path] = text;
                return text;
            }

            var manifest = JsonConvert.DeserializeObject<ContentManifest>(Read("manifest.json"));
            if (manifest?.Enums == null || manifest.Files == null) throw new ContentException("manifest.json lists no files");
            foreach (var f in manifest.Enums) Read(f + ".json");
            foreach (var f in manifest.Files) Read(f + ".json");
            return new ContentSet(texts);
        }

        /// <summary>Load content from a folder laid out like the web tool's content/.</summary>
        public static ContentSet FromDirectory(string directory) =>
            Load(path =>
            {
                var full = Path.Combine(directory, path);
                return File.Exists(full) ? File.ReadAllText(full) : null;
            });

        /// <summary>
        /// A copy with one file replaced, e.g. <c>WithFile("world/biomes", json)</c>.
        /// The new text is checked like any other content.
        /// </summary>
        public ContentSet WithFile(string file, string json)
        {
            var path = file.EndsWith(".json", StringComparison.Ordinal) ? file : file + ".json";
            if (!texts.ContainsKey(path)) throw new ContentException($"Unknown content file {file}");
            var next = new Dictionary<string, string>(texts, StringComparer.Ordinal) { [path] = json };
            return new ContentSet(next);
        }

        /// <summary>A file's JSON as loaded (content file name without extension), for tables the port does not type yet.</summary>
        public JObject Raw(string file) =>
            raw.TryGetValue(file, out var o) ? (JObject)o.DeepClone() : throw new ContentException($"Unknown content file {file}");

        /// <summary>The text of every file, by path relative to the content folder.</summary>
        public IReadOnlyDictionary<string, string> Texts => texts;

        /// <summary>
        /// Short hash of the content, in manifest order. The web tool's fixture
        /// export records the same hash (scripts/unity/paths.ts).
        /// </summary>
        public string Hash()
        {
            var paths = new List<string> { "manifest.json" };
            foreach (var f in Manifest.Enums) paths.Add(f + ".json");
            foreach (var f in Manifest.Files) paths.Add(f + ".json");
            using (var sha = SHA256.Create())
            using (var stream = new MemoryStream())
            {
                var newline = new[] { (byte)'\n' };
                foreach (var p in paths)
                {
                    var name = Encoding.UTF8.GetBytes(p);
                    stream.Write(name, 0, name.Length);
                    stream.Write(newline, 0, 1);
                    var body = new UTF8Encoding(false).GetBytes(texts[p]);
                    stream.Write(body, 0, body.Length);
                    stream.Write(newline, 0, 1);
                }
                var digest = sha.ComputeHash(stream.ToArray());
                var hex = new StringBuilder();
                for (var i = 0; i < 8; i++) hex.Append(digest[i].ToString("x2"));
                return hex.ToString();
            }
        }

        // -----------------------------------------------------------------
        // Constraints

        /// <summary>Whether an entry's constraints allow it in this context (SPEC.md, "Constraints").</summary>
        public bool Meets(Constraints c, ConstraintContext ctx)
        {
            if (c == null) return true;
            if (ctx.TechLevel != null && !TechWithin(ctx.TechLevel, c.MinTech, c.MaxTech)) return false;
            if (ctx.PlanetType != null)
            {
                if (c.PlanetTypes != null && Array.IndexOf(c.PlanetTypes, ctx.PlanetType) < 0) return false;
                if (c.ExcludePlanetTypes != null && Array.IndexOf(c.ExcludePlanetTypes, ctx.PlanetType) >= 0) return false;
            }
            if (ctx.Biomes != null && c.AnyBiome != null && !AnyIn(c.AnyBiome, ctx.Biomes)) return false;
            if (ctx.HasAtmosphere != null && c.RequiresAtmosphere && !ctx.HasAtmosphere.Value) return false;
            if (ctx.Pressure != null && c.Pressures != null && Array.IndexOf(c.Pressures, ctx.Pressure) < 0) return false;
            if (ctx.LiquidWater != null && c.RequiresLiquidWater && !ctx.LiquidWater.Value) return false;
            if (ctx.Biosphere != null && c.Biospheres != null && Array.IndexOf(c.Biospheres, ctx.Biosphere) < 0) return false;
            if (ctx.MeanTemp != null)
            {
                if (c.MinMeanTemp != null && ctx.MeanTemp.Value < c.MinMeanTemp.Value) return false;
                if (c.MaxMeanTemp != null && ctx.MeanTemp.Value > c.MaxMeanTemp.Value) return false;
            }
            if (ctx.SizeIndex != null && c.MinSize != null && ctx.SizeIndex.Value < Enums.IndexOf(E.SizeClass.Key, c.MinSize)) return false;
            if (ctx.Natives != null && c.RequiresNatives && !ctx.Natives.Value) return false;
            if (ctx.Colonists != null && c.RequiresColonists && !ctx.Colonists.Value) return false;
            if (ctx.Origin != null && c.Origins != null && Array.IndexOf(c.Origins, ctx.Origin) < 0) return false;
            if (ctx.Precursors != null && c.RequiresPrecursors && !ctx.Precursors.Value) return false;
            if (ctx.Government != null && c.Governments != null && Array.IndexOf(c.Governments, ctx.Government) < 0) return false;
            if (ctx.BodyPlans != null && c.BodyPlans != null && !AnyIn(c.BodyPlans, ctx.BodyPlans)) return false;
            return true;
        }

        /// <summary>Whether a tech level lies within optional inclusive bounds.</summary>
        public bool TechWithin(string tech, string min, string max)
        {
            var i = Enums.IndexOf(E.TechLevel.Key, tech);
            return (min == null || i >= Enums.IndexOf(E.TechLevel.Key, min)) && (max == null || i <= Enums.IndexOf(E.TechLevel.Key, max));
        }

        /// <summary>
        /// Weighted entries for the keys of a content table that meet the
        /// context, in key order. Entries weighing 0 or less are left out.
        /// </summary>
        public List<WeightedEntry<string>> Eligible<D>(IReadOnlyList<string> keys, IReadOnlyTable<D> table, ConstraintContext ctx,
            Func<string, D, double> weightOf = null) where D : WeightedDef
        {
            var output = new List<WeightedEntry<string>>();
            foreach (var k in keys)
            {
                if (!table.TryGetValue(k, out var def)) throw new ContentException($"Content table has no entry \"{k}\"");
                if (!Meets(def.Constraints, ctx)) continue;
                var w = weightOf != null ? weightOf(k, def) : def.Weight;
                if (w > 0) output.Add(new WeightedEntry<string>(k, w));
            }
            return output;
        }

        static bool AnyIn(string[] wanted, IReadOnlyList<string> present)
        {
            foreach (var w in wanted)
                for (var i = 0; i < present.Count; i++)
                    if (present[i] == w) return true;
            return false;
        }

        // -----------------------------------------------------------------
        // Parsing

        JObject ParseObject(string path)
        {
            try
            {
                using (var reader = new JsonTextReader(new StringReader(texts[path])) { DateParseHandling = DateParseHandling.None, FloatParseHandling = FloatParseHandling.Double })
                    return JObject.Load(reader);
            }
            catch (JsonException e)
            {
                throw new ContentException($"{path}: {e.Message}", e);
            }
        }

        T Parse<T>(string path)
        {
            try
            {
                return ParseObject(path).ToObject<T>(Strict);
            }
            catch (JsonException e)
            {
                throw new ContentException($"{path}: {e.Message}", e);
            }
        }

        T Typed<T>(string file)
        {
            if (!raw.TryGetValue(file, out var o)) throw new ContentException($"manifest.json does not list {file}");
            try
            {
                return o.ToObject<T>(Strict);
            }
            catch (JsonException e)
            {
                throw new ContentException($"{file}.json: {e.Message}", e);
            }
        }
    }
}
