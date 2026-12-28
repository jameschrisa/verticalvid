import { useEffect, useRef, useState, type RefObject } from "react";
import { Pause, Play, StepBack, StepForward, Volume2, VolumeX } from "lucide-react";
import { estimateFps, formatTimecode, stepFrame } from "../lib/timecode";
import type { Zoom } from "../lib/geometry";

type FrameCallbackVideo = HTMLVideoElement & {
  requestVideoFrameCallback?: (cb: (now: number, meta: { mediaTime: number }) => void) => number;
  cancelVideoFrameCallback?: (id: number) => void;
};

export function Transport({
  videoRef,
  mediaKey,
  isVideo,
  fps,
  onFps,
  zoom,
  onZoom,
}: {
  videoRef: RefObject<HTMLVideoElement | null>;
  mediaKey: string | null;
  isVideo: boolean;
  fps: number;
  onFps: (fps: number) => void;
  zoom: Zoom;
  onZoom: (z: Zoom) => void;
}) {
  const [t, setT] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(1);
  const intervals = useRef<number[]>([]);

  useEffect(() => {
    const v = videoRef.current as FrameCallbackVideo | null;
    setT(0);
    setDuration(0);
    setPlaying(false);
    intervals.current = [];
    if (!v || !isVideo) return;

    const sync = () => {
      setT(v.currentTime);
      setDuration(Number.isFinite(v.duration) ? v.duration : 0);
      setPlaying(!v.paused);
      setMuted(v.muted);
      setVolume(v.volume);
    };
    const events = ["loadedmetadata", "play", "pause", "seeked", "timeupdate", "volumechange", "durationchange"];
    events.forEach((e) => v.addEventListener(e, sync));
    sync();

    // Smooth timecode while playing, plus frame-rate estimation from presented frames.
    let raf = 0;
    let vfc = 0;
    let lastMedia = -1;
    const tick = () => {
      setT(v.currentTime);
      raf = requestAnimationFrame(tick);
    };
    const onFrame = (_now: number, meta: { mediaTime: number }) => {
      if (lastMedia >= 0 && !v.paused) {
        const d = meta.mediaTime - lastMedia;
        if (intervals.current.length < 120) {
          intervals.current.push(d);
          if (intervals.current.length === 30 || intervals.current.length === 120) {
            const est = estimateFps(intervals.current);
            if (est) onFps(est);
          }
        }
      }
      lastMedia = meta.mediaTime;
      vfc = v.requestVideoFrameCallback?.(onFrame) ?? 0;
    };
    vfc = v.requestVideoFrameCallback?.(onFrame) ?? 0;
    const onPlay = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(tick);
    };
    const onStop = () => {
      cancelAnimationFrame(raf);
      lastMedia = -1;
    };
    v.addEventListener("play", onPlay);
    v.addEventListener("pause", onStop);
    return () => {
      events.forEach((e) => v.removeEventListener(e, sync));
      v.removeEventListener("play", onPlay);
      v.removeEventListener("pause", onStop);
      cancelAnimationFrame(raf);
      if (vfc) v.cancelVideoFrameCallback?.(vfc);
    };
  }, [videoRef, mediaKey, isVideo, onFps]);

  const v = () => videoRef.current;
  const disabled = !isVideo;

  return (
    <div className="flex h-14 shrink-0 items-center gap-3 border-t border-line bg-panel px-4 text-[13px]">
      <button
        className="icon-btn h-9 w-9 bg-white/5"
        disabled={disabled}
        aria-label={playing ? "Pause" : "Play"}
        title="Play / pause (Space)"
        onClick={() => {
          const el = v();
          if (el) void (el.paused ? el.play() : el.pause());
        }}
      >
        {playing ? <Pause size={17} fill="currentColor" /> : <Play size={17} fill="currentColor" />}
      </button>
      <button
        className="icon-btn"
        disabled={disabled}
        aria-label="Previous frame"
        title="Previous frame (←)"
        onClick={() => {
          const el = v();
          if (el) {
            el.pause();
            el.currentTime = stepFrame(el.currentTime, fps, -1, el.duration);
          }
        }}
      >
        <StepBack size={16} />
      </button>
      <button
        className="icon-btn"
        disabled={disabled}
        aria-label="Next frame"
        title="Next frame (→)"
        onClick={() => {
          const el = v();
          if (el) {
            el.pause();
            el.currentTime = stepFrame(el.currentTime, fps, 1, el.duration);
          }
        }}
      >
        <StepForward size={16} />
      </button>

      <span className="font-mono text-[12.5px] tabular-nums text-ink">
        {formatTimecode(t, fps)} <span className="text-mute">/ {formatTimecode(duration, fps)}</span>
      </span>
      <span className="hidden text-[12px] text-mute lg:inline" title="Frame rate used for frame step and timecode. Estimated during playback.">
        {Math.round(fps * 100) / 100} fps
      </span>

      <input
        type="range"
        className="range min-w-24 flex-1"
        aria-label="Playhead"
        min={0}
        max={duration || 1}
        step="any"
        value={Math.min(t, duration || 1)}
        disabled={disabled}
        style={{ ["--p" as string]: `${duration ? (t / duration) * 100 : 0}%` }}
        onChange={(e) => {
          const el = v();
          if (el) el.currentTime = Number(e.target.value);
          setT(Number(e.target.value));
        }}
      />

      <button
        className="icon-btn"
        disabled={disabled}
        aria-label={muted ? "Unmute" : "Mute"}
        onClick={() => {
          const el = v();
          if (el) el.muted = !el.muted;
        }}
      >
        {muted || volume === 0 ? <VolumeX size={17} /> : <Volume2 size={17} />}
      </button>
      <input
        type="range"
        className="range w-20"
        aria-label="Volume"
        min={0}
        max={1}
        step={0.01}
        value={muted ? 0 : volume}
        disabled={disabled}
        style={{ ["--p" as string]: `${(muted ? 0 : volume) * 100}%` }}
        onChange={(e) => {
          const el = v();
          if (el) {
            el.volume = Number(e.target.value);
            el.muted = el.volume === 0;
          }
        }}
      />

      <div className="ml-1 flex overflow-hidden rounded-md border border-line" role="group" aria-label="Zoom">
        {([0.5, 1, "fit"] as Zoom[]).map((z) => (
          <button
            key={String(z)}
            onClick={() => onZoom(z)}
            aria-pressed={zoom === z}
            className={`px-2.5 py-1 text-[12px] ${zoom === z ? "bg-accent/15 text-accent" : "text-mute hover:text-ink"}`}
          >
            {z === "fit" ? "Fit" : `${z * 100}%`}
          </button>
        ))}
      </div>
    </div>
  );
}
