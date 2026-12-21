using Newtonsoft.Json;

namespace Jomo.PlanetWorkbench
{
    /// <summary>Base of every content file: a JSON object mapping table names to tables.</summary>
    public abstract class ContentFile
    {
        [JsonProperty("$schema")] public string Schema { get; set; }
    }

    // ---------------------------------------------------------------------
    // world/planet.json
    // ---------------------------------------------------------------------

    public sealed class PlanetContent : ContentFile
    {
        [JsonProperty("planet_type_table")] public Table<PlanetTypeDef> PlanetTypeTable { get; set; }
        [JsonProperty("size_class_table")] public Table<SizeClassDef> SizeClassTable { get; set; }
        /// <summary>Greenhouse warming in kelvin for each pressure class, before the composition multiplier.</summary>
        [JsonProperty("pressure_greenhouse")] public Table<double> PressureGreenhouse { get; set; }
        [JsonProperty("composition_greenhouse")] public Table<double> CompositionGreenhouse { get; set; }
        [JsonProperty("moon_type_table")] public Table<MoonTypeDef> MoonTypeTable { get; set; }
        /// <summary>Moon count weights, index = number of moons (capped by size class).</summary>
        [JsonProperty("moon_count_weights")] public double[] MoonCountWeights { get; set; }
        /// <summary>Seasonality from axial tilt in degrees (upper bound exclusive).</summary>
        [JsonProperty("seasonality_by_tilt")] public SeasonalityByTilt[] SeasonalityByTilt { get; set; }
        [JsonProperty("spread_by_pressure")] public Table<double> SpreadByPressure { get; set; }
        [JsonProperty("spread_by_season")] public Table<double> SpreadBySeason { get; set; }
        /// <summary>Most cloud cover the air can hold, by pressure (0..1).</summary>
        [JsonProperty("cloud_by_pressure")] public Table<double> CloudByPressure { get; set; }
        /// <summary>Haze that is not water cloud (smog, sulfur, spores), by composition (0..1). Overlaps with water clouds.</summary>
        [JsonProperty("haze_by_composition")] public Table<double> HazeByComposition { get; set; }
        /// <summary>How much energy weather can have, by pressure (0..1).</summary>
        [JsonProperty("storm_by_pressure")] public Table<double> StormByPressure { get; set; }
    }

    public sealed class PlanetTypeDef : WeightedDef
    {
        /// <summary>Strange worlds; rare by weight, tagged for stats and prose.</summary>
        [JsonProperty("exotic")] public bool Exotic { get; set; }
        /// <summary>Target mean surface temperature range in °C. The orbit is solved to land here.</summary>
        [JsonProperty("meanTemp")] public MinMax MeanTemp { get; set; }
        /// <summary>Water coverage range (liquid or frozen).</summary>
        [JsonProperty("water")] public MinMax Water { get; set; }
        [JsonProperty("atmospheres")] public Table<double> Atmospheres { get; set; }
        [JsonProperty("pressures")] public Table<double> Pressures { get; set; }
        /// <summary>Bulk density relative to a standard rocky world; gravity scales with it.</summary>
        [JsonProperty("density")] public double Density { get; set; }
        [JsonProperty("sizes")] public Table<double> Sizes { get; set; }
        [JsonProperty("biomes")] public Table<double> Biomes { get; set; }
        /// <summary>Landform weights; independent of the biomes. Sea terrains follow the water coverage instead.</summary>
        [JsonProperty("terrains")] public Table<double> Terrains { get; set; }
        /// <summary>Multipliers applied to the derived biosphere weights (missing = 1).</summary>
        [JsonProperty("biosphereBias")] public Table<double> BiosphereBias { get; set; }
        /// <summary>Internal heat or other warming in °C, added after the greenhouse effect.</summary>
        [JsonProperty("tempBias")] public double? TempBias { get; set; }
        /// <summary>Lowest tech level a civilization on this world can have.</summary>
        [JsonProperty("minTech")] public string MinTech { get; set; }
        [JsonProperty("populationFactor")] public double? PopulationFactor { get; set; }
        /// <summary>Hazard weight multipliers (missing = 1).</summary>
        [JsonProperty("hazardBias")] public Table<double> HazardBias { get; set; }
        /// <summary>Multiplier on cloud cover (missing = 1).</summary>
        [JsonProperty("cloudBias")] public double? CloudBias { get; set; }
        /// <summary>Multiplier on storminess, before weather hazards add theirs (missing = 1).</summary>
        [JsonProperty("stormBias")] public double? StormBias { get; set; }
    }

    public sealed class SizeClassDef
    {
        [JsonProperty("weight")] public double Weight { get; set; }
        [JsonProperty("radiusKm")] public MinMax RadiusKm { get; set; }
        [JsonProperty("maxMoons")] public int MaxMoons { get; set; }
    }

    public sealed class MoonTypeDef : WeightedDef
    {
        [JsonProperty("sizes")] public string[] Sizes { get; set; }
    }

    public sealed class SeasonalityByTilt
    {
        [JsonProperty("maxTilt")] public double MaxTilt { get; set; }
        [JsonProperty("value")] public string Value { get; set; }
    }

    // ---------------------------------------------------------------------
    // world/biomes.json
    // ---------------------------------------------------------------------

    public sealed class BiomesContent : ContentFile
    {
        [JsonProperty("biome_table")] public Table<BiomeDef> BiomeTable { get; set; }
        [JsonProperty("satmap_table")] public Table<SatmapDef> SatmapTable { get; set; }
    }

    public sealed class BiomeDef
    {
        /// <summary>Local temperature range (°C) in which this biome can exist.</summary>
        [JsonProperty("temp")] public MinMax Temp { get; set; }
        /// <summary>"wet" biomes need liquid surface water. The "sea" biome takes the liquid water coverage; the rest share the land.</summary>
        [JsonProperty("water")] public string Water { get; set; }
        /// <summary>0..1, how well this biome supports dense population.</summary>
        [JsonProperty("habitability")] public double Habitability { get; set; }
        /// <summary>
        /// Range each planet rolls its water level in (PlanetBiomeShare.WaterLevel), 0..1: how wet the ground under
        /// this biome is. Roughly that fraction of it ends up under water in the placement system: 0 dry land, 0.5 a
        /// wetland that is half water, 1 the sea floor. Below 0.5 counts as land.
        /// </summary>
        [JsonProperty("waterLevel")] public MinMax WaterLevel { get; set; }
        /// <summary>Frozen water counts as surface water but is not liquid.</summary>
        [JsonProperty("frozen")] public bool Frozen { get; set; }
        [JsonProperty("exotic")] public bool Exotic { get; set; }
        /// <summary>Colour ramp for flat ground (a satmap_table key). For the placement system.</summary>
        [JsonProperty("gradientFlat")] public string GradientFlat { get; set; }
        /// <summary>Colour ramp for sloped ground and cliffs (a satmap_table key).</summary>
        [JsonProperty("gradientSlope")] public string GradientSlope { get; set; }
    }

    /// <summary>
    /// A colour ramp sampled by height or a mask, like Gaea's satmaps.
    /// Readers only need <see cref="Stops"/>; the rest is authoring source.
    /// </summary>
    public sealed class SatmapDef
    {
        [JsonProperty("materials")] public string[] Materials { get; set; }
        [JsonProperty("streak")] public double? Streak { get; set; }
        [JsonProperty("stopCount")] public int? StopCount { get; set; }
        [JsonProperty("stops")] public SatmapStop[] Stops { get; set; }
    }

    public sealed class SatmapStop
    {
        /// <summary>Position along the ramp, 0 (low, dark) to 1 (high, bright), increasing.</summary>
        [JsonProperty("at")] public double At { get; set; }
        /// <summary>sRGB colour, "#rrggbb".</summary>
        [JsonProperty("color")] public string Color { get; set; }
    }

    // ---------------------------------------------------------------------
    // world/terrains.json
    // ---------------------------------------------------------------------

    public sealed class TerrainsContent : ContentFile
    {
        [JsonProperty("terrain_table")] public Table<TerrainDef> TerrainTable { get; set; }
    }

    /// <summary>A landform. Every terrain is land; the sea is the ocean biome.</summary>
    public sealed class TerrainDef
    {
        /// <summary>0..1, how well this landform supports dense population.</summary>
        [JsonProperty("habitability")] public double Habitability { get; set; }
    }

    // ---------------------------------------------------------------------
    // world/geography.json, world/oddities.json
    // ---------------------------------------------------------------------

    public sealed class GeographyContent : ContentFile
    {
        [JsonProperty("hazard_table")] public Table<HazardDef> HazardTable { get; set; }
    }

    public sealed class HazardDef : WeightedDef
    {
        /// <summary>Weather hazards: added to the planet's storminess at catastrophic severity, scaled down for milder ones.</summary>
        [JsonProperty("storminess")] public double? Storminess { get; set; }
    }

    public sealed class OdditiesContent : ContentFile
    {
        [JsonProperty("precursor_weights")] public Table<double> PrecursorWeights { get; set; }
    }

    // ---------------------------------------------------------------------
    // world/species.json
    // ---------------------------------------------------------------------

    public sealed class SpeciesContent : ContentFile
    {
        /// <summary>Spacefaring species found across the galaxy.</summary>
        [JsonProperty("galactic_species")] public Table<GalacticSpeciesDef> GalacticSpecies { get; set; }
        /// <summary>Biology weights for natives by planet type (overrides)...</summary>
        [JsonProperty("native_biology_by_type")] public Table<Table<double>> NativeBiologyByType { get; set; }
        /// <summary>...and then by biosphere.</summary>
        [JsonProperty("native_biology_by_biosphere")] public Table<Table<double>> NativeBiologyByBiosphere { get; set; }
        [JsonProperty("native_biology_table")] public Table<NativeBiologyDef> NativeBiologyTable { get; set; }
        /// <summary>Suffixes appended to a generated root when naming a native species.</summary>
        [JsonProperty("species_name_suffixes")] public string[] SpeciesNameSuffixes { get; set; }
    }

    public sealed class GalacticSpeciesDef
    {
        [JsonProperty("weight")] public double Weight { get; set; }
        [JsonProperty("name")] public string Name { get; set; }
        [JsonProperty("plural")] public string Plural { get; set; }
        [JsonProperty("biology")] public string Biology { get; set; }
        [JsonProperty("body_plan")] public string BodyPlan { get; set; }
        [JsonProperty("gender_system")] public string GenderSystem { get; set; }
        [JsonProperty("lifespan")] public double Lifespan { get; set; }
        /// <summary>Comfortable mean surface temperature range in °C.</summary>
        [JsonProperty("comfort")] public MinMax Comfort { get; set; }
        [JsonProperty("breathes")] public string[] Breathes { get; set; }
        /// <summary>Language styles this species' colonists tend to speak.</summary>
        [JsonProperty("styles")] public Table<double> Styles { get; set; }
        /// <summary>Planet types this species favors as colonists (multipliers).</summary>
        [JsonProperty("favors")] public Table<double> Favors { get; set; }
        [JsonProperty("blurb")] public string Blurb { get; set; }
    }

    public sealed class NativeBiologyDef
    {
        [JsonProperty("bodyPlans")] public Table<double> BodyPlans { get; set; }
        [JsonProperty("lifespan")] public MinMax Lifespan { get; set; }
        [JsonProperty("genders")] public Table<double> Genders { get; set; }
        /// <summary>Native language style tendencies.</summary>
        [JsonProperty("styles")] public Table<double> Styles { get; set; }
        /// <summary>Comfort temperature range width around the planet's mean.</summary>
        [JsonProperty("comfortSpread")] public double ComfortSpread { get; set; }
        /// <summary>Atmospheres they breathe in addition to their homeworld's.</summary>
        [JsonProperty("breathesExtra")] public string[] BreathesExtra { get; set; }
    }

    // ---------------------------------------------------------------------
    // world/civilization.json
    // ---------------------------------------------------------------------

    public sealed class CivilizationContent : ContentFile
    {
        /// <summary>Tech level weights by settlement origin.</summary>
        [JsonProperty("tech_weights_by_origin")] public Table<Table<double>> TechWeightsByOrigin { get; set; }
        [JsonProperty("settlement_origin_weights")] public SettlementOriginWeights SettlementOriginWeights { get; set; }
        [JsonProperty("political_structure_table")] public Table<PoliticalStructureDef> PoliticalStructureTable { get; set; }
        /// <summary>Population density per km² of habitable land, by tech level.</summary>
        [JsonProperty("density_by_tech")] public Table<double> DensityByTech { get; set; }
    }

    public sealed class SettlementOriginWeights
    {
        /// <summary>When the planet has native sapients.</summary>
        [JsonProperty("withNatives")] public Table<double> WithNatives { get; set; }
        /// <summary>When it does not.</summary>
        [JsonProperty("withoutNatives")] public Table<double> WithoutNatives { get; set; }
    }

    public sealed class PoliticalStructureDef
    {
        /// <summary>Weights by tech level.</summary>
        [JsonProperty("weightByTech")] public Table<double> WeightByTech { get; set; }
        [JsonProperty("stability")] public Table<double> Stability { get; set; }
        [JsonProperty("hasWorldGovernment")] public bool HasWorldGovernment { get; set; }
    }

    // ---------------------------------------------------------------------
    // world/history.json, world/events.json
    // ---------------------------------------------------------------------

    public sealed class HistoryContent : ContentFile
    {
        [JsonProperty("historical_event_table")] public Table<HistoricalEventDef> HistoricalEventTable { get; set; }
        /// <summary>Event types that pull several countries in when they happen planet-wide.</summary>
        [JsonProperty("multi_country_events")] public string[] MultiCountryEvents { get; set; }
        [JsonProperty("single_country_events")] public string[] SingleCountryEvents { get; set; }
        /// <summary>Event types that naturally involve a faith.</summary>
        [JsonProperty("faith_events")] public string[] FaithEvents { get; set; }
        /// <summary>Event types that naturally involve a species.</summary>
        [JsonProperty("species_events")] public string[] SpeciesEvents { get; set; }
        [JsonProperty("personal_events")] public string[] PersonalEvents { get; set; }
    }

    public sealed class HistoricalEventDef
    {
        /// <summary>Weight per scope (planet, country, settlement, organization, npc); a missing scope never occurs.</summary>
        [JsonProperty("weights")] public Table<double> Weights { get; set; }
        [JsonProperty("outcomes")] public Table<double> Outcomes { get; set; }
        [JsonProperty("constraints")] public Constraints Constraints { get; set; }
        /// <summary>Can only happen once per timeline (e.g. colonization).</summary>
        [JsonProperty("unique")] public bool Unique { get; set; }
    }

    public sealed class EventsContent : ContentFile
    {
        [JsonProperty("current_event_table")] public Table<CurrentEventDef> CurrentEventTable { get; set; }
        /// <summary>Current events per settlement, by settlement size (1..5).</summary>
        [JsonProperty("current_event_counts")] public Table<MinMax> CurrentEventCounts { get; set; }
    }

    public sealed class CurrentEventDef : WeightedDef
    {
        /// <summary>Settlement mood multipliers.</summary>
        [JsonProperty("moods")] public Table<double> Moods { get; set; }
        /// <summary>Organization types likely to be involved (x3 when present).</summary>
        [JsonProperty("orgTypes")] public string[] OrgTypes { get; set; }
        /// <summary>How many present organizations get drawn in.</summary>
        [JsonProperty("orgCount")] public MinMax OrgCount { get; set; }
        /// <summary>Involves another country (foreign delegations, sieges).</summary>
        [JsonProperty("foreignCountry")] public bool ForeignCountry { get; set; }
        [JsonProperty("minSize")] public int? MinSize { get; set; }
        /// <summary>Prefer unstable places (0 neutral, positive unstable, negative stable).</summary>
        [JsonProperty("instability")] public double? Instability { get; set; }
    }
}
