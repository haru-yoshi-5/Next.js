import { describe, expect, it } from "vitest"

import {
  defaultSettings,
  documentAttributes,
  isMotionReduced,
  MAX_READ_LESSONS,
  parseSettings,
  parseStoredSettings,
} from "@/lib/settings/schema"

describe("parseSettings", () => {
  it("正しい値はそのまま使う", () => {
    const settings = {
      motion: "reduce",
      playback: "step",
      speed: "fast",
      codeSize: "lg",
      codeWrap: true,
      trackReading: false,
      readLessons: ["server-components", "streaming"],
    }

    expect(parseSettings(settings)).toEqual(settings)
  })

  it("オブジェクトでなければ初期値を返す", () => {
    for (const raw of [null, undefined, "dark", 1, ["motion"]]) {
      expect(parseSettings(raw)).toEqual(defaultSettings)
    }
  })

  it("許されていない値の項目だけを初期値に戻し、ほかの項目は残す", () => {
    const settings = parseSettings({
      motion: "fast",
      playback: "step",
      speed: 3,
      codeSize: "xl",
      codeWrap: "yes",
      trackReading: false,
    })

    expect(settings).toEqual({
      ...defaultSettings,
      playback: "step",
      trackReading: false,
    })
  })

  it("既読の教材は slug の形の文字列だけを、重複なしで残す", () => {
    const settings = parseSettings({
      readLessons: [
        "app-router",
        "app-router",
        "<script>",
        "",
        42,
        null,
        "a".repeat(65),
        "streaming",
      ],
    })

    expect(settings.readLessons).toEqual(["app-router", "streaming"])
  })

  it("既読の教材は上限の数までしか残さず、新しい記録の方を残す", () => {
    const readLessons = Array.from({ length: 500 }, (_, i) => `lesson-${i}`)
    const parsed = parseSettings({ readLessons }).readLessons

    expect(parsed).toHaveLength(MAX_READ_LESSONS)
    expect(parsed[0]).toBe("lesson-300")
    expect(parsed.at(-1)).toBe("lesson-499")
  })
})

describe("parseStoredSettings", () => {
  it("保存されていなければ初期値を返す", () => {
    expect(parseStoredSettings(null)).toEqual(defaultSettings)
  })

  it("JSON として壊れていれば初期値を返す", () => {
    expect(parseStoredSettings("{motion:")).toEqual(defaultSettings)
  })

  it("保存された JSON を検証して返す", () => {
    expect(parseStoredSettings('{"codeSize":"sm"}')).toEqual({
      ...defaultSettings,
      codeSize: "sm",
    })
  })
})

describe("isMotionReduced", () => {
  it("system のときは OS の設定に従う", () => {
    expect(isMotionReduced("system", true)).toBe(true)
    expect(isMotionReduced("system", false)).toBe(false)
  })

  it("reduce / normal は OS の設定より優先する", () => {
    expect(isMotionReduced("reduce", false)).toBe(true)
    expect(isMotionReduced("normal", true)).toBe(false)
  })
})

describe("documentAttributes", () => {
  it("初期値のときは属性を付けない", () => {
    expect(documentAttributes(defaultSettings)).toEqual({})
  })

  it("見た目に関わる設定だけを属性にする", () => {
    expect(
      documentAttributes({
        ...defaultSettings,
        motion: "normal",
        codeSize: "sm",
        codeWrap: true,
        playback: "step",
      }),
    ).toEqual({ motion: "normal", codeSize: "sm", codeWrap: "on" })
  })
})
