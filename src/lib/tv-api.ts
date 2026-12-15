import { z } from "zod";
import { channelsInCategory, LIVE_CATEGORIES, playableChannel, type LiveCategory } from "./live-tv";

const querySchema = z.object({
  q: z.string().max(160).default(""), category: z.string().max(80).default("All"),
  offset: z.coerce.number().int().min(0).max(100_000).default(0),
  limit: z.coerce.number().int().min(1).max(60).default(30),
});
export function tvCatalog(search: URLSearchParams) {
  const { q, category, offset, limit } = querySchema.parse(Object.fromEntries(search));
  if (!LIVE_CATEGORIES.includes(category as LiveCategory)) throw new Error("Unknown category");
  const all = channelsInCategory(category as LiveCategory, q).filter(channel => playableChannel(channel.id));
  return { channels: all.slice(offset, offset + limit).map(({ id, name, category, publisher, country, language, unverified }) => ({
    id, name, category, publisher, country, language, availability: unverified ? "unverified" : "not-checked", streamPath: `/api/public/tv/stream?id=${encodeURIComponent(id)}`,
  })), total: all.length, offset, limit, nextOffset: offset + limit < all.length ? offset + limit : null, categories: LIVE_CATEGORIES };
}
export function tvStream(id: string) {
  const channel = playableChannel(id);
  return channel ? { id: channel.id, name: channel.name, url: channel.url, type: "hls", headers: {}, subtitles: [],
    subtitlesStatus: "Not supplied by the directory; embedded captions may be available in the stream.", availability: channel.unverified ? "unverified" : "not-checked" } : null;
}