interface Props { label: string; value: string | number; sub?: string; subColor?: string }

export default function StatCard({ label, value, sub, subColor = 'var(--fg-3)' }: Props) {
  return (
    <div className="stat-card-accent" style={{
      background: 'var(--bg-surface)',
      border: '1px solid var(--border)',
      padding: '20px',
      position: 'relative',
      overflow: 'hidden',
    }}>
      {/* Corner geometric mark */}
      <svg
        width="48" height="48"
        viewBox="0 0 48 48"
        style={{ position: 'absolute', top: 0, right: 0, opacity: 0.18, pointerEvents: 'none' }}
        fill="none"
      >
        <polygon points="48,0 48,48 0,0" fill="#4F7FFF" />
      </svg>
      {/* Small diamond accent top-right */}
      <svg
        width="10" height="10"
        viewBox="0 0 10 10"
        style={{ position: 'absolute', top: 8, right: 8, opacity: 0.6, pointerEvents: 'none' }}
        fill="none"
      >
        <polygon points="5,0 10,5 5,10 0,5" fill="#4F7FFF" />
      </svg>

      <div style={{ color: 'var(--fg-3)', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 8, fontFamily: 'var(--font-mono)' }}>
        {label}
      </div>
      <div style={{ color: 'var(--fg-1)', fontSize: 30, fontWeight: 700, fontFamily: 'var(--font-display)' }}>
        {value}
      </div>
      {sub && <div style={{ color: subColor, fontSize: 12, marginTop: 6 }}>{sub}</div>}
    </div>
  )
}
