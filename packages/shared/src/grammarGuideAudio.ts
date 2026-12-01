import type { AppData } from './AppDataContext';
import type { LearningAudio } from './learning';

export type GuideClip = LearningAudio;
export type GuideAudioIndex = Map<string, GuideClip>;

// A question and a statement can have the same words but different intonation.
function recordingKey(text: string) {
  return text.normalize('NFC').replace(/[\u200c\u200d\u2066-\u2069]/g, '')
    .replace(/[؟？]/g, '?').replace(/[“«]/g, '«').replace(/[”»]/g, '»')
    .trim().replace(/[।॥.]$/, '').replace(/\s+/g, ' ').trim();
}

export function indexGuideAudio(data: AppData): GuideAudioIndex {
  const index: GuideAudioIndex = new Map();
  for (const [sentence, clip] of Object.entries(data.grammarGuideAudio ?? {})) {
    if (isSentence(sentence)) index.set(recordingKey(sentence), clip);
  }
  return index;
}

function isSentence(text: string) {
  return /[\u0900-\u0963\u0966-\u097f][»”]?[ ,،]+[«“]?[\u0900-\u0963\u0966-\u097f]/.test(text);
}

// Only authored examples have a recording. Never break a missing sentence
// into words or play a conjugated form by matching part of a longer phrase.
export function guideAudioRanges(text: string, index: GuideAudioIndex) {
  const ranges: { start: number; end: number; clip: GuideClip }[] = [];
  if (!isSentence(text)) return ranges;
  const exact = index.get(recordingKey(text));
  if (exact != null) return [{ start: 0, end: text.length, clip: exact }];

  const phrases = /[\u0900-\u0963\u0966-\u097f\u200c\u200d]+(?:[»”]?[,،]?[ \t]+[«“]?[\u0900-\u0963\u0966-\u097f\u200c\u200d]+)+[»”]?[।॥?؟？!]?/g;
  for (const match of text.matchAll(phrases)) {
    const start = match.index!, end = start + match[0].length;
    if (text[start - 1] === '-' || text[end] === '-') continue;
    const clip = index.get(recordingKey(match[0]));
    if (clip != null) ranges.push({ start, end, clip });
  }
  return ranges;
}
