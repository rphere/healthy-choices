// The counting rules, kept apart from the Durable Object so they can be tested in plain Node.
export type Verdict = "ok" | "slow_down" | "daily_limit";
export type Limits = { perMinute: number; perDay: number };
export type DayCount = { day: string; count: number };

export class MinuteCounter {
  private minute = 0;
  private counts = new Map<string, number>();

  /** Counts one request and says whether the visitor is still within the limit. */
  hit(visitor: string, now: number, perMinute: number): boolean {
    const minute = Math.floor(now / 60_000);
    if (minute !== this.minute) {
      this.minute = minute;
      this.counts.clear(); // visitors are only remembered for the current minute
    }
    const count = (this.counts.get(visitor) ?? 0) + 1;
    this.counts.set(visitor, count);
    return count <= perMinute;
  }
}

/** Returns the new count for today, or null if the day's allowance is used up. */
export function nextDayCount(prev: DayCount | undefined, now: number, perDay: number): DayCount | null {
  const day = new Date(now).toISOString().slice(0, 10);
  const count = prev?.day === day ? prev.count : 0;
  return count >= perDay ? null : { day, count: count + 1 };
}

/** One home connection owns a whole IPv6 /64, so count that rather than each address in it. */
export function visitorKey(ip: string): string {
  if (!ip.includes(":")) return ip;
  const [head = "", tail] = ip.split("::");
  const left = head ? head.split(":") : [];
  const right = tail ? tail.split(":") : [];
  const zeros = tail === undefined ? 0 : 8 - left.length - right.length;
  return [...left, ...Array(Math.max(0, zeros)).fill("0"), ...right].slice(0, 4).join(":");
}
