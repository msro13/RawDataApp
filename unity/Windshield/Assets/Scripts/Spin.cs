// Turns its object about its own up, as an approach radar's antenna turns
// (once every 4 s, as the Three.js view's).
using UnityEngine;

public class Spin : MonoBehaviour
{
    public float degreesPerSecond = 90f;

    void Update() => transform.Rotate(0f, degreesPerSecond * Time.deltaTime, 0f, Space.Self);
}
