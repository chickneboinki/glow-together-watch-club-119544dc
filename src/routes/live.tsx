import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useQueries, useSuspenseQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { Radio, Play, ArrowRight, Heart, Search, Tv, Clock, X } from "lucide-react";
import { z } from "zod";
import { Shell } from "@/components/fx/Shell";
import { CustomPlayer } from "@/components/player";
import { ChannelGuide, StationLogo } from "@/components/live/ChannelGuide";
import { PersonalStreams } from "@/components/live/PersonalStreams";
import type { PersonalStream } from "@/lib/personal-streams";
import { Button } from "@/components/ui/button";
import { LIVE_CATEGORIES, LIVE_CHANNELS, channelsInCategory, playableChannel, type LiveChannel } from "@/lib/live-tv";
import { getLiveGuide } from "@/lib/live-epg.functions";
import { currentProgram, nextProgram, programProgress, minutesRemaining, guideTime, type GuideProgram, type ChannelSchedule } from "@/lib/live-epg";
import { cn } from "@/lib/utils";

type GuideSearch = { category?: string | undefined; channel?: string | undefined; q?: string | undefined };
const categoryOf = (value: string | undefined) => LIVE_CATEGORIES.find(category => category === value) ?? "All";
function baseIds(search: GuideSearch) {
  const ids = channelsInCategory(categoryOf(search.category)).slice(0, 60).map(channel => channel.id);
  const selected = playableChannel(search.channel)?.id ?? "bloomberg";
  return [...new Set([...ids, selected])];
}
const guideOptions = (ids: string[]) => queryOptions({
  queryKey: ["live-program-guide", ids.join("|")],
  queryFn: () => getLiveGuide({ data: { channelIds: ids } }),
  staleTime: 15 * 60_000,
  refetchInterval: 15 * 60_000,
  retry: false,
});

export const Route = createFileRoute("/live")({
  validateSearch: z.object({ category: z.string().optional(), channel: z.string().optional(), q: z.string().optional() }),
  loaderDeps: ({ search }) => ({ category: search.category, channel: search.channel }),
  loader: ({ context, deps }) => context.queryClient.ensureQueryData(guideOptions(baseIds(deps))),
  head: () => ({ meta: [
    { title: "Live TV Program Guide — BirchOS TV" },
    { name: "description", content: "Browse American English live channels, food and cooking, cartoons, news and sports with real program schedules, favorites and BirchOS TV's cinema player." },
    { property: "og:title", content: "Live TV Program Guide — BirchOS TV" },
    { property: "og:description", content: "Your American English TV guide: what's on now, time remaining, upcoming programs and favorite channels." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: LiveTV,
});

function LiveTV() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const category = categoryOf(search.category);
  const favoriteView = search.category === "Favorites";
  const initialIds = useMemo(() => baseIds(search), [search.category, search.channel]);
  const { data: initialGuide } = useSuspenseQuery(guideOptions(initialIds));
  const [now, setNow] = useState(0);
  const [windowStart, setWindowStart] = useState(0);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [favoriteError, setFavoriteError] = useState("");
  const [autoPlay, setAutoPlay] = useState(false);
  const [error, setError] = useState("");
  const [visibleCount, setVisibleCount] = useState(60);
  const [preview, setPreview] = useState<{ channelId: string; program: GuideProgram | undefined } | null>(null);
  const [playerOpen, setPlayerOpen] = useState(false);
  const [personalStream, setPersonalStream] = useState<PersonalStream | null>(null);
  useEffect(() => {
    const time = Date.now(); setNow(time); setWindowStart(Math.floor(time / 1_800_000) * 1_800_000);
    const timer = setInterval(() => setNow(Date.now()), 15_000);
    try {
      const saved: unknown = JSON.parse(localStorage.getItem("birchos-live-favorites") ?? "[]");
      if (Array.isArray(saved)) setFavorites(saved.filter((id): id is string => typeof id === "string" && Boolean(playableChannel(id))));
    } catch { /* Unavailable browser storage does not prevent watching. */ }
    return () => clearInterval(timer);
  }, []);
  useEffect(() => { setVisibleCount(60); setPreview(null); }, [category, favoriteView, search.q]);
  const knownSchedules = useMemo(() => new Map(initialGuide.schedules.map(schedule => [schedule.channelId, schedule])), [initialGuide]);
  const channels = useMemo(() => {
    const term = (search.q ?? "").trim().toLowerCase();
    return channelsInCategory(category).filter(channel => (!favoriteView || favorites.includes(channel.id)) && (!term ||
      `${channel.name} ${channel.publisher} ${channel.description}`.toLowerCase().includes(term) ||
      knownSchedules.get(channel.id)?.programs.some(program => `${program.title} ${program.subtitle}`.toLowerCase().includes(term))));
  }, [category, search.q, favoriteView, favorites, knownSchedules]);
  const visible = channels.slice(0, visibleCount);
  const extraIds = visible.filter(channel => !initialIds.includes(channel.id)).map(channel => channel.id);
  const batches = Array.from({ length: Math.ceil(extraIds.length / 60) }, (_, index) => extraIds.slice(index * 60, (index + 1) * 60));
  const extras = useQueries({ queries: batches.map(guideOptions) });
  const schedules = new Map<string, ChannelSchedule>(knownSchedules);
  for (const result of extras) for (const schedule of result.data?.schedules ?? []) schedules.set(schedule.channelId, schedule);
  const selected = playableChannel(search.channel) ?? playableChannel("bloomberg");
  const watching = personalStream ?? selected;
  const servers = useMemo(() => watching ? [{ id: watching.id, name: watching.name, url: watching.url, type: "hls" as const, priority: 0 }] : [], [watching]);
  const channelNumbers = useMemo(() => new Map(LIVE_CHANNELS.map((channel, index) => [channel.id, index + 1])), []);
  if (!selected) return null;
  const selectedSchedule = schedules.get(selected.id);
  const airing = personalStream ? undefined : currentProgram(selectedSchedule?.programs ?? [], now);
  const upNext = personalStream ? undefined : nextProgram(selectedSchedule?.programs ?? [], now);
  const previewChannel = playableChannel(preview?.channelId) ?? selected;
  const previewSchedule = schedules.get(previewChannel.id);
  const shown = preview?.program ?? currentProgram(previewSchedule?.programs ?? [], now);
  const shownNext = shown ? previewSchedule?.programs.find(program => program.start >= shown.end) : nextProgram(previewSchedule?.programs ?? [], now);
  const shownLive = Boolean(shown && shown.start <= now && shown.end > now);
  const toggleFavorite = (id: string) => {
    const next = favorites.includes(id) ? favorites.filter(value => value !== id) : [...favorites, id];
    setFavorites(next);
    try { localStorage.setItem("birchos-live-favorites", JSON.stringify(next)); setFavoriteError(""); }
    catch { setFavoriteError("Favorites will last for this visit only; browser storage is unavailable."); }
  };
  const tune = (channel: LiveChannel) => {
    if (!playableChannel(channel.id)) return;
    setPersonalStream(null);
    void navigate({ search: previous => ({ ...previous, channel: channel.id }), resetScroll: false });
    setAutoPlay(true); setPlayerOpen(true); setPreview(null); setError("");
  };
  const selectProgram = (channel: LiveChannel, program?: GuideProgram) => {
    setPreview({ channelId: channel.id, program });
    if (!program || (program.start <= now && program.end > now)) tune(channel);
  };
  const selectCategory = (value: string) => void navigate({ search: previous => ({ ...previous, category: value, q: undefined }), resetScroll: false });
  return <Shell>
    <div className="live-page epg-page mx-auto max-w-[1440px]">
      <header className="epg-heading">
        <h1 className="flex items-center gap-3 font-display text-2xl font-bold"><Radio className="size-5 text-primary" />Live TV</h1>
        <span className="text-xs text-muted-foreground">US · English <span className="mx-2">/</span>{LIVE_CHANNELS.length.toLocaleString("en-US")} feeds</span>
        <time className="epg-clock">{now ? guideTime(now) : "—"}</time>
      </header>
      <PersonalStreams onWatch={stream => { setPersonalStream(stream); setAutoPlay(true); setPlayerOpen(true); setError(""); }} onClear={() => { if (personalStream) { setPersonalStream(null); setPlayerOpen(false); } }} />
      <section className="epg-preview" aria-label="Program preview">
        <div className="epg-artwork">{shown?.image ? <img src={shown.image} alt={shown.title} onError={event => { event.currentTarget.hidden = true; }} /> : <StationLogo channel={previewChannel} logo={previewSchedule?.logo} large />}</div>
        <div className="epg-preview-copy">
          <p className="epg-kicker">{previewChannel.name} <span>CH {String(channelNumbers.get(previewChannel.id) ?? 0).padStart(3, "0")}</span></p>
          <h2 className="font-display text-2xl font-bold sm:text-3xl">{shown?.title ?? previewChannel.name}</h2>
          {shown?.subtitle && <p className="mt-1 text-sm text-muted-foreground">{shown.subtitle}{shown.episode ? ` · ${shown.episode}` : ""}</p>}
          <div className="epg-badges"><span>{shownLive ? "ON NOW" : shown ? shown.end <= now ? "ENDED" : "UPCOMING" : "LIVE CHANNEL"}</span>{shown && <span>{guideTime(shown.start)} – {guideTime(shown.end)}</span>}{shown?.badges.map(badge => <span key={badge}>{badge}</span>)}{shown?.rating && <span>{shown.rating}</span>}{previewChannel.unverified && <span>UNVERIFIED FEED</span>}</div>
          <p className="epg-synopsis">{shown?.description || (shown ? previewChannel.description : "Program schedule unavailable for this channel.")}</p>
          {shown && shownLive && <div className="epg-remaining"><div className="epg-progress" role="progressbar" aria-label="Current program progress" aria-valuenow={Math.round(programProgress(shown, now))} aria-valuemin={0} aria-valuemax={100}><span style={{ width: `${programProgress(shown, now)}%` }} /></div><span><Clock className="size-3" />{minutesRemaining(shown, now)}m left</span></div>}
          <div className="epg-preview-actions"><Button size="sm" onClick={() => tune(previewChannel)}><Play className="size-4" />Watch channel</Button><Button size="icon" variant="ghost" aria-label="Favorite preview channel" aria-pressed={favorites.includes(previewChannel.id)} title="Favorite channel" onClick={() => toggleFavorite(previewChannel.id)}><Heart className={favorites.includes(previewChannel.id) ? "fill-current text-primary" : ""} /></Button><p className="epg-up-next"><span>UP NEXT</span>{shownNext ? `${shownNext.title} · ${guideTime(shownNext.start)}` : "Schedule unavailable"}</p></div>
        </div>
      </section>
      {playerOpen && <section className="epg-player-section" aria-label="Now watching">
        <div className="epg-player"><CustomPlayer key={watching?.url} title={`${watching?.name}${airing ? ` · ${airing.title}` : ""}`} servers={servers} storageKey="birchos-live-tv" live ambientGlow autoPlay={autoPlay} maxRetries={1} onPlaybackError={() => setError(`${watching?.name}'s stream is unavailable or restricted in your region. Try another channel.`)} />{error && <p className="mt-3 text-sm text-destructive" role="alert">{error}</p>}</div>
        <div className="epg-player-info"><div className="flex items-center justify-between gap-3"><span className="live-on-air"><span className="live-dot" />NOW WATCHING</span><Button variant="ghost" size="icon" title="Close player" aria-label="Close player" onClick={() => { setPlayerOpen(false); setAutoPlay(false); }}><X /></Button></div><h3 className="mt-3 font-display text-xl font-bold">{airing?.title ?? watching?.name}</h3><p className="mt-2 text-sm text-muted-foreground">{airing?.subtitle || watching?.name}</p>{airing && <p className="mt-3 flex items-center gap-2 text-sm text-primary"><Clock className="size-4" />{minutesRemaining(airing, now)}m remaining</p>}<p className="mt-5 text-sm text-muted-foreground">{upNext ? `Next: ${upNext.title} at ${guideTime(upNext.start)}` : "Next program unavailable"}</p><Button variant="ghost" className="mt-5" onClick={() => { const eligible = LIVE_CHANNELS.filter(channel => playableChannel(channel.id)); const next = eligible[(eligible.findIndex(channel => channel.id === selected.id) + 1) % eligible.length]; if (next) tune(next); }}>Next channel<ArrowRight /></Button></div>
      </section>}
      <section aria-label="Channel guide" className="epg-browser">
        <div className="epg-browser-heading"><h2 className="font-display text-lg font-bold">TV guide <span className="live-count">{channels.length}</span></h2><label className="live-search"><Search className="size-4" /><input aria-label="Search channels and programs" placeholder="Search channels or shows…" value={search.q ?? ""} onChange={event => void navigate({ search: previous => ({ ...previous, q: event.target.value || undefined }), replace: true, resetScroll: false })} /></label></div>
        <div className="epg-browser-body"><aside className="epg-categories" aria-label="Channel categories">{[...LIVE_CATEGORIES, "Favorites"].map(value => <Button variant="ghost" key={value} className={cn("epg-category", (favoriteView ? value === "Favorites" : category === value) && "epg-category-active")} aria-pressed={favoriteView ? value === "Favorites" : category === value} onClick={() => selectCategory(value)}>{value === "Favorites" && <Heart className="size-3" />}<span>{value === "All" ? "All Channels" : value === "24/7 Anime & Cartoons" ? "Kids & Cartoons" : value === "Sports Highlights" ? "Sports" : value}</span></Button>)}</aside>
          <div className="min-w-0">{favoriteError && <p role="status" className="mb-3 text-xs text-muted-foreground">{favoriteError}</p>}<ChannelGuide channels={visible} schedules={schedules} now={now} windowStart={windowStart} selectedId={selected.id} previewId={preview?.program?.id} favorites={favorites} channelNumbers={channelNumbers} onWindowChange={setWindowStart} onSelect={selectProgram} onPreview={(channel, program) => setPreview({ channelId: channel.id, program })} onFavorite={toggleFavorite} />
            {extras.some(result => result.isFetching) && <p role="status" className="mt-3 text-xs text-muted-foreground">Updating program schedules…</p>}
            {extras.some(result => result.isError) && <p role="status" className="mt-3 text-xs text-muted-foreground">Some schedules could not load. Channels are still available to try.</p>}
            {channels.length > visibleCount && <div className="mt-5 flex items-center justify-center gap-4"><span className="text-xs text-muted-foreground">{visible.length} of {channels.length}</span><Button variant="outline" onClick={() => setVisibleCount(count => count + 60)}>Show more channels</Button></div>}
            {channels.length === 0 && <div className="live-empty"><Tv className="mx-auto mb-3 size-7 text-muted-foreground" /><h3 className="font-semibold">{favoriteView ? "No favorite channels yet" : "No matches found"}</h3><Button variant="outline" className="mt-4" onClick={() => selectCategory("All")}>All channels</Button></div>}
          </div>
        </div>
      </section>
      <footer className="epg-footer"><p>Schedules: Pluto TV & Samsung TV Plus via <a href="https://www.matthuisman.nz/" target="_blank" rel="noreferrer" className="underline underline-offset-4">public XMLTV guides</a>. Times are local. Schedule coverage varies; unavailable listings are never estimated.</p><p className="mt-2">Channel directory: <a href="https://github.com/iptv-org/iptv" target="_blank" rel="noreferrer" className="underline underline-offset-4">iptv-org</a>. Imported feeds remain unverified and may be offline or region-restricted. Insecure feeds are blocked, not silently upgraded or proxied.</p></footer>
    </div>
  </Shell>;
}
