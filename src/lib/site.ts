/**
 * Public site configuration.
 * Set NEXT_PUBLIC_YOUTUBE_VIDEO_ID in Vercel (or .env locally) to the ID of the
 * "How to use TradeLedger AI" video, e.g. for https://youtube.com/watch?v=abc123
 * the ID is "abc123". When empty, the video section stays hidden.
 */
export const YOUTUBE_VIDEO_ID = process.env.NEXT_PUBLIC_YOUTUBE_VIDEO_ID ?? "";
