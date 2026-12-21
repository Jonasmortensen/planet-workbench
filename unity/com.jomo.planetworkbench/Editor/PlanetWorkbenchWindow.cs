using System;
using UnityEditor;
using UnityEngine;

namespace Jomo.PlanetWorkbench.Editor
{
    /// <summary>Window > Planet Workbench: generate a planet from a seed and read the bundle.</summary>
    sealed class PlanetWorkbenchWindow : EditorWindow
    {
        [SerializeField] string seed = "alpha";
        [SerializeField] Vector2 scroll;
        string summary = "";
        string json = "";
        string error = "";

        [MenuItem("Window/Planet Workbench")]
        static void Open() => GetWindow<PlanetWorkbenchWindow>("Planet Workbench");

        void OnGUI()
        {
            using (new EditorGUILayout.HorizontalScope())
            {
                seed = EditorGUILayout.TextField("Seed", seed);
                if (GUILayout.Button("Generate", GUILayout.Width(80))) Generate();
                if (GUILayout.Button("Random", GUILayout.Width(70)))
                {
                    seed = Guid.NewGuid().ToString("N").Substring(0, 8);
                    Generate();
                }
            }
            if (GUILayout.Button("Reload content")) BuiltInContent.Reload();

            if (error.Length > 0) EditorGUILayout.HelpBox(error, MessageType.Error);
            if (summary.Length > 0) EditorGUILayout.HelpBox(summary, MessageType.None);
            scroll = EditorGUILayout.BeginScrollView(scroll);
            EditorGUILayout.TextArea(json, GUILayout.ExpandHeight(true));
            EditorGUILayout.EndScrollView();
        }

        void Generate()
        {
            try
            {
                var content = BuiltInContent.Load();
                var generator = new PlanetGenerator(content);
                var world = generator.GenerateWorld(seed);
                // The mock stands in for a real placement system.
                var settled = generator.GenerateSettlements(world, MockLandscape.Place(world, content));
                var p = settled.Planet;
                var lines = new System.Text.StringBuilder();
                lines.AppendLine($"{p.Name} ({p.StarSystem} system): {p.SizeClass} {Words(p.PlanetType)}, {p.Biomes.Count} biomes, " +
                                 $"{p.Population:N0} people, {Words(p.TechLevel)}, {Words(p.PoliticalStructure)}");
                foreach (var pair in settled.Countries)
                {
                    var c = pair.Value;
                    lines.AppendLine($"  {c.Name}: {Words(c.GovernmentType)}, {c.AreaShare:P0} of the surface, {c.Population:N0} people");
                    foreach (var s in settled.Settlements)
                    {
                        if (s.Value.CountryId != c.Id) continue;
                        lines.AppendLine($"    {s.Value.Name} \"{s.Value.Nickname}\": {Words(s.Value.SettlementType)}, {s.Value.Population:N0}");
                    }
                }
                summary = lines.ToString().TrimEnd();
                json = settled.ToJson(indented: true);
                error = "";
            }
            catch (Exception e)
            {
                error = e.Message;
                summary = json = "";
            }
        }

        static string Words(string enumValue) => enumValue.Replace('_', ' ');
    }
}
