type Identity = { id: string; media_type: string; media_id: string; season: number | null; episode: number | null; audio: string };
export const partyPlaybackIdentity = (party: Identity) => JSON.stringify([party.id, party.media_type, party.media_id, party.season, party.episode, party.audio]);
export function estimatedPartyClock(last: { time: number; at: number }, playing: boolean, now: number): number {
  return last.time < 0 ? -99 : last.time + (playing ? Math.max(0, now - last.at) / 1000 : 0);
}
export function canSharePartyClock(isHost: boolean, mountedAt: number, now: number, position: number): boolean {
  return isHost && now - mountedAt >= 15_000 && Number.isFinite(position) && position >= 0;
}