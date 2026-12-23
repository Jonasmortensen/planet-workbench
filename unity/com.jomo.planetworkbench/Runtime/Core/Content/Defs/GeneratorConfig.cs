using Newtonsoft.Json;

namespace Jomo.PlanetWorkbench
{
    /// <summary>
    /// Generator tuning from content/config.json: how much of each kind of
    /// content a planet gets. Tables keyed by size ("1".."5") are by settlement size.
    /// </summary>
    public sealed class GeneratorConfig : ContentFile
    {
        /// <summary>Country count range per political structure.</summary>
        [JsonProperty("countryCount")] public Table<MinMax> CountryCount { get; set; }
        [JsonProperty("planet")] public PlanetConfig Planet { get; set; }
        [JsonProperty("country")] public CountryConfig Country { get; set; }
        [JsonProperty("settlement")] public SettlementConfig Settlement { get; set; }
        [JsonProperty("leaders")] public LeadersConfig Leaders { get; set; }
        [JsonProperty("notables")] public NotablesConfig Notables { get; set; }
        [JsonProperty("places")] public PlacesConfig Places { get; set; }
        [JsonProperty("relationships")] public RelationshipsConfig Relationships { get; set; }
        [JsonProperty("nativeSapientsChance")] public NativeSapientsChance NativeSapientsChance { get; set; }
    }

    public sealed class PlanetConfig
    {
        [JsonProperty("historyEvents")] public MinMax HistoryEvents { get; set; }
        [JsonProperty("hazards")] public MinMax Hazards { get; set; }
        /// <summary>Languages on the planet (before dominance filtering).</summary>
        [JsonProperty("maxLanguages")] public int MaxLanguages { get; set; }
        [JsonProperty("religions")] public MinMax Religions { get; set; }
    }

    public sealed class CountryConfig
    {
        [JsonProperty("values")] public MinMax Values { get; set; }
        [JsonProperty("customs")] public MinMax Customs { get; set; }
        [JsonProperty("industries")] public MinMax Industries { get; set; }
        [JsonProperty("keyEvents")] public MinMax KeyEvents { get; set; }
        /// <summary>Chance a country speaks its own dialect.</summary>
        [JsonProperty("dialectChance")] public double DialectChance { get; set; }
        /// <summary>Chance a country has a local faith of its own.</summary>
        [JsonProperty("localFaithChance")] public double LocalFaithChance { get; set; }
        /// <summary>Chance a country's tech level deviates from the planet's.</summary>
        [JsonProperty("techDeviationChance")] public double TechDeviationChance { get; set; }
        [JsonProperty("maxLanguages")] public int MaxLanguages { get; set; }
        [JsonProperty("maxReligions")] public int MaxReligions { get; set; }
        /// <summary>
        /// How a planet's nations stand toward the empire: weights of each
        /// pattern (E.ImperialPattern), by the planet's tech level. A
        /// space-faring nation always takes a side, whatever the pattern.
        /// </summary>
        [JsonProperty("imperialPatterns")] public Table<Table<double>> ImperialPatterns { get; set; }
    }

    public sealed class SettlementConfig
    {
        [JsonProperty("perCountry")] public MinMax PerCountry { get; set; }
        /// <summary>Points of interest by settlement size.</summary>
        [JsonProperty("pois")] public Table<MinMax> Pois { get; set; }
        /// <summary>Fraction of a country's population living in its notable settlements, by tech level.</summary>
        [JsonProperty("urbanFraction")] public Table<double> UrbanFraction { get; set; }
        [JsonProperty("keyEvents")] public MinMax KeyEvents { get; set; }
        /// <summary>Key buildings made with each settlement, by settlement size.</summary>
        [JsonProperty("keyBuildings")] public Table<MinMax> KeyBuildings { get; set; }
    }

    public sealed class LeadersConfig
    {
        /// <summary>Chance to reuse an existing leader for a new leadership slot.</summary>
        [JsonProperty("overlapChance")] public double OverlapChance { get; set; }
        /// <summary>Maximum leadership roles one NPC can hold.</summary>
        [JsonProperty("maxLeads")] public int MaxLeads { get; set; }
        /// <summary>Chance an organization leader lives in its headquarters.</summary>
        [JsonProperty("livesAtHeadquarters")] public double LivesAtHeadquarters { get; set; }
        /// <summary>Chance a monarchy has a royal noble house.</summary>
        [JsonProperty("royalHouseChance")] public double RoyalHouseChance { get; set; }
    }

    public sealed class NotablesConfig
    {
        /// <summary>Notable NPCs per settlement, by settlement size.</summary>
        [JsonProperty("perSettlement")] public Table<MinMax> PerSettlement { get; set; }
        [JsonProperty("joinOrgChance")] public double JoinOrgChance { get; set; }
        [JsonProperty("currentEventChance")] public double CurrentEventChance { get; set; }
        [JsonProperty("epithetChance")] public double EpithetChance { get; set; }
    }

    public sealed class PlacesConfig
    {
        /// <summary>Abandoned and forgotten places outside settlements, per settlement.</summary>
        [JsonProperty("wild")] public WildPlacesConfig Wild { get; set; }
        /// <summary>Chance an NPC is at work rather than home, before adjustments.</summary>
        [JsonProperty("atWork")] public double AtWork { get; set; }
        /// <summary>The same for NPCs who publicly lead something.</summary>
        [JsonProperty("leaderAtWork")] public double LeaderAtWork { get; set; }
        /// <summary>Chance an NPC whose occupation runs a business owns their own place.</summary>
        [JsonProperty("ownsBusiness")] public double OwnsBusiness { get; set; }
        /// <summary>Chance to share an existing place of a fitting type instead of opening another.</summary>
        [JsonProperty("reuseVenue")] public double ReuseVenue { get; set; }
        /// <summary>Chance of a surprising location: base + perWeight x total option weight, capped.</summary>
        [JsonProperty("surprising")] public ScaledChance Surprising { get; set; }
        /// <summary>NPC-carried treasures: base + perScore x power score, capped.</summary>
        [JsonProperty("npcTreasure")] public ScaledChance NpcTreasure { get; set; }
    }

    public sealed class WildPlacesConfig
    {
        [JsonProperty("base")] public double Base { get; set; }
        [JsonProperty("ruinBoost")] public double RuinBoost { get; set; }
        [JsonProperty("precursorBoost")] public double PrecursorBoost { get; set; }
        /// <summary>Chance one is a step more significant than its type.</summary>
        [JsonProperty("greater")] public double Greater { get; set; }
    }

    /// <summary>A chance of base plus a per-unit increment, capped at max.</summary>
    public sealed class ScaledChance
    {
        [JsonProperty("base")] public double Base { get; set; }
        [JsonProperty("perWeight")] public double? PerWeight { get; set; }
        [JsonProperty("perScore")] public double? PerScore { get; set; }
        [JsonProperty("max")] public double Max { get; set; }
    }

    public sealed class RelationshipsConfig
    {
        /// <summary>Chance two non-neighboring countries have a relation at all.</summary>
        [JsonProperty("distantCountryRelation")] public double DistantCountryRelation { get; set; }
        /// <summary>Target relationships per NPC (soft cap).</summary>
        [JsonProperty("maxPerNpc")] public int MaxPerNpc { get; set; }
        [JsonProperty("familyChance")] public double FamilyChance { get; set; }
        [JsonProperty("leaderLinkChance")] public double LeaderLinkChance { get; set; }
        [JsonProperty("randomLinks")] public MinMax RandomLinks { get; set; }
    }

    public sealed class NativeSapientsChance
    {
        /// <summary>Biosphere complex, lush, exotic or synthetic.</summary>
        [JsonProperty("rich")] public double Rich { get; set; }
        /// <summary>Any other biosphere with life.</summary>
        [JsonProperty("poor")] public double Poor { get; set; }
    }
}
