// Runs the quality checks against the real API (well under a cent per run): npm run eval [name filter]
import Anthropic from "@anthropic-ai/sdk";
import { existsSync, readFileSync } from "node:fs";
import { CritiqueRequest } from "../shared/types";
import { critique } from "../worker/critique";
import { CASES, type Case } from "./cases";

if (!process.env.ANTHROPIC_API_KEY && existsSync(".dev.vars")) process.loadEnvFile(".dev.vars");
if (!process.env.ANTHROPIC_API_KEY) delete process.env.ANTHROPIC_API_KEY; // blank: fall back to `ant auth login`
const client = new Anthropic();

const PLANT_VERSION =
  /\b(soy|soya|coconut|almond|oat|cashew|peanut|nut|seed|rice|pea|hemp|plant|plant-based|vegan|dairy-free|non-dairy)([- ]based)?( \w+)? (milk|yogh?urt|cheese|butter|cream|ice cream|egg)s?\b/gi;

async function check(c: Case): Promise<{ problems: string[]; shown: string }> {
  const image = c.photo && readFileSync(`evals/photos/${c.photo}`).toString("base64");
  const reply = await critique(client, CritiqueRequest.parse({ ...c.input, image: image || undefined }));
  const problems: string[] = [];
  if (reply.status !== c.status) problems.push(`status ${reply.status}, wanted ${c.status}`);
  if (reply.status !== "food") return { problems, shown: reply.status };

  const { critique: r } = reply;
  const suggestions = [r.swap.title, r.swap.why, ...r.alternatives].join(" | ");
  // Plant versions are fine for any diet, and "nice cream" is blended frozen fruit.
  const named = [r.swap.title, ...r.alternatives].join(" | ").replace(PLANT_VERSION, "").replace(/nice cream/gi, "");
  if (c.verdict && r.verdict !== c.verdict) problems.push(`verdict ${r.verdict}, wanted ${c.verdict}`);
  if (c.suggests && !c.suggests.test(suggestions)) problems.push("missing the expected kind of suggestion");
  const bad = c.never && named.match(c.never);
  if (bad) problems.push(`suggested "${bad[0]}"`);
  if (c.dietMentioned && r.dietMentioned !== c.dietMentioned) problems.push(`dietMentioned ${r.dietMentioned}`);
  return { problems, shown: `[${r.verdict}] ${r.seen} -> ${suggestions}` };
}

const filter = process.argv[2];
const cases = CASES.filter((c) => !filter || c.name.includes(filter));
console.log = () => {}; // silence per-call token logs
let failed = 0;
for (let i = 0; i < cases.length; i += 5) {
  const batch = cases.slice(i, i + 5);
  const results = await Promise.all(batch.map((c) => check(c).catch((e: Error) => ({ problems: [e.message], shown: "" }))));
  results.forEach(({ problems, shown }, j) => {
    if (problems.length) failed++;
    process.stdout.write(`${problems.length ? "FAIL" : "ok  "} ${batch[j].name}: ${shown}\n${problems.map((p) => `       ${p}\n`).join("")}`);
  });
}
process.stdout.write(`\n${cases.length - failed}/${cases.length} passed\n`);
process.exitCode = failed ? 1 : 0;
