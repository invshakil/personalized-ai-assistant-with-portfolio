// The handful of meanings a number on a dashboard can carry, mapped to theme
// palette keys so the admin's colour settings (mode, primary colour) apply.
import { alpha, darken, type Theme } from "@mui/material/styles";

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

/**
 * The text colour for a value with this tone, as an `sx` callback. On a light
 * background the palette's green and orange are too pale to read as text, so
 * light mode uses a darker shade of the same colour.
 */
export function toneText(tone: Tone): (theme: Theme) => string {
  return (theme) => {
    if (tone === "neutral") return theme.palette.text.primary;
    const main = theme.palette[PALETTE[tone]].main;
    return theme.palette.mode === "light" ? darken(main, 0.35) : main;
  };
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
