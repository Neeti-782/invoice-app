export type RangePreset = "today" | "week" | "month" | "year" | "custom";

export type DateRange = { from: string; to: string; label: string };

export function toISODateUTC(d: Date): string {
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function utcToday(): Date {
  const n = new Date();
  return new Date(Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), n.getUTCDate()));
}

function startOfISOWeek(d: Date): Date {
  const day = d.getUTCDay();
  const diff = (day + 6) % 7;
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - diff));
}

export function getDateRange(
  preset: RangePreset,
  customFrom?: string,
  customTo?: string
): DateRange {
  const today = utcToday();

  if (preset === "custom" && customFrom && customTo) {
    return { from: customFrom, to: customTo, label: "Custom" };
  }

  if (preset === "today") {
    const s = toISODateUTC(today);
    return { from: s, to: s, label: "Today" };
  }

  if (preset === "week") {
    const start = startOfISOWeek(today);
    return {
      from: toISODateUTC(start),
      to: toISODateUTC(today),
      label: "This week",
    };
  }

  if (preset === "month") {
    const start = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 1));
    return {
      from: toISODateUTC(start),
      to: toISODateUTC(today),
      label: "This month",
    };
  }

  const start = new Date(Date.UTC(today.getUTCFullYear(), 0, 1));
  return {
    from: toISODateUTC(start),
    to: toISODateUTC(today),
    label: "This year",
  };
}
