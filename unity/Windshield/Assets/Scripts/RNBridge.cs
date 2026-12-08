// Messages to the app (React Native) through @dolami-inc/react-native-expo-unity's
// NativeCallProxy (Assets/Plugins/iOS), and the process's memory as iOS counts
// it (FtbProbe.mm). In the editor both do nothing.
using System.Runtime.InteropServices;
using UnityEngine;

public static class RNBridge
{
#if UNITY_IOS && !UNITY_EDITOR
    [DllImport("__Internal")]
    private static extern void sendMessageToMobileApp(string message);

    [DllImport("__Internal")]
    private static extern double FtbFootprintMB();
#endif

    public static void Send(string message)
    {
#if UNITY_IOS && !UNITY_EDITOR
        sendMessageToMobileApp(message);
#else
        Debug.Log("[RNBridge] " + message);
#endif
    }

    // The app's physical footprint, MB (-1 where it cannot be read).
    public static double FootprintMB()
    {
#if UNITY_IOS && !UNITY_EDITOR
        return FtbFootprintMB();
#else
        return -1;
#endif
    }
}
