import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { CustomPlayer } from "@/components/player/CustomPlayer";

vi.mock("@/components/player/PlayerControls", () => ({ PlayerControls: () => null }));

afterEach(() => { cleanup(); vi.restoreAllMocks(); });

it("settles without a render loop when a live channel has no subtitle prop", () => {
  const errors = vi.spyOn(console, "error").mockImplementation(() => {});
  vi.spyOn(HTMLMediaElement.prototype, "load").mockImplementation(() => {});
  const view = render(<CustomPlayer title="Regression" servers={[]} live />);
  expect(screen.getByLabelText("Regression video player")).toBeTruthy();
  view.rerender(<CustomPlayer title="Regression" servers={[]} subtitles={[]} live />);
  expect(errors.mock.calls.flat().some(value => String(value).includes("Maximum update depth"))).toBe(false);
});