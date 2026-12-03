"use client"

import { useEffect, useState } from "react"

import type { LessonTocItem } from "@/components/learning/lesson-sections"
import { cn } from "@/lib/utils"

interface LessonTocProps {
  items: LessonTocItem[]
  /** スクロールに合わせて、読んでいる項目を強調する */
  trackActive?: boolean
}

/**
 * 教材ページの「このページの内容」。
 * リンクはサーバーで HTML として出るため、JavaScript がなくても移動できる。
 * JavaScript は、読んでいる項目の強調だけに使う。
 */
export function LessonToc({ items, trackActive = false }: LessonTocProps) {
  const activeId = useActiveSection(
    items.flatMap((item) => [
      item.id,
      ...(item.children ?? []).map((c) => c.id),
    ]),
    trackActive,
  )

  return (
    <ul className="flex flex-col text-sm">
      {items.map((item) => (
        <li key={item.id}>
          <TocLink id={item.id} active={activeId === item.id}>
            {item.title}
          </TocLink>
          {item.children && item.children.length > 0 ? (
            <ul className="flex flex-col">
              {item.children.map((child) => (
                <li key={child.id}>
                  <TocLink id={child.id} active={activeId === child.id} nested>
                    {child.title}
                  </TocLink>
                </li>
              ))}
            </ul>
          ) : null}
        </li>
      ))}
    </ul>
  )
}

function TocLink({
  id,
  active,
  nested = false,
  children,
}: {
  id: string
  active: boolean
  nested?: boolean
  children: string
}) {
  return (
    <a
      href={`#${id}`}
      aria-current={active ? "location" : undefined}
      className={cn(
        // 左の線は項目ごとに引き、読んでいる項目だけ flow 色にする
        "block border-l-2 py-1.5 leading-snug text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring",
        nested ? "pl-6" : "pl-3",
        active ? "border-flow font-medium text-foreground" : "border-border",
      )}
    >
      {children}
    </a>
  )
}

/**
 * 画面の上から4分の1の線を越えた、最後の見出しの id を返す。
 * いちばん下までスクロールしたときは、最後の見出しの id を返す
 */
function useActiveSection(ids: string[], enabled: boolean) {
  const [activeId, setActiveId] = useState<string | null>(null)
  // 配列は描画のたびに作り直されるため、文字列にして変化を判定する
  const idsKey = ids.join(" ")

  useEffect(() => {
    if (!enabled) return
    const targets = idsKey
      .split(" ")
      .map((id) => document.getElementById(id))
      .filter((element): element is HTMLElement => element !== null)
    if (targets.length === 0) return

    const update = () => {
      // 最後のセクションが短いと見出しが線まで届かないため、いちばん下まで来たら最後の項目にする
      const atBottom =
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 2
      if (atBottom) {
        setActiveId(targets[targets.length - 1].id)
        return
      }
      const line = window.innerHeight / 4
      let current = targets[0].id
      for (const target of targets) {
        if (target.getBoundingClientRect().top > line) break
        current = target.id
      }
      setActiveId(current)
    }

    // スクロールのたびではなく、描画の1コマに1回だけ計算し直す
    let frame = 0
    const schedule = () => {
      if (frame) return
      frame = requestAnimationFrame(() => {
        frame = 0
        update()
      })
    }
    schedule()
    window.addEventListener("scroll", schedule, { passive: true })
    window.addEventListener("resize", schedule)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener("scroll", schedule)
      window.removeEventListener("resize", schedule)
    }
  }, [idsKey, enabled])

  return activeId
}
