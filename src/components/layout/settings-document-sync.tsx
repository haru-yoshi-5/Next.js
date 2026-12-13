"use client"

import { useEffect } from "react"

import { syncDocumentWithStorage } from "@/lib/settings/store"

/**
 * 別のタブで設定（動き・文字の大きさ・折り返し）を変えたとき、このタブの <html> にも当て直す。
 * 設定を読む部品がないページでも効くよう、root layout に1つだけ置く。何も描画しない。
 */
export function SettingsDocumentSync() {
  // ブラウザの storage イベント（外部システム）との同期なので Effect を使う
  useEffect(() => syncDocumentWithStorage(), [])
  return null
}
