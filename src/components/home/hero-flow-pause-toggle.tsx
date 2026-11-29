"use client"

import { PauseIcon, PlayIcon } from "lucide-react"
import { useState } from "react"

import { Button } from "@/components/ui/button"

/**
 * トップページのフロー図のアニメーションを止める / 再開するボタン。
 * 止めている間は data-paused を付け、親の figure（group/flow）が CSS でアニメーションを止める。
 * 動きを減らす設定ではアニメーション自体がないため、HeroFlow 側で置き場所ごと隠す。
 * 文言の長さが変わっても左端が動かないよう、長いほうの文言に合わせた最小幅を付ける
 * （和文12文字 + アイコン + 余白 ≒ 15.3em。文言を変えたら幅も見直す）。
 */
export function HeroFlowPauseToggle() {
  const [paused, setPaused] = useState(false)
  const [Icon, label] = paused
    ? [PlayIcon, "アニメーションを再生"]
    : [PauseIcon, "アニメーションを一時停止"]

  return (
    <Button
      variant="ghost"
      size="sm"
      className="min-w-[16em]"
      data-paused={paused ? "" : undefined}
      onClick={() => setPaused((value) => !value)}
    >
      <Icon aria-hidden />
      {label}
    </Button>
  )
}
