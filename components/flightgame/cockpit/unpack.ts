// A baked model's part back to bytes: base64 of a gzip.
import { gunzipSync } from "three/examples/jsm/libs/fflate.module.js";

export function inflate(base64: string): Uint8Array {
  const binary = atob(base64);
  const zipped = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) zipped[i] = binary.charCodeAt(i);
  return gunzipSync(zipped);
}
