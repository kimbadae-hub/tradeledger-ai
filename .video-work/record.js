const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");

const BASE = "http://127.0.0.1:3110";
const WORK = "/app/.video-work";
const RAW = path.join(WORK, "raw");
const SLIDES = path.join(WORK, "slides");
const AUTH = path.join(WORK, "auth.json");
for (const d of [RAW, SLIDES]) fs.mkdirSync(d, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function iconDataUri() {
  const b = fs.readFileSync("/app/public/icon-512.png");
  return `data:image/png;base64,${b.toString("base64")}`;
}

const ICON = iconDataUri();

async function scene(browser, name, fn, storageState) {
  const context = await browser.newContext({
    viewport: { width: 1600, height: 900 },
    deviceScaleFactor: 1,
    recordVideo: { dir: RAW, size: { width: 1600, height: 900 } },
    ...(storageState ? { storageState } : {}),
  });
  const page = await context.newPage();
  try {
    await fn(page);
  } catch (e) {
    console.error(`[scene ${name}] error:`, e.message);
    await sleep(2000);
  }
  await sleep(800);
  const video = page.video();
  await page.close();
  await context.close();
  const vpath = video ? await video.path() : null;
  const target = path.join(RAW, `${name}.webm`);
  if (vpath && fs.existsSync(vpath) && vpath !== target) {
    if (fs.existsSync(target)) fs.unlinkSync(target);
    fs.renameSync(vpath, target);
  }
  console.log(`saved ${name}.webm`, fs.existsSync(target) ? fs.statSync(target).size : "MISSING");
}

async function humanFill(page, label, value) {
  const input = page.locator("label", { hasText: label }).first().locator("xpath=..").locator("input, select, textarea").first();
  await input.scrollIntoViewIfNeeded();
  await input.click();
  await sleep(250);
  await input.fill("");
  await page.keyboard.type(String(value), { delay: 55 });
  await sleep(350);
}

(async () => {
  const browser = await chromium.launch({ headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });

  // 00 INTRO SLIDE (PNG)
  {
    const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    await page.setContent(`<!doctype html><html><body style="margin:0;width:1920px;height:1080px;background:radial-gradient(1000px 700px at 20% 10%, rgba(99,102,241,.35), transparent 60%), radial-gradient(900px 700px at 85% 90%, rgba(34,211,238,.25), transparent 60%), #05070d; font-family:'DejaVu Sans',sans-serif; color:#fff; display:flex; flex-direction:column; justify-content:center; align-items:center;">
      <img src="${ICON}" style="width:170px;height:170px;border-radius:40px;margin-bottom:38px;box-shadow:0 30px 80px rgba(99,102,241,.45)"/>
      <div style="font-size:86px;font-weight:bold;letter-spacing:-2px;">Traderledger</div>
      <div style="font-size:34px;color:#22d3ee;font-weight:bold;margin-top:14px;">Complete Video Guide</div>
      <div style="font-size:26px;color:#a7b3cc;margin-top:34px;">Journal every trade · Track P&amp;L · AI Coach · MT5 Sync · Live Charts · Price Alerts</div>
      <div style="margin-top:52px;padding:18px 42px;border-radius:999px;background:rgba(99,102,241,.2);border:2px solid rgba(99,102,241,.6);font-size:32px;color:#fff;font-weight:bold;">tradeledger-ai-five.vercel.app</div>
      <div style="margin-top:30px;font-size:24px;color:#6ee7b7;font-weight:bold;">Free to start · Works on Android &amp; iPhone</div>
    </body></html>`);
    await sleep(400);
    await page.screenshot({ path: path.join(SLIDES, "intro.png") });
    await ctx.close();
    console.log("intro slide saved");
  }

  // 01 LANDING
  await scene(browser, "scene-01-landing", async (page) => {
    await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await sleep(2600);
    await page.mouse.move(600, 400, { steps: 25 });
    await sleep(1000);
    await page.evaluate(() => window.scrollTo({ top: 700, behavior: "smooth" }));
    await sleep(2600);
    await page.evaluate(() => window.scrollTo({ top: 1350, behavior: "smooth" }));
    await sleep(2600);
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "smooth" }));
    await sleep(2000);
  });

  // 02 SIGNUP
  await scene(browser, "scene-02-signup", async (page) => {
    await page.goto(BASE + "/signup", { waitUntil: "domcontentloaded" });
    await sleep(1800);
    await page.locator("#name").click();
    await page.keyboard.type("Alex Morgan", { delay: 85 });
    await page.locator("#email").click();
    await page.keyboard.type("alex.morgan@traderledger.demo", { delay: 55 });
    await page.locator("#password").click();
    await page.keyboard.type("MyJournal2025!", { delay: 65 });
    await sleep(1200);
    await page.getByRole("button", { name: "Create account" }).click();
    await page.waitForURL("**/dashboard", { timeout: 30000 });
    await sleep(3500);
    await page.context().storageState({ path: AUTH });
  });

  const hasAuth = fs.existsSync(AUTH);
  if (!hasAuth) console.log("WARNING: auth state missing, continuing anyway");

  // 03 DASHBOARD
  await scene(browser, "scene-03-dashboard", async (page) => {
    await page.goto(BASE + "/dashboard", { waitUntil: "domcontentloaded" });
    await sleep(3200);
    await page.evaluate(() => window.scrollTo({ top: 320, behavior: "smooth" }));
    await sleep(2600);
    await page.evaluate(() => window.scrollTo({ top: 900, behavior: "smooth" }));
    await sleep(2800);
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "smooth" }));
    await sleep(2200);
  }, hasAuth ? AUTH : undefined);

  // 04 LOG A TRADE
  await scene(browser, "scene-04-trade-form", async (page) => {
    await page.goto(BASE + "/trades", { waitUntil: "domcontentloaded" });
    await sleep(2600);
    await page.locator("select.select").first().selectOption("XAUUSD");
    await sleep(400);
    await humanFill(page, "Lot size", "0.50");
    await humanFill(page, "Entry price", "2338.40");
    await humanFill(page, "Exit price", "2352.10");
    await humanFill(page, "Stop loss", "2332.00");
    await humanFill(page, "Take profit", "2352.10");
    await sleep(600);
    await page.evaluate(() => window.scrollBy({ top: 380, behavior: "smooth" }));
    await sleep(2500);
    const btn = page.getByRole("button", { name: "Save to journal" }).first();
    await btn.scrollIntoViewIfNeeded();
    await sleep(800);
    await btn.click();
    await sleep(3200);
  }, hasAuth ? AUTH : undefined);

  // 05 AI COACH
  await scene(browser, "scene-05-ai", async (page) => {
    await page.goto(BASE + "/ai", { waitUntil: "domcontentloaded" });
    await sleep(2200);
    const box = page.locator("textarea").last();
    await box.scrollIntoViewIfNeeded();
    await box.click();
    await page.keyboard.type("Log a trade: short 0.3 lots EURUSD entry 1.0920 stop 1.0950 closed 1.0860 pullback", { delay: 30 });
    await sleep(1100);
    await box.press("Enter");
    try {
      await page.locator("text=Draft trade").first().waitFor({ timeout: 20000 });
    } catch {
      await sleep(3000);
    }
    await sleep(3500);
    const saveBtn = page.getByRole("button", { name: /Save to journal/i }).last();
    try {
      if (await saveBtn.isVisible({ timeout: 3000 })) {
        await saveBtn.scrollIntoViewIfNeeded();
        await sleep(600);
        await saveBtn.click();
        await sleep(3000);
      }
    } catch { /* optional */ }
    await sleep(1500);
  }, hasAuth ? AUTH : undefined);

  // 06 RULES
  await scene(browser, "scene-06-rules", async (page) => {
    await page.goto(BASE + "/rules", { waitUntil: "domcontentloaded" });
    await sleep(2800);
    await page.evaluate(() => window.scrollTo({ top: 420, behavior: "smooth" }));
    await sleep(2500);
    await page.evaluate(() => window.scrollTo({ top: 900, behavior: "smooth" }));
    await sleep(2200);
  }, hasAuth ? AUTH : undefined);

  // 07 LIVE CHARTS
  await scene(browser, "scene-07-charts", async (page) => {
    await page.goto(BASE + "/charts", { waitUntil: "domcontentloaded" });
    await sleep(4500);
    try {
      await page.getByRole("button", { name: "EURUSD", exact: true }).last().click({ timeout: 4000 });
    } catch {}
    await sleep(4500);
    try {
      await page.getByRole("button", { name: "BTCUSD", exact: true }).last().click({ timeout: 4000 });
    } catch {}
    await sleep(5000);
  }, hasAuth ? AUTH : undefined);

  // 08 PRICE ALERTS
  await scene(browser, "scene-08-alerts", async (page) => {
    await page.goto(BASE + "/alerts", { waitUntil: "domcontentloaded" });
    await sleep(3000);
    await humanFill(page, "Target price", "2600");
    await humanFill(page, "Note (optional)", "Gold upside target");
    await sleep(800);
    await page.getByRole("button", { name: "Arm alert" }).click();
    await sleep(4500);
  }, hasAuth ? AUTH : undefined);

  // 09 MT5 & STAGES
  await scene(browser, "scene-09-mt5-stages", async (page) => {
    await page.goto(BASE + "/settings", { waitUntil: "domcontentloaded" });
    await sleep(2600);
    await page.evaluate(() => window.scrollTo({ top: 780, behavior: "smooth" }));
    await sleep(3000);
    await page.evaluate(() => window.scrollTo({ top: 1350, behavior: "smooth" }));
    await sleep(2500);
  }, hasAuth ? AUTH : undefined);

  // 10 OUTRO / INSTALL SLIDE (PNG)
  {
    const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    await page.setContent(`<!doctype html><html><body style="margin:0;width:1920px;height:1080px;background:radial-gradient(1100px 700px at 80% 15%, rgba(52,211,153,.22), transparent 60%), radial-gradient(1000px 700px at 15% 85%, rgba(99,102,241,.32), transparent 60%), #05070d; font-family:'DejaVu Sans',sans-serif; color:#fff; display:flex; flex-direction:column; justify-content:center; align-items:center;">
      <img src="${ICON}" style="width:120px;height:120px;border-radius:28px;margin-bottom:24px"/>
      <div style="font-size:62px;font-weight:bold;letter-spacing:-1px;">Install Traderledger Free Today</div>
      <div style="font-size:34px;color:#22d3ee;margin-top:16px;font-weight:bold;">tradeledger-ai-five.vercel.app</div>
      <div style="display:flex;gap:46px;margin-top:56px;">
        <div style="width:700px;background:rgba(255,255,255,.05);border:2px solid rgba(99,102,241,.45);border-radius:28px;padding:38px 44px;">
          <div style="font-size:36px;font-weight:bold;margin-bottom:24px;">Android (Chrome)</div>
          <div style="font-size:28px;color:#cbd5e1;line-height:1.7;">1. Open the link in Chrome<br/>2. Tap the ⋮ menu (top right)<br/>3. Tap <b style="color:#6ee7b7;">Install app</b></div>
        </div>
        <div style="width:700px;background:rgba(255,255,255,.05);border:2px solid rgba(52,211,153,.45);border-radius:28px;padding:38px 44px;">
          <div style="font-size:36px;font-weight:bold;margin-bottom:24px;">iPhone (Safari)</div>
          <div style="font-size:28px;color:#cbd5e1;line-height:1.7;">1. Open the link in Safari<br/>2. Tap <b>Share</b> (square with arrow)<br/>3. Tap <b style="color:#6ee7b7;">Add to Home Screen</b></div>
        </div>
      </div>
      <div style="margin-top:46px;font-size:25px;color:#94a3b8;">Free email signup · Works on Android &amp; iPhone · Start journaling smarter today</div>
    </body></html>`);
    await sleep(400);
    await page.screenshot({ path: path.join(SLIDES, "outro.png") });
    await ctx.close();
    console.log("outro slide saved");
  }

  await browser.close();
  console.log("ALL_RECORDING_DONE");
})().catch((e) => {
  console.error("RECORD_FATAL", e);
  process.exit(1);
});
