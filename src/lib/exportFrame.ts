import { DESIGN_H, DESIGN_W } from "./geometry";
import type { GuideScene } from "./scene";
import { drawDim, drawGuides, prepareScene, type GuideLayers } from "../components/GuideCanvas";
import { rasterizeElement } from "./rasterize";

export const EXPORT_W = 1080;
export const EXPORT_H = 1920;

export interface ExportInput {
  media: HTMLVideoElement | HTMLImageElement;
  framing: "fill" | "fit";
  scene: GuideScene;
  layers: GuideLayers;
  /** The mock platform UI root, or null to leave it out. */
  chrome: HTMLElement | null;
  /** On-screen stage width in CSS px, so line weights and labels match what the user sees. */
  stageW: number;
}

function sourceSize(m: HTMLVideoElement | HTMLImageElement) {
  return m instanceof HTMLVideoElement ? { w: m.videoWidth, h: m.videoHeight } : { w: m.naturalWidth, h: m.naturalHeight };
}

/** Renders the current frame with the same layers as the stage, at 1080x1920. */
export async function renderFrame({ media, framing, scene, layers, chrome, stageW }: ExportInput): Promise<HTMLCanvasElement> {
  const W = EXPORT_W, H = EXPORT_H;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is not available in this browser.");

  ctx.fillStyle = "#050607";
  ctx.fillRect(0, 0, W, H);
  const src = sourceSize(media);
  if (src.w && src.h) {
    const s = framing === "fill" ? Math.max(W / src.w, H / src.h) : Math.min(W / src.w, H / src.h);
    const dw = src.w * s, dh = src.h * s;
    ctx.drawImage(media, (W - dw) / 2, (H - dh) / 2, dw, dh);
  }

  const dpr = W / stageW;
  const prepared = prepareScene(scene);
  if (layers.dim) drawDim(ctx, W, H, dpr, prepared);
  if (chrome) ctx.drawImage(await rasterizeElement(chrome, DESIGN_W, DESIGN_H, W / DESIGN_W), 0, 0, W, H);
  drawGuides(ctx, W, H, dpr, prepared, layers);
  return canvas;
}

export function canvasToPng(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("The browser could not encode the PNG."))), "image/png"),
  );
}

/** Safe file name: "<media>-<view>-<timecode>.png" with anything odd replaced. */
export function exportFileName(mediaName: string, view: string, timecode: string) {
  const base = mediaName.replace(/\.[^.]+$/, "") || "frame";
  return `${base}-${view}-${timecode}`.replace(/[^\w.-]+/g, "_").slice(0, 120) + ".png";
}
