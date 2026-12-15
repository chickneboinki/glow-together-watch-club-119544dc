import { XMLParser } from "fast-xml-parser";
import { LIVE_CHANNELS, type LiveChannel } from "./live-tv";
import { xmltvTime, type GuideProgram, type GuideData, type ChannelSchedule } from "./live-epg";

const SOURCES = [
  { name: "Pluto TV", url: "https://i.mjh.nz/PlutoTV/us.xml" },
  { name: "Samsung TV Plus", url: "https://i.mjh.nz/SamsungTVPlus/us.xml" },
];
type SourceGuide = { channels: Map<string, { name: string; logo: string }>; programs: Map<string, GuideProgram[]> };
const cache = new Map<string, { expires: number; guide: SourceGuide }>();
const pending = new Map<string, Promise<SourceGuide>>();
const normalize = (name: string) => name.toLowerCase().replace(/[^a-z0-9]/g, "");
const safeImage = (value: string | undefined) => value?.startsWith("https://") ? value : "";
type XMLText = string | { "#text"?: string };
const text = (value: XMLText | XMLText[] | undefined): string => {
  const first = Array.isArray(value) ? value[0] : value;
  return typeof first === "string" ? first : first?.["#text"] ?? "";
};

async function readGuide(url: string): Promise<string> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12_000);
  try {
    const response = await fetch(url, { signal: controller.signal, headers: { Accept: "application/xml" } });
    if (!response.ok || !response.body) throw new Error("Guide unavailable");
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let xml = "", size = 0;
    try {
      for (;;) {
        const part = await reader.read();
        if (part.done) break;
        size += part.value.byteLength;
        if (size > 12_000_000) { controller.abort(); throw new Error("Guide exceeds limit"); }
        xml += decoder.decode(part.value, { stream: true });
      }
      return xml + decoder.decode();
    } finally { reader.releaseLock(); }
  } finally { clearTimeout(timeout); }
}

async function sourceGuide(url: string): Promise<SourceGuide> {
  const now = Date.now();
  const saved = cache.get(url);
  if (saved && saved.expires > now) return saved.guide;
  const running = pending.get(url);
  if (running) return running;
  const work = (async () => {
    const xml = await readGuide(url);
    const parser = new XMLParser({ ignoreAttributes: false, parseTagValue: false, processEntities: true });
    const channels: SourceGuide["channels"] = new Map();
    const programs: SourceGuide["programs"] = new Map();
    for (const match of xml.matchAll(/<channel\b[^>]*>[\s\S]*?<\/channel>/g)) {
      const parsed = parser.parse(match[0]) as { channel: { "@_id": string; "display-name"?: XMLText; icon?: { "@_src"?: string } } };
      const channel = parsed.channel;
      channels.set(channel["@_id"], { name: text(channel["display-name"]), logo: safeImage(channel.icon?.["@_src"]) });
    }
    for (const match of xml.matchAll(/<programme\b[^>]*>[\s\S]*?<\/programme>/g)) {
      const parsed = parser.parse(match[0]) as { programme: {
        "@_channel": string; "@_start": string; "@_stop": string;
        title?: XMLText; "sub-title"?: XMLText; desc?: XMLText;
        icon?: { "@_src"?: string }; rating?: { value?: XMLText };
        "episode-num"?: XMLText | XMLText[]; video?: { quality?: XMLText }; subtitles?: unknown;
      } };
      const p = parsed.programme;
      const start = xmltvTime(p["@_start"]), end = xmltvTime(p["@_stop"]);
      const title = text(p.title);
      if (!title || !Number.isFinite(start) || end <= start || end < now - 4 * 3_600_000 || start > now + 24 * 3_600_000) continue;
      const badges: string[] = [];
      const quality = text(p.video?.quality);
      if (quality) badges.push(quality);
      if (p.subtitles !== undefined) badges.push("CC");
      const episodeValue = text(p["episode-num"]);
      const program: GuideProgram = {
        id: `${p["@_channel"]}-${start}`, channelId: p["@_channel"], title,
        subtitle: text(p["sub-title"]), description: text(p.desc), start, end,
        image: safeImage(p.icon?.["@_src"]), rating: text(p.rating?.value),
        episode: /^\d{14}/.test(episodeValue) ? "" : episodeValue, badges,
      };
      const list = programs.get(p["@_channel"]) ?? [];
      list.push(program); programs.set(p["@_channel"], list);
    }
    for (const [id, list] of programs) {
      const unique = new Map(list.map(program => [program.id, program]));
      programs.set(id, [...unique.values()].sort((a, b) => a.start - b.start));
    }
    const guide = { channels, programs };
    cache.set(url, { expires: now + 15 * 60_000, guide });
    return guide;
  })();
  pending.set(url, work);
  try { return await work; } finally { pending.delete(url); }
}

function matchChannel(channel: LiveChannel, guide: SourceGuide): string | undefined {
  const plutoId = channel.url.match(/(?:plu-|\/channels\/)([a-f0-9]{24})/i)?.[1];
  // A known distributor ID takes precedence: never attach a flagship network's schedule to its FAST spin-off.
  if (plutoId) return guide.channels.has(plutoId) ? plutoId : undefined;
  const name = normalize(channel.name);
  return [...guide.channels].find(([, entry]) => normalize(entry.name) === name)?.[0];
}

export async function fetchLiveGuide(ids: string[]): Promise<GuideData> {
  const channels = LIVE_CHANNELS.filter(channel => ids.includes(channel.id));
  const results = await Promise.all(SOURCES.map(async source => {
    try { return { source: source.name, guide: await sourceGuide(source.url) }; }
    catch { return { source: source.name, guide: null }; }
  }));
  const schedules: ChannelSchedule[] = channels.map(channel => {
    for (const result of results) {
      if (!result.guide) continue;
      const id = matchChannel(channel, result.guide);
      if (!id) continue;
      const programs = result.guide.programs.get(id) ?? [];
      if (!programs.length) continue;
      return { channelId: channel.id, logo: result.guide.channels.get(id)?.logo ?? "", source: result.source,
        programs: programs.map(program => ({ ...program, channelId: channel.id })) };
    }
    return { channelId: channel.id, logo: "", source: "", programs: [] };
  });
  return { schedules, updatedAt: Date.now(), unavailableSources: results.filter(result => !result.guide).map(result => result.source) };
}