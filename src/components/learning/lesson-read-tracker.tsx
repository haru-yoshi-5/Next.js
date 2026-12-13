"use client"

import { CheckIcon } from "lucide-react"
import { useEffect } from "react"

import { useSettings } from "@/hooks/use-settings"
import { markLessonRead } from "@/lib/settings/store"

/**
 * 教材ページを開いたことを、このブラウザの中にだけ記録する。何も描画しない。
 * 教材ページはプリレンダーされるため、記録はブラウザで動き出してから行う。
 */
export function MarkLessonRead({ slug }: { slug: string }) {
  // localStorage（外部の保存先）との同期なので Effect を使う
  useEffect(() => {
    markLessonRead(slug)
  }, [slug])
  return null
}

/** 読んだ教材に付ける印。記録がなければ何も表示しない（サーバーでは常に何も出さない） */
export function ReadMark({ slug }: { slug: string }) {
  const { readLessons } = useSettings()
  if (!readLessons.includes(slug)) return null
  return (
    <span className="inline-flex shrink-0 items-center gap-1 text-xs font-normal text-muted-foreground">
      <CheckIcon aria-hidden className="size-3.5 text-server" />
      読んだ
    </span>
  )
}
