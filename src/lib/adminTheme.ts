import { createTheme, lighten, darken, alpha, type Theme } from "@mui/material/styles";
import type { AdminThemeSettings } from "@/types";

type ResolvedMode = "light" | "dark";

// Applied when the AdminThemeSettings singleton hasn't been customised yet.
// Mirrors the historical hardcoded dark theme so behaviour is unchanged out of
// the box. Lives here (not in the service) so client components can import it
// without pulling in the Prisma-backed service module.
export const DEFAULT_THEME_SETTINGS: AdminThemeSettings = {
  mode: "dark",
  primaryColor: "#7367f0",
  cardShadow: "soft",
  cardBorder: true,
  borderRadius: 8,
  density: "comfortable",
  fontSize: 14,
};

// Per-mode token sets: a quiet graphite style. Neutral surfaces, hairline
// borders and almost no shadow, so colour is left for meaning (money in, money
// out, overdue) and the primary colour from Appearance settings.
const palettes = {
  dark: {
    bgDefault: "#0f1115",
    bgPaper: "#16181d",
    bgSubtle: "#1b1e24", // table heads, inputs, hover wells
    textPrimary: "#e6e8ec",
    textSecondary: "#959ba6",
    divider: "rgba(255,255,255,0.08)",
    cardBorder: "rgba(255,255,255,0.08)",
    hover: "rgba(255,255,255,0.045)",
    shadowSoft: "0 1px 2px rgba(0,0,0,0.35)",
    shadowElevated: "0 8px 24px rgba(0,0,0,0.45)",
  },
  light: {
    bgDefault: "#f6f7f9",
    bgPaper: "#ffffff",
    bgSubtle: "#f8f9fb",
    textPrimary: "#16181d",
    textSecondary: "#5d6470",
    divider: "rgba(16,24,40,0.09)",
    cardBorder: "rgba(16,24,40,0.09)",
    hover: "rgba(16,24,40,0.035)",
    shadowSoft: "0 1px 2px rgba(16,24,40,0.05)",
    shadowElevated: "0 8px 24px rgba(16,24,40,0.10)",
  },
} as const;

// Status colours, a little calmer than the old neon set. Dark mode lifts them
// so they read on graphite; light mode text uses a darker shade (see tone.ts).
const status = {
  success: "#1f9d63",
  error: "#e5484d",
  warning: "#e5932b",
  info: "#3b82c4",
  secondary: "#6b7280",
} as const;

type StatusKey = "primary" | "secondary" | "success" | "error" | "warning" | "info";
const STATUS_KEYS: StatusKey[] = ["primary", "secondary", "success", "error", "warning", "info"];

function cardBoxShadow(
  shadow: AdminThemeSettings["cardShadow"],
  p: (typeof palettes)[ResolvedMode]
) {
  if (shadow === "none") return "none";
  return shadow === "elevated" ? p.shadowElevated : p.shadowSoft;
}

/**
 * Builds the admin MUI theme from saved appearance settings.
 *
 * @param settings    persisted preferences (mode may be "system")
 * @param resolvedMode the concrete light/dark mode to render — the provider
 *                     passes the matchMedia result when settings.mode is "system".
 *                     Defaults to a server-safe guess (system → dark).
 */
export function createAdminTheme(
  settings: AdminThemeSettings = DEFAULT_THEME_SETTINGS,
  resolvedMode: ResolvedMode = settings.mode === "light" ? "light" : "dark"
): Theme {
  const p = palettes[resolvedMode];
  const dark = resolvedMode === "dark";
  const radius = settings.borderRadius;
  const compact = settings.density === "compact";
  const primary = settings.primaryColor;
  const lift = (c: string) => (dark ? lighten(c, 0.12) : c);
  const colour: Record<StatusKey, string> = {
    primary,
    secondary: status.secondary,
    success: lift(status.success),
    error: lift(status.error),
    warning: status.warning,
    info: lift(status.info),
  };
  // Soft "tinted pill" for coloured chips: a pale wash with readable text.
  const softText = (c: string) => (dark ? lighten(c, 0.25) : darken(c, 0.38));
  // MUI darkens a clickable chip's background on hover and focus to the
  // palette's `dark` shade, which would match the pill's text; keep a tint.
  const softPill = (c: string) => ({
    backgroundColor: alpha(c, dark ? 0.18 : 0.12),
    color: softText(c),
    "&.MuiChip-clickable:hover, &.Mui-focusVisible": {
      backgroundColor: alpha(c, dark ? 0.28 : 0.2),
    },
  });
  const chipVariants = [
    ...STATUS_KEYS.map((key) => ({
      props: { color: key, variant: "filled" as const },
      style: softPill(colour[key]),
    })),
    {
      // Neutral pills stay grey, not tinted with the primary colour.
      props: { color: "default" as const, variant: "filled" as const },
      style: {
        backgroundColor: alpha(p.textPrimary, dark ? 0.1 : 0.07),
        "&.MuiChip-clickable:hover, &.Mui-focusVisible": {
          backgroundColor: alpha(p.textPrimary, dark ? 0.16 : 0.12),
        },
      },
    },
    {
      // Only plain outlined chips get the hairline border; coloured ones keep theirs.
      props: { color: "default" as const, variant: "outlined" as const },
      style: { borderColor: p.divider },
    },
  ];

  return createTheme({
    palette: {
      mode: resolvedMode,
      primary: {
        main: primary,
        light: lighten(primary, 0.2),
        dark: darken(primary, 0.15),
        contrastText: "#fff",
      },
      secondary: { main: colour.secondary },
      success: { main: colour.success },
      error: { main: colour.error },
      warning: { main: colour.warning },
      info: { main: colour.info },
      background: { default: p.bgDefault, paper: p.bgPaper },
      text: { primary: p.textPrimary, secondary: p.textSecondary },
      divider: p.divider,
      action: {
        hover: p.hover,
        selected: alpha(primary, dark ? 0.18 : 0.1),
        disabledBackground: p.divider,
      },
    },
    typography: {
      fontFamily: '"Inter","Public Sans","Roboto","Helvetica","Arial",sans-serif',
      fontSize: settings.fontSize,
      h4: { fontWeight: 650, letterSpacing: "-0.02em" },
      h5: { fontWeight: 650, letterSpacing: "-0.015em" },
      h6: { fontWeight: 600, letterSpacing: "-0.01em" },
      subtitle1: { fontWeight: 600 },
      subtitle2: { fontWeight: 600 },
      overline: { fontWeight: 600, letterSpacing: "0.06em" },
      button: { textTransform: "none", fontWeight: 550 },
    },
    shape: { borderRadius: radius },
    components: {
      MuiCssBaseline: {
        styleOverrides: {
          // Scoped body override only while admin is mounted. Tabular figures
          // everywhere, so amounts line up in every table and card.
          body: {
            backgroundColor: p.bgDefault,
            color: p.textPrimary,
            fontFeatureSettings: '"tnum" 1, "cv11" 1',
            WebkitFontSmoothing: "antialiased",
          },
        },
      },
      MuiCard: {
        defaultProps: { elevation: 0 },
        styleOverrides: {
          root: {
            backgroundImage: "none",
            border: settings.cardBorder ? `1px solid ${p.cardBorder}` : "none",
            borderRadius: radius + 4,
            boxShadow: cardBoxShadow(settings.cardShadow, p),
          },
        },
      },
      MuiPaper: {
        styleOverrides: {
          root: { backgroundImage: "none" },
          outlined: { borderColor: p.cardBorder },
        },
      },
      MuiDrawer: {
        styleOverrides: {
          paper: { backgroundImage: "none", borderColor: p.divider },
        },
      },
      MuiDialog: {
        styleOverrides: {
          paper: {
            backgroundImage: "none",
            border: settings.cardBorder ? `1px solid ${p.cardBorder}` : "none",
            borderRadius: radius + 6,
            boxShadow: p.shadowElevated,
          },
        },
      },
      MuiListItemButton: {
        styleOverrides: {
          root: {
            borderRadius: Math.max(radius - 2, 0),
            padding: compact ? "4px 12px" : "7px 12px",
            "&.Mui-selected": {
              // Selected nav reads as a quiet well with the primary icon,
              // not a coloured slab.
              backgroundColor: alpha(p.textPrimary, dark ? 0.08 : 0.06),
              "&:hover": { backgroundColor: alpha(p.textPrimary, dark ? 0.11 : 0.08) },
              "& .MuiListItemText-primary": { color: p.textPrimary, fontWeight: 600 },
              "& .MuiListItemIcon-root": { color: primary },
            },
          },
        },
      },
      MuiListItemIcon: {
        styleOverrides: { root: { minWidth: 34, color: p.textSecondary } },
      },
      MuiTableContainer: {
        styleOverrides: { root: { borderRadius: radius + 4 } },
      },
      MuiTableHead: {
        styleOverrides: {
          root: {
            "& .MuiTableCell-head": {
              backgroundColor: p.bgSubtle,
              color: p.textSecondary,
              fontSize: "0.75rem",
              fontWeight: 600,
              letterSpacing: "0.02em",
              whiteSpace: "nowrap",
            },
          },
        },
      },
      MuiTableRow: {
        styleOverrides: {
          root: {
            "&.MuiTableRow-hover:hover": { backgroundColor: p.hover },
            // Above phone width only: below it each row is its own card.
            "@media (min-width: 600px)": {
              "&:last-child > .MuiTableCell-body": { borderBottom: 0 },
            },
          },
        },
      },
      MuiTableCell: {
        styleOverrides: {
          root: {
            borderColor: p.divider,
            "&:not(.MuiTableCell-paddingNone)": compact
              ? { paddingTop: 6, paddingBottom: 6 }
              : { paddingTop: 11, paddingBottom: 11 },
          },
        },
      },
      MuiChip: {
        styleOverrides: {
          root: { borderRadius: 999, fontWeight: 550, fontSize: "0.72rem" },
          sizeSmall: { height: 22 },
        },
        variants: chipVariants,
      },
      MuiOutlinedInput: {
        styleOverrides: {
          root: {
            borderRadius: Math.max(radius - 2, 0),
            backgroundColor: p.bgSubtle,
            "& .MuiOutlinedInput-notchedOutline": { borderColor: p.divider },
            "&:hover:not(.Mui-focused) .MuiOutlinedInput-notchedOutline": {
              borderColor: alpha(p.textPrimary, 0.24),
            },
          },
        },
      },
      MuiLinearProgress: {
        styleOverrides: {
          root: { borderRadius: 10, height: 6, backgroundColor: alpha(p.textPrimary, 0.08) },
        },
      },
      MuiDivider: {
        styleOverrides: { root: { borderColor: p.divider } },
      },
      MuiAvatar: {
        styleOverrides: {
          root: { fontWeight: 600 },
        },
      },
      MuiButton: {
        defaultProps: { disableElevation: true },
        styleOverrides: {
          root: {
            borderRadius: Math.max(radius - 2, 0),
            textTransform: "none",
            fontWeight: 550,
          },
        },
        variants: [
          {
            // Plain outlined buttons read neutral; coloured ones (error,
            // warning, success) keep their colour.
            props: { variant: "outlined", color: "primary" },
            style: { borderColor: alpha(p.textPrimary, 0.16), color: p.textPrimary },
          },
        ],
      },
      MuiIconButton: {
        styleOverrides: { root: { borderRadius: Math.max(radius - 2, 0) } },
      },
      MuiTabs: {
        styleOverrides: { indicator: { height: 2, borderRadius: 2 } },
      },
      MuiTab: {
        styleOverrides: { root: { textTransform: "none", fontWeight: 550, minHeight: 42 } },
      },
      MuiAlert: {
        styleOverrides: { root: { borderRadius: radius + 2, alignItems: "center" } },
      },
      MuiTooltip: {
        styleOverrides: {
          tooltip: {
            fontSize: "0.75rem",
            borderRadius: 6,
            backgroundColor: dark ? "#2a2e36" : "#1f2329",
            color: "#f3f4f6",
          },
        },
      },
    },
  });
}

/** Default dark theme — used by the login page, which has no DB session. */
export const adminTheme = createAdminTheme();
