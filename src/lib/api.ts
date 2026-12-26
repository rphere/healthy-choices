import type { CritiqueInput, CritiqueReply, ErrorReply, TranscribeReply } from "../../shared/types";

async function post<T>(path: string, body: BodyInit, type: string): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, { method: "POST", body, headers: { "content-type": type } });
  } catch {
    throw new Error("You seem to be offline. Check your connection and try again.");
  }
  const data = (await res.json().catch(() => null)) as T | ErrorReply | null;
  if (!res.ok || !data) throw new Error((data as ErrorReply | null)?.error ?? "Something went wrong. Please try again.");
  return data as T;
}

export const getCritique = (req: CritiqueInput) => post<CritiqueReply>("/api/critique", JSON.stringify(req), "application/json");
export const getTranscript = (wav: Blob) => post<TranscribeReply>("/api/transcribe", wav, "audio/wav");
