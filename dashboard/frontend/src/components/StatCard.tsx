interface Props { label: string; value: string | number; sub?: string; subColor?: string }

export default function StatCard({ label, value, sub, subColor = 'var(--fg-3)' }: Props) {
  return (
    <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', padding: '20px' }}>
      <div style={{ color: 'var(--fg-3)', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 8, fontFamily: 'var(--font-mono)' }}>{label}</div>
      <div style={{ color: 'var(--fg-1)', fontSize: 30, fontWeight: 700, fontFamily: 'var(--font-display)' }}>{value}</div>
      {sub && <div style={{ color: subColor, fontSize: 12, marginTop: 6 }}>{sub}</div>}
    </div>
  )
}
