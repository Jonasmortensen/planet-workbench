using System.Collections.Generic;
using System.Linq;
using Newtonsoft.Json.Linq;
using NUnit.Framework;

namespace Jomo.PlanetWorkbench.Tests
{
    /// <summary>Replays the TypeScript Rng calls recorded in Fixtures~/rng.json and expects the same results.</summary>
    public class RngTests
    {
        static JObject fixture;
        static JObject Fixture => fixture ?? (fixture = Fixtures.Load("rng.json"));

        [Test]
        public void HashesMatch()
        {
            foreach (var c in Fixture["hashes"])
            {
                var input = (string)c["input"];
                Assert.AreEqual(c["cyrb128"].ToObject<uint[]>(), Hash.Cyrb128(input), input);
                Assert.AreEqual((string)c["hashHex"], Hash.HashHex(input), input);
                Assert.AreEqual((string)c["deriveSeed"], Hash.DeriveSeed(input, "key"), input);
            }
        }

        [Test]
        public void NormalizeSharesMatches()
        {
            foreach (var c in Fixture["normalizeShares"])
            {
                var result = Rng.NormalizeShares(c["weights"].ToObject<double[]>(), (double)c["total"]);
                Assert.AreEqual(c["result"].ToObject<double[]>(), result, c.ToString());
            }
        }

        [Test]
        public void StreamsMatch()
        {
            foreach (var stream in Fixture["streams"])
            {
                var seed = (string)stream["seed"];
                var rng = new Rng(seed);
                var step = 0;
                foreach (var op in stream["ops"])
                {
                    var name = (string)op["op"];
                    var expected = op["result"];
                    var actual = Run(rng, name, (JArray)op["args"]);
                    Assert.IsTrue(JToken.DeepEquals(expected, actual), $"seed \"{seed}\", call {step} ({name}): expected {expected.ToString(Newtonsoft.Json.Formatting.None)}, got {actual.ToString(Newtonsoft.Json.Formatting.None)}");
                    step++;
                }
            }
        }

        static List<WeightedEntry<string>> Entries(JToken args) =>
            args.Select(e => new WeightedEntry<string>((string)e[0], (double)e[1])).ToList();

        static JToken Run(Rng r, string op, JArray args)
        {
            switch (op)
            {
                case "next": return r.Next();
                case "float": return r.Float((double)args[0], (double)args[1]);
                case "int": return r.Int((int)args[0], (int)args[1]);
                case "chance": return r.Chance((double)args[0]);
                case "pick": return r.Pick(args[0].ToObject<string[]>());
                case "weighted": return r.Weighted(Entries(args[0]));
                case "shuffle": return JArray.FromObject(r.Shuffle(args[0].ToObject<int[]>()));
                case "sample": return JArray.FromObject(r.Sample(args[0].ToObject<int[]>(), (int)args[1]));
                case "weightedSample": return JArray.FromObject(r.WeightedSample(Entries(args[0]), (int)args[1]));
                case "normal": return r.Normal((double)args[0], (double)args[1]);
                case "normalClamped": return r.NormalClamped((double)args[0], (double)args[1], (double)args[2], (double)args[3]);
                case "shares": return JArray.FromObject(r.Shares((int)args[0], (double)args[1]));
                case "childSeed": return r.ChildSeed((string)args[0]);
                case "fork":
                    var f = r.Fork((string)args[0]);
                    return new JObject { ["seed"] = f.Seed, ["next"] = new JArray(f.Next(), f.Next(), f.Next()) };
                default: throw new AssertionException($"Unknown op {op}");
            }
        }
    }
}
