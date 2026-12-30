const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");
const sharp = require("/app/node_modules/sharp");

const WORK = "/app/.video-work";
const RAW = path.join(WORK, "raw");
const SLIDES = path.join(WORK, "slides");
const BGS = path.join(WORK, "bgs");
const SEGS = path.join(WORK, "segs");
for (const d of [BGS, SEGS]) fs.mkdirSync(d, { recursive: true });

fs.mkdirSync("/app/public/guides", { recursive: true });

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const items = [
  { kind: "png", file: path.join(SLIDES, "intro.png"), D: 6 },
  {
    kind: "clip", file: path.join(RAW, "scene-01-landing.webm"), ss: 1.0, D: 10,
    step: "WELCOME TO TRADERLEDGER", title: "Your all-in-one trading companion",
    sub: "Journal every trade · Track P&L · AI coach · MT5 · Live charts · Daily alerts",
  },
  {
    kind: "clip", file: path.join(RAW, "scene-02-signup.webm"), ss: 0.5, D: 11,
    step: "STEP 1", title: "Create a free account in seconds",
    sub: "Sign up with your name, email and password — completely free, no card needed",
  },
  {
    kind: "clip", file: path.join(RAW, "scene-03-dashboard.webm"), ss: 0.5, D: 9.5,
    step: "STEP 2", title: "Track P&L, wins, losses and your journey",
    sub: "Win rate, profit factor, R-multiples, equity curve and Beginner → Pro stages",
  },
  {
    kind: "clip", file: path.join(RAW, "scene-04-trade-form.webm"), ss: 4.0, D: 11.2,
    step: "STEP 3", title: "Log a trade with exact lot size & live P&L",
    sub: "Pick instrument, lot size, entry, stop and target — P&L calculates automatically",
  },
  {
    kind: "clip", file: path.join(RAW, "scene-05-ai.webm"), ss: 1.8, D: 13.2,
    step: "STEP 4", title: "Let the AI coach document trades for you",
    sub: "Describe a trade in plain English — AI extracts prices, size and P&L for you",
  },
  {
    kind: "clip", file: path.join(RAW, "scene-06-rules.webm"), ss: 0.3, D: 7.6,
    step: "STEP 5", title: "Build rules and track discipline",
    sub: "Add your trading rules and see how often you actually follow them",
  },
  {
    kind: "clip", file: path.join(RAW, "scene-07-charts.webm"), ss: 1.0, D: 12,
    step: "STEP 6", title: "Follow active live market charts",
    sub: "5-minute candles for gold, forex, indices and crypto — switch in one tap",
  },
  {
    kind: "clip", file: path.join(RAW, "scene-08-alerts.webm"), ss: 0.6, D: 10.2,
    step: "STEP 7", title: "Set daily real-time price alerts",
    sub: "Arm above or below levels — Traderledger checks the live market for you",
  },
  {
    kind: "clip", file: path.join(RAW, "scene-09-mt5-stages.webm"), ss: 0.2, D: 8.4,
    step: "STEP 8", title: "Connect MT5 and climb stages",
    sub: "Link MetaTrader 5 for auto-sync and advance Beginner → Advanced → Pro",
  },
  { kind: "png", file: path.join(SLIDES, "outro.png"), D: 9 },
];

function makeBgSvg(step, title, sub) {
  return `<svg width="1920" height="1080" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <radialGradient id="g1" cx="12%" cy="0%" r="85%">
      <stop offset="0%" stop-color="#162447"/><stop offset="60%" stop-color="#070b16"/><stop offset="100%" stop-color="#05070d"/>
    </radialGradient>
    <linearGradient id="pill" x1="0" x2="1">
      <stop offset="0%" stop-color="#6366f1"/><stop offset="100%" stop-color="#22d3ee"/>
    </linearGradient>
  </defs>
  <rect width="1920" height="1080" fill="url(#g1)"/>
  <text x="282" y="60" font-family="DejaVu Sans" font-size="32" font-weight="bold" fill="#ffffff">Traderledger</text>
  <text x="282" y="82" font-family="DejaVu Sans" font-size="14" fill="#8a97b1" letter-spacing="2">JOURNAL · P&amp;L · AI COACH</text>
  <rect x="1344" y="30" width="360" height="48" rx="24" fill="rgba(99,102,241,0.18)" stroke="rgba(99,102,241,0.6)" stroke-width="1.5"/>
  <text x="1524" y="62" text-anchor="middle" font-family="DejaVu Sans Mono" font-size="21" font-weight="bold" fill="#22d3ee">tradeledger-ai-five.vercel.app</text>

  <text x="216" y="112" font-family="DejaVu Sans" font-size="19" font-weight="bold" fill="#22d3ee" letter-spacing="3">${esc(step)}</text>
  <text x="216" y="159" font-family="DejaVu Sans" font-size="40" font-weight="bold" fill="#ffffff">${esc(title)}</text>
  <text x="216" y="198" font-family="DejaVu Sans" font-size="22" fill="#94a3b8">${esc(sub)}</text>

  <rect x="208" y="212" width="1504" height="853" rx="20" fill="#070b14" stroke="url(#pill)" stroke-width="2" stroke-opacity="0.55"/>
</svg>`;
}

function makeMusicWav(file) {
  const sr = 44100;
  const dur = 16; // 4 chords x 4s = seamless 16s loop
  const total = sr * dur;
  const buf = Buffer.alloc(44 + total * 4);
  buf.write("RIFF", 0); buf.writeUInt32LE(36 + total * 4, 4); buf.write("WAVE", 8);
  buf.write("fmt ", 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22);
  buf.writeUInt32LE(sr, 24); buf.writeUInt32LE(sr * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34);
  buf.write("data", 36); buf.writeUInt32LE(total * 4, 40);

  const chords = [
    [130.81, 196.0, 220.0, 329.63],   // Cmaj7-ish warm
    [110.0, 164.81, 261.63, 329.63],  // Am7
    [87.31, 174.61, 220.0, 261.63],   // Fmaj7
    [98.0, 196.0, 246.94, 293.66],    // Gadd-ish
  ];

  for (let i = 0; i < total; i++) {
    const t = i / sr;
    const cIdx = Math.min(3, Math.floor(t / 4));
    const local = t - cIdx * 4;
    // smooth bell-like block envelope
    const env = Math.sin(Math.PI * Math.min(1, local / 4)) ** 1.4;
    let sampleL = 0, sampleR = 0;
    const notes = chords[cIdx];
    for (let k = 0; k < notes.length; k++) {
      const f = notes[k];
      const harm = 0.6 + 0.4 * Math.sin(t * 0.9 + k);
      const v1 = Math.sin(2 * Math.PI * f * t);
      const v2 = Math.sin(2 * Math.PI * (f * 1.0025) * t) * 0.7;
      const v3 = Math.sin(2 * Math.PI * f * 2 * t) * 0.16;
      const s = (v1 + v2 + v3) * harm;
      if (k % 2 === 0) { sampleL += s; sampleR += s * 0.7; }
      else { sampleR += s; sampleL += s * 0.7; }
    }
    // soft low bass root
    const bass = Math.sin(2 * Math.PI * (notes[0] / 2) * t) * 0.5;
    const val = (sampleL * 0.1 + bass * 0.12) * env;
    const valR = (sampleR * 0.1 + bass * 0.12) * env;
    const l16 = Math.max(-32767, Math.min(32767, Math.round(val * 9000)));
    const r16 = Math.max(-32767, Math.min(32767, Math.round(valR * 9000)));
    buf.writeInt16LE(l16, 44 + i * 4);
    buf.writeInt16LE(r16, 46 + i * 4);
  }
  fs.writeFileSync(file, buf);
}

(async () => {
  const iconBuf = await sharp("/app/public/icon-192.png").resize(48, 48).png().toBuffer();
  const totalDur = items.reduce((s, it) => s + it.D, 0);
  console.log("Total planned duration:", totalDur, "sec");

  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    const outSeg = path.join(SEGS, `seg-${String(i).padStart(2, "0")}.mp4`);
    if (it.kind === "png") {
      execFileSync("ffmpeg", [
        "-y", "-loglevel", "error",
        "-loop", "1", "-t", String(it.D), "-i", it.file,
        "-vf", `scale=1920:1080,fps=30,format=yuv420p,fade=t=in:st=0:d=0.45,fade=t=out:st=${(it.D - 0.45).toFixed(2)}:d=0.45`,
        "-t", String(it.D), "-c:v", "libx264", "-preset", "veryfast", "-crf", "24", "-profile:v", "high", "-level", "4.0",
        "-r", "30", "-pix_fmt", "yuv420p", "-video_track_timescale", "30000", outSeg,
      ], { stdio: "inherit" });
    } else {
      const bgPath = path.join(BGS, `bg-${i}.png`);
      await sharp(Buffer.from(makeBgSvg(it.step, it.title, it.sub)))
        .composite([{ input: iconBuf, left: 216, top: 25 }])
        .png()
        .toFile(bgPath);

      const outFadeSt = (it.D - 0.4).toFixed(2);
      execFileSync("ffmpeg", [
        "-y", "-loglevel", "error",
        "-loop", "1", "-t", String(it.D), "-i", bgPath,
        "-ss", String(it.ss), "-i", it.file,
        "-filter_complex",
        `[1:v]scale=1488:837:flags=lanczos,fps=30,format=yuv420p[v];[0:v][v]overlay=216:220:shortest=1,fade=t=in:st=0:d=0.4,fade=t=out:st=${outFadeSt}:d=0.4,format=yuv420p[outv]`,
        "-map", "[outv]", "-t", String(it.D),
        "-c:v", "libx264", "-preset", "veryfast", "-crf", "25", "-profile:v", "high", "-level", "4.0",
        "-r", "30", "-pix_fmt", "yuv420p", "-video_track_timescale", "30000", outSeg,
      ], { stdio: "inherit" });
    }
    console.log(`segment ${i} encoded (${it.D}s)`);
  }

  const listPath = path.join(SEGS, "list.txt");
  fs.writeFileSync(
    listPath,
    items.map((_, i) => `file '${path.join(SEGS, `seg-${String(i).padStart(2, "0")}.mp4`)}'`).join("\n") + "\n",
  );

  const joined = path.join(WORK, "joined.mp4");
  execFileSync("ffmpeg", [
    "-y", "-loglevel", "error",
    "-f", "concat", "-safe", "0", "-i", listPath,
    "-c", "copy", joined,
  ], { stdio: "inherit" });

  const music = path.join(WORK, "music.wav");
  makeMusicWav(music);

  const fadeOutStart = (totalDur - 3).toFixed(1);
  const outMp4 = "/app/public/guides/traderledger-guide.mp4";
  execFileSync("ffmpeg", [
    "-y", "-loglevel", "error",
    "-i", joined,
    "-stream_loop", "-1", "-i", music,
    "-filter_complex", `[1:a]atrim=0:${totalDur},volume=1.4,afade=t=in:st=0:d=1.5,afade=t=out:st=${fadeOutStart}:d=3[a]`,
    "-map", "0:v", "-map", "[a]",
    "-c:v", "copy", "-c:a", "aac", "-b:a", "128k",
    "-t", String(totalDur),
    "-movflags", "+faststart",
    outMp4,
  ], { stdio: "inherit" });

  const sizeMb = (fs.statSync(outMp4).size / (1024 * 1024)).toFixed(2);
  console.log("FINAL MP4:", outMp4, `${sizeMb} MB`);
})();
