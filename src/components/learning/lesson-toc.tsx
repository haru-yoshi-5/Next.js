"use client"

import {
  type MouseEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react"

import type { LessonTocItem } from "@/components/learning/lesson-sections"
import { cn } from "@/lib/utils"

interface LessonTocProps {
  items: LessonTocItem[]
  /** スクロールに合わせて、読んでいる項目を強調する（目次が見えている幅のときだけ動く） */
  trackActive?: boolean
}

/**
 * 教材ページの「このページの内容」。
 * リンクはサーバーで HTML として出るため、JavaScript がなくても移動できる。
 * JavaScript は、読んでいる項目の強調だけに使う。
 */
export function LessonToc({ items, trackActive = false }: LessonTocProps) {
  // 右の目次は xl（80rem = 1280px）以上でだけ見える。見えない幅では計算しない
  const isWide = useMediaQuery("(min-width: 80rem)")
  const [activeId, pin] = useActiveSection(
    items.flatMap((item) => [
      item.id,
      ...(item.children ?? []).map((c) => c.id),
    ]),
    trackActive && isWide,
  )
  const onSelect = trackActive ? pin : undefined

  return (
    <ul className="flex flex-col text-sm">
      {items.map((item) => (
        <li key={item.id}>
          <TocLink
            id={item.id}
            active={activeId === item.id}
            onSelect={onSelect}
          >
            {item.title}
          </TocLink>
          {item.children && item.children.length > 0 ? (
            <ul className="flex flex-col">
              {item.children.map((child) => (
                <li key={child.id}>
                  <TocLink
                    id={child.id}
                    active={activeId === child.id}
                    onSelect={onSelect}
                    nested
                  >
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
  onSelect,
  children,
}: {
  id: string
  active: boolean
  nested?: boolean
  onSelect?: (id: string) => void
  children: string
}) {
  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    // 新しいタブで開くクリックでは、このページは移動しないため強調を変えない
    if (
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return
    }
    onSelect?.(id)
  }

  return (
    <a
      href={`#${id}`}
      aria-current={active ? "location" : undefined}
      onClick={onSelect ? handleClick : undefined}
      className={cn(
        // 左の線は項目ごとに引き、読んでいる項目だけ flow 色にする
        // フォーカスの枠は内側に描く（目次の overflow-y-auto で外側にはみ出す部分が切れるため）
        "block border-l-2 py-1.5 leading-snug text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset",
        nested ? "pl-6" : "pl-3",
        active ? "border-flow font-medium text-foreground" : "border-border",
      )}
    >
      {children}
    </a>
  )
}

function useMediaQuery(query: string) {
  // 描画のたびに登録し直さないよう、query が変わったときだけ関数を作り直す
  const subscribe = useCallback(
    (onChange: () => void) => {
      const list = window.matchMedia(query)
      list.addEventListener("change", onChange)
      return () => list.removeEventListener("change", onChange)
    },
    [query],
  )
  const getSnapshot = useCallback(
    () => window.matchMedia(query).matches,
    [query],
  )
  // サーバーでは幅が分からないため、計算しない側にしておく
  return useSyncExternalStore(subscribe, getSnapshot, () => false)
}

/**
 * 画面の上から4分の1の線を越えた、最後の見出しの id を返す。
 * いちばん下までスクロールしたときは、最後の見出しの id を返す。
 * 目次から選んだ項目は、飛んだ先の位置からスクロールが動くまでそのまま強調する
 * （最後の方の短いセクションを選ぶと、ページの下端に着いて別の項目になってしまうため）。
 * スクロールの方法（ホイール・スクロールバー・戻るボタンなど）は問わず、位置が動いたら固定を外す。
 */
function useActiveSection(ids: string[], enabled: boolean) {
  const [activeId, setActiveId] = useState<string | null>(null)
  // y は飛んだ直後のスクロール位置。飛ぶ前（まだ測っていない間）は null
  const pinnedRef = useRef<{ id: string; y: number | null } | null>(null)
  // 配列は描画のたびに作り直されるため、文字列にして変化を判定する
  const idsKey = ids.join(" ")

  useEffect(() => {
    if (!enabled) return
    const ids = idsKey.split(" ")

    const update = () => {
      const pinned = pinnedRef.current
      if (pinned) {
        if (pinned.y === null || Math.abs(window.scrollY - pinned.y) < 2) {
          setActiveId(pinned.id)
          return
        }
        pinnedRef.current = null
      }
      // 後から表示される見出しにも対応するため、毎回探し直す
      const targets = ids
        .map((id) => document.getElementById(id))
        .filter((element): element is HTMLElement => element !== null)
      if (targets.length === 0) return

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
      // 目次が見えない幅になったら、選んだ項目の固定も外す
      pinnedRef.current = null
    }
  }, [idsKey, enabled])

  const pin = (id: string) => {
    const pinned = { id, y: null as number | null }
    pinnedRef.current = pinned
    setActiveId(id)
    // リンクの移動はクリックの処理のあとに起きるため、次の描画で飛んだ先の位置を記録する
    requestAnimationFrame(() => {
      if (pinnedRef.current === pinned) pinned.y = window.scrollY
    })
  }

  return [activeId, pin] as const
}
