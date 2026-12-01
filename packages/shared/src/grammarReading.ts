import type { GuideBlock } from './grammarGuide';

export type ReadingPart = 'rules' | 'reference' | 'examples' | 'breaks';
export type ReadingGroup = { title: string; blocks: GuideBlock[]; subtitle?: string };
export const readingCopy = (lang: string) => lang === 'ar' ? {
  audioHint: 'اضغط على جملة المثال المسطّرة لسماعها كاملةً.',
  rules: 'القواعد الأساسية', reference: 'الصيغ والمفردات', examples: 'الأمثلة', breaks: 'استراحة', exercises: 'التدريبات',
  close: 'إغلاق الدرس', practice: 'عرض الأمثلة والصوت', empty: 'جارٍ تجهيز هذا الدرس',
  referenceHint: 'افتح الموضوع لمراجعة الصيغ وكيفية استخدام الكلمات.',
  examplesHint: 'افتح المثال لعرض الترجمة ومعاني الكلمات.',
  extra: 'ملاحظات ومراجعة', open: 'فتح', hide: 'إغلاق',
} : lang === 'ko' ? {
  audioHint: '밑줄 친 네팔어 예문을 누르면 문장 전체를 들을 수 있어요.',
  rules: '기본 규칙', reference: '활용·어휘', examples: '예문', breaks: '잠깐 쉬어가기', exercises: '연습 문제',
  close: '학습 자료 닫기', practice: '예문과 음성 보기', empty: '학습 자료를 준비하고 있어요',
  referenceHint: '항목을 열어 활용형과 단어의 쓰임을 확인해 보세요.',
  examplesHint: '예문을 열어 번역과 단어 뜻을 확인해 보세요.',
  extra: '보충·복습', open: '열기', hide: '닫기',
} : lang === 'ja' ? {
  audioHint: '下線の例文をタップすると、ネパール語で一文ずつ聞けます。',
  rules: '基本ルール', reference: '活用・語彙', examples: '例題', breaks: '一休み', exercises: '練習問題',
  close: '教材を閉じる', practice: '例題と音声を見る', empty: '教材を準備しています',
  referenceHint: '確かめたい項目を開くと、活用や語の使い分けを読めます。',
  examplesHint: '例題を開くと、訳と単語の意味を確認できます。',
  extra: '補足と復習', open: '開く', hide: '閉じる',
} : {
  audioHint: 'Tap an underlined example to hear the full Nepali sentence.',
  rules: 'Core rules', reference: 'Forms & words', examples: 'Examples', breaks: 'Take a break', exercises: 'Practice',
  close: 'Close lesson', practice: 'View examples & audio', empty: 'This lesson is being prepared',
  referenceHint: 'Open a topic to check forms and how words are used.',
  examplesHint: 'Open an example to see its translation and word meanings.',
  extra: 'Notes & review', open: 'Open', hide: 'Close',
};

// The boundary comes from the existing downloaded lessons. Never discard a
// content block, or require a new pack just to use the more readable reader.
export function partitionLesson(blocks: GuideBlock[]): Record<ReadingPart, GuideBlock[]> {
  const result: Record<ReadingPart, GuideBlock[]> = { rules: [], reference: [], examples: [], breaks: [] };
  const boundary = blocks.findIndex(b => b.beginnerIntroEnd);
  if (boundary < 0) {
    result.rules = blocks.filter(b => b.lessonSupplement?.kind !== 'culture');
    result.breaks = blocks.filter(b => b.lessonSupplement?.kind === 'culture');
    return result;
  }
  let part: ReadingPart = 'rules', inRules = false;
  blocks.forEach((b, i) => {
    if (b.beginnerIntroEnd) { part = 'reference'; return; }
    if (b.lessonSupplement) {
      result[b.lessonSupplement.kind === 'culture' ? 'breaks' : 'reference'].push(b);
      return;
    }
    if (b.type === 'h') {
      if (i < boundary) {
        if (/^\d+\.\s/.test(b.text)) inRules = true;
        else if (inRules) part = 'reference';
      } else {
        part = /^(例題\d+|Exercise\s+\d+|예문\s*\d+|연습\s*\d+|مثال\s+[0-9٠-٩]+|تمرين\s+[0-9٠-٩]+)$/i.test(b.text) ? 'examples' : 'reference';
      }
    }
    result[part].push(b);
  });
  return result;
}

export function cultureBreaks(guides: Record<string, GuideBlock[]> | null): Map<string, GuideBlock[]> {
  const cards = new Map<string, GuideBlock[]>();
  for (const blocks of Object.values(guides ?? {})) for (const b of blocks) {
    const supplement = b.lessonSupplement;
    if (supplement?.kind === 'culture' && !cards.has(supplement.id)) {
      cards.set(supplement.id, blocks.filter(part => part.lessonSupplement?.kind === 'culture' && part.lessonSupplement.id === supplement.id));
    }
  }
  return cards;
}

export function readingGroups(blocks: GuideBlock[], fallback: string): ReadingGroup[] {
  const groups: ReadingGroup[] = [];
  // Reuse the lesson's own bilingual inventory; beginners must not have to
  // recognise a Nepali question word before deciding which panel to open.
  const vocabulary = new Map<string, string>();
  const normalized = (text: string) => text.replace(/\*\*|（[^）]*）|\([^)]*\)/g, '').trim();
  for (const b of blocks) if (b.type === 'table' && b.headers.length === 2) {
    for (const row of b.rows) {
      const [word, reading] = row[0].split('\n');
      if (reading) vocabulary.set(normalized(word), `${reading} · ${row[1]}`);
      else if (/^[\u0900-\u097f *]+$/.test(word) && row[1]) vocabulary.set(normalized(word), row[1]);
    }
  }
  for (const b of blocks) {
    if (b.type === 'h') groups.push({ title: b.text, blocks: [], subtitle: vocabulary.get(normalized(b.text)) });
    else {
      if (!groups.length) groups.push({ title: fallback, blocks: [] });
      groups[groups.length - 1].blocks.push(b);
    }
  }
  return groups;
}

export function examplePreview(group: ReadingGroup): string {
  const sentence = group.blocks.find(b => b.type === 'p' && /[\u0900-\u097f]/.test(b.text));
  return sentence?.type === 'p' ? sentence.text.replace(/\*\*/g, '') : '';
}
