import { YOUTUBE_VIDEO_ID } from "@/lib/site";

export default function VideoSection() {
  if (!YOUTUBE_VIDEO_ID) return null;

  return (
    <section id="video" className="max-w-6xl mx-auto px-5 pb-14">
      <div className="text-center mb-5">
        <span className="chip chip-brand mb-2">Video guide</span>
        <h2 className="text-[22px] font-bold tracking-tight">Watch how it works</h2>
        <p className="text-[13px] text-[var(--muted)] mt-1 max-w-xl mx-auto">
          A quick tour: sign up, journal your first trade, let the AI coach document it, and
          follow live charts with price alerts.
        </p>
      </div>
      <div className="card-strong p-2 max-w-3xl mx-auto">
        <div className="relative w-full overflow-hidden rounded-xl" style={{ paddingTop: "56.25%" }}>
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${YOUTUBE_VIDEO_ID}?rel=0&modestbranding=1`}
            title="How to use TradeLedger AI"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            className="absolute inset-0 h-full w-full"
            loading="lazy"
          />
        </div>
      </div>
    </section>
  );
}
