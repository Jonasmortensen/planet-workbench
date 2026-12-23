using Newtonsoft.Json;

namespace Jomo.PlanetWorkbench
{
    /// <summary>
    /// A point of interest. The settlements stage makes each settlement's key
    /// buildings (factories, barracks, the town hall); the society stage adds
    /// the places its people work, live and turn up in, and puts them to work
    /// in the key buildings.
    /// </summary>
    public sealed class PointOfInterest
    {
        [JsonProperty("id")] public string Id { get; set; }
        [JsonProperty("seed")] public string Seed { get; set; }
        /// <summary>The settlement it is in; null for a place in the wilds.</summary>
        [JsonProperty("settlement_id")] public string SettlementId { get; set; }
        /// <summary>For a place in the wilds, the nearest settlement.</summary>
        [JsonProperty("near_settlement_id")] public string NearSettlementId { get; set; }
        [JsonProperty("status")] public string Status { get; set; }
        [JsonProperty("name")] public string Name { get; set; }
        [JsonProperty("type")] public string Type { get; set; }
        [JsonProperty("significance")] public string Significance { get; set; }
        [JsonProperty("owner_npc_id")] public string OwnerNpcId { get; set; }
        /// <summary>Set when this is an organization's headquarters.</summary>
        [JsonProperty("organization_id")] public string OrganizationId { get; set; }
        /// <summary>One of the settlement's key buildings, made with it in the settlements stage. It may stand empty.</summary>
        [JsonProperty("key_building")] public bool KeyBuilding { get; set; }
        [JsonProperty("description")] public string Description { get; set; } = "";
    }
}
