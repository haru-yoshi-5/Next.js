import { ChevronDownIcon } from "lucide-react"
import type { ReactNode } from "react"

import { AiTutorPanel } from "@/components/ai/ai-tutor-panel"
import { AiUnavailableNotice } from "@/components/ai/ai-unavailable-notice"
import { Explanation } from "@/components/learning/explanation"
import { InsideThisPage } from "@/components/learning/inside-this-page"
import { LessonHeader } from "@/components/learning/lesson-header"
import { MarkLessonRead } from "@/components/learning/lesson-read-tracker"
import {
  buildLessonToc,
  lessonSections,
} from "@/components/learning/lesson-sections"
import { LessonToc } from "@/components/learning/lesson-toc"
import { LiveDemo } from "@/components/learning/live-demo"
import { RelatedLessons } from "@/components/learning/related-lessons"
import { SourceCode } from "@/components/learning/source-code"
import { getLessonNeighbors } from "@/content/curriculum"
import { readAiConfig } from "@/lib/ai/config"
import type { LessonContent } from "@/types/lesson-content"

interface LessonPageProps {
  lesson: LessonContent
  /** 教材ごとの Live Demo（Process Visualizer を含む） */
  demo: ReactNode
  short?: ReactNode
}

/**
 * すべての教材ページで共通の構成。
 * タイトル → AI に質問する → 説明 → 詳細解説 → Live Demo / Process Visualizer → Source Code → Inside This Page → 関連教材
 * 1280px 以上では右に「このページの内容」を置き、それより狭い画面では本文の先頭に開閉式で置く。
 */
export function LessonPage({ lesson, demo, short }: LessonPageProps) {
  const { current } = getLessonNeighbors(lesson.slug)
  // 教材ページはプリレンダーされるため、AI の設定はビルド時の環境変数で決まる。
  // クライアントへ渡すのは「使えるかどうか」だけで、キーなどの値は渡さない。
  const ai = readAiConfig()
  const toc = buildLessonToc(lesson.sections, { hasShort: Boolean(short) })

  return (
    // 本文の列は最大で広い幅（--container-wide）、目次の列は 13rem。2列をまとめて中央に寄せる
    <div className="grid grid-cols-[minmax(0,var(--container-wide))] justify-center gap-x-10 px-4 py-8 lg:px-8 lg:py-10 xl:grid-cols-[minmax(0,var(--container-wide))_13rem]">
      <article className="flex min-w-0 flex-col gap-14">
        <MarkLessonRead slug={lesson.slug} />
        <div className="flex flex-col gap-4">
          <LessonHeader lesson={lesson} meta={current} />
          <aside
            aria-label="AI に質問する"
            className={
              ai.status === "ready"
                ? "flex flex-col gap-3 rounded-lg border px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                : "rounded-lg border border-dashed px-4 py-3"
            }
          >
            {ai.status === "ready" ? (
              <>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  この教材の内容について、AI に質問できます（AI
                  が生成した解説で、誤りを含むことがあります）。
                </p>
                <AiTutorPanel
                  lessonId={lesson.slug}
                  lessonTitle={lesson.title}
                />
              </>
            ) : (
              <AiUnavailableNotice reason={ai.status} />
            )}
          </aside>
          <details className="group rounded-lg border xl:hidden">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-2 rounded-lg px-4 py-3 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
              このページの内容
              <ChevronDownIcon
                aria-hidden
                className="size-4 text-muted-foreground group-open:rotate-180 motion-safe:transition-transform"
              />
            </summary>
            <nav aria-label="このページの内容" className="px-4 pb-4">
              <LessonToc items={toc} />
            </nav>
          </details>
        </div>
        {short ? <div id={lessonSections.short.id}>{short}</div> : null}
        <Explanation sections={lesson.sections} />
        <LiveDemo
          description={lesson.demo.description}
          steps={lesson.demo.steps}
        >
          {demo}
        </LiveDemo>
        <SourceCode files={lesson.sourceFiles} />
        <InsideThisPage
          files={lesson.inside.files}
          features={lesson.inside.features}
        />
        <RelatedLessons slug={lesson.slug} related={lesson.related} />
      </article>
      {/* 名前のない補足領域（aside）が増えないよう、ただの div で包む。目次の名前は nav が持つ */}
      <div className="hidden xl:block">
        {/* ヘッダー（h-14）の下で止まり、目次が長いときは目次の中だけスクロールする */}
        <nav
          aria-label="このページの内容"
          className="sticky top-24 max-h-[calc(100dvh-7rem)] overflow-y-auto"
        >
          <p className="mb-3 text-sm font-medium">このページの内容</p>
          <LessonToc items={toc} trackActive />
        </nav>
      </div>
    </div>
  )
}
