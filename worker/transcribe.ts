// Speech to text with Whisper on Workers AI. The browser always sends WAV (see src/lib/recorder.ts).
import { Buffer } from "node:buffer";
import { MAX_TEXT } from "../shared/types";

export async function transcribe(ai: Ai, wav: ArrayBuffer): Promise<string> {
  const result = await ai.run("@cf/openai/whisper-large-v3-turbo", {
    audio: Buffer.from(wav).toString("base64"),
    vad_filter: true, // skip silence, which Whisper otherwise tends to invent words for
    initial_prompt: "Someone describes what they are eating or craving.",
  });
  return result.text.trim().slice(0, MAX_TEXT);
}
