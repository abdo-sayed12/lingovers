# -*- coding: utf-8 -*-
import re, json, os
SRC=os.path.join(os.path.dirname(os.path.abspath(__file__)),'.cache')
def read(fn): return open(os.path.join(SRC,fn),encoding='utf-8',errors='replace').read()
def clean_wiki(t):
    for _ in range(2):
        t=re.sub(r'\{\{\s*r\s*\|([^|{}]*)\|[^{}]*\}\}', r'\1', t, flags=re.I)
        t=re.sub(r'\{\{\s*ruby\s*\|([^|{}]*)\|[^{}]*\}\}', r'\1', t, flags=re.I)
    for _ in range(3): t=re.sub(r'\{\{[^{}]*\}\}','',t)
    t=re.sub(r'\[\[[^\]|]*\|([^\]]*)\]\]',r'\1',t); t=re.sub(r'\[\[([^\]]*)\]\]',r'\1',t)
    t=re.sub(r"'''''|'''|''",'',t); t=re.sub(r'<[^>]+>','',t)
    t=re.sub(r'^\s*[=*:#].*$','',t,flags=re.M); t=re.sub(r'\n{3,}','\n\n',t)
    return t.strip()
def is_title(line):
    s=line.strip()
    return 3<len(s)<70 and s.upper()==s and re.search(r'[A-ZÀ-Ý]',s) and not s.startswith('[')
def fable(t,title,maxlen=2500):
    pat=re.compile(r'^\s*'+re.escape(title)+r'\s*\.?\s*$',re.M|re.I); ms=list(pat.finditer(t))
    if not ms: return None
    start=ms[-1].end(); out=[]
    for line in t[start:start+maxlen].split('\n'):
        if is_title(line) and out and len(' '.join(out))>100: break
        out.append(line)
    return re.sub(r'\n{3,}','\n\n','\n'.join(out)).strip()
def words(t): return ' '.join(t.split())
def verse(t):
    lines=[l.strip() for l in t.split('\n') if l.strip()]
    return '\n'.join(lines)
def first_words(t,n): return ' '.join(t.split()[:n])

aes=read('pg11339.txt'); lf=read('pg56327.txt'); sam=read('pg55206.txt')
trk=read('pg40221.txt'); poe=read('pg25807.txt'); eca=read('pg31347.txt')
def poe_poem(upper):
    ms=list(re.finditer(r'^\s*'+upper+r'\s*$',poe,flags=re.M))
    if not ms: return None
    m=ms[-1]; seg=poe[m.end():m.end()+1400]
    seg=re.split(r'\n\s*\n\s*\n',seg)[0]
    return verse(seg)
def sam_fable(anchor):
    i=sam.find(anchor); return verse(sam[i:i+2200])
zh_raw=read('zh_sunzi.txt')
def zh_chapter(title,nxt=None):
    parts=re.split(r'\n?==\s*([^=]+?)\s*==\n?', zh_raw)
    # parts: [preamble, heading1, body1, heading2, body2, ...]
    for i in range(1,len(parts)-1,2):
        if parts[i].strip()==title:
            return clean_wiki(parts[i+1]).strip()
    return ''

ec_lines=read('ecp.txt').split('\n'); blocks=[]; cur=None
for l in ec_lines:
    m=re.match(r'^Dialogue\s+([\d.\-]+)\s*:\s*(.+)$',l.strip())
    if m:
        if cur: blocks.append(cur)
        cur={'num':m.group(1),'title':re.sub(r'\s+',' ',m.group(2)).strip(),'lines':[]}; continue
    if cur is not None:
        if re.match(r'^(LANGUAGE|CULTURE)\s+NOTES',l.strip()): blocks.append(cur); cur=None; continue
        cur['lines'].append(l)
if cur: blocks.append(cur)
CORR={('1-1',3):'Hello, Emma! It\u2019s a pleasure to meet you. I\u2019m more than happy to speak with you. Please stop by my office next week.',
      ('1-2',3):'To the library. I\u2019ve got a history exam next week and need to start studying. Ugh.'}
def ec_turns(num):
    b=[x for x in blocks if x['num']==num][-1]; out=[]; last=None
    for l in b['lines']:
        s=l.strip(); m=re.match(r"^([A-Z][A-Z .'\-]{1,18}):\s*(.*)$",s)
        if m:
            last={'speaker':re.sub(r'[\x00-\x1f]','',m.group(1)).strip().title(),'text':re.sub(r'\s+',' ',re.sub(r'[\x00-\x1f]','',m.group(2))).strip()}; out.append(last)
        elif last is not None and s and not re.match(r'^\d+$',s):
            last['text']=(last['text']+' '+re.sub(r'\s+',' ',re.sub(r'[\x00-\x1f]','',s))).strip()
    for (n,i),fix in CORR.items():
        if n==num and i<len(out): out[i]['text']=fix
    return b['title'],out

ITEMS=[]
def add(**kw): ITEMS.append(kw)
PD='Public domain (United States)'; GUT='https://www.gutenberg.org/policy/license.html'
CCBY='CC BY 4.0'; CCBYU='https://creativecommons.org/licenses/by/4.0/'
SABY='CC BY-SA 4.0'; SABYU='https://creativecommons.org/licenses/by-sa/4.0/'
def reading(slug,lang,level,title,summary,text,src,author,url,licence=PD,lurl=GUT,tags=None,note=None):
    add(slug=slug,lang=lang,cat='reading',level=level,title=title,summary=summary,
        body={'chapters':[{'number':1,'title':title,'content':text}]},tags=tags or [],
        source_type='public_domain' if licence==PD else 'open_license',
        source_title=src,source_author=author,source_url=url,license=licence,license_url=lurl,
        is_adapted=False,adaptation_note=note)

reading('op-en-aesop-fox-and-grapes','en','A2','The Fox and the Grapes','A hungry fox tries to reach some grapes and decides they were not worth it.',fable(aes,'THE FOX AND THE GRAPES'),"Aesop's Fables, a new translation (V. S. Vernon Jones), 'The Fox and the Grapes'",'Aesop','https://www.gutenberg.org/ebooks/11339',tags=['fable','animals'])
reading('op-en-aesop-lion-and-mouse','en','A2','The Lion and the Mouse','A mouse promises to help a lion, and keeps the promise.',fable(aes,'THE LION AND THE MOUSE'),"Aesop's Fables, a new translation (V. S. Vernon Jones), 'The Lion and the Mouse'",'Aesop','https://www.gutenberg.org/ebooks/11339',tags=['fable','animals'])
reading('op-en-aesop-north-wind-and-sun','en','B1','The North Wind and the Sun','Two forces compete to make a traveller take off his coat.',fable(aes,'THE NORTH WIND AND THE SUN'),"Aesop's Fables, a new translation (V. S. Vernon Jones), 'The North Wind and the Sun'",'Aesop','https://www.gutenberg.org/ebooks/11339',tags=['fable','weather'])
reading('op-en-aesop-crow-and-pitcher','en','A2','The Crow and the Pitcher','A thirsty crow works out how to raise the water in a jug.',fable(aes,'THE CROW AND THE PITCHER'),"Aesop's Fables, a new translation (V. S. Vernon Jones), 'The Crow and the Pitcher'",'Aesop','https://www.gutenberg.org/ebooks/11339',tags=['fable','animals'])
reading('op-es-samaniego-cigarra','es','B1','La Cigarra y la Hormiga','La cigarra cantó todo el verano y en invierno no tiene qué comer.',sam_fable('Cantando la Cigarra'),'Fábulas de Félix María Samaniego, «La Cigarra y la Hormiga»','Félix María Samaniego','https://www.gutenberg.org/ebooks/55206',tags=['fábula','animales'])
reading('op-es-samaniego-leon-y-raton','es','B1','El León y el Ratón','Un ratón pequeño salva a un león grande.',sam_fable('Estaba un Ratoncillo aprisionado'),'Fábulas de Félix María Samaniego, «El León y el Ratón»','Félix María Samaniego','https://www.gutenberg.org/ebooks/55206',tags=['fábula','animales'])
reading('op-fr-lafontaine-cigale','fr','B1','La Cigale et la Fourmi','La cigale a chanté tout l\u2019été et demande à manger à la fourmi.',fable(lf,'LA CIGALE ET LA FOURMI'),'Fables de La Fontaine, livre I, « La Cigale et la Fourmi »','Jean de La Fontaine','https://www.gutenberg.org/ebooks/56327',tags=['fable','animaux'])
reading('op-fr-lafontaine-corbeau','fr','B2','Le Corbeau et le Renard','Le renard flatte le corbeau pour lui prendre son fromage.',fable(lf,'LE CORBEAU ET LE RENARD'),'Fables de La Fontaine, livre I, « Le Corbeau et le Renard »','Jean de La Fontaine','https://www.gutenberg.org/ebooks/56327',tags=['fable','animaux'])
reading('op-de-trakl-raben','de','C1','Die Raben','Ein expressionistisches Gedicht über Raben, Stille und Verwesung.',fable(trk,'DIE RABEN'),'Gedichte von Georg Trakl, «Die Raben»','Georg Trakl','https://www.gutenberg.org/ebooks/40221',tags=['gedicht','literatur'])
reading('op-it-demarchi-leone-innamorato','it','B2','Il Leone innamorato','Un leone innamorato impara quanto costa rinunciare alla propria forza.',clean_wiki(read('it_l4_1.txt')).split('(Alla signorina di Sévigné)')[-1].strip(),'Favole di La Fontaine, libro quarto, I, traduzione di Emilio De Marchi','Jean de La Fontaine; trad. Emilio De Marchi','https://it.wikisource.org/wiki/Favole_(La_Fontaine)/Libro_quarto/I_-_Il_Leone_innamorato',licence=SABY,lurl=SABYU,tags=['favola','animali'],note='Testo copiato dalla trascrizione di Wikisource (CC BY-SA 4.0); la traduzione di De Marchi è di pubblico dominio.')
reading('op-it-demarchi-asino-cagnolino','it','B1','L\u2019Asino e il Cagnolino','Un asino vuole fare le feste al padrone come un cagnolino.',clean_wiki(read('it_l4_5.txt')).split('400px|center')[-1].strip(),'Favole di La Fontaine, libro quarto, V, traduzione di Emilio De Marchi','Jean de La Fontaine; trad. Emilio De Marchi','https://it.wikisource.org/wiki/Favole_(La_Fontaine)/Libro_quarto/V_-_L%27Asino_e_il_Cagnolino',licence=SABY,lurl=SABYU,tags=['favola','animali'],note='Testo copiato dalla trascrizione di Wikisource (CC BY-SA 4.0).')
reading('op-pt-eca-no-moinho','pt','C1','No Moinho','O primeiro parágrafo de «No Moinho», de Eça de Queirós.',first_words(eca[re.search(r'^\s*NO MOINHO\s*$',eca,flags=re.M).end():][:4000],200),'Contos de Eça de Queirós, «No Moinho»','José Maria de Eça de Queirós','https://www.gutenberg.org/ebooks/31347',tags=['conto','literatura'])
reading('op-ru-tolstoy-voron-lisitsa','ru','B1','Ворон и лисица','Лисица хвалит ворона, чтобы он заговорил и выронил мясо.',re.sub(r'^ВОРОН И ЛИСИЦА\s*','',clean_wiki(read('ru_voron.txt'))).strip(),'Басни Эзопа в переводе Л. Н. Толстого, «Ворон и лисица»','Эзоп; перевод Л. Н. Толстого','https://ru.wikisource.org/wiki/Ворон_и_лисица_(Эзоп;_Лев_Толстой)',licence=SABY,lurl=SABYU,tags=['басня','животные'],note='Текст скопирован из Викитеки (CC BY-SA 4.0); перевод Толстого — общественное достояние.')
ar=clean_wiki(read('ar_asad.txt'))
reading('op-ar-kalila-asad-thawr','ar','C1','كليلة ودمنة: باب الأسد والثور','افتتاح باب الأسد والثور من كليلة ودمنة.',first_words(ar,220),'كليلة ودمنة لابن المقفع، «باب الأسد والثور»','عبد الله بن المقفع','https://ar.wikisource.org/wiki/كليلة_ودمنة/باب_الأسد_والثور_وهو_أول_الكتاب',licence=SABY,lurl=SABYU,tags=['حكاية','أدب'],note='النص منسوخ من ويكي مصدر (CC BY-SA 4.0)؛ العمل نفسه في الملك العام.')
ar2=clean_wiki(read('ar_hamama.txt'))
reading('op-ar-kalila-hamama','ar','C1','كليلة ودمنة: باب الحمامة المطوقة','افتتاح باب الحمامة المطوقة من كليلة ودمنة.',first_words(ar2,200),'كليلة ودمنة لابن المقفع، «باب الحمامة المطوقة»','عبد الله بن المقفع','https://ar.wikisource.org/wiki/كليلة_ودمنة/باب_الحمامة_المطوقة',licence=SABY,lurl=SABYU,tags=['حكاية','أدب'],note='النص منسوخ من ويكي مصدر (CC BY-SA 4.0)؛ العمل نفسه في الملك العام.')
ko=clean_wiki(read('ko_unsu.txt')).replace('\U0001f65d\U0001f65f','').strip()
reading('op-ko-hyeon-unsu','ko','C1','운수 좋은 날','현진건의 단편 소설 도입부.',first_words(ko,200),'현진건, 「운수 좋은 날」','현진건','https://ko.wikisource.org/wiki/운수_좋은_날',licence=SABY,lurl=SABYU,tags=['소설','문학'],note='위키문헌 전사본(CC BY-SA 4.0)을 그대로 옮겼습니다. 작품 자체는 저작권이 만료되었습니다.')
reading('op-zh-sunzi-shiji','zh','C1','孫子兵法 · 始計第一','《孫子兵法》第一篇「始計」。',zh_chapter('始計第一','作戰第二'),'孫子兵法，始計第一','孫武','https://zh.wikisource.org/wiki/孫子兵法',licence=SABY,lurl=SABYU,tags=['古文','兵法'],note='文字取自維基文庫轉錄本（CC BY-SA 4.0）；原著已進入公有領域。')
tr=clean_wiki(read('tr_kasagi.txt'))
reading('op-tr-seyfettin-kasagi','tr','B2','Kaşağı','Ömer Seyfettin\u2019in çocukluk anısı üzerine öyküsünün girişi.',first_words(tr,200),'Ömer Seyfettin, «Kaşağı»','Ömer Seyfettin','https://tr.wikisource.org/wiki/Kaşağı',licence=SABY,lurl=SABYU,tags=['öykü','edebiyat'],note='Metin Vikikaynak transkripsiyonundan alınmıştır (CC BY-SA 4.0); eserin kendisi kamu malıdır.')
ja=clean_wiki(read('ja_wagahai.txt'))
ji=ja.find('吾輩は猫である。名前はまだ無い')
reading('op-ja-soseki-wagahai','ja','C1','吾輩は猫である（冒頭）','夏目漱石の小説の書き出し。',ja[ji:ji+700] if ji>0 else ja[:700],'夏目漱石『吾輩は猫である』冒頭','夏目漱石','https://ja.wikisource.org/wiki/吾輩は猫である',licence=SABY,lurl=SABYU,tags=['小説','文学'],note='本文はウィキソースの翻刻（CC BY-SA 4.0）から引用。作品自体はパブリックドメインです。')

LV='https://librivox.org/pages/public-domain/'
Q={'de':'Welcher Satz kommt in dieser Aufnahme vor?','es':'¿Qué frase aparece en esta grabación?','it':'Quale frase compare in questa registrazione?','ru':'Какая фраза звучит в этой записи?','zh':'哪句話出現在這段錄音裡？'}
EX={'de':'Die erste Zeile stammt aus dieser Aufnahme.','es':'La primera frase pertenece a esta grabación.','it':'La prima frase appartiene a questa registrazione.','ru':'Первая фраза звучит в этой записи.','zh':'第一句出自這段錄音。'}
def listening(slug,lang,level,title,text,audio,secs,narr,src,author,url,licence,lurl,note,opts):
    add(slug=slug,lang=lang,cat='listening',level=level,title=title,summary=None,
        body={'turns':[{'speaker':narr,'text':text}],'quiz':{'question':Q[lang],'options':opts,'correct':0,'explanation':EX[lang]},
              'audio_url':audio,'duration_seconds':secs,'narrator':narr},
        tags=['audio','listening'],source_type='public_domain' if licence==PD else 'open_license',
        source_title=src,source_author=author,source_url=url,license=licence,license_url=lurl,
        is_adapted=False,adaptation_note=note,audio_url=audio,duration=secs,narrator=narr)
def line_of(t):
    parts=[p.strip() for p in re.split(r'(?<=[.!?。])\s*',t) if len(p.strip())>15]
    return parts[0] if parts else t[:80]

ann=poe_poem('ANNABEL LEE'); eld=poe_poem('ELDORADO')
listening('op-ls-es-poe-annabel','es','B2','Annabel Lee',ann,'https://www.archive.org/download/poemas_1807_librivox/poemas_02_poe_64kb.mp3',129,'LibriVox','Poemas de Edgar Allan Poe, «Annabel Lee» (traducción española)','Edgar Allan Poe','https://www.gutenberg.org/ebooks/25807',PD,GUT,'Grabación de dominio público de LibriVox; el texto es el mismo poema en la edición de Gutenberg 25807.',[line_of(ann),'Me parece que el amor de los ángeles era más fuerte que el nuestro.','Era un niño y ella era una niña en un reino junto al mar.','Y así pasó la noche de una nube, helando a mi Annabel Lee.'])
listening('op-ls-es-poe-eldorado','es','B2','Eldorado',eld,'https://www.archive.org/download/poemas_1807_librivox/poemas_05_poe_64kb.mp3',68,'LibriVox','Poemas de Edgar Allan Poe, «Eldorado» (traducción española)','Edgar Allan Poe','https://www.gutenberg.org/ebooks/25807',PD,GUT,'Grabación de dominio público de LibriVox; el texto es el mismo poema en la edición de Gutenberg 25807.',[line_of(eld),'Un caballero galante iba cantando su canción.','Nunca se encontró la tierra del Eldorado.','¿Dónde puede estar el Eldorado?'])
wd=re.sub(r'^An [^\n]*\n+','',fable(trk,'WINTERD\u00c4MMERUNG')).strip()
listening('op-ls-de-trakl-winterdaemmerung','de','C1','Winterd\u00e4mmerung', wd,
          'https://www.archive.org/download/gedichte_trakl_1707_librivox/gedichte_07_trakl_64kb.mp3', 70, 'LibriVox',
          'Gedichte von Georg Trakl, \u00abWinterd\u00e4mmerung\u00bb','Georg Trakl',
          'https://www.gutenberg.org/ebooks/40221', PD, GUT,
          'Gemeinfreie LibriVox-Aufnahme; der Text steht in derselben Ausgabe bei Gutenberg (40221).',
          [line_of(wd),'Die Raben hasten \u00fcber den schwarzen Winkel.','Ein Knab erwacht aus wirren Tr\u00e4umen.','Die Stille liegt \u00fcber dem Acker.'])
rom=fable(trk,'ROMANZE ZUR NACHT')
listening('op-ls-de-trakl-romanze','de','C1','Romanze zur Nacht',rom,'https://www.archive.org/download/gedichte_trakl_1707_librivox/gedichte_03_trakl_64kb.mp3',86,'LibriVox','Gedichte von Georg Trakl, «Romanze zur Nacht»','Georg Trakl','https://www.gutenberg.org/ebooks/40221',PD,GUT,'Gemeinfreie LibriVox-Aufnahme; der Text steht in derselben Ausgabe bei Gutenberg (40221).',[line_of(rom),'Die Raben hasten über den schwarzen Winkel.','Ein Knab erwacht aus wirren Träumen.','Die Stille liegt über dem Acker.'])
it2=clean_wiki(read('it_l4_2.txt')).split('400px|center')[-1].strip()
listening('op-ls-it-pastore-mare','it','B1','Il Pastore e il Mare',it2,'https://www.archive.org/download/favole_di_la_fontaine_04_pf_librivox/favole_02_libro04_lafontaine_64kb.mp3',97,'LibriVox','Favole di La Fontaine, libro quarto, II, traduzione di Emilio De Marchi','Jean de La Fontaine; trad. Emilio De Marchi','https://it.wikisource.org/wiki/Favole_(La_Fontaine)/Libro_quarto/II_-_Il_Pastore_e_il_Mare',SABY,SABYU,'Registrazione di pubblico dominio (LibriVox); testo dalla trascrizione Wikisource (CC BY-SA 4.0).',[line_of(it2),'Il mare in tempesta portò via ogni cosa.','Chi si fida della fortuna spesso resta deluso.','Il pastore contava le pecore per ingannare il tempo.'])
it3=clean_wiki(read('it_l4_3.txt')).split('400px|center')[-1].strip()
listening('op-ls-it-mosca-formica','it','B1','La Mosca e la Formica',it3,'https://www.archive.org/download/favole_di_la_fontaine_04_pf_librivox/favole_03_libro04_lafontaine_64kb.mp3',149,'LibriVox','Favole di La Fontaine, libro quarto, III, traduzione di Emilio De Marchi','Jean de La Fontaine; trad. Emilio De Marchi','https://it.wikisource.org/wiki/Favole_(La_Fontaine)/Libro_quarto/III_-_La_Mosca_e_la_Formica',SABY,SABYU,'Registrazione di pubblico dominio (LibriVox); testo dalla trascrizione Wikisource (CC BY-SA 4.0).',[line_of(it3),'La formica lavorava tutto il giorno.','D\u2019inverno la mosca non trovò nulla da mangiare.','Chi non lavora d\u2019estate patisce d\u2019inverno.'])
ruv=re.sub(r'^ВОЛК И ЖУРАВЛЬ\s*','',clean_wiki(read('ru_volk_zhur.txt'))).strip()
listening('op-ls-ru-volk-zhuravl','ru','B1','Волк и журавль',ruv,'https://www.archive.org/download/aesops_fables_russian_0905_librivox/basni_01_ezop_64kb.mp3',73,'LibriVox','Басни Эзопа в переводе Л. Н. Толстого, «Волк и журавль»','Эзоп; перевод Л. Н. Толстого','https://ru.wikisource.org/wiki/Волк_и_журавль_(Эзоп;_Лев_Толстой)',SABY,SABYU,'Запись LibriVox в общественном достоянии; текст — перевод Толстого (Викитека, CC BY-SA 4.0).',[line_of(ruv),'Ворон добыл мяса кусок и сел на дерево.','Лисица захотела мяса и стала хвалить ворона.','Галка вымазалась в краску и стала смеяться над голубями.'])
zz=zh_chapter('作戰第二','謀攻第三')
listening('op-ls-zh-sunzi-zuozhan','zh','C1','孫子兵法 · 作戰第二',zz,'https://www.archive.org/download/art_of_war_chinese_1506_librivox/artofwar_02_sun_64kb.mp3',146,'LibriVox','孫子兵法，作戰第二','孫武','https://zh.wikisource.org/wiki/孫子兵法',SABY,SABYU,'LibriVox 公有領域錄音；文字取自維基文庫轉錄本（CC BY-SA 4.0）。',[line_of(zz),'兵者，國之大事，死生之地。','故經之以五事，校之以計。','知彼知己，百戰不殆。'])

# --- Japanese: 杜子春 (Akutagawa), LibriVox recording matched to the Aozora text
ja_toshi = read('ja_toshishun.txt')
_jp = re.split(r'\n\s*([\u4e00\u4e8c\u4e09\u56db\u4e94\u516d])\s*\n', ja_toshi)
ja_sec = {}
for i in range(1, len(_jp) - 1, 2):
    ja_sec[_jp[i]] = re.sub(r'\n{2,}', '\n', _jp[i + 1]).strip()
Q['ja'] = 'この録音に出てくる文はどれですか。'
EX['ja'] = '最初の文がこの録音に出てきます。'
def ja_line(t):
    parts = [p.strip() for p in t.split('\n') if len(p.strip()) > 12]
    return parts[0] if parts else t[:60]
for mark, num, secs, idx in [('\u4e00', '01', 192, 1), ('\u4e8c', '02', 257, 2)]:
    body_txt = ja_sec.get(mark, '')
    if not body_txt:
        continue
    listening('op-ls-ja-toshishun-%d' % idx, 'ja', 'C1',
              '杜子春（%s）' % ('一' if idx == 1 else '二'), body_txt,
              'https://www.archive.org/download/toshisyun_um_librivox/toshisyun_%s_akutagawa_64kb.mp3' % num,
              secs, 'LibriVox',
              '芥川龍之介「杜子春」%s（青空文庫）' % ('一' if idx == 1 else '二'), '芥川龍之介',
              'https://www.aozora.gr.jp/cards/000879/files/43015_17432.html', PD, 'https://www.aozora.gr.jp/guide/kijyunn.html',
              'LibriVox のパブリックドメイン録音。本文は青空文庫の同一作品の同じ節から引用し、録音の区切りと節の区切りを一致させています。',
              [ja_line(body_txt), '春の日暮れ、洛陽の西の門の下に一人の若者が立っていました。', '老人は杜子春に、夕日の影の頭の所を掘るように言いました。', '杜子春は財産を費い尽して、貧しい身分になっていました。'])

EC='Everyday Conversations: Learning American English'
ECA='U.S. Department of State, Bureau of International Information Programs'
ECURL='https://americanenglish.state.gov/resources/everyday-conversations-learning-american-english'
for num,level,slug,setting in [('1-1','A1','op-dlg-en-formal-greetings','A college corridor. A student introduces a friend to a professor.'),
 ('1-2','A1','op-dlg-en-informal-greetings','Two friends meet in the street.'),
 ('2-1','A2','op-dlg-en-ordering-a-meal','A restaurant table, just after being seated.'),
 ('2-2','B1','op-dlg-en-at-the-doctor','A doctor\u2019s office.'),
 ('2-3','A2','op-dlg-en-asking-directions','A street corner in an unfamiliar town.'),
 ('2-10','A2','op-dlg-en-transportation','Two colleagues leaving work.')]:
    title,turns=ec_turns(num)
    add(slug=slug,lang='en',cat='dialogue',level=level,title=title,summary=setting,
        body={'setting':setting,'turns':turns},tags=['conversation','everyday'],source_type='public_domain',
        source_title=f'{EC}, Dialogue {num}',source_author=ECA,source_url=ECURL,license=PD,
        license_url='https://americanenglish.state.gov/',is_adapted=False,adaptation_note=None)

# --- Arabic: FSI Saudi Arabic (Urban Hijazi) Basic Course, transcribed from the scan
FSI_AR='https://archive.org/details/arabic-language-fsi-saudi-arabic-basic-course-urban-hijazi-dialect-student-text'
add(slug='op-dlg-ar-marhaba', lang='ar', cat='dialogue', level='A1',
    title='مرحبا', summary='تحية وسؤال عن الحال.',
    body={'setting':'شخصان يتلاقيان في الصباح.',
          'turns':[{'speaker':'أ','text':'مرحبا.'},
                   {'speaker':'ب','text':'مرحبا. كيف حالك؟'},
                   {'speaker':'أ','text':'طيب، الحمد لله. و إنت؟'},
                   {'speaker':'ب','text':'أنا طيب، الحمد لله.'},
                   {'speaker':'أ','text':'يا هلا.'},
                   {'speaker':'ب','text':'أهلا بيك.'}]},
    tags=['تحية','حوار'], source_type='public_domain',
    source_title='FSI Saudi Arabic Basic Course (Urban Hijazi Dialect), Lesson 1, Dialogue, p. 1',
    source_author='Foreign Service Institute', source_url=FSI_AR,
    license=PD, license_url='https://www.law.cornell.edu/uscode/text/17/105',
    is_adapted=True,
    adaptation_note='الحوار منسوخ من صفحة الدرس الممسوحة؛ كتبته بالحروف العربية دون التشكيل، وأبقيت الصيغ العامية (إنت، طيب، يا هلا، أهلا بيك) كما في الدرس. المتحدثان A وB صارا أ وب. المستوى ووصف المشهد من عندنا.')

add(slug='op-dlg-ar-ziyara', lang='ar', cat='dialogue', level='A1',
    title='زيارة بيت', summary='زيارة بيت: السلام والتعريف بالسيد أحمد ومستر سميث.',
    body={'setting':'زيارة إلى بيت. ثلاثة أشخاص: المضيف والسيد أحمد ومستر سميث.',
          'turns':[{'speaker':'أ','text':'السلام عليكم.'},
                   {'speaker':'ب','text':'وعليكم السلام. أهلا وسهلا.'},
                   {'speaker':'أ','text':'أهلا بيك.'},
                   {'speaker':'ب','text':'اتفضل.'},
                   {'speaker':'أ','text':'شكرا.'},
                   {'speaker':'ب','text':'أحب أعرّفك على السيد أحمد.'},
                   {'speaker':'ج','text':'أهلا وسهلا.'},
                   {'speaker':'ب','text':'هاذا مستر سميث. هو أمريكي من شيكاغو.'},
                   {'speaker':'أ','text':'اتشرفت بمعرفتكم.'}]},
    tags=['تحية','حوار'], source_type='public_domain',
    source_title='FSI Saudi Arabic Basic Course (Urban Hijazi Dialect), Lesson 3, Dialogue «Visiting a home», p. 7',
    source_author='Foreign Service Institute', source_url=FSI_AR,
    license=PD, license_url='https://www.law.cornell.edu/uscode/text/17/105',
    is_adapted=True,
    adaptation_note='الحوار منسوخ من صفحة الدرس الممسوحة؛ كتبته بالحروف العربية دون التشكيل الذي في الأصل، وأبقيت الصيغ العامية كما هي (هاذا، أحب أعرّفك، أهلا بيك) لأن الكتاب يعلّم اللهجة الحجازية الحضرية. المتحدثون في الأصل A وB وC فصارت أ وب وج. المستوى ووصف المشهد من عندنا. صدر الكتاب عن معهد الخدمة الخارجية الأمريكي، وهو عمل حكومي أمريكي في الملك العام.')

# --- Turkish: FSI Basic Course (public domain), transcribed from the scan
FSI_TR='https://archive.org/details/fsi-turkish-basic-course-volume-1-student-text'
FSI_TRA='Foreign Service Institute (Lloyd B. Swift, Selman Agrali)'
add(slug='op-dlg-tr-otel-nerede', lang='tr', cat='dialogue', level='A2',
    title='Otel nerede?', summary='Yolda otel sorulur, fiyatı öğrenilir.',
    body={'setting':'Sokakta, bir yabancıya yol soruluyor.',
          'turns':[{'speaker':'A','text':'Affedersiniz.'},
                   {'speaker':'B','text':'Estağfurullah.'},
                   {'speaker':'A','text':'Otel nerede?'},
                   {'speaker':'B','text':'Hangi otel?'},
                   {'speaker':'A','text':'Ankara Palas.'},
                   {'speaker':'B','text':'Sağ tarafta, köşe başında.'},
                   {'speaker':'A','text':'Ankara Palas pahalı mı?'},
                   {'speaker':'B','text':'Orta.'},
                   {'speaker':'A','text':'Kaç lira?'},
                   {'speaker':'B','text':'Gecesi altmış beş lira.'},
                   {'speaker':'A','text':'Ucuz doğrusu.'}]},
    tags=['yol sorma','konuşma'], source_type='public_domain',
    source_title='FSI Turkish Basic Course, Unit 5, Dialog «Where\u2019s the Hotel?» (student text, 1966), pp. 20-21',
    source_author=FSI_TRA, source_url=FSI_TR,
    license=PD, license_url='https://www.law.cornell.edu/uscode/text/17/105',
    is_adapted=True,
    adaptation_note='Diyalog FSI\u2019nin 5. \u00fcnitesindeki A/B temel c\u00fcmlelerinden olu\u015fur; vurgu i\u015faretleri standart yaz\u0131ma \u00e7evrildi. \u00abAnkara Palas\u00bb kaynaktaki gibi b\u0131rak\u0131ld\u0131 (otel ad\u0131). D\u00fczey ve sahne notu bize ait.')

add(slug='op-dlg-tr-allaha-ismarladik', lang='tr', cat='dialogue', level='A1',
    title='Allaha ısmarladık', summary='Vedalaşma: giden ve kalan kişinin sözleri.',
    body={'setting':'Akşam, kapıda vedalaşma.',
          'turns':[{'speaker':'A','text':'Allaha ısmarladık.'},
                   {'speaker':'B','text':'Güle güle.'},
                   {'speaker':'A','text':'İyi geceler.'},
                   {'speaker':'B','text':'Allah rahatlık versin.'}]},
    tags=['vedalaşma','konuşma'], source_type='public_domain',
    source_title='FSI Turkish Basic Course, Unit 3, Dialog «Goodbye, Goodnight» (student text, 1966), p. 11',
    source_author=FSI_TRA, source_url=FSI_TR,
    license=PD, license_url='https://www.law.cornell.edu/uscode/text/17/105',
    is_adapted=True,
    adaptation_note='Diyalog FSI\u2019nin 3. \u00fcnitesindeki A/B temel c\u00fcmlelerinden olu\u015fur; vurgu i\u015faretleri standart yaz\u0131ma \u00e7evrildi. Kaynak, giden ve kalan ki\u015finin hangi s\u00f6z\u00fc s\u00f6yledi\u011fini parantez i\u00e7inde a\u00e7\u0131kl\u0131yor; konu\u015fmac\u0131lar A ve B olarak b\u0131rak\u0131ld\u0131.')

add(slug='op-dlg-tr-gunaydin', lang='tr', cat='dialogue', level='A1',
    title='Gün aydın', summary='Sabah karşılaşması: selamlaşma ve hal hatır sorma.',
    body={'setting':'Sabah, iki kişi karşılaşır.',
          'turns':[{'speaker':'A','text':'Gün aydın.'},
                   {'speaker':'B','text':'Gün aydın efendim.'},
                   {'speaker':'B','text':'Nasılsınız?'},
                   {'speaker':'A','text':'İyiyim, teşekkür ederim.'},
                   {'speaker':'A','text':'Siz nasılsınız?'},
                   {'speaker':'B','text':'Teşekkür ederim. Ben de iyiyim.'}]},
    tags=['selamlaşma','konuşma'], source_type='public_domain',
    source_title='FSI Turkish Basic Course, Unit 1, Dialog «Good Morning» (student text, 1966), p. 1',
    source_author=FSI_TRA, source_url=FSI_TR,
    license=PD, license_url='https://www.law.cornell.edu/uscode/text/17/105',
    is_adapted=True,
    adaptation_note='Diyalog, FSI\u2019nin 1. \u00fcnitesindeki A/B temel c\u00fcmlelerinden olu\u015fur; kaynakta vurgu i\u015faretleri (acu) vard\u0131, standart T\u00fcrk\u00e7e yaz\u0131ma \u00e7evrildi. Konu\u015fmac\u0131lar kaynaktaki gibi A ve B. D\u00fczey ve sahne notu bize ait.')

# --- Italian, Spanish, Portuguese, Chinese: Wikibooks (CC BY-SA 4.0)
_wb = dict(source_type='open_license', source_author='Wikibooks contributors',
           license='CC BY-SA 4.0', license_url='https://creativecommons.org/licenses/by-sa/4.0/', is_adapted=True)
add(slug='op-dlg-it-presentazioni', lang='it', cat='dialogue', level='A1',
    title='Presentazioni', summary='Maria presenta Bianca a Giuseppe.',
    body={'setting':'All\u2019universit\u00e0. Maria incontra Giuseppe e gli presenta un\u2019amica.',
          'turns':[{'speaker':'Maria','text':'Ciao, Giuseppe! Come stai?'},
                   {'speaker':'Giuseppe','text':'Ciao, Maria! Sto bene, grazie mille. E tu?'},
                   {'speaker':'Maria','text':'Sto bene. Ti presento Bianca.'},
                   {'speaker':'Giuseppe','text':'Buon giorno, Bianca.'},
                   {'speaker':'Bianca','text':'Salve, Giuseppe. Come sta?'},
                   {'speaker':'Giuseppe','text':'Sto bene, e Lei?'},
                   {'speaker':'Bianca','text':'Sto bene. Arrivederci.'},
                   {'speaker':'Giuseppe','text':'Ci vediamo!'},
                   {'speaker':'Maria','text':'Ciao!'}]},
    tags=['presentazioni','conversazione'],
    source_title='Wikibooks, Italian/Lessons/Lesson1, Dialogo', source_url='https://en.wikibooks.org/wiki/Italian/Lessons/Lesson1',
    adaptation_note='Dialogo copiato dalla lezione; la scena e il livello sono nostri. La lezione ha un file audio per ogni battuta (Commons, CC BY-SA 3.0), non uno per il dialogo intero, quindi l\u2019elemento non ha audio.', **_wb)
add(slug='op-dlg-es-la-escuela', lang='es', cat='dialogue', level='A2',
    title='En la escuela', summary='Dos estudiantes hablan de una profesora y de la cafetería.',
    body={'setting':'Un pasillo del instituto, entre clases.',
          'turns':[{'speaker':'Ricardo','text':'\u00bfQu\u00e9 piensas de la profesora de biolog\u00eda?'},
                   {'speaker':'Juanita','text':'La Se\u00f1orita Gonzalez lo pone muy dif\u00edcil. Tenemos mucha tarea.'},
                   {'speaker':'Ricardo','text':'S\u00ed, pero es muy amable.'},
                   {'speaker':'Juanita','text':'\u00bfD\u00f3nde est\u00e1 la cafeter\u00eda?'},
                   {'speaker':'Ricardo','text':'No s\u00e9. Quiz\u00e1 podamos preguntar a alguien.'}]},
    tags=['escuela','conversación'],
    source_title='Wikibooks, Spanish/Lessons/La escuela, Dialogue', source_url='https://en.wikibooks.org/wiki/Spanish/Lessons/La_escuela',
    adaptation_note='Di\u00e1logo copiado de la lecci\u00f3n sin cambios; la escena y el nivel son nuestros.', **_wb)
add(slug='op-dlg-pt-boa-tarde', lang='pt', cat='dialogue', level='A1',
    title='Boa tarde!', summary='Andréia e John falam antes da aula de português.',
    body={'setting':'John vai para a aula de português; Andréia, outra estudante, fala com ele.',
          'turns':[{'speaker':'Andréia','text':'Boa tarde!'},{'speaker':'John','text':'Boa tarde!'},
                   {'speaker':'Andréia','text':'Por favor, que dia é hoje?'},{'speaker':'John','text':'Hoje é segunda-feira.'},
                   {'speaker':'Andréia','text':'Temos aula hoje?'},{'speaker':'John','text':'Desculpe mas não sei.'},
                   {'speaker':'Andréia','text':'Tudo bem, muito obrigada de qualquer jeito!'},{'speaker':'John','text':'De nada!'},
                   {'speaker':'Andréia','text':'Nós estamos atrasados! Rápido, a aula já está começando!'},{'speaker':'John','text':'É mesmo!'}]},
    tags=['cumprimentos','conversa'],
    source_title='Wikibooks, Portuguese/Contents/BPL1/Segunda lição, Dialogue/Diálogo', source_url='https://en.wikibooks.org/wiki/Portuguese/Contents/BPL1/Segunda_li%C3%A7%C3%A3o',
    adaptation_note='Diálogo copiado da lição; a cena e o nível são nossos.', **_wb)
add(slug='op-dlg-zh-ni-hao', lang='zh', cat='dialogue', level='A1',
    title='你好', summary='金妮和欧文第一次见面，互相介绍。',
    body={'setting':'两个人第一次见面。',
          'turns':[{'speaker':'金妮','text':'你好。'},{'speaker':'欧文','text':'你好。'},
                   {'speaker':'金妮','text':'我叫金妮。你叫什么名字？'},{'speaker':'欧文','text':'我叫欧文。'}]},
    tags=['greetings','conversation'],
    source_title='Wikibooks, Chinese (Mandarin)/Lesson 1, Dialogue 1', source_url='https://en.wikibooks.org/wiki/Chinese_(Mandarin)/Lesson_1',
    adaptation_note='Dialogue copied from the lesson (simplified-character column); the setting line and level are ours. The lesson links an audio file, but it is 7 seconds long and covers only the opening exchange, so the item has no audio.', **_wb)

# --- German and Russian: Wikibooks (CC BY-SA 4.0), table-format dialogues
de_turns=[('Franz','Hallo, Greta! Wie geht\u2019s?'),('Greta','Sehr gut. Ich habe Hunger.'),
 ('Franz','Ich auch. M\u00f6chtest du etwas essen?'),('Greta','Ja!'),
 ('Greta','Ich m\u00f6chte Salat, Brot und Wasser.'),('Franz','Hast du jetzt keinen Hunger?'),
 ('Greta','Doch, ich habe gro\u00dfen Hunger. Was bekommst du?'),
 ('Franz','Ich bekomme ein St\u00fcck Apfelstrudel und einen Eisbecher.'),
 ('Greta','Warum das? Du sollst eine Bratwurst nehmen.'),
 ('Franz','Nein, ich bin zufrieden. Ich habe keinen gro\u00dfen Hunger.'),
 ('Greta','Ach so, dann ist das genug.'),
 ('Greta','Diese Gastst\u00e4tte ist schrecklich! Ich m\u00f6chte etwas zu essen!'),('Franz','Wir gehen!')]
add(slug='op-dlg-de-im-restaurant', lang='de', cat='dialogue', level='A2',
    title='Im Restaurant', summary='Zwei Freunde bestellen Essen und warten danach zwanzig Minuten.',
    body={'setting':'Franz und Greta treffen sich; dann sitzen sie in der Gastst\u00e4tte, und zwanzig Minuten sp\u00e4ter sind sie immer noch dort.',
          'turns':[{'speaker':a,'text':b} for a,b in de_turns]},
    tags=['essen','restaurant'], source_type='open_license',
    source_title='Wikibooks, German/Level I/Essen, Dialogue «Ich habe Hunger!»',
    source_author='Wikibooks contributors',
    source_url='https://en.wikibooks.org/wiki/German/Level_I/Essen',
    license='CC BY-SA 4.0', license_url='https://creativecommons.org/licenses/by-sa/4.0/',
    is_adapted=True,
    adaptation_note='Dialog unver\u00e4ndert aus der Tabelle der Lektion; die Szenenangaben stehen jetzt im setting-Feld, Niveau und Titel sind unsere.')
ru_turns=[('Саша','Привет! Меня зовут Саша. Как тебя зовут?'),('Катя','Привет, Саша. Меня зовут Катя. Как дела?'),
 ('Саша','Хорошо. А у тебя?'),('Катя','Очень хорошо.'),('Саша','Я студент. А ты студентка?'),
 ('Катя','Да, я студентка.'),('Саша','Ну, пока!')]
add(slug='op-dlg-ru-kak-tebya-zovut', lang='ru', cat='dialogue', level='A1',
    title='Как тебя зовут?', summary='Саша и Катя знакомятся.',
    body={'setting':'Двое студентов знакомятся.', 'turns':[{'speaker':a,'text':b} for a,b in ru_turns]},
    tags=['знакомство','разговор'], source_type='open_license',
    source_title='Wikibooks, Russian/Lesson 1, Dialogue',
    source_author='Wikibooks contributors',
    source_url='https://en.wikibooks.org/wiki/Russian/Lesson_1',
    license='CC BY-SA 4.0', license_url='https://creativecommons.org/licenses/by-sa/4.0/',
    is_adapted=True,
    adaptation_note='Диалог скопирован из таблицы урока без изменений; ударения сняты. Сцена и уровень наши.')

# --- French: Wikibooks (CC BY-SA 4.0), two A1 dialogues
for slug,title,setting,turns in [
 ('op-dlg-fr-jacques-et-marie','Jacques et Marie','Two people meet in the evening and introduce themselves.',
  [('Jacques','Bonsoir, Marie.'),('Marie','Euh ? Tu t\u2019appelles comment ?'),('Jacques','Moi, je m\u2019appelle Jacques.'),
   ('Marie','Ah, oui. Quoi de neuf, Jacques ?'),('Jacques','Pas grand-chose. Alors, au revoir, \u00e0 demain, Marie.'),('Marie','\u00c0 la prochaine, Jacques.')]),
 ('op-dlg-fr-simple-conversation','Une conversation simple','Two friends, Olivier and Luc, meet in the street.',
  [('Olivier','Salut Luc. \u00c7a va ?'),('Luc','\u00c7a va bien, merci. Et toi, \u00e7a va ?'),('Olivier','Pas mal.'),
   ('Luc','Quoi de neuf ?'),('Olivier','Pas grand-chose. Au revoir Luc.'),('Luc','Au revoir, \u00e0 demain.')])]:
    add(slug=slug, lang='fr', cat='dialogue', level='A1', title=title, summary=setting,
        body={'setting':setting,'turns':[{'speaker':a,'text':b} for a,b in turns]},
        tags=['greetings','conversation'], source_type='open_license',
        source_title='Wikibooks, French/Lessons/Greetings',
        source_author='Wikibooks contributors',
        source_url='https://en.wikibooks.org/wiki/French/Lessons/Greetings',
        license='CC BY-SA 4.0', license_url='https://creativecommons.org/licenses/by-sa/4.0/',
        is_adapted=True,
        adaptation_note='Dialogue copied verbatim from the lesson\u2019s dialogue template; the setting line, the level and the speaker assignment are ours. The lesson links an audio file for this dialogue, but that file is missing on Wikibooks, so the item has no audio.')

# --- Korean: Wikibooks (CC BY-SA 4.0), the first dialogue from that route
add(slug='op-dlg-ko-greetings', lang='ko', cat='dialogue', level='A1',
    title='인사 (Greetings)',
    summary='Two students meet for the first time: 찬호, a Korean student, and 조세프, visiting from America.',
    body={'setting':'A school in Korea. Two students are introduced.',
          'turns':[{'speaker':'찬호','text':'안녕하십니까, 조세프 씨?'},
                   {'speaker':'조세프','text':'네. 안녕하십니까, 찬호 씨?'},
                   {'speaker':'찬호','text':'만나서 반갑습니다.'},
                   {'speaker':'조세프','text':'저도요. 저는 집에 갑니다.'},
                   {'speaker':'찬호','text':'네. 안녕히 가십시오.'},
                   {'speaker':'조세프','text':'안녕히 계십시오.'}]},
    tags=['greetings','conversation'], source_type='open_license',
    source_title='Wikibooks, Korean/Lesson I1: Greetings',
    source_author='Wikibooks contributors',
    source_url='https://en.wikibooks.org/wiki/Korean/Lesson_I1',
    license='CC BY-SA 4.0', license_url='https://creativecommons.org/licenses/by-sa/4.0/',
    is_adapted=True,
    adaptation_note='The dialogue is copied verbatim from the lesson; the setting line, the level and the speaker names are ours. The lesson text itself is not used.')

DIB='Deutsch im Blick, 2nd edition (COERLL, 2017)'
DIBU='https://coerll.utexas.edu/dib/'
add(slug='op-ct-de-reiseziel',lang='de',cat='conversation_topic',level='A2',title='Mein Reiseziel',summary='Über Reiseziele sprechen und Gründe nennen.',body={'prompt':'Sprechen Sie mit anderen Studierenden in Ihrer Gruppe: Wohin möchten Sie reisen, und warum? Nennen Sie ein Ziel und zwei Gründe.','questions':['Wohin möchten Sie reisen?','Warum gerade dorthin: wegen der Sehenswürdigkeiten oder wegen der Aktivitäten?','Wer würde mit Ihnen reisen?','Was würden Sie dort unbedingt machen?']},tags=['reisen','sprechen'],source_type='open_license',source_title=DIB+', Kapitel 6, Aktivität 14 «Mein Reiseziel»',source_author='Zsuzsanna Abrams (COERLL)',source_url=DIBU,license=CCBY,license_url=CCBYU,is_adapted=True,adaptation_note='Die Aufgabe aus Kapitel 6 wurde gekürzt und in die Fragenform des Kurses gebracht.')
add(slug='op-ct-de-begruessungen',lang='de',cat='conversation_topic',level='A1',title='Begrüßungen vergleichen',summary='Verschiedene Formen der Begrüßung im deutschsprachigen Raum.',body={'prompt':'Im Deutschen, Österreichischen und in der Schweiz grüßt man unterschiedlich. Sammeln Sie Begrüßungen und probieren Sie sie in einem kurzen Gespräch aus.','questions':['Wie begrüßen Sie eine Freundin, wie einen Lehrer?','Welche Begrüßung hören Sie in Deutschland, welche in Österreich?','Was sagen Sie am Morgen, was am Abend?','Welche Begrüßung aus Ihrer Sprache fehlt im Deutschen?']},tags=['begrüßung','sprechen'],source_type='open_license',source_title=DIB+', Kapitel 1, Aktivität 32 «Sprechen Sie Deutsch?»',source_author='Zsuzsanna Abrams (COERLL)',source_url=DIBU,license=CCBY,license_url=CCBYU,is_adapted=True,adaptation_note='Aus der Aufgabe zu Begrüßungen wurden Sprechfragen gebaut.')
add(slug='op-wt-de-reisebericht',lang='de',cat='writing_topic',level='B1',title='Ihr eigener Reisebericht',summary='Einen kurzen Reisebericht schreiben.',body={'prompt':'Schreiben Sie Ihren eigenen Reisebericht: Wohin sind Sie gereist, wie war die Reise, und was hat Sie überrascht?','guidance':['Schreiben Sie in der Vergangenheit.','Beschreiben Sie einen Ort mit zwei Adjektiven.','Beenden Sie den Bericht mit einer Empfehlung.'],'min_words':120},tags=['reisen','schreiben'],source_type='open_license',source_title=DIB+', Kapitel 6, Abschnitt C «Ihr Reisebericht»',source_author='Zsuzsanna Abrams (COERLL)',source_url=DIBU,license=CCBY,license_url=CCBYU,is_adapted=True,adaptation_note='Die Aufgabe wurde um Gliederungshinweise und eine Wortzahl ergänzt.')
add(slug='op-wt-de-wetterbericht',lang='de',cat='writing_topic',level='A2',title='Ein Wetterbericht für Ihre Region',summary='Wetter beschreiben und Ausdrücke aus dem Kapitel benutzen.',body={'prompt':'Schreiben Sie einen Wetterbericht für Ihre Region: Wie ist das Wetter heute, und wie wird es morgen?','guidance':['Benutzen Sie mindestens fünf Ausdrücke zum Wetter.','Nennen Sie Temperaturen.','Geben Sie einen Rat für morgen.'],'min_words':60},tags=['wetter','schreiben'],source_type='open_license',source_title=DIB+', Kapitel 6, Aktivität 32 «Nun zu Ihnen!»',source_author='Zsuzsanna Abrams (COERLL)',source_url=DIBU,license=CCBY,license_url=CCBYU,is_adapted=True,adaptation_note='Die Aufgabe wurde in die Prompt-Form des Kurses gebracht.')
add(slug='op-wt-de-mitbringsel',lang='de',cat='writing_topic',level='A2',title='Ein Mitbringsel von der Reise',summary='Vier bis fünf Sätze über ein Geschenk von einer Reise.',body={'prompt':'Bringen Sie jemandem etwas von einer Reise mit? Schreiben Sie vier bis fünf Sätze darüber, wem Sie was von Ihrer letzten Reise mitgebracht haben.','guidance':['Nennen Sie die Person und ihr Verhältnis zu Ihnen.','Sagen Sie, was es ist und warum gerade das.','Schreiben Sie, wie die Person reagiert hat.'],'min_words':50},tags=['reisen','schreiben'],source_type='open_license',source_title=DIB+', Kapitel 6, Aufgabe «Und Sie? Bringen Sie jemandem etwas von einer Reise mit?»',source_author='Zsuzsanna Abrams (COERLL)',source_url=DIBU,license=CCBY,license_url=CCBYU,is_adapted=True,adaptation_note='Die Aufgabe wurde um drei Gliederungshinweise ergänzt.')


# --- extra readings from the same verified sources
pt_all=read('pg31347.txt')
m2s=list(re.finditer(r'^\s*UM POETA L[ÍI]RICO\s*$', pt_all, flags=re.M|re.I))
m2=m2s[-1]
reading('op-pt-eca-um-poeta-lyrico','pt','C1','Um Poeta Lírico','O conto «Um Poeta Lírico», de Eça de Queirós, nas primeiras linhas.',
        first_words(pt_all[m2.end():m2.end()+4000],200),
        'Contos de Eça de Queirós, «Um Poeta Lírico»','José Maria de Eça de Queirós','https://www.gutenberg.org/ebooks/31347',tags=['conto','literatura'])
reading('op-zh-sunzi-mougong','zh','C1','孫子兵法 · 謀攻第三','《孫子兵法》第三篇「謀攻」。',zh_chapter('謀攻第三'),'孫子兵法，謀攻第三','孫武','https://zh.wikisource.org/wiki/孫子兵法',licence=SABY,lurl=SABYU,tags=['古文','兵法'],note='文字取自維基文庫轉錄本（CC BY-SA 4.0）；原著已進入公有領域。')
reading('op-ko-hyeon-unsu-2','ko','C1','운수 좋은 날 (후반부)','현진건의 단편 소설 후반부.',first_words(' '.join(ko.split()[200:420]),200),'현진건, 「운수 좋은 날」 (후반부)','현진건','https://ko.wikisource.org/wiki/운수_좋은_날',licence=SABY,lurl=SABYU,tags=['소설','문학'],note='위키문헌 전사본(CC BY-SA 4.0)에서 이어지는 부분을 옮겼습니다.')
reading('op-tr-seyfettin-kasagi-2','tr','B2','Kaşağı (devamı)','Ömer Seyfettin\u2019in öyküsünün devamı.',first_words(' '.join(tr.split()[200:400]),200),'Ömer Seyfettin, «Kaşağı» (devamı)','Ömer Seyfettin','https://tr.wikisource.org/wiki/Kaşağı',licence=SABY,lurl=SABYU,tags=['öykü','edebiyat'],note='Metin Vikikaynak transkripsiyonundan alınmıştır (CC BY-SA 4.0).')
reading('op-ja-soseki-wagahai-2','ja','C1','吾輩は猫である（続き）','夏目漱石の小説の続きの部分。',ja[ji+700:ji+1500] if ji>0 else ja[700:1500],'夏目漱石『吾輩は猫である』','夏目漱石','https://ja.wikisource.org/wiki/吾輩は猫である',licence=SABY,lurl=SABYU,tags=['小説','文学'],note='本文はウィキソースの翻刻（CC BY-SA 4.0）から引用。')

def wordcount(t):
    if re.search(r'[\u4e00-\u9fff\u3040-\u30ff]',t): return round(len(re.sub(r'\s+','',t))/1.8)
    return len(t.split())
def body_text(item):
    b=item['body']; parts=[]
    for c in b.get('chapters',[]): parts.append(c.get('content',''))
    for t in b.get('turns',[]): parts.append(t.get('text',''))
    if b.get('prompt'): parts.append(b['prompt'])
    if b.get('questions'): parts.append(' '.join(b['questions']))
    if b.get('guidance'): parts.append(' '.join(b['guidance']))
    return ' '.join(parts).strip()
problems=[]
for it in ITEMS:
    txt=body_text(it)
    min_len = 20 if re.search(r'[\u4e00-\u9fff\u3040-\u30ff]', txt) else 40
    if len(txt)<min_len: problems.append((it['slug'],'short',len(txt)))
    if it['cat']=='listening' and not it['body'].get('audio_url'): problems.append((it['slug'],'no audio'))
    it['word_count']=wordcount(txt); it['est_minutes']=max(1,round(it['word_count']/130))
    if it['cat']=='listening':
        q=it['body']['quiz']
        if len(q['options'])!=4 or len(set(q['options']))!=4: problems.append((it['slug'],'quiz opts'))
from collections import Counter
c=Counter((i['lang'],i['cat']) for i in ITEMS)
langs=['en','es','fr','de','it','pt','ru','ar','tr','ja','ko','zh']; cats=['reading','dialogue','listening','conversation_topic','writing_topic']
print('items',len(ITEMS)); print('lang '+' '.join(f'{x:>18}' for x in cats))
for l in langs: print(l,' '.join(f'{c[(l,x)]:>18}' for x in cats),'total',sum(c[(l,x)] for x in cats))
print('PROBLEMS',problems)
json.dump(ITEMS,open(os.path.join(SRC,'items.json'),'w',encoding='utf-8'),ensure_ascii=False,indent=1)
