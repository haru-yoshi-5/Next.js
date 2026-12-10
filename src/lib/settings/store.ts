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

/** 前回読んだ文字列と、その変換結果。同じ文字列なら同じオブジェクトを返す（再レンダーを防ぐ） */
let cachedText: string | null | undefined
let cachedSettings: Settings = defaultSettings

/** localStorage に書けなかったときだけ使う、ページを開いている間だけの設定 */
let memorySettings: Settings | null = null
let storageWritable: boolean | undefined

function readStoredText() {
  try {
    return window.localStorage.getItem(SETTINGS_STORAGE_KEY)
  } catch {
    return null
  }
}

export function getSettings(): Settings {
  if (memorySettings) return memorySettings
  const text = readStoredText()
  if (text !== cachedText) {
    cachedText = text
    cachedSettings = parseStoredSettings(text)
  }
  return cachedSettings
}

export function getServerSettings(): Settings {
  return defaultSettings
}

/** シークレットウィンドウなどで、設定を保存できない環境かを調べる（1回だけ） */
export function isStorageWritable(): boolean {
  if (storageWritable === undefined) {
    try {
      const probeKey = `${SETTINGS_STORAGE_KEY}:probe`
      window.localStorage.setItem(probeKey, "1")
      window.localStorage.removeItem(probeKey)
      storageWritable = true
    } catch {
      storageWritable = false
    }
  }
  return storageWritable
}

function emit() {
  for (const listener of listeners) listener()
}

function isSettingsChange(event: StorageEvent) {
  // key が null になるのは、別のタブで localStorage.clear() されたとき
  const changed = event.key === null || event.key === SETTINGS_STORAGE_KEY
  // 別のタブで保存できた値を正とし、このタブで保存に失敗したときの一時的な設定は捨てる
  if (changed) memorySettings = null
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
  window.addEventListener("storage", handle)
  return () => window.removeEventListener("storage", handle)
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

export function updateSettings(patch: Partial<Settings>) {
  const next = { ...getSettings(), ...patch }
  try {
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next))
    memorySettings = null
    // 一度失敗しても、容量が空くなどして保存できるようになったら警告を消す
    storageWritable = true
  } catch {
    // 保存できなくても、開いている間は設定を効かせる
    memorySettings = next
    storageWritable = false
  }
  applySettingsToDocument(next)
  emit()
}

export function resetSettings() {
  try {
    window.localStorage.removeItem(SETTINGS_STORAGE_KEY)
    memorySettings = null
    storageWritable = true
  } catch {
    memorySettings = defaultSettings
    storageWritable = false
  }
  applySettingsToDocument(defaultSettings)
  emit()
}

/**
 * 教材を既読として記録する。記録がオフのとき・記録済みのときは何もしない。
 * 上限を超えるときは古い記録から削り、いま開いた教材は必ず残す
 */
export function markLessonRead(slug: string) {
  const settings = getSettings()
  if (!settings.trackReading || settings.readLessons.includes(slug)) return
  updateSettings({
    readLessons: [...settings.readLessons, slug].slice(-MAX_READ_LESSONS),
  })
}
