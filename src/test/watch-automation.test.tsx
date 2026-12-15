import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
vi.mock("@/lib/anime-resolver.functions", () => ({ fetchSkipTimes: vi.fn(), resolveAnimeDub: vi.fn() }));
vi.mock("@/lib/anime-lookup", async () => {
  const actual = await vi.importActual<typeof import("@/lib/anime-lookup")>("@/lib/anime-lookup");
  return { ...actual, fetchAnimeShowLookup: vi.fn() };
});
import { WatchView } from "@/components/fx/WatchView";
import { getPlaybackAutoPrefs, setPlaybackAutoPrefs } from "@/lib/playback-automation";

const { toggleFullscreen } = vi.hoisted(() => ({ toggleFullscreen: vi.fn().mockResolvedValue("entered") }));
const nativeProgress = vi.hoisted(() => ({ current: null as ((time: number, duration: number) => void) | null, starts: [] as number[] }));
vi.mock("@/components/fx/CustomPlayer", () => ({ CustomPlayer: ({ onProgress, startAt }: { onProgress: (time: number, duration: number) => void; startAt: number }) => { nativeProgress.current = onProgress; nativeProgress.starts.push(startAt); return <div>Native test player</div>; } }));
const savedProgress = vi.hoisted(() => ({ value: null as { s: number; e: number; time: number; duration: number } | null }));
vi.mock("@/lib/player-fullscreen", () => ({
  isPlayerFullscreen: () => false,
  onFullscreenChange: () => () => {},
  togglePlayerFullscreen: toggleFullscreen,
}));

const { navigate, detail, state } = vi.hoisted(() => ({
  navigate: vi.fn(),
  detail: { name: "Anime", original_name: "Anime", original_language: "ja", genres: [{ id: 16 }], seasons: [{ season_number: 1, episode_count: 12 }] },
  state: { showData: { chain: [], armEntries: [{ anilist: 100, myanimelist: 100, media: "TV", "themoviedb-season": 1 }] } as unknown, isPending: false, isFetching: false },
}));
vi.mock("@tanstack/react-router", () => ({ useNavigate: () => navigate, Link: ({ children }: { children: React.ReactNode }) => <span>{children}</span> }));
vi.mock("@tanstack/react-query", () => ({
  useQuery: ({ queryKey }: { queryKey: unknown[] }) => (
    queryKey[0] === "detail"
      ? { data: detail, isFetched: true, isPending: false, isFetching: false, refetch: vi.fn() }
      : queryKey[0] === "anime-show"
        ? { data: state.showData, isFetched: !state.isPending, isPending: state.isPending, isFetching: state.isFetching, refetch: vi.fn() }
        : { data: { intro: null, outro: null }, isFetched: true, isPending: false, isFetching: false, refetch: vi.fn() }
  ),
}));
vi.mock("@/lib/party", () => ({ createParty: vi.fn() }));
vi.mock("@/lib/tmdb.functions", () => ({ tmdb: vi.fn() }));
vi.mock("@/lib/progress", () => ({ getProgress: () => savedProgress.value, saveProgress: vi.fn(), fmt: String, parsePlayerMessage: (value: unknown) => value }));
vi.mock("@/components/fx/Shell", () => ({
  img: () => "", Rail: () => null,
  Shell: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  Player: ({ src, frameRef, overlay }: { src: string; frameRef: { current: HTMLIFrameElement | null }; overlay?: React.ReactNode }) => <><iframe title="Test player" data-stream={src} ref={element => { frameRef.current = element; }} />{overlay}</>,
}));

afterEach(() => {
  cleanup();
  sessionStorage.clear();
  savedProgress.value = null;
  nativeProgress.starts = [];
  state.showData = { chain: [], armEntries: [{ anilist: 100, myanimelist: 100, media: "TV", "themoviedb-season": 1 }] };
  state.isPending = false;
  state.isFetching = false;
  localStorage.removeItem("birchos_playback_auto");
  vi.clearAllMocks();
  vi.restoreAllMocks();
});

it("advances only once to the following episode and keeps DUB on episode changes", () => {
  localStorage.setItem("birchos_playback_auto", JSON.stringify({ autoNextEpisode: true }));
  const view = render(<WatchView id="1" type="tv" s={1} e={5} nextEpisode={{ s: 1, e: 6 }} src="https://framextv.cc/embed/tv/1/1/5" />);
  fireEvent.click(screen.getByRole("button", { name: "dub" }));
  const player = screen.getByTitle("Test player");
  expect(player.getAttribute("data-stream")).toBe("https://megaplay.buzz/stream/mal/100/5/dub");
  const emit = (stream: string) => fireEvent(window, new CustomEvent("birchos-playback", { detail: { stream, time: 1200, duration: 1200, ended: true } }));
  emit("https://megaplay.buzz/stream/mal/100/4/dub");
  expect(navigate).not.toHaveBeenCalled();
  emit("https://megaplay.buzz/stream/mal/100/5/dub");
  emit("https://megaplay.buzz/stream/mal/100/5/dub");
  expect(navigate).toHaveBeenCalledTimes(1);
  expect(navigate).toHaveBeenCalledWith({ to: "/watch/tv/$id", params: { id: "1" }, search: { s: 1, e: 6 } });
  view.rerender(<WatchView id="1" type="tv" s={1} e={6} nextEpisode={{ s: 1, e: 7 }} src="https://framextv.cc/embed/tv/1/1/6" />);
  expect(screen.getByTitle("Test player").getAttribute("data-stream")).toBe("https://megaplay.buzz/stream/mal/100/6/dub");
  view.unmount();
  localStorage.removeItem("birchos_playback_auto");
});

it("advances BingeAPI once from its native ended event", () => {
  localStorage.setItem("birchos_playback_auto", JSON.stringify({ autoNextEpisode: true }));
  const view = render(<WatchView id="1" type="tv" s={1} e={5} nextEpisode={{ s: 1, e: 6 }} src="https://framextv.cc/embed/tv/1/1/5" />);
  fireEvent.click(screen.getByRole("button", { name: "BingeAPI" }));
  const frame = screen.getByTitle("Test player") as HTMLIFrameElement;
  const emit = (event: string, info: number | null) => fireEvent(window, new MessageEvent("message", { source: frame.contentWindow, origin: "https://bingeapi.st", data: { source: "bingeapi_player", event, info } }));
  emit("duration", 1200);
  emit("time", 1199);
  emit("ended", null);
  emit("ended", null);
  expect(navigate).toHaveBeenCalledExactlyOnceWith({ to: "/watch/tv/$id", params: { id: "1" }, search: { s: 1, e: 6 } });
  view.unmount();
});

it("Custom Player 1 ignores early completion and stale native callbacks after advancing", () => {
  savedProgress.value = { s: 1, e: 1, time: 1400, duration: 1440 };
  localStorage.setItem("birchos_playback_auto", JSON.stringify({ autoNextEpisode: true }));
  const view = render(<WatchView id="1" type="tv" s={1} e={1} nextEpisode={{ s: 1, e: 2 }} src="https://framextv.cc/embed/tv/1/1/1" />);
  fireEvent.click(screen.getByRole("button", { name: "Custom Player 1" }));
  act(() => nativeProgress.current?.(15, 1440));
  act(() => nativeProgress.current?.(30, 30));
  expect(navigate).not.toHaveBeenCalled();
  const oldProgress = nativeProgress.current;
  act(() => oldProgress?.(1440, 1440));
  expect(navigate).toHaveBeenCalledTimes(1);
  nativeProgress.starts = [];
  view.rerender(<WatchView id="1" type="tv" s={1} e={2} nextEpisode={{ s: 1, e: 3 }} src="https://framextv.cc/embed/tv/1/1/2" />);
  expect(nativeProgress.starts.length).toBeGreaterThan(0);
  expect(nativeProgress.starts.every(time => time === 0)).toBe(true);
  act(() => oldProgress?.(1440, 1440));
  act(() => nativeProgress.current?.(1440, 1440));
  expect(navigate).toHaveBeenCalledTimes(1);
  view.unmount();
});

it("ignores early ended and outro signals without showing an outro button", () => {
  localStorage.setItem("birchos_playback_auto", JSON.stringify({ autoNextEpisode: true, autoSkipOutro: true }));
  const view = render(<WatchView id="1" type="tv" s={1} e={1} nextEpisode={{ s: 1, e: 2 }} src="https://framextv.cc/embed/tv/1/1/1" />);
  const stream = screen.getByTitle("Test player").getAttribute("data-stream");
  fireEvent(window, new CustomEvent("birchos-skip-intervals", { detail: { stream, intro: null, outro: { start: 0, end: 90 } } }));
  fireEvent(window, new CustomEvent("birchos-playback", { detail: { stream, time: 15, duration: 1440, ended: true } }));
  fireEvent(window, new CustomEvent("birchos-skipped", { detail: { stream, kind: "outro" } }));
  expect(screen.queryByRole("button", { name: "Skip Outro ⏭" })).toBeNull();
  expect(navigate).not.toHaveBeenCalled();
  view.unmount();
});

it("blocks cascading advances after the route changes and rejects the previous stream", () => {
  let now = 100_000;
  vi.spyOn(Date, "now").mockImplementation(() => now);
  localStorage.setItem("birchos_playback_auto", JSON.stringify({ autoNextEpisode: true }));
  const view = render(<WatchView id="1" type="tv" s={1} e={1} nextEpisode={{ s: 1, e: 2 }} src="https://framextv.cc/embed/tv/1/1/1" />);
  const oldPlayer = screen.getByTitle("Test player");
  const oldStream = oldPlayer.getAttribute("data-stream");
  const emit = (stream: string | null) => fireEvent(window, new CustomEvent("birchos-playback", { detail: { stream, time: 1440, duration: 1440, ended: true } }));
  emit(oldStream);
  expect(navigate).toHaveBeenCalledTimes(1);
  view.rerender(<WatchView id="1" type="tv" s={1} e={2} nextEpisode={{ s: 1, e: 3 }} src="https://framextv.cc/embed/tv/1/1/2" />);
  expect(screen.getByTitle("Test player")).not.toBe(oldPlayer);
  const newStream = screen.getByTitle("Test player").getAttribute("data-stream");
  emit(oldStream); emit(newStream);
  expect(navigate).toHaveBeenCalledTimes(1);
  now += 15_001;
  emit(oldStream);
  expect(navigate).toHaveBeenCalledTimes(1);
  emit(newStream);
  expect(navigate).toHaveBeenCalledTimes(2);
  expect(navigate).toHaveBeenLastCalledWith({ to: "/watch/tv/$id", params: { id: "1" }, search: { s: 1, e: 3 } });
  view.unmount();
});

it.each(["intro", "outro"] as const)("uses BingeAPI's clock for automatic %s skipping", kind => {
  localStorage.setItem("birchos_playback_auto", JSON.stringify({ autoSkipIntro: kind === "intro", autoSkipOutro: kind === "outro" }));
  const view = render(<WatchView id="1" type="tv" s={1} e={5} nextEpisode={{ s: 1, e: 6 }} src="https://framextv.cc/embed/tv/1/1/5" />);
  fireEvent.click(screen.getByRole("button", { name: "BingeAPI" }));
  const frame = screen.getByTitle("Test player") as HTMLIFrameElement;
  if (!frame.contentWindow) throw new Error("Missing Binge frame");
  const send = vi.spyOn(frame.contentWindow, "postMessage");
  const stream = frame.dataset["stream"];
  fireEvent(window, new CustomEvent("birchos-skip-intervals", { detail: { stream, intro: kind === "intro" ? { start: 10, end: 95 } : null, outro: kind === "outro" ? { start: 1100, end: 1190 } : null } }));
  const emit = (event: string, info: number) => fireEvent(window, new MessageEvent("message", { source: frame.contentWindow, origin: "https://bingeapi.st", data: { source: "bingeapi_player", event, info } }));
  emit("duration", 1200);
  emit("time", kind === "intro" ? 15 : 1105);
  if (kind === "intro") {
    expect(send).toHaveBeenCalledWith({ source: "bingeapi_player_command", command: "seek", value: 95 }, "https://bingeapi.st");
    expect(navigate).not.toHaveBeenCalled();
  } else {
    expect(navigate).toHaveBeenCalledExactlyOnceWith({ to: "/watch/tv/$id", params: { id: "1" }, search: { s: 1, e: 6 } });
  }
  view.unmount();
});

it("never falls back to SUB when DUB is selected and lookup has not returned a stream", () => {
  state.showData = null;
  const view = render(<WatchView id="37854" type="tv" s={1} e={3} src="https://framextv.cc/embed/tv/37854/1/3" />);
  fireEvent.click(screen.getByRole("button", { name: "dub" }));
  expect(screen.queryByTitle("Test player")).toBeNull();
  expect(screen.getByRole("button", { name: "Retry Dub" })).toBeTruthy();
  view.unmount();
});

it("remembers the optional auto re-fullscreen preference", () => {
  expect(getPlaybackAutoPrefs().autoReFullscreen).toBe(false);
  setPlaybackAutoPrefs({ autoReFullscreen: true });
  expect(getPlaybackAutoPrefs().autoReFullscreen).toBe(true);
  setPlaybackAutoPrefs({ autoReFullscreen: false });
  expect(getPlaybackAutoPrefs().autoReFullscreen).toBe(false);
});

it("advances immediately when auto skip reaches the outro before playback ends", () => {
  localStorage.setItem("birchos_playback_auto", JSON.stringify({ autoSkipOutro: true }));
  const view = render(<WatchView id="1" type="tv" s={1} e={5} nextEpisode={{ s: 1, e: 6 }} src="https://framextv.cc/embed/tv/1/1/5" />);
  const stream = screen.getByTitle("Test player").getAttribute("data-stream");
  fireEvent(window, new CustomEvent("birchos-skip-intervals", { detail: { stream, intro: null, outro: { start: 1100, end: 1190 } } }));
  fireEvent(window, new CustomEvent("birchos-playback", { detail: { stream, time: 1101, duration: 1300, ended: false } }));
  expect(navigate).toHaveBeenCalledExactlyOnceWith({ to: "/watch/tv/$id", params: { id: "1" }, search: { s: 1, e: 6 } });
  view.unmount();
});

it("manual outro skip advances immediately without requiring auto-next", () => {
  const view = render(<WatchView id="1" type="tv" s={1} e={5} nextEpisode={{ s: 1, e: 6 }} src="https://framextv.cc/embed/tv/1/1/5" />);
  const stream = screen.getByTitle("Test player").getAttribute("data-stream");
  fireEvent(window, new CustomEvent("birchos-skip-intervals", { detail: { stream, intro: null, outro: { start: 1100, end: 1190 } } }));
  fireEvent(window, new CustomEvent("birchos-playback", { detail: { stream, time: 1101, duration: 1300, ended: false } }));
  fireEvent.click(screen.getByRole("button", { name: "Skip Outro ⏭" }));
  fireEvent(window, new CustomEvent("birchos-skipped", { detail: { stream, kind: "outro" } }));
  expect(navigate).toHaveBeenCalledExactlyOnceWith({ to: "/watch/tv/$id", params: { id: "1" }, search: { s: 1, e: 6 } });
  view.unmount();
});

it.each([true, false])("restores fullscreen after automatic advance only when opted in (%s)", async enabled => {
  localStorage.setItem("birchos_playback_auto", JSON.stringify({ autoNextEpisode: true, autoReFullscreen: enabled }));
  const view = render(<WatchView id="1" type="tv" s={1} e={5} nextEpisode={{ s: 1, e: 6 }} src="https://framextv.cc/embed/tv/1/1/5" />);
  const oldStream = screen.getByTitle("Test player").getAttribute("data-stream") ?? "";
  const emit = (stream: string, ended: boolean) => fireEvent(window, new CustomEvent("birchos-playback", { detail: { stream, time: ended ? 1200 : 1, duration: 1200, ended } }));
  emit(oldStream, true);
  expect(navigate).toHaveBeenCalledTimes(1);
  emit(oldStream, false);
  expect(toggleFullscreen).not.toHaveBeenCalled();
  view.rerender(<WatchView id="1" type="tv" s={1} e={6} nextEpisode={{ s: 1, e: 7 }} src="https://framextv.cc/embed/tv/1/1/6" />);
  emit(oldStream, false);
  expect(toggleFullscreen).not.toHaveBeenCalled();
  const newStream = screen.getByTitle("Test player").getAttribute("data-stream") ?? "";
  emit(newStream, false);
  emit(newStream, false);
  await Promise.resolve();
  expect(toggleFullscreen).toHaveBeenCalledTimes(enabled ? 1 : 0);
  if (enabled) expect(toggleFullscreen).toHaveBeenCalledWith(screen.getByTitle("Test player"), true);
  view.unmount();
});