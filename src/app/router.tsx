import { Suspense, type ReactNode } from 'react'
import { createBrowserRouter } from 'react-router-dom'
import {
  AuthCallbackPage,
  AuthPage,
  CommunitiesPage,
  DashboardBookmarksPage,
  DashboardCategoryPage,
  DashboardCommunitiesPage,
  DashboardExplorePage,
  DashboardHomePage,
  DashboardLayout,
  DashboardProfilePage,
  DashboardRequestsPage,
  DashboardSettingsPage,
  DashboardSubjectsPage,
  DashboardUploadPage,
  DashboardUploadsPage,
  ExplorePage,
  ForgotPasswordPage,
  NotFoundPage,
  OnboardingPage,
  ResetPasswordPage,
  RouteLoadingFallback,
  UploadPage,
} from '@/app/lazyRoutes'
import { AppShell } from '@/components/layout'
import { RequireAuth } from '@/features/auth'
import { HomePage } from '@/pages/HomePage'

function withRouteSuspense(element: ReactNode) {
  return <Suspense fallback={<RouteLoadingFallback />}>{element}</Suspense>
}

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppShell />,
    children: [
      {
        index: true,
        element: <HomePage />,
      },
      {
        path: 'explore',
        element: withRouteSuspense(<ExplorePage />),
      },
      {
        path: 'browse',
        element: withRouteSuspense(<ExplorePage />),
      },
      {
        path: 'communities',
        element: withRouteSuspense(<CommunitiesPage />),
      },
      {
        path: 'upload',
        element: withRouteSuspense(<UploadPage />),
      },
      {
        path: 'login',
        element: withRouteSuspense(<AuthPage mode="login" />),
      },
      {
        path: 'get-started',
        element: withRouteSuspense(<AuthPage mode="signup" />),
      },
      {
        path: 'signup',
        element: withRouteSuspense(<AuthPage mode="signup" />),
      },
      {
        path: 'register',
        element: withRouteSuspense(<AuthPage mode="signup" />),
      },
      {
        path: 'auth',
        element: withRouteSuspense(<AuthPage mode="login" />),
      },
      {
        path: 'forgot-password',
        element: withRouteSuspense(<ForgotPasswordPage />),
      },
      {
        path: 'reset-password',
        element: withRouteSuspense(<ResetPasswordPage />),
      },
      {
        path: 'auth/callback',
        element: withRouteSuspense(<AuthCallbackPage />),
      },
      {
        path: 'auth/confirm',
        element: withRouteSuspense(<AuthCallbackPage />),
      },
      {
        path: 'onboarding',
        element: withRouteSuspense(
          <RequireAuth requireCompletedProfile={false} redirectIfCompleted>
            <OnboardingPage />
          </RequireAuth>,
        ),
      },
      {
        path: '*',
        element: withRouteSuspense(<NotFoundPage />),
      },
    ],
  },
  {
    path: '/dashboard',
    element: withRouteSuspense(
      <RequireAuth>
        <DashboardLayout />
      </RequireAuth>,
    ),
    children: [
      {
        index: true,
        element: withRouteSuspense(<DashboardHomePage />),
      },
      {
        path: 'explore',
        element: withRouteSuspense(<DashboardExplorePage />),
      },
      {
        path: 'communities',
        element: withRouteSuspense(<DashboardCommunitiesPage />),
      },
      {
        path: 'subjects',
        element: withRouteSuspense(<DashboardSubjectsPage />),
      },
      {
        path: 'pyqs',
        element: withRouteSuspense(
          <DashboardCategoryPage
            categorySlug="pyqs"
            title="Previous Year Papers"
            description="Student-contributed PYQs and end-semester question banks across subjects."
          />,
        ),
      },
      {
        path: 'assignments',
        element: withRouteSuspense(
          <DashboardCategoryPage
            categorySlug="assignments"
            title="Assignments"
            description="Assignment sheets and worked peer reference solutions."
          />,
        ),
      },
      {
        path: 'practicals',
        element: withRouteSuspense(
          <DashboardCategoryPage
            categorySlug="practicals"
            title="Practicals"
            description="Practical lab manuals, observation templates, and viva preparation."
          />,
        ),
      },
      {
        path: 'requests',
        element: withRouteSuspense(<DashboardRequestsPage />),
      },
      {
        path: 'bookmarks',
        element: withRouteSuspense(<DashboardBookmarksPage />),
      },
      {
        path: 'saved',
        element: withRouteSuspense(<DashboardBookmarksPage />),
      },
      {
        path: 'uploads',
        element: withRouteSuspense(<DashboardUploadsPage />),
      },
      {
        path: 'upload',
        element: withRouteSuspense(<DashboardUploadPage />),
      },
      {
        path: 'profile',
        element: withRouteSuspense(<DashboardProfilePage />),
      },
      {
        path: 'settings',
        element: withRouteSuspense(<DashboardSettingsPage />),
      },
      {
        path: '*',
        element: withRouteSuspense(
          <NotFoundPage
            homeTo="/dashboard"
            exploreTo="/dashboard/explore"
          />,
        ),
      },
    ],
  },
])
