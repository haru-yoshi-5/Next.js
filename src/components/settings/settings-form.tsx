"use client"

import {
  CheckIcon,
  InfoIcon,
  MonitorIcon,
  TriangleAlertIcon,
} from "lucide-react"
import Link from "next/link"
import { useTheme } from "next-themes"
import {
  type RefObject,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react"

import {
  SegmentedField,
  SettingsSection,
  SwitchField,
  type Option,
} from "@/components/settings/setting-controls"
import { Button } from "@/components/ui/button"
import { useSettings, useStorageStatus } from "@/hooks/use-settings"
import type {
  CodeSize,
  MotionPreference,
  PlaybackMode,
  PlaybackSpeed,
} from "@/lib/settings/schema"
import {
  getStorageStatus,
  resetSettings,
  type StorageStatus,
  updateSettings,
} from "@/lib/settings/store"
import { cn } from "@/lib/utils"

type ThemeChoice = "system" | "light" | "dark"

const sections = [
  { id: "appearance", title: "表示" },
  { id: "motion", title: "動き" },
  { id: "visualizer", title: "Process Visualizer" },
  { id: "source-code", title: "ソースコード" },
  { id: "progress", title: "学習の記録" },
  { id: "reset", title: "初期値に戻す" },
] as const

const themeOptions: {
  value: ThemeChoice
  label: string
  description: string
}[] = [
  {
    value: "system",
    label: "端末に合わせる",
    description: "OS の設定で自動で切り替え",
  },
  { value: "light", label: "ライト", description: "いつも明るい画面" },
  { value: "dark", label: "ダーク", description: "いつも暗い画面" },
]

const motionOptions: Option<MotionPreference>[] = [
  { value: "system", label: "端末に合わせる" },
  { value: "reduce", label: "減らす" },
  { value: "normal", label: "通常" },
]

const playbackOptions: Option<PlaybackMode>[] = [
  { value: "auto", label: "自動で再生する" },
  { value: "step", label: "1手ずつ進める" },
]

const speedOptions: Option<PlaybackSpeed>[] = [
  { value: "slow", label: "ゆっくり" },
  { value: "normal", label: "ふつう" },
  { value: "fast", label: "速い" },
]

const speedHintAuto =
  "画面の動きを目で追いやすい速さを選びます。表示される処理時間は実測値のままです。"
const speedHintStep = "「自動で再生する」を選んだときに使います。"

/** 設定ページの冒頭に出す、保存のされ方の案内 */
const storageMessages: Record<StorageStatus, string> = {
  ok: "設定はこのブラウザの中にだけ保存されます。ほかの端末やブラウザには引き継がれず、サーバーにも送りません。",
  full: "ブラウザの保存領域がいっぱいのため、設定を保存できませんでした。変更は、このページを開いている間だけ有効です。",
  unavailable:
    "このブラウザでは設定を保存できません（サイトデータの保存がブロックされている場合など）。変更は、このページを開いている間だけ有効です。",
}

const codeSizeOptions: Option<CodeSize>[] = [
  { value: "sm", label: "小" },
  { value: "md", label: "標準" },
  { value: "lg", label: "大" },
]

const subscribeNothing = () => () => {}

interface SettingsFormProps {
  /** 公開中の教材。進み具合の分母と、記録の照合に使う */
  lessons: { slug: string; title: string }[]
}

/**
 * 設定ページの本体。設定はこのブラウザの localStorage にだけ保存する。
 * プリレンダーされた HTML ではどの選択肢も選ばず、記録も出さない。
 * ブラウザで動き出したら保存済みの値に切り替わる。
 */
export function SettingsForm({ lessons }: SettingsFormProps) {
  const storedSettings = useSettings()
  const storageStatus = useStorageStatus()
  const storageWritable = storageStatus === "ok"
  const { theme, resolvedTheme, setTheme } = useTheme()
  // テーマも保存済みの設定もブラウザでしか分からないため、動き出すまでは選択状態を出さない
  const mounted = useSyncExternalStore(
    subscribeNothing,
    () => true,
    () => false,
  )
  const settings = mounted ? storedSettings : undefined
  const [message, setMessage] = useState<{ id: number; text: string } | null>(
    null,
  )
  const messageTimer = useRef<number | undefined>(undefined)
  const messageCount = useRef(0)
  // ページを離れたら、お知らせを消すタイマーも止める
  useEffect(() => () => window.clearTimeout(messageTimer.current), [])
  const [confirmingReset, setConfirmingReset] = useState(false)
  const resetButton = useRef<HTMLButtonElement>(null)
  const cancelButton = useRef<HTMLButtonElement>(null)
  const emptyProgress = useRef<HTMLParagraphElement>(null)

  /**
   * 保存したことを知らせる。テーマは next-themes が別のキーに保存するため、
   * この設定の保存状態は当てはまらない（withStorageNote: false で注記を付けない）
   */
  function announce(text: string, withStorageNote = true) {
    // 直前の保存が失敗したかを反映するため、描画時の値ではなくその場で読む
    const suffix =
      !withStorageNote || getStorageStatus() === "ok"
        ? ""
        : "（このページを開いている間だけ有効）"
    // 同じ文言が続いても、毎回読み上げ直すよう key を変える
    messageCount.current += 1
    setMessage({ id: messageCount.current, text: `${text}${suffix}` })
    window.clearTimeout(messageTimer.current)
    messageTimer.current = window.setTimeout(() => setMessage(null), 2400)
  }

  /** リセットの確認欄を閉じ、フォーカスを「初期値に戻す」ボタンへ戻す */
  function closeResetConfirm() {
    setConfirmingReset(false)
    focusAfterRender(resetButton)
  }

  const readCount = lessons.filter((lesson) =>
    storedSettings.readLessons.includes(lesson.slug),
  ).length

  return (
    <div className="grid gap-x-14 lg:grid-cols-[12rem_minmax(0,46rem)]">
      {/* スマホ・タブレット: ヘッダーの下に固定する横並びの項目。PC: 左に固定する目次 */}
      <nav
        aria-label="設定の項目"
        className="sticky top-[calc(3.5rem+1px)] z-10 -mx-4 mb-6 overflow-x-auto border-b bg-background/95 px-4 backdrop-blur supports-backdrop-filter:bg-background/80 lg:top-24 lg:mx-0 lg:mb-0 lg:self-start lg:border-b-0 lg:bg-transparent lg:px-0 lg:backdrop-blur-none"
      >
        <ul className="flex gap-1 whitespace-nowrap lg:flex-col lg:gap-0.5 lg:whitespace-normal">
          {sections.map((section) => (
            <li key={section.id}>
              <a
                href={`#${section.id}`}
                className="block rounded-md px-2.5 py-2.5 text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring lg:py-1.5"
              >
                {section.title}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <div className="min-w-0">
        <p
          className={cn(
            "mb-8 flex gap-2.5 rounded-lg border px-4 py-3 text-sm leading-relaxed",
            storageWritable
              ? "bg-muted/40 text-muted-foreground"
              : "border-client/40 bg-client-muted text-foreground",
          )}
        >
          {storageWritable ? (
            <MonitorIcon aria-hidden className="mt-1 size-4 shrink-0" />
          ) : (
            <TriangleAlertIcon
              aria-hidden
              className="mt-1 size-4 shrink-0 text-client"
            />
          )}
          {storageMessages[storageStatus]}
        </p>

        <SettingsSection
          id="appearance"
          title="表示"
          description="画面の明るさを選びます。"
        >
          {/* テーマが分かるまでは押せないようにする（ハイドレーション前に押しても保存されないため）。
              読み込むたびにちらつかないよう、見た目は薄くしない */}
          <fieldset disabled={!mounted} className="min-w-0">
            <legend className="mb-2.5 text-sm font-medium">テーマ</legend>
            <div className="grid gap-2.5 min-[420px]:grid-cols-3">
              {themeOptions.map((option) => {
                const selected = mounted && theme === option.value
                return (
                  <label key={option.value} className="relative block">
                    <input
                      type="radio"
                      name="theme"
                      value={option.value}
                      checked={selected}
                      onChange={() => {
                        setTheme(option.value)
                        announce(`テーマを「${option.label}」にしました`, false)
                      }}
                      className="peer absolute inset-0 z-10 cursor-pointer opacity-0 disabled:cursor-default"
                    />
                    <span className="flex h-full items-center gap-3 rounded-xl border p-2.5 peer-checked:border-flow peer-checked:shadow-[0_0_0_3px] peer-checked:shadow-flow/20 peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-background peer-[:enabled:not(:checked)]:peer-hover:border-foreground/30 min-[420px]:flex-col min-[420px]:items-stretch">
                      <ThemePreview theme={option.value} />
                      <span className="flex min-w-0 flex-1 items-start justify-between gap-2 px-0.5">
                        <span className="min-w-0">
                          <span className="block text-sm font-medium">
                            {option.label}
                          </span>
                          <span className="block text-xs text-muted-foreground">
                            {option.description}
                          </span>
                        </span>
                        <span
                          aria-hidden
                          className={cn(
                            "mt-0.5 grid size-4 shrink-0 place-items-center rounded-full border",
                            selected
                              ? "border-flow bg-flow text-background"
                              : "border-input",
                          )}
                        >
                          {selected ? (
                            <CheckIcon className="size-3" strokeWidth={3} />
                          ) : null}
                        </span>
                      </span>
                    </span>
                  </label>
                )
              })}
            </div>
            <p className="mt-2.5 min-h-5 text-xs text-muted-foreground">
              {mounted && theme === "system" && resolvedTheme
                ? `いまは端末の設定に合わせて${resolvedTheme === "dark" ? "ダーク" : "ライト"}で表示しています。`
                : null}
            </p>
          </fieldset>
        </SettingsSection>

        <SettingsSection
          id="motion"
          title="動き"
          description="トップページの図の強調や、図解ショートの自動再生などの動きを減らせます。"
        >
          <SegmentedField
            legend="アニメーション"
            name="motion"
            options={motionOptions}
            value={settings?.motion}
            onChange={(value) => {
              updateSettings({ motion: value })
              announce("動きの設定を保存しました")
            }}
            hint="「端末に合わせる」では、OS の「視差効果を減らす」などの設定に従います。動きを減らして止まった図解ショートは、再生ボタンで再開します。"
          />
        </SettingsSection>

        <SettingsSection
          id="visualizer"
          title="Process Visualizer"
          description="Live Demo を操作したあと、裏側の処理をどう再生するかを決めます。"
        >
          <SegmentedField
            legend="再生のしかた"
            name="playback"
            options={playbackOptions}
            value={settings?.playback}
            onChange={(value) => {
              updateSettings({ playback: value })
              announce("再生のしかたを保存しました")
            }}
            hint="「1手ずつ進める」では、最初の1手のあと「次へ」を押すまで次の処理に進みません。"
          />
          <SegmentedField
            legend="自動再生の速さ"
            name="speed"
            options={speedOptions}
            value={settings?.speed}
            // 読み込み中は SegmentedField が押せなくする。ここでは「自動以外」と分かったときだけ薄く見せる
            disabled={settings !== undefined && settings.playback !== "auto"}
            onChange={(value) => {
              updateSettings({ speed: value })
              announce("自動再生の速さを保存しました")
            }}
            hint={
              // 2つの文を同じ場所に重ね、当てはまるほうだけを見せる。高さはいつも長いほうに合うので、
              // 読み込み中（どちらも見せない）から読み込み後に替わっても、下の欄がずれない
              <span className="grid">
                {[
                  { text: speedHintAuto, shown: settings?.playback === "auto" },
                  { text: speedHintStep, shown: settings?.playback === "step" },
                ].map(({ text, shown }) => (
                  <span
                    key={text}
                    className={cn("[grid-area:1/1]", !shown && "invisible")}
                  >
                    {text}
                  </span>
                ))}
              </span>
            }
          />
        </SettingsSection>

        <SettingsSection
          id="source-code"
          title="ソースコード"
          description="教材ページの Source Code 欄の表示を調整します。"
        >
          <div className="flex flex-col gap-3">
            <SegmentedField
              legend="文字の大きさ"
              name="codeSize"
              options={codeSizeOptions}
              value={settings?.codeSize}
              onChange={(value) => {
                updateSettings({ codeSize: value })
                announce("文字の大きさを保存しました")
              }}
            />
            <CodePreview />
          </div>
          <SwitchField
            id="code-wrap"
            label="長い行を折り返す"
            description="オフにすると、長い行は横にスクロールして読みます。"
            checked={settings?.codeWrap}
            onChange={(checked) => {
              updateSettings({ codeWrap: checked })
              announce(
                checked ? "長い行を折り返します" : "長い行を折り返しません",
              )
            }}
          />
        </SettingsSection>

        <SettingsSection
          id="progress"
          title="学習の記録"
          description="開いた教材を記録して、教材一覧とトップページの教材に「読んだ」の印を付けます。"
        >
          <SwitchField
            id="track-reading"
            label="読んだ教材を記録する"
            description="記録はこのブラウザにだけ残ります。"
            checked={settings?.trackReading}
            onChange={(checked) => {
              updateSettings({ trackReading: checked })
              announce(
                checked ? "記録をオンにしました" : "記録をオフにしました",
              )
            }}
          />
          {/* 記録はブラウザでしか分からないため、動き出すまでは何も出さない（高さだけ確保する） */}
          {settings === undefined ? (
            <div aria-hidden className="h-[5.5rem]" />
          ) : /* 公開中の教材と一致しない古い記録だけが残っていても、消せるようにする */
          settings.readLessons.length === 0 ? (
            <p
              ref={emptyProgress}
              // 「記録だけを消す」で置き換わったとき、フォーカスの行き先にする
              tabIndex={-1}
              className="rounded-lg border border-dashed px-4 py-4 text-sm leading-relaxed text-muted-foreground outline-none"
            >
              {settings.trackReading ? (
                <>
                  まだ読んだ教材はありません。
                  <Link
                    href="/learn"
                    className="text-foreground underline underline-offset-4 hover:text-flow"
                  >
                    教材一覧
                  </Link>
                  から教材を開くと、ここに進み具合が表示されます。
                </>
              ) : (
                "記録はオフです。オンにすると、開いた教材がここに表示されます。"
              )}
            </p>
          ) : (
            <div className="flex flex-col gap-3">
              <div className="flex flex-col gap-2">
                <progress
                  value={readCount}
                  max={lessons.length}
                  aria-label="読んだ教材の数"
                  className="h-2 w-full appearance-none overflow-hidden rounded-full bg-muted [&::-moz-progress-bar]:bg-foreground [&::-webkit-progress-bar]:bg-muted [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-foreground"
                />
                <p className="text-sm text-muted-foreground">
                  <span className="font-mono text-foreground tabular-nums">
                    {readCount} / {lessons.length}
                  </span>{" "}
                  教材を読みました
                  {settings.trackReading
                    ? null
                    : "（記録はオフです。新しく開いた教材は記録しません）"}
                </p>
              </div>
              <div>
                <Button
                  variant="outline"
                  onClick={() => {
                    updateSettings({ readLessons: [] })
                    announce("学習の記録を消しました")
                    // このボタンは消えるため、置き換わった案内へフォーカスを移す
                    focusAfterRender(emptyProgress)
                  }}
                >
                  記録だけを消す
                </Button>
              </div>
            </div>
          )}
        </SettingsSection>

        <SettingsSection
          id="reset"
          title="初期値に戻す"
          description="このページの設定と学習の記録を、すべて最初の状態に戻します。"
        >
          <div className="rounded-xl border border-destructive/30 p-4">
            <h3 className="text-sm font-medium">
              すべての設定と記録をリセットする
            </h3>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
              テーマ、動き、再生、ソースコードの設定は初期値に戻り、読んだ教材の記録は消えます。元に戻せません。
            </p>
            {confirmingReset ? (
              <div
                id="reset-confirm"
                role="group"
                aria-labelledby="reset-confirm-question"
                className="mt-4 rounded-lg bg-destructive/10 p-3"
                // Esc キーでも「やめる」と同じく閉じる
                onKeyDown={(event) => {
                  if (event.key !== "Escape") return
                  event.preventDefault()
                  closeResetConfirm()
                }}
              >
                <p id="reset-confirm-question" className="mb-3 text-sm">
                  本当にすべて初期値に戻しますか？
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="destructive-solid"
                    onClick={() => {
                      resetSettings()
                      setTheme("system")
                      announce("初期値に戻しました")
                      closeResetConfirm()
                    }}
                  >
                    初期値に戻す
                  </Button>
                  <Button
                    ref={cancelButton}
                    variant="outline"
                    onClick={closeResetConfirm}
                  >
                    やめる
                  </Button>
                </div>
              </div>
            ) : null}
            <Button
              ref={resetButton}
              variant="destructive"
              className={cn("mt-4", confirmingReset && "hidden")}
              aria-expanded={confirmingReset}
              // 確認欄は開いている間だけ描画するため、そのときだけ関連付ける
              aria-controls={confirmingReset ? "reset-confirm" : undefined}
              onClick={() => {
                setConfirmingReset(true)
                // 誤って消さないよう、フォーカスは安全な「やめる」に移す
                focusAfterRender(cancelButton)
              }}
            >
              初期値に戻す
            </Button>
          </div>
        </SettingsSection>
      </div>

      {/* 保存の知らせ。スクリーンリーダーにも読み上げる */}
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex justify-center px-4"
      >
        {message ? (
          <p
            key={message.id}
            className="flex max-w-full items-center gap-2 rounded-lg bg-foreground px-3.5 py-2 text-sm text-background shadow-lg motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2"
          >
            <InfoIcon aria-hidden className="size-4 shrink-0" />
            {message.text}
          </p>
        ) : null}
      </div>
    </div>
  )
}

/** 表示が切り替わった後（次の描画）でフォーカスを移す */
function focusAfterRender(target: RefObject<HTMLElement | null>) {
  window.requestAnimationFrame(() => target.current?.focus())
}

/** テーマの見本。実際の色ではなく、明るさの違いを示す図（どのテーマでも同じ見た目にする） */
function ThemePreview({ theme }: { theme: ThemeChoice }) {
  return (
    <span
      aria-hidden
      className="relative block aspect-[16/10] w-24 shrink-0 overflow-hidden rounded-md border min-[420px]:w-full"
    >
      <PreviewScreen tone="light" />
      {theme !== "light" ? (
        <PreviewScreen
          tone="dark"
          className={
            theme === "system"
              ? "[clip-path:polygon(100%_0,100%_100%,0_100%)]"
              : undefined
          }
        />
      ) : null}
    </span>
  )
}

function PreviewScreen({
  tone,
  className,
}: {
  tone: "light" | "dark"
  className?: string
}) {
  const dark = tone === "dark"
  return (
    <span
      className={cn(
        "absolute inset-0 flex flex-col gap-[8%] px-[9%] py-[10%]",
        dark ? "bg-neutral-950" : "bg-white",
        className,
      )}
    >
      <span
        className={cn(
          "h-[9%] w-1/2 rounded-sm",
          dark ? "bg-neutral-200" : "bg-neutral-800",
        )}
      />
      <span
        className={cn(
          "h-[6%] w-4/5 rounded-sm",
          dark ? "bg-neutral-700" : "bg-neutral-300",
        )}
      />
      <span className="grid flex-1 grid-cols-2 gap-[8%]">
        <span
          className={cn(
            "rounded-sm border",
            dark
              ? "border-teal-400/70 bg-teal-400/15"
              : "border-teal-700/60 bg-teal-50",
          )}
        />
        <span
          className={cn(
            "rounded-sm border",
            dark
              ? "border-amber-400/70 bg-amber-400/15"
              : "border-amber-600/60 bg-amber-50",
          )}
        />
      </span>
    </span>
  )
}

/** 文字の大きさと折り返しの見本。Source Code 欄と同じ CSS 変数・variant を使う */
function CodePreview() {
  return (
    <figure className="overflow-hidden rounded-lg border">
      <figcaption className="border-b bg-muted/40 px-4 py-2 font-mono text-xs text-muted-foreground">
        見本: app/learn/server-actions/actions.ts
      </figcaption>
      <pre
        // 折り返さないときは横にスクロールするため、Source Code 欄と同じくキーボードで操作できるようにする
        tabIndex={0}
        aria-label="ソースコードの見本"
        className="overflow-x-auto bg-code px-4 py-3 font-mono text-(length:--code-font-size) leading-[1.875] outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset code-wrap:wrap-anywhere code-wrap:whitespace-pre-wrap"
      >
        <code>{`"use server"

export async function addTodo(formData: FormData) {
  // 入力はサーバーでも必ず確かめる。ブラウザ側の確認は省略できるため
  const title = String(formData.get("title") ?? "").trim()
}`}</code>
      </pre>
    </figure>
  )
}
