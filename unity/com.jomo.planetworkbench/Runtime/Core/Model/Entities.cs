using System.Collections.Generic;
using Newtonsoft.Json;

namespace Jomo.PlanetWorkbench
{
    // Generated entities. JSON names match the TypeScript bundle, so a bundle
    // from either implementation reads the same. Enum-typed fields hold enum
    // values as strings (see E). Ids are prefixed strings ("species_0").

    public sealed class HistoricalEvent
    {
        [JsonProperty("id")] public string Id { get; set; }
        /// <summary>Years relative to the present. Negative is the past; -340 means 340 years ago.</summary>
        [JsonProperty("date")] public int Date { get; set; }
        [JsonProperty("event_type")] public string EventType { get; set; }
        [JsonProperty("involved_refs")] public List<string> InvolvedRefs { get; set; } = new List<string>();
        [JsonProperty("outcome")] public string Outcome { get; set; }
        /// <summary>A larger event this one is part of (a country event inside a planet-wide war).</summary>
        [JsonProperty("parent_event_id")] public string ParentEventId { get; set; }
    }

    public sealed class SpeciesShare
    {
        [JsonProperty("species_id")] public string SpeciesId { get; set; }
        [JsonProperty("share")] public double Share { get; set; }
    }

    public sealed class ReligionShare
    {
        [JsonProperty("religion_id")] public string ReligionId { get; set; }
        [JsonProperty("share")] public double Share { get; set; }
    }

    public sealed class TerrainShare
    {
        [JsonProperty("terrain")] public string Terrain { get; set; }
        [JsonProperty("share")] public double Share { get; set; }
    }

    public class BiomeShare
    {
        [JsonProperty("biome")] public string Biome { get; set; }
        [JsonProperty("share")] public double Share { get; set; }
    }

    /// <summary>A biome of the planet: its share and its water level, rolled from the biome's range (BiomeDef.WaterLevel).</summary>
    public sealed class PlanetBiomeShare : BiomeShare
    {
        /// <summary>0..1: how wet the ground under the biome is, roughly the fraction of it under water (1 the sea floor). 0 on planets without liquid water.</summary>
        [JsonProperty("water_level")] public double WaterLevel { get; set; }
    }

    // ---------------------------------------------------------------------
    // Peoples

    public sealed class Species
    {
        [JsonProperty("id")] public string Id { get; set; }
        /// <summary>Content key for galactic species; null for species generated for this planet.</summary>
        [JsonProperty("content_key")] public string ContentKey { get; set; }
        [JsonProperty("name")] public string Name { get; set; }
        [JsonProperty("plural_name")] public string PluralName { get; set; }
        [JsonProperty("origin")] public string Origin { get; set; }
        [JsonProperty("biology")] public string Biology { get; set; }
        [JsonProperty("body_plan")] public string BodyPlan { get; set; }
        [JsonProperty("gender_system")] public string GenderSystem { get; set; }
        [JsonProperty("lifespan_years")] public double LifespanYears { get; set; }
        /// <summary>Mean surface temperatures (°C) the species tolerates without equipment, [min, max].</summary>
        [JsonProperty("comfort_temperature")] public double[] ComfortTemperature { get; set; }
        [JsonProperty("breathes")] public List<string> Breathes { get; set; }
    }

    /// <summary>A language's sound inventory and word endings, sampled from its style.</summary>
    public sealed class Phonology
    {
        [JsonProperty("onsets")] public List<WeightedEntry<string>> Onsets { get; set; }
        [JsonProperty("nuclei")] public List<WeightedEntry<string>> Nuclei { get; set; }
        [JsonProperty("codas")] public List<WeightedEntry<string>> Codas { get; set; }
        [JsonProperty("syllables")] public List<WeightedEntry<int>> Syllables { get; set; }
        [JsonProperty("coda_chance")] public double CodaChance { get; set; }
        [JsonProperty("final_coda_chance")] public double FinalCodaChance { get; set; }
        [JsonProperty("apostrophe_chance")] public double ApostropheChance { get; set; }
        [JsonProperty("reduplication_chance")] public double ReduplicationChance { get; set; }
        [JsonProperty("place_suffixes")] public List<string> PlaceSuffixes { get; set; }
        [JsonProperty("given_endings_female")] public List<string> GivenEndingsFemale { get; set; }
        [JsonProperty("given_endings_male")] public List<string> GivenEndingsMale { get; set; }
        [JsonProperty("given_endings_neutral")] public List<string> GivenEndingsNeutral { get; set; }
        [JsonProperty("family_suffixes")] public List<string> FamilySuffixes { get; set; }
    }

    public sealed class Language
    {
        [JsonProperty("id")] public string Id { get; set; }
        [JsonProperty("name")] public string Name { get; set; }
        [JsonProperty("style")] public string Style { get; set; }
        [JsonProperty("origin")] public string Origin { get; set; }
        /// <summary>Species that brought or speak this language natively.</summary>
        [JsonProperty("speaker_species_ids")] public List<string> SpeakerSpeciesIds { get; set; }
        [JsonProperty("phonology")] public Phonology Phonology { get; set; }
    }

    public sealed class Religion
    {
        [JsonProperty("id")] public string Id { get; set; }
        [JsonProperty("name")] public string Name { get; set; }
        [JsonProperty("kind")] public string Kind { get; set; }
        [JsonProperty("tenets")] public List<string> Tenets { get; set; }
        /// <summary>Name of the central deity, prophet or principle, when the kind has one.</summary>
        [JsonProperty("focus_name")] public string FocusName { get; set; }
        /// <summary>native, imported or syncretic.</summary>
        [JsonProperty("origin")] public string Origin { get; set; }
        /// <summary>Church organization of this faith, if one exists (society stage).</summary>
        [JsonProperty("church_org_id")] public string ChurchOrgId { get; set; }
    }

    // ---------------------------------------------------------------------
    // Planet

    public sealed class Moon
    {
        [JsonProperty("name")] public string Name { get; set; }
        [JsonProperty("size_class")] public string SizeClass { get; set; }
        [JsonProperty("moon_type")] public string MoonType { get; set; }
    }

    public sealed class Hazard
    {
        [JsonProperty("type")] public string Type { get; set; }
        [JsonProperty("severity")] public string Severity { get; set; }
    }

    public sealed class WorldGovernment
    {
        [JsonProperty("name")] public string Name { get; set; } = "";
        [JsonProperty("leader_title")] public string LeaderTitle { get; set; } = "";
        /// <summary>Filled in the society stage (leaders).</summary>
        [JsonProperty("leader_npc_id")] public string LeaderNpcId { get; set; }
    }

    public sealed class Atmosphere
    {
        [JsonProperty("composition")] public string Composition { get; set; } = E.AtmosphereComposition.None;
        [JsonProperty("pressure")] public string Pressure { get; set; } = E.AtmospherePressure.None;
    }

    /// <summary>Surface temperatures in °C.</summary>
    public sealed class TemperatureRange
    {
        [JsonProperty("min")] public int Min { get; set; }
        [JsonProperty("mean")] public int Mean { get; set; }
        [JsonProperty("max")] public int Max { get; set; }
    }

    public sealed class Planet
    {
        // Identity
        [JsonProperty("id")] public string Id { get; set; } = Ids.Planet;
        [JsonProperty("seed")] public string Seed { get; set; }
        [JsonProperty("name")] public string Name { get; set; } = "";
        [JsonProperty("native_name")] public string NativeName { get; set; } = "";
        [JsonProperty("star_system")] public string StarSystem { get; set; } = "";
        [JsonProperty("orbital_position")] public int OrbitalPosition { get; set; } = 1;
        [JsonProperty("orbital_distance_au")] public double OrbitalDistanceAu { get; set; } = 1;
        /// <summary>Stellar flux relative to a temperate standard (1.0).</summary>
        [JsonProperty("insolation")] public double Insolation { get; set; } = 1;

        // Physical
        [JsonProperty("planet_type")] public string PlanetType { get; set; } = E.PlanetType.Terrestrial;
        [JsonProperty("size_class")] public string SizeClass { get; set; } = E.SizeClass.Medium;
        [JsonProperty("radius_km")] public int RadiusKm { get; set; }
        /// <summary>Surface gravity in standard g.</summary>
        [JsonProperty("gravity")] public double Gravity { get; set; } = 1;
        [JsonProperty("day_length_hours")] public double DayLengthHours { get; set; } = 24;
        [JsonProperty("tidally_locked")] public bool TidallyLocked { get; set; }
        /// <summary>Orbital period in standard days.</summary>
        [JsonProperty("year_length_days")] public int YearLengthDays { get; set; } = 365;
        [JsonProperty("axial_tilt")] public double AxialTilt { get; set; }
        [JsonProperty("seasonality")] public string Seasonality { get; set; } = E.Seasonality.None;
        [JsonProperty("moons")] public List<Moon> Moons { get; set; } = new List<Moon>();
        [JsonProperty("atmosphere")] public Atmosphere Atmosphere { get; set; } = new Atmosphere();
        [JsonProperty("temperature_range")] public TemperatureRange TemperatureRange { get; set; } = new TemperatureRange();
        /// <summary>Fraction of the surface covered by water (liquid or frozen).</summary>
        [JsonProperty("water_coverage")] public double WaterCoverage { get; set; }
        /// <summary>Share of the sky under cloud or haze on a typical day, 0 (clear) to 1 (never clear).</summary>
        [JsonProperty("cloud_cover")] public double CloudCover { get; set; }
        /// <summary>How stormy the weather is, 0 (calm or no air) to 1 (violent storms all the time).</summary>
        [JsonProperty("storminess")] public double Storminess { get; set; }

        // Geography and hazards
        /// <summary>Biome shares of the whole surface, largest first, summing to 1.</summary>
        /// <summary>The ocean biome takes the liquid water coverage; land biomes share the rest.</summary>
        [JsonProperty("biomes")] public List<PlanetBiomeShare> Biomes { get; set; } = new List<PlanetBiomeShare>();
        /// <summary>Terrain shares of the whole surface, largest first, summing to 1.</summary>
        [JsonProperty("terrains")] public List<TerrainShare> Terrains { get; set; } = new List<TerrainShare>();
        [JsonProperty("hazards")] public List<Hazard> Hazards { get; set; } = new List<Hazard>();

        // Life
        [JsonProperty("biosphere")] public string Biosphere { get; set; } = E.Biosphere.None;
        [JsonProperty("native_sapients")] public bool NativeSapients { get; set; }
        [JsonProperty("native_species_id")] public string NativeSpeciesId { get; set; }
        [JsonProperty("settlement_origin")] public string SettlementOrigin { get; set; } = E.SettlementOrigin.Colonial;
        [JsonProperty("species")] public List<SpeciesShare> Species { get; set; } = new List<SpeciesShare>();

        // Civilization
        [JsonProperty("population")] public long Population { get; set; }
        [JsonProperty("tech_level")] public string TechLevel { get; set; } = E.TechLevel.Primitive;
        [JsonProperty("political_structure")] public string PoliticalStructure { get; set; } = E.PoliticalStructure.Unified;
        [JsonProperty("world_government")] public WorldGovernment WorldGovernment { get; set; }
        [JsonProperty("country_count")] public int CountryCount { get; set; } = 1;
        [JsonProperty("stability")] public string Stability { get; set; } = E.StabilityLevel.Stable;
        [JsonProperty("dominant_languages")] public List<string> DominantLanguages { get; set; } = new List<string>();
        [JsonProperty("dominant_religions_or_ideologies")] public List<ReligionShare> DominantReligionsOrIdeologies { get; set; } = new List<ReligionShare>();
        [JsonProperty("history")] public List<HistoricalEvent> History { get; set; } = new List<HistoricalEvent>();

        // Economy
        [JsonProperty("wealth_level")] public string WealthLevel { get; set; } = E.WealthLevel.Modest;

        // Notable oddities
        [JsonProperty("precursor_presence")] public string PrecursorPresence { get; set; } = E.PrecursorPresence.None;

        // Flavor (rendered in the society stage)
        [JsonProperty("tagline")] public string Tagline { get; set; } = "";
        [JsonProperty("description")] public string Description { get; set; } = "";
    }
}
