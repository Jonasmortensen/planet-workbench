using System;
using Newtonsoft.Json;

namespace Jomo.PlanetWorkbench
{
    /// <summary>A <c>[min, max]</c> range from content. Count ranges include both ends.</summary>
    [JsonConverter(typeof(MinMaxConverter))]
    public sealed class MinMax
    {
        public double Min { get; }
        public double Max { get; }

        public MinMax(double min, double max)
        {
            Min = min;
            Max = max;
        }

        public int IntMin => (int)Min;
        public int IntMax => (int)Max;

        public override string ToString() => $"[{Min}, {Max}]";
    }

    sealed class MinMaxConverter : JsonConverter
    {
        public override bool CanConvert(Type objectType) => objectType == typeof(MinMax);

        public override object ReadJson(JsonReader reader, Type objectType, object existingValue, JsonSerializer serializer)
        {
            if (reader.TokenType == JsonToken.Null) return null;
            var values = serializer.Deserialize<double[]>(reader);
            if (values == null || values.Length != 2) throw new JsonSerializationException($"Expected a [min, max] range at {reader.Path}");
            return new MinMax(values[0], values[1]);
        }

        public override void WriteJson(JsonWriter writer, object value, JsonSerializer serializer)
        {
            var range = (MinMax)value;
            writer.WriteStartArray();
            writer.WriteValue(range.Min);
            writer.WriteValue(range.Max);
            writer.WriteEndArray();
        }
    }
}
