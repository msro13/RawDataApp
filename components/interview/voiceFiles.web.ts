// The web keeps no recordings (its only voice is the preview's).
export async function readVoice(_text: string): Promise<ArrayBuffer | null> {
  return null;
}
export async function keepVoice(_text: string, _audio: ArrayBuffer): Promise<void> {}
export function forgetVoice(_text: string): void {}
