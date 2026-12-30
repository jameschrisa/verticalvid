import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from "react";
import { CircleAlert, FileVideo, Upload, X } from "lucide-react";
import type { PlatformId, View } from "../types/platform";
import { BEZEL_PAD, DESIGN_W, computeStageSize, safeFraction, safeRegion, type Size, type Zoom } from "../lib/geometry";
import { STATUS_INSET, buildScene, type CaptionHeights } from "../lib/scene";
import { renderFrame } from "../lib/exportFrame";
import { ChromeLayers } from "./ChromeLayers";
import { GuideCanvas, type GuideScene } from "./GuideCanvas";
import type { Metadata } from "./chrome/shared";

export interface Media {
  url: string;
  kind: "video" | "image";
  name: string;
  size: Size | null;
}

export interface Layers {
  chrome: boolean;
  guides: boolean;
  grid: boolean;
  dim: boolean;
}

export type DeviceFrame = "edge" | "bezel";
export type Framing = "fill" | "fit";

export interface Notice {
  message: string;
  detail?: string;
}

export function Stage({
  view,
  platform,
  layers,
  device,
  framing,
  meta,
  zoom,
  media,
  videoRef,
  onMediaSize,
  onPickFile,
  onDropFile,
  onUseTestPattern,
  notice,
  onDismissNotice,
  onMediaError,
  onSafeFraction,
  stageRef,
  renderRef,
}: {
  view: View;
  /** Platform whose chrome is drawn; in the All view the chrome is hidden. */
  platform: PlatformId;
  layers: Layers;
  device: DeviceFrame;
  framing: Framing;
  meta: Metadata;
  zoom: Zoom;
  media: Media | null;
  videoRef: RefObject<HTMLVideoElement | null>;
  onMediaSize: (s: Size) => void;
  onPickFile: () => void;
  onDropFile: (f: File) => void;
  onUseTestPattern: () => void;
  notice: Notice | null;
  onDismissNotice: () => void;
  onMediaError: (kind: Media["kind"]) => void;
  onSafeFraction: (s: { view: View; frac: number }) => void;
  stageRef: RefObject<HTMLDivElement | null>;
  /** Filled by the stage: renders the current frame with the visible layers at 1080x1920. */
  renderRef: RefObject<(() => Promise<HTMLCanvasElement>) | null>;
}) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const [viewport, setViewport] = useState<Size>({ w: 800, h: 600 });
  const [playing, setPlaying] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [captionH, setCaptionH] = useState<CaptionHeights>({});

  useLayoutEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setViewport({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const stage = computeStageSize(viewport, zoom, media?.size ?? null);
  const pad = Math.round(stage.w * BEZEL_PAD);
  const bezel = device === "bezel";

  const onCaptionMeasure = useCallback((id: PlatformId, h: number) => {
    setCaptionH((prev) => (Math.abs((prev[id] ?? -1) - h) < 0.5 ? prev : { ...prev, [id]: h }));
  }, []);

  const scene: GuideScene = useMemo(() => buildScene(view, captionH, bezel), [view, captionH, bezel]);

  useEffect(() => {
    onSafeFraction({ view: scene.view, frac: safeFraction(safeRegion(scene.margins, scene.zones)) });
  }, [scene, onSafeFraction]);
  const chromeShown = layers.chrome && view !== "all";
  useEffect(() => {
    renderRef.current = async () => {
      const root = stageRef.current;
      const el = media?.kind === "video" ? videoRef.current : root?.querySelector("img");
      if (!root || !el) throw new Error("Load a video or image first.");
      const chromeLayers = root.querySelectorAll<HTMLElement>(`[data-chrome-layer="${platform}"]`);
      return renderFrame({
        media: el,
        framing,
        scene,
        layers: guideLayers,
        chrome: chromeShown ? (chromeLayers[chromeLayers.length - 1] ?? null) : null,
        stageW: stage.w,
      });
    };
  });
  const guideLayers = useMemo(() => ({ guides: layers.guides, grid: layers.grid, dim: layers.dim }), [layers.guides, layers.grid, layers.dim]);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    const on = () => setPlaying(!v.paused);
    v.addEventListener("play", on);
    v.addEventListener("pause", on);
    v.addEventListener("ended", on);
    return () => {
      v.removeEventListener("play", on);
      v.removeEventListener("pause", on);
      v.removeEventListener("ended", on);
    };
  }, [videoRef, media?.url]);

  const fit = framing === "fill" ? "object-cover" : "object-contain";

  return (
    <div
      ref={viewportRef}
      className="relative min-h-0 flex-1 overflow-auto"
      onDragOver={(e) => {
        e.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragOver(false);
        const f = e.dataTransfer.files[0];
        if (f) onDropFile(f);
      }}
    >
      <div className="flex min-h-full min-w-full items-center justify-center p-6" style={{ width: "max-content" }}>
        {/* Outer box always reserves bezel padding, so the bezel toggle never moves or resizes the screen. */}
        <div
          className="relative shrink-0 transition-[background-color,box-shadow] duration-150"
          style={{
            padding: pad,
            borderRadius: bezel ? stage.w * 0.16 : 0,
            background: bezel ? "linear-gradient(160deg,#2a2d33,#0d0e10 40%,#1b1d21)" : "transparent",
            boxShadow: bezel ? "0 0 0 1px #3a3e45, inset 0 0 0 2px #050505, 0 24px 60px rgba(0,0,0,0.55)" : "none",
          }}
        >
          <div
            className="relative overflow-hidden bg-[#050607]"
            style={{ width: stage.w, height: stage.h, borderRadius: bezel ? stage.w * 0.12 : 4 }}
            data-testid="stage"
            ref={stageRef}
          >
            {media?.kind === "video" && (
              <video
                key={media.url}
                ref={videoRef}
                src={media.url}
                className={`absolute inset-0 h-full w-full ${fit}`}
                playsInline
                loop
                preload="auto"
                onLoadedMetadata={(e) => onMediaSize({ w: e.currentTarget.videoWidth, h: e.currentTarget.videoHeight })}
                onError={() => onMediaError("video")}
              />
            )}
            {media?.kind === "image" && (
              <img
                key={media.url}
                src={media.url}
                alt=""
                className={`absolute inset-0 h-full w-full ${fit}`}
                onLoad={(e) => onMediaSize({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })}
                onError={() => onMediaError("image")}
              />
            )}
            {!media && <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_35%,#2a2f38,#0d0f12_70%)]" />}

            <GuideCanvas width={stage.w} height={stage.h} scene={scene} layers={guideLayers} pass="dim" />
            <ChromeLayers
              platform={platform}
              meta={meta}
              playing={playing}
              show={chromeShown}
              scale={stage.w / DESIGN_W}
              statusInset={bezel ? STATUS_INSET : 0}
              onCaptionMeasure={onCaptionMeasure}
            />
            <GuideCanvas width={stage.w} height={stage.h} scene={scene} layers={guideLayers} pass="guides" />

            {bezel && <DeviceOverlay scale={stage.w / DESIGN_W} />}

            {!media && (
              <div className="absolute inset-x-[10%] top-[38%] flex flex-col items-center gap-3 rounded-xl border border-dashed border-white/25 bg-black/55 px-4 py-5 text-center backdrop-blur-sm">
                <FileVideo className="text-cyan-300" size={Math.max(18, stage.w * 0.07)} />
                <p className="text-sm font-medium text-white">Drop a vertical video or image</p>
                {notice && <NoticeText notice={notice} />}
                <div className="flex flex-wrap justify-center gap-2">
                  <button onClick={onPickFile} className="btn-accent">
                    <Upload size={14} /> Open file
                  </button>
                  <button onClick={onUseTestPattern} className="btn-ghost">
                    Test pattern
                  </button>
                </div>
              </div>
            )}
            {media && notice && (
              <div className="absolute inset-x-[8%] top-[38%] z-20 flex flex-col gap-3 rounded-xl border border-red-400/40 bg-[#160c0d]/95 p-4 text-left">
                <NoticeText notice={notice} />
                <div className="flex flex-wrap gap-2">
                  <button onClick={onPickFile} className="btn-accent">
                    <Upload size={14} /> Open another file
                  </button>
                  <button onClick={onDismissNotice} className="btn-ghost">
                    <X size={14} /> Dismiss
                  </button>
                </div>
              </div>
            )}
            {dragOver && <div className="absolute inset-0 z-10 border-2 border-cyan-300 bg-cyan-300/10" />}
          </div>
        </div>
      </div>
    </div>
  );
}

function NoticeText({ notice }: { notice: Notice }) {
  return (
    <div role="alert" className="flex items-start gap-2 text-left">
      <CircleAlert size={16} className="mt-0.5 shrink-0 text-red-300" />
      <div>
        <p className="text-[13px] font-medium text-red-100">{notice.message}</p>
        {notice.detail && <p className="mt-0.5 text-[12px] leading-snug text-red-100/75">{notice.detail}</p>}
      </div>
    </div>
  );
}

function DeviceOverlay({ scale }: { scale: number }) {
  return (
    <div className="pointer-events-none absolute left-0 top-0 origin-top-left" style={{ width: 360, height: 640, transform: `scale(${scale})` }}>
      <div className="absolute inset-x-0 top-0 flex h-8 items-center justify-between px-7 text-[12px] font-semibold text-white mix-blend-difference">
        <span>9:41</span>
        <span className="flex items-center gap-1">
          <span className="flex items-end gap-[1.5px]">
            {[4, 6, 8, 10].map((h) => (
              <span key={h} className="w-[2.5px] rounded-[1px] bg-white" style={{ height: h }} />
            ))}
          </span>
          <span className="ml-1 h-[10px] w-[20px] rounded-[3px] border border-white/80 p-[1px]">
            <span className="block h-full w-3/4 rounded-[1px] bg-white" />
          </span>
        </span>
      </div>
      <div className="absolute left-1/2 top-[7px] h-[22px] w-[86px] -translate-x-1/2 rounded-full bg-black" />
      <div className="absolute bottom-[6px] left-1/2 h-[4px] w-[118px] -translate-x-1/2 rounded-full bg-white/85" />
    </div>
  );
}
