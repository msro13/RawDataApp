// Taking or choosing the pilot's photo (photo.ts) and the menu that offers
// it, from the avatar in Profile: Take Photo, Choose from Library, Remove
// Photo. The system's square crop follows on iOS; the picture is then cut
// to a square, if it is not one, and saved 512 px a side.
//
// expo-image-picker and expo-image-manipulator are native modules that
// came with build 3.1: a build without them (3.0) shows no menu (no
// `photoPicking`), so an update reaching it does not crash. They are loaded
// only when the menu is used.
import { ActionSheetIOS, Alert, Linking, Platform } from "react-native";
import { requireOptionalNativeModule } from "expo";

import { centreSquare, PHOTO_QUALITY, PHOTO_SIZE } from "./photo";

export const photoPicking =
  Platform.OS === "web" ||
  (requireOptionalNativeModule("ExponentImagePicker") !== null && requireOptionalNativeModule("ExpoImageManipulator") !== null);

// The camera needs a phone's (the web's file input has no camera on a desktop).
const CAMERA = Platform.OS !== "web";

type Source = "camera" | "library";

// The photo as a data URL, or null when the pilot cancelled.
export async function pickPhoto(source: Source): Promise<string | null> {
  const ImagePicker = await import("expo-image-picker");
  if (source === "camera") {
    const { granted, canAskAgain } = await ImagePicker.requestCameraPermissionsAsync();
    if (!granted) {
      if (!canAskAgain) {
        Alert.alert("Camera access is off", "Turn on the camera for Fly the Bus in Settings to take your photo.", [
          { text: "Not now", style: "cancel" },
          { text: "Settings", onPress: () => void Linking.openSettings() },
        ]);
      }
      return null;
    }
  }
  const options = { mediaTypes: ["images" as const], allowsEditing: true, aspect: [1, 1] as [number, number], quality: 1 };
  const result =
    source === "camera"
      ? await ImagePicker.launchCameraAsync({ ...options, cameraType: ImagePicker.CameraType.front })
      : await ImagePicker.launchImageLibraryAsync(options);
  const asset = result.canceled ? null : result.assets[0];
  if (!asset) return null;

  const { ImageManipulator, SaveFormat } = await import("expo-image-manipulator");
  const context = ImageManipulator.manipulate(asset.uri);
  if (asset.width !== asset.height && asset.width > 0 && asset.height > 0) context.crop(centreSquare(asset.width, asset.height));
  context.resize({ width: PHOTO_SIZE, height: PHOTO_SIZE });
  const image = await context.renderAsync();
  const saved = await image.saveAsync({ format: SaveFormat.JPEG, compress: PHOTO_QUALITY, base64: true });
  return saved.base64 ? `data:image/jpeg;base64,${saved.base64}` : null;
}

// The avatar's menu. `onPhoto` gets the new photo; `onRemove`, offered when
// there is one, takes it away. On the web, the library straight away.
export function photoMenu({ hasPhoto, onPhoto, onRemove }: { hasPhoto: boolean; onPhoto: (uri: string) => void; onRemove: () => void }) {
  const pick = (source: Source) =>
    void pickPhoto(source)
      .then((uri) => uri && onPhoto(uri))
      .catch((e: Error) => Alert.alert("No photo", e.message));
  if (!CAMERA) return pick("library");

  if (Platform.OS === "ios") {
    const options = ["Take Photo", "Choose from Library", ...(hasPhoto ? ["Remove Photo"] : []), "Cancel"];
    ActionSheetIOS.showActionSheetWithOptions(
      {
        title: "Your photo",
        message: hasPhoto ? undefined : "It takes the place of your initials.",
        options,
        cancelButtonIndex: options.length - 1,
        destructiveButtonIndex: hasPhoto ? 2 : undefined,
        userInterfaceStyle: "dark",
      },
      (i) => {
        if (i === 0) pick("camera");
        else if (i === 1) pick("library");
        else if (hasPhoto && i === 2) onRemove();
      }
    );
    return;
  }
  // Android: at most three buttons; a tap outside cancels.
  Alert.alert(
    "Your photo",
    undefined,
    [
      ...(hasPhoto ? [{ text: "Remove", style: "destructive" as const, onPress: onRemove }] : [{ text: "Cancel", style: "cancel" as const }]),
      { text: "Library", onPress: () => pick("library") },
      { text: "Camera", onPress: () => pick("camera") },
    ],
    { cancelable: true }
  );
}
