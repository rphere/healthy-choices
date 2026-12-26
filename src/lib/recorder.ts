// Records the microphone and returns 16 kHz mono WAV. Phones record in different formats
// (mp4 on iPhone, webm on Android), so converting here means the server only ever sees one.
import { MAX_RECORDING_SECONDS } from "../../shared/types";

const SAMPLE_RATE = 16_000;

export type Recording = { stop: () => void; done: Promise<Blob> };

export async function startRecording(): Promise<Recording> {
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
    throw new Error("This browser can't record audio. Please type instead.");
  }
  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  } catch (err) {
    throw new Error(
      (err as Error).name === "NotAllowedError"
        ? "The microphone is blocked. Allow it in your browser settings, or type instead."
        : "I couldn't find a microphone. Please type instead.",
    );
  }

  const recorder = new MediaRecorder(stream);
  const chunks: Blob[] = [];
  recorder.ondataavailable = (e) => chunks.push(e.data);
  const stop = () => recorder.state !== "inactive" && recorder.stop();
  const timer = setTimeout(stop, MAX_RECORDING_SECONDS * 1000);
  const stopped = new Promise<void>((resolve) => {
    recorder.onstop = () => {
      clearTimeout(timer);
      stream.getTracks().forEach((t) => t.stop()); // turns the phone's mic indicator off
      resolve();
    };
  });
  recorder.start();
  return { stop, done: stopped.then(() => toWav(new Blob(chunks, { type: recorder.mimeType }))) };
}

async function toWav(recording: Blob): Promise<Blob> {
  try {
    // An offline context decodes and resamples without needing an audio output.
    const decoded = await new OfflineAudioContext(1, 1, SAMPLE_RATE).decodeAudioData(await recording.arrayBuffer());
    const length = Math.min(Math.ceil(decoded.duration * SAMPLE_RATE), MAX_RECORDING_SECONDS * SAMPLE_RATE);
    const ctx = new OfflineAudioContext(1, length, SAMPLE_RATE);
    const source = ctx.createBufferSource();
    source.buffer = decoded;
    source.connect(ctx.destination);
    source.start();
    return encodeWav((await ctx.startRendering()).getChannelData(0));
  } catch {
    throw new Error("I couldn't hear anything. Please try again, or type instead.");
  }
}

function encodeWav(samples: Float32Array): Blob {
  const view = new DataView(new ArrayBuffer(44 + samples.length * 2));
  const ascii = (at: number, s: string) => [...s].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)));
  ascii(0, "RIFF");
  view.setUint32(4, 36 + samples.length * 2, true);
  ascii(8, "WAVEfmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, SAMPLE_RATE, true);
  view.setUint32(28, SAMPLE_RATE * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  ascii(36, "data");
  view.setUint32(40, samples.length * 2, true);
  samples.forEach((s, i) => view.setInt16(44 + i * 2, Math.max(-1, Math.min(1, s)) * 0x7fff, true));
  return new Blob([view], { type: "audio/wav" });
}
