import { Bookmark, Heart, MessageCircle, MoreHorizontal, Send } from "lucide-react";
import { Avatar, CaptionText, zoneRect, type ChromeProps } from "./shared";
import { DESIGN_H, DESIGN_W } from "../../lib/geometry";

// IG Feed shows the 9:16 frame as a 4:5 crop. Bars above and below are opaque,
// so the cropped-away parts of the frame are visibly hidden. The caption grows
// downward under the post (not into the image), so it does not report a measure.
export function FeedChrome({ profile, meta }: ChromeProps) {
  const light = profile.chromeTheme === "light";
  const bar = light ? "bg-white text-neutral-950" : "bg-neutral-950 text-white";
  const sub = light ? "text-neutral-500" : "text-neutral-400";
  const header = zoneRect(profile, "header");
  const caption = zoneRect(profile, "caption");
  return (
    <>
      <div className={`absolute left-0 flex flex-col justify-end ${bar}`} style={{ top: 0, width: DESIGN_W, height: header.h * DESIGN_H, paddingTop: "var(--status-inset, 0px)" }}>
        <div className="flex items-center justify-between px-3 pb-1">
          <span className="text-[20px] font-semibold italic tracking-tight" style={{ fontFamily: "Georgia, serif" }}>Instagram</span>
          <div className="flex items-center gap-4">
            <Heart size={21} strokeWidth={1.9} />
            <Send size={20} strokeWidth={1.9} />
          </div>
        </div>
        <div className="flex items-center gap-2 px-3 py-2">
          <Avatar size={28} ring={false} label={meta.handle} />
          <span className="truncate text-[12.5px] font-semibold">{meta.handle || "handle"}</span>
          {meta.ctaLabel && <span className="text-[12px] font-semibold text-[#0095f6]">{meta.ctaLabel}</span>}
          <MoreHorizontal size={18} className="ml-auto" />
        </div>
      </div>

      <div className={`absolute left-0 overflow-hidden px-3 pt-2 ${bar}`} style={{ top: caption.y * DESIGN_H, width: DESIGN_W, height: DESIGN_H - caption.y * DESIGN_H }}>
        <div className="flex items-center gap-3.5">
          <Heart size={22} strokeWidth={1.9} />
          <MessageCircle size={22} strokeWidth={1.9} />
          <Send size={21} strokeWidth={1.9} />
          <Bookmark size={22} strokeWidth={1.9} className="ml-auto" />
        </div>
        <p className="mt-1.5 text-[12px] font-semibold">1,248 likes</p>
        <CaptionText
          text={`${meta.handle} ${meta.caption}`}
          lines={meta.captionLines}
          className="mt-0.5 text-[12px] leading-[1.35]"
        />
        <p className={`mt-0.5 text-[11.5px] ${sub}`}>{meta.audioTitle}</p>
      </div>
    </>
  );
}
