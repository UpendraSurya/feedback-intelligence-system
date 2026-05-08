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

function GeoLogo() {
  return (
    <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
      <polygon points="14,2 26,8 26,20 14,26 2,20 2,8" fill="#4F7FFF" opacity="0.9" />
      <polygon points="14,6 22,10 22,18 14,22 6,18 6,10" fill="#1a1a1a" />
      <polygon points="14,10 18,12 18,16 14,18 10,16 10,12" fill="#4F7FFF" opacity="0.7" />
      <circle cx="14" cy="14" r="2" fill="#fff" opacity="0.9" />
    </svg>
  )
}

function SidebarGeo() {
  return (
    <svg
      width="220" height="180"
      viewBox="0 0 220 180"
      style={{ position: 'absolute', bottom: 80, left: 0, pointerEvents: 'none', opacity: 1 }}
      fill="none"
    >
      {/* Large rotating diamond */}
      <rect
        x="60" y="60" width="60" height="60"
        transform="rotate(45 90 90)"
        stroke="#4F7FFF" strokeWidth="0.8" opacity="0.12"
        className="geo-spin"
        style={{ transformOrigin: '90px 90px' }}
      />
      {/* Medium diamond */}
      <rect
        x="72" y="72" width="36" height="36"
        transform="rotate(45 90 90)"
        stroke="#4F7FFF" strokeWidth="0.5" opacity="0.18"
      />
      {/* Floating triangle top-left */}
      <polygon
        points="24,30 36,52 12,52"
        stroke="#4F7FFF" strokeWidth="0.8" opacity="0.15"
        className="geo-float"
      />
      {/* Dots cluster */}
      <circle cx="170" cy="40"  r="1.5" fill="#4F7FFF" opacity="0.25" className="geo-pulse" />
      <circle cx="180" cy="55"  r="1"   fill="#4F7FFF" opacity="0.18" />
      <circle cx="162" cy="56"  r="1"   fill="#4F7FFF" opacity="0.18" />
      <circle cx="175" cy="70"  r="1.5" fill="#4F7FFF" opacity="0.22" className="geo-pulse" />
      {/* Bottom triangle */}
      <polygon
        points="150,130 175,160 125,160"
        stroke="#22C55E" strokeWidth="0.6" opacity="0.1"
        className="geo-float-slow"
      />
      {/* Cross / plus mark */}
      <line x1="30"  y1="120" x2="30"  y2="140" stroke="#4F7FFF" strokeWidth="0.8" opacity="0.15" />
      <line x1="20"  y1="130" x2="40"  y2="130" stroke="#4F7FFF" strokeWidth="0.8" opacity="0.15" />
      {/* Small square */}
      <rect x="160" y="100" width="12" height="12" stroke="#FF9900" strokeWidth="0.6" opacity="0.12"
        className="geo-drift"
        style={{ transformOrigin: '166px 106px' }}
      />
    </svg>
  )
}

export default function Layout({ children }: { children: ReactNode }) {
  const { logout } = useAuth()
  const navigate = useNavigate()

  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden', background: 'var(--bg-base)' }}>
      <aside style={{
        width: 'var(--sidebar-width)', flexShrink: 0, display: 'flex', flexDirection: 'column',
        background: 'var(--bg-surface)', borderRight: '1px solid var(--border)', padding: '24px 0',
        position: 'relative', overflow: 'hidden',
      }}>
        <SidebarGeo />
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '0 16px', marginBottom: 32, position: 'relative', zIndex: 1 }}>
          <GeoLogo />
          <span style={{ color: 'var(--fg-1)', fontWeight: 600, fontSize: 14, fontFamily: 'var(--font-display)' }}>Feedback IQ</span>
        </div>
        <nav style={{ flex: 1, position: 'relative', zIndex: 1 }}>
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
        <div style={{ padding: '0 12px', display: 'flex', flexDirection: 'column', gap: 8, position: 'relative', zIndex: 1 }}>
          <ThemeToggle />
          <button onClick={() => { logout(); navigate('/login') }} style={{
            background: 'none', border: 'none', color: 'var(--fg-3)', fontSize: 12,
            cursor: 'pointer', padding: '6px 4px', textAlign: 'left'
          }}>Sign out</button>
        </div>
      </aside>
      <main className="main-grid-bg" style={{ flex: 1, overflowY: 'auto', padding: 32 }}>
        {children}
      </main>
    </div>
  )
}
