import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import { useAuth } from '../context/AuthContext'

function LoginGeo() {
  return (
    <svg
      width="100%" height="100%"
      viewBox="0 0 800 600"
      style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
      fill="none"
      preserveAspectRatio="xMidYMid slice"
    >
      {/* Large hexagon top-left */}
      <polygon points="80,40 160,40 200,108 160,176 80,176 40,108"
        stroke="#4F7FFF" strokeWidth="1" opacity="0.12" className="geo-float-slow" />
      {/* Medium hexagon bottom-right */}
      <polygon points="680,380 740,380 770,432 740,484 680,484 650,432"
        stroke="#4F7FFF" strokeWidth="1" opacity="0.1" className="geo-float" />
      {/* Spinning diamond center-right */}
      <rect x="640" y="80" width="60" height="60"
        transform="rotate(45 670 110)"
        stroke="#4F7FFF" strokeWidth="0.8" opacity="0.14"
        className="geo-spin" style={{ transformOrigin: '670px 110px' }} />
      {/* Small diamond top-right */}
      <polygon points="720,20 740,40 720,60 700,40"
        fill="#4F7FFF" opacity="0.08" className="geo-pulse" />
      {/* Triangle bottom-left */}
      <polygon points="60,520 120,420 180,520"
        stroke="#22C55E" strokeWidth="0.8" opacity="0.09" className="geo-float" />
      {/* Cross bottom-right */}
      <line x1="740" y1="540" x2="740" y2="580" stroke="#4F7FFF" strokeWidth="1" opacity="0.12" />
      <line x1="720" y1="560" x2="760" y2="560" stroke="#4F7FFF" strokeWidth="1" opacity="0.12" />
      {/* Dot cluster top-center */}
      <circle cx="400" cy="40"  r="2" fill="#4F7FFF" opacity="0.2" className="geo-pulse" />
      <circle cx="420" cy="55"  r="1.5" fill="#4F7FFF" opacity="0.14" />
      <circle cx="380" cy="58"  r="1.5" fill="#4F7FFF" opacity="0.14" />
      <circle cx="400" cy="72"  r="2" fill="#4F7FFF" opacity="0.18" className="geo-pulse" />
      {/* Dot cluster bottom-center */}
      <circle cx="400" cy="540" r="2"   fill="#4F7FFF" opacity="0.16" />
      <circle cx="418" cy="555" r="1.5" fill="#4F7FFF" opacity="0.12" className="geo-pulse" />
      <circle cx="382" cy="555" r="1.5" fill="#4F7FFF" opacity="0.12" />
      {/* Orange square drift */}
      <rect x="140" y="320" width="20" height="20"
        stroke="#FF9900" strokeWidth="0.8" opacity="0.1"
        className="geo-drift" style={{ transformOrigin: '150px 330px' }} />
      {/* Radial glow behind card */}
      <radialGradient id="cardGlow" cx="50%" cy="50%" r="30%">
        <stop offset="0%" stopColor="#4F7FFF" stopOpacity="0.07" />
        <stop offset="100%" stopColor="#4F7FFF" stopOpacity="0" />
      </radialGradient>
      <rect x="0" y="0" width="800" height="600" fill="url(#cardGlow)" />
    </svg>
  )
}

export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    try {
      const form = new URLSearchParams()
      form.append('username', username)
      form.append('password', password)
      const res = await axios.post('/api/auth/login', form)
      login(res.data.access_token)
      navigate('/')
    } catch {
      setError('Invalid username or password')
    }
  }

  const inp: React.CSSProperties = {
    background: 'var(--bg-elevated)', border: '1px solid var(--border-strong)',
    color: 'var(--fg-1)', fontSize: 14, padding: '10px 14px', outline: 'none',
    fontFamily: 'var(--font-body)', width: '100%',
    transition: 'border-color 120ms ease',
  }

  return (
    <div style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'var(--bg-base)', position: 'relative', overflow: 'hidden',
    }}>
      <LoginGeo />

      <div style={{
        width: 340, background: 'var(--bg-surface)',
        border: '1px solid var(--border)', padding: 32,
        position: 'relative', zIndex: 1,
      }}>
        {/* Top geometric accent bar */}
        <div style={{
          position: 'absolute', top: 0, left: 0, right: 0, height: 2,
          background: 'linear-gradient(90deg, transparent, #4F7FFF 40%, #22C55E 70%, transparent)',
        }} />

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 32 }}>
          {/* Geometric logo mark */}
          <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
            <polygon points="14,2 26,8 26,20 14,26 2,20 2,8" fill="#4F7FFF" opacity="0.9" />
            <polygon points="14,6 22,10 22,18 14,22 6,18 6,10" fill="#111111" />
            <polygon points="14,10 18,12 18,16 14,18 10,16 10,12" fill="#4F7FFF" opacity="0.7" />
            <circle cx="14" cy="14" r="2" fill="#fff" opacity="0.9" />
          </svg>
          <span style={{ color: 'var(--fg-1)', fontWeight: 600, fontSize: 15, fontFamily: 'var(--font-display)' }}>
            Feedback Intelligence
          </span>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <input style={inp} placeholder="Username" value={username} onChange={e => setUsername(e.target.value)} required />
          <input style={inp} type="password" placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} required />
          {error && <p style={{ color: 'var(--danger)', fontSize: 13 }}>{error}</p>}
          <button type="submit" style={{
            background: 'var(--accent)', color: '#fff', border: 'none',
            padding: '10px 0', fontSize: 14, fontWeight: 600, cursor: 'pointer',
            fontFamily: 'var(--font-body)', marginTop: 8, position: 'relative', overflow: 'hidden',
          }}>
            Sign in
          </button>
        </form>

        {/* Bottom corner geo mark */}
        <svg width="32" height="32" viewBox="0 0 32 32"
          style={{ position: 'absolute', bottom: 0, right: 0, opacity: 0.15 }}
          fill="none">
          <polygon points="32,0 32,32 0,32" fill="#4F7FFF" />
        </svg>
      </div>
    </div>
  )
}
