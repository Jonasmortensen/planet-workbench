using System.IO;
using System.Runtime.CompilerServices;
using Newtonsoft.Json.Linq;

namespace Jomo.PlanetWorkbench.Tests
{
    /// <summary>
    /// Paths into the package: from the Package Manager in Unity, from this
    /// source file's location in the dotnet test project. Fixtures come from
    /// the web tool: <c>npm run unity:fixtures</c>.
    /// </summary>
    static class Fixtures
    {
#if UNITY_EDITOR
        public static readonly string PackageDir = UnityEditor.PackageManager.PackageInfo.FindForAssembly(typeof(Fixtures).Assembly).resolvedPath;
#else
        public static readonly string PackageDir = Path.GetFullPath(Path.Combine(Here(), "..", ".."));

        static string Here([CallerFilePath] string path = "") => Path.GetDirectoryName(path);
#endif
        public static readonly string ContentDir = Path.Combine(PackageDir, "Runtime", "Resources", "PlanetWorkbench", "Content");
        public static readonly string FixturesDir = Path.Combine(PackageDir, "Tests", "Fixtures~");

        public static JObject Load(string name) => JObject.Parse(File.ReadAllText(Path.Combine(FixturesDir, name)));

        static ContentSet content;
        public static ContentSet Content => content ?? (content = ContentSet.FromDirectory(ContentDir));
    }
}
