import { expect, it } from "vitest";
import { parsePersonalStreams, publicStreamUrl } from "@/lib/personal-streams";

it("requires confirmation of authorized US English personal streams", () => {
  expect(() => parsePersonalStreams("https://example.com/live.m3u8", false)).toThrow("Confirm");
});
it("accepts public HTTPS streams but rejects credentials, IPs and local addresses", () => {
  expect(publicStreamUrl("https://example.com/live.m3u8")).toBe("https://example.com/live.m3u8");
  for (const url of ["http://example.com/live", "https://127.0.0.1/live", "https://user:pass@example.com/live", "https://tv.local/live", "https://[::1]/live"]) expect(() => publicStreamUrl(url)).toThrow();
});
it("imports named US English feeds, deduplicates and rejects explicitly foreign feeds", () => {
  expect(parsePersonalStreams('#EXTM3U\n#EXTINF:-1 tvg-country="US" tvg-language="English",News\nhttps://example.com/news.m3u8\nhttps://example.com/news.m3u8\n#EXTINF:-1 tvg-country="FR" tvg-language="French",French\nhttps://example.com/fr.m3u8', true)).toEqual([{ id: "personal-0", name: "News", url: "https://example.com/news.m3u8" }]);
});