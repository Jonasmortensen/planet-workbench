using Newtonsoft.Json;

namespace Jomo.PlanetWorkbench
{
    /// <summary>
    /// A name pattern, picked by weight. <c>{slot}</c> is replaced with a
    /// generated value; slots differ per table. An unknown slot is left as written.
    /// </summary>
    public sealed class NamePattern
    {
        [JsonProperty("pattern")] public string Pattern { get; set; }
        [JsonProperty("weight")] public double Weight { get; set; }
    }

    // ---------------------------------------------------------------------
    // naming/styles.json
    // ---------------------------------------------------------------------

    public sealed class StylesContent : ContentFile
    {
        [JsonProperty("name_styles")] public Table<NameStyleDef> NameStyles { get; set; }
        /// <summary>Substrings generated words must never contain. Checked case-insensitively.</summary>
        [JsonProperty("name_blocklist")] public string[] NameBlocklist { get; set; }
    }

    /// <summary>
    /// Phonology template for a language style. A language is built by
    /// sampling and re-weighting these pools, so languages of a style sound
    /// related but distinct. '' in onsets, nuclei or codas means empty.
    /// </summary>
    public sealed class NameStyleDef
    {
        [JsonProperty("label")] public string Label { get; set; }
        [JsonProperty("description")] public string Description { get; set; }
        [JsonProperty("onsets")] public Table<double> Onsets { get; set; }
        [JsonProperty("nuclei")] public Table<double> Nuclei { get; set; }
        [JsonProperty("codas")] public Table<double> Codas { get; set; }
        /// <summary>Weights of syllables per root word, keyed by count.</summary>
        [JsonProperty("syllables")] public Table<double> Syllables { get; set; }
        /// <summary>Chance a non-final syllable has a coda.</summary>
        [JsonProperty("codaChance")] public double CodaChance { get; set; }
        /// <summary>Chance the final syllable has a coda.</summary>
        [JsonProperty("finalCodaChance")] public double FinalCodaChance { get; set; }
        /// <summary>Chance of an apostrophe between two syllables.</summary>
        [JsonProperty("apostropheChance")] public double ApostropheChance { get; set; }
        /// <summary>Chance a word repeats one of its syllables.</summary>
        [JsonProperty("reduplicationChance")] public double ReduplicationChance { get; set; }
        /// <summary>Fraction of onsets, nuclei and codas each language keeps.</summary>
        [JsonProperty("keep")] public double Keep { get; set; }
        [JsonProperty("placeSuffixes")] public string[] PlaceSuffixes { get; set; }
        [JsonProperty("givenFemale")] public string[] GivenFemale { get; set; }
        [JsonProperty("givenMale")] public string[] GivenMale { get; set; }
        [JsonProperty("givenNeutral")] public string[] GivenNeutral { get; set; }
        [JsonProperty("familySuffixes")] public string[] FamilySuffixes { get; set; }
        /// <summary>Suffix for the language's own name ("Kethric").</summary>
        [JsonProperty("languageSuffixes")] public string[] LanguageSuffixes { get; set; }
        /// <summary>given_family, family_given, given_only or designation.</summary>
        [JsonProperty("nameOrder")] public string NameOrder { get; set; }
    }

    // ---------------------------------------------------------------------
    // naming/words.json, naming/patterns.json
    // ---------------------------------------------------------------------

    /// <summary>Word pools for compound names ("The Ashen Concord", "Sela the Unbowed").</summary>
    public sealed class WordsContent : ContentFile
    {
        [JsonProperty("adjectives")] public string[] Adjectives { get; set; }
        [JsonProperty("nouns")] public string[] Nouns { get; set; }
        [JsonProperty("epithets")] public string[] Epithets { get; set; }
        [JsonProperty("landforms")] public string[] Landforms { get; set; }
        /// <summary>Nouns for planetary governments, by political structure (unified, federation).</summary>
        [JsonProperty("government_nouns")] public Table<string[]> GovernmentNouns { get; set; }
        /// <summary>Titles for world-government leaders (unified, federation).</summary>
        [JsonProperty("world_leader_titles")] public Table<string[]> WorldLeaderTitles { get; set; }
        /// <summary>Roman numerals for catalog designations ("Teshvar IV").</summary>
        [JsonProperty("roman")] public string[] Roman { get; set; }
    }

    public sealed class PatternsContent : ContentFile
    {
        [JsonProperty("planet_name_patterns")] public NamePattern[] PlanetNamePatterns { get; set; }
        [JsonProperty("star_system_patterns")] public NamePattern[] StarSystemPatterns { get; set; }
        [JsonProperty("moon_name_patterns")] public NamePattern[] MoonNamePatterns { get; set; }
        [JsonProperty("world_government_patterns")] public NamePattern[] WorldGovernmentPatterns { get; set; }
        /// <summary>Religion names by family (theistic, mystic, secular, folk).</summary>
        [JsonProperty("religion_name_patterns")] public Table<NamePattern[]> ReligionNamePatterns { get; set; }
    }
}
