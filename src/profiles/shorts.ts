import type { PlatformProfile } from "../types/platform";

// Estimates, not measurements. Shorts keeps a wide right rail (like, dislike,
// comment, share, remix) and a subscribe row at the bottom.
export const shorts: PlatformProfile = {
  id: "shorts",
  label: "Shorts",
  shortcut: "3",
  aspectRatio: "9:16",
  safeInsetsNorm: { top: 0.08, right: 0.15, bottom: 0.25, left: 0.06 },
  exclusionZones: [
    { id: "shorts-header", kind: "header", rect: { x: 0, y: 0, w: 1, h: 0.08 } },
    { id: "shorts-rail", kind: "right_rail", rect: { x: 0.85, y: 0.4, w: 0.15, h: 0.56 } },
    { id: "shorts-caption", kind: "caption", rect: { x: 0, y: 0.84, w: 0.83, h: 0.13 } },
  ],
  chromeTheme: "dark_translucent",
  guideColor: "#22D3EE",
  lastVerifiedDate: "2026-12-25",
  verified: false,
  notes: "Insets and zone rects estimated from the Shorts player UI.",
};
