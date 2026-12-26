// The two API routes. Outside services are passed in, so tests can replace them.
import { CritiqueRequest, MAX_RECORDING_SECONDS, type CritiqueReply, type ErrorReply, type TranscribeReply } from "../shared/types";
import { visitorKey, type Verdict } from "./counter";

export type Services = {
  checkLimit(kind: "critique" | "transcribe", visitor: string): Promise<Verdict>;
  critique(req: CritiqueRequest): Promise<CritiqueReply>;
  transcribe(wav: ArrayBuffer): Promise<string>;
};

const MAX_JSON_BYTES = 1_600_000;
const MAX_WAV_BYTES = (MAX_RECORDING_SECONDS + 2) * 16_000 * 2; // 16 kHz, 16-bit, mono, plus slack

const LIMIT_MESSAGES = {
  slow_down: "That's a lot of food at once! Give it a minute and try again.",
  daily_limit: "The site has reached its limit for today. Please come back tomorrow.",
};

const fail = (status: number, error: string) => Response.json({ error } satisfies ErrorReply, { status });

export async function handleApi(request: Request, services: Services): Promise<Response> {
  const { pathname } = new URL(request.url);
  if (pathname !== "/api/critique" && pathname !== "/api/transcribe") return fail(404, "Not found.");
  if (request.method !== "POST") return fail(405, "Use POST.");

  const kind = pathname === "/api/critique" ? "critique" : "transcribe";
  const maxBytes = kind === "critique" ? MAX_JSON_BYTES : MAX_WAV_BYTES;
  const tooBig = () => fail(413, kind === "critique" ? "That photo is too large." : "That recording is too long.");
  if (Number(request.headers.get("content-length") ?? 0) > maxBytes) return tooBig();
  const body = await request.arrayBuffer();
  if (body.byteLength > maxBytes) return tooBig();

  // Reject bad input before it uses up anyone's allowance.
  let critiqueRequest: CritiqueRequest | undefined;
  if (kind === "critique") {
    const parsed = CritiqueRequest.safeParse(parseJson(body));
    if (!parsed.success) return fail(400, "I couldn't read that request. Please try again.");
    critiqueRequest = parsed.data;
  } else if (!isWav(body)) {
    return fail(400, "I couldn't read that recording. Please try again, or type instead.");
  }

  try {
    const visitor = visitorKey(request.headers.get("cf-connecting-ip") ?? "local");
    const verdict = await services.checkLimit(kind, visitor);
    if (verdict !== "ok") return fail(429, LIMIT_MESSAGES[verdict]);

    if (critiqueRequest) return Response.json(await services.critique(critiqueRequest));
    return Response.json({ text: await services.transcribe(body) } satisfies TranscribeReply);
  } catch (err) {
    console.error(`[${kind}]`, err instanceof Error ? `${err.name}: ${err.message}` : err);
    return fail(
      502,
      kind === "critique" ? "Something went wrong on our side. Please try again." : "Voice isn't working right now. Please type instead.",
    );
  }
}

function parseJson(body: ArrayBuffer): unknown {
  try {
    return JSON.parse(new TextDecoder().decode(body));
  } catch {
    return null;
  }
}

function isWav(body: ArrayBuffer): boolean {
  return body.byteLength > 44 && new TextDecoder("latin1").decode(body.slice(0, 4)) === "RIFF";
}
