// From @dolami-inc/react-native-expo-unity 0.5.15 (plugin/NativeCallProxy.mm), MIT License,
// Copyright (c) 2026 Fahrezi. The bridge needs it inside UnityFramework,
// its header public (WindshieldBuild.cs sets that on the Xcode export).
#import <Foundation/Foundation.h>
#import "NativeCallProxy.h"

@implementation FrameworkLibAPI

id<NativeCallsProtocol> api = NULL;
+(void) registerAPIforNativeCalls:(id<NativeCallsProtocol>) aApi
{
    api = aApi;
}

@end

extern "C"
{
    void sendMessageToMobileApp(const char* message)
    {
        return [api sendMessageToMobileApp:[NSString stringWithUTF8String:message]];
    }
}
