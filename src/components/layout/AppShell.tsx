import { Bookmark, Compass, Home, PlusSquare, User } from 'lucide-react'
import { useEffect, useMemo } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { Footer } from '@/components/layout/Footer'
import { Header } from '@/components/layout/Header'
import {
  MobileBottomNav,
  type MobileNavItem,
} from '@/components/layout/MobileBottomNav'
import { useAuth } from '@/features/auth'
import { cn } from '@/lib/utils'

const HIDE_BOTTOM_NAV_PREFIXES = [
  '/login',
  '/get-started',
  '/signup',
  '/register',
  '/auth',
  '/forgot-password',
  '/reset-password',
  '/onboarding',
]

/**
 * Top-level responsive application shell wrapping all routed pages.
 * Provides skip navigation, sticky header, hash/route scroll sync, `<main>`, footer,
 * and mobile bottom navigation for discovery pages.
 */
export function AppShell() {
  const { pathname, hash } = useLocation()
  const { user } = useAuth()

  useEffect(() => {
    if (hash) {
      const targetId = hash.slice(1)
      const element = document.getElementById(targetId)
      if (element) {
        element.scrollIntoView()
        return
      }
    }
    window.scrollTo({ top: 0 })
  }, [pathname, hash])

  const showMobileBottomNav = !HIDE_BOTTOM_NAV_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  )

  const mobileNavItems = useMemo<readonly MobileNavItem[]>(
    () => [
      { label: 'Home', to: '/', icon: Home, end: true },
      { label: 'Explore', to: '/explore', icon: Compass },
      {
        label: 'Upload',
        to: user ? '/dashboard/upload' : '/upload',
        icon: PlusSquare,
        emphasis: true,
      },
      {
        label: 'Saved',
        to: user ? '/dashboard/bookmarks' : '/login',
        state: user ? undefined : { from: '/dashboard/bookmarks' },
        icon: Bookmark,
      },
      {
        label: 'Profile',
        to: user ? '/dashboard/profile' : '/login',
        state: user ? undefined : { from: '/dashboard/profile' },
        icon: User,
      },
    ],
    [user],
  )

  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <a href="#page-title" className="skip-link visually-hidden">
        Skip to main content
      </a>

      <Header />

      <main
        id="main-content"
        className={cn('flex-1', showMobileBottomNav && 'has-mobile-bottom-nav md:pb-0')}
      >
        <Outlet />
      </main>

      <Footer hasMobileBottomNav={showMobileBottomNav} />

      {showMobileBottomNav ? (
        <MobileBottomNav items={mobileNavItems} ariaLabel="Primary mobile navigation" />
      ) : null}
    </div>
  )
}
