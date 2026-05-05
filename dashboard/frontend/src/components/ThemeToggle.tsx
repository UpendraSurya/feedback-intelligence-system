import { useEffect, useState } from 'react'

export default function ThemeToggle() {
  const [light, setLight] = useState(false)
  useEffect(() => { document.documentElement.classList.toggle('light', light) }, [light])
  return (
    <button onClick={() => setLight(l => !l)} style={{
      background: 'var(--bg-elevated)', border: '1px solid var(--border)',
      color: 'var(--fg-2)', fontSize: 12, padding: '6px 12px', cursor: 'pointer', width: '100%'
    }}>
      {light ? '🌙 Dark' : '☀️ Light'}
    </button>
  )
}
