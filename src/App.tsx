import { useEffect, useRef, useState } from "react";
import { DIETS, MAX_FOLLOW_UPS, type CritiqueReply, type Diet } from "../shared/types";
import { Avocado, Citrus, Radish, Tomato } from "./components/Art";
import DietPicker from "./components/DietPicker";
import InputBar from "./components/InputBar";
import ResultCard from "./components/ResultCard";
import { getCritique } from "./lib/api";
import { asSentences } from "./lib/speak";

type Round = { said: string; photo?: string; reply: CritiqueReply };

// Storage can be blocked (some private windows); preferences just don't persist then.
function load(key: string): string {
  try { return localStorage.getItem(key) ?? ""; } catch { return ""; }
}
function save(key: string, value: string) {
  try { localStorage.setItem(key, value); } catch { /* not saved */ }
}

export default function App() {
  const [diet, setDiet] = useState<Diet>(() => DIETS.find((d) => d === load("diet")) ?? "none");
  const [avoid, setAvoid] = useState(() => load("avoid"));
  const [rounds, setRounds] = useState<Round[]>([]);
  const [pending, setPending] = useState<{ said: string; photo?: string } | null>(null);
  const [error, setError] = useState("");
  const latest = useRef<HTMLDivElement>(null);

  useEffect(() => save("diet", diet), [diet]);
  useEffect(() => save("avoid", avoid), [avoid]);
  useEffect(() => {
    // Braces matter: newer browsers return a promise here, which React would mistake for a cleanup function.
    latest.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [rounds.length]);

  // Only rounds about food count as a meal to follow up on.
  const meal = rounds.filter((r) => r.reply.status === "food" || r.reply.status === "follow_up");
  const followUp = meal.length > 0;
  const finished = meal.length > MAX_FOLLOW_UPS;

  async function send(said: string, photo?: string) {
    setError("");
    setPending({ said, photo });
    try {
      const reply = await getCritique({
        text: said,
        image: photo?.split(",")[1],
        diet,
        avoid,
        history: meal.map((r) => ({
          said: r.said || "(photo only)",
          answer: `${r.reply.status === "food" ? `${r.reply.critique.seen}. ` : ""}${asSentences(r.reply)}`.slice(0, 1500),
        })),
      });
      const mentioned =
        reply.status === "food" ? reply.critique.dietMentioned : reply.status === "follow_up" ? reply.followUp.dietMentioned : null;
      if (mentioned) setDiet(mentioned);
      setRounds((rs) => [...rs, { said, photo, reply }]);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setPending(null);
    }
  }

  return (
    <div className="page" data-diet={diet}>
      <div className="produce">
        <Citrus className="p1" /><Avocado className="p2" /><Tomato className="p3" /><Radish className="p4" />
        <Citrus className="p5" rind="#8fb93a" flesh="#cfe37a" />
      </div>
      <header className="top">
        <h1>What's on your plate?</h1>
        <p>Say it, snap it or type it. You'll get easy ways to make it better.</p>
      </header>

      <main className="column" aria-live="polite">
        {rounds.map((r, i) => (
          <div key={i} ref={i === rounds.length - 1 ? latest : undefined} className="round">
            <Said said={r.said} photo={r.photo} />
            <ResultCard reply={r.reply} />
          </div>
        ))}
        {pending && <Said {...pending} />}
        {error && <p role="alert" className="card error">{error}</p>}
        {!finished && <InputBar key={followUp ? "reply" : "meal"} followUp={followUp} busy={!!pending} onSend={send} onError={setError} />}
        {rounds.length > 0 && !pending && (
          <button type="button" className="btn wide" onClick={() => { setRounds([]); setError(""); }}>
            Start a new meal
          </button>
        )}
        <DietPicker diet={diet} avoid={avoid} onDiet={setDiet} onAvoid={setAvoid} />
      </main>

      <footer className="bottom">
        <p>
          General food ideas, not medical advice. If you have allergies, always check ingredients yourself. This site
          doesn't store your photos or recordings.
        </p>
      </footer>
    </div>
  );
}

function Said({ said, photo }: { said: string; photo?: string }) {
  return (
    <div className="said">
      {photo && <img src={photo} alt="Your meal" className="photo" />}
      {said && <p>{said}</p>}
    </div>
  );
}
