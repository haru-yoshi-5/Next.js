import { ScanSearchIcon, SlidersHorizontalIcon } from "lucide-react"
import Link from "next/link"

import { MobileNav } from "@/components/layout/mobile-nav"
import { buttonVariants } from "@/components/ui/button"
import { curriculum } from "@/content/curriculum"
import { siteConfig } from "@/lib/site"

// ヘッダー自体は Server Component。
// インタラクションが必要な MobileNav だけが Client Component になる。
export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b bg-background/85 backdrop-blur supports-backdrop-filter:bg-background/70">
      <div className="mx-auto flex h-14 max-w-screen-2xl items-center gap-2 px-4 lg:px-6">
        <MobileNav chapters={curriculum} />
        <Link
          href="/"
          translate="no"
          className="flex items-center gap-2 rounded-md font-semibold tracking-tight outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ScanSearchIcon aria-hidden className="size-5" />
          {siteConfig.name}
        </Link>
        <nav
          aria-label="メイン"
          className="ml-4 hidden items-center gap-1 sm:flex"
        >
          <Link
            href="/learn"
            className="rounded-md px-2 py-1 text-sm text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
          >
            教材一覧
          </Link>
        </nav>
        <div className="ml-auto flex items-center gap-1">
          {/* テーマ（端末に合わせる / ライト / ダーク）などは設定ページで選ぶ */}
          <Link
            href="/settings"
            aria-label="設定"
            title="設定"
            className={buttonVariants({ variant: "ghost", size: "icon" })}
          >
            <SlidersHorizontalIcon aria-hidden />
          </Link>
        </div>
      </div>
    </header>
  )
}
