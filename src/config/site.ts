import { env } from '@/config/env'

export interface NavItem {
  label: string
  to: string
  description: string
}

export const ACADEMIC_HIERARCHY_LEVELS = [
  'College',
  'Degree Course',
  'Branch',
  'Semester',
  'Subject',
  'Unit',
  'Study Material',
] as const

export const siteConfig = {
  name: env.appName,
  tagline: env.appTagline,
  description:
    'Share notes, discover previous year papers, request study materials, and collaborate with students across branches and semesters.',
  primaryNavItems: [
    {
      label: 'Home',
      to: '/',
      description: 'StuSync overview',
    },
    {
      label: 'Explore',
      to: '/explore',
      description: 'Browse notes, PYQs, and lab manuals across branches',
    },
    {
      label: 'Communities',
      to: '/communities',
      description: 'Connect with your college, branch, and batch peers',
    },
    {
      label: 'Features',
      to: '/#features',
      description: 'Explore core student collaboration capabilities',
    },
  ] satisfies readonly NavItem[],
  authNavItems: [
    {
      label: 'Login',
      to: '/login',
      description: 'Sign in to your student account',
    },
    {
      label: 'Get Started',
      to: '/get-started',
      description: 'Create a free student contributor profile',
    },
  ] satisfies readonly NavItem[],
} as const
