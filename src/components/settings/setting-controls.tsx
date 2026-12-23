import type { ReactNode } from "react"

import { cn } from "@/lib/utils"

export interface Option<T extends string> {
  value: T
  label: string
}

interface SegmentedFieldProps<T extends string> {
  legend: string
  name: string
  options: readonly Option<T>[]
  /** ハイドレーション前など、まだ値が分からないときは undefined（どれも選ばない） */
  value: T | undefined
  onChange: (value: T) => void
  disabled?: boolean
  hint?: ReactNode
}

/** 3つ前後の選択肢から1つを選ぶ欄。中身は通常のラジオボタン */
export function SegmentedField<T extends string>({
  legend,
  name,
  options,
  value,
  onChange,
  disabled = false,
  hint,
}: SegmentedFieldProps<T>) {
  // 値が分かるまでは押せないようにする（ハイドレーション前に押しても保存されないため）。
  // 読み込むたびにちらつかないよう、薄く見せるのは本当に使えないとき（disabled）だけにする
  return (
    <fieldset
      disabled={disabled || value === undefined}
      className={cn("min-w-0", disabled && "opacity-50")}
    >
      <legend className="mb-2.5 text-sm font-medium">{legend}</legend>
      <div className="flex w-full flex-wrap gap-0.5 rounded-lg border bg-muted/50 p-0.5 sm:inline-flex sm:w-auto">
        {options.map((option) => (
          <label key={option.value} className="relative flex-1 sm:flex-none">
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              className="peer absolute inset-0 cursor-pointer opacity-0 disabled:cursor-default"
            />
            <span className="flex min-h-9 items-center justify-center rounded-md px-3.5 text-sm whitespace-nowrap text-muted-foreground peer-checked:bg-background peer-checked:font-medium peer-checked:text-foreground peer-checked:shadow-[0_0_0_1px_var(--border),0_1px_2px_rgb(0_0_0/0.06)] peer-focus-visible:ring-2 peer-focus-visible:ring-ring">
              {option.label}
            </span>
          </label>
        ))}
      </div>
      {hint ? (
        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </fieldset>
  )
}

interface SwitchFieldProps {
  id: string
  label: string
  description: string
  /** ハイドレーション前など、まだ値が分からないときは undefined（オンともオフとも見せず、押せない） */
  checked: boolean | undefined
  onChange: (checked: boolean) => void
}

/** オン / オフを切り替える欄。中身は role="switch" のチェックボックス */
export function SwitchField({
  id,
  label,
  description,
  checked,
  onChange,
}: SwitchFieldProps) {
  const unknown = checked === undefined
  return (
    <div className="flex items-start justify-between gap-4">
      <label
        htmlFor={id}
        // 値が分かるまではスイッチを押せないため、押せそうなカーソルを出さない
        className={cn("min-w-0", unknown ? "cursor-default" : "cursor-pointer")}
      >
        <span className="block text-sm font-medium">{label}</span>
        <span className="block text-xs leading-relaxed text-muted-foreground">
          {description}
        </span>
      </label>
      <span className="relative mt-0.5 h-6 w-11 shrink-0">
        <input
          id={id}
          type="checkbox"
          role="switch"
          checked={checked ?? false}
          disabled={unknown}
          onChange={(event) => onChange(event.target.checked)}
          className="peer absolute inset-0 z-10 cursor-pointer opacity-0 disabled:cursor-default"
        />
        <span
          aria-hidden
          className={cn(
            "absolute inset-0 rounded-full bg-input peer-checked:bg-flow peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-background motion-safe:transition-colors",
            "after:absolute after:top-0.5 after:left-0.5 after:size-5 after:rounded-full after:bg-white after:shadow-sm peer-checked:after:translate-x-5 motion-safe:after:transition-transform",
            // ダークの --flow は明るい青で、白いつまみとの差が小さいため、オンのときは暗いつまみにする
            "dark:peer-checked:after:bg-background",
            // 値が分かるまでは、つまみを出さない（読み込むたびにちらつかないよう、薄くはしない）
            unknown && "after:hidden",
          )}
        />
      </span>
    </div>
  )
}

interface SettingsSectionProps {
  id: string
  title: string
  description: string
  children: ReactNode
}

/** 設定のまとまり。見出しは設定ページの目次と同じ id を持つ */
export function SettingsSection({
  id,
  title,
  description,
  children,
}: SettingsSectionProps) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className="scroll-mt-28 border-b py-8 last:border-b-0 first-of-type:pt-0 lg:scroll-mt-20"
    >
      <h2 id={`${id}-title`} className="text-lg font-semibold">
        {title}
      </h2>
      <p className="mt-1 mb-5 text-sm leading-relaxed text-muted-foreground">
        {description}
      </p>
      <div className="flex flex-col gap-7">{children}</div>
    </section>
  )
}
