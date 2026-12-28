import type { PlatformProfile } from "../types/platform";

// Estimates, not measurements. Insets follow Meta's published Reels ad guidance
// (keep ~14% top, ~35% bottom, ~6% sides clear). Zone rects are eyeballed from
// the app UI. Re-measure and set verified: true when checked on a device.
export const reels: PlatformProfile = {
  id: "reels",
  label: "Reels",
  shortcut: "1",
  aspectRatio: "9:16",
  safeInsetsNorm: { top: 0.14, right: 0.06, bottom: 0.35, left: 0.06 },
  exclusionZones: [
    { id: "reels-header", kind: "header", rect: { x: 0, y: 0, w: 1, h: 0.09 } },
    { id: "reels-rail", kind: "right_rail", rect: { x: 0.86, y: 0.5, w: 0.14, h: 0.4 } },
    { id: "reels-caption", kind: "caption", rect: { x: 0, y: 0.82, w: 0.84, h: 0.15 } },
  ],
  chromeTheme: "dark_translucent",
  guideColor: "#22D3EE",
  lastVerifiedDate: "2026-12-25",
  verified: false,
  notes: "Insets from Meta Reels ad guidance; zone rects estimated.",
};
