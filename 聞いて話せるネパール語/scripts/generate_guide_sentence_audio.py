"""Prepare only the approved full-sentence recordings for the Nepali grammar guide."""
import argparse
import hashlib
import json
import os
import re
import tempfile
import time
import urllib.error
import urllib.request
from pathlib import Path
from xml.sax.saxutils import escape

APP = Path(__file__).resolve().parents[1]
WORK = APP / '文法教材'
EXPO = APP / 'expo-app'
LEARNING = EXPO / 'assets/learning-audio'
GUIDE = EXPO / 'assets/guide-audio'
INDEX = EXPO / 'data/grammar-guide-audio.json'
VOICE = 'ne-NP-HemkalaNeural'
BASE = 'https://content.safa-lang.com/nepali/learning/'


def read(path):
    return json.loads(path.read_text(encoding='utf-8-sig'))


def write_atomic(path, value):
    raw = value.encode('utf-8')
    if path.is_file() and path.read_bytes() == raw:
        return
    path.parent.mkdir(parents=True, exist_ok=True)
    temporary = path.with_suffix(path.suffix + f'.{os.getpid()}.tmp')
    temporary.write_bytes(raw)
    temporary.replace(path)


def key(s):
    return re.sub(r'\s+', ' ', s.strip().replace('**', '').replace('؟', '?')).rstrip('।')


def sentences():
    guides = read(EXPO / 'data/overlays/ja.json')['grammarGuide']
    selected = read(WORK / 'grammar_guide_sentence_list.json')
    for entry in read(WORK / 'grammar_comparison_tables.json'):
        selected[entry['section'].split('.')[0]].extend(r[0].replace('**', '') for r in entry['examples'])
    result = []
    for theme, blocks in guides.items():
        cells = [v for b in blocks for v in [b.get('text', ''), *(v for row in b.get('rows', []) for v in row)]]
        # A standalone word can be a whole spoken answer. Standalone words are outside this feature.
        for b in blocks:
            s = b.get('text', '').replace('**', '').strip()
            if b.get('presentation', {}).get('role') == 'example' and len(s.split()) >= 2 and re.fullmatch(r'[\u0900-\u097f, ?!«»“”]+', s):
                selected[theme].append(s if s.endswith(('।', '?', '!')) else s+'।')
        text = '\n'.join(cells).replace('**', '')
        for s in selected[theme]:
            assert key(s) in text and len(s.split()) >= 2, (theme, s)
            if s not in result:
                result.append(s)
    return result


def existing_recordings():
    result = {}
    for s, meta in read(WORK / 'learning_audio_manifest.json').items():
        result[key(s)] = LEARNING / ('learning-' + meta['sha256'] + '.mp3')
    core = read(EXPO / 'data/ota-baseline/core.json')
    refs = read(EXPO / 'data/grammarAudioRefs.json')
    for field, folder in [('grammarNe', 'gram'), ('examplesNe', 'conv')]:
        for group, rows in core[field].items():
            for number, s in enumerate(rows, 1):
                slot = f'{group}-{number}'
                name = refs.get(slot) if folder == 'gram' else slot
                if name:
                    path = APP / f'audio/ne/{folder}/{name}.mp3'
                    if path.is_file():
                        result.setdefault(key(s), path)
    return result


def synthesize(sentence, settings):
    region = settings['AZURE_SPEECH_REGION']
    if not re.fullmatch('[a-z0-9-]+', region):
        raise ValueError('Invalid Speech region')
    ssml = f'<speak version="1.0" xml:lang="ne-NP"><voice name="{VOICE}">{escape(sentence)}</voice></speak>'
    request = urllib.request.Request(f'https://{region}.tts.speech.microsoft.com/cognitiveservices/v1',
        data=ssml.encode(), headers={'Ocp-Apim-Subscription-Key': settings['AZURE_SPEECH_KEY'],
        'Content-Type': 'application/ssml+xml', 'X-Microsoft-OutputFormat': 'audio-24khz-48kbitrate-mono-mp3'})
    for attempt in range(4):
        try:
            with urllib.request.urlopen(request, timeout=30) as response:
                audio = response.read()
            if not (500 <= len(audio) <= 512000 and (audio.startswith(b'ID3') or (audio[0] == 255 and audio[1] & 224 == 224))):
                raise ValueError('Invalid synthesized MP3')
            return audio
        except urllib.error.HTTPError as error:
            if error.code not in (429, 500, 502, 503, 504) or attempt == 3:
                raise RuntimeError(f'Speech HTTP {error.code}') from None
            time.sleep(2 ** (attempt + 1))


def run(generate):
    approved = sentences()
    sources = existing_recordings()
    old = read(INDEX) if INDEX.exists() else {}
    cache = Path(tempfile.gettempdir()) / 'safa-nepali-guide-hemkala-v1'
    def cache_file(s):
        return cache / (hashlib.sha256(s.encode()).hexdigest() + '.mp3')
    for s in approved:
        if s in old:
            sha = old[s]['sha256']
            for path in (LEARNING / f'learning-{sha}.mp3', GUIDE / f'guide-{sha}.mp3'):
                if path.is_file() and hashlib.sha256(path.read_bytes()).hexdigest() == sha:
                    sources[key(s)] = path
                    break
        if key(s) not in sources and cache_file(s).is_file():
            sources[key(s)] = cache_file(s)
    missing = [s for s in approved if key(s) not in sources or not sources[key(s)].is_file()]
    characters = sum(len(s) for s in missing)
    print(f'{len(approved)} sentences; {len(approved)-len(missing)} reusable; {len(missing)} to synthesize ({characters} characters)', flush=True)
    if not generate:
        return
    assert characters < 50000, 'Review the synthesis scope before increasing the character total.'
    if missing:
        settings = {}
        for f in [APP.parent/'聞いて話せる日本語/.env', APP/'.env']:
            if f.is_file():
                for k,v in re.findall(r'^\s*(AZURE_SPEECH_KEY|AZURE_SPEECH_REGION)\s*=\s*([^\r\n]+)', f.read_text(encoding='utf-8-sig'), re.M):
                    settings[k] = v.strip().strip('\'"')
        cache.mkdir(parents=True, exist_ok=True)
        for i,s in enumerate(missing, 1):
            audio = synthesize(s, settings)
            cached = cache_file(s)
            temp = cached.with_suffix(f'.{os.getpid()}.tmp')
            temp.write_bytes(audio)
            temp.replace(cached)
            sources[key(s)] = cached
            if i % 20 == 0:
                print(f'{i}/{len(missing)} recorded', flush=True)
    manifest, bundled = {}, set()
    GUIDE.mkdir(parents=True, exist_ok=True)
    for s in approved:
        path = sources[key(s)]
        audio = path.read_bytes()
        sha = hashlib.sha256(audio).hexdigest()
        if path.parent == LEARNING:
            assert path.name == f'learning-{sha}.mp3'
        if not (LEARNING / f'learning-{sha}.mp3').is_file():
            dest = GUIDE / f'guide-{sha}.mp3'
            if not dest.is_file() or dest.read_bytes() != audio:
                dest.write_bytes(audio)
            bundled.add(sha)
        manifest[s] = dict(url=BASE+sha+'.mp3', sha256=sha, bytes=len(audio))
    write_atomic(INDEX, json.dumps(manifest, ensure_ascii=False, indent=2)+'\n')
    lines = [f"  '{sha}': require('../assets/guide-audio/guide-{sha}.mp3')," for sha in sorted(bundled)]
    write_atomic(EXPO/'src/guideSentenceAssets.ts', '// Generated by generate_guide_sentence_audio.py\nexport const GUIDE_SENTENCE_ASSETS: Record<string, number> = {\n' + '\n'.join(lines) + '\n};\n')
    for s in approved:
        cache_file(s).unlink(missing_ok=True)
    print(f'{len(manifest)} sentence mappings; {len(bundled)} additional bundled clips', flush=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--generate', action='store_true')
    run(parser.parse_args().generate)
