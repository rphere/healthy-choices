import { describe, expect, it, vi } from "vitest";
import { handleApi, type Services } from "../worker/api";
import { MinuteCounter, nextDayCount, visitorKey } from "../worker/counter";
import { FIXED_MESSAGES, toFollowUp, toReply } from "../worker/critique";

const services = (over: Partial<Services> = {}): Services => ({
  checkLimit: vi.fn(async () => "ok" as const),
  critique: vi.fn(async () => ({ status: "off_topic" as const, message: "x" })),
  transcribe: vi.fn(async () => "rice"),
  ...over,
});
const post = (path: string, body: BodyInit) => new Request(`https://site.test${path}`, { method: "POST", body });
const wav = (bytes = 100) => {
  const b = new Uint8Array(bytes);
  b.set([0x52, 0x49, 0x46, 0x46]);
  return b;
};

describe("critique route", () => {
  it.each([
    ["not JSON", "nope"],
    ["empty", "{}"],
    ["blank text", JSON.stringify({ text: "   " })],
    ["long text", JSON.stringify({ text: "a".repeat(501) })],
    ["non-JPEG image", JSON.stringify({ image: "iVBORw0KGgo=" })],
    ["unknown diet", JSON.stringify({ text: "rice", diet: "carnivore" })],
    ["too many follow-ups", JSON.stringify({ text: "rice", history: Array(4).fill({ said: "a", answer: "b" }) })],
  ])("rejects %s without spending anything", async (_name, body) => {
    const s = services();
    expect((await handleApi(post("/api/critique", body), s)).status).toBe(400);
    expect(s.checkLimit).not.toHaveBeenCalled();
    expect(s.critique).not.toHaveBeenCalled();
  });

  it("rejects oversized bodies", async () => {
    expect((await handleApi(post("/api/critique", "a".repeat(1_600_001)), services())).status).toBe(413);
  });

  it("stops at the limit before calling the model", async () => {
    const s = services({ checkLimit: async () => "daily_limit" });
    expect((await handleApi(post("/api/critique", JSON.stringify({ text: "rice" })), s)).status).toBe(429);
    expect(s.critique).not.toHaveBeenCalled();
  });

  it("hides internal error details", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const s = services({ critique: async () => { throw new Error("secret detail"); } });
    const res = await handleApi(post("/api/critique", JSON.stringify({ text: "rice" })), s);
    expect(res.status).toBe(502);
    expect(await res.text()).not.toContain("secret");
  });
});

describe("transcribe route", () => {
  it("accepts WAV and rejects anything else", async () => {
    expect(await (await handleApi(post("/api/transcribe", wav()), services())).json()).toEqual({ text: "rice" });
    expect((await handleApi(post("/api/transcribe", "hello"), services())).status).toBe(400);
    expect((await handleApi(post("/api/transcribe", wav(800_000)), services())).status).toBe(413);
  });
});

it("rejects other paths and methods", async () => {
  expect((await handleApi(post("/api/other", "x"), services())).status).toBe(404);
  expect((await handleApi(new Request("https://site.test/api/critique"), services())).status).toBe(405);
});

it.each(["off_topic", "unclear", "care"] as const)("never shows the model's words for %s", (status) => {
  const leak = "LEAK";
  const reply = toReply({
    seen: leak, status, diet_mentioned: "vegan", verdict: "great", good: leak, missing: leak,
    swap_title: leak, swap_why: leak, alternatives: [leak],
  });
  expect(reply).toEqual({ status, message: FIXED_MESSAGES[status] });
  expect(toFollowUp({ status, diet_mentioned: "vegan", reply: leak, ideas: [leak] })).toEqual({ status, message: FIXED_MESSAGES[status] });
});

describe("limits", () => {
  it("blocks the 11th request in a minute, per visitor, then resets", () => {
    const c = new MinuteCounter();
    for (let i = 0; i < 10; i++) expect(c.hit("a", 0, 10)).toBe(true);
    expect(c.hit("a", 59_999, 10)).toBe(false);
    expect(c.hit("b", 59_999, 10)).toBe(true);
    expect(c.hit("a", 60_000, 10)).toBe(true);
  });
  it("caps the day and resets at midnight UTC", () => {
    const noon = Date.UTC(2026, 0, 1, 12);
    expect(nextDayCount({ day: "2026-01-01", count: 2 }, noon, 3)).toEqual({ day: "2026-01-01", count: 3 });
    expect(nextDayCount({ day: "2026-01-01", count: 3 }, noon, 3)).toBeNull();
    expect(nextDayCount({ day: "2026-01-01", count: 3 }, noon + 86_400_000, 3)).toEqual({ day: "2026-01-02", count: 1 });
  });
  it("groups IPv6 addresses by /64", () => {
    expect(visitorKey("1.2.3.4")).toBe("1.2.3.4");
    expect(visitorKey("2001:db8:1:2:a:b:c:d")).toBe("2001:db8:1:2");
    expect(visitorKey("2001:db8::5")).toBe("2001:db8:0:0");
  });
});
