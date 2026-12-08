using System.Linq;
using NUnit.Framework;

namespace Jomo.PlanetWorkbench.Tests
{
    public class LandscapeTests
    {
        static PlanetGenerator generator;
        static PlanetGenerator Generator => generator ?? (generator = new PlanetGenerator(Fixtures.Content));

        /// <summary>A world with several countries and at least two biomes.</summary>
        static PlanetBundle World()
        {
            for (var i = 0; ; i++)
            {
                var world = Generator.GenerateWorld($"landscape-{i}");
                if (world.Countries.Count >= 3 && world.Planet.Biomes.Count >= 2) return world;
            }
        }

        /// <summary>A planet terrain that can meet its largest biome.</summary>
        static string Ground(PlanetBundle world)
        {
            var sea = Fixtures.Content.Biomes.BiomeTable[world.Planet.Biomes[0].Biome].Water == "sea";
            return world.Planet.Terrains.First(t => (Fixtures.Content.Terrains.TerrainTable[t.Terrain].Water == "sea") == sea).Terrain;
        }

        static LandscapeBuilder FullBuilder(PlanetBundle world)
        {
            var b = new LandscapeBuilder(world, Fixtures.Content);
            var biomes = world.Planet.Biomes;
            var i = 0;
            foreach (var id in world.Countries.Keys)
            {
                b.Country(id).Area(100 + 50 * i).Center(0.1 + 0.05 * i, 0.5)
                    .Biome(biomes[0].Biome, 30 + i).Biome(biomes[1].Biome, 10).Terrain(Ground(world), 5);
                i++;
            }
            return b;
        }

        [Test]
        public void BuilderNormalizesAndMirrors()
        {
            var world = World();
            var ids = world.Countries.Keys.ToList();
            var b = FullBuilder(world);
            b.Border(ids[0], ids[1]);
            b.Country(ids[2]).Borders(ids[0]).Biome(world.Planet.Biomes[0].Biome, 5);   // amounts add up
            var landscape = b.Build();

            Assert.AreEqual(1, landscape.Countries.Sum(c => c.Value.AreaShare), 1e-9);
            foreach (var c in landscape.Countries)
            {
                Assert.AreEqual(1, c.Value.Biomes.Sum(x => x.Share), 1e-9, c.Key);
                Assert.GreaterOrEqual(c.Value.Biomes[0].Share, c.Value.Biomes[1].Share, c.Key);
            }
            Assert.AreEqual(new[] { ids[1], ids[2] }, landscape.Countries[ids[0]].NeighborIds.ToArray());
            Assert.AreEqual(new[] { ids[0] }, landscape.Countries[ids[1]].NeighborIds.ToArray());
            Assert.AreEqual(new[] { ids[0] }, landscape.Countries[ids[2]].NeighborIds.ToArray());
            Assert.IsEmpty(landscape.Problems(world, Fixtures.Content));
            Assert.DoesNotThrow(() => Generator.GenerateSettlements(world, landscape));
        }

        [Test]
        public void BuilderReportsEveryProblem()
        {
            var world = World();
            var ids = world.Countries.Keys.ToList();
            var b = new LandscapeBuilder(world, Fixtures.Content);
            b.Country(ids[0]).Area(10).Center(2, 0.5).Biome("not_a_biome", 1).Terrain("not_a_terrain", 1);
            b.Country(ids[1]).Biome(world.Planet.Biomes[0].Biome, 1);
            b.Country("country_99").Area(1).Center(0.5, 0.5).Biome(world.Planet.Biomes[0].Biome, 1);
            b.Border(ids[0], "nowhere");
            var e = Assert.Throws<PlacementException>(() => b.Build());
            var problems = string.Join("\n", e.Problems);
            StringAssert.Contains($"{ids[0]} has its center outside the planet surface", problems);
            StringAssert.Contains($"{ids[0]} has biome not_a_biome", problems);
            StringAssert.Contains($"{ids[0]} has terrain not_a_terrain", problems);
            StringAssert.Contains($"{ids[1]} has no terrains", problems);
            StringAssert.Contains($"{ids[0]} borders unknown country nowhere", problems);
            StringAssert.Contains($"{ids[1]} has no area", problems);
            StringAssert.Contains($"{ids[1]} has no center", problems);
            StringAssert.Contains($"{ids[2]} is missing", problems);
            StringAssert.Contains("country_99 is not a country of this planet", problems);
        }

        [Test]
        public void RawLandscapeIsCheckedToo()
        {
            var world = World();
            var landscape = FullBuilder(world).Build();
            landscape.Countries.Remove(world.Countries.Keys[0]);
            var e = Assert.Throws<PlacementException>(() => Generator.GenerateSettlements(world, landscape));
            StringAssert.Contains($"{world.Countries.Keys[0]} is missing", e.Message);
        }

        [Test]
        public void RoundTripsThroughJson()
        {
            var world = World();
            var landscape = MockLandscape.Place(world, Fixtures.Content);
            Assert.AreEqual(landscape.ToJson(), Landscape.FromJson(landscape.ToJson()).ToJson());
        }
    }
}
