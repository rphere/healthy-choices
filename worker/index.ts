import Anthropic from "@anthropic-ai/sdk";
import { handleApi } from "./api";
import { critique } from "./critique";
import type { Limiter } from "./limiter";
import { transcribe } from "./transcribe";

export { Limiter } from "./limiter";

type Env = {
  ANTHROPIC_API_KEY: string;
  AI: Ai;
  LIMITER: DurableObjectNamespace<Limiter>;
  PER_MINUTE: string;
  PER_DAY: string;
};

// Reused between requests: setting the client up each time costs processing time we have little of.
let client: Anthropic | undefined;

export default {
  fetch(request, env) {
    return handleApi(request, {
      checkLimit: (kind, visitor) =>
        env.LIMITER.get(env.LIMITER.idFromName(kind)).check(visitor, {
          perMinute: Number(env.PER_MINUTE),
          perDay: Number(env.PER_DAY),
        }),
      critique: (req) => critique((client ??= new Anthropic({ apiKey: env.ANTHROPIC_API_KEY, timeout: 30_000, maxRetries: 1 })), req),
      transcribe: (wav) => transcribe(env.AI, wav),
    });
  },
} satisfies ExportedHandler<Env>;
