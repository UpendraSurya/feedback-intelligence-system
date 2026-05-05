import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import { useAuth } from '../context/AuthContext'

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
    fontFamily: 'var(--font-body)', width: '100%'
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-base)' }}>
      <div style={{ width: 340, background: 'var(--bg-surface)', border: '1px solid var(--border)', padding: 32 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 32 }}>
          <div style={{ width: 28, height: 28, background: 'var(--accent)' }} />
          <span style={{ color: 'var(--fg-1)', fontWeight: 600, fontSize: 15, fontFamily: 'var(--font-display)' }}>Feedback Intelligence</span>
        </div>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <input style={inp} placeholder="Username" value={username} onChange={e => setUsername(e.target.value)} required />
          <input style={inp} type="password" placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} required />
          {error && <p style={{ color: 'var(--danger)', fontSize: 13 }}>{error}</p>}
          <button type="submit" style={{
            background: 'var(--accent)', color: '#fff', border: 'none',
            padding: '10px 0', fontSize: 14, fontWeight: 600, cursor: 'pointer',
            fontFamily: 'var(--font-body)', marginTop: 8
          }}>Sign in</button>
        </form>
      </div>
    </div>
  )
}
