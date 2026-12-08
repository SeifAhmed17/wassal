import {
  FiCalendar as CalendarDays,
  FiChevronLeft as ChevronLeft,
  FiChevronRight as ChevronRight,
} from "react-icons/fi";
import { useEffect, useRef, useState } from "react";
import { selectClass } from "@/components/app/field";
import { cairoYmd, fmtDay } from "@/lib/format";
import { cn } from "@/lib/utils";

const monthFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: "UTC",
  month: "long",
  year: "numeric",
});
// "09 Nov 2026": short enough for two fields side by side on a phone.
const fieldFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: "UTC",
  day: "2-digit",
  month: "short",
  year: "numeric",
});
const WEEK = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const PANEL_WIDTH = 288; // w-72
const ymd = (date: Date) => date.toISOString().slice(0, 10);
const navClass =
  "grid size-8 place-items-center rounded-lg text-muted-foreground transition hover:bg-primary-tint hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:pointer-events-none disabled:opacity-30";

/** A YYYY-MM-DD day picked from the site's own calendar; only days from min to max can be chosen. */
export function DatePicker({
  id,
  value,
  min = "",
  max = "9999-12-31",
  onChange,
}: {
  id: string;
  value: string;
  min?: string;
  max?: string;
  onChange: (day: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [alignEnd, setAlignEnd] = useState(false);
  const [month, setMonth] = useState(() => new Date(`${value.slice(0, 7)}-01T00:00:00Z`));
  const box = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  // Open: the chosen day takes the focus, and a click anywhere else closes the calendar.
  useEffect(() => {
    if (!open) return;
    box.current?.querySelector<HTMLElement>("[aria-pressed=true]")?.focus();
    const close = (event: PointerEvent) => {
      if (!box.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open]);

  const toggle = () => {
    if (!open) {
      setMonth(new Date(`${value.slice(0, 7)}-01T00:00:00Z`));
      // Near the right edge (the To field on a phone) the calendar opens leftwards.
      const left = trigger.current?.getBoundingClientRect().left ?? 0;
      setAlignEnd(left + PANEL_WIDTH > window.innerWidth - 8);
    }
    setOpen(!open);
  };
  const pick = (day: string) => {
    onChange(day);
    setOpen(false);
    trigger.current?.focus();
  };
  const shift = (by: number) =>
    setMonth(new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + by, 1)));

  const year = month.getUTCFullYear();
  const monthIndex = month.getUTCMonth();
  const daysInMonth = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
  const today = cairoYmd();

  return (
    <div
      ref={box}
      className="relative"
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          event.preventDefault();
          setOpen(false);
          trigger.current?.focus();
        }
      }}
    >
      <button
        ref={trigger}
        id={id}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-describedby={`${id}-value`}
        onClick={toggle}
        className={cn(
          selectClass,
          "flex items-center justify-between gap-3 whitespace-nowrap text-left tnum",
          open && "border-primary ring-4 ring-primary/10",
        )}
      >
        {/* The label names the button, so the day is read out as its description. */}
        <span id={`${id}-value`}>{fieldFormat.format(new Date(`${value}T00:00:00Z`))}</span>
        <CalendarDays aria-hidden className="size-4 shrink-0 text-muted-foreground" />
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Choose a day"
          className={cn(
            "absolute top-full z-30 mt-1.5 w-72 rounded-2xl border border-border bg-popover p-3 text-popover-foreground shadow-md",
            alignEnd ? "right-0" : "left-0",
          )}
        >
          <div className="mb-2 flex items-center justify-between">
            <button
              type="button"
              aria-label="Previous month"
              className={navClass}
              disabled={ymd(new Date(Date.UTC(year, monthIndex, 0))) < min}
              onClick={() => shift(-1)}
            >
              <ChevronLeft aria-hidden className="size-4" />
            </button>
            <span className="text-sm font-semibold">{monthFormat.format(month)}</span>
            <button
              type="button"
              aria-label="Next month"
              className={navClass}
              disabled={ymd(new Date(Date.UTC(year, monthIndex + 1, 1))) > max}
              onClick={() => shift(1)}
            >
              <ChevronRight aria-hidden className="size-4" />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center">
            {WEEK.map((name) => (
              <span key={name} className="py-1 text-xs font-medium text-muted-foreground">
                {name}
              </span>
            ))}
            {Array.from({ length: month.getUTCDay() }, (_, i) => (
              <span key={`gap-${i}`} />
            ))}
            {Array.from({ length: daysInMonth }, (_, i) => {
              const day = ymd(new Date(Date.UTC(year, monthIndex, i + 1)));
              const chosen = day === value;
              return (
                <button
                  key={day}
                  type="button"
                  aria-label={fmtDay(day)}
                  aria-pressed={chosen}
                  disabled={day < min || day > max}
                  onClick={() => pick(day)}
                  className={cn(
                    "h-9 rounded-lg text-sm tnum transition hover:bg-primary-tint focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:text-disabled disabled:hover:bg-transparent",
                    day === today && "font-semibold text-primary",
                    chosen &&
                      "bg-primary font-semibold text-primary-foreground hover:bg-primary-hover",
                  )}
                >
                  {i + 1}
                </button>
              );
            })}
          </div>

          {today >= min && today <= max && (
            <div className="mt-2 flex justify-end border-t border-border pt-2">
              <button
                type="button"
                onClick={() => pick(today)}
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-primary transition hover:bg-primary-tint focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
              >
                <CalendarDays aria-hidden className="size-4" />
                Today
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
