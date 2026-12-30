import type { ExclusionZone, PlatformId, RectNorm, View } from "../types/platform";
import { ALL_VIEW_PLATFORMS, PROFILES } from "../profiles";
import { DESIGN_H, effectiveSafeRect, intersectRects, resolveZones } from "./geometry";

/** Everything the guide canvas needs to draw one view. */
export interface GuideScene {
  view: View;
  zones: ExclusionZone[];
  /** Safe margins (already pulled up by an expanded caption). */
  margins: RectNorm;
  color: string;
  /** All view: many overlapping zones, so outlines and labels are left out. */
  combined: boolean;
}

/** Design px the status bar pushes platform headers down in bezel mode. */
export const STATUS_INSET = 24;

/** Device overlays that exist only in bezel mode. */
export const DEVICE_ZONES: ExclusionZone[] = [
  { id: "device-status", kind: "home_bar", rect: { x: 0, y: 0, w: 1, h: 0.05 } },
  { id: "device-home", kind: "home_bar", rect: { x: 0.3, y: 0.975, w: 0.4, h: 0.025 } },
];

export const ALL_VIEW_COLOR = "#A3E635";

export type CaptionHeights = Partial<Record<PlatformId, number>>;

function platformParts(id: PlatformId, captionH: CaptionHeights, bezel: boolean) {
  const profile = PROFILES[id];
  // In bezel mode the header chrome sits below the status bar, so its zone grows by the same amount.
  const zones = resolveZones(profile, captionH[id]).map((z) =>
    bezel && z.kind === "header" && z.rect.y === 0 ? { ...z, rect: { ...z.rect, h: z.rect.h + STATUS_INSET / DESIGN_H } } : z,
  );
  return { zones, margins: effectiveSafeRect(profile, zones) };
}

/**
 * One platform: its margins minus its UI zones.
 * All: inside every platform's margins and clear of every platform's UI zones.
 */
export function buildScene(view: View, captionH: CaptionHeights, bezel: boolean): GuideScene {
  const ids = view === "all" ? ALL_VIEW_PLATFORMS : [view];
  const parts = ids.map((id) => platformParts(id, captionH, bezel));
  const zones = parts.flatMap((p) => p.zones);
  return {
    view,
    zones: bezel ? [...zones, ...DEVICE_ZONES] : zones,
    margins: intersectRects(parts.map((p) => p.margins)),
    color: view === "all" ? ALL_VIEW_COLOR : PROFILES[view].guideColor,
    combined: view === "all",
  };
}
