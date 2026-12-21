using System.Collections.Generic;
using Newtonsoft.Json;

namespace Jomo.PlanetWorkbench
{
    public sealed class Relation
    {
        [JsonProperty("target_ref")] public string TargetRef { get; set; }
        [JsonProperty("attitude")] public string Attitude { get; set; }
        [JsonProperty("reason")] public string Reason { get; set; }
    }

    public sealed class Country
    {
        [JsonProperty("id")] public string Id { get; set; }
        [JsonProperty("planet_id")] public string PlanetId { get; set; } = Ids.Planet;
        [JsonProperty("seed")] public string Seed { get; set; }
        [JsonProperty("name")] public string Name { get; set; }
        [JsonProperty("demonym")] public string Demonym { get; set; }
        [JsonProperty("motto")] public string Motto { get; set; }

        // Territory: set from the landscape answer (see Landscape). Empty in the world stage.
        /// <summary>Share of the planet surface.</summary>
        [JsonProperty("area_share")] public double AreaShare { get; set; }
        /// <summary>Heartland position, normalized planet-surface coordinates in [0, 1]. Null in the world stage.</summary>
        [JsonProperty("center")] public Point? Center { get; set; }
        /// <summary>Biomes within its borders, largest first.</summary>
        [JsonProperty("biomes")] public List<BiomeShare> Biomes { get; set; } = new List<BiomeShare>();
        /// <summary>Terrains within its borders, largest first.</summary>
        [JsonProperty("terrains")] public List<TerrainShare> Terrains { get; set; } = new List<TerrainShare>();
        [JsonProperty("neighbor_ids")] public List<string> NeighborIds { get; set; } = new List<string>();
        [JsonProperty("capital_settlement_id")] public string CapitalSettlementId { get; set; }

        /// <summary>Allocated in the settlements stage, from territory; 0 in the world stage.</summary>
        [JsonProperty("population")] public long Population { get; set; }
        [JsonProperty("species")] public List<SpeciesShare> Species { get; set; }
        /// <summary>Languages spoken, most-spoken first.</summary>
        [JsonProperty("languages")] public List<string> Languages { get; set; }
        [JsonProperty("religions_or_ideologies")] public List<ReligionShare> ReligionsOrIdeologies { get; set; }

        [JsonProperty("government_type")] public string GovernmentType { get; set; }
        [JsonProperty("ruler_title")] public string RulerTitle { get; set; }
        [JsonProperty("ruler_npc_id")] public string RulerNpcId { get; set; }
        [JsonProperty("stability")] public string Stability { get; set; }
        [JsonProperty("law_level")] public string LawLevel { get; set; }
        [JsonProperty("freedom_level")] public string FreedomLevel { get; set; }

        [JsonProperty("wealth_level")] public string WealthLevel { get; set; }
        [JsonProperty("tech_level")] public string TechLevel { get; set; }
        [JsonProperty("primary_industries")] public List<string> PrimaryIndustries { get; set; }
        [JsonProperty("exports")] public List<string> Exports { get; set; }
        [JsonProperty("imports")] public List<string> Imports { get; set; }
        [JsonProperty("currency_name")] public string CurrencyName { get; set; }

        /// <summary>Provisional in the world stage; final once populations are known.</summary>
        [JsonProperty("military_strength")] public string MilitaryStrength { get; set; }
        [JsonProperty("military_doctrine")] public string MilitaryDoctrine { get; set; }
        /// <summary>Stance toward the empire (E.ImperialAllegiance). Space-faring nations are never indifferent.</summary>
        [JsonProperty("imperial_allegiance")] public string ImperialAllegiance { get; set; } = E.ImperialAllegiance.Indifferent;

        /// <summary>Relations with other countries and organizations (society stage).</summary>
        [JsonProperty("relations")] public List<Relation> Relations { get; set; } = new List<Relation>();

        [JsonProperty("values")] public List<string> Values { get; set; }
        [JsonProperty("customs")] public List<string> Customs { get; set; }
        [JsonProperty("aesthetic")] public string Aesthetic { get; set; }

        /// <summary>Years relative to the present (negative is the past). Set in the settlements stage.</summary>
        [JsonProperty("founding_date")] public int FoundingDate { get; set; }
        [JsonProperty("key_events")] public List<HistoricalEvent> KeyEvents { get; set; } = new List<HistoricalEvent>();

        [JsonProperty("tagline")] public string Tagline { get; set; } = "";
        [JsonProperty("description")] public string Description { get; set; } = "";
    }
}
