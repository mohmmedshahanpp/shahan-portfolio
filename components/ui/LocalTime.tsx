"use client";

import { useSyncExternalStore } from "react";
import { site } from "@/lib/content";

// en-IN names Indian Standard Time "IST" (en-GB would print "GMT+5:30").
const formatter = new Intl.DateTimeFormat("en-IN", {
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZone: site.timeZone,
  timeZoneName: "short",
});

const subscribe = (onChange: () => void) => {
  const interval = setInterval(onChange, 10_000);
  return () => clearInterval(interval);
};

/**
 * Live clock in the owner's time zone. The server snapshot is null, so the
 * clock reads only in the browser: no hydration mismatch and no
 * non-deterministic value during prerendering.
 */
export function LocalTime({ className }: { className?: string }) {
  const time = useSyncExternalStore(
    subscribe,
    () => formatter.format(new Date()),
    () => null,
  );
  return <time className={className}>{time ?? "--:--"}</time>;
}
