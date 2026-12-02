import defaults from './nepaliScreenContent.json';
import type { GuideImage } from './grammarGuide';

const targets = ['LettersSounds', 'GrammarLibrary', 'VocabCategory', 'NepaliDictionary', 'CultureBreak', 'SimilarSounds'] as const;
export const homeCardTestIds = {
  letters: 'home-letters', grammar: 'home-grammar-lessons', vocabulary: 'home-vocabulary',
  dictionary: 'home-dictionary', culture: 'home-culture-break', sounds: 'home-similar-sounds',
} as const;
type Locale = keyof typeof defaults.locales;
type Card = { id: keyof typeof homeCardTestIds; target: typeof targets[number]; visible: boolean };
export type NepaliScreenContent = {
  schema: 1; heroImage: GuideImage | null; cards: Card[];
  locales: Record<Locale, typeof defaults.locales.ja>;
};

export function studyScreenContent(config: NepaliScreenContent | undefined, lang: string) {
  const screen = config ?? defaults as NepaliScreenContent;
  const locale = lang === 'ar' || lang === 'en' || lang === 'ko' ? lang : 'ja';
  return { screen, copy: screen.locales[locale] };
}

export function validateStudyScreens(screen: NepaliScreenContent) {
  const fail = () => { throw new Error('Invalid Nepali home or lesson screen content'); };
  if (screen?.schema !== 1 || !Array.isArray(screen.cards) || !screen.cards.some(card => card?.visible)) fail();
  const seen = new Set<string>();
  for (const card of screen.cards) {
    if (!card || !Object.prototype.hasOwnProperty.call(homeCardTestIds, card.id) || seen.has(card.id)
      || !targets.includes(card.target) || typeof card.visible !== 'boolean') fail();
    seen.add(card.id);
  }
  const image = screen.heroImage;
  if (image !== null && (!image || !Number.isSafeInteger(image.width) || image.width <= 0
    || !Number.isSafeInteger(image.height) || image.height <= 0 || !/^[a-f0-9]{64}$/.test(image.sha256)
    || !['jpg','jpeg','png','webp'].some(ext => image.uri === 'https://content.safa-lang.com/nepali/images/' + image.sha256 + '.' + ext)
    || ![image.id,image.alt,image.caption].every(value => typeof value === 'string'))) fail();
  for (const lang of ['ja','en','ko','ar'] as const) {
    const copy = screen.locales?.[lang], library = copy?.library;
    if (!library || ![copy.headline, copy.accent, copy.soundBadge, library.eyebrow, library.heading,
      library.description, library.listCaption, library.lessonCaption, library.emptyText].every(value => typeof value === 'string')
      || typeof library.navTitle !== 'string' || !library.navTitle.trim() || !Array.isArray(library.tags)
      || !library.tags.every(tag => typeof tag === 'string' && tag.trim())
      || !screen.cards.every(card => typeof copy.cardLabels?.[card.id] === 'string' && copy.cardLabels[card.id].trim())) fail();
  }
}
