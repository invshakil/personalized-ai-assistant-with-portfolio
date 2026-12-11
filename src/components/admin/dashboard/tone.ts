// The handful of meanings a number on a dashboard can carry, mapped to theme
// palette keys so the admin's colour settings (mode, primary colour) apply.
import { alpha, type Theme } from "@mui/material/styles";

export type Tone = "neutral" | "positive" | "negative" | "warning" | "info" | "primary";

const PALETTE: Record<
  Exclude<Tone, "neutral">,
  "success" | "error" | "warning" | "info" | "primary"
> = {
  positive: "success",
  negative: "error",
  warning: "warning",
  info: "info",
  primary: "primary",
};

/** The text colour for a value with this tone. */
export function toneText(tone: Tone): string {
  return tone === "neutral" ? "text.primary" : `${PALETTE[tone]}.main`;
}

/** The solid colour for an icon or bar with this tone. */
export function toneMain(theme: Theme, tone: Tone): string {
  return tone === "neutral" ? theme.palette.text.secondary : theme.palette[PALETTE[tone]].main;
}

/** A faint background in the tone's colour, for icon wells and badges. */
export function toneTint(theme: Theme, tone: Tone, strength = 0.12): string {
  return alpha(toneMain(theme, tone), strength);
}

/** Positive when zero or more, negative below zero. */
export const signTone = (n: number): Tone => (n >= 0 ? "positive" : "negative");
