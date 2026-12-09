import { useSyncExternalStore } from "react"

import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion"
import { isMotionReduced } from "@/lib/settings/schema"
import {
  getServerSettings,
  getSettings,
  isStorageWritable,
  subscribeSettings,
} from "@/lib/settings/store"

/**
 * ブラウザに保存した設定を購読する。サーバーと、ハイドレーションの間は初期値を返す。
 * 別のタブで設定を変えたときも反映される。
 */
export function useSettings() {
  return useSyncExternalStore(subscribeSettings, getSettings, getServerSettings)
}

/** 設定を保存できる環境か。サーバーでは保存できるとみなす */
export function useStorageWritable() {
  return useSyncExternalStore(subscribeSettings, isStorageWritable, () => true)
}

/** 設定ページの「動き」と OS の設定から、動きを減らすかを返す */
export function useReducedMotion() {
  const { motion } = useSettings()
  const osPrefersReduced = usePrefersReducedMotion()
  return isMotionReduced(motion, osPrefersReduced)
}
