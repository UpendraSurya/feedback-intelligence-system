import { useEffect, useState } from 'react'
import api from '../api/client'
import { useFilters, filtersToParams } from '../context/FilterContext'
import FilterBar from '../components/FilterBar'
import StatCard from '../components/StatCard'

const th: React.CSSProperties = { padding: '8px 12px', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--fg-3)', fontFamily: 'var(--font-mono)', textAlign: 'left', borderBottom: '1px solid var(--border)', fontWeight: 500 }
const td: React.CSSProperties = { padding: '10px 12px', fontSize: 13, borderBottom: '1px solid var(--border)' }

export default function Cohorts() {
  const { filters } = useFilters()
  const [data, setData] = useState<any[]>([])

  useEffect(() => {
    api.get('/cohorts', { params: filtersToParams(filters) }).then(r => setData(r.data)).catch(() => {})
  }, [filters])

  return (
    <div>
      <h1 style={{ fontSize: 24, marginBottom: 4 }}>Cohorts</h1>
      <p style={{ color: 'var(--fg-2)', marginBottom: 24, fontSize: 13 }}>Compare cohort performance side by side</p>
      <FilterBar />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, marginBottom: 16 }}>
        {data.slice(0, 3).map(c => (
          <StatCard key={c.Cohort_ID} label={c.Cohort_Name} value={c.avg_session_rating}
            sub={`${c.response_count} responses · ${c.Mode}`} />
        ))}
      </div>
      <div style={{ border: '1px solid var(--border)', overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead><tr style={{ background: 'var(--bg-surface)' }}>
            {['Cohort','Program','Mode','Session','Trainer','Content','Positive %','Recommend %','Responses'].map(h => <th key={h} style={th}>{h}</th>)}
          </tr></thead>
          <tbody>{data.map((c, i) => (
            <tr key={c.Cohort_ID} style={{ background: i % 2 === 0 ? 'var(--bg-base)' : 'var(--bg-surface)' }}>
              <td style={{ ...td, color: 'var(--fg-1)', fontWeight: 500 }}>{c.Cohort_Name}</td>
              <td style={{ ...td, color: 'var(--fg-2)' }}>{c.Program}</td>
              <td style={{ ...td, color: 'var(--fg-2)' }}>{c.Mode}</td>
              <td style={{ ...td, color: 'var(--accent)', fontWeight: 700 }}>{c.avg_session_rating}</td>
              <td style={td}>{c.avg_trainer_rating}</td>
              <td style={td}>{c.avg_content_rating}</td>
              <td style={{ ...td, color: 'var(--success)' }}>{Math.round(c.positive_pct * 100)}%</td>
              <td style={td}>{Math.round(c.recommend_rate * 100)}%</td>
              <td style={{ ...td, color: 'var(--fg-2)' }}>{c.response_count}</td>
            </tr>
          ))}</tbody>
        </table>
      </div>
    </div>
  )
}
