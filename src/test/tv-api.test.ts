import { expect, it } from "vitest";
import { tvCatalog, tvStream } from "@/lib/tv-api";

it("bounds public catalog pages and keeps searches American English", () => {
  const page = tvCatalog(new URLSearchParams("q=bloomberg&limit=1"));
  expect(page.channels).toHaveLength(1);
  expect(page.channels[0]).toMatchObject({ country: "US", language: "English" });
  expect(() => tvCatalog(new URLSearchParams("limit=1000"))).toThrow();
});
it("exposes only known public streams with honest subtitle and availability information", () => {
  expect(tvStream("bloomberg")).toMatchObject({ type: "hls", headers: {}, subtitles: [], availability: "not-checked" });
  expect(tvStream("https://private.example.com")).toBeNull();
});