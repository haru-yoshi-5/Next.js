import { describe, expect, it } from "vitest"

import { settingsInitScript } from "@/lib/settings/init-script"
import {
  documentAttributes,
  parseStoredSettings,
  SETTINGS_STORAGE_KEY,
} from "@/lib/settings/schema"

/** 描画前のスクリプトを、localStorage と document の代わりを渡して実行する */
function runInitScript(stored: string | null, options = { throws: false }) {
  const dataset: Record<string, string> = {}
  const localStorage = {
    getItem(key: string) {
      if (options.throws) throw new Error("SecurityError")
      return key === SETTINGS_STORAGE_KEY ? stored : null
    },
  }
  const document = { documentElement: { dataset } }
  new Function("localStorage", "document", settingsInitScript)(
    localStorage,
    document,
  )
  return dataset
}

describe("settingsInitScript", () => {
  it.each([
    ["保存されていない", null],
    ["初期値と同じ", JSON.stringify({ motion: "system", codeSize: "md" })],
    ["動きを減らす", JSON.stringify({ motion: "reduce" })],
    ["動きを減らさない", JSON.stringify({ motion: "normal" })],
    [
      "文字を大きく・折り返す",
      JSON.stringify({ codeSize: "lg", codeWrap: true }),
    ],
    ["文字を小さく", JSON.stringify({ codeSize: "sm" })],
    [
      "許されていない値",
      JSON.stringify({ motion: "fast", codeSize: "xl", codeWrap: "on" }),
    ],
    ["JSON として壊れている", "{motion:"],
    ["オブジェクトでない", JSON.stringify("reduce")],
  ])("%s場合、ストアと同じ属性を当てる", (_, stored) => {
    expect(runInitScript(stored)).toEqual(
      documentAttributes(parseStoredSettings(stored)),
    )
  })

  it("localStorage を読めない環境でも例外を出さない", () => {
    expect(runInitScript(null, { throws: true })).toEqual({})
  })
})
