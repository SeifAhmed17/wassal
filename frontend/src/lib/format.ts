// The server sends UTC times; Wassal always shows them in Egypt's time.
const TZ = "Africa/Cairo";

const ymdFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: TZ,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
const timeFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: TZ,
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});
// A YYYY-MM-DD day has no time zone of its own, so it is read and shown as UTC.
const dayFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: "UTC",
  weekday: "short",
  day: "2-digit",
  month: "short",
  year: "numeric",
});
const numberFormat = new Intl.NumberFormat("en-US");

/** Today, or the given moment, as YYYY-MM-DD in Cairo. */
export const cairoYmd = (date: Date = new Date()) => ymdFormat.format(date);

/** A YYYY-MM-DD day moved by whole days. */
export function addDaysYmd(day: string, days: number) {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/** A YYYY-MM-DD day kept between min and max (such days sort as text); an empty one becomes max. */
export const clampDay = (day: string, min: string, max: string) =>
  !day || day > max ? max : day < min ? min : day;

/** "14:30" in Cairo. */
export const fmtTime = (iso: string) => timeFormat.format(new Date(iso));

/** "Mon 07 Dec 2026" for a YYYY-MM-DD day. */
export const fmtDay = (day: string) => dayFormat.format(new Date(`${day}T00:00:00Z`));

/** "1,250 EGP" with a thin space between number and unit. */
export const fmtEGP = (amount: number) => `${numberFormat.format(amount)}\u2009EGP`;
