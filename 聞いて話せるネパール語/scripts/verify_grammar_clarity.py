"""Check reviewed lessons, mirrors, and preservation of non-lesson content."""
import argparse
import json
import re
import subprocess
from copy import deepcopy
from pathlib import Path
from nepali_rule_clarifications import RULES, clarify
from nepali_lesson_placement import PRACTICE_HINTS, align_practice, place_sections, place_spoken_card
from package_beginner_grammar_update import markdown

ROOT = Path(__file__).resolve().parents[2]
APP = ROOT / '聞いて話せるネパール語'


def check_course(guides, path, lang):
    """Check the revised lessons, including both appendix practice sets."""
    question, solution = {
        'ja': ('**確認**', '**答え**'), 'en': ('**Check**', '**Answer**'),
        'ko': ('**확인 문제**', '**정답**'),
        'ar': ('**اختبر نفسك**', '**الإجابة**'),
    }[lang]
    tables = {}
    paragraphs = {}
    for key, blocks in guides.items():
        boundary = next(i for i, b in enumerate(blocks) if b.get('beginnerIntroEnd'))
        checks = [i for i, b in enumerate(blocks) if question in b.get('text', '')]
        assert len(checks) == 1 and checks[0] < boundary, (key, 'self-check')
        assert solution in blocks[checks[0]]['text'], (key, 'answer')
        if lang != 'ja' or int(key) <= 12:
            assert [i for i, b in enumerate(blocks) if b.get('practiceRuleV3')] == [checks[0] + 1], (lang, key, 'tip')
        for b in blocks:
            if b.get('lessonSupplement'):
                continue
            if b['type'] == 'table':
                rows = tuple(tuple(row) for row in b['rows'])
                assert rows not in tables, (key, 'duplicate table', tables.get(rows))
                tables[rows] = key
            elif b['type'] == 'p' and len(b['text']) >= 30:
                text = b['text']
                assert text not in paragraphs, (key, 'repeated paragraph', paragraphs.get(text))
                paragraphs[text] = key

        step = next(s for s in path['steps'] if s['guideThemeId'] == int(key))
        assert len(step['items']) == 20, key
        for ref in step['items']:
            ex = path['exercises'][ref['exerciseId']]
            selection = ex['selection']
            answer = selection['answer']
            # Theme 25 asks for just the suffix after त्यो, not the whole word.
            word = selection.get('prefix', '') + answer
            assert ex['words'][selection['wordIndex']]['text'] == word, (key, ex['ne'])
            assert sum(o['form'] == answer for o in selection['options']) == 1, (key, ex['ne'])
            assert ex['jp'] in ex['meaningChoices'], (key, ex['jp'])


def verify(baseline=None):
    changed = {}
    for lang in ('ja', 'en', 'ko', 'ar'):
        path = APP / f'expo-app/data/overlays/{lang}.json'
        data = json.loads(path.read_text(encoding='utf-8-sig'))
        guides = data['grammarGuide']
        assert len(guides) == 36
        for key, blocks in guides.items():
            assert place_sections(deepcopy(blocks), int(key), lang) == blocks
            sections = [int(b['text'].split('.')[0]) for b in blocks
                        if b['type'] == 'h' and re.match(r'^\d+\. ', b['text'])]
            assert sections == list(range(1, len(sections) + 1)), (lang, key, 'rule numbering')
        titles = [b['text'] for b in guides['3'] if b['type'] == 'h' and re.match(r'^\d+\. ', b['text'])]
        assert len(titles) == 3
        assert 'राम्रो हुन्छ' not in json.dumps(guides['3'], ensure_ascii=False)
        assert 'एक घण्टा लाग्छ' not in json.dumps(guides['3'], ensure_ascii=False)
        assert not any(word in json.dumps(guides['3'], ensure_ascii=False)
                       for word in ('लाग्यो', 'लागेको', 'लागेन'))
        for theme, examples in {
            '3': ('म अहिले खुसी छु।', 'उहाँ तयार हुनुहुन्छ।', 'यो खाना पिरो छैन।'),
            '4': ('आज चिसो छ।', 'जाडोमा चिसो हुन्छ।',
                  'यहाँ जाडोमा चिसो हुन्छ। तर आज त्यति चिसो छैन।'),
            '9': ('हामी आइतबार स्कूल जाँदैनौं।',),
            '11': ('मलाई भोक लाग्यो।',),
            '12': ('मैले काम गरिनँ।', 'मैले काम गरेनँ।'),
            '15': ('मलाई निद्रा लागेको छ।',),
        }.items():
            text = json.dumps(guides[theme], ensure_ascii=False)
            assert all(sentence in text for sentence in examples), (lang, theme)
        path_v3 = data['learningPathV3']
        check_course(guides, path_v3, lang)
        for theme in PRACTICE_HINTS:
            step = next(step for step in path_v3['steps'] if step['guideThemeId'] == theme)
            assert len(step['items']) == 20
            for ref in step['items']:
                exercise = path_v3['exercises'][ref['exerciseId']]
                selection = exercise['selection']
                assert selection['rule'] == PRACTICE_HINTS[theme][lang]
                if theme == 15:
                    assert selection['wordIndex'] == len(exercise['words']) - 1
                    assert selection['answer'] == exercise['words'][-1]['text']
                    assert {item['form'] for item in selection['options']} == {'छु', 'छौं', 'छ'}
        if baseline:
            original = json.loads(subprocess.check_output(['git', 'show', f'{baseline}:{path.relative_to(ROOT).as_posix()}'], cwd=ROOT))
            align_practice(original, lang)
            assert {k: v for k, v in original.items() if k != 'grammarGuide'} == {k: v for k, v in data.items() if k != 'grammarGuide'}
            changed[lang] = [int(k) for k in guides if guides[k] != original['grammarGuide'][k]]
            place_spoken_card(original['grammarGuide'])
            for key in guides:
                assert [b for b in guides[key] if b.get('lessonSupplement')] == [b for b in original['grammarGuide'][key] if b.get('lessonSupplement')]
        for key, terms in {'4': ['वसन्तमा यहाँको मौसम राम्रो हुन्छ।', 'अभ्यासले उच्चारण अझ राम्रो हुन्छ।'],
                           '6': ['कति समय लाग्छ?', 'कति पैसा लाग्छ?', 'एक घण्टा लाग्यो।'],
                           '29': ['पढिरहेको मान्छे']}.items():
            assert all(t in json.dumps(guides[key], ensure_ascii=False) for t in terms), (lang, key)
        assert [key for key, blocks in guides.items() if any(b.get('lessonSupplement', {}).get('id') == 'paincha-available' for b in blocks)] == ['21']
    for lang in ('ja', 'en'):
        path = APP / f'expo-app/data/overlays/{lang}.json'
        data = json.loads(path.read_text(encoding='utf-8-sig'))
        guides = data['grammarGuide']
        assert set(guides) == set(map(str, range(1, 37)))
        assert guides == json.loads((APP / f'expo-app/src/grammarGuide.{lang}.json').read_text(encoding='utf-8-sig'))
        master = APP / '文法教材' / ('文法教材_v2_ja_ドラフト.md' if lang == 'ja' else 'grammar_guide_v2_en.md')
        assert master.read_text(encoding='utf-8') == markdown(guides, data['grammarThemeNames'], lang)
        for key, blocks in guides.items():
            assert blocks == clarify(blocks, int(key), lang)
            assert sum(bool(b.get('beginnerIntroEnd')) for b in blocks) == 1
            headers = [b['text'] for b in blocks if b['type'] == 'h']
            assert len(headers) == len(set(headers)), (lang, key, 'duplicate heading')
            for b in blocks:
                assert b['type'] in ('p', 'h', 'note', 'goal', 'table')
                if b['type'] == 'table':
                    assert all(len(row) == len(b['headers']) for row in b['rows'])
                    values = [cell for row in b['rows'] for cell in row]
                else: values = [b.get('text', '')]
                if b.get('clarityReview'):
                    assert all(s.count('**') % 2 == 0 for s in values)
                    assert not any(s.count('****') for s in values)
            for theme, number in RULES:
                if theme == int(key):
                    assert sum(b['type'] == 'h' and b.get('text', '').startswith(f'{number}. ') for b in blocks) == 1
        for theme, terms in {20: ['सक्छु', 'सक्छौं', 'सक्नुहुन्छ', 'सकिनँ', 'काम सकेँ'], 21: ['पर्छ', 'पर्यो', 'परेन', 'पाइन्छ', 'मिल्छ', 'पर्दैनथ्यो'], 22: ['मन छ', 'मन लाग्छ', 'मन लाग्यो', 'मन पर्यो'], 23: ['-ो', '-ी', '-ा', 'राम्री केटीहरू'], 24: ['कति राम्रो!'], 25: ['जत्तिकै'], 26: ['त्यसैले']}.items():
            text = json.dumps(guides[str(theme)], ensure_ascii=False)
            assert all(term in text for term in terms), (lang, theme)
        assert 'जसको किताब हुनुहुन्छ' not in json.dumps(guides['29'], ensure_ascii=False)
        assert 'चाहन्छिन्' not in json.dumps(guides['22'], ensure_ascii=False)
        assert 'चाहँदैनन्' not in json.dumps(guides['22'], ensure_ascii=False)
        for key in ('35', '36'):
            for b in guides[key]:
                if b['type'] == 'table' and b['headers'][0] in ('ネパール語', 'Nepali') and b['rows'][0][0].startswith(('म ', 'मैले ')):
                    assert len(b['rows']) in (6, 12)
                    assert all(not row[0].startswith(('तँ ', 'तिमी', 'तैंले ')) for row in b['rows'])
    print(json.dumps({'reviewedThemesPerLanguage': 36, 'clarifiedRules': len(RULES), 'changedThemes': changed,
                      'mirrorsAndMasters': 'match', 'idempotent': True, 'practiceFocusChecked': [15, 34]}, ensure_ascii=False))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--baseline')
    verify(parser.parse_args().baseline)
