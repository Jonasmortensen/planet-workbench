using Newtonsoft.Json;
using Newtonsoft.Json.Linq;

namespace Jomo.PlanetWorkbench
{
    // ---------------------------------------------------------------------
    // society/religion.json
    // ---------------------------------------------------------------------

    public sealed class ReligionContent : ContentFile
    {
        [JsonProperty("religion_kind_table")] public Table<ReligionKindDef> ReligionKindTable { get; set; }
    }

    public sealed class ReligionKindDef : WeightedDef
    {
        /// <summary>Naming pattern family: theistic, mystic, secular or folk.</summary>
        [JsonProperty("family")] public string Family { get; set; }
        /// <summary>Whether the faith centers on a named deity, prophet or principle.</summary>
        [JsonProperty("hasFocus")] public bool HasFocus { get; set; }
        [JsonProperty("tenets")] public Table<double> Tenets { get; set; }
    }

    // ---------------------------------------------------------------------
    // society/government.json
    // ---------------------------------------------------------------------

    public sealed class GovernmentContent : ContentFile
    {
        [JsonProperty("government_table")] public Table<GovernmentDef> GovernmentTable { get; set; }
        [JsonProperty("military_doctrine_table")] public Table<MilitaryDoctrineDef> MilitaryDoctrineTable { get; set; }
    }

    /// <summary>A government type. Maps are multipliers (missing = 1) unless noted.</summary>
    public sealed class GovernmentDef : WeightedDef
    {
        /// <summary>Countries of this type usually get a royal house, and noble houses are common.</summary>
        [JsonProperty("monarchy")] public bool Monarchy { get; set; }
        /// <summary>Weight multipliers by planetary political structure.</summary>
        [JsonProperty("structures")] public Table<double> Structures { get; set; }
        [JsonProperty("origins")] public Table<double> Origins { get; set; }
        /// <summary>Gender-neutral ruler titles.</summary>
        [JsonProperty("rulerTitles")] public string[] RulerTitles { get; set; }
        /// <summary>Nouns for the state in country names ("Kingdom of X", "X Republic").</summary>
        [JsonProperty("stateNouns")] public string[] StateNouns { get; set; }
        /// <summary>Shifts on ordered scales relative to the planet baseline.</summary>
        [JsonProperty("law")] public double Law { get; set; }
        [JsonProperty("freedom")] public double Freedom { get; set; }
        [JsonProperty("stability")] public double Stability { get; set; }
        /// <summary>Culture value weight boosts (added to 1).</summary>
        [JsonProperty("values")] public Table<double> Values { get; set; }
        /// <summary>Social structure weights.</summary>
        [JsonProperty("socialStructures")] public Table<double> SocialStructures { get; set; }
        /// <summary>Default governing bodies for settlements in a country of this type (weights).</summary>
        [JsonProperty("governingBodies")] public Table<double> GoverningBodies { get; set; }
        /// <summary>Weight multiplier when the country's main faith is devout (over 55%, not secular).</summary>
        [JsonProperty("devout")] public double? Devout { get; set; }
        [JsonProperty("doctrines")] public Table<double> Doctrines { get; set; }
        /// <summary>State organizations the country gets, with the chance (0..1) of each.</summary>
        [JsonProperty("stateOrgs")] public Table<double> StateOrgs { get; set; }
        [JsonProperty("orgTypes")] public Table<double> OrgTypes { get; set; }
        [JsonProperty("outlawed")] public Table<double> Outlawed { get; set; }
        /// <summary>Added to the relation score with organizations of these types; negative is hostile.</summary>
        [JsonProperty("orgRelations")] public Table<double> OrgRelations { get; set; }
        [JsonProperty("settlementTypes")] public Table<double> SettlementTypes { get; set; }
        [JsonProperty("moods")] public Table<double> Moods { get; set; }
        [JsonProperty("leaderGoals")] public Table<double> LeaderGoals { get; set; }
    }

    public sealed class MilitaryDoctrineDef : WeightedDef
    {
        /// <summary>Multiplier on military strength.</summary>
        [JsonProperty("strength")] public double Strength { get; set; }
    }

    // ---------------------------------------------------------------------
    // society/culture.json
    // ---------------------------------------------------------------------

    public sealed class CultureContent : ContentFile
    {
        [JsonProperty("industry_table")] public Table<IndustryDef> IndustryTable { get; set; }
        [JsonProperty("culture_value_table")] public Table<CultureValueDef> CultureValueTable { get; set; }
        [JsonProperty("custom_table")] public Table<WeightedDef> CustomTable { get; set; }
        [JsonProperty("aesthetic_table")] public Table<WeightedDef> AestheticTable { get; set; }
        /// <summary>Country names. {state} is a state noun from the government type.</summary>
        [JsonProperty("country_name_patterns")] public NamePattern[] CountryNamePatterns { get; set; }
        /// <summary>Demonym suffixes by the ending of the root.</summary>
        [JsonProperty("demonym_suffixes")] public DemonymSuffixes DemonymSuffixes { get; set; }
        [JsonProperty("motto_patterns")] public NamePattern[] MottoPatterns { get; set; }
        [JsonProperty("flag_colors")] public string[] FlagColors { get; set; }
        [JsonProperty("currency_nouns")] public string[] CurrencyNouns { get; set; }
        [JsonProperty("currency_patterns")] public NamePattern[] CurrencyPatterns { get; set; }
    }

    public sealed class IndustryDef : WeightedDef
    {
        [JsonProperty("goods")] public string[] Goods { get; set; }
    }

    public sealed class CultureValueDef
    {
        [JsonProperty("weight")] public double Weight { get; set; }
        /// <summary>Noun used in mottos ("Honor and Iron").</summary>
        [JsonProperty("noun")] public string Noun { get; set; }
    }

    public sealed class DemonymSuffixes
    {
        [JsonProperty("vowel")] public string[] Vowel { get; set; }
        [JsonProperty("consonant")] public string[] Consonant { get; set; }
    }

    // ---------------------------------------------------------------------
    // society/settlement.json
    // ---------------------------------------------------------------------

    public sealed class SettlementContent : ContentFile
    {
        [JsonProperty("settlement_type_table")] public Table<SettlementTypeDef> SettlementTypeTable { get; set; }
        [JsonProperty("governing_body_table")] public Table<GoverningBodyDef> GoverningBodyTable { get; set; }
        [JsonProperty("link_type_table")] public Table<LinkTypeDef> LinkTypeTable { get; set; }
        [JsonProperty("defense_table")] public Table<WeightedDef> DefenseTable { get; set; }
        [JsonProperty("nickname_patterns")] public NamePattern[] NicknamePatterns { get; set; }
        /// <summary>Nicknames by settlement size ("1".."5").</summary>
        [JsonProperty("nickname_nouns")] public Table<string[]> NicknameNouns { get; set; }
        /// <summary>Mood weights by stability index (0 collapsing .. 5 secure).</summary>
        [JsonProperty("mood_by_stability")] public Table<double[]> MoodByStability { get; set; }
        /// <summary>Land use weights every settlement starts from.</summary>
        [JsonProperty("land_use_base")] public Table<double> LandUseBase { get; set; }
        /// <summary>Land use multipliers by the country's tech level (missing = 1).</summary>
        [JsonProperty("land_use_by_tech")] public Table<Table<double>> LandUseByTech { get; set; }
        /// <summary>Land use weights each of the settlement's industries adds.</summary>
        [JsonProperty("land_use_by_industry")] public Table<Table<double>> LandUseByIndustry { get; set; }
        /// <summary>Multiplier on commercial land by market size.</summary>
        [JsonProperty("land_use_by_market")] public Table<double> LandUseByMarket { get; set; }
        /// <summary>Multiplier on military land by garrison strength.</summary>
        [JsonProperty("land_use_by_garrison")] public Table<double> LandUseByGarrison { get; set; }
        /// <summary>Multiplier on military land by the country's military strength.</summary>
        [JsonProperty("land_use_by_military_strength")] public Table<double> LandUseByMilitaryStrength { get; set; }
    }

    public sealed class SettlementTypeDef : WeightedDef
    {
        /// <summary>1 (hamlet) to 5 (capital). Drives POI and NPC counts.</summary>
        [JsonProperty("size")] public int Size { get; set; }
        [JsonProperty("pop")] public SettlementPopDef Pop { get; set; }
        /// <summary>Biomes this type can be built in. Null = any land biome.</summary>
        [JsonProperty("biomes")] public string[] Biomes { get; set; }
        /// <summary>Terrains this type can be built on. Null = any land terrain.</summary>
        [JsonProperty("terrains")] public string[] Terrains { get; set; }
        [JsonProperty("governingBodies")] public Table<double> GoverningBodies { get; set; }
        [JsonProperty("industries")] public Table<double> Industries { get; set; }
        [JsonProperty("namePatterns")] public NamePattern[] NamePatterns { get; set; }
        /// <summary>Land use multipliers (missing = 1).</summary>
        [JsonProperty("landUse")] public Table<double> LandUse { get; set; }
    }

    /// <summary>
    /// Population: a fixed [min, max] range, or a fraction range of the
    /// country's urban population (capitals and cities). Exactly one is set.
    /// </summary>
    public sealed class SettlementPopDef
    {
        [JsonProperty("fixed")] public MinMax Fixed { get; set; }
        [JsonProperty("urbanShare")] public MinMax UrbanShare { get; set; }
    }

    public sealed class GoverningBodyDef
    {
        [JsonProperty("titles")] public string[] Titles { get; set; }
    }

    public sealed class LinkTypeDef
    {
        [JsonProperty("weight")] public double Weight { get; set; }
        [JsonProperty("minTech")] public string MinTech { get; set; }
        [JsonProperty("maxTech")] public string MaxTech { get; set; }
    }

    // ---------------------------------------------------------------------
    // society/places.json
    // ---------------------------------------------------------------------

    /// <summary>
    /// Points of interest. The port types what the settlements stage uses;
    /// the tables of the society stage's places step are kept as JSON.
    /// </summary>
    public sealed class PlacesContent : ContentFile
    {
        [JsonProperty("poi_table")] public Table<PoiDef> PoiTable { get; set; }
        [JsonProperty("street_patterns")] public NamePattern[] StreetPatterns { get; set; }
        [JsonProperty("settlement_type_work")] public JToken SettlementTypeWork { get; set; }
        [JsonProperty("industry_work")] public JToken IndustryWork { get; set; }
        [JsonProperty("owners")] public string[] Owners { get; set; }
        [JsonProperty("guards")] public string[] Guards { get; set; }
        /// <summary>One of these per settlement is enough.</summary>
        [JsonProperty("single_poi_types")] public string[] SinglePoiTypes { get; set; }
        [JsonProperty("hidden_depths")] public string[] HiddenDepths { get; set; }
        [JsonProperty("ordinary_reasons")] public string[] OrdinaryReasons { get; set; }
        [JsonProperty("treasures_by_significance")] public Table<MinMax> TreasuresBySignificance { get; set; }
        /// <summary>Where leaders of each kind of settlement government sit.</summary>
        [JsonProperty("government_seats")] public Table<string[]> GovernmentSeats { get; set; }
        [JsonProperty("org_seats")] public Table<string[]> OrgSeats { get; set; }
        [JsonProperty("reason_places")] public Table<string[]> ReasonPlaces { get; set; }
    }

    public sealed class PoiDef : WeightedDef
    {
        /// <summary>Minimum settlement size (1 hamlet .. 5 capital).</summary>
        [JsonProperty("minSize")] public int MinSize { get; set; }
        /// <summary>Base significance, an index into the significances (minor .. landmark).</summary>
        [JsonProperty("significance")] public int Significance { get; set; }
        /// <summary>A home rather than a venue: NPCs live here.</summary>
        [JsonProperty("residence")] public bool Residence { get; set; }
        /// <summary>Can also lie abandoned or forgotten outside settlements.</summary>
        [JsonProperty("wild")] public WildDef Wild { get; set; }
        /// <summary>Only ever found outside settlements.</summary>
        [JsonProperty("wildOnly")] public bool WildOnly { get; set; }
        [JsonProperty("treasures")] public Table<double> Treasures { get; set; }
        [JsonProperty("namePatterns")] public NamePattern[] NamePatterns { get; set; }
        /// <summary>Set when a settlement's key building of this type can be made in the settlements stage.</summary>
        [JsonProperty("key")] public KeyBuildingDef Key { get; set; }
    }

    /// <summary>A place outside settlements: how often it is picked there, and the share that is forgotten rather than abandoned.</summary>
    public sealed class WildDef
    {
        [JsonProperty("weight")] public double Weight { get; set; }
        [JsonProperty("forgotten")] public double Forgotten { get; set; }
        [JsonProperty("namePatterns")] public NamePattern[] NamePatterns { get; set; }
    }

    /// <summary>
    /// How a type is picked as one of a settlement's key buildings: weight
    /// times 1 plus the boosts of the settlement's industries, within a land use.
    /// </summary>
    public sealed class KeyBuildingDef
    {
        [JsonProperty("landUse")] public string LandUse { get; set; }
        [JsonProperty("weight")] public double Weight { get; set; }
        /// <summary>Added to the multiplier for each of the settlement's industries listed.</summary>
        [JsonProperty("industries")] public Table<double> Industries { get; set; }
    }
}
