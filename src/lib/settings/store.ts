import {
  defaultSettings,
  documentAttributes,
  parseStoredSettings,
  SETTINGS_STORAGE_KEY,
  MAX_READ_LESSONS,
  type Settings,
} from "@/lib/settings/schema"

/**
 * localStorage に保存した設定を、useSyncExternalStore から読める形で扱う。
 * ブラウザでだけ呼ぶ（サーバーでは getServerSettings の初期値を使う）。
 */

const listeners = new Set<() => void>()

/**
 * 前回読んだ文字列と、その変換結果。同じ文字列なら同じオブジェクトを返す（再レンダーを防ぐ）。
 * localStorage は、保存したときと別のタブから変更が届いたときだけ読み直す（描画のたびには読まない）
 */
let cachedText: string | null | undefined
let cachedSettings: Settings = defaultSettings
let stale = true

/** localStorage に書けなかったときだけ使う、ページを開いている間だけの設定 */
let memorySettings: Settings | null = null

/**
 * 設定を保存できるか。
 * - ok: 保存できる（まだ保存していないときも、読めるなら保存できるとみなす）
 * - unavailable: localStorage を使えない（シークレットウィンドウや、サイトデータのブロックなど）
 * - full: 保存領域がいっぱいで書けなかった
 */
export type StorageStatus = "ok" | "unavailable" | "full"
let storageStatus: StorageStatus | undefined

function readStoredText() {
  try {
    return window.localStorage.getItem(SETTINGS_STORAGE_KEY)
  } catch {
    return null
  }
}

export function getSettings(): Settings {
  if (memorySettings) return memorySettings
  if (stale) {
    stale = false
    const text = readStoredText()
    if (text !== cachedText) {
      cachedText = text
      cachedSettings = parseStoredSettings(text)
    }
  }
  return cachedSettings
}

export function getServerSettings(): Settings {
  return defaultSettings
}

/**
 * 設定を保存できるかを返す。描画中に呼ばれるため、ここでは書き込みを試さない
 * （試しに書くと、ほかのタブに storage イベントが届いてしまう）。
 * 書けるかどうかは、実際に保存したときの結果で更新する
 */
export function getStorageStatus(): StorageStatus {
  if (storageStatus === undefined) {
    try {
      // 使えない環境では、localStorage に触れただけで例外になる
      window.localStorage.getItem(SETTINGS_STORAGE_KEY)
      storageStatus = "ok"
    } catch {
      storageStatus = "unavailable"
    }
  }
  return storageStatus
}

function failureStatus(error: unknown): StorageStatus {
  const quotaExceeded =
    error instanceof DOMException &&
    (error.name === "QuotaExceededError" ||
      error.name === "NS_ERROR_DOM_QUOTA_REACHED")
  return quotaExceeded ? "full" : "unavailable"
}

function emit() {
  for (const listener of listeners) listener()
}

function isSettingsChange(event: StorageEvent) {
  // key が null になるのは、別のタブで localStorage.clear() されたとき
  const changed = event.key === null || event.key === SETTINGS_STORAGE_KEY
  if (changed) {
    // 別のタブで保存できた値を正とし、このタブで保存に失敗したときの一時的な設定は捨てる
    memorySettings = null
    stale = true
    // 別のタブで保存できたなら、このタブの「保存できない」の判定もやり直す
    storageStatus = undefined
  }
  return changed
}

// 別のタブで設定が変わったら、このタブの部品（useSettings の利用者）を描き直す
function handleStorage(event: StorageEvent) {
  if (isSettingsChange(event)) emit()
}

/**
 * 別のタブで設定が変わったら、このタブの <html> の data 属性にも反映する。
 * useSettings を使う部品がないページでも効くよう、root layout の SettingsDocumentSync から1回だけ呼ぶ。
 */
export function syncDocumentWithStorage() {
  const handle = (event: StorageEvent) => {
    if (isSettingsChange(event)) applySettingsToDocument(getSettings())
  }
  // 「戻る」でキャッシュ（bfcache）から復元されたページは、離れていた間の storage イベントを
  // 受け取っていないため、読み直して表示と部品を最新にする
  const handlePageShow = (event: PageTransitionEvent) => {
    if (!event.persisted) return
    // 保存できずにこのページの中だけで持っている設定は、読み直すと消えてしまうため残す
    if (memorySettings) return
    stale = true
    storageStatus = undefined
    applySettingsToDocument(getSettings())
    emit()
  }
  window.addEventListener("storage", handle)
  window.addEventListener("pageshow", handlePageShow)
  return () => {
    window.removeEventListener("storage", handle)
    window.removeEventListener("pageshow", handlePageShow)
  }
}

export function subscribeSettings(listener: () => void) {
  listeners.add(listener)
  if (listeners.size === 1) window.addEventListener("storage", handleStorage)
  return () => {
    listeners.delete(listener)
    if (listeners.size === 0) {
      window.removeEventListener("storage", handleStorage)
    }
  }
}

/** 見た目に関わる設定を <html> の data 属性に当てる（CSS の variant がこれを見る） */
export function applySettingsToDocument(settings: Settings) {
  const { dataset } = document.documentElement
  const attributes = documentAttributes(settings)
  for (const key of ["motion", "codeSize", "codeWrap"] as const) {
    const value = attributes[key]
    if (value === undefined) delete dataset[key]
    else dataset[key] = value
  }
}

/**
 * 保存の直前は必ず localStorage を読み直す。storage イベントを受け取れなかったタブ
 * （「戻る」でキャッシュから復元したページなど）が、古い値で別のタブの変更を上書きしないため
 */
function readLatestSettings() {
  stale = true
  return getSettings()
}

export function updateSettings(patch: Partial<Settings>) {
  const next = { ...readLatestSettings(), ...patch }
  try {
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next))
    memorySettings = null
    stale = true
    // 一度失敗しても、容量が空くなどして保存できるようになったら警告を消す
    storageStatus = "ok"
  } catch (error) {
    // 保存できなくても、開いている間は設定を効かせる
    memorySettings = next
    storageStatus = failureStatus(error)
  }
  applySettingsToDocument(next)
  emit()
}

export function resetSettings() {
  try {
    window.localStorage.removeItem(SETTINGS_STORAGE_KEY)
    memorySettings = null
    stale = true
    storageStatus = "ok"
  } catch (error) {
    memorySettings = defaultSettings
    storageStatus = failureStatus(error)
  }
  applySettingsToDocument(defaultSettings)
  emit()
}

/**
 * 教材を既読として記録する。記録がオフのとき・記録済みのときは何もしない。
 * 上限を超えるときは最初に開いた教材の記録から削り、いま開いた教材は必ず残す。
 * 記録済みの教材を開き直しても並び順は変えない（開くたびに保存し直さないため）
 */
export function markLessonRead(slug: string) {
  const settings = readLatestSettings()
  if (!settings.trackReading || settings.readLessons.includes(slug)) return
  updateSettings({
    readLessons: [...settings.readLessons, slug].slice(-MAX_READ_LESSONS),
  })
}
