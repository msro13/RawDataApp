// From @dolami-inc/react-native-expo-unity 0.5.15 (plugin/NativeCallProxy.h), MIT License,
// Copyright (c) 2026 Fahrezi. The bridge needs it inside UnityFramework,
// its header public (WindshieldBuild.cs sets that on the Xcode export).
#import <Foundation/Foundation.h>

@protocol NativeCallsProtocol
@required

- (void) sendMessageToMobileApp:(NSString*)message;

@end

__attribute__ ((visibility("default")))
@interface FrameworkLibAPI : NSObject

+(void) registerAPIforNativeCalls:(id<NativeCallsProtocol>) aApi;

@end
