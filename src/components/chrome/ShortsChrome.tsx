import { MessageSquareText, MoreVertical, Repeat2, Search, Share, ThumbsDown, ThumbsUp } from "lucide-react";
import { Avatar, BottomBlock, CaptionText, Rail, RailItem, iconShadow, shadow, zoneRect, type ChromeProps } from "./shared";
import { DESIGN_W } from "../../lib/geometry";

export function ShortsChrome({ profile, meta, onCaptionMeasure }: ChromeProps) {
  const header = zoneRect(profile, "header");
  return (
    <>
      <div className="absolute flex items-center justify-between px-4 text-white" style={{ top: "var(--status-inset, 0px)", width: DESIGN_W, height: header.h * 640 }}>
        <span className="text-[18px] font-bold tracking-tight" style={shadow}>Shorts</span>
        <div className="flex items-center gap-4" style={iconShadow}>
          <Search size={21} strokeWidth={2.2} />
          <MoreVertical size={21} strokeWidth={2.2} />
        </div>
      </div>

      <Rail rect={zoneRect(profile, "right_rail")} gap={15}>
        <RailItem icon={<ThumbsUp size={26} strokeWidth={0} />} filled label="4.9K" />
        <RailItem icon={<ThumbsDown size={26} strokeWidth={0} />} filled label="Dislike" />
        <RailItem icon={<MessageSquareText size={26} strokeWidth={0} />} filled label="312" />
        <RailItem icon={<Share size={25} strokeWidth={2.2} />} label="Share" />
        <RailItem icon={<Repeat2 size={26} strokeWidth={2.2} />} label="Remix" />
        <span className="h-[34px] w-[34px] rounded-md border-2 border-white bg-neutral-700" />
      </Rail>

      <BottomBlock rect={zoneRect(profile, "caption")} onMeasure={onCaptionMeasure} className="gap-[8px] text-white">
        <div className="flex items-center gap-2" style={shadow}>
          <Avatar size={28} ring={false} label={meta.handle} />
          <span className="truncate text-[13px] font-semibold">@{meta.handle || "handle"}</span>
          <span className="rounded-full bg-white px-3 py-[4px] text-[11.5px] font-semibold text-black" style={{ textShadow: "none" }}>
            Subscribe
          </span>
        </div>
        <CaptionText text={meta.caption} lines={meta.captionLines} className="pr-2 text-[12.5px] leading-[1.35]" />
      </BottomBlock>
    </>
  );
}
