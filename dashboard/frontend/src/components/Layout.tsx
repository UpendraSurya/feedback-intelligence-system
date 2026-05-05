import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import ThemeToggle from './ThemeToggle'
import { type ReactNode } from 'react'

const NAV = [
  { to: '/',            label: 'Overview',     icon: '⬡' },
  { to: '/sessions',    label: 'Sessions',     icon: '◈' },
  { to: '/instructors', label: 'Instructors',  icon: '◉' },
  { to: '/cohorts',     label: 'Cohorts',      icon: '◎' },
  { to: '/comments',    label: 'Comments',     icon: '◇' },
]

export default function Layout({ children }: { children: ReactNode }) {
  const { logout } = useAuth()
  const navigate = useNavigate()

  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden', background: 'var(--bg-base)' }}>
      <aside style={{
        width: 'var(--sidebar-width)', flexShrink: 0, display: 'flex', flexDirection: 'column',
        background: 'var(--bg-surface)', borderRight: '1px solid var(--border)', padding: '24px 0'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '0 16px', marginBottom: 32 }}>
          <div style={{ width: 24, height: 24, background: 'var(--accent)', flexShrink: 0 }} />
          <span style={{ color: 'var(--fg-1)', fontWeight: 600, fontSize: 14, fontFamily: 'var(--font-display)' }}>Feedback IQ</span>
        </div>
        <nav style={{ flex: 1 }}>
          {NAV.map(({ to, label, icon }) => (
            <NavLink key={to} to={to} end={to === '/'} style={({ isActive }) => ({
              display: 'flex', alignItems: 'center', gap: 10,
              padding: '0 16px', height: 36, fontSize: 13, textDecoration: 'none',
              color: isActive ? 'var(--fg-1)' : 'var(--fg-2)',
              background: isActive ? 'var(--bg-elevated)' : 'transparent',
              borderLeft: isActive ? '2px solid var(--accent)' : '2px solid transparent',
              transition: 'all var(--transition-fast)',
            })}>
              <span style={{ fontSize: 14 }}>{icon}</span> {label}
            </NavLink>
          ))}
        </nav>
        <div style={{ padding: '0 12px', display: 'flex', flexDirection: 'column', gap: 8 }}>
          <ThemeToggle />
          <button onClick={() => { logout(); navigate('/login') }} style={{
            background: 'none', border: 'none', color: 'var(--fg-3)', fontSize: 12,
            cursor: 'pointer', padding: '6px 4px', textAlign: 'left'
          }}>Sign out</button>
        </div>
      </aside>
      <main style={{ flex: 1, overflowY: 'auto', padding: 32 }}>
        {children}
      </main>
    </div>
  )
}
