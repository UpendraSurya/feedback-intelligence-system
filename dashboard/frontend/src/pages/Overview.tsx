import { useEffect, useState } from 'react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'
import api from '../api/client'
import { useFilters, filtersToParams } from '../context/FilterContext'
import StatCard from '../components/StatCard'
import SentimentBar from '../components/SentimentBar'
import FilterBar from '../components/FilterBar'

interface KPIs {
  total_responses: number; avg_session_rating: number; avg_trainer_rating: number
  avg_content_rating: number; recommend_rate: number
  positive_pct: number; neutral_pct: number; negative_pct: number
}

export default function Overview() {
  const { filters } = useFilters()
  const [kpis, setKpis] = useState<KPIs | null>(null)
  const [sessions, setSessions] = useState<any[]>([])

  useEffect(() => {
    const p = filtersToParams(filters)
    api.get('/overview/kpis', { params: p }).then(r => setKpis(r.data)).catch(() => {})
    api.get('/sessions', { params: p }).then(r => setSessions(r.data.slice(0, 12))).catch(() => {})
  }, [filters])

  const chartData = sessions.map(s => ({
    name: `W${s.Week_Number}`,
    Session: s.avg_session_rating,
    Trainer: s.avg_trainer_rating,
    Content: s.avg_content_rating,
  }))

  return (
    <div>
      <h1 style={{ fontSize: 24, marginBottom: 4 }}>Overview</h1>
      <p style={{ color: 'var(--fg-2)', marginBottom: 24, fontSize: 13 }}>Feedback summary across all sessions</p>
      <FilterBar />
      {kpis && <>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginBottom: 16 }}>
          <StatCard label="Total Responses" value={kpis.total_responses} />
          <StatCard label="Avg Session Rating" value={kpis.avg_session_rating} sub="out of 5" />
          <StatCard label="Avg Trainer Rating" value={kpis.avg_trainer_rating} sub="out of 5" />
          <StatCard label="Recommend Rate"
            value={`${Math.round(kpis.recommend_rate * 100)}%`}
            sub={kpis.recommend_rate >= 0.8 ? '↑ Strong' : '↓ Needs attention'}
            subColor={kpis.recommend_rate >= 0.8 ? 'var(--success)' : 'var(--danger)'} />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 12 }}>
          <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', padding: 20 }}>
            <h3 style={{ fontSize: 13, marginBottom: 16, color: 'var(--fg-1)' }}>Ratings by Week</h3>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={chartData}>
                <XAxis dataKey="name" tick={{ fill: 'var(--fg-3)', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 5]} tick={{ fill: 'var(--fg-3)', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: 4, color: 'var(--fg-1)' }} />
                <Bar dataKey="Session" fill="var(--accent)" radius={[2,2,0,0]} />
                <Bar dataKey="Trainer" fill="var(--success)" radius={[2,2,0,0]} />
                <Bar dataKey="Content" fill="var(--warning)" radius={[2,2,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', padding: 20 }}>
            <h3 style={{ fontSize: 13, marginBottom: 16, color: 'var(--fg-1)' }}>Sentiment Split</h3>
            <SentimentBar positive={kpis.positive_pct} neutral={kpis.neutral_pct} negative={kpis.negative_pct} />
          </div>
        </div>
      </>}
    </div>
  )
}
