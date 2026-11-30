// Sends a WAV file to the deployed transcribe action and prints the text.
import { ConvexHttpClient } from "convex/browser";
import { readFileSync } from "node:fs";
import { api } from "../convex/_generated/api";
import { encodeWav, toBase64 } from "../lib/voice/wav";

const file = readFileSync(process.argv[2]);
const samples = new Float32Array(new Int16Array(file.buffer.slice(file.byteOffset + 44))).map((value) => value / 32768);
const client = new ConvexHttpClient(process.env.NEXT_PUBLIC_CONVEX_URL!);
const started = Date.now();
console.log(await client.action(api.speech.transcribe, { audio: toBase64(encodeWav(samples, 16_000)) }), `${Date.now() - started}ms`);
