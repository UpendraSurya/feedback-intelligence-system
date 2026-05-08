import { useEffect, useState } from 'react'
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'
import api from '../api/client'
import { useFilters, filtersToParams } from '../context/FilterContext'
import FilterBar from '../components/FilterBar'

const th: React.CSSProperties = { padding: '8px 12px', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--fg-3)', fontFamily: 'var(--font-mono)', textAlign: 'left', borderBottom: '1px solid var(--border)', fontWeight: 500 }
const td: React.CSSProperties = { padding: '10px 12px', fontSize: 13, borderBottom: '1px solid var(--border)' }

export default function Sessions() {
  const { filters } = useFilters()
  const [data, setData] = useState<any[]>([])

  useEffect(() => {
    api.get('/sessions', { params: filtersToParams(filters) }).then(r => setData(r.data)).catch(() => {})
  }, [filters])

  // Average ratings per week for the chart — multiple sessions share the same week
  const weeklyData = Object.values(
    data.reduce((acc: Record<number, any>, s) => {
      const w = s.Week_Number
      if (!acc[w]) acc[w] = { week: w, session: [], trainer: [], content: [] }
      acc[w].session.push(s.avg_session_rating)
      acc[w].trainer.push(s.avg_trainer_rating)
      acc[w].content.push(s.avg_content_rating)
      return acc
    }, {})
  ).map((w: any) => ({
    name: `W${w.week}`,
    Session: +(w.session.reduce((a: number, b: number) => a + b, 0) / w.session.length).toFixed(2),
    Trainer: +(w.trainer.reduce((a: number, b: number) => a + b, 0) / w.trainer.length).toFixed(2),
    Content: +(w.content.reduce((a: number, b: number) => a + b, 0) / w.content.length).toFixed(2),
  })).sort((a, b) => parseInt(a.name.slice(1)) - parseInt(b.name.slice(1)))

  return (
    <div>
      <h1 style={{ fontSize: 24, marginBottom: 4 }}>Sessions</h1>
      <p style={{ color: 'var(--fg-2)', marginBottom: 24, fontSize: 13 }}>Rating trends per session</p>
      <FilterBar />
      <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', padding: 20, marginBottom: 16 }}>
        <h3 style={{ fontSize: 13, marginBottom: 16 }}>Rating Trend (avg per week)</h3>
        <ResponsiveContainer width="100%" height={200}>
          <LineChart data={weeklyData}>
            <XAxis dataKey="name" tick={{ fill: '#555555', fontSize: 11 }} axisLine={false} tickLine={false} />
            <YAxis domain={[0, 5]} tick={{ fill: '#555555', fontSize: 11 }} axisLine={false} tickLine={false} />
            <Tooltip contentStyle={{ background: '#1a1a1a', border: '1px solid #2a2a2a', borderRadius: 4, color: '#f0f0f0' }} />
            <Line type="monotone" dataKey="Session" stroke="#4F7FFF" strokeWidth={2} dot={false} name="Session" />
            <Line type="monotone" dataKey="Trainer" stroke="#22C55E" strokeWidth={2} dot={false} name="Trainer" />
            <Line type="monotone" dataKey="Content" stroke="#FF9900" strokeWidth={2} dot={false} name="Content" />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <div style={{ border: '1px solid var(--border)', overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead><tr style={{ background: 'var(--bg-surface)' }}>
            {['Topic','Type','Week','Session','Trainer','Content','Responses'].map(h => <th key={h} style={th}>{h}</th>)}
          </tr></thead>
          <tbody>{data.map((s, i) => (
            <tr key={s.Session_ID} style={{ background: i % 2 === 0 ? 'var(--bg-base)' : 'var(--bg-surface)' }}>
              <td style={{ ...td, color: 'var(--fg-1)' }}>{s.Topic}</td>
              <td style={{ ...td, color: 'var(--fg-2)' }}>{s.Session_Type}</td>
              <td style={{ ...td, color: 'var(--fg-2)' }}>W{s.Week_Number}</td>
              <td style={{ ...td, color: 'var(--accent)', fontWeight: 600 }}>{s.avg_session_rating}</td>
              <td style={td}>{s.avg_trainer_rating}</td>
              <td style={td}>{s.avg_content_rating}</td>
              <td style={{ ...td, color: 'var(--fg-2)' }}>{s.response_count}</td>
            </tr>
          ))}</tbody>
        </table>
      </div>
    </div>
  )
}
