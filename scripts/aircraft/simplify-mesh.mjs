// Simplifies meshes for bake-a320-cockpit.py with meshoptimizer (installed by
// npm install, with three's types). Not run on its own: the bake writes the
// meshes to stdin and reads their new triangles from stdout.
//
// In, for each mesh: uint32 vertices, uint32 indices, float32 error (an
// absolute distance, in the positions' units), float32 positions (x, y, z),
// uint32 indices. Out, for each: uint32 indices, then the uint32 indices
// of what is left, over the same vertices. Islands smaller than the error
// go ("Prune").
import { Buffer } from "node:buffer";
import process from "node:process";

import { MeshoptSimplifier } from "meshoptimizer";

await MeshoptSimplifier.ready;

const chunks = [];
for await (const chunk of process.stdin) chunks.push(chunk);
const input = Buffer.concat(chunks);
const output = [];
let at = 0;
while (at < input.length) {
  const vertices = input.readUInt32LE(at);
  const count = input.readUInt32LE(at + 4);
  const error = input.readFloatLE(at + 8);
  at += 12;
  const positions = new Float32Array(input.buffer.slice(input.byteOffset + at, input.byteOffset + at + vertices * 12));
  at += vertices * 12;
  const indices = new Uint32Array(input.buffer.slice(input.byteOffset + at, input.byteOffset + at + count * 4));
  at += count * 4;
  const [kept] = MeshoptSimplifier.simplify(indices, positions, 3, 0, error, ["Prune", "ErrorAbsolute"]);
  const head = Buffer.alloc(4);
  head.writeUInt32LE(kept.length);
  output.push(head, Buffer.from(kept.buffer, kept.byteOffset, kept.byteLength));
}
process.stdout.write(Buffer.concat(output));
