// One Durable Object per kind of request, so the counts are exact across all Cloudflare locations.
import { DurableObject } from "cloudflare:workers";
import { MinuteCounter, nextDayCount, type DayCount, type Limits, type Verdict } from "./counter";

export class Limiter extends DurableObject {
  private minutes = new MinuteCounter();

  async check(visitor: string, limits: Limits): Promise<Verdict> {
    const now = Date.now();
    if (!this.minutes.hit(visitor, now, limits.perMinute)) return "slow_down";
    const next = nextDayCount(await this.ctx.storage.get<DayCount>("day"), now, limits.perDay);
    if (!next) return "daily_limit";
    await this.ctx.storage.put("day", next);
    return "ok";
  }
}
