import { YOUTUBE_VIDEO_ID } from "@/lib/site";

export default function VideoSection() {
  return (
    <section id="video" className="max-w-4xl mx-auto px-5 pb-8">
      <div className="text-center mb-4">
        <span className="chip chip-brand mb-2">Video guide · 1 min 48 sec</span>
        <h2 className="text-[22px] font-bold tracking-tight">Watch how Traderledger works</h2>
        <p className="text-[12.5px] text-[var(--muted)] mt-1 max-w-xl mx-auto">
          Sign up, journal your first trade with exact lot size and P&amp;L, let the AI coach document it,
          follow live charts and arm price alerts.
        </p>
      </div>
      <div className="card-strong p-2.5 sm:p-3">
        {YOUTUBE_VIDEO_ID ? (
          <div className="relative w-full overflow-hidden rounded-xl" style={{ paddingTop: "56.25%" }}>
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${YOUTUBE_VIDEO_ID}?rel=0&modestbranding=1`}
              title="How to use Traderledger"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="absolute inset-0 h-full w-full"
            />
          </div>
        ) : (
          <video
            controls
            playsInline
            preload="metadata"
            poster="/guides/traderledger-guide-thumbnail.jpg"
            className="w-full rounded-xl bg-black overflow-hidden"
            style={{ aspectRatio: "16/9" }}
          >
            <source src="/guides/traderledger-guide.mp4" type="video/mp4" />
            Your browser does not support HTML video.
          </video>
        )}
        <div className="flex flex-wrap items-center justify-between gap-2 px-1.5 pt-2.5">
          <span className="text-[11px] text-[var(--muted)]">🤖 Android &amp; 🍎 iPhone friendly</span>
          <a href="/guides/traderledger-guide.mp4" download className="btn btn-sm">
            ⬇ Download video
          </a>
        </div>
      </div>
    </section>
  );
}
