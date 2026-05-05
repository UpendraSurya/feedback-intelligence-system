import { useEffect, useState } from 'react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts'
import api from '../api/client'
import { useFilters, filtersToParams } from '../context/FilterContext'
import FilterBar from '../components/FilterBar'

const th: React.CSSProperties = { padding: '8px 12px', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--fg-3)', fontFamily: 'var(--font-mono)', textAlign: 'left', borderBottom: '1px solid var(--border)', fontWeight: 500 }
const td: React.CSSProperties = { padding: '10px 12px', fontSize: 13, borderBottom: '1px solid var(--border)' }

export default function Instructors() {
  const { filters } = useFilters()
  const [data, setData] = useState<any[]>([])

  useEffect(() => {
    api.get('/instructors', { params: filtersToParams(filters) }).then(r => setData(r.data)).catch(() => {})
  }, [filters])

  return (
    <div>
      <h1 style={{ fontSize: 24, marginBottom: 4 }}>Instructors</h1>
      <p style={{ color: 'var(--fg-2)', marginBottom: 24, fontSize: 13 }}>Trainer performance ranked by rating</p>
      <FilterBar />
      <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', padding: 20, marginBottom: 16 }}>
        <h3 style={{ fontSize: 13, marginBottom: 16 }}>Trainer Rating Leaderboard</h3>
        <ResponsiveContainer width="100%" height={Math.max(data.length * 36, 120)}>
          <BarChart data={data} layout="vertical">
            <XAxis type="number" domain={[0,5]} tick={{ fill: 'var(--fg-3)', fontSize: 11 }} axisLine={false} tickLine={false} />
            <YAxis type="category" dataKey="Instructor_Name" width={130} tick={{ fill: 'var(--fg-2)', fontSize: 12 }} axisLine={false} tickLine={false} />
            <Tooltip contentStyle={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: 4, color: 'var(--fg-1)' }} />
            <Bar dataKey="avg_trainer_rating" name="Trainer Rating" radius={[0,2,2,0]}>
              {data.map((_, i) => <Cell key={i} fill="var(--accent)" />)}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div style={{ border: '1px solid var(--border)', overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead><tr style={{ background: 'var(--bg-surface)' }}>
            {['Instructor','Type','Exp','Trainer','Session','Positive %','Recommend %'].map(h => <th key={h} style={th}>{h}</th>)}
          </tr></thead>
          <tbody>{data.map((row, i) => (
            <tr key={row.Instructor_ID} style={{ background: i % 2 === 0 ? 'var(--bg-base)' : 'var(--bg-surface)' }}>
              <td style={{ ...td, color: 'var(--fg-1)', fontWeight: 500 }}>{row.Instructor_Name}</td>
              <td style={{ ...td, color: 'var(--fg-2)' }}>{row.Instructor_Type}</td>
              <td style={{ ...td, color: 'var(--fg-2)' }}>{row.Experience_Years}y</td>
              <td style={{ ...td, color: 'var(--accent)', fontWeight: 700 }}>{row.avg_trainer_rating}</td>
              <td style={td}>{row.avg_session_rating}</td>
              <td style={{ ...td, color: 'var(--success)' }}>{Math.round(row.positive_pct * 100)}%</td>
              <td style={td}>{Math.round(row.recommend_rate * 100)}%</td>
            </tr>
          ))}</tbody>
        </table>
      </div>
    </div>
  )
}
