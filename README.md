# Safe-Zone Preview

Preview a vertical video or image under Instagram Reels, TikTok, YouTube Shorts and IG Feed UI chrome, with safe-zone guides, grid lines and occlusion dimming. Built from `social_safe_zone_chrome_preview_spec.md` (V1 milestones 1 to 3).

```
npm install
npm run dev      # http://localhost:5173
npm test         # unit tests: geometry, profiles, timecode
npm run test:e2e # browser tests against a production build (uses installed Chrome locally)
npm run check    # typecheck + unit + browser tests, same as CI
npm run build
```

## Where things live

- `src/profiles/*.ts`: one file per platform. Safe insets, exclusion zones, verification date. Chrome positions and guides both read from these, so platform UI drift is fixed here only.
- `src/lib/geometry.ts`: stage sizing, caption zone growth, effective safe rect.
- `src/components/chrome/`: per-platform chrome, laid out in a 360x640 design space and scaled to the stage.
- `e2e/`: Playwright tests for the spec's acceptance criteria (no playback reset or stage resize on switch, caption growth, keyboard behaviour, error states).
- `src/components/GuideCanvas.tsx`: guide pass (grid, safe zone, zone outlines, dimming) with the 140ms cross-fade.

## Views and export

- Keys 1 to 4 pick a platform. Key 5 shows **All platforms**: the area safe on Reels, TikTok and Shorts at once (inside every platform's margins, clear of every platform's UI). IG Feed is left out because its crop is undocumented.
- **Export PNG** (or E) saves the current frame at 1080x1920 with whatever layers are visible, named `<file>-<view>-<timecode>.png`. The mock UI is drawn by `src/lib/rasterize.ts` with no third-party library.

## Known limits

- Safe margins for Reels, TikTok and Shorts match each platform's official ad safe-zone guidance (source and check date in each profile, shown in the app). The positions of the mock UI are estimates.
- IG Feed's 4:5 crop is common practice, not documented by Meta, so that profile stays unverified.
- A unit test fails when a profile's `lastVerifiedDate` is over 90 days old. Re-read the source, update the numbers if they changed, and bump the date.
- Frame step assumes 30 fps until playback measures the real rate (needs `requestVideoFrameCallback`).
- Not built yet: MP4 export, `.srt` overlap warnings and profile pack loading (V1.5), Tauri/Electron shell.
