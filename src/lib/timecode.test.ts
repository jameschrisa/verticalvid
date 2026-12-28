import { describe, expect, it } from "vitest";
import { estimateFps, formatTimecode, stepFrame } from "./timecode";

describe("timecode", () => {
  it("formats HH:MM:SS:FF", () => {
    expect(formatTimecode(0, 30)).toBe("00:00:00:00");
    expect(formatTimecode(12.5, 30)).toBe("00:00:12:15");
    expect(formatTimecode(3723 + 29 / 30, 30)).toBe("01:02:03:29");
    expect(formatTimecode(NaN, 30)).toBe("00:00:00:00");
  });
  it("steps whole frames and clamps", () => {
    expect(Math.floor(stepFrame(1, 30, 1, 10) * 30)).toBe(31);
    expect(Math.floor(stepFrame(1, 30, -1, 10) * 30)).toBe(29);
    expect(stepFrame(0, 30, -1, 10)).toBe(0);
    expect(stepFrame(10, 30, 5, 10)).toBe(10);
  });
  it("snaps observed intervals to a common rate", () => {
    expect(estimateFps(Array(20).fill(1 / 30))).toBe(30);
    expect(estimateFps(Array(20).fill(1 / 23.976))).toBe(23.976);
    expect(estimateFps([0.03])).toBeNull();
  });
});
