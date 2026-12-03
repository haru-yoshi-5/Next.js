import { ContentBlocks } from "@/components/learning/content-blocks"
import { lessonSections } from "@/components/learning/lesson-sections"
import { SectionHeading } from "@/components/learning/section-heading"
import type { LessonSection } from "@/types/lesson-content"

const { id, title } = lessonSections.explanation

export function Explanation({ sections }: { sections: LessonSection[] }) {
  return (
    <section aria-labelledby={id}>
      <SectionHeading id={id} eyebrow="EXPLANATION" title={title} />
      <div className="flex max-w-read flex-col gap-10">
        {sections.map((section) => (
          <section key={section.id} aria-labelledby={section.id}>
            <h3 id={section.id} className="mb-3 font-semibold">
              {section.title}
            </h3>
            <ContentBlocks blocks={section.blocks} />
          </section>
        ))}
      </div>
    </section>
  )
}
