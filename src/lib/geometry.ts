import type { ExclusionZone, PlatformProfile, RectNorm } from "../types/platform";

/** Chrome is laid out in a fixed 360x640 design space, then scaled to the stage. */
export const DESIGN_W = 360;
export const DESIGN_H = 640;
export const STAGE_ASPECT = 9 / 16;

/** Bezel thickness as a fraction of stage width. Always reserved, so toggling the bezel never resizes the stage. */
export const BEZEL_PAD = 0.045;

export type Zoom = "fit" | 0.5 | 1;

export interface Size {
  w: number;
  h: number;
}

/** Height of the largest 9:16 buffer that fits inside the media (the cover crop). */
export function bufferHeight(media: Size | null): number {
  if (!media || media.w <= 0 || media.h <= 0) return 1920;
  return media.w / media.h >= STAGE_ASPECT ? media.h : (media.w * 16) / 9;
}

/** Stage size in CSS px. Depends only on viewport, zoom and media, never on platform or bezel state. */
export function computeStageSize(viewport: Size, zoom: Zoom, media: Size | null, margin = 48): Size {
  if (zoom === "fit") {
    const availW = Math.max(0, viewport.w - margin);
    const availH = Math.max(0, viewport.h - margin);
    const byW = availW / (1 + 2 * BEZEL_PAD);
    const byH = availH / (1 / STAGE_ASPECT + 2 * BEZEL_PAD);
    const w = Math.max(90, Math.floor(Math.min(byW, byH)));
    return { w, h: Math.round(w / STAGE_ASPECT) };
  }
  const h = Math.round(bufferHeight(media) * zoom);
  return { w: Math.round(h * STAGE_ASPECT), h };
}

export function insetsToRect(i: PlatformProfile["safeInsetsNorm"]): RectNorm {
  return { x: i.left, y: i.top, w: 1 - i.left - i.right, h: 1 - i.top - i.bottom };
}

/**
 * Caption zone grows upward from its fixed bottom edge to fit the rendered text block.
 * measuredDesignH is the block height in design units (DESIGN_H tall space).
 */
export function captionRectFromMeasure(base: RectNorm, measuredDesignH: number | undefined): RectNorm {
  if (measuredDesignH === undefined || !(measuredDesignH > 0)) return base;
  const bottom = base.y + base.h;
  const h = Math.min(bottom, measuredDesignH / DESIGN_H);
  return { x: base.x, y: bottom - h, w: base.w, h };
}

/** Profile zones with the caption zone swapped for its measured version. */
export function resolveZones(profile: PlatformProfile, measuredCaptionH?: number): ExclusionZone[] {
  return profile.exclusionZones.map((z) =>
    z.kind === "caption" ? { ...z, rect: captionRectFromMeasure(z.rect, measuredCaptionH) } : z,
  );
}

/** Safe rect from insets, pulled up when an expanded caption block reaches above the inset line. */
export function effectiveSafeRect(profile: PlatformProfile, zones: ExclusionZone[]): RectNorm {
  const insets = { ...profile.safeInsetsNorm };
  const caption = zones.find((z) => z.kind === "caption");
  if (caption) insets.bottom = Math.max(insets.bottom, 1 - caption.rect.y);
  return insetsToRect(insets);
}

/** Overlap of several rects; zero-size at the first rect's origin when they don't overlap. */
export function intersectRects(rects: RectNorm[]): RectNorm {
  const x1 = Math.max(...rects.map((r) => r.x));
  const y1 = Math.max(...rects.map((r) => r.y));
  const x2 = Math.min(...rects.map((r) => r.x + r.w));
  const y2 = Math.min(...rects.map((r) => r.y + r.h));
  return { x: x1, y: y1, w: Math.max(0, x2 - x1), h: Math.max(0, y2 - y1) };
}

export function rectToDesign(r: RectNorm) {
  return { left: r.x * DESIGN_W, top: r.y * DESIGN_H, width: r.w * DESIGN_W, height: r.h * DESIGN_H };
}

/**
 * The safe area is the stricter of both sources: inside the platform margins
 * AND clear of every UI zone. That shape is not a rectangle, so it is kept as a
 * grid of cells cut along every margin and zone edge.
 */
export interface SafeRegion {
  xs: number[]; // column edges, ascending, 0..1
  ys: number[]; // row edges, ascending, 0..1
  safe: boolean[][]; // safe[row][col]
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const inside = (r: RectNorm, x: number, y: number) => x > r.x && x < r.x + r.w && y > r.y && y < r.y + r.h;
const edges = (vals: number[]) => [...new Set([0, 1, ...vals.map(clamp01)].map((v) => Math.round(v * 1e6) / 1e6))].sort((a, b) => a - b);

export function safeRegion(margins: RectNorm, zones: ExclusionZone[]): SafeRegion {
  const xs = edges([margins.x, margins.x + margins.w, ...zones.flatMap((z) => [z.rect.x, z.rect.x + z.rect.w])]);
  const ys = edges([margins.y, margins.y + margins.h, ...zones.flatMap((z) => [z.rect.y, z.rect.y + z.rect.h])]);
  const safe = ys.slice(0, -1).map((y0, r) =>
    xs.slice(0, -1).map((x0, c) => {
      const cx = (x0 + xs[c + 1]) / 2;
      const cy = (y0 + ys[r + 1]) / 2;
      return inside(margins, cx, cy) && !zones.some((z) => inside(z.rect, cx, cy));
    }),
  );
  return { xs, ys, safe };
}

export interface Segment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

/** Outline of the safe area as merged straight segments (normalized coords). */
export function regionOutline({ xs, ys, safe }: SafeRegion): Segment[] {
  const at = (r: number, c: number) => r >= 0 && c >= 0 && r < safe.length && c < safe[0].length && safe[r][c];
  const h = new Map<number, [number, number][]>();
  const v = new Map<number, [number, number][]>();
  const push = (m: Map<number, [number, number][]>, k: number, a: number, b: number) => m.set(k, [...(m.get(k) ?? []), [a, b]]);
  for (let r = 0; r < safe.length; r++)
    for (let c = 0; c < safe[r].length; c++) {
      if (!safe[r][c]) continue;
      if (!at(r - 1, c)) push(h, ys[r], xs[c], xs[c + 1]);
      if (!at(r + 1, c)) push(h, ys[r + 1], xs[c], xs[c + 1]);
      if (!at(r, c - 1)) push(v, xs[c], ys[r], ys[r + 1]);
      if (!at(r, c + 1)) push(v, xs[c + 1], ys[r], ys[r + 1]);
    }
  const merge = (spans: [number, number][]) =>
    spans
      .sort((a, b) => a[0] - b[0])
      .reduce<[number, number][]>((acc, s) => {
        const last = acc[acc.length - 1];
        if (last && Math.abs(last[1] - s[0]) < 1e-9) last[1] = s[1];
        else acc.push([s[0], s[1]]);
        return acc;
      }, []);
  const out: Segment[] = [];
  h.forEach((spans, y) => merge(spans).forEach(([a, b]) => out.push({ x1: a, y1: y, x2: b, y2: y })));
  v.forEach((spans, x) => merge(spans).forEach(([a, b]) => out.push({ x1: x, y1: a, x2: x, y2: b })));
  return out;
}

/** Fraction of the frame that is safe (for the readout and tests). */
export function safeFraction({ xs, ys, safe }: SafeRegion): number {
  let a = 0;
  safe.forEach((row, r) => row.forEach((s, c) => s && (a += (xs[c + 1] - xs[c]) * (ys[r + 1] - ys[r]))));
  return a;
}
