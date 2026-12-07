import {
  BookCopy,
  ClipboardList,
  FlaskConical,
  GitPullRequestCreate,
  GraduationCap,
  NotebookPen,
  UsersRound,
} from 'lucide-react'
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui'
import { cn } from '@/lib/utils'

const FEATURES = [
  {
    icon: NotebookPen,
    title: 'Notes sharing',
    badge: 'Unit-level',
    description:
      'Share digital or cleanly scanned handwritten lecture notes tagged directly under each subject and unit—no more scrolling through chat media.',
    span: 'md:col-span-3',
  },
  {
    icon: BookCopy,
    title: 'PYQ library',
    badge: 'Exam Ready',
    description:
      'Find mid-semester, end-semester, and supplementary previous year question papers grouped by academic term and subject code.',
    span: 'md:col-span-3',
  },
  {
    icon: ClipboardList,
    title: 'Assignments',
    badge: 'Peer Reference',
    description:
      'Access assignment prompts, formatting references, and peer-shared problem walkthroughs in one predictable spot.',
    span: 'md:col-span-2',
  },
  {
    icon: FlaskConical,
    title: 'Practical lab materials',
    badge: 'Lab Manuals',
    description:
      'Keep lab manuals, experiment observations, circuit setups, and viva preparation notes organized per practical course.',
    span: 'md:col-span-2',
  },
  {
    icon: UsersRound,
    title: 'Student communities',
    badge: 'Campus Scoped',
    description:
      'Join student-led spaces scoped to your college, degree course, branch, and semester without waiting for admin setup.',
    span: 'md:col-span-2',
  },
  {
    icon: GitPullRequestCreate,
    title: 'Material requests',
    badge: 'Community Driven',
    description:
      'Missing notes for a specific module or an unlisted question paper? Open a structured request so classmates or seniors can fulfill it once for everyone.',
    span: 'md:col-span-3',
  },
  {
    icon: GraduationCap,
    title: 'Senior-to-junior collaboration',
    badge: 'Batch Continuity',
    description:
      'Every verified resource contributed by a senior cohort stays anchored to the subject tree, compounding value for incoming batches.',
    span: 'md:col-span-3',
  },
] as const

export function FeaturesSection() {
  return (
    <section
      id="features"
      aria-labelledby="features-heading"
      className="defer-section border-b border-border py-12 sm:py-16 lg:py-20"
    >
      <div className="mx-auto w-full max-w-6xl px-3.5 sm:px-6 lg:px-8">
        <div className="mb-10 max-w-2xl space-y-3">
          <Badge variant="accent">Features</Badge>
          <h2
            id="features-heading"
            className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl"
          >
            Built like a modern workspace for student collaboration
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
            Every core workflow is modeled around how college coursework actually runs—from
            weekly assignments and labs to last-night PYQ prep.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-6">
          {FEATURES.map((feature) => {
            const Icon = feature.icon
            return (
              <Card
                key={feature.title}
                interactive
                spotlight
                spotlightRadius={170}
                className={cn('flex flex-col', feature.span)}
              >
                <CardHeader className="pb-3">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="flex size-10 items-center justify-center rounded-xl border border-border bg-background text-brand-accent-text">
                      <Icon className="size-5" aria-hidden="true" />
                    </span>
                    <Badge variant="outline">{feature.badge}</Badge>
                  </div>
                  <CardTitle className="text-lg">{feature.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription>{feature.description}</CardDescription>
                </CardContent>
              </Card>
            )
          })}
        </div>
      </div>
    </section>
  )
}
