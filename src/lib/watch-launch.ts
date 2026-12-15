/** One-shot navigation intent, not a saved preference or account record. */
let pending: { type: "movie" | "tv"; id: string } | null = null;
export function requestWatchLaunch(type: "movie" | "tv", id: string) { pending = { type, id }; }
export function consumeWatchLaunch(type: "movie" | "tv", id: string): boolean {
  const matches = pending?.type === type && pending.id === id;
  pending = null;
  return matches;
}
