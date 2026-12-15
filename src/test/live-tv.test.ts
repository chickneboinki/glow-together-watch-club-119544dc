import { describe, expect, it } from "vitest";
import { channelsInCategory, cleanChannelName, feedRestriction, LIVE_CHANNELS, playableChannel, SLEEP_MINUTES, sleepDeadline } from "@/lib/live-tv";
import { currentProgram, nextProgram, minutesRemaining, programProgress, xmltvTime, type GuideProgram } from "@/lib/live-epg";

describe("Live TV rules", () => {
  it("provides precisely the requested sleep timer choices", () => {
    expect(SLEEP_MINUTES).toEqual([15, 30, 45, 60]);
    expect(sleepDeadline(15, 1000)).toBe(901000);
    expect(sleepDeadline(30, 1000)).toBe(1801000);
    expect(sleepDeadline(45, 1000)).toBe(2701000);
    expect(sleepDeadline(60, 1000)).toBe(3601000);
    expect(sleepDeadline(0, 1000)).toBeNull();
  });
  it("retains insecure listings honestly but allows playback only for public HTTPS feeds", () => {
    expect(LIVE_CHANNELS.length).toBeGreaterThan(0);
    for (const channel of LIVE_CHANNELS.filter(channel => !channel.unavailableReason)) {
      expect(new URL(channel.url).protocol).toBe("https:");
    }
    expect(LIVE_CHANNELS.some(channel => channel.unverified && channel.url.startsWith("http://"))).toBe(true);
    expect(LIVE_CHANNELS.filter(channel => channel.url.startsWith("http://")).every(channel => !playableChannel(channel.id))).toBe(true);
    expect(feedRestriction("https://127.0.0.1/live.m3u8")).toContain("Blocked");
  });
  it("filters each requested category without losing channels from All", () => {
    expect(channelsInCategory("All")).toHaveLength(LIVE_CHANNELS.length);
    const sports = channelsInCategory("Sports Highlights");
    expect(sports.length).toBeGreaterThanOrEqual(5);
    expect(sports.every(channel => channel.category === "Sports Highlights")).toBe(true);
    expect(channelsInCategory("News").every(channel => channel.category === "News")).toBe(true);
  });
  it("does not allow unavailable broadcasters to be selected for playback", () => {
    expect(playableChannel("sky")).toBeUndefined();
    expect(playableChannel("nasa")).toBeUndefined();
    expect(playableChannel("bloomberg")?.id).toBe("bloomberg");
    expect(playableChannel("redbull")).toBeUndefined();
    expect(playableChannel("retrocrush")).toBeUndefined();
    expect(playableChannel("wildearth")).toBeUndefined();
  });
  it("restricts the expanded catalog to American English channels", () => {
    expect(LIVE_CHANNELS.length).toBeGreaterThan(1100);
    expect(LIVE_CHANNELS.every(channel => channel.country === "US" && channel.language === "English")).toBe(true);
    expect(new Set(LIVE_CHANNELS.map(channel => channel.id)).size).toBe(LIVE_CHANNELS.length);
  });
  it("searches names and publishers while respecting the category", () => {
    expect(channelsInCategory("All", "  bloomberg  ").some(channel => channel.id === "bloomberg")).toBe(true);
    expect(channelsInCategory("Sports Highlights", "bloomberg")).toEqual([]);
    expect(channelsInCategory("All", "no-such-channel")).toEqual([]);
    expect(channelsInCategory("All", "NBCUniversal").length).toBeGreaterThanOrEqual(2);
  });
  it("includes the requested Adult Swim and Cartoon Network English feeds", () => {
    expect(channelsInCategory("All", "Adult Swim").some(channel => channel.name === "Adult Swim" && channel.unverified)).toBe(true);
    expect(channelsInCategory("24/7 Anime & Cartoons", "Cartoon Network").some(channel => channel.name.includes("Cartoon Network") && channel.unverified)).toBe(true);
  });
  it("groups cooking channels in their dedicated category", () => {
    const food = channelsInCategory("Food & Cooking");
    expect(food.some(channel => channel.name === "America's Test Kitchen")).toBe(true);
    expect(food.some(channel => channel.name === "Cooking Panda")).toBe(true);
    expect(food.some(channel => channel.name === "Gordon Ramsay's Hell's Kitchen")).toBe(true);
  });
  it("cleans imported Nickelodeon labels without losing the station name", () => {
    expect(cleanChannelName('like Gecko) Chrome/156.0.0.0 Safari/537.36" group-title="Kids",Nickelodeon (United States)')).toBe("Nickelodeon");
    expect(channelsInCategory("All", "Nickelodeon").some(channel => channel.name === "Nickelodeon")).toBe(true);
  });
});

describe("Real TV program timing", () => {
  const start = Date.UTC(2026, 11, 12, 20, 0);
  const current: GuideProgram = { id: "current", channelId: "nick", title: "Current show", subtitle: "", description: "", start, end: start + 30 * 60_000, image: "", rating: "", episode: "", badges: [] };
  const next: GuideProgram = { ...current, id: "next", title: "Next show", start: current.end, end: current.end + 30 * 60_000 };
  it("shows 18 minutes remaining and 40 percent progress twelve minutes into a half-hour program", () => {
    const now = start + 12 * 60_000;
    expect(minutesRemaining(current, now)).toBe(18);
    expect(programProgress(current, now)).toBe(40);
  });
  it("rolls over to the next program exactly at the broadcast boundary", () => {
    expect(currentProgram([current, next], current.end)?.id).toBe("next");
    expect(nextProgram([current, next], start)?.id).toBe("next");
  });
  it("never generates program listings when a schedule is missing", () => {
    expect(currentProgram([], start)).toBeUndefined();
    expect(nextProgram([], start)).toBeUndefined();
  });
  it("reads the published XMLTV timezone rather than assuming local time", () => {
    expect(xmltvTime("20261212200000 -0600")).toBe(Date.UTC(2026, 11, 13, 2, 0));
    expect(xmltvTime("20261212200000 +0000")).toBe(start);
  });
});