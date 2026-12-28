/**
 * Counts key actions (sign-ups, checkouts, shares...) in our own Umami. Anonymous: say what was
 * done, never who did it, so no names, emails, ids, addresses or typed text in `data`.
 * The page address goes without its query, and with ids and invitation tokens masked.
 */
type EventData = Record<string, string | number | boolean>;
type Payload = Record<string, unknown>;

declare global {
  interface Window {
    umami?: { track: (build: (defaults: Payload) => Payload) => unknown };
  }
}

/** Shared-map links and invitation tokens open a page, so they never leave the browser in an event. */
export function maskPath(path: string): string {
  return path.replace(/^\/(map|p|u|invitations|admin\/maps)\/(?!new(?:\/|$))[^/]+/, "/$1/:id").replace(/\/edit-pin\/[^/]+/, "/edit-pin/:id");
}

/** Sends one event. Waits up to 10 seconds for the script, then gives up (an ad blocker, or a preview). */
export function track(name: string, data?: EventData): void {
  if (typeof window === "undefined") return;
  const url = maskPath(window.location.pathname);
  let tries = 0;
  const send = () => {
    if (window.umami) {
      try {
        window.umami.track((defaults) => ({ ...defaults, url, title: "", referrer: "", name, ...(data ? { data } : {}) }));
      } catch {
        /* statistics are optional */
      }
    } else if (++tries < 20) {
      window.setTimeout(send, 500);
    }
  };
  send();
}

/** True when this page load is a refresh, so a "thank you" page is not counted twice. */
export function isReload(): boolean {
  const [nav] = (performance.getEntriesByType?.("navigation") ?? []) as PerformanceNavigationTiming[];
  return nav?.type === "reload";
}

/** True just after an account was made: the first time the site sees its new member. */
export function isNewAccount(createdAt: Date | number | null | undefined, now = Date.now()): boolean {
  if (!createdAt) return false;
  return now - Number(createdAt) < 2 * 60 * 1000 && !isReload();
}
