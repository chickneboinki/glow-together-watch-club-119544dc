import { useRef } from "react";
import { ChevronLeft, ChevronRight, Heart, Radio } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { currentProgram, guideTime, nextProgram, minutesRemaining, type GuideProgram, type ChannelSchedule } from "@/lib/live-epg";
import type { LiveChannel } from "@/lib/live-tv";

export function StationLogo({ channel, logo, large = false }: { channel: LiveChannel; logo?: string | undefined; large?: boolean }) {
  return <span className={cn("epg-station-logo", large && "epg-station-logo-large")}>
    {logo ? <img src={logo} alt="" loading="lazy" onError={event => { event.currentTarget.hidden = true; }} /> : <span>{channel.tag}</span>}
  </span>;
}

type Props = {
  channels: LiveChannel[]; schedules: Map<string, ChannelSchedule>; now: number; windowStart: number;
  selectedId: string; previewId?: string | undefined; favorites: string[]; channelNumbers: Map<string, number>;
  onWindowChange: (start: number) => void; onSelect: (channel: LiveChannel, program?: GuideProgram) => void;
  onPreview: (channel: LiveChannel, program: GuideProgram) => void;
  onFavorite: (id: string) => void;
};
export function ChannelGuide({ channels, schedules, now, windowStart, selectedId, previewId, favorites, channelNumbers, onWindowChange, onSelect, onPreview, onFavorite }: Props) {
  const scroller = useRef<HTMLDivElement>(null);
  const windowEnd = windowStart + 4 * 3_600_000;
  const ticks = Array.from({ length: 8 }, (_, index) => windowStart + index * 30 * 60_000);
  const livePosition = (now - windowStart) / (windowEnd - windowStart) * 100;
  const reset = () => {
    onWindowChange(Math.floor(now / 1_800_000) * 1_800_000);
    scroller.current?.scrollTo({ left: 0, behavior: "auto" });
  };
  return <div className="epg-guide">
    <div className="epg-guide-controls">
      <span>{now ? new Date(windowStart).toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" }) : "Today"}</span>
      <div className="flex items-center gap-1">
        <Button variant="ghost" size="icon" title="Previous two hours" aria-label="Previous two hours" onClick={() => onWindowChange(windowStart - 2 * 3_600_000)}><ChevronLeft /></Button>
        <Button variant="outline" size="sm" onClick={reset}><Radio />Now</Button>
        <Button variant="ghost" size="icon" title="Next two hours" aria-label="Next two hours" onClick={() => onWindowChange(windowStart + 2 * 3_600_000)}><ChevronRight /></Button>
      </div>
    </div>
    <div className="epg-scroll" ref={scroller}>
      <div className="epg-table" role="table" aria-label="Live TV program schedule">
        <div className="epg-timeline" role="row">
          <div className="epg-channel-header" role="columnheader">CHANNEL</div>
          <div className="epg-time-axis">{ticks.map(tick => <span key={tick} role="columnheader">{now ? guideTime(tick) : "—"}</span>)}
            {livePosition >= 0 && livePosition <= 100 && <span className="epg-now-marker" style={{ left: `${livePosition}%` }}><i /></span>}
          </div>
        </div>
        {channels.map(channel => {
          const schedule = schedules.get(channel.id);
          const programs = schedule?.programs ?? [];
          const airing = currentProgram(programs, now);
          const next = nextProgram(programs, now);
          const inWindow = programs.filter(p => p.end > windowStart && p.start < windowEnd);
          return <div key={channel.id} className={cn("epg-row", selectedId === channel.id && "epg-row-selected")} role="row">
            <div className="epg-channel-cell" role="rowheader">
              <Button variant="ghost" className="epg-channel-button" disabled={Boolean(channel.unavailableReason)} onClick={() => onSelect(channel, airing)} title={channel.unavailableReason ?? `Watch ${channel.name}`} aria-label={`Watch ${channel.name}`}>
                <StationLogo channel={channel} logo={schedule?.logo} />
                <span className="epg-channel-text"><strong>{channel.name}</strong><small>{String(channelNumbers.get(channel.id) ?? 0).padStart(3, "0")}{channel.unavailableReason ? " · Blocked feed" : channel.unverified ? " · Unverified" : " · US"}</small></span>
              </Button>
              <Button variant="ghost" size="icon" className="epg-favorite" aria-label={`${favorites.includes(channel.id) ? "Remove" : "Add"} ${channel.name} ${favorites.includes(channel.id) ? "from" : "to"} favorites`} aria-pressed={favorites.includes(channel.id)} title="Favorite channel" onClick={() => onFavorite(channel.id)}><Heart className={favorites.includes(channel.id) ? "fill-current text-primary" : ""} /></Button>
            </div>
            <div className="epg-programs" role="cell">
              {inWindow.length === 0 ? <Button variant="ghost" className="epg-no-schedule" disabled={Boolean(channel.unavailableReason)} onClick={() => onSelect(channel)}><span>{channel.unavailableReason ? "Feed blocked" : "Schedule unavailable"}</span><small>{channel.unavailableReason ?? `${channel.name} · Watch channel`}</small></Button> : inWindow.map(program => {
                const live = program.start <= now && program.end > now;
                const left = Math.max(program.start, windowStart);
                const right = Math.min(program.end, windowEnd);
                return <Button variant="ghost" key={program.id} disabled={Boolean(channel.unavailableReason)} className={cn("epg-program", live && "epg-program-live", program.end <= now && "epg-program-past", previewId === program.id && "epg-program-preview")} style={{ left: `${(left - windowStart) / (windowEnd - windowStart) * 100}%`, width: `${(right - left) / (windowEnd - windowStart) * 100}%` }} title={`${program.title} · ${guideTime(program.start)} – ${guideTime(program.end)}`} onMouseEnter={() => onPreview(channel, program)} onFocus={() => onPreview(channel, program)} onClick={() => onSelect(channel, program)}>
                  <strong>{program.title}</strong><small>{live ? `${minutesRemaining(program, now)}m left` : guideTime(program.start)}</small>
                </Button>;
              })}
              {livePosition >= 0 && livePosition <= 100 && <span className="epg-live-line" style={{ left: `${livePosition}%` }} />}
            </div>
            <span className="sr-only">{airing ? `Now: ${airing.title}. ${minutesRemaining(airing, now)} minutes left.` : "Current program unavailable."} {next ? `Next: ${next.title} at ${guideTime(next.start)}.` : "Next program unavailable."}</span>
          </div>;
        })}
      </div>
    </div>
  </div>;
}