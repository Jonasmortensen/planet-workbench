using System.Collections.Generic;
using System.Linq;
using Newtonsoft.Json;
using Newtonsoft.Json.Linq;

namespace Jomo.PlanetWorkbench.Tests
{
    /// <summary>
    /// Compares JSON from the TypeScript generator with JSON from the port.
    /// Numbers compare by value (5000 equals 5000.0); objects by their key
    /// sets, ignoring order. Reports the first difference with its path.
    /// </summary>
    static class JsonDiff
    {
        static readonly JsonSerializer Serializer = JsonSerializer.Create(new JsonSerializerSettings
        {
            DateParseHandling = DateParseHandling.None,
            FloatParseHandling = FloatParseHandling.Double,
        });

        public static JToken ToJson(object value) => value == null ? JValue.CreateNull() : JToken.FromObject(value, Serializer);

        /// <summary>The first difference, or null when equal.</summary>
        public static string First(JToken expected, JToken actual, string path = "$")
        {
            if (IsNumber(expected) && IsNumber(actual))
                return (double)expected == (double)actual ? null : $"{path}: expected {Show(expected)}, got {Show(actual)}";
            if (expected.Type != actual.Type) return $"{path}: expected {Show(expected)}, got {Show(actual)}";
            switch (expected)
            {
                case JObject eo:
                {
                    var ao = (JObject)actual;
                    var missing = eo.Properties().Select(p => p.Name).Where(n => ao.Property(n) == null).ToList();
                    if (missing.Count > 0) return $"{path}: missing {string.Join(", ", missing)}";
                    var extra = ao.Properties().Select(p => p.Name).Where(n => eo.Property(n) == null).ToList();
                    if (extra.Count > 0) return $"{path}: unexpected {string.Join(", ", extra)}";
                    foreach (var p in eo.Properties())
                    {
                        var d = First(p.Value, ao[p.Name], $"{path}.{p.Name}");
                        if (d != null) return d;
                    }
                    return null;
                }
                case JArray ea:
                {
                    var aa = (JArray)actual;
                    for (var i = 0; i < System.Math.Min(ea.Count, aa.Count); i++)
                    {
                        var d = First(ea[i], aa[i], $"{path}[{i}]");
                        if (d != null) return d;
                    }
                    return ea.Count == aa.Count ? null : $"{path}: expected {ea.Count} items, got {aa.Count}";
                }
                default:
                    return JToken.DeepEquals(expected, actual) ? null : $"{path}: expected {Show(expected)}, got {Show(actual)}";
            }
        }

        static bool IsNumber(JToken t) => t.Type == JTokenType.Integer || t.Type == JTokenType.Float;

        static string Show(JToken t)
        {
            var s = t.ToString(Formatting.None);
            return s.Length > 120 ? s.Substring(0, 120) + "..." : s;
        }

        /// <summary>Differences across many cases, one line each, at most <paramref name="limit"/>.</summary>
        public static string Summarize(IList<string> failures, int total, int limit = 8) =>
            $"{failures.Count} of {total} differ:\n" + string.Join("\n", failures.Take(limit));
    }
}
