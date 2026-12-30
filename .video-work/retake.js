const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");
const WORK = "/app/.video-work";
const RAW = path.join(WORK, "raw");
const BASE = "http://127.0.0.1:3110";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function setField(page, label, value) {
  const loc = page.locator("label", { hasText: label }).first().locator("xpath=..").locator("input").first();
  await loc.scrollIntoViewIfNeeded();
  await loc.click();
  await sleep(250);
  await loc.fill(String(value));
  await sleep(450);
}

(async () => {
  const browser = await chromium.launch({ headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
  const context = await browser.newContext({
    viewport: { width: 1600, height: 900 },
    deviceScaleFactor: 1,
    recordVideo: { dir: RAW, size: { width: 1600, height: 900 } },
  });
  const page = await context.newPage();
  let video;
  try {
    await page.goto(BASE + "/signup", { waitUntil: "domcontentloaded" });
    await page.evaluate(async () => {
      await fetch("/api/auth/signup", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: "Alex Morgan", email: "film2@traderledger.demo", password: "MyJournal2025!" }) });
    });
    await page.goto(BASE + "/trades", { waitUntil: "domcontentloaded" });
    await sleep(2800);

    await page.locator("select.select").nth(0).selectOption("XAUUSD");
    await sleep(400);
    await setField(page, "Lot size", "0.50");
    await setField(page, "Entry price", "2338.4");
    await setField(page, "Exit price", "2352.1");
    await setField(page, "Stop loss", "2332");
    await setField(page, "Take profit", "2352.1");
    await page.locator("select.select").nth(1).selectOption("Breakout", { timeout: 5000 });
    await sleep(300);

    await page.evaluate(() => window.scrollTo({ top: 330, behavior: "smooth" }));
    await sleep(3500);
    const btn = page.getByRole("button", { name: "Save to journal" }).first();
    await btn.scrollIntoViewIfNeeded();
    await sleep(1000);
    await btn.click({ timeout: 5000 });
    await sleep(3200);
  } catch (e) {
    console.error("retake inner err (still saving clip):", e.message.slice(0, 160));
  } finally {
    video = page.video();
    await page.close();
    await context.close();
    const vp = await video.path();
    fs.copyFileSync(vp, path.join(RAW, "scene-04-trade-form.webm"));
    await browser.close();
  }
  console.log("RETAKE_DONE", fs.statSync(path.join(RAW, "scene-04-trade-form.webm")).size);
})();
