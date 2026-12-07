import { Link } from 'react-router-dom'
import { BrandLogo } from '@/components/layout/BrandLogo'
import { ThemeToggle } from '@/components/layout/ThemeToggle'
import { ACADEMIC_HIERARCHY_LEVELS, siteConfig } from '@/config/site'
import { cn } from '@/lib/utils'

export interface FooterProps {
  hasMobileBottomNav?: boolean
}

export function Footer({ hasMobileBottomNav = false }: FooterProps) {
  return (
    <footer
      className={cn(
        'border-t border-border bg-card/50',
        hasMobileBottomNav && 'pb-20 md:pb-0',
      )}
    >
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
        <div className="grid gap-8 md:grid-cols-12">
          <div className="space-y-3 md:col-span-5">
            <BrandLogo showTagline />
            <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
              {siteConfig.description}
            </p>
            <div className="pt-2">
              <ThemeToggle variant="segmented" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 sm:gap-8 md:col-span-7">
            <div className="space-y-2.5">
              <p className="text-xs font-semibold tracking-wider text-foreground uppercase">
                Platform
              </p>
              <ul className="space-y-1 text-sm text-muted-foreground">
                <li>
                  <Link
                    to="/"
                    className="inline-flex min-h-11 items-center sm:min-h-8 [@media(hover:hover)]:hover:text-foreground"
                  >
                    Home
                  </Link>
                </li>
                <li>
                  <Link
                    to="/explore"
                    className="inline-flex min-h-11 items-center sm:min-h-8 [@media(hover:hover)]:hover:text-foreground"
                  >
                    Explore
                  </Link>
                </li>
                <li>
                  <Link
                    to="/#features"
                    className="inline-flex min-h-11 items-center sm:min-h-8 [@media(hover:hover)]:hover:text-foreground"
                  >
                    Features
                  </Link>
                </li>
                <li>
                  <Link
                    to="/#faq"
                    className="inline-flex min-h-11 items-center sm:min-h-8 [@media(hover:hover)]:hover:text-foreground"
                  >
                    FAQ
                  </Link>
                </li>
              </ul>
            </div>

            <div className="space-y-2.5">
              <p className="text-xs font-semibold tracking-wider text-foreground uppercase">
                Community
              </p>
              <ul className="space-y-1 text-sm text-muted-foreground">
                <li>
                  <Link
                    to="/communities"
                    className="inline-flex min-h-11 items-center sm:min-h-8 [@media(hover:hover)]:hover:text-foreground"
                  >
                    Communities
                  </Link>
                </li>
                <li>
                  <Link
                    to="/upload"
                    className="inline-flex min-h-11 items-center sm:min-h-8 [@media(hover:hover)]:hover:text-foreground"
                  >
                    Contribute Material
                  </Link>
                </li>
              </ul>
            </div>

            <div className="space-y-2.5">
              <p className="text-xs font-semibold tracking-wider text-foreground uppercase">
                Account
              </p>
              <ul className="space-y-1 text-sm text-muted-foreground">
                <li>
                  <Link
                    to="/login"
                    className="inline-flex min-h-11 items-center sm:min-h-8 [@media(hover:hover)]:hover:text-foreground"
                  >
                    Login
                  </Link>
                </li>
                <li>
                  <Link
                    to="/get-started"
                    className="inline-flex min-h-11 items-center sm:min-h-8 [@media(hover:hover)]:hover:text-foreground"
                  >
                    Get Started
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="flex flex-col justify-between gap-3 border-t border-border pt-6 text-xs text-muted-foreground sm:flex-row sm:items-center">
          <p>{ACADEMIC_HIERARCHY_LEVELS.join(' → ')}</p>
          <p>
            {siteConfig.name} · {siteConfig.tagline} · Zero ads, built on free-tier infrastructure
          </p>
        </div>
      </div>
    </footer>
  )
}
