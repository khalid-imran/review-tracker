import type { ReactNode } from 'react'
import { NavLink } from 'react-router-dom'
import { supabase } from '../lib/supabase'

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <div className="shell">
      <header className="topbar">
        <div className="brand">
          <span className="brand-star">⭐</span> Review Tracker
        </div>
        <nav className="mainnav">
          <NavLink to="/" end>
            Daily Rating
          </NavLink>
          <NavLink to="/employees">Employees</NavLink>
          <NavLink to="/report">Report</NavLink>
        </nav>
        <button className="btn ghost" onClick={() => void supabase.auth.signOut()}>
          Sign out
        </button>
      </header>
      <main className="wrap">{children}</main>
    </div>
  )
}
