/**
 * 教材ページ共通のセクションの id と見出し。
 * 各セクションの見出しと「このページの内容」（目次）の両方で使い、ずれないようにする。
 */
export const lessonSections = {
  short: { id: "short", title: "図解ショート" },
  explanation: { id: "explanation", title: "詳細解説" },
  liveDemo: { id: "live-demo", title: "動かして、裏側を見る" },
  sourceCode: { id: "source-code", title: "このデモを動かしているコード" },
  insideThisPage: { id: "inside-this-page", title: "このページ自体の作り" },
  related: { id: "related-lessons", title: "関連教材" },
} as const

export interface LessonTocItem {
  id: string
  title: string
  /** 詳細解説の小見出しなど、1段下げて表示する項目 */
  children?: { id: string; title: string }[]
}

/** 教材の内容から、目次の項目を組み立てる */
export function buildLessonToc(
  sections: { id: string; title: string }[],
  { hasShort }: { hasShort: boolean },
): LessonTocItem[] {
  const { short, explanation, liveDemo, sourceCode, insideThisPage, related } =
    lessonSections

  return [
    ...(hasShort ? [short] : []),
    {
      ...explanation,
      children: sections.map(({ id, title }) => ({ id, title })),
    },
    liveDemo,
    sourceCode,
    insideThisPage,
    related,
  ]
}
