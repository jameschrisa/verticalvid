export type PlatformId = "reels" | "tiktok" | "shorts" | "ig_feed";

export interface RectNorm {
  x: number; // [0..1]
  y: number; // [0..1]
  w: number; // [0..1]
  h: number; // [0..1]
}

export type ExclusionKind = "header" | "right_rail" | "caption" | "audio" | "cta" | "home_bar";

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
  lastVerifiedDate: string; // ISO YYYY-MM-DD for UI-drift tracking
  /** false = values are estimates from public guidance, not measured against the live app. */
  verified: boolean;
  notes: string;
}
