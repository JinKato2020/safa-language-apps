import type { GuideBlock } from './grammarGuide';
import { toRomaji } from './transliterate';

const readingHeader = /^(読み|Reading|읽기|발음|النطق)$/i;
const readingSuffix = /(?:[と・]読み| and reading|[과와] 읽기| و(?:النطق|نطقها))$/i;
const devanagari = /[\u0900-\u0963\u0966-\u097f]+/g;
const latin = /[A-Za-z\u00c0-\u024f\u1e00-\u1eff][A-Za-z\u00c0-\u024f\u0300-\u036f\u1e00-\u1eff]*/g;
const vowelSigns: Record<string, string> = { 'ो': 'o', 'ी': 'ī', 'ा': 'ā' };
const visibleSigns: Record<string, string> = { o: '◌ो', ī: '◌ी', ā: '◌ा' };

// Published packs use several transliteration conventions. This comparison is
// only for identifying a written gloss; it must never be used to select audio.
function spelling(s: string) {
  return s.toLowerCase().replace(/m̐|ṃ/g, '~').normalize('NFD')
    .replace(/\u0303/g, '~').replace(/[\u0300-\u036f]/g, '')
    .replace(/w|v/g, 'b').replace(/chh?/g, 'c').replace(/a/g, '').replace(/~/g, '');
}
function isReading(ne: string, candidate: string): boolean {
  const words = ne.replace(/\*\*/g, '').match(devanagari) ?? [];
  const readings = candidate.match(latin) ?? [];
  if (!readings.length || words.length < readings.length || !/^[\p{Script=Latin}\p{M}\s,.?!/+＋→…·・;:“”"-]+$/u.test(candidate)) return false;
  return readings.every((word, i) => {
    const original = words[words.length - readings.length + i];
    const translit = toRomaji(original);
    // toRomaji normally converts full syllables; these are stand-alone signs.
    return spelling(vowelSigns[original] ?? translit) === spelling(word);
  });
}

// Keep the learner's translation, even when it too is written in Latin script.
// Only compare a parenthetical/inline gloss with its adjacent Nepali expression.
function cleanLine(line: string): string {
  line = line.replace(/([ \t]*)([（(])([^()（）]+)[）)]/g, (match, space, open, body: string, at: number, source: string) => {
    const before = source.slice(0, at).match(/[\u0900-\u097f\u200c\u200d* /／＋+→,،…?।-]+$/)?.[0] ?? '';
    if (!before.trim()) return match;
    if (isReading(before, body)) return '';
    const split = body.match(/^(.+?)\s*[,،，:：／]\s*(.+)$/);
    return split && isReading(before, split[1]) ? space + open + split[2] + (open === '（' ? '）' : ')') : match;
  });
  // Forms written with a slash, a middle dot, or a double-space separator.
  line = line.replace(/([\u0900-\u097f][\u0900-\u097f* \t]*)[ \t]*(?:\/|·| {2,})[ \t]*([\p{Script=Latin}\p{M}]+(?:[ \t]+[\p{Script=Latin}\p{M}]+)*)/gu,
    (match, ne: string, rom: string) => isReading(ne, rom) ? ne.trimEnd() : match);
  return line.replace(/([ोीा])\s*[＝=]\s*[oīā](?![A-Za-z])/gu, '$1');
}

function cleanText(text: string): string {
  const lines = text.split('\n');
  return lines.filter((line, i) => !(i && isReading(lines[i - 1], line.trim())))
    .map(cleanLine).map(line => {
      // When a vowel ending is the grammar rule itself, show its written sign.
      if (/(?:^|[^\p{Script=Latin}])ā(?:$|[^\p{Script=Latin}])/u.test(line)) {
        return line.replace(/(^|[^\p{Script=Latin}\p{M}])([oīā])(?![\p{Script=Latin}\p{M}])/gu,
          (_, before: string, vowel: string) => before + visibleSigns[vowel]);
      }
      return line;
    }).join('\n');
}

export function guideWithoutReadings(blocks: GuideBlock[]): GuideBlock[] {
  return blocks.filter(b => b.presentation?.role !== 'reading').map(b => {
    if (b.type !== 'table') return { ...b, text: cleanText(b.text) };
    const keep = b.headers.map((h, i) => readingHeader.test(h.trim()) ? -1 : i).filter(i => i >= 0);
    return { ...b, headers: keep.map(i => cleanText(b.headers[i]).replace(readingSuffix, '')),
      rows: b.rows.map(row => keep.map(i => {
        const value = row[i] ?? '';
        const [form, reading, ...rest] = value.split('\n');
        // Labelled form/reading cells can include translated placeholders such
        // as "person + sãga + thing + cha" alongside the Nepali construction.
        if (readingSuffix.test(b.headers[i]) && /[+＋]/.test(form) && reading?.includes(' + ') &&
            (isReading(form, reading.split(' + ')[0]) || isReading(form, reading.split(' + ').at(-1)!)))
          return cleanText([form, ...rest].join('\n'));
        return cleanText(value);
      })) };
  });
}
