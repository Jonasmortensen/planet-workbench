using System.Collections.Generic;
using Newtonsoft.Json;

namespace Jomo.PlanetWorkbench
{
    /// <summary>A road, river, rail or other link to another settlement (society stage).</summary>
    public sealed class Connection
    {
        [JsonProperty("settlement_id")] public string SettlementId { get; set; }
        [JsonProperty("link_type")] public string LinkType { get; set; }
    }

    /// <summary>Something happening in a settlement now (society stage).</summary>
    public sealed class CurrentEvent
    {
        [JsonProperty("id")] public string Id { get; set; }
        [JsonProperty("type")] public string Type { get; set; }
        [JsonProperty("involved_refs")] public List<string> InvolvedRefs { get; set; } = new List<string>();
    }

    /// <summary>
    /// A settlement, made in the settlements stage. Where it stands is up to
    /// the distribution system; connections, places, people, organizations,
    /// current events and prose are filled in the society stage.
    /// </summary>
    public sealed class Settlement
    {
        [JsonProperty("id")] public string Id { get; set; }
        [JsonProperty("country_id")] public string CountryId { get; set; }
        [JsonProperty("seed")] public string Seed { get; set; }
        [JsonProperty("name")] public string Name { get; set; }
        [JsonProperty("nickname")] public string Nickname { get; set; }
        [JsonProperty("settlement_type")] public string SettlementType { get; set; }

        /// <summary>Built from the distribution system's positions. Empty before the society stage.</summary>
        [JsonProperty("connections")] public List<Connection> Connections { get; set; } = new List<Connection>();

        [JsonProperty("population")] public long Population { get; set; }
        [JsonProperty("species")] public List<SpeciesShare> Species { get; set; }
        [JsonProperty("languages")] public List<string> Languages { get; set; }
        [JsonProperty("religions_or_ideologies")] public List<ReligionShare> ReligionsOrIdeologies { get; set; }
        [JsonProperty("social_structure")] public string SocialStructure { get; set; }

        [JsonProperty("leader_title")] public string LeaderTitle { get; set; }
        [JsonProperty("leader_npc_id")] public string LeaderNpcId { get; set; }
        [JsonProperty("governing_body")] public string GoverningBody { get; set; }
        [JsonProperty("law_level")] public string LawLevel { get; set; }
        [JsonProperty("corruption_level")] public string CorruptionLevel { get; set; }

        [JsonProperty("wealth_level")] public string WealthLevel { get; set; }
        [JsonProperty("primary_industries")] public List<string> PrimaryIndustries { get; set; }
        [JsonProperty("notable_goods")] public List<string> NotableGoods { get; set; }
        [JsonProperty("market_size")] public string MarketSize { get; set; }

        [JsonProperty("defenses")] public List<string> Defenses { get; set; }
        [JsonProperty("garrison_strength")] public string GarrisonStrength { get; set; }
        /// <summary>Shares of the settlement's area by use, summing to 1. Set by the key buildings step.</summary>
        [JsonProperty("land_use")] public Table<double> LandUse { get; set; } = new Table<double>();

        /// <summary>Filled by the places step.</summary>
        [JsonProperty("poi_ids")] public List<string> PoiIds { get; set; } = new List<string>();
        /// <summary>Abandoned or forgotten places outside the settlement for which it is the nearest. Filled by the places step.</summary>
        [JsonProperty("nearby_poi_ids")] public List<string> NearbyPoiIds { get; set; } = new List<string>();

        [JsonProperty("mood")] public string Mood { get; set; }
        [JsonProperty("aesthetic")] public string Aesthetic { get; set; }
        [JsonProperty("local_customs")] public List<string> LocalCustoms { get; set; }

        [JsonProperty("current_events")] public List<CurrentEvent> CurrentEvents { get; set; } = new List<CurrentEvent>();
        [JsonProperty("organizations_present")] public List<string> OrganizationsPresent { get; set; } = new List<string>();

        /// <summary>Years relative to the present (negative is the past).</summary>
        [JsonProperty("founding_date")] public int FoundingDate { get; set; }
        [JsonProperty("key_events")] public List<HistoricalEvent> KeyEvents { get; set; } = new List<HistoricalEvent>();

        [JsonProperty("tagline")] public string Tagline { get; set; } = "";
        [JsonProperty("description")] public string Description { get; set; } = "";
    }
}
