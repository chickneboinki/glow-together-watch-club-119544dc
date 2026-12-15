import { IMPORTED_CHANNELS } from "./live-tv-imported";
import { publicStreamUrl } from "./personal-streams";

export const LIVE_CATEGORIES = ["All", "24/7 Anime & Cartoons", "Food & Cooking", "News", "Sports Highlights", "Movies & Series", "Space & Nature", "More Channels"] as const;
export type LiveCategory = typeof LIVE_CATEGORIES[number];
export type LiveChannel = {
  id: string; name: string; category: Exclude<LiveCategory, "All">;
  tag: string; description: string; language: "English"; country: "US";
  url: string; publisher: string; unavailableReason?: string; unverified?: boolean;
};

// Keep existing stations first, then add English US playlist entries without playback checks.
const CURATED_CHANNELS: LiveChannel[] = [
  {
    "id": "bloomberg",
    "name": "Bloomberg TV",
    "category": "News",
    "tag": "BTV",
    "description": "Markets, business and breaking financial news.",
    "language": "English",
    "country": "US",
    "url": "https://bloomberg.com/media-manifest/streams/us.m3u8",
    "publisher": "Bloomberg"
  },
  {
    "id": "abcnews",
    "name": "ABC News Live",
    "category": "News",
    "tag": "ABC",
    "description": "Breaking news and live reporting from across America.",
    "language": "English",
    "country": "US",
    "url": "https://abcnews-livestreams.akamaized.net/out/v1/42a9b78d0a1f4b6599bbdfb1ae512bc4/abcn-live-01-cmaf-manifest/abcn-live-01-index.m3u8",
    "publisher": "ABC News"
  },
  {
    "id": "nbcnews",
    "name": "NBC News NOW",
    "category": "News",
    "tag": "NBC",
    "description": "Live headlines, in-depth reporting and national news.",
    "language": "English",
    "country": "US",
    "url": "https://d1si3n1st4nkgb.cloudfront.net/10502/88896001/hls/master.m3u8?ads.xumo_channelId=88896001",
    "publisher": "NBCUniversal"
  },
  {
    id: "news12", name: "News12 New York", category: "News", tag: "N12",
    description: "Local headlines, weather and community stories from the New York area.",
    language: "English", country: "US", publisher: "News12 / Altice USA",
    url: "https://cda7bae2.wurl.com/master/f36d25e7e52f1ba8d7e56eb859c636563214f541/Vml6aW9fTmV3czEyTmV3WW9ya19ITFM/playlist.m3u8",
  },
  {
    "id": "scripps",
    "name": "Scripps News",
    "category": "News",
    "tag": "SN",
    "description": "Independent reporting and stories from across the country.",
    "language": "English",
    "country": "US",
    "url": "https://aka-live1050.delivery.roku.com/a48b72c9-5755-4ede-9dac-9e51e4ca5cc8/t2-origin/out/v1/live.m3u8",
    "publisher": "E.W. Scripps"
  },
  {
    "id": "foxweather",
    "name": "FOX Weather",
    "category": "News",
    "tag": "FOX",
    "description": "Forecasts, storm tracking and weather coverage nationwide.",
    "language": "English",
    "country": "US",
    "url": "https://aka-live1050.delivery.roku.com/2ff50939-341e-4fa8-becf-718769322f14/t2-origin/out/v1/live.m3u8",
    "publisher": "FOX Weather"
  },
  {
    "id": "weathernation",
    "name": "WeatherNation",
    "category": "News",
    "tag": "WN",
    "description": "Round-the-clock American forecasts and severe weather updates.",
    "language": "English",
    "country": "US",
    "url": "https://aka-live1050.delivery.roku.com/90ba101a-eef0-4c48-b464-b5ef935b5dcb/t2-origin/out/v1/live.m3u8",
    "publisher": "WeatherNation"
  },
  {
    "id": "nbcsports",
    "name": "NBC Sports NOW",
    "category": "Sports Highlights",
    "tag": "NBCS",
    "description": "Sports conversation, highlights and select free programming.",
    "language": "English",
    "country": "US",
    "url": "https://d4whmvwm0rdvi.cloudfront.net/10007/99993008/hls/master.m3u8?ads.xumo_channelId=99993008",
    "publisher": "NBCUniversal"
  },
  {
    "id": "pga",
    "name": "PGA TOUR",
    "category": "Sports Highlights",
    "tag": "PGA",
    "description": "Golf highlights, memorable rounds and player stories.",
    "language": "English",
    "country": "US",
    "url": "https://d11k1mnrgfposz.cloudfront.net/playlist.m3u8",
    "publisher": "PGA TOUR"
  },
  {
    "id": "ftf",
    "name": "FTF Sports",
    "category": "Sports Highlights",
    "tag": "FTF",
    "description": "Free sports programming, features and select events.",
    "language": "English",
    "country": "US",
    "url": "https://1593604785.rsc.cdn77.org/FTF/FTF_SCTE.m3u8",
    "publisher": "FTF Sports"
  },
  {
    "id": "sportsfirst",
    "name": "Sports First TV",
    "category": "Sports Highlights",
    "tag": "S1",
    "description": "A free lineup of sports programming and highlights.",
    "language": "English",
    "country": "US",
    "url": "https://do5w74cshknmq.cloudfront.net/scheduler/scheduleMaster/442.m3u8",
    "publisher": "Sports First TV"
  },
  {
    "id": "tvssports",
    "name": "TVS Sports Bureau",
    "category": "Sports Highlights",
    "tag": "TVS",
    "description": "Classic sports programming from the TVS network.",
    "language": "English",
    "country": "US",
    "url": "https://rpn.bozztv.com/gusa/gusa-tvssportsbureau/index.m3u8",
    "publisher": "TVS Television Network"
  },
  {
    "id": "tvswomen",
    "name": "TVS Women Sports",
    "category": "Sports Highlights",
    "tag": "TVSW",
    "description": "Women’s sports programming and classic competition.",
    "language": "English",
    "country": "US",
    "url": "https://rpn.bozztv.com/gusa/gusa-tvswsn/index.m3u8",
    "publisher": "TVS Television Network"
  },
  {
    "id": "metvtoons",
    "name": "MeTV Toons",
    "category": "24/7 Anime & Cartoons",
    "tag": "TOONS",
    "description": "A collection of classic American cartoons and animation.",
    "language": "English",
    "country": "US",
    "url": "https://sr-live-weigel1.akamaized.net/out/v1/0d1dbf29e64e47bc991796cc24fbeb97/index_2.m3u8",
    "publisher": "Weigel Broadcasting"
  },
  {
    "id": "filmrise",
    "name": "FilmRise Classic TV",
    "category": "Movies & Series",
    "tag": "FR",
    "description": "Timeless television and familiar favorites.",
    "language": "English",
    "country": "US",
    "url": "https://d2tv4k5moji5m7.cloudfront.net/v1/master/3722c60a815c199d9c0ef36c5b73da68a62b09d1/cc-lu4pzh9l4b57p/master.m3u8",
    "publisher": "FilmRise"
  },
  {
    "id": "dove",
    "name": "Dove Channel",
    "category": "Movies & Series",
    "tag": "DOVE",
    "description": "Family-friendly movies and feel-good television.",
    "language": "English",
    "country": "US",
    "url": "https://linear-896.frequency.stream/dist/cineverse/896/hls/master/playlist.m3u8",
    "publisher": "Cineverse"
  },
  {
    "id": "bobross",
    "name": "The Bob Ross Channel",
    "category": "Movies & Series",
    "tag": "BOB",
    "description": "Relax with The Joy of Painting and beloved landscapes.",
    "language": "English",
    "country": "US",
    "url": "https://wurlcineverse.global.transmit.live/hls/678863ef58870f59fceabf94/v1/cinedigm_entertainment_corp_thebobrosschannel_1/vizio_us/latest/main/hls/playlist.m3u8",
    "publisher": "Bob Ross / Cineverse"
  },
  {
    "id": "akc",
    "name": "AKC TV",
    "category": "Space & Nature",
    "tag": "AKC",
    "description": "Meet remarkable dogs, discover breeds and explore canine life.",
    "language": "English",
    "country": "US",
    "url": "https://broadcast.blivenyc.com/speed/broadcast/22/desktop-playlist.m3u8",
    "publisher": "American Kennel Club"
  }
];

const curatedUrls = new Set(CURATED_CHANNELS.map(channel => channel.url));
export function feedRestriction(url: string): string | undefined {
  try { publicStreamUrl(url); return undefined; }
  catch { return "Blocked: use a public HTTPS broadcaster feed without passwords or raw IP addresses."; }
}
export function cleanChannelName(name: string): string {
  // EXTINF attributes may contain commas; take the display name after group-title.
  const label = name.includes('group-title=') ? name.replace(/^.*group-title="[^"]*",/, "") : name;
  return label.replace(/\s*\(United States\)\s*/gi, "").trim();
}
export const LIVE_CHANNELS: LiveChannel[] = [...CURATED_CHANNELS, ...IMPORTED_CHANNELS.filter(channel => !curatedUrls.has(channel.url))].map(channel => ({
  ...channel,
  name: cleanChannelName(channel.name),
  ...(feedRestriction(channel.url) ? { unavailableReason: feedRestriction(channel.url)! } : {}),
  category: /cooking|food|kitchen|chef|recipe|tastemade|bon appetit|hungry/i.test(`${channel.name} ${channel.description}`) ? "Food & Cooking" : channel.category,
}));

export const SLEEP_MINUTES = [15, 30, 45, 60] as const;
export function sleepDeadline(minutes: number, now: number): number | null {
  return SLEEP_MINUTES.some(value => value === minutes) ? now + minutes * 60_000 : null;
}
export function channelsInCategory(category: LiveCategory, query = ""): LiveChannel[] {
  const term = query.trim().toLowerCase();
  return LIVE_CHANNELS.filter(channel => (category === "All" || channel.category === category)
    && (!term || `${channel.name} ${channel.publisher} ${channel.description}`.toLowerCase().includes(term)));
}
export function playableChannel(id: string | undefined): LiveChannel | undefined {
  return LIVE_CHANNELS.find(channel => channel.id === id && channel.url && !channel.unavailableReason);
}