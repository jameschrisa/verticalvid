import type { PlatformProfile } from "../types/platform";

// Safe insets are Meta's published Reels ad guidance: "Consider leaving at least
// 14% of the top, 35% of the bottom, and 6% on each side of your asset free from
// text, logos, or other important creative elements." Zone rects are estimated
// from the app UI and only drive the mock chrome and extra exclusions.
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
  lastVerifiedDate: "2026-12-28",
  verified: true,
  source: { title: "Meta ads guide: Instagram Reels video", url: "https://www.facebook.com/business/ads-guide/update/video/instagram-reels" },
  notes: "Margins match Meta's Reels ad guidance. UI positions are estimated.",
};
