// Reads text aloud with the device's own voice, which is free and needs no network call from us.
import type { Critique } from "../../shared/types";

export const canSpeak = "speechSynthesis" in window;

export function speak(text: string, onEnd: () => void) {
  speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.onend = utterance.onerror = onEnd;
  speechSynthesis.speak(utterance);
}
export const stopSpeaking = () => canSpeak && speechSynthesis.cancel();

const sentence = (s: string) => (/[.!?]$/.test(s) ? s : `${s}.`);

/** The critique as plain sentences: for reading aloud, and as context for follow-ups. */
export function asSentences(c: Critique): string {
  const parts = [c.good, c.missing, c.swap.title, c.swap.why];
  if (c.alternatives.length) parts.push(`Or try: ${c.alternatives.join(", or ")}`);
  return parts.filter(Boolean).map(sentence).join(" ");
}
