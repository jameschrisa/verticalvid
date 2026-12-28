import type { PlatformProfile } from "../types/platform";

// Safe insets are Google's "Universal Video Ad Safe Zones" vertical example,
// 1080x1920: top 288, right 192, bottom 672, left 48. Google publishes no
// separate safe zone for organic Shorts, so the ad zone stands in for both.
const PX_W = 1080;
const PX_H = 1920;

export const shorts: PlatformProfile = {
  id: "shorts",
  label: "Shorts",
  shortcut: "3",
  aspectRatio: "9:16",
  safeInsetsNorm: { top: 288 / PX_H, right: 192 / PX_W, bottom: 672 / PX_H, left: 48 / PX_W },
  exclusionZones: [
    { id: "shorts-header", kind: "header", rect: { x: 0, y: 0, w: 1, h: 0.08 } },
    { id: "shorts-rail", kind: "right_rail", rect: { x: 0.85, y: 0.4, w: 0.15, h: 0.56 } },
    { id: "shorts-caption", kind: "caption", rect: { x: 0, y: 0.84, w: 0.83, h: 0.13 } },
  ],
  chromeTheme: "dark_translucent",
  guideColor: "#22D3EE",
  lastVerifiedDate: "2026-12-28",
  verified: true,
  source: { title: "Google: Universal Video Ad Safe Zones (PDF)", url: "https://services.google.com/fh/files/helpcenter/ytadsafezones.pdf" },
  notes: "Margins match Google's vertical video ad safe zone. No official organic Shorts zone exists. UI positions are estimated.",
};
