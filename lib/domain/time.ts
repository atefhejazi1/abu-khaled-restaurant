// Times are shown in the restaurant's time zone, never the server's (Vercel
// runs in UTC) or the browser's default. Western digits, 24-hour clock.

export const RESTAURANT_TIME_ZONE = "Asia/Gaza";

const timeFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: RESTAURANT_TIME_ZONE,
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

/** "2026-12-26T10:05:00Z" → "12:05" (winter, UTC+2). */
export function formatOrderTime(iso: string): string {
  return timeFormat.format(new Date(iso));
}
