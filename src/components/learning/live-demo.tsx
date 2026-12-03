import type { ReactNode } from "react"

import { lessonSections } from "@/components/learning/lesson-sections"
import { RichText } from "@/components/learning/rich-text"
import { SectionHeading } from "@/components/learning/section-heading"

const { id, title } = lessonSections.liveDemo

interface LiveDemoProps {
  description: string
  steps: string[]
  children: ReactNode
}

/** Live Demo セクションの枠。デモ本体（と Process Visualizer）は children で受け取る */
export function LiveDemo({ description, steps, children }: LiveDemoProps) {
  return (
    <section aria-labelledby={id}>
      <SectionHeading
        id={id}
        eyebrow="LIVE DEMO"
        title={title}
        description={description}
      />
      <ol className="mb-5 flex flex-col gap-1 text-sm text-muted-foreground">
        {steps.map((step, index) => (
          <li key={step} className="flex gap-2">
            <span className="font-mono text-foreground">{index + 1}.</span>
            <span>
              <RichText text={step} />
            </span>
          </li>
        ))}
      </ol>
      {children}
    </section>
  )
}
