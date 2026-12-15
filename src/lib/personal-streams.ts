export type PersonalStream = { id: string; name: string; url: string };
export const MAX_PLAYLIST_BYTES = 1_000_000;

export function publicStreamUrl(value: string): string {
  const url = new URL(value.trim());
  const host = url.hostname.toLowerCase();
  if (url.protocol !== "https:" || url.username || url.password || !host.includes(".") ||
    host.endsWith(".local") || host.endsWith(".localhost") || host.endsWith(".internal") ||
    /^[\d.]+$/.test(host) || host.includes(":")) {
    throw new Error("Use a public HTTPS broadcaster URL, without embedded passwords or raw IP addresses.");
  }
  return url.href;
}

export function parsePersonalStreams(text: string, confirmed: boolean): PersonalStream[] {
  if (!confirmed) throw new Error("Confirm these are authorized US English streams first.");
  if (new TextEncoder().encode(text).byteLength > MAX_PLAYLIST_BYTES) throw new Error("Keep playlists under 1 MB.");
  const lines = text.trim().split(/\r?\n/);
  const streams: PersonalStream[] = [];
  const seen = new Set<string>();
  let name = "Personal stream", allowed = true;
  for (const line of lines) {
    const value = line.trim();
    if (!value) continue;
    if (value.startsWith("#EXTINF:")) {
      name = (value.slice(value.lastIndexOf(",") + 1).trim() || "Personal stream").slice(0, 120);
      const country = value.match(/tvg-country="([^"]*)"/i)?.[1];
      const language = value.match(/tvg-language="([^"]*)"/i)?.[1];
      allowed = (!country || /^(US|USA|United States)$/i.test(country)) && (!language || /^(en|eng|English)$/i.test(language));
      continue;
    }
    if (value.startsWith("#")) continue;
    if (!allowed) { allowed = true; name = "Personal stream"; continue; }
    let url: string;
    try { url = publicStreamUrl(value); } catch { name = "Personal stream"; continue; }
    if (!seen.has(url) && streams.length < 200) {
      seen.add(url);
      streams.push({ id: `personal-${streams.length}`, name, url });
    }
    name = "Personal stream";
  }
  if (!streams.length) throw new Error("No eligible public HTTPS US English streams found.");
  return streams;
}