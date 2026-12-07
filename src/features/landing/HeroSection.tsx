import { ArrowRight, BookOpen, Check, ChevronRight, FileText, FolderTree, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Badge, Button, Card, CardContent, MouseSpotlight } from '@/components/ui'
import { ACADEMIC_HIERARCHY_LEVELS, siteConfig } from '@/config/site'

const SAMPLE_UNITS = [
  {
    unit: 'Unit 01',
    topic: 'Asymptotic Analysis & Recurrence Relations',
    kind: 'Notes',
    format: 'PDF',
  },
  {
    unit: 'Unit 02',
    topic: 'Trees, Heaps & Balanced Search Structures',
    kind: 'PYQ',
    format: 'PDF',
  },
  {
    unit: 'Unit 03',
    topic: 'Graph Traversal & Shortest Path Lab Manual',
    kind: 'Lab Manual',
    format: 'PDF',
  },
] as const

export function HeroSection() {
  return (
    <MouseSpotlight
      as="section"
      radius={200}
      intensity="medium"
      className="border-b border-border py-10 sm:py-16 lg:py-24"
    >
      <div className="mx-auto grid w-full max-w-6xl gap-8 px-3.5 sm:gap-10 sm:px-6 lg:grid-cols-12 lg:items-center lg:gap-12 lg:px-8">
        <div className="min-w-0 space-y-5 sm:space-y-6 lg:col-span-7">
          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
            <Badge variant="accent">
              <Sparkles className="size-3.5" aria-hidden="true" />
              {siteConfig.tagline}
            </Badge>
            <Badge variant="outline">Zero ads · Free for students</Badge>
          </div>

          <h1
            id="page-title"
            tabIndex={-1}
            className="font-heading text-[clamp(1.85rem,1.35rem+2.5vw,3.75rem)] font-bold leading-[1.1] tracking-tight text-foreground focus:outline-none"
          >
            Your Campus. Your Knowledge. One Platform.
          </h1>

          <p className="max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            Share notes, discover previous year papers, request study materials, and collaborate
            with students across branches and semesters.
          </p>

          <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:flex-wrap sm:items-center">
            <Button asChild variant="accent" size="lg" className="w-full sm:w-auto">
              <Link to="/get-started">
                Get Started Free
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg" className="w-full sm:w-auto">
              <Link to="/explore">
                <FolderTree className="size-4" aria-hidden="true" />
                Explore Resources
              </Link>
            </Button>
          </div>

          <ul className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-xs text-muted-foreground sm:text-sm">
            <li className="inline-flex items-center gap-1.5">
              <Check className="size-4 text-brand-accent-text" aria-hidden="true" />
              <span>Student-driven repository</span>
            </li>
            <li className="inline-flex items-center gap-1.5">
              <Check className="size-4 text-brand-accent-text" aria-hidden="true" />
              <span>Database-driven campus hierarchy</span>
            </li>
            <li className="inline-flex items-center gap-1.5">
              <Check className="size-4 text-brand-accent-text" aria-hidden="true" />
              <span>Notes, PYQs, Assignments & Labs</span>
            </li>
          </ul>
        </div>

        <div className="min-w-0 lg:col-span-5">
          <Card spotlight spotlightRadius={170} className="overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-background/70 px-4 py-3">
              <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                <BookOpen className="size-3.5 text-brand-accent-text" aria-hidden="true" />
                <span>Hierarchy Structure</span>
              </div>
              <Badge variant="outline">7 Levels</Badge>
            </div>

            <CardContent className="space-y-4 p-4 sm:p-5">
              <ol className="flex flex-wrap items-center gap-1.5 text-xs">
                {ACADEMIC_HIERARCHY_LEVELS.map((level, index) => (
                  <li key={level} className="inline-flex items-center gap-1">
                    <span
                      className={
                        index === ACADEMIC_HIERARCHY_LEVELS.length - 1
                          ? 'rounded-lg border border-brand-accent-border bg-brand-accent-subtle px-2 py-1 font-semibold text-brand-accent-text sm:px-2.5'
                          : 'rounded-lg border border-border bg-background px-2 py-1 font-medium text-foreground sm:px-2.5'
                      }
                    >
                      {level}
                    </span>
                    {index < ACADEMIC_HIERARCHY_LEVELS.length - 1 ? (
                      <ChevronRight
                        className="size-3.5 text-muted-foreground"
                        aria-hidden="true"
                      />
                    ) : null}
                  </li>
                ))}
              </ol>

              <div className="space-y-2 border-t border-border pt-4">
                <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-xs text-muted-foreground">
                  <span>Sample Subject Tree · CS301 Data Structures</span>
                  <span>Unit View</span>
                </div>

                {SAMPLE_UNITS.map((item) => (
                  <div
                    key={item.unit}
                    className="flex flex-col items-start justify-between gap-2 rounded-xl border border-border bg-background px-3.5 py-2.5 sm:flex-row sm:items-center sm:gap-3"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <FileText
                        className="size-4 shrink-0 text-muted-foreground"
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-medium leading-snug text-foreground">
                          {item.topic}
                        </p>
                        <p className="text-xs text-muted-foreground">{item.unit}</p>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5 ps-7 sm:ps-0">
                      <Badge variant="secondary">{item.kind}</Badge>
                      <Badge variant="outline">{item.format}</Badge>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </MouseSpotlight>
  )
}
