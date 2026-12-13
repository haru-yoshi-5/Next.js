/**
 * ブラウザの localStorage にだけ保存する個人設定の形と、その検証。
 * サーバーには送らず、cookie も使わない（教材ページをビルド時の生成のままにするため）。
 * テーマは next-themes が別のキー（"theme"）で保存するため、ここには含めない。
 */

export const SETTINGS_STORAGE_KEY = "nextscope:settings"

export const motionPreferences = ["system", "reduce", "normal"] as const
export type MotionPreference = (typeof motionPreferences)[number]

export const playbackModes = ["auto", "step"] as const
export type PlaybackMode = (typeof playbackModes)[number]

export const playbackSpeeds = ["slow", "normal", "fast"] as const
export type PlaybackSpeed = (typeof playbackSpeeds)[number]

export const codeSizes = ["sm", "md", "lg"] as const
export type CodeSize = (typeof codeSizes)[number]

export interface Settings {
  /** 動き。system は OS の prefers-reduced-motion に従う */
  motion: MotionPreference
  /** Process Visualizer を自動で進めるか、「次へ」で1手ずつ進めるか */
  playback: PlaybackMode
  /** 自動再生のときの、1手ごとの間隔 */
  speed: PlaybackSpeed
  /** Source Code 欄の文字の大きさ */
  codeSize: CodeSize
  /** Source Code 欄の長い行を折り返すか */
  codeWrap: boolean
  /** 開いた教材を記録するか */
  trackReading: boolean
  /** 開いたことのある教材の slug */
  readLessons: readonly string[]
}

/** 初期値は、設定ページを作る前の動作と同じにする */
export const defaultSettings: Settings = {
  motion: "system",
  playback: "auto",
  speed: "normal",
  codeSize: "md",
  codeWrap: false,
  trackReading: true,
  readLessons: [],
}

/** 自動再生の速さごとの、1手の間隔（ミリ秒）。normal は以前の固定値と同じ */
export const playbackIntervalMs: Record<PlaybackSpeed, number> = {
  slow: 1000,
  normal: 650,
  fast: 350,
}

/** 記録する教材の数の上限。壊れた値や想定外に大きな値で保存先を埋めないため */
export const MAX_READ_LESSONS = 200
const SLUG_PATTERN = /^[a-z0-9-]{1,64}$/

function pick<T extends string>(
  options: readonly T[],
  value: unknown,
  fallback: T,
): T {
  return options.includes(value as T) ? (value as T) : fallback
}

function pickBoolean(value: unknown, fallback: boolean) {
  return typeof value === "boolean" ? value : fallback
}

/**
 * 保存されていた値を信用せず、許された値だけを取り出す。
 * 項目ごとに検証するため、1つが壊れていてもほかの設定は残る。
 */
export function parseSettings(raw: unknown): Settings {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    return defaultSettings
  }
  const value = raw as Record<string, unknown>
  const readLessons = Array.isArray(value.readLessons)
    ? [
        ...new Set(
          value.readLessons.filter(
            (slug): slug is string =>
              typeof slug === "string" && SLUG_PATTERN.test(slug),
          ),
        ),
        // 記録は初めて開いた順に並ぶため、上限を超えたら後から開いた方を残す
      ].slice(-MAX_READ_LESSONS)
    : defaultSettings.readLessons

  return {
    motion: pick(motionPreferences, value.motion, defaultSettings.motion),
    playback: pick(playbackModes, value.playback, defaultSettings.playback),
    speed: pick(playbackSpeeds, value.speed, defaultSettings.speed),
    codeSize: pick(codeSizes, value.codeSize, defaultSettings.codeSize),
    codeWrap: pickBoolean(value.codeWrap, defaultSettings.codeWrap),
    trackReading: pickBoolean(value.trackReading, defaultSettings.trackReading),
    readLessons,
  }
}

/** localStorage から読んだ文字列を設定に変換する。JSON として壊れていれば初期値 */
export function parseStoredSettings(text: string | null): Settings {
  if (text === null) return defaultSettings
  try {
    return parseSettings(JSON.parse(text))
  } catch {
    return defaultSettings
  }
}

/** 設定と OS の設定から、動きを減らすかを決める */
export function isMotionReduced(
  motion: MotionPreference,
  osPrefersReduced: boolean,
) {
  return motion === "reduce" || (motion === "system" && osPrefersReduced)
}

export interface DocumentAttributes {
  motion?: "reduce" | "normal"
  codeSize?: "sm" | "lg"
  codeWrap?: "on"
}

/**
 * 見た目に関わる設定を、<html> の data 属性（data-motion など）に変換する。
 * 初期値のときは属性を付けない。描画前のスクリプト（init-script.ts）も同じ結果になるよう揃える。
 */
export function documentAttributes(settings: Settings): DocumentAttributes {
  const attributes: DocumentAttributes = {}
  if (settings.motion !== "system") attributes.motion = settings.motion
  if (settings.codeSize !== "md") attributes.codeSize = settings.codeSize
  if (settings.codeWrap) attributes.codeWrap = "on"
  return attributes
}
