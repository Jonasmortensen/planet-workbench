using System.Collections.Generic;
using System.IO;
using Newtonsoft.Json.Linq;
using NUnit.Framework;

namespace Jomo.PlanetWorkbench.Tests
{
    /// <summary>
    /// The planet step against the TypeScript output, for the bundle seeds and
    /// 300 planet-only seeds. GenerateWorld also runs the countries step, which
    /// leaves the planet and species alone and only appends languages and faiths.
    /// </summary>
    public class PlanetParityTests
    {
        static List<JObject> bundles;
        static List<JObject> planets;

        /// <summary>The bundle fixtures: per seed, the output of each stage.</summary>
        public static List<JObject> Bundles
        {
            get
            {
                if (bundles != null) return bundles;
                bundles = new List<JObject>();
                var count = ((JArray)Fixtures.Load("index.json")["bundle_seeds"]).Count;
                for (var i = 0; i < count; i++) bundles.Add(Fixtures.Load(Path.Combine("bundles", $"{i}.json")));
                return bundles;
            }
        }

        /// <summary>Per seed, what the planet step alone produces: seed, planet, species, languages, religions.</summary>
        static List<JObject> Planets
        {
            get
            {
                if (planets != null) return planets;
                planets = new List<JObject>();
                foreach (var b in Bundles)
                {
                    var stage = (JObject)b["planet_stage"].DeepClone();
                    stage["seed"] = b["seed"];
                    planets.Add(stage);
                }
                var all = JArray.Parse(File.ReadAllText(Path.Combine(Fixtures.FixturesDir, "planets.json")));
                foreach (var p in all) planets.Add((JObject)p);
                return planets;
            }
        }

        static PlanetGenerator generator;
        static PlanetGenerator Generator => generator ?? (generator = new PlanetGenerator(Fixtures.Content));

        static void Expect(string part)
        {
            var failures = new List<string>();
            foreach (var fixture in Planets)
            {
                var seed = (string)fixture["seed"];
                var world = Generator.GenerateWorld(seed);
                var actual = JsonDiff.ToJson(new Dictionary<string, object>
                {
                    ["planet"] = world.Planet, ["species"] = world.Species, ["languages"] = world.Languages, ["religions"] = world.Religions,
                })[part];
                // The countries step adds dialects and local faiths after the planet step's own.
                if (part == "languages" || part == "religions") actual = Leading((JObject)actual, ((JObject)fixture[part]).Count);
                var diff = JsonDiff.First(fixture[part], actual, part);
                if (diff != null) failures.Add($"\"{seed}\": {diff}");
            }
            if (failures.Count > 0) Assert.Fail(JsonDiff.Summarize(failures, Planets.Count));
        }

        static JObject Leading(JObject o, int n)
        {
            var output = new JObject();
            foreach (var p in o.Properties())
            {
                if (output.Count == n) break;
                output.Add(p.Name, p.Value);
            }
            return output;
        }

        [Test] public void Planet() => Expect("planet");
        [Test] public void Species() => Expect("species");
        [Test] public void Languages() => Expect("languages");
        [Test] public void Religions() => Expect("religions");

        [Test]
        public void SameSeedSameBundle()
        {
            var a = Generator.GenerateWorld("alpha").ToJson();
            Assert.AreEqual(a, Generator.GenerateWorld("alpha").ToJson());
            Assert.AreEqual(a, PlanetBundle.FromJson(a).ToJson());
        }
    }
}
