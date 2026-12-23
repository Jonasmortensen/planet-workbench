using System.Collections.Generic;
using Newtonsoft.Json.Linq;
using NUnit.Framework;

namespace Jomo.PlanetWorkbench.Tests
{
    /// <summary>The world and settlements stages, and the mock landscape, against the TypeScript output.</summary>
    public class CountryParityTests
    {
        static PlanetGenerator generator;
        static PlanetGenerator Generator => generator ?? (generator = new PlanetGenerator(Fixtures.Content));

        static readonly string[] Parts = { "planet", "countries", "species", "languages", "religions" };

        static JObject Parts_(PlanetBundle b) => (JObject)JsonDiff.ToJson(new Dictionary<string, object>
        {
            ["planet"] = b.Planet, ["countries"] = b.Countries, ["species"] = b.Species, ["languages"] = b.Languages, ["religions"] = b.Religions,
        });

        static readonly string[] SettledParts = { "planet", "countries", "settlements", "species", "languages", "religions", "pois" };

        static JObject SettledParts_(PlanetBundle b) => (JObject)JsonDiff.ToJson(new Dictionary<string, object>
        {
            ["planet"] = b.Planet, ["countries"] = b.Countries, ["settlements"] = b.Settlements,
            ["species"] = b.Species, ["languages"] = b.Languages, ["religions"] = b.Religions, ["pois"] = b.Pois,
        });

        static void Expect(System.Func<JObject, PlanetBundle, (JToken expected, JToken actual)> pick)
        {
            var failures = new List<string>();
            foreach (var fixture in PlanetParityTests.Bundles)
            {
                var seed = (string)fixture["seed"];
                var world = Generator.GenerateWorld(seed);
                var (expected, actual) = pick(fixture, world);
                var diff = JsonDiff.First(expected, actual);
                if (diff != null) failures.Add($"\"{seed}\": {diff}");
            }
            if (failures.Count > 0) Assert.Fail(JsonDiff.Summarize(failures, PlanetParityTests.Bundles.Count));
        }

        [Test]
        public void WorldStage()
        {
            Expect((fixture, world) =>
            {
                var expected = new JObject();
                foreach (var part in Parts) expected[part] = fixture["world"][part];
                return (expected, Parts_(world));
            });
        }

        [Test]
        public void MockLandscape()
        {
            Expect((fixture, world) => (fixture["landscape"], JsonDiff.ToJson(PlanetWorkbench.MockLandscape.Place(world, Fixtures.Content))));
        }

        [Test]
        public void SettlementsStage()
        {
            Expect((fixture, world) =>
            {
                var landscape = Landscape.FromJson(fixture["landscape"].ToString());
                var settled = Generator.GenerateSettlements(world, landscape);
                var expected = new JObject();
                foreach (var part in SettledParts) expected[part] = fixture["settlements"][part];
                return (expected, SettledParts_(settled));
            });
        }

        [Test]
        public void SettlementsStageLeavesTheWorldBundleAlone()
        {
            var world = Generator.GenerateWorld("alpha");
            var before = world.ToJson();
            var settled = Generator.GenerateSettlements(world, PlanetWorkbench.MockLandscape.Place(world, Fixtures.Content));
            Assert.AreEqual(before, world.ToJson());
            Assert.AreEqual(GenerationStage.Settlements, settled.Stage);
            Assert.Throws<System.ArgumentException>(() => Generator.GenerateSettlements(settled, new Landscape()));
        }
    }
}
