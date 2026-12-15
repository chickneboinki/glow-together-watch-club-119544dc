import { setPlaybackAutoPrefs, usePlaybackAutoPrefs, type PlaybackAutoPrefs } from "@/lib/playback-automation";
export function PlaybackOptions() {
  const prefs = usePlaybackAutoPrefs();
  const options: Array<{ key: keyof PlaybackAutoPrefs; label: string }> = [
    { key: "autoSkipIntro", label: "Auto Skip Intro" }, { key: "autoSkipOutro", label: "Auto Skip Outro" },
    { key: "autoNextEpisode", label: "Auto Next Episode" }, { key: "autoReFullscreen", label: "Auto Re-Fullscreen" },
  ];
  return <fieldset className="mt-6 rounded-2xl border border-border bg-background/60 p-4">
    <legend className="px-2 text-sm font-bold">Episode playback options</legend>
    <div className="flex flex-wrap gap-3">{options.map(({ key, label }) => <label key={key} className="flex cursor-pointer items-center gap-2 rounded-lg border border-border px-3 py-2 text-xs font-semibold">
      <input type="checkbox" checked={Boolean(prefs[key])} onChange={event => setPlaybackAutoPrefs({ [key]: event.target.checked })} className="size-4 accent-primary" />{label}
    </label>)}</div>
    <p className="mt-3 text-xs text-muted-foreground">Applies to series and anime. Skipping requires valid timing information from the source.</p>
  </fieldset>;
}
