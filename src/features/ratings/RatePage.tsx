import { useEffect, useMemo, useState } from 'react'
import type { Criterion, Employee } from '../../types'
import { listEmployees } from '../employees/api'
import { listCriteria } from '../../lib/criteria'
import { clearEmployeeDay, getRatingsForDate, upsertRatings } from './api'
import StarRating from '../../components/StarRating'
import { addDays, formatDisplay, todayISO } from '../../lib/dates'
import { errMsg } from '../../lib/errors'
import { Link } from 'react-router-dom'

type ScoreMap = Record<string, number>
const key = (empId: string, critId: number) => `${empId}:${critId}`

export default function RatePage() {
  const today = todayISO()
  const [date, setDate] = useState(today)
  const [employees, setEmployees] = useState<Employee[]>([])
  const [criteria, setCriteria] = useState<Criterion[]>([])
  const [scores, setScores] = useState<ScoreMap>({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    Promise.all([listEmployees(), listCriteria()])
      .then(([emps, crits]) => {
        setEmployees(emps.filter((e) => e.active))
        setCriteria(crits)
      })
      .catch((e) => setError(errMsg(e)))
  }, [])

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    getRatingsForDate(date)
      .then((rows) => {
        if (cancelled) return
        const map: ScoreMap = {}
        for (const r of rows) map[key(r.employee_id, r.criterion_id)] = r.score
        setScores(map)
      })
      .catch((e) => !cancelled && setError(errMsg(e)))
      .finally(() => !cancelled && setLoading(false))
    return () => {
      cancelled = true
    }
  }, [date])

  async function setScore(empId: string, critId: number, score: number) {
    const k = key(empId, critId)
    const prev = scores[k]
    setError(null)
    setScores((s) => ({ ...s, [k]: score }))
    try {
      await upsertRatings([{ employee_id: empId, criterion_id: critId, rating_date: date, score }])
    } catch (e) {
      setScores((s) => {
        const copy = { ...s }
        if (prev === undefined) delete copy[k]
        else copy[k] = prev
        return copy
      })
      setError(errMsg(e))
    }
  }

  async function setAll(empId: string, score: number) {
    const prev = { ...scores }
    setError(null)
    setScores((s) => {
      const copy = { ...s }
      for (const c of criteria) copy[key(empId, c.id)] = score
      return copy
    })
    try {
      await upsertRatings(
        criteria.map((c) => ({ employee_id: empId, criterion_id: c.id, rating_date: date, score })),
      )
    } catch (e) {
      setScores(prev)
      setError(errMsg(e))
    }
  }

  async function clearDay(empId: string) {
    if (!window.confirm('Clear all ratings for this employee on this date?')) return
    const prev = { ...scores }
    setError(null)
    setScores((s) => {
      const copy = { ...s }
      for (const c of criteria) delete copy[key(empId, c.id)]
      return copy
    })
    try {
      await clearEmployeeDay(empId, date)
    } catch (e) {
      setScores(prev)
      setError(errMsg(e))
    }
  }

  const totals = useMemo(() => {
    const totalCells = employees.length * criteria.length
    let rated = 0
    for (const emp of employees)
      for (const c of criteria) if (scores[key(emp.id, c.id)] !== undefined) rated++
    return { totalCells, rated }
  }, [employees, criteria, scores])

  function empStats(empId: string) {
    const vals = criteria
      .map((c) => scores[key(empId, c.id)])
      .filter((v): v is number => v !== undefined)
    return {
      done: vals.length,
      avg: vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null,
    }
  }

  return (
    <div>
      <div className="page-head">
        <h1>Daily Rating</h1>
        <p className="page-sub">{formatDisplay(date)}</p>
      </div>

      <div className="panel date-bar">
        <div className="date-controls">
          <button className="btn" onClick={() => setDate(addDays(date, -1))}>
            ← Prev
          </button>
          <input type="date" value={date} max={today} onChange={(e) => e.target.value && setDate(e.target.value)} />
          <button className="btn" onClick={() => setDate(addDays(date, 1))} disabled={date >= today}>
            Next →
          </button>
          {date !== today && (
            <button className="btn" onClick={() => setDate(today)}>
              Today
            </button>
          )}
        </div>
        {totals.totalCells > 0 && (
          <div className="progress-wrap" title={`${totals.rated} of ${totals.totalCells} stars given`}>
            <div className="progress">
              <i style={{ width: `${(totals.rated / totals.totalCells) * 100}%` }} />
            </div>
            <span className="progress-label">
              {totals.rated}/{totals.totalCells}
            </span>
          </div>
        )}
      </div>

      {error && <div className="alert">{error}</div>}

      {loading ? (
        <div className="page-loading">Loading…</div>
      ) : employees.length === 0 ? (
        <div className="panel empty-state">
          No active employees. <Link to="/employees">Add employees</Link> to start rating.
        </div>
      ) : (
        <div className="emp-grid">
          {employees.map((emp) => {
            const { done, avg } = empStats(emp.id)
            return (
              <div className="ecard" key={emp.id}>
                <div className="ecard-top">
                  <div>
                    <div className="ecard-name">{emp.name}</div>
                    <div className="ecard-title">{emp.title ?? '—'}</div>
                  </div>
                  <div className="ecard-avg">
                    <div className="lab">
                      {done}/{criteria.length} · avg
                    </div>
                    <div className="val">{avg != null ? avg.toFixed(2) : '—'}</div>
                  </div>
                </div>
                <div className="ecard-body">
                  {criteria.map((c) => (
                    <div className="crit-row" key={c.id} title={c.name}>
                      <span className="crit-label">{c.short_name}</span>
                      <StarRating
                        size="sm"
                        value={scores[key(emp.id, c.id)] ?? null}
                        onChange={(v) => void setScore(emp.id, c.id, v)}
                      />
                    </div>
                  ))}
                </div>
                <div className="ecard-foot">
                  <span className="foot-label">Set all:</span>
                  <StarRating size="sm" value={null} onChange={(v) => void setAll(emp.id, v)} />
                  <button className="btn small danger ghost-danger" onClick={() => void clearDay(emp.id)} disabled={done === 0}>
                    Clear day
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
