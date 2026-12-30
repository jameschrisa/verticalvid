import { describe, expect, it } from "vitest";
import { PLATFORM_ORDER, PROFILES } from "../profiles";
import { buildScene } from "./scene";
import { DESIGN_H, bufferHeight, intersectRects, captionRectFromMeasure, computeStageSize, effectiveSafeRect, regionOutline, resolveZones, safeFraction, safeRegion } from "./geometry";

describe("stage size", () => {
  it("is exactly 9:16 and independent of platform (fit)", () => {
    const s = computeStageSize({ w: 1000, h: 800 }, "fit", null);
    expect(s.h / s.w).toBeCloseTo(16 / 9, 2);
  });
  it("100% and 50% follow the 9:16 cover buffer of the media", () => {
    expect(computeStageSize({ w: 1, h: 1 }, 1, { w: 1080, h: 1920 })).toEqual({ w: 1080, h: 1920 });
    expect(computeStageSize({ w: 1, h: 1 }, 0.5, { w: 1080, h: 1920 })).toEqual({ w: 540, h: 960 });
    expect(bufferHeight({ w: 1920, h: 1080 })).toBe(1080);
    expect(bufferHeight({ w: 720, h: 1600 })).toBe(1280);
  });
});

describe("caption zone", () => {
  const base = PROFILES.reels.exclusionZones.find((z) => z.kind === "caption")!.rect;
  it("keeps its bottom edge and grows upward with measured text", () => {
    const one = captionRectFromMeasure(base, 60);
    const four = captionRectFromMeasure(base, 120);
    expect(one.y + one.h).toBeCloseTo(base.y + base.h);
    expect(four.y + four.h).toBeCloseTo(base.y + base.h);
    expect(four.h).toBeGreaterThan(one.h);
    expect(four.h).toBeCloseTo(120 / DESIGN_H);
  });
  it("falls back to the profile rect when nothing is measured", () => {
    expect(captionRectFromMeasure(base, undefined)).toEqual(base);
  });
  it("pulls the safe rect bottom up when a tall caption crosses the inset line", () => {
    const p = PROFILES.tiktok;
    const short = effectiveSafeRect(p, resolveZones(p, 40));
    const tall = effectiveSafeRect(p, resolveZones(p, 260));
    expect(tall.y + tall.h).toBeLessThan(short.y + short.h);
  });
});

describe("profiles", () => {
  it.each(PLATFORM_ORDER)("%s is well formed", (id) => {
    const p = PROFILES[id];
    expect(p.id).toBe(id);
    expect(p.aspectRatio).toBe("9:16");
    expect(p.lastVerifiedDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    const { top, right, bottom, left } = p.safeInsetsNorm;
    expect(top + bottom).toBeLessThan(1);
    expect(left + right).toBeLessThan(1);
    for (const z of p.exclusionZones) {
      for (const v of [z.rect.x, z.rect.y, z.rect.w, z.rect.h]) expect(v).toBeGreaterThanOrEqual(0);
      expect(z.rect.x + z.rect.w).toBeLessThanOrEqual(1 + 1e-9);
      expect(z.rect.y + z.rect.h).toBeLessThanOrEqual(1 + 1e-9);
    }
    expect(p.exclusionZones.filter((z) => z.kind === "caption")).toHaveLength(1);
  });
  it("IG Feed crop is exactly 4:5 inside a 9:16 frame", () => {
    const zones = PROFILES.ig_feed.exclusionZones;
    const visibleH = 1 - zones[0].rect.h - zones[1].rect.h; // fraction of 1920
    expect((1080 / (visibleH * 1920))).toBeCloseTo(4 / 5, 5);
  });
  it.each(PLATFORM_ORDER)("%s cites an https source if verified", (id) => {
    const p = PROFILES[id];
    if (p.verified) expect(p.source?.url).toMatch(/^https:\/\//);
  });
  // Platforms move their UI. This fails on purpose when a check goes stale,
  // so someone re-reads the source and bumps lastVerifiedDate.
  it.each(PLATFORM_ORDER)("%s margins were checked in the last 90 days", (id) => {
    const age = (Date.now() - Date.parse(PROFILES[id].lastVerifiedDate)) / 86_400_000;
    expect(age).toBeLessThan(90);
  });
  it("official templates convert to the published pixels on 1080x1920", () => {
    const px = (id: keyof typeof PROFILES) => {
      const i = PROFILES[id].safeInsetsNorm;
      return [i.top * 1920, i.right * 1080, i.bottom * 1920, i.left * 1080].map((v) => Math.round(v));
    };
    expect(px("reels")).toEqual([269, 65, 672, 65]); // 14% / 6% / 35% / 6%
    expect(px("tiktok")).toEqual([240, 120, 660, 120]); // 720x1280 template x1.5
    expect(px("shorts")).toEqual([288, 192, 672, 48]);
    const col = PROFILES.tiktok.exclusionZones.find((z) => z.kind === "ad_overlay")!.rect;
    expect([col.x * 1080, col.y * 1920, (1 - col.x) * 1080].map(Math.round)).toEqual([780, 840, 300]);
  });
  it("shortcuts are unique 1 to 4", () => {
    expect(PLATFORM_ORDER.map((id) => PROFILES[id].shortcut)).toEqual(["1", "2", "3", "4"]);
  });
});

describe("safe region (stricter of margins and UI zones)", () => {
  it("cuts UI zones out of the margin rect", () => {
    const p = PROFILES.reels;
    const zones = resolveZones(p);
    const margins = effectiveSafeRect(p, zones);
    const region = safeRegion(margins, zones);
    // Reels right rail (x .86-1, y .5-.9) overlaps the margin rect (right edge .94) from y .5 to .65.
    expect(safeFraction(region)).toBeCloseTo(margins.w * margins.h - 0.08 * 0.15, 6);
  });
  it("never marks a cell under a zone as safe", () => {
    for (const id of PLATFORM_ORDER) {
      const p = PROFILES[id];
      const zones = resolveZones(p);
      const { xs, ys, safe } = safeRegion(effectiveSafeRect(p, zones), zones);
      safe.forEach((row, r) =>
        row.forEach((s, c) => {
          if (!s) return;
          const cx = (xs[c] + xs[c + 1]) / 2, cy = (ys[r] + ys[r + 1]) / 2;
          for (const z of zones) expect(cx > z.rect.x && cx < z.rect.x + z.rect.w && cy > z.rect.y && cy < z.rect.y + z.rect.h).toBe(false);
        }),
      );
    }
  });
  it("outlines a plain rectangle with four segments", () => {
    const r = safeRegion({ x: 0.1, y: 0.1, w: 0.8, h: 0.8 }, []);
    expect(regionOutline(r)).toHaveLength(4);
  });
  it("outlines a notched rectangle with six segments", () => {
    const r = safeRegion({ x: 0, y: 0, w: 1, h: 1 }, [{ id: "z", kind: "right_rail", rect: { x: 0.8, y: 0.5, w: 0.2, h: 0.5 } }]);
    expect(regionOutline(r)).toHaveLength(6);
  });
});

describe("all view", () => {
  const frac = (v: Parameters<typeof buildScene>[0]) => {
    const s = buildScene(v, {}, false);
    return safeFraction(safeRegion(s.margins, s.zones));
  };
  it("intersects rects and returns zero size when they miss", () => {
    const r = intersectRects([{ x: 0, y: 0, w: 0.6, h: 0.6 }, { x: 0.4, y: 0.2, w: 0.6, h: 0.6 }]);
    [r.x, r.y, r.w, r.h].forEach((v, i) => expect(v).toBeCloseTo([0.4, 0.2, 0.2, 0.4][i], 9));
    expect(intersectRects([{ x: 0, y: 0, w: 0.2, h: 0.2 }, { x: 0.5, y: 0.5, w: 0.2, h: 0.2 }]).w).toBe(0);
  });
  it("is never more than any single platform", () => {
    const all = frac("all");
    expect(all).toBeGreaterThan(0);
    for (const id of ["reels", "tiktok", "shorts"] as const) expect(all).toBeLessThanOrEqual(frac(id) + 1e-9);
  });
  it("marks a point safe only when every platform does", () => {
    const scenes = (["reels", "tiktok", "shorts"] as const).map((id) => buildScene(id, {}, false));
    const all = buildScene("all", {}, false);
    const isSafe = (s: ReturnType<typeof buildScene>, x: number, y: number) => {
      const { xs, ys, safe } = safeRegion(s.margins, s.zones);
      const c = xs.findIndex((v, i) => x >= v && x < xs[i + 1]);
      const r = ys.findIndex((v, i) => y >= v && y < ys[i + 1]);
      return c >= 0 && r >= 0 && safe[r][c];
    };
    for (let x = 0.01; x < 1; x += 0.02)
      for (let y = 0.01; y < 1; y += 0.02) expect(isSafe(all, x, y)).toBe(scenes.every((s) => isSafe(s, x, y)));
  });
});
