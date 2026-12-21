using UnityEngine;

namespace Jomo.PlanetWorkbench
{
    /// <summary>
    /// The content that ships with the package, under
    /// Resources/PlanetWorkbench/Content (a copy of the web tool's content/,
    /// kept in step by <c>npm run unity:sync</c>).
    /// </summary>
    public static class BuiltInContent
    {
        public const string ResourcesRoot = "PlanetWorkbench/Content";

        static ContentSet cached;

        /// <summary>The built-in content, loaded once.</summary>
        public static ContentSet Load() => cached ?? (cached = ContentSet.Load(Read));

        /// <summary>Forget the loaded content, so the next <see cref="Load"/> reads it again.</summary>
        public static void Reload() => cached = null;

        static string Read(string path)
        {
            // Resources paths drop the extension.
            var name = path.EndsWith(".json") ? path.Substring(0, path.Length - 5) : path;
            var asset = Resources.Load<TextAsset>($"{ResourcesRoot}/{name}");
            if (asset == null) return null;
            var text = asset.text;
            Resources.UnloadAsset(asset);
            return text;
        }
    }
}
