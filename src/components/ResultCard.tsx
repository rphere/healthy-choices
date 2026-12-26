import { useEffect, useState } from "react";
import type { CritiqueReply } from "../../shared/types";
import { asSentences, canSpeak, speak, stopSpeaking } from "../lib/speak";

export default function ResultCard({ reply }: { reply: CritiqueReply }) {
  if (reply.status === "follow_up") {
    const { text, ideas } = reply.followUp;
    return (
      <article className="card answer">
        <p>{text}</p>
        {ideas.length > 0 && <ul>{ideas.map((idea) => <li key={idea}>{idea}</li>)}</ul>}
        <ReadAloud reply={reply} />
      </article>
    );
  }
  if (reply.status !== "food") return <p className="card answer">{reply.message}</p>;

  const c = reply.critique;
  return (
    <article className="card result">
      <div className="headline">
        <p className="kicker">{c.verdict === "great" ? "Already a good choice. If you like:" : "Try this"}</p>
        <h2>{c.swap.title}</h2>
        <p>{c.swap.why}</p>
      </div>
      <div className="notes">
        <p className="seen">{c.seen}</p>
        <p>{c.good}</p>
        {c.missing && <p>{c.missing}</p>}
      </div>
      {c.alternatives.length > 0 && (
        <div className="others">
          <p>Or</p>
          <ul>{c.alternatives.map((a) => <li key={a}>{a}</li>)}</ul>
        </div>
      )}
      <ReadAloud reply={reply} />
    </article>
  );
}

function ReadAloud({ reply }: { reply: CritiqueReply }) {
  const [speaking, setSpeaking] = useState(false);
  useEffect(() => () => void stopSpeaking(), []);
  if (!canSpeak) return null;

  function toggle() {
    if (speaking) stopSpeaking();
    else speak(asSentences(reply), () => setSpeaking(false));
    setSpeaking(!speaking);
  }
  return <button type="button" className="btn small" onClick={toggle}>{speaking ? "Stop" : "Read aloud"}</button>;
}
