import {
  AlertTriangle,
  Bell,
  ChevronDown,
  ExternalLink,
  Info,
  LogOut,
  Menu,
  RefreshCw,
  Search,
  Settings,
  UploadCloud,
  User,
  X,
} from 'lucide-react'
import { useEffect, useMemo, useRef, type FormEvent } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  BrandLogo,
  MobileBottomNav,
  ThemeToggle,
  type MobileNavItem,
} from '@/components/layout'
import { Badge, Button, Input } from '@/components/ui'
import { useAuth } from '@/features/auth'
import { DashboardProvider } from '@/features/dashboard/DashboardContext'
import { useDashboard } from '@/features/dashboard/dashboard-store'
import {
  DESKTOP_SIDEBAR_ITEMS,
  MOBILE_NAV_ITEMS,
} from '@/features/dashboard/navigation'
import { ResourcePreviewDialog } from '@/features/dashboard/ResourcePreviewDialog'
import { cn } from '@/lib/utils'

function hidePopoverSafe(el: HTMLElement | null) {
  if (!el) return
  try {
    if (el.matches(':popover-open') && typeof el.hidePopover === 'function') {
      el.hidePopover()
    }
  } catch {
    el.classList.remove(':popover-open')
  }
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'ST'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

function DashboardShellInner() {
  const { user, signOut } = useAuth()
  const {
    profile,
    materials,
    requests,
    notifications,
    markNotificationAsRead,
    markAllAsRead,
    error,
    reloadWorkspace,
    searchQuery,
    setSearchQuery,
    actionNotice,
    dismissNotice,
  } = useDashboard()

  const navigate = useNavigate()
  const location = useLocation()

  const drawerRef = useRef<HTMLDivElement>(null)
  const notificationsRef = useRef<HTMLDivElement>(null)
  const profilePopoverRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    window.scrollTo({ top: 0 })
    hidePopoverSafe(drawerRef.current)
    hidePopoverSafe(notificationsRef.current)
    hidePopoverSafe(profilePopoverRef.current)
  }, [location.pathname])

  const handleGlobalSearchSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (location.pathname !== '/dashboard/explore') {
      navigate('/dashboard/explore')
    }
  }

  const handleSignOut = async () => {
    hidePopoverSafe(profilePopoverRef.current)
    await signOut()
    navigate('/login', { replace: true })
  }

  const displayName = profile?.fullName || user?.email?.split('@')[0] || 'Student'
  const initials = getInitials(displayName)
  const collegeTitle = profile?.collegeName || 'Set your college'
  const academicSubtitle =
    profile?.courseShortCode || profile?.branchShortCode || profile?.currentSemester
      ? [
          profile.courseShortCode,
          profile.currentSemester ? `Sem ${profile.currentSemester}` : null,
          profile.branchShortCode,
        ]
          .filter(Boolean)
          .join(' · ')
      : 'Complete profile setup'

  const openRequestsCount = requests.filter((r) => r.status === 'open').length
  const unreadNotificationsCount = notifications.filter((n) => !n.isRead).length
  const roleLabel = profile?.role
    ? profile.role.charAt(0).toUpperCase() + profile.role.slice(1)
    : 'Student'

  const mobileBottomItems = useMemo<readonly MobileNavItem[]>(
    () =>
      MOBILE_NAV_ITEMS.map((item) => ({
        label: item.label,
        to: item.to,
        icon: item.icon,
        end: item.to === '/dashboard',
        emphasis: item.to === '/dashboard/upload',
      })),
    [],
  )

  const recentNotifications =
    notifications.length > 0
      ? notifications.slice(0, 5).map((item) => ({
          id: item.id,
          notificationId: item.id,
          isRead: item.isRead,
          title: item.title,
          detail: item.body ?? 'Campus update',
          timeLabel: item.dateLabel,
          to: item.linkPath ?? '/dashboard',
        }))
      : [
          ...requests.slice(0, 2).map((req) => ({
            id: `req-${req.id}`,
            notificationId: null as string | null,
            isRead: true,
            title: `Request: ${req.subjectCode}`,
            detail: req.title,
            timeLabel: req.postedDateLabel,
            to: '/dashboard/requests',
          })),
          ...materials.slice(0, 2).map((mat) => ({
            id: `mat-${mat.id}`,
            notificationId: null as string | null,
            isRead: true,
            title: `New ${mat.categoryLabel}`,
            detail: `${mat.title} (${mat.subjectCode})`,
            timeLabel: mat.uploadDateLabel,
            to: '/dashboard/explore',
          })),
        ].slice(0, 4)

  return (
    <div className="flex min-h-dvh bg-background text-foreground">
      <a href="#dashboard-page-title" className="skip-link visually-hidden">
        Skip to main content
      </a>

      {/* Desktop Left Sidebar (1024px+) */}
      <aside className="hidden w-64 shrink-0 flex-col border-e border-border bg-card/60 lg:sticky lg:top-0 lg:flex lg:h-dvh">
        <div className="flex h-16 items-center justify-between border-b border-border px-5">
          <BrandLogo />
          <Badge variant="accent" className="px-2 py-0.5 text-[10px]">
            Live
          </Badge>
        </div>

        <div className="border-b border-border px-4 py-3">
          <Link
            to="/dashboard/profile"
            className="block rounded-xl border border-border bg-background px-3 py-2.5 transition-colors hover:border-foreground/30"
          >
            <p className="truncate text-xs font-semibold text-foreground">{collegeTitle}</p>
            <p className="truncate text-[11px] text-muted-foreground">{academicSubtitle}</p>
          </Link>
        </div>

        <nav
          aria-label="Workspace sidebar"
          className="flex-1 overflow-y-auto px-3 py-4"
        >
          <ul className="space-y-1">
            {DESKTOP_SIDEBAR_ITEMS.map((item) => {
              const Icon = item.icon
              return (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.to === '/dashboard'}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors',
                        isActive
                          ? 'border border-brand-accent-border bg-brand-accent-subtle text-brand-accent-text font-semibold'
                          : 'border border-transparent text-muted-foreground hover:bg-accent hover:text-foreground',
                      )
                    }
                  >
                    <Icon className="size-4 shrink-0" aria-hidden="true" />
                    <span className="truncate">{item.label}</span>
                  </NavLink>
                </li>
              )
            })}
          </ul>
        </nav>

        <div className="border-t border-border p-4">
          <Link
            to="/"
            className="flex items-center justify-between rounded-xl border border-border bg-background px-3 py-2 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <span>Public Landing Page</span>
            <ExternalLink className="size-3.5" aria-hidden="true" />
          </Link>
        </div>
      </aside>

      {/* Main Column: Top Nav + Content + Mobile Bottom Nav */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Navigation Bar */}
        <header className="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur-md">
          <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-2 px-3 sm:gap-3 sm:px-6">
            {/* Tablet / Mobile Menu Drawer Trigger + Brand on < lg */}
            <div className="flex min-w-0 items-center gap-2 lg:hidden">
              <button
                type="button"
                popoverTarget="tablet-sidebar-popover"
                popoverTargetAction="toggle"
                aria-controls="tablet-sidebar-popover"
                aria-label="Open workspace sections menu"
                className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl border border-border bg-card text-foreground touch-manipulation transition-colors [@media(hover:hover)]:hover:bg-accent active:bg-accent cursor-pointer sm:size-10"
              >
                <Menu className="size-4" aria-hidden="true" />
              </button>

              <div
                id="tablet-sidebar-popover"
                ref={drawerRef}
                popover="auto"
                className="workspace-drawer flex flex-col overflow-y-auto border-e border-border bg-card p-4 text-card-foreground shadow-2xl"
              >
                <div className="mb-4 flex items-center justify-between border-b border-border pb-3">
                  <BrandLogo />
                  <button
                    type="button"
                    popoverTarget="tablet-sidebar-popover"
                    popoverTargetAction="hide"
                    aria-label="Close workspace sections menu"
                    className="inline-flex size-11 items-center justify-center rounded-xl border border-border bg-background text-foreground touch-manipulation transition-colors [@media(hover:hover)]:hover:bg-accent active:bg-accent cursor-pointer sm:size-9"
                  >
                    <X className="size-4" aria-hidden="true" />
                  </button>
                </div>

                <div className="mb-4 rounded-xl border border-border bg-background px-3 py-2.5">
                  <p className="truncate text-xs font-semibold text-foreground">
                    {collegeTitle}
                  </p>
                  <p className="truncate text-[11px] text-muted-foreground">
                    {academicSubtitle}
                  </p>
                </div>

                <nav aria-label="Workspace menu" className="flex-1">
                  <ul className="space-y-1">
                    {DESKTOP_SIDEBAR_ITEMS.map((item) => {
                      const Icon = item.icon
                      return (
                        <li key={item.to}>
                          <NavLink
                            to={item.to}
                            end={item.to === '/dashboard'}
                            onClick={() => hidePopoverSafe(drawerRef.current)}
                            className={({ isActive }) =>
                              cn(
                                'flex min-h-11 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium touch-manipulation transition-colors',
                                isActive
                                  ? 'border border-brand-accent-border bg-brand-accent-subtle text-brand-accent-text font-semibold'
                                  : 'border border-transparent text-muted-foreground [@media(hover:hover)]:hover:bg-accent [@media(hover:hover)]:hover:text-foreground active:bg-accent',
                              )
                            }
                          >
                            <Icon className="size-4 shrink-0" aria-hidden="true" />
                            <span>{item.label}</span>
                          </NavLink>
                        </li>
                      )
                    })}
                  </ul>
                </nav>

                <div className="mt-4 space-y-2 border-t border-border pt-3">
                  <Link
                    to="/"
                    onClick={() => hidePopoverSafe(drawerRef.current)}
                    className="flex min-h-11 items-center justify-between rounded-xl border border-border bg-background px-3 py-2 text-xs font-medium text-muted-foreground transition-colors [@media(hover:hover)]:hover:text-foreground active:bg-accent"
                  >
                    <span>Public Landing Page</span>
                    <ExternalLink className="size-3.5" aria-hidden="true" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      hidePopoverSafe(drawerRef.current)
                      void handleSignOut()
                    }}
                    className="flex min-h-11 w-full items-center gap-2.5 rounded-xl border border-border bg-background px-3 py-2 text-start text-xs font-medium text-muted-foreground touch-manipulation transition-colors [@media(hover:hover)]:hover:bg-accent [@media(hover:hover)]:hover:text-foreground active:bg-accent cursor-pointer"
                  >
                    <LogOut className="size-4 shrink-0" aria-hidden="true" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>

              <BrandLogo compactOnTiny className="flex" />
            </div>

            {/* Global Search Bar */}
            <search className="hidden flex-1 md:block md:max-w-md lg:max-w-lg">
              <form onSubmit={handleGlobalSearchSubmit} className="relative">
                <Search
                  className="pointer-events-none absolute inset-y-0 start-3.5 my-auto size-4 text-muted-foreground"
                  aria-hidden="true"
                />
                <label htmlFor="global-workspace-search" className="visually-hidden">
                  Search notes, subjects, PYQs, and lab manuals
                </label>
                <Input
                  id="global-workspace-search"
                  type="search"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder="Search notes, PYQs, subjects, or contributors..."
                  className="min-h-10 ps-10"
                />
              </form>
            </search>

            {/* Right Actions: Upload Button + Notifications + Profile Dropdown + Theme Switcher */}
            <div className="flex items-center gap-1.5 sm:gap-2">
              <Button
                asChild
                variant="accent"
                size="sm"
                className="hidden sm:inline-flex"
              >
                <Link to="/dashboard/upload">
                  <UploadCloud className="size-4" aria-hidden="true" />
                  <span>Upload Resource</span>
                </Link>
              </Button>

              {/* Notification Icon + Popover */}
              <div className="relative">
                <button
                  type="button"
                  popoverTarget="workspace-notifications"
                  popoverTargetAction="toggle"
                  aria-controls="workspace-notifications"
                  aria-label="Recent campus activity"
                  className="relative inline-flex size-11 items-center justify-center rounded-xl border border-border bg-card text-foreground touch-manipulation transition-colors [@media(hover:hover)]:hover:bg-accent active:bg-accent cursor-pointer sm:size-10"
                >
                  <Bell className="size-4" aria-hidden="true" />
                  {unreadNotificationsCount > 0 || openRequestsCount > 0 ? (
                    <span
                      className="absolute end-2 top-2 size-2 rounded-full bg-brand-accent"
                      aria-hidden="true"
                    />
                  ) : null}
                </button>

                <div
                  id="workspace-notifications"
                  ref={notificationsRef}
                  popover="auto"
                  className="anchored-popover w-[min(90dvw,22rem)] p-0"
                >
                  <div className="flex items-center justify-between border-b border-border px-4 py-3">
                    <span className="font-heading text-sm font-semibold text-foreground">
                      Notifications & Activity
                    </span>
                    <div className="flex items-center gap-2">
                      {unreadNotificationsCount > 0 ? (
                        <button
                          type="button"
                          onClick={() => void markAllAsRead()}
                          className="inline-flex min-h-11 items-center px-1.5 text-[11px] font-medium text-brand-accent-text [@media(hover:hover)]:hover:underline cursor-pointer sm:min-h-7"
                        >
                          Mark all read
                        </button>
                      ) : null}
                      <Badge variant="outline">
                        {unreadNotificationsCount > 0
                          ? `${unreadNotificationsCount} new`
                          : `${openRequestsCount} open`}
                      </Badge>
                    </div>
                  </div>
                  {recentNotifications.length > 0 ? (
                    <ul className="divide-y divide-border">
                      {recentNotifications.map((item) => (
                        <li key={item.id}>
                          <Link
                            to={item.to}
                            onClick={() => {
                              if (item.notificationId && !item.isRead) {
                                void markNotificationAsRead(item.notificationId)
                              }
                              hidePopoverSafe(notificationsRef.current)
                            }}
                            className={cn(
                              'block px-4 py-3 transition-colors hover:bg-accent/60',
                              !item.isRead && 'bg-brand-accent-subtle/40',
                            )}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-xs font-semibold text-foreground">
                                {item.title}
                              </p>
                              <span className="text-[11px] text-muted-foreground">
                                {item.timeLabel}
                              </span>
                            </div>
                            <p className="mt-1 truncate text-xs text-muted-foreground">
                              {item.detail}
                            </p>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="px-4 py-6 text-center text-xs text-muted-foreground">
                      No recent uploads or requests yet.
                    </p>
                  )}
                </div>
              </div>

              {/* Theme Switcher */}
              <ThemeToggle />

              {/* Profile Dropdown Popover */}
              <div className="relative">
                <button
                  type="button"
                  popoverTarget="workspace-profile-menu"
                  popoverTargetAction="toggle"
                  aria-controls="workspace-profile-menu"
                  aria-label="Student profile menu"
                  className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-xl border border-border bg-card px-2 py-1.5 text-sm font-medium text-foreground touch-manipulation transition-colors [@media(hover:hover)]:hover:bg-accent active:bg-accent cursor-pointer sm:min-h-10 sm:px-2.5"
                >
                  <span className="flex size-7 items-center justify-center rounded-lg bg-brand-accent text-xs font-bold text-brand-accent-foreground">
                    {initials}
                  </span>
                  <span className="hidden max-w-28 truncate text-xs font-medium xl:inline">
                    {displayName}
                  </span>
                  <ChevronDown className="hidden size-3.5 text-muted-foreground sm:block" aria-hidden="true" />
                </button>

                <div
                  id="workspace-profile-menu"
                  ref={profilePopoverRef}
                  popover="auto"
                  className="anchored-popover w-[min(88dvw,17rem)] p-2"
                >
                  <div className="border-b border-border px-3 py-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-semibold text-foreground">
                        {displayName}
                      </p>
                      <Badge variant="accent" className="px-2 py-0 text-[10px]">
                        {roleLabel}
                      </Badge>
                    </div>
                    <p className="mt-0.5 truncate text-xs text-muted-foreground">
                      {user?.email ?? collegeTitle}
                    </p>
                  </div>

                  <div className="mt-1.5 space-y-1">
                    <Link
                      to="/dashboard/profile"
                      onClick={() => hidePopoverSafe(profilePopoverRef.current)}
                      className="flex min-h-11 items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-foreground [@media(hover:hover)]:hover:bg-accent active:bg-accent sm:min-h-9"
                    >
                      <User className="size-4 text-muted-foreground" aria-hidden="true" />
                      <span>Profile</span>
                    </Link>
                    <Link
                      to="/dashboard/settings"
                      onClick={() => hidePopoverSafe(profilePopoverRef.current)}
                      className="flex min-h-11 items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-foreground [@media(hover:hover)]:hover:bg-accent active:bg-accent sm:min-h-9"
                    >
                      <Settings className="size-4 text-muted-foreground" aria-hidden="true" />
                      <span>Settings</span>
                    </Link>
                    <button
                      type="button"
                      onClick={() => void handleSignOut()}
                      className="flex min-h-11 w-full items-center gap-2.5 rounded-lg border-t border-border px-3 py-2 text-start text-xs font-medium text-muted-foreground [@media(hover:hover)]:hover:bg-accent [@media(hover:hover)]:hover:text-foreground active:bg-accent cursor-pointer sm:min-h-9"
                    >
                      <LogOut className="size-4" aria-hidden="true" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Mobile Search Bar Row (< md) */}
          <div className="border-t border-border px-4 py-2.5 md:hidden">
            <search>
              <form onSubmit={handleGlobalSearchSubmit} className="relative">
                <Search
                  className="pointer-events-none absolute inset-y-0 start-3.5 my-auto size-4 text-muted-foreground"
                  aria-hidden="true"
                />
                <label htmlFor="mobile-workspace-search" className="visually-hidden">
                  Search notes, subjects, and PYQs
                </label>
                <Input
                  id="mobile-workspace-search"
                  type="search"
                  inputMode="search"
                  enterKeyHint="search"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder="Search notes, PYQs, or subjects..."
                  className="min-h-11 ps-10"
                />
              </form>
            </search>
          </div>
        </header>

        {/* Live Status & Error Notices */}
        <div className="mx-auto w-full max-w-7xl px-4 pt-5 sm:px-6">
          {error ? (
            <div
              role="alert"
              className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-xs text-foreground"
            >
              <span className="inline-flex items-start gap-2">
                <AlertTriangle
                  className="mt-0.5 size-4 shrink-0 text-destructive"
                  aria-hidden="true"
                />
                <span>{error}</span>
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => void reloadWorkspace()}
              >
                <RefreshCw className="size-3.5" aria-hidden="true" />
                <span>Retry</span>
              </Button>
            </div>
          ) : null}

          {actionNotice ? (
            <div
              role="status"
              aria-live="polite"
              className="flex items-start justify-between gap-3 rounded-xl border border-brand-accent-border bg-brand-accent-subtle px-4 py-3 text-xs text-brand-accent-text"
            >
              <span className="inline-flex items-start gap-2">
                <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <span>{actionNotice}</span>
              </span>
              <button
                type="button"
                onClick={dismissNotice}
                aria-label="Dismiss status notice"
                className="-me-2 -my-1.5 inline-flex size-11 shrink-0 items-center justify-center rounded-lg hover:bg-background/30 cursor-pointer sm:m-0 sm:size-8"
              >
                <X className="size-4 sm:size-3.5" aria-hidden="true" />
              </button>
            </div>
          ) : null}
        </div>

        {/* Main Workspace Content */}
        <main
          id="dashboard-main"
          className="has-mobile-bottom-nav mx-auto w-full max-w-7xl flex-1 px-3.5 py-5 sm:px-6 md:py-6 md:pb-10"
        >
          <Outlet />
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar (Home, Explore, Upload, Saved, Profile) */}
      <MobileBottomNav items={mobileBottomItems} ariaLabel="Workspace mobile" />

      {/* Shared Modal Preview Dialog */}
      <ResourcePreviewDialog />
    </div>
  )
}

export function DashboardLayout() {
  return (
    <DashboardProvider>
      <DashboardShellInner />
    </DashboardProvider>
  )
}
