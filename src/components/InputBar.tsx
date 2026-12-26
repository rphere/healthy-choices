import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { MAX_TEXT } from "../../shared/types";
import { getTranscript } from "../lib/api";
import { shrinkPhoto } from "../lib/photo";
import { startRecording, type Recording } from "../lib/recorder";

type Props = {
  followUp: boolean;
  busy: boolean;
  onSend: (text: string, photo?: string) => void;
  onError: (message: string) => void;
};

export default function InputBar({ followUp, busy, onSend, onError }: Props) {
  const [text, setText] = useState("");
  const [photo, setPhoto] = useState<string>();
  const [voice, setVoice] = useState<"idle" | "starting" | "recording" | "transcribing">("idle");
  const recording = useRef<Recording | null>(null);
  const textBox = useRef<HTMLTextAreaElement>(null);
  const locked = busy || voice !== "idle";

  useEffect(() => () => recording.current?.stop(), []);

  async function onVoice() {
    if (voice === "recording") return recording.current?.stop();
    onError("");
    setVoice("starting");
    try {
      recording.current = await startRecording();
      setVoice("recording");
      const wav = await recording.current.done;
      setVoice("transcribing");
      const heard = (await getTranscript(wav)).text;
      if (!heard) throw new Error("I couldn't hear anything. Please try again, or type instead.");
      setText((t) => `${t} ${heard}`.trim().slice(0, MAX_TEXT));
      textBox.current?.focus();
    } catch (err) {
      onError((err as Error).message);
    } finally {
      recording.current = null;
      setVoice("idle");
    }
  }

  async function onFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = ""; // so picking the same photo again still counts as a change
    if (!file) return;
    onError("");
    try {
      setPhoto(await shrinkPhoto(file));
    } catch (err) {
      onError((err as Error).message);
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (locked || (!text.trim() && !photo)) return;
    onSend(text.trim(), photo);
    setText("");
    setPhoto(undefined);
  }

  const textBoxField = (
    <textarea
      ref={textBox}
      value={text}
      rows={photo || followUp ? 2 : 3}
      maxLength={MAX_TEXT}
      aria-label={followUp ? "Your reply" : "What are you eating or craving?"}
      placeholder={followUp ? "Missing something? Got a question?" : photo ? "Anything to add? (optional)" : "I'm craving ice cream"}
      onChange={(e) => setText(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) onSubmit(e);
      }}
    />
  );

  return (
    <form onSubmit={onSubmit} className={`composer ${followUp ? "reply" : ""} ${photo ? "has-photo" : ""} ${busy ? "busy" : ""}`}>
      {followUp ? (
        textBoxField
      ) : (
        <div className="plate">{photo ? <img src={photo} alt="Your meal" /> : textBoxField}</div>
      )}
      {photo && (
        <>
          <button type="button" className="link" onClick={() => setPhoto(undefined)}>Remove photo</button>
          {textBoxField}
        </>
      )}

      <div className="actions">
        <button
          type="button"
          onClick={onVoice}
          disabled={busy || voice === "starting" || voice === "transcribing"}
          className={`btn ${voice === "recording" ? "recording" : ""}`}
        >
          {voice === "recording" ? "Tap when done" : voice === "transcribing" ? "Writing it down…" : "Speak"}
        </button>
        {!followUp && (
          <>
            {/* Only touch devices have a camera button; "capture" opens the camera directly. */}
            <label className="btn camera">
              Take photo
              <input type="file" accept="image/*" capture="environment" className="sr-only" disabled={locked} onChange={onFile} />
            </label>
            <label className="btn">
              Upload photo
              <input type="file" accept="image/*" className="sr-only" disabled={locked} onChange={onFile} />
            </label>
          </>
        )}
      </div>
      <button className="btn primary wide" disabled={locked || (!text.trim() && !photo)}>
        {busy ? "Taking a look…" : followUp ? "Reply" : "Make it better"}
      </button>
    </form>
  );
}
