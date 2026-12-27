// The models the nature scene scatters (Scatter.cs), chosen by the build
// (WindshieldBuild.cs): from the low-poly pack where it was imported, else made up
// (LowPoly.cs).
using System;
using UnityEngine;

public class ScatterSet : ScriptableObject
{
    [Serializable]
    public class Kind
    {
        public string name;
        public Mesh mesh;
        public Material[] materials; // one a submesh
        public float minHeight;
        public float maxHeight;
        public float weight; // its share of the triangles
        public bool isTree;
    }

    public Kind[] kinds;
    public string source = "procedural"; // or "pack"
    // Rocks alone since 27 Dec 2026 (50,000 with the woods before).
    public int targetTriangles = 12000;
}
