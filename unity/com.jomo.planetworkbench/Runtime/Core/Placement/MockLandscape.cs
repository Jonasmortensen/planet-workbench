using System;
using System.Collections.Generic;
using Jomo.PlanetWorkbench.Generation;

namespace Jomo.PlanetWorkbench
{
    /// <summary>
    /// A stand-in for the placement system (the web tool's src/mock): spreads
    /// country centers over the unit square, with borders from a Gabriel
    /// graph. Deterministic, seeded from the bundle's seed, and gives the
    /// same answer as the web tool for the same seed. A real placement
    /// system replaces it.
    /// </summary>
    public static class MockLandscape
    {
        /// <summary>How many of the planet's biomes one country gets, unless it is the only country.</summary>
        const int MinCountryBiomes = 1, MaxCountryBiomes = 4;
        const int MinCountryTerrains = 1, MaxCountryTerrains = 4;

        /// <summary>Place every country of a world-stage bundle.</summary>
        public static Landscape Place(PlanetBundle world, ContentSet content)
        {
            var g = new Gen(content);
            var p = world.Planet;
            var ids = new List<string>(world.Countries.Keys);
            var rng = new Rng($"{world.Seed}:mock-landscape");

            var centers = MockGeometry.SpreadPoints(rng.Fork("centers"), ids.Count);
            var evenness = p.PoliticalStructure == E.PoliticalStructure.RivalPowers ? 1.6 : p.PoliticalStructure == E.PoliticalStructure.Fragmented ? 0.7 : 1;
            var shares = rng.Fork("shares").Shares(ids.Count, evenness);
            var neighbors = new List<SortedSet<int>>();
            foreach (var _ in ids) neighbors.Add(new SortedSet<int>());
            var edgeRng = rng.Fork("edges");
            foreach (var (a, b) in MockGeometry.GabrielEdges(centers))
            {
                // Seas separate some territories on watery worlds.
                if (edgeRng.Chance(p.WaterCoverage * 0.5)) continue;
                neighbors[a].Add(b);
                neighbors[b].Add(a);
            }

            var landscape = new Landscape();
            for (var i = 0; i < ids.Count; i++)
            {
                var biomes = CountryBiomes(g, world, rng.Fork($"biomes:{ids[i]}"));
                var neighborIds = new List<string>();
                foreach (var j in neighbors[i]) neighborIds.Add(ids[j]);
                landscape.Countries.Add(ids[i], new CountryPlacement
                {
                    AreaShare = shares[i],
                    Center = centers[i],
                    Biomes = biomes,
                    Terrains = CountryTerrains(g, world, biomes, rng.Fork($"terrains:{ids[i]}")),
                    NeighborIds = neighborIds,
                });
            }
            return landscape;
        }

        /// <summary>A subset of the planet's biomes, weighted by planet share; the whole planet for a single country.</summary>
        static List<BiomeShare> CountryBiomes(Gen g, PlanetBundle world, Rng r)
        {
            var p = world.Planet;
            if (p.CountryCount == 1) return p.Biomes.ConvertAll(b => new BiomeShare { Biome = b.Biome, Share = b.Share });
            var hasLand = g.PlanetHasLand(p);
            var pool = new List<WeightedEntry<string>>();
            foreach (var b in p.Biomes)
                if (!hasLand || g.IsSettleableLand(b.Biome)) pool.Add(new WeightedEntry<string>(b.Biome, b.Share));
            var chosen = r.WeightedSample(pool, r.Int(MinCountryBiomes, MaxCountryBiomes));
            var sea = p.Biomes.Find(b => !g.IsSettleableLand(b.Biome) && !chosen.Contains(b.Biome));
            if (hasLand && sea != null && r.Chance(0.2 + 0.6 * p.WaterCoverage)) chosen.Add(sea.Biome);
            var weights = chosen.ConvertAll(b => (p.Biomes.Find(x => x.Biome == b)?.Share ?? 0.1) * r.Float(0.5, 1.5));
            var s = Rng.NormalizeShares(weights);
            var result = new List<BiomeShare>();
            for (var i = 0; i < chosen.Count; i++) result.Add(new BiomeShare { Biome = chosen[i], Share = s[i] });
            Js.Sort(result, (a, b) => b.Share - a.Share);
            return result;
        }

        /// <summary>
        /// Terrains for one country: a few of the planet's landforms for its land,
        /// and the sea terrain under each of its sea biomes. The whole planet for
        /// a single country.
        /// </summary>
        static List<TerrainShare> CountryTerrains(Gen g, PlanetBundle world, List<BiomeShare> biomes, Rng r)
        {
            var p = world.Planet;
            if (p.CountryCount == 1) return p.Terrains.ConvertAll(t => new TerrainShare { Terrain = t.Terrain, Share = t.Share });
            bool IsSea(string biome) => g.C.Biomes.BiomeTable[biome].Water == "sea";
            var chosen = new List<string>();
            if (biomes.Exists(b => !IsSea(b.Biome)))
            {
                var pool = new List<WeightedEntry<string>>();
                foreach (var t in p.Terrains)
                    if (g.C.Terrains.TerrainTable[t.Terrain].Water == "land") pool.Add(new WeightedEntry<string>(t.Terrain, t.Share));
                chosen.AddRange(r.WeightedSample(pool, r.Int(MinCountryTerrains, MaxCountryTerrains)));
            }
            foreach (var b in biomes)
            {
                if (!IsSea(b.Biome)) continue;
                var under = b.Biome == E.Biome.IceSheet ? E.Terrain.IcePack : b.Biome == E.Biome.Ocean ? E.Terrain.OceanBasin : E.Terrain.Shelf;
                if (!chosen.Contains(under) && p.Terrains.Exists(t => t.Terrain == under)) chosen.Add(under);
            }
            var weights = chosen.ConvertAll(t => (p.Terrains.Find(x => x.Terrain == t)?.Share ?? 0.1) * r.Float(0.5, 1.5));
            var s = Rng.NormalizeShares(weights);
            var result = new List<TerrainShare>();
            for (var i = 0; i < chosen.Count; i++) result.Add(new TerrainShare { Terrain = chosen[i], Share = s[i] });
            Js.Sort(result, (a, b) => b.Share - a.Share);
            return result;
        }
    }

    /// <summary>src/mock/geometry.ts</summary>
    static class MockGeometry
    {
        public static double Dist(Point a, Point b) => Js.Hypot(a.X - b.X, a.Y - b.Y);

        /// <summary>
        /// Well-spread points via best-candidate sampling: each new point is the
        /// candidate farthest from all existing points.
        /// </summary>
        public static List<Point> SpreadPoints(Rng rng, int n, Point? center = null, double radius = 0.45, int candidates = 12)
        {
            var c = center ?? new Point(0.5, 0.5);
            var output = new List<Point>();
            Point Sample()
            {
                var a = rng.Float(0, Math.PI * 2);
                var r = radius * Math.Sqrt(rng.Next());
                return new Point(Clamp01(c.X + r * Math.Cos(a)), Clamp01(c.Y + r * Math.Sin(a)));
            }
            double Nearest(Point q)
            {
                var d = double.PositiveInfinity;
                foreach (var o in output) d = Math.Min(d, Dist(o, q));
                return d;
            }
            for (var i = 0; i < n; i++)
            {
                var best = Sample();
                if (output.Count > 0)
                {
                    var bestD = Nearest(best);
                    for (var k = 1; k < candidates; k++)
                    {
                        var cand = Sample();
                        var d = Nearest(cand);
                        if (d > bestD)
                        {
                            best = cand;
                            bestD = d;
                        }
                    }
                }
                output.Add(new Point(Round3(best.X), Round3(best.Y)));
            }
            return output;
        }

        /// <summary>
        /// Gabriel graph edges: i and j are neighbors when no other point lies
        /// inside the circle whose diameter is the segment ij.
        /// </summary>
        public static List<(int, int)> GabrielEdges(List<Point> points)
        {
            var edges = new List<(int, int)>();
            for (var i = 0; i < points.Count; i++)
            {
                for (var j = i + 1; j < points.Count; j++)
                {
                    var mid = new Point((points[i].X + points[j].X) / 2, (points[i].Y + points[j].Y) / 2);
                    var r = Dist(points[i], points[j]) / 2;
                    var blocked = false;
                    for (var k = 0; k < points.Count && !blocked; k++)
                        if (k != i && k != j && Dist(points[k], mid) < r) blocked = true;
                    if (!blocked) edges.Add((i, j));
                }
            }
            return edges;
        }

        static double Clamp01(double x) => Math.Min(0.99, Math.Max(0.01, x));

        static double Round3(double x) => Js.Round(x * 1000) / 1000;
    }
}
