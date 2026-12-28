import { useLayoutEffect, useRef, type CSSProperties, type ReactNode } from "react";
import type { PlatformProfile, RectNorm } from "../../types/platform";
import { DESIGN_H, DESIGN_W } from "../../lib/geometry";
import { zoneOf } from "../../profiles";

export interface Metadata {
  handle: string;
  caption: string;
  captionLines: number;
  audioTitle: string;
  ctaLabel: string;
}

export interface ChromeProps {
  profile: PlatformProfile;
  meta: Metadata;
  playing: boolean;
  /** Reports the rendered bottom block height in design units, so the caption zone can grow. */
  onCaptionMeasure?: (designH: number) => void;
}

export const shadow: CSSProperties = { textShadow: "0 1px 2px rgba(0,0,0,0.55)" };
export const iconShadow: CSSProperties = { filter: "drop-shadow(0 1px 1.5px rgba(0,0,0,0.5))" };

export function zoneRect(profile: PlatformProfile, kind: string): RectNorm {
  return zoneOf(profile, kind)?.rect ?? { x: 0, y: 0, w: 0, h: 0 };
}

/** Container pinned to the bottom edge of a zone, growing upward with its content. */
export function BottomBlock({
  rect,
  onMeasure,
  topPad = 8,
  children,
  className = "",
}: {
  rect: RectNorm;
  onMeasure?: (designH: number) => void;
  topPad?: number;
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !onMeasure) return;
    const report = () => onMeasure(el.offsetHeight + topPad);
    report();
    const ro = new ResizeObserver(report);
    ro.observe(el);
    return () => ro.disconnect();
  }, [onMeasure, topPad]);
  return (
    <div
      ref={ref}
      className={`absolute flex flex-col justify-end ${className}`}
      style={{
        left: rect.x * DESIGN_W + 12,
        width: rect.w * DESIGN_W - 12,
        bottom: DESIGN_H - (rect.y + rect.h) * DESIGN_H,
      }}
    >
      {children}
    </div>
  );
}

/** Right action rail, bottom-anchored and centred in the rail zone. */
export function Rail({ rect, children, gap = 14 }: { rect: RectNorm; children: ReactNode; gap?: number }) {
  return (
    <div
      className="absolute flex flex-col items-center"
      style={{
        left: rect.x * DESIGN_W,
        width: rect.w * DESIGN_W,
        bottom: DESIGN_H - (rect.y + rect.h) * DESIGN_H,
        gap,
      }}
    >
      {children}
    </div>
  );
}

export function RailItem({ icon, label, filled }: { icon: ReactNode; label?: string; filled?: boolean }) {
  return (
    <div className="flex flex-col items-center gap-[3px] text-white" style={shadow}>
      <span style={iconShadow} className={filled ? "[&_svg]:fill-white" : ""}>
        {icon}
      </span>
      {label && <span className="text-[10.5px] font-semibold leading-none">{label}</span>}
    </div>
  );
}

export function Avatar({ size = 26, ring = true, label }: { size?: number; ring?: boolean; label: string }) {
  const initial = (label.trim()[0] ?? "?").toUpperCase();
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white ${ring ? "ring-[1.5px] ring-white/90" : ""}`}
      style={{
        width: size,
        height: size,
        fontSize: size * 0.42,
        background: "linear-gradient(135deg, #8b5e3c, #3f2a1d)",
      }}
    >
      {initial}
    </span>
  );
}

export function CaptionText({ text, lines, className = "" }: { text: string; lines: number; className?: string }) {
  return (
    <p
      className={`overflow-hidden break-words ${className}`}
      style={{ display: "-webkit-box", WebkitBoxOrient: "vertical", WebkitLineClamp: lines }}
    >
      {text || " "}
    </p>
  );
}
