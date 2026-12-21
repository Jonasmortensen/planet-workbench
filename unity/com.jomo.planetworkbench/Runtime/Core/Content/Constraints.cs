using System.Collections.Generic;
using Newtonsoft.Json;

namespace Jomo.PlanetWorkbench
{
    /// <summary>
    /// Tags restricting where a content entry may be used (SPEC.md,
    /// "Constraints"). Every field is optional, and a field only applies when
    /// the generator supplies the matching context value.
    /// </summary>
    public sealed class Constraints
    {
        [JsonProperty("minTech")] public string MinTech { get; set; }
        [JsonProperty("maxTech")] public string MaxTech { get; set; }
        /// <summary>Entry is allowed only on these planet types.</summary>
        [JsonProperty("planetTypes")] public string[] PlanetTypes { get; set; }
        /// <summary>Entry is never used on these planet types.</summary>
        [JsonProperty("excludePlanetTypes")] public string[] ExcludePlanetTypes { get; set; }
        /// <summary>At least one of these biomes must be present.</summary>
        [JsonProperty("anyBiome")] public string[] AnyBiome { get; set; }
        /// <summary>Planet must have an atmosphere of at least thin pressure.</summary>
        [JsonProperty("requiresAtmosphere")] public bool RequiresAtmosphere { get; set; }
        [JsonProperty("pressures")] public string[] Pressures { get; set; }
        [JsonProperty("requiresLiquidWater")] public bool RequiresLiquidWater { get; set; }
        [JsonProperty("biospheres")] public string[] Biospheres { get; set; }
        [JsonProperty("minMeanTemp")] public double? MinMeanTemp { get; set; }
        [JsonProperty("maxMeanTemp")] public double? MaxMeanTemp { get; set; }
        [JsonProperty("minSize")] public string MinSize { get; set; }
        [JsonProperty("requiresNatives")] public bool RequiresNatives { get; set; }
        [JsonProperty("requiresColonists")] public bool RequiresColonists { get; set; }
        [JsonProperty("origins")] public string[] Origins { get; set; }
        [JsonProperty("requiresPrecursors")] public bool RequiresPrecursors { get; set; }
        [JsonProperty("governments")] public string[] Governments { get; set; }
        /// <summary>At least one present species must have one of these body plans.</summary>
        [JsonProperty("bodyPlans")] public string[] BodyPlans { get; set; }
    }

    /// <summary>What the generator knows at the point it filters a pool. Null means unknown, and skips the matching constraint.</summary>
    public sealed class ConstraintContext
    {
        public string TechLevel;
        public string PlanetType;
        public IReadOnlyList<string> Biomes;
        public bool? HasAtmosphere;
        public string Pressure;
        public bool? LiquidWater;
        public string Biosphere;
        public double? MeanTemp;
        public int? SizeIndex;
        public bool? Natives;
        public bool? Colonists;
        public string Origin;
        public bool? Precursors;
        public string Government;
        public IReadOnlyList<string> BodyPlans;

        public ConstraintContext Clone() => (ConstraintContext)MemberwiseClone();
    }

    /// <summary>A content entry with a base weight and optional constraints.</summary>
    public class WeightedDef
    {
        [JsonProperty("weight")] public double Weight { get; set; }
        [JsonProperty("constraints")] public Constraints Constraints { get; set; }
    }
}
