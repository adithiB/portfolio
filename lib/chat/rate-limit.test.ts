import { afterEach, describe, expect, it, vi } from "vitest";

import { RATE_LIMIT_MAX_REQUESTS, RATE_LIMIT_WINDOW_MS } from "@/lib/chat/constants";
import { getClientKey, isRateLimited } from "@/lib/chat/rate-limit";

// The limiter is a module-level singleton Map, so every test uses its own
// key to avoid cross-test contamination instead of resetting the module.
let keyCounter = 0;
function freshKey(): string {
  keyCounter += 1;
  return `test-key-${keyCounter}`;
}

describe("isRateLimited", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("allows exactly RATE_LIMIT_MAX_REQUESTS requests within the window, then blocks", () => {
    const key = freshKey();
    vi.spyOn(Date, "now").mockReturnValue(1_000_000);

    for (let i = 0; i < RATE_LIMIT_MAX_REQUESTS; i++) {
      expect(isRateLimited(key)).toBe(false);
    }
    expect(isRateLimited(key)).toBe(true);
  });

  it("does not consume a slot on a request that is itself blocked", () => {
    const key = freshKey();
    vi.spyOn(Date, "now").mockReturnValue(1_000_000);

    for (let i = 0; i < RATE_LIMIT_MAX_REQUESTS; i++) isRateLimited(key);
    expect(isRateLimited(key)).toBe(true);
    expect(isRateLimited(key)).toBe(true); // still blocked, not silently reset
  });

  it("slides the window: requests older than RATE_LIMIT_WINDOW_MS are pruned and free up capacity", () => {
    const key = freshKey();
    const dateNow = vi.spyOn(Date, "now");

    dateNow.mockReturnValue(0);
    for (let i = 0; i < RATE_LIMIT_MAX_REQUESTS; i++) expect(isRateLimited(key)).toBe(false);
    expect(isRateLimited(key)).toBe(true);

    // Just before the window elapses, still blocked.
    dateNow.mockReturnValue(RATE_LIMIT_WINDOW_MS - 1);
    expect(isRateLimited(key)).toBe(true);

    // Once the oldest timestamp falls outside the window, capacity frees up.
    dateNow.mockReturnValue(RATE_LIMIT_WINDOW_MS + 1);
    expect(isRateLimited(key)).toBe(false);
  });

  it("tracks each key independently", () => {
    const keyA = freshKey();
    const keyB = freshKey();
    vi.spyOn(Date, "now").mockReturnValue(1_000_000);

    for (let i = 0; i < RATE_LIMIT_MAX_REQUESTS; i++) expect(isRateLimited(keyA)).toBe(false);
    expect(isRateLimited(keyA)).toBe(true);

    // A different key still has its full budget.
    expect(isRateLimited(keyB)).toBe(false);
  });
});

describe("getClientKey", () => {
  it("takes the first address from a comma-separated x-forwarded-for", () => {
    const headers = new Headers({ "x-forwarded-for": " 203.0.113.5 , 10.0.0.1" });
    expect(getClientKey(headers)).toBe("203.0.113.5");
  });

  it("falls back to x-real-ip when x-forwarded-for is absent", () => {
    const headers = new Headers({ "x-real-ip": "198.51.100.7" });
    expect(getClientKey(headers)).toBe("198.51.100.7");
  });

  it("falls back to 'unknown' when neither header is present", () => {
    const headers = new Headers();
    expect(getClientKey(headers)).toBe("unknown");
  });
});
