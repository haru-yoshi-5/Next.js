import { describe, expect, it } from "vitest"

import {
  buildLessonToc,
  lessonSections,
} from "@/components/learning/lesson-sections"

const sections = [
  { id: "why", title: "なぜ必要か" },
  { id: "how", title: "仕組み" },
]

describe("buildLessonToc", () => {
  it("共通のセクションを、ページに並ぶ順で返す", () => {
    const toc = buildLessonToc(sections, { hasShort: false })

    expect(toc.map((item) => item.id)).toEqual([
      "explanation",
      "live-demo",
      "source-code",
      "inside-this-page",
      "related-lessons",
    ])
  })

  it("詳細解説の下に、教材ごとの小見出しを入れる", () => {
    const toc = buildLessonToc(sections, { hasShort: false })
    const explanation = toc.find(
      (item) => item.id === lessonSections.explanation.id,
    )

    expect(explanation?.children).toEqual(sections)
  })

  it("図解ショートがある教材だけ、先頭に図解ショートを入れる", () => {
    const withShort = buildLessonToc(sections, { hasShort: true })
    const withoutShort = buildLessonToc(sections, { hasShort: false })

    expect(withShort[0]).toEqual(lessonSections.short)
    expect(withoutShort.some((item) => item.id === "short")).toBe(false)
  })

  it("小見出しの余計なプロパティは目次に含めない", () => {
    const toc = buildLessonToc(
      [{ id: "a", title: "A", blocks: [] } as { id: string; title: string }],
      { hasShort: false },
    )

    expect(toc[0].children).toEqual([{ id: "a", title: "A" }])
  })
})
