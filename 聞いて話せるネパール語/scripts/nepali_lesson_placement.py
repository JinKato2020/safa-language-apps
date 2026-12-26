"""Editorial placement of grammar explanations in all four learner languages."""
import json
from pathlib import Path
from nepali_first_lessons_ar import FIRST_LESSONS_AR, PRACTICE_TIPS_AR, TABLE_GLOSSES_AR
from nepali_first_lessons_en import FIRST_LESSONS_EN, PRACTICE_TIPS_EN
from nepali_first_lessons_ko import FIRST_LESSONS_KO, PRACTICE_TIPS_KO, TABLE_GLOSSES_KO
from nepali_first_lessons_ja import FIRST_LESSONS_JA, PRACTICE_TIPS_JA


COMPARISONS = {
    tuple(map(int, entry['section'].split('.'))): entry
    for entry in json.loads((Path(__file__).resolve().parents[1] /
        '文法教材/grammar_comparison_tables.json').read_text(encoding='utf-8'))
}

PRACTICE_HINTS = {
    15: {
        'ja': '文末の補助動詞を選びます。この例題では私が छु、私たちが छौं、敬意の -नुभएको の後ろが छ です。前にある分詞は問題文に示してあります。',
        'en': 'Choose the final auxiliary. In these examples, use छु for I, छौं for we, and छ after respectful -नुभएको. The participle is given.',
        'ko': '문장 끝의 보조동사를 골라요. 이 예문에서는 ‘저’는 छु, ‘우리’는 छौं, 높임형 -नुभएको 뒤에는 छ를 써요. 앞의 분사는 문제에 주어져 있어요.',
        'ar': 'اختر الفعل المساعد في آخر الجملة. في هذه الأمثلة نستخدم छु مع «أنا»، وछौं مع «نحن»، وछ بعد صيغة الاحترام -नुभएको. صيغة الفعل التي تسبق المساعد معطاة في السؤال.',
    },
    34: {
        'ja': 'この例題では、伝える状態が「〜である」なら भएको、「〜でない」なら नभएको。आफू は話した本人を指します。',
        'en': 'These questions report a state. Use भएको for “being” and नभएको for “not being”. आफू refers to the original speaker.',
        'ko': '이 문제에서는 상태를 전해요. ‘~이다’는 भएको, ‘~이 아니다’는 नभएको를 써요. आफू는 처음에 말한 사람을 가리켜요.',
        'ar': 'تنقل هذه الأسئلة كلامًا عن حالة. استخدم भएको لإثباتها وनभएको لنفيها. تشير आफू إلى المتكلّم الأصلي.',
    },
}


def align_practice(overlay, lang):
    path = overlay.get('learningPathV3')
    if path is None:
        return
    for step in path['steps']:
        theme = step['guideThemeId']
        # Explain the short form पढ्न पर्छ used in these exercises.
        if lang in ('ko', 'ar') and theme == 21:
            tips = PRACTICE_TIPS_KO if lang == 'ko' else PRACTICE_TIPS_AR
            for ref in step['items']:
                path['exercises'][ref['exerciseId']]['selection']['rule'] = tips[theme]
            continue
        if theme not in PRACTICE_HINTS:
            continue
        for ref in step['items']:
            exercise = path['exercises'][ref['exerciseId']]
            selection = exercise['selection']
            selection['rule'] = PRACTICE_HINTS[theme][lang]
            if theme == 15:
                words = exercise['words']
                options = [('छु', 'chu'), ('छौं', 'chaũ'), ('छ', 'cha')]
                answer = words[-1]['text']
                assert answer in {form for form, _ in options}, exercise['ne']
                selection.update(wordIndex=len(words) - 1, answer=answer, prefix='',
                                 options=[dict(subject='', meaning='', form=form, roman=roman)
                                          for form, roman in options])


def place_spoken_card(guides):
    """Migrate the existing pack without recreating the localized examples."""
    source, destination = guides['20'], guides['21']
    def has_id(block, card):
        return block.get('lessonSupplement', {}).get('id') == card
    card = [b for b in source if has_id(b, 'paincha-available')]
    if card:
        position = next(i for i, b in enumerate(destination) if has_id(b, 'milcha-permission'))
        existing = [b for b in destination if has_id(b, 'paincha-available')]
        if existing and existing != card:
            raise ValueError('Conflicting versions of the availability example')
        if not existing:
            destination[position:position] = card
        source[:] = [b for b in source if not has_id(b, 'paincha-available')]


def _rule(blocks, number):
    start = next((i for i, b in enumerate(blocks) if b['type'] == 'h'
                  and b['text'].startswith(f'{number}. ')), None)
    if start is None:
        return None
    end = next((i for i in range(start + 1, len(blocks)) if blocks[i]['type'] == 'h'
                or blocks[i].get('lessonSupplement') or blocks[i].get('practiceRuleV3')
                or blocks[i].get('beginnerIntroEnd')), len(blocks))
    return slice(start, end)


def _paragraph(text):
    return {'type': 'p', 'text': text, 'presentation': {'tone': 'violet', 'role': 'plain'}}


def _table(headers, rows):
    return {'type': 'table', 'headers': headers, 'rows': rows, 'presentation': {'tone': 'blue'}}


def _first_lesson_ja(blocks, theme):
    """Keep the shared tables, audio examples and tab boundaries in place."""
    goal, sections, (question, answer) = FIRST_LESSONS_JA[theme]
    blocks[0]['text'] = goal

    if theme in PRACTICE_TIPS_JA:
        for block in blocks:
            if block.get('practiceRuleV3'):
                block['text'] = '練習のポイント：' + PRACTICE_TIPS_JA[theme]

    # The recorded four-way comparison belongs to 20.5. Only remove the
    # matching legacy copies from the reference tabs, never a spoken card.
    if theme in (21, 22):
        for i, block in enumerate(blocks):
            if block.get('text') == '行くときの4つの言い方' and block['type'] == 'h':
                group = blocks[i:i + 3]
                if ([b['type'] for b in group] == ['h', 'p', 'table']
                        and not any(b.get('lessonSupplement') for b in group)
                        and [row[0].splitlines()[0] for row in group[2]['rows']]
                        == ['म जान सक्छु।', 'जानु पर्छ।', 'जान मिल्छ?', 'मलाई जान मन छ।']):
                    del blocks[i:i + 3]
                break

    if theme == 13:
        table = next(b for b in blocks[_rule(blocks, 1)] if b['type'] == 'table')
        for row, translation in zip(table['rows'], ('私はするつもりです。', '私たちはするつもりです。', 'あの方はなさる予定です。')):
            row[1] = translation
    if theme == 4:
        for block in blocks:
            if block.get('text') == '冬は寒くなります':
                block['text'] = '冬は寒いです'

    _write_sections(blocks, theme, sections, question, answer, 'ja')


def _first_lesson_en(blocks, theme):
    goal, sections, (question, answer) = FIRST_LESSONS_EN[theme]
    blocks[0]['text'] = goal
    for block in blocks:
        if block.get('practiceRuleV3'):
            block['text'] = 'Practice focus: ' + PRACTICE_TIPS_EN[theme]
        if theme == 4 and block.get('text') == 'It gets cold in winter.':
            block['text'] = 'It’s cold in winter.'
    _write_sections(blocks, theme, sections, question, answer, 'en')


def _localized_lesson(blocks, theme, lang):
    lessons, tips, tables, label = {
        'ko': (FIRST_LESSONS_KO, PRACTICE_TIPS_KO, TABLE_GLOSSES_KO, '연습 포인트: '),
        'ar': (FIRST_LESSONS_AR, PRACTICE_TIPS_AR, TABLE_GLOSSES_AR, 'محور التدريب: '),
    }[lang]
    goal, sections, (question, answer) = lessons[theme]
    blocks[0]['text'] = goal
    for block in blocks:
        if block.get('practiceRuleV3'):
            block['text'] = label + tips[theme]
    _write_sections(blocks, theme, sections, question, answer, lang)
    for section in range(1, len(sections) + 1):
        glosses = tables.get((theme, section))
        if glosses is None:
            continue
        table, = [b for b in blocks[_rule(blocks, section)] if b['type'] == 'table']
        if len(table['rows']) != len(glosses):
            raise ValueError(f'Unexpected {lang} table in {theme}.{section}')
        for row, gloss in zip(table['rows'], glosses):
            row[-1] = gloss


def _write_sections(blocks, theme, sections, question, answer, lang):
    check, solution = {
        'ja': ('**確認**　', '**答え**　'),
        'en': ('**Check** ', '**Answer** '),
        'ko': ('**확인 문제** ', '**정답** '),
        'ar': ('**اختبر نفسك** ', '**الإجابة** '),
    }[lang]
    for number, (title, *paragraphs) in enumerate(sections, 1):
        section = _rule(blocks, number)
        tables = [b for b in blocks[section] if b['type'] == 'table']
        if len(tables) != paragraphs.count(None):
            raise ValueError(f'Unexpected comparison tables in {theme}.{number}')
        heading = dict(blocks[section.start], text=f'{number}. {title}')
        body = [tables.pop(0) if text is None else dict(_paragraph(text), l1ExampleSupport=1)
                for text in paragraphs]
        if number == len(sections):
            body.append({'type': 'p', 'text': f'{check}{question}\n{solution}{answer}',
                         'presentation': {'tone': 'teal', 'role': 'body'}, 'l1ExampleSupport': 1})
        blocks[section] = [heading, *body]

    # A reference heading switches tabs. Keep the practice tip with the check.
    if lang != 'ja' or theme <= 12:
        tip = next(i for i, b in enumerate(blocks) if b.get('practiceRuleV3'))
        check_index = next(i for i, b in enumerate(blocks) if b.get('text', '').startswith(check))
        if tip > check_index + 1:
            blocks.insert(check_index + 1, blocks.pop(tip))


def place_sections(blocks, theme, lang):
    def tr(ja, en, ko, ar):
        return {'ja': ja, 'en': en, 'ko': ko, 'ar': ar}[lang]

    def replace(number, title, *body):
        section = _rule(blocks, number)
        if section is None:
            raise ValueError(f'Missing rule {theme}.{number}')
        heading = dict(blocks[section.start], text=f'{number}. {title}')
        blocks[section] = [heading, *body]

    def append(number, *body):
        section = _rule(blocks, number)
        if section is None:
            raise ValueError(f'Missing rule {theme}.{number}')
        # Compare the authored content even if the layout pass restyled a block.
        existing = blocks[section]
        extra = [b for b in body if not any(b.get('rows', b.get('text')) ==
                                             old.get('rows', old.get('text')) for old in existing)]
        blocks[section.stop:section.stop] = extra

    def extend_explanation(number, text):
        section = _rule(blocks, number)
        paragraph = next(b for b in blocks[section] if b['type'] == 'p')
        if text not in paragraph['text']:
            paragraph['text'] += '\n' + text

    def example(ne, ja, en, ko, ar):
        return ne + '\n' + tr(ja, en, ko, ar)

    # The deleted tail sections below are taught in the indicated destinations.
    # Stop at the next section boundary so practice notes and spoken examples survive.
    retired = {3: (4, 6, 5), 8: (5,), 10: (5,), 12: (5,), 13: (5,),
               17: (5,), 19: (5,), 22: (5,)}
    for number in retired.get(theme, ()):
        section = _rule(blocks, number)
        if section is not None:
            del blocks[section]

    if theme in (2, 3, 4):
        # The cross-theme overview lives in theme 1 and appendix B. Each lesson
        # retains the person table for its own verb set.
        for i in range(1, len(blocks) - 1):
            a, b = blocks[i:i + 2]
            if (blocks[i - 1]['type'] == 'h' and a['type'] == b['type'] == 'table'
                    and a['rows'][0][0].startswith('हो /') and b['rows'][0][0].startswith('म विद्यार्थी हुँ।')):
                del blocks[i - 1:i + 2]
                break

    if theme == 3:
        append(1, _paragraph(tr(
            '**आज मौसम राम्रो छ।**（今日は天気が良いです）。राम्रो は「良い」。ここでは、いまの天気を描写しています。',
            '**आज मौसम राम्रो छ।** means “The weather is good today.” राम्रो means “good”. The sentence describes the weather as it is now.',
            '**आज मौसम राम्रो छ।**는 ‘오늘은 날씨가 좋아요’예요. राम्रो는 ‘좋은’이라는 뜻이고, 이 문장은 지금 날씨가 어떤지 말해요.',
            'تعني **आज मौसम राम्रो छ।** «الطقس جيد اليوم». تعني राम्रो «جيد»، والجملة تصف حال الطقس الآن.')))
        replace(3, tr('今の気分・準備・味を伝える', 'Describe a mood, readiness or taste now',
                      '지금의 기분·준비 상태·맛 말하기', 'وصف الشعور والاستعداد والطعم الآن'),
                _paragraph(tr('**誰・何＋状態を表す語＋छの仲間**。同じ「今の状態」でも、誰・何について話すかで文末の形が変わります。',
                              '**Person or thing + state word + a छ form.** The final form depends on who or what you are describing.',
                              '**사람·사물 + 상태를 나타내는 말 + छ 계열**. 누구 또는 무엇의 상태를 말하느냐에 따라 문장 끝이 달라져요.',
                              '**الشخص أو الشيء + كلمة تصف الحالة + صيغة من छ**. تتغيّر الصيغة الأخيرة بحسب من أو ما تصفه.')),
                _table(tr(['ネパール語', '意味'], ['Nepali', 'Meaning'], ['네팔어', '뜻'], ['النيبالية', 'المعنى']), [
                    ['म अहिले खुसी छु।', tr('私は今うれしいです。', 'I am happy now.', '저는 지금 기뻐요.', 'أنا سعيد الآن.')],
                    ['उहाँ तयार हुनुहुन्छ।', tr('その方は準備ができています。', 'They are ready (respectful, one person).',
                                               '그분은 준비가 되셨어요.', 'ذلك الشخص مستعدّ (صيغة احترام).')],
                    ['यो खाना पिरो छैन।', tr('この料理は辛くありません。', 'This food is not spicy.', '이 음식은 맵지 않아요.', 'هذا الطعام ليس حارًّا.')],
                ]),
                _paragraph(tr('**खुसी＝うれしい、तयार＝準備ができた状態、पिरो＝辛い**。この例では状態を表す語はそのままで、私には **छु**、敬意を表す उहाँ には **हुनुहुन्छ**、一つの物の否定には **छैन** を使います。',
                              '**खुसी = happy, तयार = ready, पिरो = spicy.** Use **छु** with म, **हुनुहुन्छ** with respectful उहाँ, and **छैन** to negate a state of one thing.',
                              '**खुसी＝기쁜, तयार＝준비된, पिरो＝매운**. म에는 **छु**, 높임말 उहाँ에는 **हुनुहुन्छ**, 사물 하나의 상태를 부정할 때는 **छैन**을 써요.',
                              '**खुसी = سعيد، तयार = مستعدّ، पिरो = حارّ**. مع म نستخدم **छु**، ومع उहाँ للاحترام **हुनुहुन्छ**، ولنفي حال شيء واحد نستخدم **छैन**.')))
    elif theme == 9:
        replace(4, tr('しないことを、時や頻度と一緒に言う', 'Say when or how often you do not do something',
                      '하지 않는 때나 빈도 말하기', 'اذكر متى لا تفعل شيئًا أو مدى تكرار ذلك'),
                _paragraph(tr('**आज＝今日、आइतबार＝日曜日**。同じ現在の否定でも、時間の言葉を添えると今日の予定か、毎週の習慣かが伝わります。過去の否定はテーマ12です。',
                              '**आज = today, आइतबार = Sunday.** A time word can distinguish a plan for today from a weekly routine. Theme 12 covers past negatives.',
                              '**आज＝오늘, आइतबार＝일요일**. 시간을 나타내는 말을 더하면 오늘의 일정인지 매주 반복되는 습관인지 알 수 있어요. 과거 부정은 12과에서 배워요.',
                              '**आज = اليوم، आइतबार = الأحد**. توضح كلمة الزمن هل الحديث عن خطة اليوم أم عن عادة أسبوعية. نفي الماضي في الدرس 12.')),
                _table(tr(['ネパール語', '意味'], ['Nepali', 'Meaning'], ['네팔어', '뜻'], ['النيبالية', 'المعنى']), [
                    ['म आज काम गर्दिनँ।', tr('私は今日は働きません。', 'I am not working today.', '저는 오늘 일하지 않아요.', 'لن أعمل اليوم.')],
                    ['हामी आइतबार स्कूल जाँदैनौं।', tr('私たちは日曜日は学校に行きません。', 'We do not go to school on Sundays.',
                                                        '우리는 일요일에는 학교에 가지 않아요.', 'لا نذهب إلى المدرسة أيام الأحد.')],
                ]))
    elif theme == 10:
        replace(2, tr('人称は最後に表す', 'Match the final auxiliary to the subject', '끝의 보조동사를 주어에 맞추기', 'مطابقة الفعل المساعد الأخير للفاعل'),
                _paragraph(tr('**म पढ्दै छु।**（私は今読んでいます）／**हामी पढ्दै छौं।**（私たちは今読んでいます）／**उहाँ पढ्दै हुनुहुन्छ।**（その方は今読んでいます）。この型では **पढ्दै** が共通で、最後の **छु／छौं／हुनुहुन्छ** が人称や敬意を示します。',
                              '**म पढ्दै छु।** (I am reading) / **हामी पढ्दै छौं।** (we are reading) / **उहाँ पढ्दै हुनुहुन्छ।** (they are reading, respectful singular). In this pattern, **पढ्दै** stays the same and the final **छु/छौं/हुनुहुन्छ** marks person and respect.',
                              '**म पढ्दै छु।**(저는 읽고 있어요) / **हामी पढ्दै छौं।**(우리는 읽고 있어요) / **उहाँ पढ्दै हुनुहुन्छ।**(그분은 읽고 계세요). 이 구조에서는 **पढ्दै**는 그대로 두고 끝의 **छु/छौं/हुनुहुन्छ**로 인칭과 높임을 나타내요.',
                              '**म पढ्दै छु।** (أنا أقرأ الآن) / **हामी पढ्दै छौं।** (نحن نقرأ الآن) / **उहाँ पढ्दै हुनुहुन्छ।** (ذلك الشخص يقرأ الآن، باحترام). تبقى **पढ्दै** كما هي، وتبيّن الصيغة الأخيرة **छु/छौं/हुनुहुन्छ** الشخص والاحترام.')))
        replace(4, tr('今していない：-दै＋छैन', 'An action not in progress: -दै + छैन', '지금 하고 있지 않다: -दै + छैन', 'نفي الفعل الجاري الآن: -दै مع छैन'),
                _paragraph(tr('**पढ्दै छैनँ** は「私は今読んでいません」。**पढ्दै** をそのままにして、補助動詞を **छु → छैनँ** にします。ふだん読まないなら **पढ्दिनँ**。過去の「読んでいる途中だった」はテーマ16の比較表で確認できます。',
                              '**पढ्दै छैनँ** means “I am not reading now.” Keep **पढ्दै** and change the auxiliary **छु → छैनँ**. For not reading as a habit, use **पढ्दिनँ**. Theme 16 compares this construction with an action that was in progress in the past.',
                              '**पढ्दै छैनँ**는 ‘저는 지금 읽고 있지 않아요’예요. **पढ्दै**는 그대로 두고 보조동사 **छु → छैनँ**만 바꿔요. 평소에 읽지 않는다면 **पढ्दिनँ**예요. 과거에 읽고 있던 상황은 16과의 비교표에서 확인해 보세요.',
                              'تعني **पढ्दै छैनँ** «أنا لا أقرأ الآن». أبقِ **पढ्दै** وغيّر الفعل المساعد **छु → छैनँ**. وللتعبير عن عادة عدم القراءة استخدم **पढ्दिनँ**. يقارن الدرس 16 هذه الصيغة بصيغة الفعل الذي كان جاريًا في الماضي.')))
    elif theme == 15:
        replace(1, tr('-एको＋छ系：今につながる結果や経験', '-एको + छ: a result or experience relevant now',
                      '-एको + छ: 지금과 이어지는 결과나 경험', '-एको مع छ: نتيجة أو خبرة ترتبط بالحاضر'),
                _paragraph(tr('**गरेको छु**（済ませてある）、**पढेको छु**（読んだことがある）、**गएको छु**（行ったことがある）などは、済んだことを今の結果や経験につなげます。**गरेँ** は、ある時に「した」という出来事を述べる単純過去です。\n**मलाई निद्रा लागेको छ।**（私は眠くなっていて、今も眠いです）。ここでは **लागेको＋छ** が、眠気が生じた後の今の状態を表します。',
                              '**गरेको छु** (I have done it), **पढेको छु** (I have read it) and **गएको छु** (I have gone/been) connect something completed to a present result or experience. **गरेँ** reports an event in the simple past.\n**मलाई निद्रा लागेको छ।** (I am feeling sleepy.) Here **लागेको + छ** expresses the resulting feeling now.',
                              '**गरेको छु**(해 두었어요), **पढेको छु**(읽어 본 적이 있어요), **गएको छु**(가 본 적이 있어요)는 끝난 일이 지금의 결과나 경험과 이어짐을 나타내요. **गरेँ**은 단순 과거로 그때 한 일을 말해요.\n**मलाई निद्रा लागेको छ।**(지금 졸려요). **लागेको + छ**는 졸음이 생겨 지금도 느끼는 상태를 나타내요.',
                              'تربط **गरेको छु** (قد فعلت ذلك) و**पढेको छु** (قد قرأته) و**गएको छु** (قد ذهبت) ما اكتمل بنتيجة أو خبرة حاضرة. أمّا **गरेँ** فتروي حدثًا في الماضي البسيط.\n**मलाई निद्रा लागेको छ।** (أشعر بالنعاس الآن). تدلّ **लागेको + छ** هنا على الإحساس الناتج الذي يبقى في الحاضر.')))
    elif theme == 4:
        replace(1, tr('今日は寒い・冬は寒い｜छ と हुन्छ', 'Cold today or cold in winter? छ and हुन्छ',
                      '오늘은 추워요·겨울에는 추워요｜छ와 हुन्छ', 'البرد اليوم وفي الشتاء: छ و हुन्छ'),
                _table(tr(['場面', '例文と意味'], ['Situation', 'Example and meaning'], ['상황', '예문과 뜻'], ['السياق', 'المثال ومعناه']), [
                    [tr('外に出て、今日の天気を話す', 'Step outside and describe today', '밖에 나와 오늘 날씨 말하기', 'تخرج وتصف طقس اليوم'),
                     example('आज चिसो छ।', '今日は寒いです。今日の状態を伝える **छ**。',
                             'It’s cold today. **छ** describes today’s conditions.', '오늘은 추워요. **छ**는 오늘의 상태를 나타내요.',
                             'الجو بارد اليوم. تصف **छ** حالة الطقس اليوم.')],
                    [tr('旅行に来る人に冬の気候を教える', 'Explain winter weather to a visitor', '여행자에게 겨울 날씨 알려 주기', 'تشرح طقس الشتاء لزائر'),
                     example('जाडोमा चिसो हुन्छ।', '冬は寒いです。冬になるとたいていそうなる、という季節の傾向を表す **हुन्छ**。',
                             'It’s cold in winter. **हुन्छ** describes what usually happens in that season.',
                             '겨울에는 추워요. **हुन्छ**는 그 계절이면 대체로 어떤지 나타내요.',
                             'يكون الجو باردًا في الشتاء. تدلّ **हुन्छ** على ما يحدث عادةً في هذا الفصل.')],
                    [tr('冬の傾向と今日の天気を続けて話す', 'Describe the season, then today', '겨울철 날씨와 오늘 날씨를 이어 말하기', 'تصف الشتاء عمومًا ثمّ طقس اليوم'),
                     example('यहाँ जाडोमा चिसो हुन्छ। तर आज त्यति चिसो छैन।', 'ここは冬は寒いです。でも、今日はそれほど寒くありません。今日の状態を否定する **छैन**。',
                             'It’s cold here in winter, but it’s not that cold today. **छैन** negates the description of today.',
                             '여기는 겨울에 추워요. 하지만 오늘은 그렇게 춥지 않아요. **छैन**은 오늘의 상태를 부정해요.',
                             'يكون الجو باردًا هنا في الشتاء، لكنه اليوم ليس باردًا إلى هذا الحدّ. تنفي **छैन** وصف حال الطقس اليوم.')],
                ]),
                _paragraph(tr('**आज＝今日、जाडोमा＝冬に（जाडो＋मा）、चिसो＝寒い・冷たい**。冬の気候を話す場面では **चिसो हुन्छ** を「冬は寒い」と訳すと自然です。\n「良い」でも同じように、**आज यहाँको मौसम राम्रो छ।**（今日はここの天気が良いです）と、**वसन्तमा यहाँको मौसम राम्रो हुन्छ।**（春はここではたいてい天気が良いです）を言い分けます。**अभ्यासले उच्चारण अझ राम्रो हुन्छ।**（練習すると発音がもっと良くなります）のように、**हुन्छ** は変化も表せます。',
                              '**आज = today, जाडोमा = in winter (जाडो + मा), चिसो = cold.** When describing the climate, “it’s cold in winter” is a natural translation of **जाडोमा चिसो हुन्छ।**\nThe same choice applies to “good”: **आज यहाँको मौसम राम्रो छ।** (The weather here is good today.) and **वसन्तमा यहाँको मौसम राम्रो हुन्छ।** (The weather here is usually good in spring.) **हुन्छ** can also describe a change: **अभ्यासले उच्चारण अझ राम्रो हुन्छ।** (With practice, pronunciation gets better.)',
                              '**आज＝오늘, जाडोमा＝겨울에(जाडो＋मा), चिसो＝춥다·차갑다**. 겨울철 기후를 말할 때 **जाडोमा चिसो हुन्छ।**는 ‘겨울에는 추워요’라고 옮기면 자연스러워요.\n‘좋다’도 마찬가지예요. **आज यहाँको मौसम राम्रो छ।**는 ‘오늘은 이곳 날씨가 좋아요’, **वसन्तमा यहाँको मौसम राम्रो हुन्छ।**는 ‘봄에는 이곳 날씨가 대체로 좋아요’예요. **अभ्यासले उच्चारण अझ राम्रो हुन्छ।**(연습하면 발음이 더 좋아져요)처럼 **हुन्छ**는 변화도 나타낼 수 있어요.',
                              '**आज = اليوم، जाडोमा = في الشتاء (जाडो + मा)، चिसो = بارد**. وعند وصف المناخ تعني **जाडोमा चिसो हुन्छ।** «يكون الجو باردًا في الشتاء».\nوينطبق الاختيار نفسه على وصف الجو الجميل: **आज यहाँको मौसम राम्रो छ।** «الطقس هنا جيّد اليوم»، و**वसन्तमा यहाँको मौसम राम्रो हुन्छ।** «يكون الطقس هنا جيّدًا عادةً في الربيع». وقد تدلّ **हुन्छ** على التغيّر أيضًا: **अभ्यासले उच्चारण अझ राम्रो हुन्छ।** «يتحسّن النطق مع التمرين».')))
        append(4, _paragraph(tr('職業に就く変化には **बन्नु** も使います。**उहाँ डाक्टर बन्नुभयो।** は「あの方は医者になりました」です。',
                                'For a change of profession, **बन्नु** means “become”. **उहाँ डाक्टर बन्नुभयो।** means “They became a doctor” (respectful singular).',
                                '직업을 갖게 되는 변화에는 **बन्नु**도 써요. **उहाँ डाक्टर बन्नुभयो।**는 ‘그분은 의사가 되셨어요’예요.',
                                'عند الحديث عمّا أصبح عليه الشخص من حيث المهنة، يُستعمل أيضًا **बन्नु**. تعني **उहाँ डाक्टर बन्नुभयो।** «أصبح طبيبًا» بصيغة الاحترام.')))
        replace(5, tr('出来事の始まり｜कहिले सुरु हुन्छ?', 'When does an event start?', '언제 시작해요?', 'متى يبدأ الحدث؟'),
                _paragraph(tr('**काम कहिले शुरू हुन्छ?**（仕事はいつ始まりますか）。**सुरु हुन्छ** は「始まる」。कहिले（いつ）を時刻に替えると、**काम नौ बजे सुरु हुन्छ।**（仕事は9時に始まります）。सुरु は例題のように शुरू とも書きます。',
                              '**काम कहिले शुरू हुन्छ?** means “When does work start?” **सुरु हुन्छ** means “starts”. Replace कहिले (“when”) with a time: **काम नौ बजे सुरु हुन्छ।** means “Work starts at nine.” सुरु is also written शुरू.',
                              '**काम कहिले शुरू हुन्छ?**는 ‘일은 언제 시작해요?’예요. **सुरु हुन्छ**는 ‘시작되다’예요. कहिले(언제) 자리에 시각을 넣으면 **काम नौ बजे सुरु हुन्छ।**(일은 아홉 시에 시작해요)가 돼요. सुरु를 शुरू라고도 써요.',
                              'تعني **काम कहिले शुरू हुन्छ?** «متى يبدأ العمل؟». وتعني **सुरु हुन्छ** «يبدأ». ضع الوقت مكان कहिले «متى»: **काम नौ बजे सुरु हुन्छ।** «يبدأ العمل في التاسعة». وتُكتب सुरु أيضًا शुरू.')))
    elif theme == 6:
        blocks[_rule(blocks, 4).start]['text'] = tr('4. कति・कहिले｜数・時刻・所要時間・費用', '4. कति and कहिले: number, time, duration and cost',
                                                  '4. कति와 कहिले｜수량·시각·소요 시간·비용', '4. कति وकहिले: العدد والوقت والمدّة والتكلفة')
        append(4, _paragraph(tr('時間・費用を尋ねるときは **कति＋時間やお金の語＋लाग्छ?**。कति の部分を数字に替えると、そのまま答えになります。',
                                'Ask about time or cost with **कति + a time or money word + लाग्छ?** In the answer, give a number and its unit.',
                                '시간이나 비용은 **कति + 시간이나 돈을 나타내는 말 + लाग्छ?**로 물어요. 답할 때는 수와 단위를 넣어요.',
                                'للسؤال عن المدّة أو التكلفة استخدم **कति + كلمة للوقت أو المال + लाग्छ?**. وفي الجواب اذكر العدد ووحدته.')),
               _table(tr(['質問', '答え'], ['Question', 'Answer'], ['질문', '대답'], ['السؤال', 'الجواب']), [
                   [example('कति समय लाग्छ?', 'どのくらい時間がかかりますか。', 'How long does it take?', '시간이 얼마나 걸려요?', 'كم يستغرق من الوقت؟'),
                    example('एक घण्टा लाग्छ।', '1時間かかります。', 'It takes one hour.', '한 시간 걸려요.', 'يستغرق ساعة واحدة.')],
                   [example('कति पैसा लाग्छ?', 'いくらかかりますか。', 'How much does it cost?', '얼마 들어요?', 'كم يكلّف؟'),
                    example('एक सय रुपैयाँ लाग्छ।', '100ルピーかかります。', 'It costs one hundred rupees.', '100루피 들어요.', 'يكلّف مئة روبية.')],
               ]),
               _paragraph(tr('実際にかかった時間なら **एक घण्टा लाग्यो।**（1時間かかりました）。質問も **कति समय लाग्यो?**（どのくらいかかりましたか）になります。',
                             'For time already spent, ask **कति समय लाग्यो?** (“How long did it take?”). Answer **एक घण्टा लाग्यो।** (“It took one hour.”).',
                             '이미 걸린 시간은 **कति समय लाग्यो?**(얼마나 걸렸어요?)라고 물어요. **एक घण्टा लाग्यो।**는 ‘한 시간 걸렸어요’예요.',
                             'عن المدّة التي استغرقها الأمر بالفعل، اسأل **कति समय लाग्यो?** «كم استغرق؟». والجواب **एक घण्टा लाग्यो।** «استغرق ساعة».')))
    elif theme == 11:
        replace(5, tr('行った・いた｜गएँ と थिएँ', 'Went or was there? गएँ and थिएँ', '갔어요·있었어요｜गएँ와 थिएँ', 'ذهبتُ أو كنتُ هناك؟ गएँ وथिएँ'),
                _paragraph(tr('**म घर गएँ।**（私は家に帰りました）は移動。**म घरमा थिएँ।**（私は家にいました）はその時の居場所です。どちらも主語は म。家にいた文では場所に **मा** が付きます。',
                              '**म घर गएँ।** means “I went home”, a movement. **म घरमा थिएँ।** means “I was at home”, a past location. Both use म; the location in the second sentence takes **मा**.',
                              '**म घर गएँ।**(집에 갔어요)는 이동, **म घरमा थिएँ।**(집에 있었어요)는 그때의 위치예요. 두 문장 모두 주어는 म이고, 위치를 나타낼 때 घर에 **मा**가 붙어요.',
                              'تعني **म घर गएँ।** «ذهبتُ إلى البيت» وتصف حركة. وتعني **म घरमा थिएँ।** «كنتُ في البيت» وتحدّد مكاني حينها. الفاعل म في الجملتين ويأخذ المكان **मा** في الثانية.')))
        extend_explanation(4, tr('**मलाई भोक लाग्यो।**（おなかがすきました）では、空腹を感じた人に **लाई** が付きます。**लाग्यो** は空腹になった出来事を表す単純過去です。',
                                '**मलाई भोक लाग्यो।** means “I got hungry.” **लाई** marks the person who felt it. The simple past **लाग्यो** reports that the feeling arose.',
                                '**मलाई भोक लाग्यो।**는 ‘배가 고파졌어요’예요. 배고픔을 느낀 사람에게 **लाई**가 붙어요. **लाग्यो**는 배가 고파진 일을 말하는 단순 과거형이에요.',
                                'تعني **मलाई भोक लाग्यो।** «شعرت بالجوع». تلحق **लाई** بالشخص الذي شعر به. وتروي صيغة الماضي البسيط **लाग्यो** حدوث الإحساس.'))
    elif theme == 12:
        extend_explanation(1, tr('**मैले काम गरिनँ।**／**मैले काम गरेनँ।** は、どちらも「私は仕事をしませんでした」。二つの過去否定を文の中で聞き比べましょう。',
                                '**मैले काम गरिनँ।** and **मैले काम गरेनँ।** both mean “I did not work.” Compare the two past negative forms in a sentence.',
                                '**मैले काम गरिनँ।**와 **मैले काम गरेनँ।**는 모두 ‘저는 일하지 않았어요’예요. 문장 속에서 두 과거 부정형을 비교해 보세요.',
                                'تعني كلٌّ من **मैले काम गरिनँ।** و**मैले काम गरेनँ।** «لم أعمل». قارن صيغتي نفي الماضي في الجملة.'))
    elif theme == 23:
        replace(1, tr('形容詞は名詞の前、性質を述べるときは छ の前', 'Put adjectives before nouns or before छ to describe a quality',
                      '형용사는 명사 앞에, 성질을 말할 때는 छ 앞에', 'تأتي الصفة قبل الاسم، أو قبل छ عند وصف الحال'),
                _paragraph(tr('**यो राम्रो किताब हो।** は「これは良い本です」。**राम्रो किताब（良い本）**では、राम्रो が名詞 किताब のすぐ前にあります。\n**यो किताब राम्रो छ।** は「この本は良いです」。何について話すかを **यो किताब** で先に示し、**राम्रो छ** でその性質を述べます。どちらの文でも राम्रो が説明するのは किताब です。',
                              '**यो राम्रो किताब हो।** means “This is a good book.” In **राम्रो किताब** (“a good book”), राम्रो goes immediately before the noun किताब.\n**यो किताब राम्रो छ।** means “This book is good.” Put **यो किताब** first as the subject, then give its quality with **राम्रो छ**. In both sentences राम्रो describes किताब.',
                              '**यो राम्रो किताब हो।**는 ‘이것은 좋은 책이에요’예요. **राम्रो किताब**(좋은 책)에서 राम्रो는 명사 किताब 바로 앞에 와요.\n**यो किताब राम्रो छ।**는 ‘이 책은 좋아요’예요. **यो किताब**을 먼저 말하고 **राम्रो छ**로 성질을 설명해요. 두 문장 모두 राम्रो가 설명하는 말은 किताब이에요.',
                              'تعني **यो राम्रो किताब हो।** «هذا كتاب جيّد». في **राम्रो किताब** «كتاب جيّد» تسبق الصفة राम्रो الاسم किताब مباشرةً.\nوتعني **यो किताब राम्रो छ।** «هذا الكتاب جيّد». يأتي **यो किताब** أولًا، ثم نصفه بـ **राम्रो छ**. تصف राम्रो الاسم किताब في الجملتين.')))
    elif theme == 26:
        replace(2, tr('तर：二つの事実を対比する', 'Use तर to contrast two facts', 'तर: 두 사실을 대조하기', 'المقابلة بين حقيقتين بـ तर'),
                _paragraph(tr('**यो राम्रो छ तर महँगो छ।**（これは良いですが、高いです）。**राम्रो छ** と **महँगो छ** の間に **तर** を置き、良さと値段を対比します。単に二つを足すなら **र**。例題に出る **पनि** は「も」を加える語で、置き方はテーマ24で扱います。',
                              '**यो राम्रो छ तर महँगो छ।** means “It is good, but it is expensive.” Put **तर** between **राम्रो छ** and **महँगो छ** to contrast quality and price. Use **र** simply to add one fact to another. **पनि** (“also”) appears in some examples; theme 24 explains where it goes.',
                              '**यो राम्रो छ तर महँगो छ।**는 ‘이것은 좋지만 비싸요’예요. **राम्रो छ**와 **महँगो छ** 사이에 **तर**를 넣어 품질과 가격을 대조해요. 단순히 내용을 더할 때는 **र**를 써요. 예문의 **पनि**는 ‘도’이고, 위치는 24과에서 배워요.',
                              'تعني **यो राम्रो छ तर महँगो छ।** «هذا جيّد، لكنه غالٍ». ضع **तर** بين **राम्रो छ** و**महँगो छ** للمقابلة بين الجودة والسعر. ولإضافة حقيقة إلى أخرى استخدم **र**. وترد **पनि** بمعنى «أيضًا» في بعض الأمثلة؛ يشرح الدرس 24 موضعها.')))
        replace(4, tr('名詞で理由を伝える｜का कारण', 'Give a cause with a noun and का कारण', '명사로 이유 말하기｜का कारण', 'ذكر السبب باسم يتبعه का कारण'),
                _paragraph(tr('**वर्षाका कारण बाटो बन्द छ।**（雨のため、道が通れません）。वर्षा は「雨」。名詞に **का कारण** を続けて原因を示します。動作で理由を言う **पानी परेकोले**（雨が降ったので）と比べましょう。',
                              '**वर्षाका कारण बाटो बन्द छ।** means “The road is closed because of the rain.” वर्षा is the noun “rain”. Use **का कारण** after a noun to give a cause. Compare **पानी परेकोले** (“because it rained”), which gives the cause as an event.',
                              '**वर्षाका कारण बाटो बन्द छ।**는 ‘비 때문에 길이 막혀 있어요’예요. वर्षा는 ‘비’라는 명사예요. 명사 뒤에 **का कारण**을 붙여 원인을 말해요. **पानी परेकोले**(비가 와서)는 사건으로 원인을 말해요.',
                              'تعني **वर्षाका कारण बाटो बन्द छ।** «الطريق مغلق بسبب المطر». वर्षा اسم بمعنى «المطر»، وبعد الاسم تأتي **का कारण** لذكر السبب. وقارنها بـ **पानी परेकोले** «لأن المطر هطل»، حيث السبب حدث.')))
    elif theme == 29:
        append(1, _paragraph(tr('今している動作で人を指すなら **पढिरहेको मान्छे**（本を読んでいる人）。**मान्छे पढिरहेको छ।**（その人は本を読んでいます）を名詞の説明にすると、पढिरहेको が मान्छे の前に来て、文末の छ は外れます。',
                                'To identify someone by an action in progress, say **पढिरहेको मान्छे** (“the person who is reading”). Compare **मान्छे पढिरहेको छ।** (“The person is reading.”). In the noun phrase, पढिरहेको comes before मान्छे and the final छ drops out.',
                                '지금 하는 행동으로 사람을 가리킬 때는 **पढिरहेको मान्छे**(읽고 있는 사람)라고 해요. **मान्छे पढिरहेको छ।**(그 사람이 읽고 있어요)와 비교해 보세요. 명사를 꾸밀 때는 पढिरहेको가 मान्छे 앞에 오고 문장 끝의 छ는 빠져요.',
                                'للإشارة إلى شخص بما يفعله الآن قل **पढिरहेको मान्छे** «الشخص الذي يقرأ». وقارنها بالجملة **मान्छे पढिरहेको छ।** «الشخص يقرأ الآن». عند وصف الاسم تأتي पढिरहेको قبل मान्छे وتسقط छ الأخيرة.')))
    elif theme == 32:
        replace(4, tr('行った人か、伝えた経路か', 'Who did it, or through whom?', '한 사람일까요, 전달 경로일까요?', 'مَن قام بالفعل، وعبر مَن انتقل الخبر؟'),
                _table(tr(['例文', '誰が何をした？'], ['Example', 'Who did what?'], ['예문', '누가 무엇을 했나요?'], ['المثال', 'مَن فعل ماذا؟']), [
                    [example('यो पत्र शिक्षकद्वारा लेखिएको हो।', 'この手紙は先生によって書かれました。', 'This letter was written by the teacher.', '이 편지는 선생님이 쓰신 거예요.', 'كُتبت هذه الرسالة على يد المعلّم.'),
                     tr('書いた人は先生。द्वारा が書き手を示す受動の文です。', 'The teacher wrote it. द्वारा introduces the writer in a passive sentence.', '쓴 사람은 선생님이에요. 수동문에서 द्वारा가 행위자를 나타내요.', 'المعلّم هو مَن كتبها. تُعرّف द्वारा بالكاتب في جملة مبنية للمجهول.')],
                    [example('मैले साथीमार्फत खबर पठाएँ।', '私は友達を通じて知らせを送りました。', 'I sent the news through a friend.', '저는 친구를 통해 소식을 보냈어요.', 'أرسلتُ الخبر عن طريق صديق.'),
                     tr('送った人は私。友達は仲介者です。経路を表す मार्फत はテーマ5でも確認できます。', 'I sent it. The friend was the intermediary. See theme 5 for मार्फत as a route or channel.', '보낸 사람은 저이고 친구는 중간에서 전해 준 사람이에요. 경로를 나타내는 मार्फत는 테마 5에서도 볼 수 있어요.', 'أنا مَن أرسل الخبر، والصديق وسيط. يرد استعمال मार्फत لبيان الوسيلة في الدرس 5 أيضًا.')],
                ]))
    elif theme == 34:
        replace(1, tr('話した本人の状態を伝える：आफू＋भएको', 'Report how the speaker was: आफू + भएको',
                      '말한 사람의 상태를 전하기: आफू + भएको', 'نقل حال المتكلّم: आफू مع भएको'),
                _paragraph(tr('**उहाँले आफू बिरामी भएको बताउनुभयो।**（その方は自分が病気だと伝えました）。**आफू** は話した本人、**बिरामी भएको** は「病気であること」。**उहाँले＋伝える内容＋बताउनुभयो** の順で、話した内容を伝え手の言葉にまとめます。本人の言葉を引用する形は次の節で比べます。',
                              '**उहाँले आफू बिरामी भएको बताउनुभयो।** means “They said that they were ill.” **आफू** refers to the original speaker, and **बिरामी भएको** means “being ill”. Put the reported content between **उहाँले** and **बताउनुभयो**. The next section compares this with quoting the speaker’s words directly.',
                              '**उहाँले आफू बिरामी भएको बताउनुभयो।**는 ‘그분은 자신이 아프다고 말씀하셨어요’예요. **आफू**는 말한 본인이고 **बिरामी भएको**는 ‘아프다는 것’이에요. **उहाँले**와 **बताउनुभयो** 사이에 전할 내용을 넣어요. 다음 절에서 직접 인용과 비교해요.',
                              'تعني **उहाँले आफू बिरामी भएको बताउनुभयो।** «ذكر ذلك الشخص أنه مريض». تشير **आफू** إلى المتكلّم الأصلي، وتعني **बिरामी भएको** «كونه مريضًا». يوضع مضمون الكلام بين **उहाँले** و**बताउनुभयो**. يقارن القسم التالي هذا الأسلوب بالاقتباس المباشر.')))
        replace(5, tr('発言した時から見た「明日」', 'Whose “tomorrow” are you reporting?', '누가 말한 날을 기준으로 한 ‘내일’일까요?', '«غدًا» بالنسبة إلى أيّ يوم؟'),
                _paragraph(tr('**शिक्षकले «भोलि परीक्षा छ» भन्नुभयो।**（先生は「明日、試験があります」と言いました）。भोलि は先生が話した日の翌日です。月曜の発言なら試験は火曜。後で伝えるときは **मङ्गलबार**（火曜日）のように曜日を言うと明確です。',
                              '**शिक्षकले «भोलि परीक्षा छ» भन्नुभयो।** means “The teacher said, ‘There is an exam tomorrow.’” भोलि is the day after the teacher spoke. If that was Monday, the exam is Tuesday. When retelling it later, **मङ्गलबार** (“Tuesday”) makes the day clear.',
                              '**शिक्षकले «भोलि परीक्षा छ» भन्नुभयो।**는 ‘선생님이 “내일 시험이 있어요”라고 하셨어요’예요. भोलि는 선생님이 말한 날의 다음 날이에요. 월요일에 하신 말이면 시험은 화요일이죠. 나중에 전할 때는 **मङ्गलबार**(화요일)처럼 요일을 말하면 분명해져요.',
                              'تعني **शिक्षकले «भोलि परीक्षा छ» भन्नुभयो।** «قال المعلّم: غدًا امتحان». تشير भोलि إلى اليوم التالي لكلام المعلّم. فإذا قال ذلك يوم الاثنين فالامتحان يوم الثلاثاء. وعند نقل الخبر لاحقًا يمكنك تحديد اليوم بقول **मङ्गलबार** «الثلاثاء».')),
                _paragraph(tr('一度の発言は **भन्नुभयो**（おっしゃった）。例題の **भन्ने गर्नुहुन्थ्यो**（よくおっしゃっていた）のように、繰り返し伝えたことは報告する側の動詞で表します。習慣過去の作り方はテーマ14です。',
                              '**भन्नुभयो** reports one occasion (“said”). **भन्ने गर्नुहुन्थ्यो** (“used to say”) marks repeated advice in the reporting verb. Theme 14 explains past habits.',
                              '한 번 하신 말씀은 **भन्नुभयो**(말씀하셨어요), 반복해서 하시던 말씀은 예문의 **भन्ने गर्नुहुन्थ्यो**(자주 말씀하시곤 했어요)처럼 인용 밖의 동사로 나타내요. 과거 습관형은 테마 14에서 배워요.',
                              'للحديث عن قولٍ في مناسبة واحدة نستخدم **भन्नुभयो** «قال». وفي **भन्ने गर्नुहुन्थ्यो** «كان يقول عادةً» يدلّ فعل نقل الكلام على التكرار. يشرح الدرس 14 صيغة العادة في الماضي.')))
    language = ('ja', 'en', 'ko', 'ar').index(lang)
    for (target, number), entry in COMPARISONS.items():
        if target == theme:
            section = _rule(blocks, number)
            if section is None:
                raise ValueError(f'Missing comparison section {theme}.{number}')
            title = blocks[section.start]['text'].split('. ', 1)[1]
            rows = [[row[0], row[language + 1]] for row in entry['examples']]
            replace(number, title, _paragraph(entry['rule'][language]),
                    _table(tr(['例文', '意味'], ['Example', 'Meaning'], ['예문', '뜻'], ['المثال', 'المعنى']), rows))
    if lang == 'ja' and theme in FIRST_LESSONS_JA:
        _first_lesson_ja(blocks, theme)
    elif lang == 'en' and theme in FIRST_LESSONS_EN:
        _first_lesson_en(blocks, theme)
    elif lang in ('ko', 'ar'):
        _localized_lesson(blocks, theme, lang)
    return blocks
