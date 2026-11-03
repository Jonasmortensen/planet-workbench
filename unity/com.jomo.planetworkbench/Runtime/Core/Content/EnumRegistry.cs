using System;
using System.Collections.Generic;
using Newtonsoft.Json;

namespace Jomo.PlanetWorkbench
{
    /// <summary>One enum from <c>content/enums/*.json</c>.</summary>
    public sealed class EnumDef
    {
        /// <summary>The TypeScript type name, also the class name in <see cref="E"/>.</summary>
        [JsonProperty("type")] public string Type { get; set; }
        /// <summary>A scale: index order is meaningful, low to high unless the comment says otherwise.</summary>
        [JsonProperty("ordered")] public bool Ordered { get; set; }
        /// <summary>A new value can be added from content alone.</summary>
        [JsonProperty("extensible")] public bool Extensible { get; set; }
        [JsonProperty("comment")] public string Comment { get; set; }
        [JsonProperty("values")] public string[] Values { get; set; }
    }

    /// <summary>One enum file: a category of enums.</summary>
    public sealed class EnumsFile
    {
        [JsonProperty("$schema")] public string Schema { get; set; }
        [JsonProperty("title")] public string Title { get; set; }
        [JsonProperty("enums")] public Table<EnumDef> Enums { get; set; }
    }

    /// <summary>
    /// Every enum, by key (<c>"planet_types"</c>, or <c>E.PlanetType.Key</c>).
    /// The generator iterates enum values in this order, so value lists always
    /// come from here, never from code.
    /// </summary>
    public sealed class EnumRegistry
    {
        readonly Table<EnumDef> enums = new Table<EnumDef>();
        readonly Dictionary<string, Dictionary<string, int>> indices = new Dictionary<string, Dictionary<string, int>>();

        public EnumRegistry(IEnumerable<EnumsFile> files)
        {
            foreach (var file in files)
            {
                foreach (var pair in file.Enums)
                {
                    if (enums.ContainsKey(pair.Key)) throw new ContentException($"Enum {pair.Key} is defined twice");
                    enums.Add(pair.Key, pair.Value);
                    var index = new Dictionary<string, int>(StringComparer.Ordinal);
                    for (var i = 0; i < pair.Value.Values.Length; i++)
                    {
                        if (index.ContainsKey(pair.Value.Values[i])) throw new ContentException($"Enum {pair.Key} lists {pair.Value.Values[i]} twice");
                        index[pair.Value.Values[i]] = i;
                    }
                    indices[pair.Key] = index;
                }
            }
        }

        public IReadOnlyTable<EnumDef> All => enums;

        public EnumDef Def(string key) => enums.TryGetValue(key, out var def) ? def : throw new ContentException($"Unknown enum {key}");

        /// <summary>An enum's values, in content order.</summary>
        public IReadOnlyList<string> Values(string key) => Def(key).Values;

        public bool Has(string key, string value) => indices.TryGetValue(key, out var index) && index.ContainsKey(value);

        /// <summary>A value's position in its enum, or -1 (like <c>indexOf</c>).</summary>
        public int IndexOf(string key, string value)
        {
            if (!indices.TryGetValue(key, out var index)) throw new ContentException($"Unknown enum {key}");
            return index.TryGetValue(value, out var i) ? i : -1;
        }

        /// <summary>The value at a position (for scales).</summary>
        public string At(string key, int index) => Def(key).Values[index];
    }
}
