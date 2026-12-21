using System.Collections.Generic;

namespace Jomo.PlanetWorkbench
{
    /// <summary>
    /// Builds a <see cref="Landscape"/> from raw measurements: areas, and biome and
    /// terrain amounts in any unit (cells, pixels, km²), and borders given once.
    /// <see cref="Build"/> turns them into shares summing to exactly 1
    /// (rounded to 3 decimals like the generator's own), mirrors every border,
    /// and checks the result against the world.
    /// <code>
    /// var b = new LandscapeBuilder(world);
    /// b.Country("country_0").Area(18234).Center(0.31, 0.58).Biome(E.Biome.Desert, 12764).Biome(E.Biome.Coast, 5470)
    ///     .Terrain(E.Terrain.Plains, 18234);
    /// b.Border("country_0", "country_1");
    /// Landscape landscape = b.Build();
    /// </code>
    /// </summary>
    public sealed class LandscapeBuilder
    {
        readonly PlanetBundle world;
        readonly ContentSet content;
        readonly Dictionary<string, CountryBuilder> countries = new Dictionary<string, CountryBuilder>();
        readonly Dictionary<string, HashSet<string>> borders = new Dictionary<string, HashSet<string>>();

        public LandscapeBuilder(PlanetBundle world, ContentSet content)
        {
            this.world = world;
            this.content = content;
        }

        /// <summary>The country with this id; the same builder each time it is asked for.</summary>
        public CountryBuilder Country(string id)
        {
            if (!countries.TryGetValue(id, out var c)) countries[id] = c = new CountryBuilder(this, id);
            return c;
        }

        /// <summary>Two countries share a border. Adds both directions; repeats are ignored.</summary>
        public LandscapeBuilder Border(string a, string b)
        {
            Neighbors(a).Add(b);
            Neighbors(b).Add(a);
            return this;
        }

        HashSet<string> Neighbors(string id)
        {
            if (!borders.TryGetValue(id, out var set)) borders[id] = set = new HashSet<string>();
            return set;
        }

        /// <summary>
        /// The landscape, normalized. Throws a <see cref="PlacementException"/>
        /// listing every problem when it cannot be used for the world.
        /// </summary>
        public Landscape Build()
        {
            var problems = new List<string>();
            var landscape = new Landscape();

            // Countries in the world's order, then any unknown ones (reported below).
            var order = new List<string>(world.Countries.Keys);
            foreach (var id in countries.Keys)
                if (!world.Countries.ContainsKey(id)) order.Add(id);

            var placedIds = new List<string>();
            var areas = new List<double>();
            foreach (var id in order)
            {
                if (!countries.TryGetValue(id, out var c)) continue;
                if (!(c.area > 0)) problems.Add($"{id} has no area");
                if (c.biomeOrder.Count == 0) problems.Add($"{id} has no biomes");

                var biomeAmounts = new List<double>();
                foreach (var b in c.biomeOrder)
                {
                    var amount = c.biomeAmounts[b];
                    if (!(amount > 0)) problems.Add($"{id} has no amount of biome {b}");
                    biomeAmounts.Add(amount);
                }
                var biomeShares = Rng.NormalizeShares(biomeAmounts);
                var biomes = new List<BiomeShare>();
                for (var i = 0; i < c.biomeOrder.Count; i++) biomes.Add(new BiomeShare { Biome = c.biomeOrder[i], Share = biomeShares[i] });
                Js.Sort(biomes, (a, b) => b.Share - a.Share);

                if (c.terrainOrder.Count == 0) problems.Add($"{id} has no terrains");
                var terrainAmounts = new List<double>();
                foreach (var t in c.terrainOrder)
                {
                    var amount = c.terrainAmounts[t];
                    if (!(amount > 0)) problems.Add($"{id} has no amount of terrain {t}");
                    terrainAmounts.Add(amount);
                }
                var terrainShares = Rng.NormalizeShares(terrainAmounts);
                var terrains = new List<TerrainShare>();
                for (var i = 0; i < c.terrainOrder.Count; i++) terrains.Add(new TerrainShare { Terrain = c.terrainOrder[i], Share = terrainShares[i] });
                Js.Sort(terrains, (a, b) => b.Share - a.Share);

                var neighborIds = new List<string>();
                if (borders.TryGetValue(id, out var set))
                    foreach (var other in order)
                        if (set.Contains(other)) neighborIds.Add(other);
                // Borders with ids that are not countries at all.
                if (set != null)
                    foreach (var other in set)
                        if (!countries.ContainsKey(other) && !world.Countries.ContainsKey(other)) neighborIds.Add(other);

                landscape.Countries.Add(id, new CountryPlacement { Center = c.center, Biomes = biomes, Terrains = terrains, NeighborIds = neighborIds });
                placedIds.Add(id);
                areas.Add(c.area > 0 ? c.area : 0);
            }

            var areaShares = Rng.NormalizeShares(areas);
            for (var i = 0; i < placedIds.Count; i++)
                if (areas[i] > 0) landscape.Countries[placedIds[i]].AreaShare = areaShares[i];

            problems.AddRange(landscape.Problems(world, content));
            if (problems.Count > 0) throw new PlacementException("Landscape", Distinct(problems));
            return landscape;
        }

        static List<string> Distinct(List<string> items)
        {
            var seen = new HashSet<string>();
            return items.FindAll(seen.Add);
        }

        /// <summary>One country's measurements. Amounts add up when given more than once.</summary>
        public sealed class CountryBuilder
        {
            readonly LandscapeBuilder owner;
            readonly string id;
            internal double area;
            internal Point? center;
            internal readonly List<string> biomeOrder = new List<string>();
            internal readonly Dictionary<string, double> biomeAmounts = new Dictionary<string, double>();

            internal readonly List<string> terrainOrder = new List<string>();
            internal readonly Dictionary<string, double> terrainAmounts = new Dictionary<string, double>();

            internal CountryBuilder(LandscapeBuilder owner, string id)
            {
                this.owner = owner;
                this.id = id;
            }

            /// <summary>Territory size in any unit; adds to what was given before.</summary>
            public CountryBuilder Area(double amount)
            {
                area += amount;
                return this;
            }

            /// <summary>Heartland position, normalized planet-surface coordinates in [0, 1].</summary>
            public CountryBuilder Center(double x, double y) => Center(new Point(x, y));

            public CountryBuilder Center(Point point)
            {
                center = point;
                return this;
            }

            /// <summary>An amount of a biome within the borders, in any unit; adds to what was given before.</summary>
            public CountryBuilder Biome(string biome, double amount)
            {
                if (!biomeAmounts.ContainsKey(biome))
                {
                    biomeOrder.Add(biome);
                    biomeAmounts[biome] = 0;
                }
                biomeAmounts[biome] += amount;
                return this;
            }

            /// <summary>An amount of a terrain within the borders, in any unit; adds to what was given before.</summary>
            public CountryBuilder Terrain(string terrain, double amount)
            {
                if (!terrainAmounts.ContainsKey(terrain))
                {
                    terrainOrder.Add(terrain);
                    terrainAmounts[terrain] = 0;
                }
                terrainAmounts[terrain] += amount;
                return this;
            }

            /// <summary>This country borders another (both directions).</summary>
            public CountryBuilder Borders(string otherId)
            {
                owner.Border(id, otherId);
                return this;
            }
        }
    }
}
