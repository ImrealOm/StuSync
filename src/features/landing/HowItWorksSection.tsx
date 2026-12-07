import { ArrowUpRight, Compass, FolderUp, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui'

const STEPS = [
  {
    step: '01',
    icon: Compass,
    title: 'Join your academic community',
    description:
      'Select your college, degree course, branch, and semester to enter an organized workspace tailored to your curriculum.',
    detail: 'College → Course → Branch → Semester',
  },
  {
    step: '02',
    icon: FolderUp,
    title: 'Upload or discover study materials',
    description:
      'Find notes, previous year papers, assignments, and practical lab manuals by subject and unit—or upload clean files for peers.',
    detail: 'Subject → Unit → Study Material',
  },
  {
    step: '03',
    icon: Users,
    title: 'Collaborate with classmates and seniors',
    description:
      'Request missing exam resources, share updated solutions across sections, and preserve institutional knowledge for incoming juniors.',
    detail: 'Peer Requests & Batch Continuity',
  },
] as const

export function HowItWorksSection() {
  return (
    <section
      aria-labelledby="how-it-works-heading"
      className="defer-section border-b border-border py-12 sm:py-16 lg:py-20"
    >
      <div className="mx-auto w-full max-w-6xl px-3.5 sm:px-6 lg:px-8">
        <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="max-w-2xl space-y-3">
            <Badge variant="outline">How It Works</Badge>
            <h2
              id="how-it-works-heading"
              className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl"
            >
              Three steps from scattered PDFs to structured campus knowledge
            </h2>
          </div>
          <Link
            to="/explore"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-accent-text hover:underline"
          >
            <span>See planned explorer flow</span>
            <ArrowUpRight className="size-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          {STEPS.map((item) => {
            const Icon = item.icon
            return (
              <Card key={item.step} interactive className="flex flex-col justify-between">
                <CardHeader>
                  <div className="mb-3 flex items-center justify-between">
                    <span className="flex size-10 items-center justify-center rounded-xl border border-border bg-background text-brand-accent-text">
                      <Icon className="size-5" aria-hidden="true" />
                    </span>
                    <span className="font-heading text-xs font-bold tracking-widest text-muted-foreground">
                      STEP {item.step}
                    </span>
                  </div>
                  <CardTitle className="text-lg">{item.title}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <CardDescription>{item.description}</CardDescription>
                  <div className="rounded-lg border border-border bg-background px-3 py-2 font-mono text-xs text-muted-foreground">
                    {item.detail}
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      </div>
    </section>
  )
}
