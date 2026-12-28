import { useEffect, useMemo, useRef } from "react";
import type { ExclusionKind, ExclusionZone, PlatformId, RectNorm } from "../types/platform";
import { regionOutline, safeRegion, type SafeRegion, type Segment } from "../lib/geometry";
import { FADE_MS } from "./ChromeLayers";

export interface GuideScene {
  platform: PlatformId;
  zones: ExclusionZone[];
  /** Platform margins (already pulled up by an expanded caption). */
  margins: RectNorm;
  color: string;
}

export interface GuideLayers {
  guides: boolean;
  grid: boolean;
  dim: boolean;
}

/** "dim" sits under the chrome so the chrome stays legible; "guides" sits on top. */
export type GuidePass = "dim" | "guides";

const MARGIN = 0.05;
const HALO = "rgba(0, 0, 0, 0.55)";

export const ZONE_LABEL: Record<ExclusionKind, string> = {
  header: "Top bar",
  right_rail: "Action rail",
  caption: "Caption",
  audio: "Audio",
  cta: "Button",
  home_bar: "System UI",
  ad_overlay: "Ad overlay",
};

function hexA(hex: string, a: number) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
}

/** Strokes a path twice: a dark halo underneath so guides survive light or same-colour footage. */
function haloStroke(ctx: CanvasRenderingContext2D, path: Path2D, color: string, width: number, dash: number[] = []) {
  ctx.setLineDash(dash);
  ctx.lineWidth = width + 2 * (width / 1.5);
  ctx.strokeStyle = HALO;
  ctx.stroke(path);
  ctx.lineWidth = width;
  ctx.strokeStyle = color;
  ctx.stroke(path);
  ctx.setLineDash([]);
}

interface Prepared {
  scene: GuideScene;
  region: SafeRegion;
  outline: Segment[];
}

function drawDim(ctx: CanvasRenderingContext2D, W: number, H: number, dpr: number, p: Prepared) {
  const { xs, ys, safe } = p.region;
  const unsafe = new Path2D();
  safe.forEach((row, r) =>
    row.forEach((s, c) => {
      if (!s) unsafe.rect(xs[c] * W, ys[r] * H, (xs[c + 1] - xs[c]) * W, (ys[r + 1] - ys[r]) * H);
    }),
  );
  ctx.fillStyle = "rgba(5, 7, 10, 0.55)";
  ctx.fill(unsafe);
  ctx.save();
  ctx.clip(unsafe);
  ctx.strokeStyle = hexA(p.scene.color, 0.22);
  ctx.lineWidth = 1 * dpr;
  const step = 8 * dpr;
  ctx.beginPath();
  for (let k = -H; k < W; k += step) {
    ctx.moveTo(k, H);
    ctx.lineTo(k + H, 0);
  }
  ctx.stroke();
  ctx.restore();
}

function drawGuides(ctx: CanvasRenderingContext2D, W: number, H: number, dpr: number, p: Prepared, layers: GuideLayers) {
  const px = (v: number) => Math.round(v) + 0.5;
  const color = p.scene.color;

  if (layers.grid) {
    const thirds = new Path2D();
    for (const f of [1 / 3, 2 / 3]) {
      thirds.moveTo(px(W * f), 0);
      thirds.lineTo(px(W * f), H);
      thirds.moveTo(0, px(H * f));
      thirds.lineTo(W, px(H * f));
    }
    haloStroke(ctx, thirds, hexA(color, 0.7), 1 * dpr);
    const arm = 8 * dpr;
    const cross = new Path2D();
    cross.moveTo(px(W / 2 - arm), px(H / 2));
    cross.lineTo(px(W / 2 + arm), px(H / 2));
    cross.moveTo(px(W / 2), px(H / 2 - arm));
    cross.lineTo(px(W / 2), px(H / 2 + arm));
    haloStroke(ctx, cross, hexA(color, 0.8), 1 * dpr);
    const margin = new Path2D();
    margin.rect(px(W * MARGIN), px(H * MARGIN), Math.round(W * (1 - 2 * MARGIN)), Math.round(H * (1 - 2 * MARGIN)));
    ctx.strokeStyle = hexA(color, 0.4);
    ctx.lineWidth = 1 * dpr;
    ctx.setLineDash([1.5 * dpr, 3 * dpr]);
    ctx.stroke(margin);
    ctx.setLineDash([]);
  }

  if (layers.guides) {
    // UI zones: thin solid outline, plain-language label.
    const zonePath = new Path2D();
    for (const z of p.scene.zones) zonePath.rect(px(z.rect.x * W), px(z.rect.y * H), Math.round(z.rect.w * W) - 1, Math.round(z.rect.h * H) - 1);
    haloStroke(ctx, zonePath, hexA(color, 0.55), 1 * dpr);

    if (W / dpr > 220) {
      ctx.font = `600 ${9.5 * dpr}px ui-sans-serif, system-ui, sans-serif`;
      ctx.textBaseline = "middle";
      const seen = new Set<string>();
      for (const z of p.scene.zones) {
        const label = z.label ?? ZONE_LABEL[z.kind];
        const x = z.rect.x * W, y = z.rect.y * H, w = z.rect.w * W, h = z.rect.h * H;
        if (z.id.startsWith("device-") || h < 16 * dpr || seen.has(label + Math.round(y))) continue;
        seen.add(label + Math.round(y));
        const tw = ctx.measureText(label).width + 8 * dpr;
        const th = 14 * dpr;
        const lx = Math.max(2 * dpr, Math.min(x + 3 * dpr, x + w - tw - 3 * dpr));
        // Zones touching the top edge label at their bottom, clear of status bars and headers.
        const ly = y < 1 ? y + h - th - 3 * dpr : y + 3 * dpr;
        ctx.fillStyle = "rgba(4, 10, 14, 0.82)";
        ctx.beginPath();
        ctx.roundRect(lx, ly, tw, th, 3 * dpr);
        ctx.fill();
        ctx.fillStyle = hexA(color, 1);
        ctx.fillText(label, lx + 4 * dpr, ly + th / 2 + 0.5 * dpr);
      }
    }

    // Safe area: dashed outline of (margins minus UI zones).
    const safePath = new Path2D();
    for (const s of p.outline) {
      safePath.moveTo(px(s.x1 * W), px(s.y1 * H));
      safePath.lineTo(px(s.x2 * W), px(s.y2 * H));
    }
    haloStroke(ctx, safePath, hexA(color, 1), 1.5 * dpr, [6 * dpr, 4 * dpr]);
  }
}

/**
 * One canvas pass. Redraws only when inputs change (not per video frame).
 * Platform switches cross-fade old and new scenes over FADE_MS; other changes draw at once.
 */
export function GuideCanvas({
  width,
  height,
  scene,
  layers,
  pass,
}: {
  width: number;
  height: number;
  scene: GuideScene;
  layers: GuideLayers;
  pass: GuidePass;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const shown = useRef<Prepared | null>(null);
  const fade = useRef<{ from: Prepared; start: number; raf: number } | null>(null);
  const prepared = useMemo<Prepared>(() => {
    const region = safeRegion(scene.margins, scene.zones);
    return { scene, region, outline: regionOutline(region) };
  }, [scene]);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    const W = Math.round(width * dpr), H = Math.round(height * dpr);
    if (canvas.width !== W) canvas.width = W;
    if (canvas.height !== H) canvas.height = H;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prev = shown.current;
    shown.current = prepared;
    if (prev && prev.scene.platform !== prepared.scene.platform) {
      if (fade.current) cancelAnimationFrame(fade.current.raf);
      fade.current = { from: prev, start: performance.now(), raf: 0 };
    }

    const draw = (p: Prepared, alpha: number) => {
      if (alpha <= 0) return;
      ctx.save();
      ctx.globalAlpha = alpha;
      if (pass === "dim") {
        if (layers.dim) drawDim(ctx, W, H, dpr, p);
      } else drawGuides(ctx, W, H, dpr, p, layers);
      ctx.restore();
    };

    const frame = () => {
      ctx.clearRect(0, 0, W, H);
      const f = fade.current;
      if (f) {
        const t = Math.min(1, (performance.now() - f.start) / FADE_MS);
        const e = 1 - Math.pow(1 - t, 3); // ease-out
        draw(f.from, 1 - e);
        draw(prepared, e);
        if (t < 1) {
          f.raf = requestAnimationFrame(frame);
          return;
        }
        fade.current = null;
        ctx.clearRect(0, 0, W, H);
      }
      draw(prepared, 1);
    };
    frame();
    return () => {
      if (fade.current) cancelAnimationFrame(fade.current.raf);
    };
  }, [width, height, prepared, layers, pass]);

  return <canvas ref={ref} className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true" />;
}
