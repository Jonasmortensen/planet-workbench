using System;
using System.Collections;
using System.Collections.Generic;

namespace Jomo.PlanetWorkbench
{
    public interface IReadOnlyTable<T> : IEnumerable<KeyValuePair<string, T>>
    {
        int Count { get; }
        IReadOnlyList<string> Keys { get; }
        T this[string key] { get; }
        bool ContainsKey(string key);
        bool TryGetValue(string key, out T value);
    }

    /// <summary>
    /// A JSON object keyed by strings, iterated in JavaScript's order: array
    /// index keys ("1", "2") first in numeric order, then the other keys in
    /// insertion order. Content is read in that order by the TypeScript
    /// generator, so the port must iterate tables the same way.
    /// </summary>
    public sealed class Table<T> : IDictionary<string, T>, IReadOnlyTable<T>
    {
        readonly List<string> keys = new List<string>();
        readonly Dictionary<string, T> map = new Dictionary<string, T>(StringComparer.Ordinal);
        int indexKeys;

        public int Count => keys.Count;
        public IReadOnlyList<string> Keys => keys;
        public bool IsReadOnly => false;

        public T this[string key]
        {
            get
            {
                if (map.TryGetValue(key, out var value)) return value;
                throw new KeyNotFoundException($"No entry \"{key}\"");
            }
            set
            {
                if (map.ContainsKey(key)) map[key] = value;
                else Add(key, value);
            }
        }

        public void Add(string key, T value)
        {
            if (map.ContainsKey(key)) throw new ArgumentException($"Duplicate key \"{key}\"");
            map.Add(key, value);
            if (Js.IsArrayIndex(key, out var index))
            {
                var at = 0;
                while (at < indexKeys && uint.Parse(keys[at]) < index) at++;
                keys.Insert(at, key);
                indexKeys++;
            }
            else keys.Add(key);
        }

        public bool Remove(string key)
        {
            if (!map.Remove(key)) return false;
            if (keys.IndexOf(key) < indexKeys) indexKeys--;
            keys.Remove(key);
            return true;
        }

        public bool ContainsKey(string key) => map.ContainsKey(key);
        public bool TryGetValue(string key, out T value) => map.TryGetValue(key, out value);

        public void Clear()
        {
            keys.Clear();
            map.Clear();
            indexKeys = 0;
        }

        public IEnumerator<KeyValuePair<string, T>> GetEnumerator()
        {
            foreach (var k in keys) yield return new KeyValuePair<string, T>(k, map[k]);
        }

        IEnumerator IEnumerable.GetEnumerator() => GetEnumerator();

        ICollection<string> IDictionary<string, T>.Keys => keys;
        ICollection<T> IDictionary<string, T>.Values
        {
            get
            {
                var values = new List<T>(keys.Count);
                foreach (var k in keys) values.Add(map[k]);
                return values;
            }
        }

        void ICollection<KeyValuePair<string, T>>.Add(KeyValuePair<string, T> item) => Add(item.Key, item.Value);
        bool ICollection<KeyValuePair<string, T>>.Contains(KeyValuePair<string, T> item) =>
            map.TryGetValue(item.Key, out var v) && EqualityComparer<T>.Default.Equals(v, item.Value);
        bool ICollection<KeyValuePair<string, T>>.Remove(KeyValuePair<string, T> item) =>
            ((ICollection<KeyValuePair<string, T>>)this).Contains(item) && Remove(item.Key);

        void ICollection<KeyValuePair<string, T>>.CopyTo(KeyValuePair<string, T>[] array, int arrayIndex)
        {
            foreach (var pair in this) array[arrayIndex++] = pair;
        }
    }

    public static class TableExtensions
    {
        /// <summary>The value for a key, or a fallback when it is missing (0 for weights, 1 for multipliers).</summary>
        public static double GetOr(this IReadOnlyTable<double> table, string key, double fallback) =>
            table != null && table.TryGetValue(key, out var v) ? v : fallback;

        /// <summary>
        /// The entry for every key, in the given order (usually an enum's
        /// values). Throws when the table lacks one, as a table keyed by a full
        /// enum must have them all.
        /// </summary>
        public static T Require<T>(this IReadOnlyTable<T> table, string key, string tableName)
        {
            if (table.TryGetValue(key, out var v)) return v;
            throw new KeyNotFoundException($"{tableName} has no entry \"{key}\"");
        }
    }
}
