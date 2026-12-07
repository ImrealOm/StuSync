import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Accordion, Badge, Button, type AccordionItemData } from '@/components/ui'

const FAQ_ITEMS: readonly AccordionItemData[] = [
  {
    id: 'free',
    question: 'Is StuSync completely free for students?',
    answer:
      'Yes. StuSync is engineered on free-tier infrastructure with zero paywalls, zero subscriptions, and no advertisements.',
  },
  {
    id: 'community-driven',
    question: 'Who uploads and maintains study materials?',
    answer:
      'Students are the primary contributors—not teachers or college administrators. Classmates and seniors share notes, PYQs, assignments, and lab manuals directly for their campus peers.',
  },
  {
    id: 'materials',
    question: 'What kinds of academic files can be organized here?',
    answer:
      'Lecture notes, previous year question papers (PYQs), assignments, practical lab manuals, viva guides, and unit-level reference summaries.',
  },
  {
    id: 'hierarchy',
    question: 'How does StuSync support new colleges, branches, or subjects?',
    answer:
      'The academic hierarchy (College → Degree Course → Branch → Semester → Subject → Unit → Study Material) is database-driven, allowing new campuses and curricula to be added in PostgreSQL without frontend code changes.',
  },
  {
    id: 'requests',
    question: 'What if notes or PYQs for my subject are missing?',
    answer:
      'Students will be able to open a Material Request linked to a specific subject and unit so classmates or senior batches can upload the resource once for everyone.',
  },
]

export function FaqSection() {
  return (
    <section id="faq" aria-labelledby="faq-heading" className="defer-section py-12 sm:py-16 lg:py-20">
      <div className="mx-auto grid w-full max-w-6xl gap-8 px-3.5 sm:gap-10 sm:px-6 lg:grid-cols-12 lg:px-8">
        <div className="space-y-4 lg:col-span-5">
          <Badge variant="outline">Frequently Asked Questions</Badge>
          <h2
            id="faq-heading"
            className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl"
          >
            Built for campuses, explained plainly
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
            StuSync focuses on reliable peer sharing across semesters without clutter, ads, or
            paywalls.
          </p>
          <div className="pt-2">
            <Button asChild variant="accent">
              <Link to="/get-started">
                Get Started Free
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </div>

        <div className="lg:col-span-7">
          <Accordion items={FAQ_ITEMS} defaultOpenId="free" />
        </div>
      </div>
    </section>
  )
}
