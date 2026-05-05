import { createContext, useContext, useState, useEffect, type ReactNode } from 'react'
import api from '../api/client'

interface Filters { dateFrom: string; dateTo: string; cohortId: string; instructorId: string }
interface Option { label: string; value: string }
interface FilterCtx {
  filters: Filters
  setFilters: (f: Partial<Filters>) => void
  cohorts: Option[]
  instructors: Option[]
}

const FilterContext = createContext<FilterCtx | null>(null)

export function FilterProvider({ children }: { children: ReactNode }) {
  const [filters, setFiltersState] = useState<Filters>({ dateFrom: '', dateTo: '', cohortId: '', instructorId: '' })
  const [cohorts, setCohorts] = useState<Option[]>([])
  const [instructors, setInstructors] = useState<Option[]>([])

  useEffect(() => {
    api.get('/overview/filters').then(res => {
      setCohorts(res.data.cohorts.map((c: any) => ({ label: c.Cohort_Name, value: c.Cohort_ID })))
      setInstructors(res.data.instructors.map((i: any) => ({ label: i.Instructor_Name, value: i.Instructor_ID })))
    }).catch(() => {})
  }, [])

  const setFilters = (partial: Partial<Filters>) => setFiltersState(prev => ({ ...prev, ...partial }))

  return <FilterContext.Provider value={{ filters, setFilters, cohorts, instructors }}>{children}</FilterContext.Provider>
}

export function useFilters() {
  const ctx = useContext(FilterContext)
  if (!ctx) throw new Error('useFilters outside FilterProvider')
  return ctx
}

export function filtersToParams(f: Filters) {
  const p: Record<string, string> = {}
  if (f.dateFrom) p.date_from = f.dateFrom
  if (f.dateTo) p.date_to = f.dateTo
  if (f.cohortId) p.cohort_id = f.cohortId
  if (f.instructorId) p.instructor_id = f.instructorId
  return p
}
