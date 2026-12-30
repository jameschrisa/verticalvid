import { useEffect, useMemo, useRef, useState, type ComponentType } from "react";
import type { PlatformId } from "../types/platform";
import { PROFILES } from "../profiles";
import { DESIGN_H, DESIGN_W } from "../lib/geometry";
import type { ChromeProps, Metadata } from "./chrome/shared";
import { ReelsChrome } from "./chrome/ReelsChrome";
import { TikTokChrome } from "./chrome/TikTokChrome";
import { ShortsChrome } from "./chrome/ShortsChrome";
import { FeedChrome } from "./chrome/FeedChrome";

export const FADE_MS = 140;

const CHROME: Record<PlatformId, ComponentType<ChromeProps>> = {
  reels: ReelsChrome,
  tiktok: TikTokChrome,
  shorts: ShortsChrome,
  ig_feed: FeedChrome,
};

interface Layer {
  id: PlatformId;
  key: number;
  visible: boolean;
}

/**
 * Cross-fades chrome between platforms. Only overlay opacity changes; the stage
 * and media below are never re-mounted. Hidden chrome stays mounted (opacity 0)
 * so caption measurement keeps working when the chrome layer is toggled off.
 */
export function ChromeLayers({
  platform,
  meta,
  playing,
  show,
  scale,
  statusInset,
  onCaptionMeasure,
}: {
  platform: PlatformId;
  meta: Metadata;
  playing: boolean;
  show: boolean;
  scale: number;
  /** Design px reserved for the device status bar (bezel mode). */
  statusInset: number;
  onCaptionMeasure: (id: PlatformId, designH: number) => void;
}) {
  const counter = useRef(0);
  const [layers, setLayers] = useState<Layer[]>([{ id: platform, key: 0, visible: true }]);

  useEffect(() => {
    setLayers((prev) => {
      if (prev[prev.length - 1]?.id === platform) return prev;
      const key = ++counter.current;
      return [...prev.map((l) => ({ ...l, visible: false })), { id: platform, key, visible: false }];
    });
    // Fade the new layer in on the next frame, drop the old ones after the fade.
    const raf = requestAnimationFrame(() =>
      requestAnimationFrame(() => setLayers((prev) => prev.map((l, i) => (i === prev.length - 1 ? { ...l, visible: true } : l)))),
    );
    const t = setTimeout(() => setLayers((prev) => prev.slice(-1)), FADE_MS + 40);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(t);
    };
  }, [platform]);

  const measureFns = useMemo(() => {
    const fns = {} as Record<PlatformId, (h: number) => void>;
    (Object.keys(PROFILES) as PlatformId[]).forEach((id) => {
      if (id !== "ig_feed") fns[id] = (h: number) => onCaptionMeasure(id, h);
    });
    return fns;
  }, [onCaptionMeasure]);

  return (
    <div
      className="pointer-events-none absolute left-0 top-0 origin-top-left select-none"
      style={{
        width: DESIGN_W,
        height: DESIGN_H,
        transform: `scale(${scale})`,
        ["--status-inset" as string]: `${statusInset}px`,
        opacity: show ? 1 : 0,
        transition: `opacity ${FADE_MS}ms ease-out`,
      }}
      aria-hidden={!show}
    >
      {layers.map((l) => {
        const Chrome = CHROME[l.id];
        return (
          <div
            key={l.key}
            className="absolute inset-0"
            data-chrome-layer={l.id}
            style={{ opacity: l.visible ? 1 : 0, transition: `opacity ${FADE_MS}ms ease-out` }}
          >
            <Chrome profile={PROFILES[l.id]} meta={meta} playing={playing} onCaptionMeasure={measureFns[l.id]} />
          </div>
        );
      })}
    </div>
  );
}
