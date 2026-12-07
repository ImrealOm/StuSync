import { FileQuestion, FolderX, History, MessageSquareWarning } from 'lucide-react'
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui'

const PAIN_POINTS = [
  {
    icon: MessageSquareWarning,
    tag: 'Chat Overload',
    title: 'Scattered WhatsApp notes',
    description:
      'Important lecture PDFs and handwritten scans get buried under hundreds of off-topic messages and broken media links within days.',
  },
  {
    icon: FileQuestion,
    tag: 'Duplicate Effort',
    title: 'Repeated PDF requests',
    description:
      'Every internal exam week brings the exact same "Anyone have Unit 3 notes?" message repeated across multiple batch groups.',
  },
  {
    icon: FolderX,
    tag: 'Fragmented Archives',
    title: 'Missing PYQs',
    description:
      'Previous year question papers end up as blurry photos or sit inside private Drive folders nobody can locate under deadline pressure.',
  },
  {
    icon: History,
    tag: 'Batch Reset',
    title: 'Loss of academic knowledge between batches',
    description:
      'When seniors graduate, years of curated practical manuals, viva questions, and solved assignments disappear instead of helping juniors.',
  },
] as const

export function ProblemSection() {
  return (
    <section
      aria-labelledby="problem-heading"
      className="defer-section border-b border-border py-12 sm:py-16 lg:py-20"
    >
      <div className="mx-auto w-full max-w-6xl px-3.5 sm:px-6 lg:px-8">
        <div className="mb-10 max-w-2xl space-y-3">
          <Badge variant="outline">The Problem</Badge>
          <h2
            id="problem-heading"
            className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl"
          >
            Why campus study materials keep disappearing every semester
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
            Students spend hours hunting for files that classmates or seniors already created.
            Messaging apps were built for chat—not long-term academic memory.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {PAIN_POINTS.map((item) => {
            const Icon = item.icon
            return (
              <Card key={item.title} interactive>
                <CardHeader className="pb-3">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="flex size-9 items-center justify-center rounded-[10px] border border-border bg-background text-foreground">
                      <Icon className="size-4" aria-hidden="true" />
                    </span>
                    <Badge variant="muted">{item.tag}</Badge>
                  </div>
                  <CardTitle className="text-lg">{item.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription>{item.description}</CardDescription>
                </CardContent>
              </Card>
            )
          })}
        </div>
      </div>
    </section>
  )
}
