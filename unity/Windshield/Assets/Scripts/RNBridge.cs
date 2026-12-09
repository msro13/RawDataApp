// Messages to the app (React Native) through @dolami-inc/react-native-expo-unity's
// NativeCallProxy (Assets/Plugins/iOS). In the editor they go to the log.
using System.Runtime.InteropServices;
using UnityEngine;

public static class RNBridge
{
#if UNITY_IOS && !UNITY_EDITOR
    [DllImport("__Internal")]
    private static extern void sendMessageToMobileApp(string message);
#endif

    public static void Send(string message)
    {
#if UNITY_IOS && !UNITY_EDITOR
        sendMessageToMobileApp(message);
#else
        Debug.Log("[RNBridge] " + message);
#endif
    }
}
