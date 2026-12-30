import { useCallback, useEffect, useRef, useState } from "react";
import { Download, FolderOpen, Keyboard } from "lucide-react";
import type { PlatformId, View } from "./types/platform";
import { PLATFORM_ORDER, PROFILES } from "./profiles";
import { Stage, type DeviceFrame, type Framing, type Layers, type Media, type Notice } from "./components/Stage";
import { Transport } from "./components/Transport";
import { Inspector } from "./components/Inspector";
import type { Metadata } from "./components/chrome/shared";
import { DEFAULT_FPS, formatTimecode, stepFrame } from "./lib/timecode";
import { canvasToPng, exportFileName } from "./lib/exportFrame";
import type { Size, Zoom } from "./lib/geometry";

const DEFAULT_META: Metadata = {
  handle: "yourhandle",
  caption: "A simple way to frame your next clip so nothing important sits under the platform UI.",
  captionLines: 2,
  audioTitle: "Original audio",
  ctaLabel: "Follow",
};

const ACCEPT = "video/*,image/*";

function isTypingTarget(t: EventTarget | null) {
  const el = t as HTMLElement | null;
  return !!el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT" || el.isContentEditable);
}

/** Controls that own Space (activate) or arrows (radio groups) themselves. */
function ownsKey(t: EventTarget | null, key: string) {
  const el = t as HTMLElement | null;
  if (!el) return false;
  const role = el.getAttribute("role");
  if (key === " ") return el.tagName === "BUTTON" || el.tagName === "A" || role === "switch" || role === "radio";
  return role === "radio";
}

export default function App() {
  const [platform, setPlatform] = useState<PlatformId>("reels");
  const [allView, setAllView] = useState(false);
  const view: View = allView ? "all" : platform;
  const selectView = useCallback((v: View) => {
    if (v === "all") setAllView(true);
    else {
      setPlatform(v);
      setAllView(false);
    }
  }, []);
  const [layers, setLayers] = useState<Layers>({ chrome: true, guides: true, grid: true, dim: false });
  const [device, setDevice] = useState<DeviceFrame>("edge");
  const [framing, setFraming] = useState<Framing>("fill");
  const [meta, setMeta] = useState<Metadata>(DEFAULT_META);
  const [zoom, setZoom] = useState<Zoom>("fit");
  const [media, setMedia] = useState<Media | null>(null);
  const [fps, setFps] = useState(DEFAULT_FPS);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [showKeys, setShowKeys] = useState(false);
  const [safe, setSafe] = useState<{ view: View; frac: number } | null>(null);
  const announcedRef = useRef<View | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const renderRef = useRef<(() => Promise<HTMLCanvasElement>) | null>(null);
  const [exporting, setExporting] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const keysRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const loadMedia = useCallback((url: string, kind: Media["kind"], name: string) => {
    setMedia((prev) => {
      if (prev?.url.startsWith("blob:")) URL.revokeObjectURL(prev.url);
      return { url, kind, name, size: null };
    });
    setFps(DEFAULT_FPS);
    setNotice(null);
  }, []);

  const loadFile = useCallback(
    (f: File) => {
      // Trust boundary: only accept files the browser identifies as video or image.
      const kind = f.type.startsWith("video/") ? "video" : f.type.startsWith("image/") ? "image" : null;
      if (!kind) {
        setNotice({
          message: "That file isn't a video or image.",
          detail: `"${f.name}" can't be previewed. Use an MP4, MOV, WebM, PNG or JPG.`,
        });
        return;
      }
      loadMedia(URL.createObjectURL(f), kind, f.name);
    },
    [loadMedia],
  );

  const exportPng = useCallback(async () => {
    if (!media || !renderRef.current || exporting) return;
    setExporting(true);
    try {
      const v = videoRef.current;
      const tc = media.kind === "video" && v ? formatTimecode(v.currentTime, fps).replace(/:/g, "-") : "still";
      const blob = await canvasToPng(await renderRef.current());
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = exportFileName(media.name, view, tc);
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setAnnouncement(`Exported ${a.download}`);
    } catch (err) {
      setNotice({ message: "Export failed.", detail: err instanceof Error ? err.message : String(err) });
    } finally {
      setExporting(false);
    }
  }, [media, fps, view, exporting]);

  const toggleLayer = useCallback((k: keyof Layers) => setLayers((l) => ({ ...l, [k]: !l[k] })), []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target) || ownsKey(e.target, e.key) || e.metaKey || e.ctrlKey || e.altKey) return;
      const v = videoRef.current;
      const idx = ["1", "2", "3", "4"].indexOf(e.key);
      if (idx >= 0) {
        selectView(PLATFORM_ORDER[idx]);
      } else if (e.key === "5") {
        selectView("all");
      } else if (e.key === "e" || e.key === "E") {
        void exportPng();
      } else if (e.key === "g" || e.key === "G") {
        setLayers((l) => {
          const next = !(l.guides || l.grid);
          setAnnouncement(next ? "Guides and grid on" : "Guides and grid off");
          return { ...l, guides: next, grid: next };
        });
      } else if (e.key === "o" || e.key === "O") {
        setLayers((l) => {
          setAnnouncement(l.chrome ? "UI chrome off" : "UI chrome on");
          return { ...l, chrome: !l.chrome };
        });
      } else if (e.key === " ") {
        e.preventDefault();
        if (v) void (v.paused ? v.play() : v.pause());
      } else if ((e.key === "ArrowLeft" || e.key === "ArrowRight") && v) {
        e.preventDefault();
        v.pause();
        const n = (e.key === "ArrowLeft" ? -1 : 1) * (e.shiftKey ? 10 : 1);
        v.currentTime = stepFrame(v.currentTime, fps, n, v.duration);
      } else if (e.key === "?") {
        setShowKeys((s) => !s);
      } else if (e.key === "Escape") {
        setShowKeys(false);
      } else {
        return;
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [fps, selectView, exportPng]);

  useEffect(() => {
    if (!showKeys) return;
    const close = (e: PointerEvent) => {
      if (!keysRef.current?.contains(e.target as Node)) setShowKeys(false);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [showKeys]);

  // Announce platform switches with the answer that matters: how much of the frame is safe.
  // The stage reports the fraction after it has laid out the new platform, so wait for
  // that report instead of reading the previous platform's value.
  const pct = Math.round((safe?.frac ?? 0) * 100);
  useEffect(() => {
    if (!safe || safe.view === announcedRef.current) return;
    announcedRef.current = safe.view;
    const pctNow = Math.round(safe.frac * 100);
    if (safe.view === "all") {
      setAnnouncement(`All platforms. ${pctNow}% of the frame is safe on Reels, TikTok and Shorts.`);
      return;
    }
    const p = PROFILES[safe.view];
    setAnnouncement(`${p.label}. ${pctNow}% of the frame is safe.${p.verified ? "" : " Unofficial margins."}`);
  }, [safe]);

  const onMediaError = useCallback((kind: Media["kind"]) => {
    setNotice(
      kind === "video"
        ? { message: "This browser can't play this video.", detail: "It may use HEVC or ProRes. Export an H.264 MP4, or open the app in Safari." }
        : { message: "This image couldn't be loaded.", detail: "The file may be damaged or in a format this browser can't read." },
    );
  }, []);

  const onMediaSize = useCallback((s: Size) => setMedia((m) => (m ? { ...m, size: s } : m)), []);

  return (
    <div className="flex h-full flex-col bg-base text-ink">
      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>
      <header className="flex h-12 shrink-0 items-center gap-3 border-b border-line bg-panel px-4">
        <span className="flex h-6 w-6 items-center justify-center rounded-md border border-accent/60 text-accent">
          <span className="h-3 w-2 rounded-[2px] border border-current" />
        </span>
        <h1 className="text-[14px] font-semibold">Safe-Zone Preview</h1>
        <span className="ml-4 truncate text-[12.5px] text-mute" title={media?.name}>
          {media ? media.name : "No media loaded"}
        </span>
        {media?.size && (
          <span className="text-[11.5px] tabular-nums text-mute">
            {media.size.w}×{media.size.h}
          </span>
        )}
        <span className="text-[12px] text-mute">9:16 stage</span>
        <div className="ml-auto flex items-center gap-1">
          <button className="btn-ghost" onClick={() => fileRef.current?.click()}>
            <FolderOpen size={14} /> Open
          </button>
          <button
            className="btn-ghost disabled:opacity-40"
            onClick={() => void exportPng()}
            disabled={!media || exporting}
            title="Save the current frame with the visible layers as a 1080x1920 PNG (E)"
            aria-keyshortcuts="E"
          >
            <Download size={14} /> {exporting ? "Exporting" : "Export PNG"}
          </button>
          <div className="relative" ref={keysRef}>
            <button className="icon-btn" aria-label="Keyboard shortcuts" aria-expanded={showKeys} onClick={() => setShowKeys((s) => !s)}>
              <Keyboard size={17} />
            </button>
            {showKeys && <ShortcutSheet />}
          </div>
        </div>
        <input
          ref={fileRef}
          type="file"
          accept={ACCEPT}
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) loadFile(f);
            e.target.value = "";
          }}
        />
      </header>

      <div className="flex min-h-0 flex-1">
        <main className="flex min-w-0 flex-1 flex-col">
          <Stage
            view={view}
            stageRef={stageRef}
            renderRef={renderRef}
            platform={platform}
            layers={layers}
            device={device}
            framing={framing}
            meta={meta}
            zoom={zoom}
            media={media}
            videoRef={videoRef}
            onMediaSize={onMediaSize}
            onPickFile={() => fileRef.current?.click()}
            onDropFile={loadFile}
            onUseTestPattern={() => loadMedia("/test-pattern.mp4", "video", "test-pattern.mp4")}
            notice={notice}
            onDismissNotice={() => setNotice(null)}
            onMediaError={onMediaError}
            onSafeFraction={setSafe}
          />
          <Transport
            videoRef={videoRef}
            mediaKey={media?.url ?? null}
            isVideo={media?.kind === "video"}
            fps={fps}
            onFps={setFps}
            zoom={zoom}
            onZoom={setZoom}
          />
        </main>
        <Inspector
          view={view}
          onView={selectView}
          layers={layers}
          onLayer={toggleLayer}
          device={device}
          onDevice={setDevice}
          framing={framing}
          onFraming={setFraming}
          meta={meta}
          onMeta={(m) => setMeta((prev) => ({ ...prev, ...m }))}
          onResetMeta={() => setMeta(DEFAULT_META)}
          safePct={pct}
        />
      </div>
    </div>
  );
}

function ShortcutSheet() {
  const rows: [string, string][] = [
    ["1 to 4", "Reels, TikTok, Shorts, IG Feed"],
    ["5", "All: safe on Reels, TikTok and Shorts"],
    ["E", "Export the current frame as PNG"],
    ["G", "Toggle guides and grid"],
    ["O", "Toggle UI chrome"],
    ["Space", "Play / pause"],
    ["← →", "Step one frame (Shift: 10)"],
    ["?", "Show this sheet"],
  ];
  return (
    <div className="absolute right-0 top-10 z-30 w-72 rounded-lg border border-line bg-panel p-3 shadow-2xl">
      <p className="mb-2 text-[12.5px] font-semibold">Keyboard shortcuts</p>
      {rows.map(([k, d]) => (
        <div key={k} className="flex items-center gap-3 py-1 text-[12.5px]">
          <kbd className="min-w-14 rounded border border-line px-1.5 py-0.5 text-center text-[12px] text-ink">{k}</kbd>
          <span className="text-mute">{d}</span>
        </div>
      ))}
    </div>
  );
}
