import { useFilters } from '../context/FilterContext'

const inputStyle = {
  background: 'var(--bg-elevated)', border: '1px solid var(--border-strong)',
  color: 'var(--fg-1)', fontSize: 12, padding: '6px 10px', outline: 'none',
  fontFamily: 'var(--font-body)'
}

export default function FilterBar() {
  const { filters, setFilters, cohorts, instructors } = useFilters()
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, padding: '12px 16px', background: 'var(--bg-surface)', border: '1px solid var(--border)', marginBottom: 24 }}>
      <input type="date" value={filters.dateFrom} onChange={e => setFilters({ dateFrom: e.target.value })} style={inputStyle} />
      <input type="date" value={filters.dateTo} onChange={e => setFilters({ dateTo: e.target.value })} style={inputStyle} />
      <select value={filters.cohortId} onChange={e => setFilters({ cohortId: e.target.value })} style={inputStyle}>
        <option value="">All Cohorts</option>
        {cohorts.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
      </select>
      <select value={filters.instructorId} onChange={e => setFilters({ instructorId: e.target.value })} style={inputStyle}>
        <option value="">All Instructors</option>
        {instructors.map(i => <option key={i.value} value={i.value}>{i.label}</option>)}
      </select>
      <button onClick={() => setFilters({ dateFrom: '', dateTo: '', cohortId: '', instructorId: '' })}
        style={{ ...inputStyle, cursor: 'pointer', color: 'var(--fg-3)' }}>
        Clear
      </button>
    </div>
  )
}
