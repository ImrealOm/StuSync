import { createBrowserRouter } from 'react-router-dom'
import { AppShell } from '@/components/layout'
import { RequireAuth } from '@/features/auth'
import { DashboardLayout } from '@/features/dashboard'
import { AuthPage } from '@/pages/AuthPage'
import { CommunitiesPage } from '@/pages/CommunitiesPage'
import {
  DashboardBookmarksPage,
  DashboardCategoryPage,
  DashboardCommunitiesPage,
  DashboardExplorePage,
  DashboardHomePage,
  DashboardProfilePage,
  DashboardRequestsPage,
  DashboardSettingsPage,
  DashboardSubjectsPage,
  DashboardUploadPage,
  DashboardUploadsPage,
} from '@/pages/dashboard'
import { ExplorePage } from '@/pages/ExplorePage'
import { HomePage } from '@/pages/HomePage'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { UploadPage } from '@/pages/UploadPage'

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
        element: <ExplorePage />,
      },
      {
        path: 'browse',
        element: <ExplorePage />,
      },
      {
        path: 'communities',
        element: <CommunitiesPage />,
      },
      {
        path: 'upload',
        element: <UploadPage />,
      },
      {
        path: 'login',
        element: <AuthPage mode="login" />,
      },
      {
        path: 'get-started',
        element: <AuthPage mode="signup" />,
      },
      {
        path: 'auth',
        element: <AuthPage mode="login" />,
      },
      {
        path: '*',
        element: <NotFoundPage />,
      },
    ],
  },
  {
    path: '/dashboard',
    element: (
      <RequireAuth>
        <DashboardLayout />
      </RequireAuth>
    ),
    children: [
      {
        index: true,
        element: <DashboardHomePage />,
      },
      {
        path: 'explore',
        element: <DashboardExplorePage />,
      },
      {
        path: 'communities',
        element: <DashboardCommunitiesPage />,
      },
      {
        path: 'subjects',
        element: <DashboardSubjectsPage />,
      },
      {
        path: 'pyqs',
        element: (
          <DashboardCategoryPage
            category="pyq"
            title="Previous Year Papers"
            description="Student-contributed PYQs and end-semester question banks across subjects."
          />
        ),
      },
      {
        path: 'assignments',
        element: (
          <DashboardCategoryPage
            category="assignment"
            title="Assignments"
            description="Assignment sheets and worked peer reference solutions."
          />
        ),
      },
      {
        path: 'practicals',
        element: (
          <DashboardCategoryPage
            category="lab_manual"
            title="Practicals"
            description="Practical lab manuals, observation templates, and viva preparation."
          />
        ),
      },
      {
        path: 'requests',
        element: <DashboardRequestsPage />,
      },
      {
        path: 'bookmarks',
        element: <DashboardBookmarksPage />,
      },
      {
        path: 'uploads',
        element: <DashboardUploadsPage />,
      },
      {
        path: 'upload',
        element: <DashboardUploadPage />,
      },
      {
        path: 'profile',
        element: <DashboardProfilePage />,
      },
      {
        path: 'settings',
        element: <DashboardSettingsPage />,
      },
      {
        path: '*',
        element: (
          <NotFoundPage
            homeTo="/dashboard"
            exploreTo="/dashboard/explore"
          />
        ),
      },
    ],
  },
])
