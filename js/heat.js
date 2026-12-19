// Turns "how many submissions on each day" into the GitHub-style heatmap's days.

const key = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const level = (n) => (!n ? 0 : n <= 2 ? 1 : n <= 5 ? 2 : n <= 9 ? 3 : 4);

/** counts: { 'YYYY-MM-DD': n }. Returns the last 365 days, oldest first, ending today. */
export function heatDays(counts, today = new Date()) {
  const days = [];
  for (let i = 364; i >= 0; i--) {
    const date = key(new Date(today.getFullYear(), today.getMonth(), today.getDate() - i));
    days.push({ date, level: level(counts[date] || 0) });
  }
  return days;
}

/** Days in a row with activity, ending today (or yesterday, since today can still be empty). */
export function streak(days) {
  let i = days.length - 1;
  if (i >= 0 && !days[i].level) i--;
  let n = 0;
  for (; i >= 0 && days[i].level; i--) n++;
  return n;
}

export const dayKey = key;
