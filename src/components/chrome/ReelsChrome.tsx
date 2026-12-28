import { Camera, ChevronDown, Heart, MessageCircle, MoreHorizontal, Music2, Send } from "lucide-react";
import { Avatar, BottomBlock, CaptionText, Rail, RailItem, iconShadow, shadow, zoneRect, type ChromeProps } from "./shared";
import { DESIGN_W } from "../../lib/geometry";

export function ReelsChrome({ profile, meta, onCaptionMeasure }: ChromeProps) {
  const header = zoneRect(profile, "header");
  return (
    <>
      <div className="absolute flex items-center justify-between px-4 text-white" style={{ top: "var(--status-inset, 0px)", width: DESIGN_W, height: header.h * 640 }}>
        <span className="flex items-center gap-0.5 text-[21px] font-bold tracking-tight" style={shadow}>
          Reels <ChevronDown size={16} strokeWidth={2.75} />
        </span>
        <Camera size={23} strokeWidth={1.9} style={iconShadow} />
      </div>

      <Rail rect={zoneRect(profile, "right_rail")} gap={16}>
        <RailItem icon={<Heart size={25} strokeWidth={1.9} />} label="12.4K" />
        <RailItem icon={<MessageCircle size={25} strokeWidth={1.9} />} label="342" />
        <RailItem icon={<Send size={23} strokeWidth={1.9} />} />
        <RailItem icon={<MoreHorizontal size={22} strokeWidth={2} />} />
      </Rail>

      <BottomBlock rect={zoneRect(profile, "caption")} onMeasure={onCaptionMeasure} className="gap-[7px] text-white">
        <div className="flex items-center gap-2" style={shadow}>
          <Avatar label={meta.handle} />
          <span className="truncate text-[12.5px] font-semibold">{meta.handle || "handle"}</span>
          {meta.ctaLabel && (
            <span className="rounded-md border border-white/80 px-2 py-[2px] text-[11px] font-semibold">{meta.ctaLabel}</span>
          )}
        </div>
        <CaptionText text={meta.caption} lines={meta.captionLines} className="pr-2 text-[12px] leading-[1.35]" />
        <div className="flex w-fit max-w-full items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-[4px] text-[11px] backdrop-blur-sm" style={shadow}>
          <Music2 size={12} strokeWidth={2.2} className="shrink-0" />
          <span className="truncate">{meta.audioTitle || "Original audio"}</span>
        </div>
      </BottomBlock>
    </>
  );
}
