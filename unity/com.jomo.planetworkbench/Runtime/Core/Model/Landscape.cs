using System;
using System.Collections.Generic;
using Jomo.PlanetWorkbench.Generation;
using Newtonsoft.Json;

namespace Jomo.PlanetWorkbench
{
    /// <summary>A position on the planet surface, in normalized coordinates: x and y in [0, 1].</summary>
    public struct Point
    {
        [JsonProperty("x")] public double X;
        [JsonProperty("y")] public double Y;

        public Point(double x, double y)
        {
            X = x;
            Y = y;
        }

        /// <summary>Within the planet surface: both coordinates finite and in [0, 1].</summary>
        [JsonIgnore]
        public bool IsOnSurface => !double.IsNaN(X) && !double.IsNaN(Y) && !double.IsInfinity(X) && !double.IsInfinity(Y)
            && X >= 0 && X <= 1 && Y >= 0 && Y <= 1;

        public override string ToString() => $"({X}, {Y})";
    }

    /// <summary>Where the placement system put one country.</summary>
    public sealed class CountryPlacement
    {
        /// <summary>Share of the planet surface; all countries together sum to 1.</summary>
        [JsonProperty("area_share")] public double AreaShare { get; set; }
        /// <summary>Heartland position. Required; null is rejected.</summary>
        [JsonProperty("center")] public Point? Center { get; set; }
        /// <summary>Biomes within its borders, shares summing to 1. Only biomes the planet has.</summary>
        [JsonProperty("biomes")] public List<BiomeShare> Biomes { get; set; } = new List<BiomeShare>();
        /// <summary>
        /// Terrains within its borders, shares summing to 1. Only terrains the planet has. At least one must
        /// share water or land with one of the biomes.
        /// </summary>
        [JsonProperty("terrains")] public List<TerrainShare> Terrains { get; set; } = new List<TerrainShare>();
        /// <summary>Countries sharing a border. Must be symmetric.</summary>
        [JsonProperty("neighbor_ids")] public List<string> NeighborIds { get; set; } = new List<string>();
    }

    /// <summary>
    /// The answer to the world stage: every country, placed. Hand it to
    /// <see cref="PlanetGenerator.GenerateSettlements"/>. Build one directly,
    /// with a <see cref="LandscapeBuilder"/>, or with <see cref="MockLandscape"/>.
    /// </summary>
    public sealed class Landscape
    {
        [JsonProperty("countries")] public Table<CountryPlacement> Countries { get; set; } = new Table<CountryPlacement>();

        /// <summary>
        /// Structural problems that make the landscape unusable for this world:
        /// a missing or unknown country, no area, a center off the surface, no
        /// biomes or terrains or one the planet lacks, no terrain that can meet
        /// a biome, a border with an unknown country.
        /// Empty when it can be used. Softer problems (shares that do not quite
        /// sum to 1, one-sided borders) are left to the bundle validator.
        /// </summary>
        /// <param name="content">Says which biomes and terrains are sea, for the check that they can meet.</param>
        public List<string> Problems(PlanetBundle world, ContentSet content)
        {
            var problems = new List<string>();
            var planetTerrains = new HashSet<string>();
            foreach (var t in world.Planet.Terrains) planetTerrains.Add(t.Terrain);
            var planetBiomes = new HashSet<string>();
            foreach (var b in world.Planet.Biomes) planetBiomes.Add(b.Biome);
            foreach (var id in world.Countries.Keys)
            {
                if (!Countries.TryGetValue(id, out var placed) || placed == null)
                {
                    problems.Add($"{id} is missing");
                    continue;
                }
                if (!(placed.AreaShare > 0)) problems.Add($"{id} has no area");
                if (placed.Center == null) problems.Add($"{id} has no center");
                else if (!placed.Center.Value.IsOnSurface) problems.Add($"{id} has its center outside the planet surface");
                if (placed.Biomes == null || placed.Biomes.Count == 0) problems.Add($"{id} has no biomes");
                else
                    foreach (var b in placed.Biomes)
                        if (!planetBiomes.Contains(b.Biome)) problems.Add($"{id} has biome {b.Biome}, which the planet does not have");
                if (placed.Terrains == null || placed.Terrains.Count == 0) problems.Add($"{id} has no terrains");
                else
                    foreach (var t in placed.Terrains)
                        if (!planetTerrains.Contains(t.Terrain)) problems.Add($"{id} has terrain {t.Terrain}, which the planet does not have");
                var known = placed.Biomes?.FindAll(b => planetBiomes.Contains(b.Biome));
                var grounds = placed.Terrains?.FindAll(t => planetTerrains.Contains(t.Terrain));
                if (known?.Count > 0 && grounds?.Count > 0
                    && !known.Exists(b => grounds.Exists(t => Gen.SameGround(content, b.Biome, t.Terrain))))
                    problems.Add($"{id} has no terrain that can meet its biomes");
                if (placed.NeighborIds != null)
                    foreach (var n in placed.NeighborIds)
                        if (!world.Countries.ContainsKey(n) || n == id) problems.Add($"{id} borders unknown country {n}");
            }
            foreach (var id in Countries.Keys)
                if (!world.Countries.ContainsKey(id)) problems.Add($"{id} is not a country of this planet");
            return problems;
        }

        public string ToJson(bool indented = false) => JsonConvert.SerializeObject(this, indented ? Formatting.Indented : Formatting.None);

        public static Landscape FromJson(string json) => JsonConvert.DeserializeObject<Landscape>(json);
    }

    /// <summary>A placement answer that cannot be used. <see cref="Problems"/> lists every reason.</summary>
    public sealed class PlacementException : Exception
    {
        public IReadOnlyList<string> Problems { get; }

        public PlacementException(string what, IReadOnlyList<string> problems)
            : base($"{what} rejected: {string.Join("; ", problems)}")
        {
            Problems = problems;
        }
    }
}
