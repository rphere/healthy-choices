// The contract between the browser and the Worker.
import * as z from "zod"; // this form lets the bundler drop unused parts

export const DIETS = ["none", "vegetarian", "vegan", "pescatarian", "meat-eater"] as const;
export type Diet = (typeof DIETS)[number];

export const MAX_FOLLOW_UPS = 3;
export const MAX_TEXT = 500;
export const MAX_AVOID = 200;
export const MAX_RECORDING_SECONDS = 20;

export const CritiqueRequest = z
  .object({
    text: z.string().trim().max(MAX_TEXT).default(""),
    /** Base64 JPEG, no data: prefix. "/9j/" is how every JPEG starts in base64. */
    image: z.string().max(1_500_000).regex(/^\/9j\/[A-Za-z0-9+/]+=*$/).optional(),
    diet: z.enum(DIETS).default("none"),
    avoid: z.string().trim().max(MAX_AVOID).default(""),
    /** Earlier rounds about the same meal, oldest first. */
    history: z
      .array(z.object({ said: z.string().max(MAX_TEXT), answer: z.string().max(1500) }))
      .max(MAX_FOLLOW_UPS)
      .default([]),
  })
  .refine((r) => r.text || r.image, { message: "Send some text or a photo." });
export type CritiqueRequest = z.infer<typeof CritiqueRequest>;
export type CritiqueInput = z.input<typeof CritiqueRequest>;

export type Critique = {
  seen: string;
  verdict: "great" | "could_be_better";
  good: string;
  missing: string;
  swap: { title: string; why: string };
  alternatives: string[];
  /** Set when the person states a diet in their message, e.g. "I'm vegan". */
  dietMentioned: Diet | null;
};

/** A short reply to a follow-up. The full critique is already on screen, so this only adds what's new. */
export type FollowUp = { text: string; ideas: string[]; dietMentioned: Diet | null };

/** Anything other than "food" or "follow_up" carries a fixed message, never the model's own words. */
export type CritiqueReply =
  | { status: "food"; critique: Critique }
  | { status: "follow_up"; followUp: FollowUp }
  | { status: "off_topic" | "unclear" | "care"; message: string };

export type TranscribeReply = { text: string };
export type ErrorReply = { error: string };
