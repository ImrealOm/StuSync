import { useCallback, useEffect, useState } from 'react'
import { isSupabaseConfigured, supabaseConfigStatus } from '@/config/env'
import {
  fetchHierarchyCatalog,
  type HierarchyCatalog,
} from '@/features/hierarchy/hierarchyApi'
import { formatSupabaseError } from '@/lib/supabase'

const EMPTY_CATALOG: HierarchyCatalog = {
  colleges: [],
  courses: [],
  branches: [],
  semesters: [],
  subjects: [],
  curriculumSubjects: [],
  units: [],
  resourceCategories: [],
  communities: [],
}

export interface UseAcademicHierarchyResult {
  catalog: HierarchyCatalog
  loading: boolean
  error: string | null
  reload: () => Promise<void>
}

export function useAcademicHierarchy(): UseAcademicHierarchyResult {
  const [catalog, setCatalog] = useState<HierarchyCatalog>(EMPTY_CATALOG)
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured)
  const [error, setError] = useState<string | null>(
    isSupabaseConfigured
      ? null
      : (supabaseConfigStatus.errorMessage ?? 'Supabase is not configured.'),
  )

  const load = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setLoading(false)
      setError(supabaseConfigStatus.errorMessage ?? 'Supabase is not configured.')
      return
    }

    setLoading(true)
    setError(null)
    try {
      const next = await fetchHierarchyCatalog()
      setCatalog(next)
    } catch (err) {
      setError(formatSupabaseError(err, 'Failed to load academic hierarchy.'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!isSupabaseConfigured) return
    let cancelled = false

    fetchHierarchyCatalog()
      .then((next) => {
        if (cancelled) return
        setCatalog(next)
        setError(null)
      })
      .catch((err) => {
        if (cancelled) return
        setError(formatSupabaseError(err, 'Failed to load academic hierarchy.'))
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false)
        }
      })

    return () => {
      cancelled = true
    }
  }, [])

  return { catalog, loading, error, reload: load }
}
