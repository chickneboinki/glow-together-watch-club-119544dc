import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { tmdb, type TmdbItem } from "@/lib/tmdb.functions";
import { Grid, img, Rail, Shell, Status } from "./Shell";

type Section = { label: string; subtitle?: string; path: string; params?: Record<string, string> };

const sel = "h-8 rounded-lg border border-border bg-secondary/60 px-2.5 text-xs font-semibold outline-none";

export function Listing({ title, subtitle, type, params, sections, hero, searchPlaceholder }: { title: string; subtitle: string; type: "movie" | "tv"; params?: Record<string, string>; sections: Section[]; hero?: boolean; searchPlaceholder: string }) {
  const [view, setView] = useState<"rails" | "grid">("rails");
  const [genre, setGenre] = useState("");
  const [year, setYear] = useState("");
  const [rating, setRating] = useState("");
  const [sort, setSort] = useState("");
  const [q, setQ] = useState("");
  const genres = useQuery({ queryKey: ["genres", type], queryFn: () => tmdb({ data: { path: `/genre/${type}/list` } }) });
  const filtered = !!(genre || year || rating || sort || q.trim());
  const base = { ...params, ...(genre ? { with_genres: [params?.["with_genres"], genre].filter(Boolean).join(",") } : {}), ...(year ? { [type === "tv" ? "first_air_date_year" : "primary_release_year"]: year } : {}), ...(rating ? { "vote_average.gte": rating, "vote_count.gte": "100" } : {}), ...(sort ? { sort_by: sort } : {}) };
  const featured = useQuery({ queryKey: ["list", sections[0]?.path, params, sections[0]?.params, 1], enabled: Boolean(hero && sections[0]), queryFn: () => tmdb({ data: { path: sections[0]?.path ?? `/discover/${type}`, params: { ...params, ...sections[0]?.params, page: "1" } } }) });
  const fq = useInfiniteQuery({
    queryKey: ["filtered", type, base, q, view],
    enabled: filtered || view === "grid",
    initialPageParam: 1,
    getNextPageParam: (last: { page: number; total_pages: number; results: TmdbItem[] }) => last.page < Math.min(last.total_pages, 500) ? last.page + 1 : undefined,
    queryFn: ({ pageParam }) => q.trim() ? tmdb({ data: { path: `/search/${type}`, params: { query: q.trim(), page: String(pageParam) } } }) : tmdb({ data: { path: `/discover/${type}`, params: { ...base, page: String(pageParam) } } }),
  });
  const years = Array.from({ length: 40 }, (_, i) => String(new Date().getFullYear() - i));
  const heroItem: TmdbItem | undefined = hero ? (featured.data?.results ?? [])[0] : undefined;
  return (
    <Shell bare={hero}>
      {heroItem && <Hero item={heroItem} type={type} others={(featured.data?.results ?? []).slice(0, 5)} />}
      <div className={hero ? "px-4 sm:px-6 lg:px-10 pb-16" : ""}>
        <div className="flex flex-wrap items-end justify-between gap-4 mt-8">
          <div>
            <h1 className="text-4xl sm:text-5xl font-black tracking-tight">{title}</h1>
            <p className="text-sm text-muted-foreground mt-2">{subtitle}</p>
          </div>
          <div className="flex items-center gap-2">
            <input aria-label={searchPlaceholder} data-no-live-search value={q} onChange={e => setQ(e.target.value)} placeholder={searchPlaceholder} className="h-9 w-56 rounded-full border border-border bg-secondary/60 px-4 text-xs outline-none" />
            <div className="flex rounded-full border border-border p-0.5 bg-secondary/60">
              {(["rails", "grid"] as const).map(v => <button key={v} onClick={() => setView(v)} className={`h-8 px-3 rounded-full text-xs font-bold capitalize ${view === v ? "bg-foreground text-background" : "text-muted-foreground"}`}>{v}</button>)}
            </div>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-3 text-sm font-semibold"><Link to="/live" className="catalog-more">Live TV guide</Link><Link to="/live" search={{ category: "Sports Highlights" }} className="catalog-more">Free sports channels</Link><Link to="/sports" className="catalog-more">Sports match centre</Link></div>
        <div className="flex flex-wrap gap-2 mt-4">
          <select aria-label="Genre" value={genre} onChange={e => setGenre(e.target.value)} className={sel}><option value="">All genres</option>{(genres.data?.genres ?? []).map((g: any) => <option key={g.id} value={g.id}>{g.name}</option>)}</select>
          <select aria-label="Year" value={year} onChange={e => setYear(e.target.value)} className={sel}><option value="">Any year</option>{years.map(y => <option key={y}>{y}</option>)}</select>
          <select aria-label="Rating" value={rating} onChange={e => setRating(e.target.value)} className={sel}><option value="">Any rating</option>{["9", "8", "7", "6", "5"].map(r => <option key={r} value={r}>{r}+ ★</option>)}</select>
          <select aria-label="Sort" value={sort} onChange={e => setSort(e.target.value)} className={sel}><option value="">Sort: default</option><option value="popularity.desc">Most popular</option><option value="vote_average.desc">Top rated</option><option value={type === "tv" ? "first_air_date.desc" : "primary_release_date.desc"}>Newest</option></select>
        </div>
        {filtered || view === "grid"
          ? <div className="mt-8">{fq.data ? <Grid items={uniqueTitles(fq.data.pages.flatMap(page => page.results ?? []))} type={type} /> : <Status error={fq.error} />}{fq.hasNextPage && <button className="catalog-more" disabled={fq.isFetchingNextPage} onClick={() => void fq.fetchNextPage()}>{fq.isFetchingNextPage ? "Loading more titles…" : "Show more titles"}</button>}{fq.isError && fq.data && <p role="alert">More titles couldn’t load. Try again.</p>}</div>
          : sections.map(section => <ExpandedRail key={section.label} section={section} type={type} params={params} />)}
      </div>
    </Shell>
  );
}

function Hero({ item, type, others }: { item: TmdbItem; type: "movie" | "tv"; others: TmdbItem[] }) {
  const [cur, setCur] = useState(item);
  const t = (cur.media_type as "movie" | "tv") ?? type;
  return (
    <section className="relative -mt-14 min-h-[560px] flex items-end">
      <img src={img(cur.backdrop_path, "original")} alt="" className="absolute inset-0 w-full h-full object-cover" />
      <div className="absolute inset-0 bg-gradient-to-t from-background via-background/40 to-background/10" />
      <div className="absolute inset-0 bg-gradient-to-r from-background/80 to-transparent" />
      <div className="relative w-full px-4 sm:px-6 lg:px-10 pb-10 flex flex-wrap items-end justify-between gap-6">
        <div className="max-w-xl">
          <span className="rounded-full border border-border bg-background/50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider">Featured {type === "tv" ? "anime" : "title"}</span> <span className="text-xs font-bold text-primary">★ {cur.vote_average?.toFixed(1)}</span>
          <h2 className="text-5xl sm:text-6xl font-black tracking-tight leading-[0.95] mt-3">{cur.title ?? cur.name}</h2>
          <p className="text-xs text-muted-foreground mt-3">{(cur.first_air_date ?? cur.release_date ?? "").slice(0, 4)}</p>
          <p className="text-sm opacity-90 mt-2 line-clamp-3">{cur.overview}</p>
          <div className="flex gap-2 mt-5">
            {t === "tv"
              ? <Link to="/watch/tv/$id" params={{ id: String(cur.id) }} search={{ s: 1, e: 1 }} className="h-11 px-6 rounded-full bg-foreground text-background font-bold text-sm inline-flex items-center">▶ Watch Now</Link>
              : <Link to="/watch/$id" params={{ id: String(cur.id) }} className="h-11 px-6 rounded-full bg-foreground text-background font-bold text-sm inline-flex items-center">▶ Watch Now</Link>}
            {t === "tv"
              ? <Link to="/tv/$id" params={{ id: String(cur.id) }} className="h-11 px-5 rounded-full border border-border bg-background/50 font-bold text-sm inline-flex items-center">ⓘ Details</Link>
              : <Link to="/movie/$id" params={{ id: String(cur.id) }} className="h-11 px-5 rounded-full border border-border bg-background/50 font-bold text-sm inline-flex items-center">ⓘ Details</Link>}
          </div>
        </div>
        <div className="hidden lg:flex gap-2">
          {others.map(o => (
            <button key={o.id} onClick={() => setCur(o)} className={`relative w-28 aspect-video rounded-lg overflow-hidden ring-2 ${o.id === cur.id ? "ring-foreground" : "ring-transparent opacity-70"}`}>
              <img src={img(o.backdrop_path, "w300")} alt="" className="w-full h-full object-cover" />
              <span className="absolute inset-x-0 bottom-0 p-1 text-[9px] font-bold truncate bg-gradient-to-t from-background to-transparent">{o.title ?? o.name}</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

function uniqueTitles(items: TmdbItem[]): TmdbItem[] {
  const seen = new Set<number>();
  return items.filter(item => { if (seen.has(item.id)) return false; seen.add(item.id); return true; });
}
function ExpandedRail({ section, type, params }: { section: Section; type: "movie" | "tv"; params?: Record<string, string> | undefined }) {
  const query = useInfiniteQuery({
    queryKey: ["expanded-list", section.path, params, section.params], initialPageParam: 1, staleTime: 5 * 60_000,
    queryFn: ({ pageParam }) => tmdb({ data: { path: section.path, params: { ...params, ...section.params, page: String(pageParam) } } }),
    getNextPageParam: (last: { page: number; total_pages: number; results: TmdbItem[] }) => last.page < Math.min(last.total_pages, 500) ? last.page + 1 : undefined,
  });
  if (!query.data) return <Status error={query.error} />;
  return <div><Rail title={section.label} subtitle={section.subtitle} items={uniqueTitles(query.data.pages.flatMap(page => page.results ?? []))} type={type} />
    {query.hasNextPage && <button className="catalog-more mt-3" disabled={query.isFetchingNextPage} onClick={() => void query.fetchNextPage()}>{query.isFetchingNextPage ? "Loading more titles…" : `More ${section.label}`}</button>}
    {query.isError && <p role="alert" className="mt-2 text-sm text-muted-foreground">More titles couldn’t load. Try again.</p>}
  </div>;
}
