import { useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { Footer } from '@/components/layout/Footer'
import { Header } from '@/components/layout/Header'

/**
 * Top-level responsive application shell wrapping all routed pages.
 * Provides skip navigation, sticky header, hash/route scroll sync, `<main>`, and footer.
 */
export function AppShell() {
  const { pathname, hash } = useLocation()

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

  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <a href="#page-title" className="skip-link visually-hidden">
        Skip to main content
      </a>

      <Header />

      <main id="main-content" className="flex-1">
        <Outlet />
      </main>

      <Footer />
    </div>
  )
}
