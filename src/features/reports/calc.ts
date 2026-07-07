import type { Criterion, Employee, Rating } from '../../types'

export function mean(xs: number[]): number | null {
  return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null
}

export interface Band {
  label: string
  className: string
}

/** Same thresholds as the shared performance-review report. */
export function bandOf(avg: number): Band {
  if (avg >= 4.5) return { label: 'Outstanding', className: 'b-out' }
  if (avg >= 4) return { label: 'Exceeds', className: 'b-exc' }
  if (avg >= 3.5) return { label: 'Strong', className: 'b-str' }
  if (avg >= 3) return { label: 'Meets', className: 'b-met' }
  if (avg >= 2.5) return { label: 'Developing', className: 'b-dev' }
  return { label: 'Needs Improvement', className: 'b-imp' }
}

/** Red→green heatmap for a 1–5 value (same palette as the shared report). */
export function heatColor(v: number): string {
  const stops = [
    [248, 105, 107],
    [253, 174, 97],
    [255, 235, 132],
    [166, 217, 106],
    [99, 190, 123],
  ]
  const t = Math.max(0, Math.min(1, (v - 1) / 4))
  const idx = Math.min(3, Math.floor(t * 4))
  const f = t * 4 - idx
  const a = stops[idx]
  const b = stops[idx + 1]
  const ch = (k: number) => Math.round(a[k] + (b[k] - a[k]) * f)
  return `rgb(${ch(0)},${ch(1)},${ch(2)})`
}

export interface EmployeeStats {
  employee: Employee
  average: number
  daysRated: number
  ratingCount: number
  /** Average per criterion, aligned with the criteria array order. */
  perCriterion: (number | null)[]
  rank: number
}

export interface ReportStats {
  perEmployee: EmployeeStats[]
  teamAverage: number | null
  criterionAverages: (number | null)[]
  dailyTeamAverage: { date: string; avg: number }[]
  totalRatings: number
  daysCovered: number
}

export function computeStats(
  employees: Employee[],
  criteria: Criterion[],
  ratings: Rating[],
): ReportStats {
  const byEmployee = new Map<string, Rating[]>()
  for (const r of ratings) {
    const list = byEmployee.get(r.employee_id)
    if (list) list.push(r)
    else byEmployee.set(r.employee_id, [r])
  }

  const perEmployee: EmployeeStats[] = []
  for (const employee of employees) {
    const rs = byEmployee.get(employee.id)
    if (!rs || rs.length === 0) continue
    const average = mean(rs.map((r) => r.score)) as number
    const daysRated = new Set(rs.map((r) => r.rating_date)).size
    const perCriterion = criteria.map((c) =>
      mean(rs.filter((r) => r.criterion_id === c.id).map((r) => r.score)),
    )
    perEmployee.push({ employee, average, daysRated, ratingCount: rs.length, perCriterion, rank: 0 })
  }
  perEmployee.sort((a, b) => b.average - a.average)
  // standard competition ranking (ties share a place)
  for (const s of perEmployee) {
    s.rank = 1 + perEmployee.filter((x) => x.average > s.average + 1e-9).length
  }

  const criterionAverages = criteria.map((c) =>
    mean(ratings.filter((r) => r.criterion_id === c.id).map((r) => r.score)),
  )

  const byDate = new Map<string, number[]>()
  for (const r of ratings) {
    const list = byDate.get(r.rating_date)
    if (list) list.push(r.score)
    else byDate.set(r.rating_date, [r.score])
  }
  const dailyTeamAverage = [...byDate.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([date, scores]) => ({ date, avg: mean(scores) as number }))

  return {
    perEmployee,
    teamAverage: mean(ratings.map((r) => r.score)),
    criterionAverages,
    dailyTeamAverage,
    totalRatings: ratings.length,
    daysCovered: byDate.size,
  }
}
