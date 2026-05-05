import { useEffect, useState } from 'react'
import api from '../api/client'
import { useFilters, filtersToParams } from '../context/FilterContext'
import FilterBar from '../components/FilterBar'

const COLORS: Record<string, string> = { Positive: 'var(--success)', Neutral: 'var(--fg-3)', Negative: 'var(--danger)' }

export default function Comments() {
  const { filters } = useFilters()
  const [data, setData] = useState<any[]>([])
  const [sentiment, setSentiment] = useState('')

  useEffect(() => {
    const p = { ...filtersToParams(filters), ...(sentiment ? { sentiment } : {}) }
    api.get('/comments', { params: p }).then(r => setData(r.data)).catch(() => {})
  }, [filters, sentiment])

  return (
    <div>
      <h1 style={{ fontSize: 24, marginBottom: 4 }}>Comments</h1>
      <p style={{ color: 'var(--fg-2)', marginBottom: 24, fontSize: 13 }}>Browse student feedback filtered by sentiment</p>
      <FilterBar />
      <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        {['', 'Positive', 'Neutral', 'Negative'].map(s => (
          <button key={s} onClick={() => setSentiment(s)} style={{
            background: sentiment === s ? 'var(--accent)' : 'var(--bg-surface)',
            color: sentiment === s ? '#fff' : 'var(--fg-2)',
            border: '1px solid var(--border)', fontSize: 12, padding: '6px 14px', cursor: 'pointer',
            fontFamily: 'var(--font-body)'
          }}>{s || 'All'}</button>
        ))}
        <span style={{ color: 'var(--fg-3)', fontSize: 12, marginLeft: 8, alignSelf: 'center' }}>{data.length} results</span>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {data.map(c => (
          <div key={c.Feedback_ID} style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', padding: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 10 }}>
              <span style={{ color: COLORS[c.predicted_sentiment], fontSize: 11, fontFamily: 'var(--font-mono)', border: `1px solid ${COLORS[c.predicted_sentiment]}`, padding: '2px 8px' }}>
                {c.predicted_sentiment}
              </span>
              <span style={{ color: 'var(--fg-2)', fontSize: 12 }}>{c.Instructor_Name} · {c.Topic}</span>
              <span style={{ marginLeft: 'auto', color: 'var(--fg-3)', fontSize: 12 }}>
                Session {c.Session_Rating}/5 · Trainer {c.Trainer_Rating}/5
              </span>
            </div>
            <p style={{ color: 'var(--fg-1)', fontSize: 13, lineHeight: 1.6 }}>{c.Comment}</p>
          </div>
        ))}
      </div>
    </div>
  )
}
