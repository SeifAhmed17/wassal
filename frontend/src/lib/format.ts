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
const dayFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: "UTC",
  weekday: "short",
  day: "2-digit",
  month: "short",
  year: "numeric",
});
const numberFormat = new Intl.NumberFormat("en-US");

export const cairoYmd = (date = new Date()) => ymdFormat.format(date);

export function addDaysYmd(day: string, days: number) {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export const fmtTime = (iso: string) => timeFormat.format(new Date(iso));

export const fmtDay = (day: string) => dayFormat.format(new Date(`${day}T00:00:00Z`));

export const fmtEGP = (amount: number) => `${numberFormat.format(amount)}\u2009EGP`;

export const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
