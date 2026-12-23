using Newtonsoft.Json;

namespace Jomo.PlanetWorkbench
{
    /// <summary>The bundle's stage: what has been generated so far.</summary>
    public static class GenerationStage
    {
        /// <summary>Planet, peoples, faiths and nations, without territory.</summary>
        public const string World = "world";
        /// <summary>Populations and settlements, without positions.</summary>
        public const string Settlements = "settlements";
        public const string Complete = "complete";
    }

    /// <summary>
    /// Everything generated for one seed. Each stage returns a new bundle and
    /// never changes its input. Serializes to the same JSON as the web tool's.
    /// </summary>
    public sealed class PlanetBundle
    {
        [JsonProperty("generator_version")] public string GeneratorVersion { get; set; }
        [JsonProperty("seed")] public string Seed { get; set; }
        [JsonProperty("stage")] public string Stage { get; set; }
        [JsonProperty("planet")] public Planet Planet { get; set; }
        [JsonProperty("countries")] public Table<Country> Countries { get; set; } = new Table<Country>();
        /// <summary>Made in the settlements stage; empty in the world stage.</summary>
        [JsonProperty("settlements")] public Table<Settlement> Settlements { get; set; } = new Table<Settlement>();
        [JsonProperty("species")] public Table<Species> Species { get; set; } = new Table<Species>();
        [JsonProperty("languages")] public Table<Language> Languages { get; set; } = new Table<Language>();
        [JsonProperty("religions")] public Table<Religion> Religions { get; set; } = new Table<Religion>();
        /// <summary>Points of interest. The settlements stage makes the key buildings; the society stage the rest.</summary>
        [JsonProperty("pois")] public Table<PointOfInterest> Pois { get; set; } = new Table<PointOfInterest>();

        static readonly JsonSerializerSettings Settings = new JsonSerializerSettings
        {
            DateParseHandling = DateParseHandling.None,
            FloatParseHandling = FloatParseHandling.Double,
        };

        public string ToJson(bool indented = false) => JsonConvert.SerializeObject(this, indented ? Formatting.Indented : Formatting.None, Settings);

        public static PlanetBundle FromJson(string json) => JsonConvert.DeserializeObject<PlanetBundle>(json, Settings);

        /// <summary>A deep copy (through JSON, like the web tool's structuredClone).</summary>
        public PlanetBundle Clone() => FromJson(ToJson());
    }
}
