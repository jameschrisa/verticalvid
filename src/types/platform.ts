export type PlatformId = "reels" | "tiktok" | "shorts" | "ig_feed";

/** What the stage shows: one platform, or the area safe on every platform in ALL_VIEW_PLATFORMS. */
export type View = PlatformId | "all";

export interface RectNorm {
  x: number; // [0..1]
  y: number; // [0..1]
  w: number; // [0..1]
  h: number; // [0..1]
}

export type ExclusionKind = "header" | "right_rail" | "caption" | "audio" | "cta" | "home_bar" | "ad_overlay";

export interface ExclusionZone {
  id: string;
  kind: ExclusionKind;
  rect: RectNorm;
  /** Optional display label; defaults to a name for the kind. */
  label?: string;
}

export interface PlatformProfile {
  id: PlatformId;
  label: string;
  shortcut: string;
  aspectRatio: `${number}:${number}`;
  /** Optional visible crop inside the stage (IG Feed shows 9:16 media as a 4:5 crop). */
  cropAspect?: `${number}:${number}`;
  safeInsetsNorm: { top: number; right: number; bottom: number; left: number };
  exclusionZones: ExclusionZone[];
  chromeTheme: "dark_translucent" | "light";
  guideColor: string;
  lastVerifiedDate: string; // ISO YYYY-MM-DD: when safeInsetsNorm was last checked against the source
  /** true = safeInsetsNorm matches the cited official source. UI chrome positions are always estimates. */
  verified: boolean;
  /** Official page or template the safe insets come from. Required when verified. */
  source?: { title: string; url: string };
  notes: string;
}
