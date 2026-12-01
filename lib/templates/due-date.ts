// lib/templates/due-date.ts
// When is the next document due? Date + interval (in months).
// If that day doesn't exist in the target month (31 Aug + 6 → "31 Feb"),
// use the last day of that month instead.

export function calculateNextDueDate(date: Date, intervalMonths: number): Date {
  const day = date.getUTCDate();

  const next = new Date(date);
  next.setUTCDate(1); // start on the 1st so moving months never overflows
  next.setUTCMonth(next.getUTCMonth() + intervalMonths);

  const lastDay = new Date(Date.UTC(next.getUTCFullYear(), next.getUTCMonth() + 1, 0)).getUTCDate();
  next.setUTCDate(Math.min(day, lastDay));
  return next;
}