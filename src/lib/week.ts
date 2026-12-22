const DAY = 86_400_000

/** Monday 00:00 UTC of the week `now` falls in. */
export function startOfWeek(now: Date): Date {
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()))
  return new Date(d.getTime() - ((d.getUTCDay() + 6) % 7) * DAY)
}

export const addDays = (d: Date, n: number) => new Date(d.getTime() + n * DAY)

/** "2026-12-21": the Monday, used as a stable key for one weekly send. */
export const weekKey = (now: Date) => startOfWeek(now).toISOString().slice(0, 10)

/** "14 december tot 20 december" */
export function periodLabel(from: Date, toExclusive: Date): string {
  const f = (d: Date) => d.toLocaleDateString('nl-BE', { day: 'numeric', month: 'long', timeZone: 'UTC' })
  return `${f(from)} tot ${f(addDays(toExclusive, -1))}`
}
