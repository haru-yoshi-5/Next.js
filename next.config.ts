import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  // Cache Components: `use cache` / `io()` / Partial Prerendering を有効化する。
  // 教材で解説している Next.js 16 のレンダリングモデルを、このサイト自体でも使うため。
  cacheComponents: true,
  // Source Code / Inside This Page は実ファイルを読み込んで表示するため、
  // デプロイ先のサーバーバンドルにもソースファイルを含める。
  outputFileTracingIncludes: {
    "/api/ai/explain": [
      "./src/app/learn/server-actions/actions.ts",
      "./src/app/learn/server-actions/guestbook-list.tsx",
      "./src/app/learn/server-actions/name-form.tsx",
    ],
    "/learn/**": [
      // Root Layout など src/app 直下のファイル（Inside This Page と「Next.jsとは」のデモで読む）
      "./src/app/*.tsx",
      "./src/app/learn/**/*",
      "./src/components/**/*",
      "./src/lib/auth-demo/**/*",
    ],
  },
  // すべての応答に付けるセキュリティ関係のヘッダー。
  // HSTS は Vercel が付けるため、ここでは書かない
  headers() {
    return [
      {
        source: "/:path*",
        headers: [
          // 中身の種類（Content-Type）をブラウザに推測させない
          { key: "X-Content-Type-Options", value: "nosniff" },
          // ほかのサイトへ移るときは、送り先にドメインだけを伝える
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          // ほかのサイトの iframe に埋め込ませない（クリックジャッキング対策）。
          // not-found.tsx 教材のデモが自サイトのページを iframe で開くため、DENY ではなく SAMEORIGIN にする
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          // このサイトで使わない機能を止めておく
          {
            key: "Permissions-Policy",
            value:
              "camera=(), microphone=(), geolocation=(), browsing-topics=()",
          },
        ],
      },
    ]
  },
}

export default nextConfig
