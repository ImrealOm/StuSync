import { Loader2 } from 'lucide-react'
import { lazy } from 'react'

export function RouteLoadingFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-[45dvh] items-center justify-center gap-2.5 p-8 text-sm text-muted-foreground"
    >
      <Loader2
        className="size-4 animate-spin text-brand-accent-text"
        aria-hidden="true"
      />
      <span>Loading view...</span>
    </div>
  )
}

export const ExplorePage = lazy(() =>
  import('@/pages/ExplorePage').then((m) => ({ default: m.ExplorePage })),
)
export const CommunitiesPage = lazy(() =>
  import('@/pages/CommunitiesPage').then((m) => ({ default: m.CommunitiesPage })),
)
export const UploadPage = lazy(() =>
  import('@/pages/UploadPage').then((m) => ({ default: m.UploadPage })),
)
export const AuthPage = lazy(() =>
  import('@/pages/AuthPage').then((m) => ({ default: m.AuthPage })),
)
export const ForgotPasswordPage = lazy(() =>
  import('@/pages/ForgotPasswordPage').then((m) => ({
    default: m.ForgotPasswordPage,
  })),
)
export const ResetPasswordPage = lazy(() =>
  import('@/pages/ResetPasswordPage').then((m) => ({
    default: m.ResetPasswordPage,
  })),
)
export const AuthCallbackPage = lazy(() =>
  import('@/pages/AuthCallbackPage').then((m) => ({ default: m.AuthCallbackPage })),
)
export const OnboardingPage = lazy(() =>
  import('@/pages/OnboardingPage').then((m) => ({ default: m.OnboardingPage })),
)
export const NotFoundPage = lazy(() =>
  import('@/pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage })),
)

export const DashboardLayout = lazy(() =>
  import('@/features/dashboard/DashboardLayout').then((m) => ({
    default: m.DashboardLayout,
  })),
)
export const DashboardHomePage = lazy(() =>
  import('@/pages/dashboard/DashboardHomePage').then((m) => ({
    default: m.DashboardHomePage,
  })),
)
export const DashboardExplorePage = lazy(() =>
  import('@/pages/dashboard/DashboardExplorePage').then((m) => ({
    default: m.DashboardExplorePage,
  })),
)
export const DashboardCommunitiesPage = lazy(() =>
  import('@/pages/dashboard/DashboardCommunitiesPage').then((m) => ({
    default: m.DashboardCommunitiesPage,
  })),
)
export const DashboardSubjectsPage = lazy(() =>
  import('@/pages/dashboard/DashboardSubjectsPage').then((m) => ({
    default: m.DashboardSubjectsPage,
  })),
)
export const DashboardCategoryPage = lazy(() =>
  import('@/pages/dashboard/DashboardCategoryPage').then((m) => ({
    default: m.DashboardCategoryPage,
  })),
)
export const DashboardRequestsPage = lazy(() =>
  import('@/pages/dashboard/DashboardRequestsPage').then((m) => ({
    default: m.DashboardRequestsPage,
  })),
)
export const DashboardBookmarksPage = lazy(() =>
  import('@/pages/dashboard/DashboardBookmarksPage').then((m) => ({
    default: m.DashboardBookmarksPage,
  })),
)
export const DashboardUploadsPage = lazy(() =>
  import('@/pages/dashboard/DashboardUploadsPage').then((m) => ({
    default: m.DashboardUploadsPage,
  })),
)
export const DashboardUploadPage = lazy(() =>
  import('@/pages/dashboard/DashboardUploadPage').then((m) => ({
    default: m.DashboardUploadPage,
  })),
)
export const DashboardProfilePage = lazy(() =>
  import('@/pages/dashboard/DashboardProfilePage').then((m) => ({
    default: m.DashboardProfilePage,
  })),
)
export const DashboardSettingsPage = lazy(() =>
  import('@/pages/dashboard/DashboardSettingsPage').then((m) => ({
    default: m.DashboardSettingsPage,
  })),
)
