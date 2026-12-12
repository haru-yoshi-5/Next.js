import type { Metadata } from "next"

import { SettingsForm } from "@/components/settings/settings-form"
import { getAvailableLessons } from "@/content/curriculum"

export const metadata: Metadata = {
  title: "設定",
  description:
    "テーマ、動き、Process Visualizer の再生、ソースコードの表示、学習の記録を、このブラウザの中だけで設定します。",
  // 利用者ごとの設定画面で、検索結果に出す内容がないため
  robots: { index: false },
}

// ページ自体は静的にプリレンダーする。設定の読み書きはブラウザの中（SettingsForm）だけで行う
export default function SettingsPage() {
  const lessons = getAvailableLessons().map(({ slug, title }) => ({
    slug,
    title,
  }))

  return (
    <main id="main-content" className="flex-1">
      <div className="mx-auto max-w-wide px-4 py-10 lg:px-8 lg:py-14">
        <header className="mb-8 flex flex-col gap-2 lg:mb-10">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            設定
          </h1>
          <p className="max-w-read leading-relaxed text-muted-foreground">
            表示のしかたや、教材の再生のしかたを自分に合わせて変えられます。変更はすぐに反映されます。
          </p>
        </header>
        <SettingsForm lessons={lessons} />
      </div>
    </main>
  )
}
