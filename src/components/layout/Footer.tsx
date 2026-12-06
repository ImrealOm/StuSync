import { Link } from 'react-router-dom'
import { BrandLogo } from '@/components/layout/BrandLogo'
import { ThemeToggle } from '@/components/layout/ThemeToggle'
import { ACADEMIC_HIERARCHY_LEVELS, siteConfig } from '@/config/site'

export function Footer() {
  return (
    <footer className="border-t border-border bg-card/50">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-4 py-12 sm:px-6 lg:px-8">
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

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 md:col-span-7">
            <div className="space-y-3">
              <p className="text-xs font-semibold tracking-wider text-foreground uppercase">
                Platform
              </p>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li>
                  <Link to="/" className="hover:text-foreground">
                    Home
                  </Link>
                </li>
                <li>
                  <Link to="/explore" className="hover:text-foreground">
                    Explore
                  </Link>
                </li>
                <li>
                  <Link to="/#features" className="hover:text-foreground">
                    Features
                  </Link>
                </li>
                <li>
                  <Link to="/#faq" className="hover:text-foreground">
                    FAQ
                  </Link>
                </li>
              </ul>
            </div>

            <div className="space-y-3">
              <p className="text-xs font-semibold tracking-wider text-foreground uppercase">
                Community
              </p>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li>
                  <Link to="/communities" className="hover:text-foreground">
                    Communities
                  </Link>
                </li>
                <li>
                  <Link to="/upload" className="hover:text-foreground">
                    Contribute Material
                  </Link>
                </li>
              </ul>
            </div>

            <div className="space-y-3">
              <p className="text-xs font-semibold tracking-wider text-foreground uppercase">
                Account
              </p>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li>
                  <Link to="/login" className="hover:text-foreground">
                    Login
                  </Link>
                </li>
                <li>
                  <Link to="/get-started" className="hover:text-foreground">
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
