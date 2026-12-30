/** Formatting helpers shared across pages. */

/** Format an ISO date or month for display without inventing a day. */
export function formatDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return isoDate;
  }
  return new Intl.DateTimeFormat("pl-PL", {
    ...(/^\d{4}-\d{2}$/.test(isoDate) ? {} : { day: "numeric" }),
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}
