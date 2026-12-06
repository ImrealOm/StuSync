import { useCallback, useEffect, useState, useSyncExternalStore } from 'react'
import {
  applyThemeToDocument,
  getStoredThemePreference,
  getSystemPrefersDark,
  persistThemePreference,
  resolveTheme,
  THEME_STORAGE_KEY,
  type ResolvedTheme,
  type ThemePreference,
} from '@/lib/theme'

function subscribeSystemDark(onStoreChange: () => void): () => void {
  const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
  mediaQuery.addEventListener('change', onStoreChange)
  return () => {
    mediaQuery.removeEventListener('change', onStoreChange)
  }
}

/**
 * Manages StuSync's theme preference (defaulting to Obsidian Dark Mode)
 * while supporting Light, Dark, and System synchronization across tabs.
 */
export function useTheme() {
  const [preference, setPreferenceState] = useState<ThemePreference>(
    getStoredThemePreference,
  )
  const systemPrefersDark = useSyncExternalStore(
    subscribeSystemDark,
    getSystemPrefersDark,
    () => true,
  )

  const resolvedTheme: ResolvedTheme = resolveTheme(preference, systemPrefersDark)

  useEffect(() => {
    applyThemeToDocument(preference, systemPrefersDark)
  }, [preference, systemPrefersDark])

  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key !== THEME_STORAGE_KEY) return
      setPreferenceState(getStoredThemePreference())
    }
    window.addEventListener('storage', handleStorage)
    return () => {
      window.removeEventListener('storage', handleStorage)
    }
  }, [])

  const setTheme = useCallback((next: ThemePreference) => {
    setPreferenceState(next)
    persistThemePreference(next)
  }, [])

  const toggleTheme = useCallback(() => {
    setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')
  }, [resolvedTheme, setTheme])

  return {
    preference,
    resolvedTheme,
    setTheme,
    toggleTheme,
    cycleTheme: toggleTheme,
  }
}
