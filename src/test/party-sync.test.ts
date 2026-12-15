import { expect, it } from "vitest";
import { partyPlaybackIdentity, estimatedPartyClock, canSharePartyClock } from "@/lib/party-sync";

it("changes player identity when the episode or shared audio changes", () => {
  const party = { id: "room", media_type: "tv", media_id: "show", season: 1, episode: 1, audio: "sub" };
  expect(partyPlaybackIdentity(party)).not.toBe(partyPlaybackIdentity({ ...party, episode: 2 }));
  expect(partyPlaybackIdentity(party)).not.toBe(partyPlaybackIdentity({ ...party, audio: "dub" }));
});
it("does not advance the shared estimated clock while paused", () => {
  expect(estimatedPartyClock({ time: 30, at: 1000 }, false, 9000)).toBe(30);
  expect(estimatedPartyClock({ time: 30, at: 1000 }, true, 9000)).toBe(38);
});
it("rejects guest updates and stale clocks during the 15-second transition cooldown", () => {
  expect(canSharePartyClock(true, 1000, 15999, 80)).toBe(false);
  expect(canSharePartyClock(true, 1000, 16000, 80)).toBe(true);
  expect(canSharePartyClock(false, 1000, 20000, 80)).toBe(false);
  expect(canSharePartyClock(true, 1000, 20000, NaN)).toBe(false);
});