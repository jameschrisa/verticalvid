import type { PlatformId, PlatformProfile } from "../types/platform";
import { reels } from "./reels";
import { tiktok } from "./tiktok";
import { shorts } from "./shorts";
import { igFeed } from "./igFeed";

// Profile pack. Platform UI drift is fixed here, never in rendering code.
export const PROFILES: Record<PlatformId, PlatformProfile> = {
  reels,
  tiktok,
  shorts,
  ig_feed: igFeed,
};

export const PLATFORM_ORDER: PlatformId[] = ["reels", "tiktok", "shorts", "ig_feed"];

export function zoneOf(profile: PlatformProfile, kind: string) {
  return profile.exclusionZones.find((z) => z.kind === kind);
}
