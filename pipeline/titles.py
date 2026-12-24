"""Unit titles and Can-Do lines, written per language.

The curriculum's units are frequency bands, not topics, so a title cannot be
derived from the word list: 414 of the 535 units have no dominant subject.  A
unit that does have one gets the subject's name in its own language; the rest
get an honest band title ("Everyday words, 3") with a Can-Do that says what the
learner can do with those words.  Every string here is written for this
product, in the language it is shown in; nothing is machine translated.

The grammar line is left empty on purpose: these units teach vocabulary, and a
grammar label over a word band was the thing that read wrong before.
"""

import re
from collections import Counter

THEME_LABEL = {
 'en': {'people':'People and family','greeting':'Greetings and polite words','food':'Food and drink','time':'Time and days','home':'Home and rooms','city':'Town and places','travel':'Getting around','work':'Work and money','body':'Body and health','mind':'Thinking and feeling','nature':'Nature and weather','action':'Everyday actions'},
 'ar': {'people':'الناس والعائلة','greeting':'التحيات وكلمات المجاملة','food':'الطعام والشراب','time':'الوقت والأيام','home':'البيت والغرف','city':'المدينة والأماكن','travel':'التنقّل','work':'العمل والمال','body':'الجسم والصحة','mind':'التفكير والشعور','nature':'الطبيعة والطقس','action':'أفعال يومية'},
 'de': {'people':'Menschen und Familie','greeting':'Begrüßungen und Höflichkeit','food':'Essen und Trinken','time':'Zeit und Tage','home':'Zuhause und Räume','city':'Stadt und Orte','travel':'Unterwegs sein','work':'Arbeit und Geld','body':'Körper und Gesundheit','mind':'Denken und Fühlen','nature':'Natur und Wetter','action':'Alltagshandlungen'},
 'es': {'people':'Personas y familia','greeting':'Saludos y cortesía','food':'Comida y bebida','time':'El tiempo y los días','home':'Casa y habitaciones','city':'Ciudad y lugares','travel':'Cómo moverse','work':'Trabajo y dinero','body':'Cuerpo y salud','mind':'Pensar y sentir','nature':'Naturaleza y clima','action':'Acciones cotidianas'},
 'fr': {'people':'Les gens et la famille','greeting':'Salutations et politesse','food':'Manger et boire','time':'Le temps et les jours','home':'La maison et les pièces','city':'La ville et les lieux','travel':'Se déplacer','work':"Le travail et l'argent",'body':'Le corps et la santé','mind':'Penser et ressentir','nature':"La nature et le temps qu'il fait",'action':'Les actions du quotidien'},
 'it': {'people':'Persone e famiglia','greeting':'Saluti e cortesia','food':'Cibo e bevande','time':'Il tempo e i giorni','home':'Casa e stanze','city':'Città e luoghi','travel':'Spostarsi','work':'Lavoro e denaro','body':'Corpo e salute','mind':'Pensare e sentire','nature':'Natura e tempo atmosferico','action':'Azioni di ogni giorno'},
 'pt': {'people':'Pessoas e família','greeting':'Saudações e cortesia','food':'Comida e bebida','time':'O tempo e os dias','home':'Casa e divisões','city':'Cidade e lugares','travel':'Deslocar-se','work':'Trabalho e dinheiro','body':'Corpo e saúde','mind':'Pensar e sentir','nature':'Natureza e clima','action':'Ações do dia a dia'},
 'ru': {'people':'Люди и семья','greeting':'Приветствия и вежливость','food':'Еда и напитки','time':'Время и дни','home':'Дом и комнаты','city':'Город и места','travel':'Как добраться','work':'Работа и деньги','body':'Тело и здоровье','mind':'Мысли и чувства','nature':'Природа и погода','action':'Повседневные действия'},
 'tr': {'people':'İnsanlar ve aile','greeting':'Selamlaşma ve nezaket','food':'Yemek ve içecek','time':'Zaman ve günler','home':'Ev ve odalar','city':'Şehir ve yerler','travel':'Yolculuk','work':'İş ve para','body':'Beden ve sağlık','mind':'Düşünmek ve hissetmek','nature':'Doğa ve hava','action':'Günlük eylemler'},
 'ja': {'people':'人と家族','greeting':'あいさつと丁寧な言葉','food':'食べ物と飲み物','time':'時間と日','home':'家と部屋','city':'町と場所','travel':'移動','work':'仕事とお金','body':'体と健康','mind':'考えと気持ち','nature':'自然と天気','action':'毎日の動作'},
 'ko': {'people':'사람과 가족','greeting':'인사와 예의','food':'음식과 음료','time':'시간과 날','home':'집과 방','city':'도시와 장소','travel':'이동','work':'일과 돈','body':'몸과 건강','mind':'생각과 감정','nature':'자연과 날씨','action':'일상 동작'},
 'zh': {'people':'人与家人','greeting':'问候与礼貌','food':'饮食','time':'时间与日子','home':'家与房间','city':'城市与场所','travel':'出行','work':'工作与金钱','body':'身体与健康','mind':'思考与感受','nature':'自然与天气','action':'日常动作'},
}

BAND_TITLE = {'en':'Everyday words','ar':'كلمات يومية','de':'Alltagswörter','es':'Palabras de cada día','fr':'Mots du quotidien','it':'Parole di ogni giorno','pt':'Palavras do dia a dia','ru':'Повседневные слова','tr':'Günlük sözcükler','ja':'日常の言葉','ko':'일상 단어','zh':'日常词语'}

CAN_DO_THEME = {
 'en': 'You can recognise and use the words for {theme}, and read short sentences that use them.',
 'ar': 'تستطيع أن تتعرّف على كلمات {theme} وتستخدمها في جمل قصيرة.',
 'de': 'Du kannst die Wörter zum Thema {theme} erkennen und in kurzen Sätzen benutzen.',
 'es': 'Puedes reconocer y usar las palabras de {theme} en frases cortas.',
 'fr': 'Tu peux reconnaître et utiliser les mots de {theme} dans de courtes phrases.',
 'it': 'Puoi riconoscere e usare le parole di {theme} in frasi brevi.',
 'pt': 'Você pode reconhecer e usar as palavras de {theme} em frases curtas.',
 'ru': 'Ты можешь узнавать и использовать слова по теме «{theme}» в коротких предложениях.',
 'tr': '{theme} konusundaki sözcükleri tanıyıp kısa cümlelerde kullanabilirsin.',
 'ja': '「{theme}」の語を理解し、短い文の中で使えるようになります。',
 'ko': '{theme} 단어를 익히고 짧은 문장에서 사용할 수 있습니다.',
 'zh': '你能认读「{theme}」的词语，并在简短的句子中使用它们。',
}

CAN_DO_BAND = {
 'en': 'You can recognise the most common words of the language and read short sentences that use them.',
 'ar': 'تستطيع التعرّف على أكثر كلمات اللغة شيوعًا وقراءة جمل قصيرة تستخدمها.',
 'de': 'Du kannst die häufigsten Wörter der Sprache erkennen und kurze Sätze lesen, die sie verwenden.',
 'es': 'Puedes reconocer las palabras más comunes del idioma y leer frases cortas que las usan.',
 'fr': 'Tu peux reconnaître les mots les plus courants de la langue et lire de courtes phrases qui les emploient.',
 'it': 'Puoi riconoscere le parole più comuni della lingua e leggere frasi brevi che le usano.',
 'pt': 'Você pode reconhecer as palavras mais comuns do idioma e ler frases curtas que as usam.',
 'ru': 'Ты можешь узнавать самые частые слова языка и читать короткие предложения с ними.',
 'tr': 'Dilin en sık kullanılan sözcüklerini tanıyıp onları kullanan kısa cümleleri okuyabilirsin.',
 'ja': 'その言語でよく使われる語を理解し、それらを使った短い文を読めるようになります。',
 'ko': '그 언어에서 가장 자주 쓰는 단어를 익히고, 그 단어가 쓰인 짧은 문장을 읽을 수 있습니다.',
 'zh': '你能认读这门语言中最常用的词语，并读懂使用这些词语的短句。',
}

THEME_RX = {
 'people': r"\b(person|people|man|woman|child|children|friend|family|mother|father|brother|sister|son|daughter|boy|girl|human)\b",
 'greeting': r"\b(hello|hi|greeting|welcome|goodbye|farewell|thank|please|sorry|excuse|pardon|polite|respect)\b",
 'food': r"\b(food|eat|drink|bread|meat|rice|milk|tea|coffee|fruit|apple|sugar|salt|meal|cook|kitchen|hungry|thirsty|sweet)\b",
 'time': r"\b(time|day|night|morning|evening|year|month|week|hour|minute|today|tomorrow|yesterday|always|never|often|soon|early|late|clock|date)\b",
 'home': r"\b(house|home|room|door|window|bed|table|chair|wall|floor|roof|garden|furniture|key)\b",
 'city': r"\b(city|town|street|road|market|shop|store|building|school|hospital|station|bridge|park|village|country)\b",
 'travel': r"\b(travel|arrive|leave|depart|return|journey|trip|car|bus|train|plane|ship|drive|ride|direction|map|walk|run)\b",
 'work': r"\b(work|job|office|money|pay|buy|sell|price|business|company|boss|employee|earn|cost|rich|poor|trade)\b",
 'body': r"\b(hand|head|eye|eyes|ear|mouth|nose|arm|leg|foot|feet|hair|face|body|heart|blood|finger|skin|tooth)\b",
 'mind': r"\b(think|know|understand|believe|remember|forget|learn|teach|idea|mind|feel|hope|fear|wish|decide|mean|reason|question|answer|love|like|hate|happy|sad|angry|afraid)\b",
 'nature': r"\b(sun|moon|star|sky|rain|snow|wind|sea|river|mountain|tree|flower|fire|earth|air|weather|cold|hot|warm|light|dark|dog|cat|bird|horse|fish|animal)\b",
 'action': r"\b(make|take|give|get|put|hold|keep|let|find|use|open|close|start|stop|begin|end|change|turn|move|bring|send|carry|break|build|say|tell|speak|talk|ask|call|read|write|hear|listen)\b",
}
_COMPILED = {k: re.compile(v, re.I) for k, v in THEME_RX.items()}

# A subject only names a unit when the unit is really about it: a decent share
# of its words, and no second subject close behind.
MIN_SCORE = 7
MIN_SHARE = 0.22
MIN_LEAD = 3


FUNCTION_POS = {"prep", "conj", "det", "article", "particle", "postp", "pron"}


def subject_of(words):
    """The subject a unit is about, or None.

    Only content words count: a pronoun glossed "the person spoken to" does not
    make a unit about people, and function words would otherwise decide the
    subject of every band that contains them.
    """
    scores = Counter()
    for w in words:
        if w.get('pos') in FUNCTION_POS:
            continue
        gloss = w.get('gloss') or ''
        for theme, rx in _COMPILED.items():
            if rx.search(gloss):
                scores[theme] += 1
    if not scores:
        return None
    ranked = scores.most_common(2)
    theme, score = ranked[0]
    runner = ranked[1][1] if len(ranked) > 1 else 0
    share = score / max(1, len(words))
    if score >= MIN_SCORE and share >= MIN_SHARE and score - runner >= MIN_LEAD:
        return theme
    return None


def titles_for(code, units):
    """Return {unit_key: (title, can_do)} for one language's units.

    units: list of dicts with unit_number, level, words[].  Titles are made
    unique inside a level, so two units about everyday actions do not both read
    "Everyday actions".
    """
    labels = THEME_LABEL[code]
    band = BAND_TITLE[code]
    out = {}
    used = Counter()
    by_level = {}
    for u in sorted(units, key=lambda x: (x['level'], x['unit_number'])):
        by_level.setdefault(u['level'], []).append(u)
    for level, group in by_level.items():
        for position, u in enumerate(group, start=1):
            theme = subject_of(u['words'])
            # The roadmap shows the unit's own number, so the title carries the
            # same number rather than a position that would disagree with it.
            number = u['unit_number']
            if theme:
                base = labels[theme]
                title = base
                if used[(level, base)]:
                    title = f"{base} {number}"
                can_do = CAN_DO_THEME[code].format(theme=base)
            else:
                title = f"{band} {number}"
                can_do = CAN_DO_BAND[code]
            used[(level, title)] += 1
            out[(u['level'], u['unit_number'])] = (title, can_do)
    return out
