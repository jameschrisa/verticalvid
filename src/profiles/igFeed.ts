import type { PlatformProfile } from "../types/platform";

// Extension profile. A 9:16 video in the IG feed shows as a 4:5 centre crop,
// so everything above and below that crop is treated as occluded.
// 4:5 at full width of a 9:16 frame: h = (5/4) * (9/16) = 0.703, top = 0.1484.
const CROP_TOP = (1 - (5 / 4) * (9 / 16)) / 2;

export const igFeed: PlatformProfile = {
  id: "ig_feed",
  label: "IG Feed",
  shortcut: "4",
  aspectRatio: "9:16",
  cropAspect: "4:5",
  safeInsetsNorm: { top: CROP_TOP + 0.02, right: 0.04, bottom: CROP_TOP + 0.02, left: 0.04 },
  exclusionZones: [
    { id: "feed-header", kind: "header", label: "Outside 4:5 crop", rect: { x: 0, y: 0, w: 1, h: CROP_TOP } },
    { id: "feed-caption", kind: "caption", label: "Outside 4:5 crop", rect: { x: 0, y: 1 - CROP_TOP, w: 1, h: CROP_TOP } },
  ],
  chromeTheme: "light",
  guideColor: "#22D3EE",
  lastVerifiedDate: "2026-12-28",
  verified: false,
  notes: "Assumption: Meta does not document how a 9:16 video is cropped in the feed. The 4:5 crop is common practice, not official.",
};
