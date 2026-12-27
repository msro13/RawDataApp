// Writes the replay's clip (Scripts/ReplayClip.cs) as an H.264 film: each
// picture the right way up, shaded at its head and foot, the words over it.
// Called on Unity's main thread throughout.
#import <AVFoundation/AVFoundation.h>
#import <CoreMedia/CoreMedia.h>
#import <CoreVideo/CoreVideo.h>
#import <UIKit/UIKit.h>

extern "C" void sendMessageToMobileApp(const char* message);

@interface WSClip : NSObject
@property (nonatomic, strong) AVAssetWriter *writer;
@property (nonatomic, strong) AVAssetWriterInput *input;
@property (nonatomic, strong) AVAssetWriterInputPixelBufferAdaptor *adaptor;
@property (nonatomic, copy) NSString *title;
@property (nonatomic, copy) NSString *footer;
@property (nonatomic) int width;
@property (nonatomic) int height;
@property (nonatomic) int frames;
@property (nonatomic) CMTime last;
@end

@implementation WSClip
@end

static WSClip *clip = nil;

static NSString *Text(const char *s) { return s ? [NSString stringWithUTF8String:s] : @""; }

static void Tell(NSString *path)
{
    NSDictionary *said = path ? @{ @"event": @"clip", @"path": path } : @{ @"event": @"clip" };
    NSData *json = [NSJSONSerialization dataWithJSONObject:said options:0 error:nil];
    NSString *message = [[NSString alloc] initWithData:json encoding:NSUTF8StringEncoding];
    sendMessageToMobileApp(message.UTF8String);
}

// A line centred on the picture, made smaller where it would not fit.
static void Line(NSString *text, CGFloat y, CGFloat size, UIFontWeight weight, bool figures, UIColor *colour)
{
    if (text.length == 0) return;
    CGFloat most = clip.width * 0.9;
    for (;; size *= 0.94) {
        UIFont *font = figures ? [UIFont monospacedDigitSystemFontOfSize:size weight:weight] : [UIFont systemFontOfSize:size weight:weight];
        NSDictionary *look = @{ NSFontAttributeName: font, NSForegroundColorAttributeName: colour };
        CGSize s = [text sizeWithAttributes:look];
        if (s.width > most && size > 12) continue;
        [text drawAtPoint:CGPointMake((clip.width - s.width) / 2, y - font.ascender) withAttributes:look];
        return;
    }
}

static void Shade(CGContextRef c)
{
    CGColorSpaceRef rgb = CGColorSpaceCreateDeviceRGB();
    const CGFloat colours[] = { 0, 0, 0, 0.6,  0, 0, 0, 0,  0, 0, 0, 0,  0, 0, 0, 0.93 };
    const CGFloat places[] = { 0, 0.32, 0.62, 1 };
    CGGradientRef g = CGGradientCreateWithColorComponents(rgb, colours, places, 4);
    CGContextDrawLinearGradient(c, g, CGPointZero, CGPointMake(0, clip.height), 0);
    CGGradientRelease(g);
    CGColorSpaceRelease(rgb);
}

extern "C"
{
    bool wsClipBegin(const char *path, int width, int height, const char *title, const char *footer)
    {
        NSURL *url = [NSURL fileURLWithPath:Text(path)];
        [[NSFileManager defaultManager] removeItemAtURL:url error:nil];
        NSError *error = nil;
        AVAssetWriter *writer = [[AVAssetWriter alloc] initWithURL:url fileType:AVFileTypeMPEG4 error:&error];
        if (!writer) { NSLog(@"[ReplayClip] %@", error); return false; }
        writer.shouldOptimizeForNetworkUse = YES;
        AVAssetWriterInput *input = [[AVAssetWriterInput alloc] initWithMediaType:AVMediaTypeVideo outputSettings:@{
            AVVideoCodecKey: AVVideoCodecTypeH264,
            AVVideoWidthKey: @(width),
            AVVideoHeightKey: @(height),
            AVVideoColorPropertiesKey: @{
                AVVideoColorPrimariesKey: AVVideoColorPrimaries_ITU_R_709_2,
                AVVideoTransferFunctionKey: AVVideoTransferFunction_ITU_R_709_2,
                AVVideoYCbCrMatrixKey: AVVideoYCbCrMatrix_ITU_R_709_2,
            },
            AVVideoCompressionPropertiesKey: @{
                AVVideoAverageBitRateKey: @(6000000),
                AVVideoProfileLevelKey: AVVideoProfileLevelH264HighAutoLevel,
            },
        }];
        input.expectsMediaDataInRealTime = YES;
        AVAssetWriterInputPixelBufferAdaptor *adaptor = [[AVAssetWriterInputPixelBufferAdaptor alloc] initWithAssetWriterInput:input sourcePixelBufferAttributes:@{
            (NSString *)kCVPixelBufferPixelFormatTypeKey: @(kCVPixelFormatType_32BGRA),
            (NSString *)kCVPixelBufferWidthKey: @(width),
            (NSString *)kCVPixelBufferHeightKey: @(height),
            (NSString *)kCVPixelBufferCGBitmapContextCompatibilityKey: @YES,
        }];
        if (![writer canAddInput:input]) return false;
        [writer addInput:input];
        if (![writer startWriting]) { NSLog(@"[ReplayClip] %@", writer.error); return false; }
        [writer startSessionAtSourceTime:kCMTimeZero];

        clip = [[WSClip alloc] init];
        clip.writer = writer;
        clip.input = input;
        clip.adaptor = adaptor;
        clip.title = Text(title);
        clip.footer = Text(footer);
        clip.width = width;
        clip.height = height;
        clip.last = kCMTimeInvalid;
        return true;
    }

    void wsClipFrame(const void *bgra, double seconds, const char *figures, const char *result)
    {
        if (!clip || !bgra || !clip.input.readyForMoreMediaData || !clip.adaptor.pixelBufferPool) return;
        CMTime at = CMTimeMakeWithSeconds(seconds, 600);
        if (CMTIME_IS_VALID(clip.last) && CMTimeCompare(at, clip.last) <= 0) return;
        CVPixelBufferRef buffer = NULL;
        if (CVPixelBufferPoolCreatePixelBuffer(NULL, clip.adaptor.pixelBufferPool, &buffer) != kCVReturnSuccess) return;
        CVPixelBufferLockBaseAddress(buffer, 0);
        uint8_t *to = (uint8_t *)CVPixelBufferGetBaseAddress(buffer);
        size_t stride = CVPixelBufferGetBytesPerRow(buffer), row = (size_t)clip.width * 4;
        // Unity's first row is the picture's lowest.
        for (int y = 0; y < clip.height; y++)
            memcpy(to + y * stride, (const uint8_t *)bgra + (size_t)(clip.height - 1 - y) * row, row);

        CGColorSpaceRef rgb = CGColorSpaceCreateDeviceRGB();
        CGContextRef c = CGBitmapContextCreate(to, clip.width, clip.height, 8, stride, rgb, (CGBitmapInfo)kCGImageAlphaNoneSkipFirst | kCGBitmapByteOrder32Little);
        CGColorSpaceRelease(rgb);
        if (c) {
            @autoreleasepool {
                // UIKit's way up.
                CGContextTranslateCTM(c, 0, clip.height);
                CGContextScaleCTM(c, 1, -1);
                UIGraphicsPushContext(c);
                Shade(c);
                UIColor *white = [UIColor whiteColor];
                Line(clip.title, 120, 31, UIFontWeightBold, false, white);
                Line(Text(figures), 947, 28, UIFontWeightBold, true, white);
                Line(Text(result), 1056, 59, UIFontWeightHeavy, false, white);
                Line(clip.footer, 1141, 29, UIFontWeightSemibold, false, [UIColor colorWithRed:1 green:0.78 blue:0.63 alpha:1]);
                UIGraphicsPopContext();
            }
            CGContextRelease(c);
        }
        CVPixelBufferUnlockBaseAddress(buffer, 0);
        if ([clip.adaptor appendPixelBuffer:buffer withPresentationTime:at]) {
            clip.last = at;
            clip.frames++;
        }
        CVPixelBufferRelease(buffer);
    }

    void wsClipEnd(bool keep)
    {
        WSClip *done = clip;
        clip = nil;
        if (!done) return;
        if (!keep || done.frames == 0 || done.writer.status != AVAssetWriterStatusWriting) {
            if (done.writer.status == AVAssetWriterStatusWriting) [done.writer cancelWriting];
            if (keep) Tell(nil);
            return;
        }
        [done.input markAsFinished];
        [done.writer finishWritingWithCompletionHandler:^{
            BOOL made = done.writer.status == AVAssetWriterStatusCompleted;
            if (!made) NSLog(@"[ReplayClip] %@", done.writer.error);
            Tell(made ? done.writer.outputURL.path : nil);
        }];
    }
}
