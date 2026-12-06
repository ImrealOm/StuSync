import type { ReactNode } from 'react'
import { AuthProvider } from '@/features/auth'

export interface AppProvidersProps {
  children: ReactNode
}

/**
 * Centralized application provider boundary.
 */
export function AppProviders({ children }: AppProvidersProps) {
  return <AuthProvider>{children}</AuthProvider>
}
