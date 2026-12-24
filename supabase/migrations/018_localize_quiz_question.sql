-- ============================================================
--  018  Non-English episodes carrying the English quiz question
--
--  Migration 016 seeds a per-language question, but episodes copied
--  from content_items before it still hold the English string, so an
--  Arabic episode asks its quiz in English. This patches only rows
--  whose question is still that exact English string and whose
--  language is not English, so real English episodes are untouched
--  and any question already translated is left alone.
--
--  Re-runnable: the WHERE clause stops matching once a row is fixed.
--
--  ROLLBACK: no schema change; restoring the English question would
--  be the reverse update, kept in rollback/018_quiz_question_rollback.sql
-- ============================================================

begin;

with translated(language_code, text) as (
  values
    ('ar', 'أي جملة وردت في هذا الحوار؟'),
    ('de', 'Welcher Satz kommt in diesem Dialog vor?'),
    ('es', '¿Qué frase aparece en este diálogo?'),
    ('fr', 'Quelle phrase apparaît dans ce dialogue ?'),
    ('it', 'Quale frase compare in questo dialogo?'),
    ('ja', 'この会話に出てくる文はどれですか。'),
    ('ko', '이 대화에 나오는 문장은 무엇입니까?'),
    ('pt', 'Qual frase aparece neste diálogo?'),
    ('ru', 'Какая фраза есть в этом диалоге?'),
    ('tr', 'Bu diyalogda hangi cümle geçiyor?'),
    ('zh', '哪句话出现在这段对话里？')
)
update public.podcasts p
set quiz = jsonb_set(p.quiz, '{question}', to_jsonb(t.text), true)
from translated t
where p.language_code = t.language_code
  and p.language_code <> 'en'
  and p.quiz ->> 'question' = 'Which line appears in this dialogue?';

commit;
