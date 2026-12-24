-- Rollback for 018: put the English question back on the rows 018 changed.
begin;

update public.podcasts p
set quiz = jsonb_set(p.quiz, '{question}', to_jsonb('Which line appears in this dialogue?'::text), true)
where p.language_code <> 'en'
  and p.quiz ->> 'question' in (
    'أي جملة وردت في هذا الحوار؟',
    'Welcher Satz kommt in diesem Dialog vor?',
    '¿Qué frase aparece en este diálogo?',
    'Quelle phrase apparaît dans ce dialogue ?',
    'Quale frase compare in questo dialogo?',
    'この会話に出てくる文はどれですか。',
    '이 대화에 나오는 문장은 무엇입니까?',
    'Qual frase aparece neste diálogo?',
    'Какая фраза есть в этом диалоге?',
    'Bu diyalogda hangi cümle geçiyor?',
    '哪句话出现在这段对话里？'
  );

commit;
