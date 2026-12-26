"""Verify reviewed Korean translations, preserved source structure and matching audio."""
import hashlib
import json
from pathlib import Path
from localize_korean import destination_translation, validate_overrides
from generate_guide_sentence_audio import key as audio_key, sentences
from nepali_lesson_placement import align_practice
from nepali_rule_clarifications import clarify
from package_beginner_grammar_update import markdown
from verify_grammar_clarity import check_course

APP = Path(__file__).resolve().parents[1]

def read(path):
    return json.loads(path.read_text(encoding='utf-8'))

def verify():
    plan = read(APP/'文法教材/korean_translation_requests.json')
    cache = read(APP/'文法教材/korean_translations.json')
    validate_overrides(plan, cache, 'ko')
    items = cache['items']
    actual = {'overlay': read(APP/'expo-app/data/overlays/ko.json'),
              'ui': read(APP/'expo-app/src/i18n/ko.json')}
    expected = {'overlay': read(APP/'expo-app/data/overlays/en.json'),
                'ui': read(APP/'expo-app/src/i18n/en.json')}
    for key, source in plan['requests'].items():
        assert items[key]['source'] == source and items[key]['reviewed'] is True, key
        assert items[key]['ko'].strip(), key
    # The Korean guide has its own lesson order within each topic. The original
    # translation cache addresses English paragraphs by index, so verify the
    # current Korean manuscript, lesson rules and recorded examples separately.
    overlay = actual['overlay']
    guide = overlay['grammarGuide']
    master = (APP / '文法教材/grammar_guide_v2_ko.md').read_text(encoding='utf-8')
    assert master == markdown(guide, overlay['grammarThemeNames'], 'ko'), 'Korean manuscript mismatch'
    assert set(guide) == {str(n) for n in range(1, 37)}
    check_course(guide, overlay['learningPathV3'], 'ko')
    for topic, blocks in guide.items():
        assert blocks == clarify(blocks, int(topic), 'ko'), topic
    spoken = audio_key(' '.join(value for blocks in guide.values() for block in blocks
                               for value in [block.get('text', ''), *(v for row in block.get('rows', []) for v in row)]))
    missing = [s for s in sentences() if audio_key(s) not in spoken]
    assert not missing, missing
    destinations = 0
    for destination in plan['destinations']:
        if destination['path'][:2] == ['overlay', 'grammarGuide']:
            continue
        destinations += 1
        parent = expected
        for key in destination['path'][:-1]:
            parent = parent[key]
        parent[destination['path'][-1]] = destination_translation(cache, destination, 'ko')
    expected['overlay']['l1'] = 'ko'
    for key in ['learningPath', 'learningPathV2', 'posterLessons']:
        expected['overlay'].pop(key, None)
    align_practice(expected['overlay'], 'ko')
    del expected['overlay']['grammarGuide']
    remaining = {k: v for k, v in overlay.items() if k != 'grammarGuide'}
    assert expected == {'overlay': remaining, 'ui': actual['ui']}, 'Translated values or untranslated Nepali/audio structure differ'
    manifest = read(APP/'文法教材/korean_audio_manifest.json')
    wanted = {}
    for mode, field in [('conv', 'examplesL1'), ('gram', 'grammarL1')]:
        for group, rows in actual['overlay'][field].items():
            for i, text in enumerate(rows):
                wanted[f'{mode}/{group}-{i+1}.mp3'] = text
    assert set(wanted) == set(manifest['items'])
    for name, text in wanted.items():
        meta = manifest['items'][name]
        assert meta['text'] == text and meta['voice'] == 'ko-KR-SunHiNeural', name
        raw = (APP/'audio/ko'/name).read_bytes()
        assert hashlib.sha256(raw).hexdigest() == meta['sha256'] and len(raw) == meta['bytes'], name
    print(f'PASS Korean: {len(plan["requests"])} reviewed translations / {destinations} mapped fields / {len(guide)} independently authored lessons; Nepali, romanization and source audio identities preserved; {len(wanted)} matching Korean recordings.')

if __name__ == '__main__':
    verify()
