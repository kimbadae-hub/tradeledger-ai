# Mobile App Packaging — Google Play & Apple App Store

Your backend and web UI are hosted at **https://tradeledger-ai-five.vercel.app**.
Two ways to turn that live web app into downloadable store apps from your browser:

---

## Path 1 — PWABuilder (easiest, browser-only, no code to compile)

1. Make sure the PWA files in this repo (manifest, icons, `/sw.js`, `/offline.html`, `/privacy`,
   in-app account deletion) are pushed to GitHub so your live Vercel site serves them.
2. Open **https://www.pwabuilder.com** in your browser.
3. Enter `https://tradeledger-ai-five.vercel.app` and click **Start**.
4. PWABuilder scores your PWA, then click **Package for stores**:
   - **Google Play**: download the Android package (`.aab` + signing key assetlinks info). Keep the generated signing `.zip` and passwords safe!
   - **Apple App Store**: download the iOS package (Swift project) and build/upload it using a cloud macOS builder such as **Codemagic** or **Ionic Appflow** (if you don't own a Mac).

Costs:
- Google Play Console developer account: **$25 one-time**.
- Apple Developer Program: **$99/year**.

---

## Path 2 — Capacitor (native wrapper pointing at your live URL)

`mobile-app/capacitor.config.json` is already configured with:
- `appId`: `com.traderledger.app`
- `appName`: `Traderledger`
- `server.url`: `https://tradeledger-ai-five.vercel.app` (loads your live full-stack Next.js app directly inside the native WebView so login cookies, dashboard, AI and charts all work with zero server rewrite).

To use it on a machine with Node installed (or a cloud dev environment), run inside the `mobile-app/` folder:

1. Create `mobile-app/shell/index.html` (any simple redirect page — runtime loads `server.url`), or run `mkdir -p shell && echo "<!doctype html><meta http-equiv='refresh' content='0;url=https://tradeledger-ai-five.vercel.app'>" > shell/index.html`.
2. Initialize Node in that folder and install Capacitor:

```bash
cd mobile-app
npm init -y
npm install @capacitor/core @capacitor/cli
npm install @capacitor/android   # for Google Play
npm install @capacitor/ios       # for App Store (on a Mac or cloud macOS builder)
npx cap add android              # creates mobile-app/android
npx cap add ios                  # creates mobile-app/ios
npx cap sync
```

3. Build the Google Play upload bundle (`.aab`) in **Android Studio** (Build → Generate Signed Bundle / APK).
4. For iOS, open `mobile-app/ios/App/App.xcworkspace` in **Xcode** on a Mac — or upload the native project to **Codemagic** (browser-based cloud build) to produce the `.ipa` without owning a Mac.

Note for Play Console / App Store Connect submissions:
- You need a public **Privacy Policy URL**: once deployed, `https://tradeledger-ai-five.vercel.app/privacy` is already live for this!
- Apple guideline **5.1.1(v)** requires in-app account deletion: added under **Settings → Delete my account**.
- Apple guideline **4.2** rejects apps that are only a bare website shortcut. To maximize approval chances,
  add native-feeling features (push notifications for price alerts via OneSignal or Firebase, native
  share, haptics, Face ID app lock) and mention in your review notes that Traderledger syncs real-time
  positions, triggers background price alerts, and stores a personal journal.

Keep `mobile-app` out of the Vercel build (it has its own folder and does not affect Next.js).
