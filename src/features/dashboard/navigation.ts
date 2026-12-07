import {
  Bookmark,
  BookOpen,
  ClipboardList,
  Compass,
  FileArchive,
  FlaskConical,
  GitPullRequest,
  Home,
  LayoutDashboard,
  PlusSquare,
  Settings,
  Upload,
  User,
  Users,
  type LucideIcon,
} from 'lucide-react'

export interface WorkspaceNavItem {
  label: string
  to: string
  icon: LucideIcon
}

/**
 * Exact 12 Desktop Sidebar navigation links for authenticated StuSync students.
 */
export const DESKTOP_SIDEBAR_ITEMS: readonly WorkspaceNavItem[] = [
  { label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard },
  { label: 'Explore Resources', to: '/dashboard/explore', icon: Compass },
  { label: 'My Communities', to: '/dashboard/communities', icon: Users },
  { label: 'Subjects', to: '/dashboard/subjects', icon: BookOpen },
  { label: 'Previous Year Papers', to: '/dashboard/pyqs', icon: FileArchive },
  { label: 'Assignments', to: '/dashboard/assignments', icon: ClipboardList },
  { label: 'Practicals', to: '/dashboard/practicals', icon: FlaskConical },
  { label: 'Material Requests', to: '/dashboard/requests', icon: GitPullRequest },
  { label: 'Bookmarks', to: '/dashboard/bookmarks', icon: Bookmark },
  { label: 'My Uploads', to: '/dashboard/uploads', icon: Upload },
  { label: 'Profile', to: '/dashboard/profile', icon: User },
  { label: 'Settings', to: '/dashboard/settings', icon: Settings },
]

  /**
   * Exact 5 Mobile Bottom Navigation links:
   * Home, Explore, Upload, Saved, Profile.
   */
  export const MOBILE_NAV_ITEMS: readonly WorkspaceNavItem[] = [
    { label: 'Home', to: '/dashboard', icon: Home },
    { label: 'Explore', to: '/dashboard/explore', icon: Compass },
    { label: 'Upload', to: '/dashboard/upload', icon: PlusSquare },
    { label: 'Saved', to: '/dashboard/bookmarks', icon: Bookmark },
    { label: 'Profile', to: '/dashboard/profile', icon: User },
  ]
