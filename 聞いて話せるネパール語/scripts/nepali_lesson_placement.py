"""Editorial placement of grammar explanations in all four learner languages."""
import json
from pathlib import Path


COMPARISONS = {
    tuple(map(int, entry['section'].split('.'))): entry
    for entry in json.loads((Path(__file__).resolve().parents[1] /
        '文法教材/grammar_comparison_tables.json').read_text(encoding='utf-8'))
}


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

    if theme in (3, 4):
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
    elif theme == 4:
        replace(1, tr('राम्रो छ と राम्रो हुन्छ｜今・いつも・変化', 'राम्रो छ and राम्रो हुन्छ: now, usually, or after a change',
                      'राम्रो छ와 राम्रो हुन्छ｜현재 상태·평소·변화', 'राम्रो छ وराम्रो हुन्छ: الحالة الآن والمعتاد والتغيّر'),
                _table(tr(['場面', '例文と意味'], ['Situation', 'Example and meaning'], ['상황', '예문과 뜻'], ['السياق', 'المثال ومعناه']), [
                    [tr('今の状態', 'Now', '지금 상태', 'الحالة الآن'), example('आज यहाँको मौसम राम्रो छ।', '今日はここの天気が良いです。', 'The weather here is good today.', '오늘은 이곳 날씨가 좋아요.', 'الطقس هنا جيد اليوم.')],
                    [tr('季節の傾向', 'A seasonal pattern', '계절의 경향', 'ما يحدث عادةً'), example('वसन्तमा यहाँको मौसम राम्रो हुन्छ।', '春はここではたいてい天気が良いです。', 'The weather here is usually good in spring.', '봄에는 이곳 날씨가 대체로 좋아요.', 'يكون الطقس هنا جيدًا عادةً في الربيع.')],
                    [tr('前より良くなる', 'A change for the better', '전보다 좋아지는 변화', 'تغيّر نحو الأفضل'), example('अभ्यासले उच्चारण अझ राम्रो हुन्छ।', '練習すると、発音がもっと良くなります。', 'With practice, pronunciation gets better.', '연습하면 발음이 더 좋아져요.', 'يتحسّن النطق أكثر مع التمرين.')],
                ]),
                _paragraph(tr('同じ **राम्रो हुन्छ** でも、वसन्तमा（春には）を添えると季節の傾向を、अझ（もっと）を添えた発音の例では前より良くなる変化を伝えます。',
                              'Both examples use **राम्रो हुन्छ**. वसन्तमा (“in spring”) points to a seasonal pattern. In the pronunciation example, अझ (“even more”) signals improvement.',
                              '두 예문 모두 **राम्रो हुन्छ**를 써요. वसन्तमा(봄에는)는 계절의 경향을, 발음 예문의 अझ(더)는 전보다 좋아지는 변화를 보여 줘요.',
                              'تظهر **राम्रो हुन्छ** في المثالين. مع वसन्तमा «في الربيع» تعبّر عن حال معتادة في ذلك الفصل، ومع अझ «أكثر» في مثال النطق تعبّر عن تحسّن.')))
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
    elif theme == 26:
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
    return blocks
