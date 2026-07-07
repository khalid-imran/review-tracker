import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import type { Employee } from '../../types'
import { addEmployee, deleteEmployee, listEmployees, updateEmployee } from './api'
import { errMsg } from '../../lib/errors'

interface EditState {
  id: string
  name: string
  title: string
}

export default function EmployeesPage() {
  const [employees, setEmployees] = useState<Employee[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [title, setTitle] = useState('')
  const [adding, setAdding] = useState(false)
  const [edit, setEdit] = useState<EditState | null>(null)

  async function refresh() {
    try {
      setEmployees(await listEmployees())
    } catch (e) {
      setError(errMsg(e))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void refresh()
  }, [])

  async function onAdd(e: FormEvent) {
    e.preventDefault()
    if (!name.trim()) return
    setAdding(true)
    setError(null)
    try {
      await addEmployee(name.trim(), title.trim() || null)
      setName('')
      setTitle('')
      await refresh()
    } catch (err) {
      setError(errMsg(err))
    } finally {
      setAdding(false)
    }
  }

  async function onSaveEdit() {
    if (!edit || !edit.name.trim()) return
    setError(null)
    try {
      await updateEmployee(edit.id, { name: edit.name.trim(), title: edit.title.trim() || null })
      setEdit(null)
      await refresh()
    } catch (err) {
      setError(errMsg(err))
    }
  }

  async function onToggleActive(emp: Employee) {
    setError(null)
    try {
      await updateEmployee(emp.id, { active: !emp.active })
      await refresh()
    } catch (err) {
      setError(errMsg(err))
    }
  }

  async function onDelete(emp: Employee) {
    if (!window.confirm(`Delete ${emp.name}? All of their ratings will be deleted too. Archiving is usually safer.`)) return
    setError(null)
    try {
      await deleteEmployee(emp.id)
      await refresh()
    } catch (err) {
      setError(errMsg(err))
    }
  }

  return (
    <div>
      <div className="page-head">
        <h1>Employees</h1>
        <p className="page-sub">Add team members here, then rate them daily on the Daily Rating page.</p>
      </div>

      <form className="panel add-form" onSubmit={onAdd}>
        <input
          placeholder="Full name *"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
        <input placeholder="Title (optional)" value={title} onChange={(e) => setTitle(e.target.value)} />
        <button className="btn primary" type="submit" disabled={adding}>
          {adding ? 'Adding…' : '+ Add employee'}
        </button>
      </form>

      {error && <div className="alert">{error}</div>}

      {loading ? (
        <div className="page-loading">Loading…</div>
      ) : employees.length === 0 ? (
        <div className="panel empty-state">No employees yet — add your first one above.</div>
      ) : (
        <div className="panel">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Title</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {employees.map((emp) =>
                edit?.id === emp.id ? (
                  <tr key={emp.id}>
                    <td>
                      <input
                        className="inline-input"
                        value={edit.name}
                        onChange={(e) => setEdit({ ...edit, name: e.target.value })}
                        autoFocus
                      />
                    </td>
                    <td>
                      <input
                        className="inline-input"
                        value={edit.title}
                        onChange={(e) => setEdit({ ...edit, title: e.target.value })}
                        placeholder="Title"
                      />
                    </td>
                    <td>
                      <span className={`band ${emp.active ? 'b-out' : 'b-met'}`}>
                        {emp.active ? 'Active' : 'Archived'}
                      </span>
                    </td>
                    <td className="row-actions">
                      <button className="btn small primary" onClick={() => void onSaveEdit()}>
                        Save
                      </button>
                      <button className="btn small" onClick={() => setEdit(null)}>
                        Cancel
                      </button>
                    </td>
                  </tr>
                ) : (
                  <tr key={emp.id} className={emp.active ? '' : 'row-muted'}>
                    <td>{emp.name}</td>
                    <td>{emp.title ?? <span className="muted-cell">—</span>}</td>
                    <td>
                      <span className={`band ${emp.active ? 'b-out' : 'b-met'}`}>
                        {emp.active ? 'Active' : 'Archived'}
                      </span>
                    </td>
                    <td className="row-actions">
                      <button
                        className="btn small"
                        onClick={() => setEdit({ id: emp.id, name: emp.name, title: emp.title ?? '' })}
                      >
                        Edit
                      </button>
                      <button className="btn small" onClick={() => void onToggleActive(emp)}>
                        {emp.active ? 'Archive' : 'Activate'}
                      </button>
                      <button className="btn small danger" onClick={() => void onDelete(emp)}>
                        Delete
                      </button>
                    </td>
                  </tr>
                ),
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
