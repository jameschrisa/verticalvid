import type { PlatformProfile } from "../types/platform";

// Estimates, not measurements. Commonly cited TikTok guidance keeps roughly the
// top 8%, bottom 20% and right 14% clear. Re-measure before relying on it.
export const tiktok: PlatformProfile = {
  id: "tiktok",
  label: "TikTok",
  shortcut: "2",
  aspectRatio: "9:16",
  safeInsetsNorm: { top: 0.08, right: 0.14, bottom: 0.2, left: 0.06 },
  exclusionZones: [
    { id: "tiktok-header", kind: "header", rect: { x: 0, y: 0, w: 1, h: 0.085 } },
    { id: "tiktok-rail", kind: "right_rail", rect: { x: 0.85, y: 0.4, w: 0.15, h: 0.54 } },
    { id: "tiktok-caption", kind: "caption", rect: { x: 0, y: 0.82, w: 0.82, h: 0.15 } },
  ],
  chromeTheme: "dark_translucent",
  guideColor: "#22D3EE",
  lastVerifiedDate: "2026-12-25",
  verified: false,
  notes: "Insets from commonly cited creator guidance; zone rects estimated.",
};
