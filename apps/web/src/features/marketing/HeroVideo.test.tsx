import { afterEach, describe, expect, it, vi } from "vitest";
import { canPlayHeroVideo } from "./HeroVideo";

function stubMatchMedia(reduce: boolean) {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query.includes("prefers-reduced-motion") ? reduce : false,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
}

describe("canPlayHeroVideo", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    Object.defineProperty(navigator, "connection", { value: undefined, configurable: true });
  });

  it("plays when motion is allowed and Save-Data is off", () => {
    stubMatchMedia(false);
    expect(canPlayHeroVideo()).toBe(true);
  });

  it("skips the video when the user prefers reduced motion", () => {
    stubMatchMedia(true);
    expect(canPlayHeroVideo()).toBe(false);
  });

  it("skips the video when Save-Data is requested", () => {
    stubMatchMedia(false);
    Object.defineProperty(navigator, "connection", { value: { saveData: true }, configurable: true });
    expect(canPlayHeroVideo()).toBe(false);
  });
});
