import { expect, it } from "vitest";
import { consumeWatchLaunch, requestWatchLaunch } from "@/lib/watch-launch";
import { directionalIndex } from "@/lib/tv-focus";
it("watch intent only applies to the clicked title and is consumed once", () => {
  requestWatchLaunch("movie", "652");
  expect(consumeWatchLaunch("movie", "652")).toBe(true);
  expect(consumeWatchLaunch("movie", "652")).toBe(false);
  requestWatchLaunch("tv", "21");
  expect(consumeWatchLaunch("movie", "21")).toBe(false);
});
it("remote navigation selects the nearest control in the requested direction", () => {
  const controls = [{ x: -10, y: 0 }, { x: 10, y: 0 }, { x: 0, y: 10 }, { x: 0, y: -10 }];
  expect(directionalIndex({ x: 0, y: 0 }, controls, "ArrowRight")).toBe(1);
  expect(directionalIndex({ x: 0, y: 0 }, controls, "ArrowLeft")).toBe(0);
  expect(directionalIndex({ x: 0, y: 0 }, controls, "ArrowDown")).toBe(2);
  expect(directionalIndex({ x: 0, y: 0 }, controls, "ArrowUp")).toBe(3);
});
it("remote focus never jumps in the opposite direction at an edge", () => {
  expect(directionalIndex({ x: 0, y: 0 }, [{ x: -10, y: 0 }], "ArrowRight")).toBe(-1);
});
