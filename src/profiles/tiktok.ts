import type { PlatformProfile } from "../types/platform";

// Safe insets are read off TikTok's official In-Feed safe zone template
// ("In-Feed-Standard Version LTR"), drawn on 720x1280: top 160, bottom 440,
// left and right 80, plus a further 120px clear on the right across the lower
// 720px. TikTok notes the safe zone shrinks as the ad caption gets longer.
const PX_W = 720;
const PX_H = 1280;

export const tiktok: PlatformProfile = {
  id: "tiktok",
  label: "TikTok",
  shortcut: "2",
  aspectRatio: "9:16",
  safeInsetsNorm: { top: 160 / PX_H, right: 80 / PX_W, bottom: 440 / PX_H, left: 80 / PX_W },
  exclusionZones: [
    { id: "tiktok-header", kind: "header", rect: { x: 0, y: 0, w: 1, h: 0.085 } },
    { id: "tiktok-rail", kind: "right_rail", rect: { x: 0.85, y: 0.4, w: 0.15, h: 0.54 } },
    { id: "tiktok-caption", kind: "caption", rect: { x: 0, y: 0.82, w: 0.82, h: 0.15 } },
    {
      id: "tiktok-ad-column",
      kind: "ad_overlay",
      label: "Ad buttons",
      rect: { x: 520 / PX_W, y: (PX_H - 720) / PX_H, w: 200 / PX_W, h: 720 / PX_H },
    },
  ],
  chromeTheme: "dark_translucent",
  guideColor: "#22D3EE",
  lastVerifiedDate: "2026-12-28",
  verified: true,
  source: { title: "TikTok Ads: In-Feed ads safe zone template", url: "https://ads.tiktok.com/help/article/tiktok-auction-in-feed-ads?lang=en" },
  notes: "Margins match TikTok's In-Feed safe zone template. Longer ad captions shrink it further. UI positions are estimated.",
};
