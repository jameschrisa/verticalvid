import { expect, test, type Page } from "@playwright/test";

// Acceptance criteria from the spec: switching platform never resets playback
// or resizes the stage; captions grow the bottom zone; the app stays usable by keyboard.

const videoTime = (page: Page) => page.evaluate(() => document.querySelector("video")!.currentTime);
const stageBox = (page: Page) => page.getByTestId("stage").boundingBox();

async function loadTestPattern(page: Page) {
  await page.goto("/");
  await page.getByRole("button", { name: "Test pattern" }).click();
  await page.waitForFunction(() => (document.querySelector("video")?.readyState ?? 0) >= 2);
}

test.beforeEach(({ page }) => {
  page.on("pageerror", (e) => {
    throw e;
  });
});

test("platform switch keeps playback position and stage size", async ({ page }) => {
  await loadTestPattern(page);
  const box = await stageBox(page);
  await page.keyboard.press("Space");
  await page.waitForTimeout(600);
  for (const key of ["2", "3", "4", "1"]) {
    const before = await videoTime(page);
    await page.keyboard.press(key);
    expect(await videoTime(page)).toBeGreaterThanOrEqual(before);
    expect(await stageBox(page)).toEqual(box);
  }
  await page.keyboard.press("Space");
});

test("phone bezel does not resize the stage", async ({ page }) => {
  await loadTestPattern(page);
  const box = await stageBox(page);
  await page.getByRole("button", { name: "Phone bezel" }).click();
  expect(await stageBox(page)).toEqual(box);
});

test("more caption lines grow the caption block", async ({ page }) => {
  await loadTestPattern(page);
  const blockHeight = () =>
    page.evaluate(() => {
      const p = [...document.querySelectorAll("p")].find((el) => el.style.webkitLineClamp);
      return p?.parentElement?.offsetHeight ?? 0;
    });
  await page.locator("textarea").fill("A longer caption that wraps across several lines so the bottom exclusion zone has to grow to make room for it.");
  const before = await blockHeight();
  await page.getByRole("button", { name: "More lines" }).click();
  await page.getByRole("button", { name: "More lines" }).click();
  await expect.poll(blockHeight).toBeGreaterThan(before);
});

test("space on a focused switch toggles it and does not play", async ({ page }) => {
  await loadTestPattern(page);
  const sw = page.getByRole("switch", { name: "Dim unsafe area" });
  const was = await sw.getAttribute("aria-checked");
  await sw.focus();
  await page.keyboard.press("Space");
  await expect(sw).not.toHaveAttribute("aria-checked", was!);
  expect(await page.evaluate(() => document.querySelector("video")!.paused)).toBe(true);
});

test("arrow keys move between platforms and announce the safe share", async ({ page }) => {
  await loadTestPattern(page);
  await page.getByRole("radio", { name: /Reels/ }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("radio", { name: /TikTok/ })).toBeFocused();
  await expect(page.locator("[aria-live]")).toContainText(/TikTok\. \d+% of the frame is safe/);
});

test("announced safe share matches the legend for every platform", async ({ page }) => {
  await loadTestPattern(page);
  const live = page.locator("[aria-live]");
  const legend = page.getByText(/^\d+% of the frame is safe$/);
  for (const [key, label] of [["2", "TikTok"], ["3", "Shorts"], ["4", "IG Feed"], ["1", "Reels"]]) {
    await page.keyboard.press(key);
    await expect(live).toContainText(`${label}.`);
    const spoken = (await live.textContent())!.match(/(\d+)%/)![1];
    await expect(legend).toHaveText(`${spoken}% of the frame is safe`);
  }
});

test("G toggles guides and announces it", async ({ page }) => {
  await loadTestPattern(page);
  await page.keyboard.press("g");
  await expect(page.locator("[aria-live]")).toContainText("Guides and grid off");
});

test("shortcuts popover closes on outside click", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Keyboard shortcuts" }).click();
  await expect(page.getByText("Keyboard shortcuts", { exact: true })).toBeVisible();
  await page.mouse.click(200, 600);
  await expect(page.getByText("Keyboard shortcuts", { exact: true })).toHaveCount(0);
});

test("wrong file type and unplayable video show errors", async ({ page }) => {
  await page.goto("/");
  const input = page.locator("input[type=file]");
  await input.setInputFiles({ name: "notes.txt", mimeType: "text/plain", buffer: Buffer.from("hello") });
  await expect(page.getByRole("alert").first()).toContainText("isn't a video or image");
  await input.setInputFiles({ name: "clip.mp4", mimeType: "video/mp4", buffer: Buffer.from("not a video") });
  await expect(page.getByRole("alert").first()).toContainText("can't play this video");
});

test("All view combines platforms, hides chrome and announces the shared safe share", async ({ page }) => {
  await loadTestPattern(page);
  const single: number[] = [];
  for (const key of ["1", "2", "3"]) {
    await page.keyboard.press(key);
    await page.waitForTimeout(50);
    single.push(Number((await page.getByText(/^\d+% of the frame is safe$/).textContent())!.match(/\d+/)![0]));
  }
  await page.keyboard.press("5");
  await expect(page.getByRole("radio", { name: /All platforms/ })).toHaveAttribute("aria-checked", "true");
  await expect(page.locator("[aria-live]")).toContainText("All platforms.");
  const all = Number((await page.getByText(/% of the frame is safe on every platform$/).textContent())!.match(/\d+/)![0]);
  expect(all).toBeGreaterThan(0);
  expect(all).toBeLessThanOrEqual(Math.min(...single));
  await expect(page.locator("[data-chrome-layer]").first().locator("..")).toHaveCSS("opacity", "0");
  await page.keyboard.press("2");
  await expect(page.getByRole("radio", { name: /TikTok/ })).toHaveAttribute("aria-checked", "true");
});

async function exportPng(page: Page) {
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export PNG" }).click();
  const d = await download;
  const buf = await (await d.createReadStream()).toArray().then((c) => Buffer.concat(c));
  return { name: d.suggestedFilename(), buf };
}

test("Export PNG saves a 1080x1920 frame that includes the platform UI", async ({ page }) => {
  await expect(async () => {
    await page.goto("/");
    await expect(page.getByRole("button", { name: "Export PNG" })).toBeDisabled();
  }).toPass();
  await loadTestPattern(page);
  const withChrome = await exportPng(page);
  expect(withChrome.name).toMatch(/^test-pattern-reels-00-00-00-00\.png$/);
  // PNG signature, then IHDR width and height.
  expect(withChrome.buf.subarray(1, 4).toString()).toBe("PNG");
  expect(withChrome.buf.readUInt32BE(16)).toBe(1080);
  expect(withChrome.buf.readUInt32BE(20)).toBe(1920);

  await page.keyboard.press("o");
  const noChrome = await exportPng(page);
  expect(noChrome.buf.equals(withChrome.buf)).toBe(false);

  // Decode both in the page and confirm the difference sits where the Reels header text is drawn.
  const diff = await page.evaluate(
    async ([a, b]) => {
      const load = async (b64: string) => {
        const img = new Image();
        img.src = `data:image/png;base64,${b64}`;
        await img.decode();
        const c = document.createElement("canvas");
        c.width = 1080;
        c.height = 1920;
        const ctx = c.getContext("2d")!;
        ctx.drawImage(img, 0, 0);
        return ctx.getImageData(0, 0, 1080, 200).data; // top 200px: Reels header
      };
      const [x, y] = await Promise.all([load(a), load(b)]);
      let n = 0;
      for (let i = 0; i < x.length; i += 4) if (Math.abs(x[i] - y[i]) + Math.abs(x[i + 1] - y[i + 1]) + Math.abs(x[i + 2] - y[i + 2]) > 60) n++;
      return n;
    },
    [withChrome.buf.toString("base64"), noChrome.buf.toString("base64")],
  );
  expect(diff).toBeGreaterThan(2000);
});
