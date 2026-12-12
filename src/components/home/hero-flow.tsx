import { ArrowDownIcon } from "lucide-react"
import type { CSSProperties } from "react"

import { HeroFlowPauseToggle } from "@/components/home/hero-flow-pause-toggle"
import { RuntimeBadge } from "@/components/visualizer/runtime-badge"
import type { Runtime } from "@/types/lesson"

interface HeroFlowNode {
  label: string
  runtime: Runtime
  note: string
  /** 次のノードへ向かう矢印のラベル */
  edge?: string
}

const nodes: HeroFlowNode[] = [
  {
    label: "Browser",
    runtime: "client",
    note: "ページをリクエスト",
    edge: "HTTP Request",
  },
  {
    label: "Next.js Server",
    runtime: "server",
    note: "ルートに対応する page.tsx を特定",
    edge: "render",
  },
  {
    label: "Server Component",
    runtime: "server",
    note: "データを取得して UI を生成",
    edge: "HTML + RSC Payload",
  },
  { label: "Browser", runtime: "client", note: "受け取った結果を表示" },
]

/**
 * トップページの簡易フロー図。強調表示は CSS アニメーションだけで描画し、
 * JavaScript は一時停止ボタン（HeroFlowPauseToggle）にだけ使う。
 * 設定ページの「動き」で減らすを選んだとき、または「端末に合わせる」で OS の
 * prefers-reduced-motion が有効なときはアニメーションしない（motion-safe variant で判定）。
 */
export function HeroFlow() {
  return (
    <figure className="group/flow rounded-xl border bg-card p-5">
      <figcaption className="mb-4 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs text-muted-foreground">
        <span className="font-mono" translate="no">
          process visualizer
        </span>
        <span>ページ表示の流れ（簡略図）</span>
      </figcaption>
      <ol className="flex flex-col">
        {nodes.map((node, index) => (
          <li key={`${node.label}-${index}`} className="flex flex-col">
            <div className="relative isolate flex items-center justify-between gap-3 rounded-lg border px-3 py-2.5">
              {/* 強調用の層。不透明度だけを動かし、ずらし時間は --flow-i で渡す */}
              <span
                aria-hidden
                className="pointer-events-none absolute -inset-px -z-10 rounded-lg border border-flow bg-flow-muted opacity-0 group-has-[[data-paused]]/flow:[animation-play-state:paused] motion-safe:animate-flow-step"
                style={{ "--flow-i": index } as CSSProperties}
              />
              <div className="min-w-0">
                <p className="text-sm font-medium" translate="no">
                  {node.label}
                </p>
                <p className="text-xs text-muted-foreground">{node.note}</p>
              </div>
              <RuntimeBadge runtime={node.runtime} />
            </div>
            {node.edge ? (
              <div
                className="flex items-center gap-2 py-1.5 pl-4 text-xs text-muted-foreground"
                translate="no"
              >
                <ArrowDownIcon aria-hidden className="size-3.5" />
                <span className="font-mono">{node.edge}</span>
              </div>
            ) : null}
          </li>
        ))}
      </ol>
      {/* 動きを減らす設定ではアニメーションがないため、余白ごと隠す */}
      <div className="mt-3 flex justify-end motion-reduce:hidden">
        <HeroFlowPauseToggle />
      </div>
    </figure>
  )
}
