import { afterEach, describe, expect, it, vi } from "vitest";
import { isNewAccount, maskPath, track } from "./analytics";

afterEach(() => {
  delete window.umami;
  window.history.replaceState(null, "", "/");
});

describe("maskPath", () => {
  it("hides shared-map ids and invitation tokens", () => {
    expect(maskPath("/map/abc123")).toBe("/map/:id");
    expect(maskPath("/map/abc123/edit-pin/99")).toBe("/map/:id/edit-pin/:id");
    expect(maskPath("/invitations/secret-token")).toBe("/invitations/:id");
    expect(maskPath("/u/ayse")).toBe("/u/:id");
  });
  it("leaves ordinary pages alone", () => {
    expect(maskPath("/map/new")).toBe("/map/new");
    expect(maskPath("/pricing")).toBe("/pricing");
  });
});

describe("track", () => {
  it("sends the event without the query or the token", () => {
    const sent: Record<string, unknown>[] = [];
    window.umami = { track: vi.fn((build) => sent.push(build({ url: "/invitations/secret?x=1", title: "Ayse's map" }))) };
    window.history.replaceState(null, "", "/invitations/secret?x=1");
    track("invite_accept");
    expect(sent).toEqual([{ url: "/invitations/:id", title: "", referrer: "", name: "invite_accept" }]);
  });
});

describe("isNewAccount", () => {
  it("is true only in the first two minutes", () => {
    const now = Date.now();
    expect(isNewAccount(new Date(now - 10_000), now)).toBe(true);
    expect(isNewAccount(new Date(now - 600_000), now)).toBe(false);
    expect(isNewAccount(undefined, now)).toBe(false);
  });
});
