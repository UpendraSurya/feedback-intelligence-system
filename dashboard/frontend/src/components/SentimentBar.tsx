interface Props { positive: number; neutral: number; negative: number }

export default function SentimentBar({ positive, neutral, negative }: Props) {
  const pct = (v: number) => `${Math.round(v * 100)}%`
  const rows = [
    { label: 'Positive', value: positive, color: 'var(--success)' },
    { label: 'Neutral',  value: neutral,  color: 'var(--fg-3)' },
    { label: 'Negative', value: negative, color: 'var(--danger)' },
  ]
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {rows.map(({ label, value, color }) => (
        <div key={label}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
            <span style={{ color, fontSize: 12 }}>{label}</span>
            <span style={{ color: 'var(--fg-3)', fontSize: 12 }}>{pct(value)}</span>
          </div>
          <div style={{ height: 4, background: 'var(--border)', borderRadius: 2 }}>
            <div style={{ height: '100%', width: pct(value), background: color, borderRadius: 2, transition: 'width 0.4s ease' }} />
          </div>
        </div>
      ))}
    </div>
  )
}
