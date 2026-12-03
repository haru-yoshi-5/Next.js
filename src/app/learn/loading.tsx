// 教材ページへの遷移中に、サイドバーを残したまま表示されるローディング UI。
// learn/ 以下の page を Suspense で包み、この内容を fallback として使う。
// 教材ページ（LessonPage）と同じ列の組み方にし、表示が切り替わるときに本文が横にずれないようにする。
export default function LearnLoading() {
  return (
    <div
      role="status"
      className="grid grid-cols-[minmax(0,var(--container-wide))] justify-center gap-x-10 px-4 py-8 lg:px-8 lg:py-10 xl:grid-cols-[minmax(0,var(--container-wide))_13rem]"
    >
      <span className="sr-only">教材を読み込んでいます…</span>
      <div className="flex min-w-0 flex-col gap-6">
        <div className="h-4 w-40 rounded bg-muted motion-safe:animate-pulse" />
        <div className="h-8 w-72 max-w-full rounded bg-muted motion-safe:animate-pulse" />
        <div className="h-4 w-full max-w-2xl rounded bg-muted motion-safe:animate-pulse" />
        <div className="h-4 w-2/3 max-w-xl rounded bg-muted motion-safe:animate-pulse" />
        <div className="mt-6 h-64 rounded-xl border bg-muted/40 motion-safe:animate-pulse" />
      </div>
    </div>
  )
}
