import { Bookmark, Disc3, Forward, Heart, MessageCircleMore, Music2, Plus, Search, Tv } from "lucide-react";
import { Avatar, BottomBlock, CaptionText, Rail, RailItem, iconShadow, shadow, zoneRect, type ChromeProps } from "./shared";
import { DESIGN_W } from "../../lib/geometry";

export function TikTokChrome({ profile, meta, playing, onCaptionMeasure }: ChromeProps) {
  const header = zoneRect(profile, "header");
  return (
    <>
      <div className="absolute flex items-center justify-between px-4 text-white" style={{ top: "var(--status-inset, 0px)", width: DESIGN_W, height: header.h * 640 }}>
        <Tv size={20} strokeWidth={1.9} style={iconShadow} />
        <div className="flex items-end gap-4 text-[14px] font-semibold" style={shadow}>
          <span className="text-white/65">Following</span>
          <span className="flex flex-col items-center gap-[3px]">
            For You
            <span className="h-[2px] w-6 rounded-full bg-white" />
          </span>
        </div>
        <Search size={21} strokeWidth={2.2} style={iconShadow} />
      </div>

      <Rail rect={zoneRect(profile, "right_rail")} gap={13}>
        <div className="relative mb-2">
          <Avatar size={40} label={meta.handle} />
          <span className="absolute -bottom-2 left-1/2 flex h-[17px] w-[17px] -translate-x-1/2 items-center justify-center rounded-full bg-[#fe2c55] text-white">
            <Plus size={12} strokeWidth={3} />
          </span>
        </div>
        <RailItem icon={<Heart size={29} strokeWidth={0} />} filled label="12.4K" />
        <RailItem icon={<MessageCircleMore size={28} strokeWidth={0} />} filled label="245" />
        <RailItem icon={<Bookmark size={26} strokeWidth={0} />} filled label="615" />
        <RailItem icon={<Forward size={28} strokeWidth={0} />} filled label="Share" />
        <span
          className="mt-1 flex h-[38px] w-[38px] items-center justify-center rounded-full bg-neutral-800 ring-[6px] ring-neutral-900/80"
          style={{ animation: "spin 4s linear infinite", animationPlayState: playing ? "running" : "paused" }}
        >
          <Disc3 size={20} className="text-neutral-300" />
        </span>
      </Rail>

      <BottomBlock rect={zoneRect(profile, "caption")} onMeasure={onCaptionMeasure} className="gap-[6px] text-white">
        <span className="flex w-fit items-center gap-1 rounded-[4px] bg-[#f5c518]/90 px-1.5 py-[2px] text-[10px] font-semibold text-black">
          Green screen
        </span>
        <span className="truncate text-[13.5px] font-semibold" style={shadow}>@{meta.handle || "handle"}</span>
        <CaptionText text={meta.caption} lines={meta.captionLines} className="pr-2 text-[12.5px] leading-[1.35]" />
        <div className="flex items-center gap-1.5 text-[12px]" style={shadow}>
          <Music2 size={12} strokeWidth={2.2} className="shrink-0" />
          <span className="truncate">{meta.audioTitle || "Original sound"} · {meta.handle}</span>
        </div>
      </BottomBlock>
    </>
  );
}
