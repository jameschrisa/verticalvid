export const DEFAULT_FPS = 30;
const COMMON_RATES = [23.976, 24, 25, 29.97, 30, 48, 50, 59.94, 60];

const pad = (n: number) => String(n).padStart(2, "0");

/** HH:MM:SS:FF using the nominal (rounded) frame rate. */
export function formatTimecode(seconds: number, fps: number): string {
  const s = Number.isFinite(seconds) && seconds > 0 ? seconds : 0;
  const nominal = Math.round(fps);
  const totalFrames = Math.floor(s * fps + 1e-6);
  const frames = totalFrames % nominal;
  const totalSecs = Math.floor(totalFrames / nominal);
  return `${pad(Math.floor(totalSecs / 3600))}:${pad(Math.floor(totalSecs / 60) % 60)}:${pad(totalSecs % 60)}:${pad(frames)}`;
}

/** Time of the frame `dir` frames away, clamped to [0, duration]. Lands mid-frame to avoid rounding back. */
export function stepFrame(current: number, fps: number, dir: number, duration: number): number {
  const frame = Math.floor(current * fps + 1e-6) + dir;
  const t = (frame + 0.5) / fps;
  const max = Number.isFinite(duration) && duration > 0 ? duration : Infinity;
  return Math.min(Math.max(0, t), max);
}

/** Snap a list of observed frame intervals (seconds) to the nearest common frame rate. */
export function estimateFps(intervals: number[]): number | null {
  const clean = intervals.filter((d) => d > 0.004 && d < 0.2).sort((a, b) => a - b);
  if (clean.length < 8) return null;
  const median = clean[Math.floor(clean.length / 2)];
  const raw = 1 / median;
  return COMMON_RATES.reduce((best, r) => (Math.abs(r - raw) < Math.abs(best - raw) ? r : best));
}
