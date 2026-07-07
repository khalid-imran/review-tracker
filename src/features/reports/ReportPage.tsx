import { useEffect, useMemo, useState } from 'react'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  RadialLinearScale,
  BarElement,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend,
} from 'chart.js'
import type { ChartOptions } from 'chart.js'
import { Bar, Line, Radar } from 'react-chartjs-2'
import type { Criterion, Employee, Rating } from '../../types'
import { listEmployees } from '../employees/api'
import { listCriteria } from '../../lib/criteria'
import { getRatingsInRange } from '../ratings/api'
import { bandOf, computeStats, heatColor } from './calc'
import { isoDate, todayISO } from '../../lib/dates'
import { errMsg } from '../../lib/errors'

ChartJS.register(
  CategoryScale,
  LinearScale,
  RadialLinearScale,
  BarElement,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend,
)

const NAVY = '#1f3864'
const BLUE = '#2e5496'
const GOLD = '#c9a227'

interface Preset {
  id: string
  label: string
  range: () => { from: string; to: string }
}

function buildPresets(): Preset[] {
  const now = new Date()
  const y = now.getFullYear()
  const m = now.getMonth()
  return [
    {
      id: 'this-month',
      label: 'This month',
      range: () => ({ from: isoDate(new Date(y, m, 1)), to: todayISO() }),
    },
    {
      id: 'last-month',
      label: 'Last month',
      range: () => ({ from: isoDate(new Date(y, m - 1, 1)), to: isoDate(new Date(y, m, 0)) }),
    },
    {
      id: 'last-30',
      label: 'Last 30 days',
      range: () => ({
        from: isoDate(new Date(y, m, now.getDate() - 29)),
        to: todayISO(),
      }),
    },
    {
      id: 's1',
      label: `Season 1 (Jan–Jun ${y})`,
      range: () => ({ from: `${y}-01-01`, to: `${y}-06-30` }),
    },
    {
      id: 's2',
      label: `Season 2 (Jul–Dec ${y})`,
      range: () => ({ from: `${y}-07-01`, to: `${y}-12-31` }),
    },
    {
      id: 'year',
      label: `Full year ${y}`,
      range: () => ({ from: `${y}-01-01`, to: `${y}-12-31` }),
    },
  ]
}

export default function ReportPage() {
  const presets = useMemo(buildPresets, [])
  const initial = presets[0].range()
  const [from, setFrom] = useState(initial.from)
  const [to, setTo] = useState(initial.to)
  const [preset, setPreset] = useState<string>('this-month')
  const [employees, setEmployees] = useState<Employee[]>([])
  const [criteria, setCriteria] = useState<Criterion[]>([])
  const [ratings, setRatings] = useState<Rating[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (from > to) return
    let cancelled = false
    setLoading(true)
    setError(null)
    Promise.all([listEmployees(), listCriteria(), getRatingsInRange(from, to)])
      .then(([emps, crits, rats]) => {
        if (cancelled) return
        setEmployees(emps)
        setCriteria(crits)
        setRatings(rats)
      })
      .catch((e) => !cancelled && setError(errMsg(e)))
      .finally(() => !cancelled && setLoading(false))
    return () => {
      cancelled = true
    }
  }, [from, to])

  const stats = useMemo(
    () => computeStats(employees, criteria, ratings),
    [employees, criteria, ratings],
  )

  function applyPreset(p: Preset) {
    const r = p.range()
    setPreset(p.id)
    setFrom(r.from)
    setTo(r.to)
  }

  const top = stats.perEmployee[0]
  const bottom = stats.perEmployee.length > 1 ? stats.perEmployee[stats.perEmployee.length - 1] : undefined

  const critWithAvg = criteria
    .map((c, i) => ({ criterion: c, avg: stats.criterionAverages[i] }))
    .filter((x): x is { criterion: Criterion; avg: number } => x.avg != null)
  const bestCrit = critWithAvg.length ? [...critWithAvg].sort((a, b) => b.avg - a.avg)[0] : undefined
  const worstCrit = critWithAvg.length ? [...critWithAvg].sort((a, b) => a.avg - b.avg)[0] : undefined
  const unrated = employees.filter(
    (e) => e.active && !stats.perEmployee.some((s) => s.employee.id === e.id),
  )

  const barOptions: ChartOptions<'bar'> = {
    indexAxis: 'y',
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: {
      x: { min: 0, max: 5, ticks: { stepSize: 1 }, grid: { color: '#eef1f7' } },
      y: { grid: { display: false } },
    },
  }

  const radarOptions: ChartOptions<'radar'> = {
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: {
      r: {
        min: 0,
        max: 5,
        ticks: { stepSize: 1, backdropColor: 'transparent', color: '#9aa3b2' },
        pointLabels: { font: { size: 10 } },
        grid: { color: '#e6eaf2' },
        angleLines: { color: '#e6eaf2' },
      },
    },
  }

  const lineOptions: ChartOptions<'line'> = {
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: {
      y: { min: 1, max: 5, ticks: { stepSize: 1 }, grid: { color: '#eef1f7' } },
      x: { grid: { display: false } },
    },
  }

  return (
    <div className="report">
      <header className="hero">
        <h1>Performance Report</h1>
        <div className="sub">DAILY STAR RATINGS · TEAM AVERAGES</div>
        <div className="meta">
          <span className="pill">
            📅 {from} → {to}
          </span>
          <span className="pill">👥 {stats.perEmployee.length} rated members</span>
          <span className="pill">📊 {criteria.length} criteria</span>
          <span className="pill">⭐ {stats.totalRatings} ratings · {stats.daysCovered} days</span>
        </div>
      </header>

      <div className="panel range-bar">
        <div className="preset-chips">
          {presets.map((p) => (
            <button
              key={p.id}
              className={`chip${preset === p.id ? ' active' : ''}`}
              onClick={() => applyPreset(p)}
            >
              {p.label}
            </button>
          ))}
        </div>
        <div className="range-inputs">
          <label>
            From{' '}
            <input
              type="date"
              value={from}
              onChange={(e) => {
                if (e.target.value) {
                  setFrom(e.target.value)
                  setPreset('custom')
                }
              }}
            />
          </label>
          <label>
            To{' '}
            <input
              type="date"
              value={to}
              onChange={(e) => {
                if (e.target.value) {
                  setTo(e.target.value)
                  setPreset('custom')
                }
              }}
            />
          </label>
          <button className="btn" onClick={() => window.print()}>
            🖨 Print / PDF
          </button>
        </div>
      </div>

      {error && <div className="alert">{error}</div>}
      {loading ? (
        <div className="page-loading">Loading report…</div>
      ) : stats.totalRatings === 0 ? (
        <div className="panel empty-state">
          No ratings in this date range yet. Rate your team on the Daily Rating page and come back.
        </div>
      ) : (
        <>
          <div className="kpis">
            <div className="kpi">
              <div className="label">Team Average</div>
              <div className="val">{stats.teamAverage != null ? stats.teamAverage.toFixed(2) : '—'}</div>
              <div className="note">
                {stats.teamAverage != null ? bandOf(stats.teamAverage).label : ''}
              </div>
            </div>
            <div className="kpi">
              <div className="label">Top Performer</div>
              <div className="val small">{top ? top.employee.name : '—'}</div>
              <div className="note">{top ? `avg ${top.average.toFixed(2)}` : ''}</div>
            </div>
            <div className="kpi">
              <div className="label">Days Covered</div>
              <div className="val">{stats.daysCovered}</div>
              <div className="note">{stats.totalRatings} star ratings</div>
            </div>
            <div className="kpi">
              <div className="label">Members Rated</div>
              <div className="val">{stats.perEmployee.length}</div>
              <div className="note">
                {unrated.length ? `${unrated.length} not yet rated` : 'full coverage'}
              </div>
            </div>
          </div>

          <section>
            <h2 className="sec">Leaderboard</h2>
            <p className="sec-sub">
              Average of every star given in the range · bands use the same thresholds as the
              consolidated review.
            </p>
            <div className="panel">
              <table>
                <thead>
                  <tr>
                    <th>Employee</th>
                    <th>Days Rated</th>
                    <th>Ratings</th>
                    <th>Average</th>
                    <th>Band</th>
                    <th>Rank</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.perEmployee.map((s) => {
                    const band = bandOf(s.average)
                    const rankClass =
                      s.rank === 1 ? 'r1' : s.rank === 2 ? 'r2' : s.rank === 3 ? 'r3' : 'rn'
                    return (
                      <tr key={s.employee.id}>
                        <td>
                          {s.employee.name}
                          {!s.employee.active && (
                            <span className="muted-cell tag-archived"> (archived)</span>
                          )}
                        </td>
                        <td>{s.daysRated}</td>
                        <td>{s.ratingCount}</td>
                        <td>
                          <b>{s.average.toFixed(2)}</b>
                        </td>
                        <td>
                          <span className={`band ${band.className}`}>{band.label}</span>
                        </td>
                        <td>
                          <span className={`rankbadge ${rankClass}`}>{s.rank}</span>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
                <tfoot>
                  <tr>
                    <td>TEAM AVERAGE</td>
                    <td>{stats.daysCovered}</td>
                    <td>{stats.totalRatings}</td>
                    <td>{stats.teamAverage != null ? stats.teamAverage.toFixed(2) : '—'}</td>
                    <td colSpan={2}></td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </section>

          <section>
            <h2 className="sec">Charts</h2>
            <div className="grid2">
              <div className="panel">
                <h3>Average by employee</h3>
                <div className="chart-box">
                  <Bar
                    options={barOptions}
                    data={{
                      labels: stats.perEmployee.map((s) => s.employee.name),
                      datasets: [
                        {
                          data: stats.perEmployee.map((s) => +s.average.toFixed(2)),
                          backgroundColor: BLUE,
                          borderRadius: 5,
                        },
                      ],
                    }}
                  />
                </div>
              </div>
              <div className="panel">
                <h3>Team criterion profile</h3>
                <div className="chart-box">
                  <Radar
                    options={radarOptions}
                    data={{
                      labels: criteria.map((c) => c.short_name),
                      datasets: [
                        {
                          data: stats.criterionAverages.map((v) => (v != null ? +v.toFixed(2) : null)),
                          fill: true,
                          backgroundColor: 'rgba(46,84,150,.15)',
                          borderColor: BLUE,
                          pointBackgroundColor: NAVY,
                          borderWidth: 2,
                          pointRadius: 2.5,
                        },
                      ],
                    }}
                  />
                </div>
              </div>
            </div>
            {stats.dailyTeamAverage.length > 1 && (
              <div className="panel" style={{ marginTop: 20 }}>
                <h3>Daily team average trend</h3>
                <div className="chart-box" style={{ height: 240 }}>
                  <Line
                    options={lineOptions}
                    data={{
                      labels: stats.dailyTeamAverage.map((d) => d.date),
                      datasets: [
                        {
                          data: stats.dailyTeamAverage.map((d) => +d.avg.toFixed(2)),
                          borderColor: GOLD,
                          backgroundColor: 'rgba(201,162,39,.15)',
                          fill: true,
                          tension: 0.3,
                          pointRadius: 2.5,
                          pointBackgroundColor: GOLD,
                        },
                      ],
                    }}
                  />
                </div>
              </div>
            )}
          </section>

          <section>
            <h2 className="sec">Criterion Averages</h2>
            <p className="sec-sub">Team average per criterion across all rated members and days.</p>
            <div className="panel" style={{ overflowX: 'auto' }}>
              <table className="cmp">
                <thead>
                  <tr>
                    <th>Criterion</th>
                    <th>Team Avg</th>
                    <th>Band</th>
                  </tr>
                </thead>
                <tbody>
                  {criteria.map((c, i) => {
                    const v = stats.criterionAverages[i]
                    if (v == null)
                      return (
                        <tr key={c.id}>
                          <td className="name">{c.name}</td>
                          <td className="muted-cell">—</td>
                          <td className="muted-cell">—</td>
                        </tr>
                      )
                    const band = bandOf(v)
                    return (
                      <tr key={c.id}>
                        <td className="name">{c.name}</td>
                        <td style={{ background: heatColor(v), fontWeight: 700 }}>{v.toFixed(2)}</td>
                        <td>
                          <span className={`band ${band.className}`}>{band.label}</span>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </section>

          <section>
            <h2 className="sec">Member Profiles</h2>
            <p className="sec-sub">Per-criterion averages for each member over the selected range.</p>
            <div className="cards">
              {stats.perEmployee.map((s) => {
                const band = bandOf(s.average)
                return (
                  <div className="ccard" key={s.employee.id}>
                    <div className="top">
                      <div>
                        <div className="nm">{s.employee.name}</div>
                        <div className="rk">
                          Rank #{s.rank} · {band.label} · {s.daysRated} day{s.daysRated > 1 ? 's' : ''}
                        </div>
                      </div>
                      <div className="scbox">
                        <div className="lab">Average</div>
                        <div className="v">{s.average.toFixed(2)}</div>
                      </div>
                    </div>
                    <div className="body">
                      {criteria.map((c, i) => {
                        const v = s.perCriterion[i]
                        return (
                          <div className="crow" key={c.id}>
                            <span className="lab">{c.short_name}</span>
                            <div className="bars">
                              <div className="t">
                                {v != null && (
                                  <i
                                    style={{
                                      width: `${(v / 5) * 100}%`,
                                      background: heatColor(v),
                                    }}
                                  />
                                )}
                              </div>
                            </div>
                            <span className="nums">{v != null ? v.toFixed(2) : '–'}</span>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )
              })}
            </div>
          </section>

          <section>
            <h2 className="sec">Findings</h2>
            {top && (
              <div className="insight">
                <h4>Top performer</h4>
                <p>
                  <b>{top.employee.name}</b> leads with <b>{top.average.toFixed(2)}</b> (
                  {bandOf(top.average).label}) over {top.daysRated} rated day
                  {top.daysRated > 1 ? 's' : ''}.
                </p>
              </div>
            )}
            {bottom && (
              <div className="insight">
                <h4>Needs the most support</h4>
                <p>
                  <b>{bottom.employee.name}</b> sits lowest at <b>{bottom.average.toFixed(2)}</b> (
                  {bandOf(bottom.average).label}) — a candidate for a focused development plan.
                </p>
              </div>
            )}
            {bestCrit && worstCrit && (
              <div className="insight">
                <h4>Criterion spread</h4>
                <p>
                  The team is strongest on <b>{bestCrit.criterion.name}</b> (
                  {bestCrit.avg.toFixed(2)}) and weakest on <b>{worstCrit.criterion.name}</b> (
                  {worstCrit.avg.toFixed(2)}).
                </p>
              </div>
            )}
            {unrated.length > 0 && (
              <div className="insight">
                <h4>Coverage gap</h4>
                <p>
                  No ratings in this range for{' '}
                  <b>{unrated.map((e) => e.name).join(', ')}</b> — rate them to complete the
                  picture.
                </p>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  )
}
