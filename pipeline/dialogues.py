"""Listening episodes: short dialogues written for this product.

Each entry is one situation per language: four turns between two people, then a
quiz that asks whether the learner followed the situation - where it happened,
what someone wanted, which choice was made - not whether they can spot a line
they just heard.  Every line is written in the language it is shown in.

The situations are the same twelve across languages so a learner moving between
languages meets the same scene, and the level of each situation is stated once
here rather than per language.
"""

SITUATIONS = [
    dict(key='meet', level='A0', minutes=2,
         en='Meeting someone new', ar='التعرّف على شخص جديد', de='Jemanden kennenlernen',
         es='Conocer a alguien', fr='Rencontrer quelqu’un', it='Conoscere qualcuno',
         pt='Conhecer alguém', ru='Знакомство', tr='Yeni biriyle tanışma',
         ja='はじめて会う', ko='처음 만나기', zh='初次见面'),
    dict(key='cafe', level='A1', minutes=3,
         en='At the café', ar='في المقهى', de='Im Café',
         es='En la cafetería', fr='Au café', it='Al bar',
         pt='No café', ru='В кафе', tr='Kafede',
         ja='カフェで', ko='카페에서', zh='在咖啡馆'),
    dict(key='directions', level='A1', minutes=3,
         en='Asking the way', ar='السؤال عن الطريق', de='Nach dem Weg fragen',
         es='Preguntar el camino', fr='Demander son chemin', it='Chiedere la strada',
         pt='Perguntar o caminho', ru='Как пройти', tr='Yol sorma',
         ja='道をたずねる', ko='길 묻기', zh='问路'),
    dict(key='pharmacy', level='A2', minutes=3,
         en='At the pharmacy', ar='في الصيدلية', de='In der Apotheke',
         es='En la farmacia', fr='À la pharmacie', it='In farmacia',
         pt='Na farmácia', ru='В аптеке', tr='Eczanede',
         ja='薬局で', ko='약국에서', zh='在药店'),
]

DIALOGUES = {}

DIALOGUES['en'] = {
 'meet': dict(names=['Nora', 'Sam'], turns=[
   ('Nora', 'f', 'Hi, I’m Nora. Are you new here?'),
   ('Sam', 'm', 'Yes, I moved here last week. I’m Sam.'),
   ('Nora', 'f', 'Nice to meet you, Sam. Where are you from?'),
   ('Sam', 'm', 'From Alexandria, but I work in Cairo now.'),
 ], quiz=dict(
   question='Why is Sam here?',
   options=['He is on holiday for a week.', 'He moved here for work.', 'He is visiting his family.', 'He is looking for a flat.'],
   correct=1,
   explanation='Sam says he moved last week and works in Cairo now, so he is here for work.')),
 'cafe': dict(names=['Nora', 'Sam'], turns=[
   ('Sam', 'm', 'Good morning. Can I have a coffee, please?'),
   ('Nora', 'f', 'Small or large?'),
   ('Sam', 'm', 'Small, and a piece of that cake.'),
   ('Nora', 'f', 'That is four pounds fifty. Take a seat and I’ll bring it over.'),
 ], quiz=dict(
   question='What does Sam want to drink?',
   options=['A large tea', 'A small coffee', 'A glass of water', 'Nothing to drink'],
   correct=1,
   explanation='He asks for a coffee and says "small" when Nora asks about the size.')),
 'directions': dict(names=['Nora', 'Sam'], turns=[
   ('Sam', 'm', 'Excuse me, how do I get to the station?'),
   ('Nora', 'f', 'Go straight on, then turn left at the bank.'),
   ('Sam', 'm', 'Is it far?'),
   ('Nora', 'f', 'About ten minutes on foot. You can also take the bus.'),
 ], quiz=dict(
   question='Where does Nora tell Sam to turn?',
   options=['Right at the school', 'Left at the bank', 'Left at the station', 'Right after the bridge'],
   correct=1,
   explanation='She says to go straight on and turn left at the bank.')),
 'pharmacy': dict(names=['Nora', 'Sam'], turns=[
   ('Sam', 'm', 'Good evening. I have a sore throat and a headache.'),
   ('Nora', 'f', 'How long have you had them?'),
   ('Sam', 'm', 'Since yesterday. I don’t have a fever.'),
   ('Nora', 'f', 'Take these tablets twice a day after food. If it gets worse, see a doctor.'),
 ], quiz=dict(
   question='What does the pharmacist tell Sam to do?',
   options=['Take the tablets once a week', 'Take the tablets twice a day after food', 'Stop eating for a day', 'Come back tomorrow morning'],
   correct=1,
   explanation='She says twice a day after food, and to see a doctor if it gets worse.')),
}

DIALOGUES['ar'] = {
 'meet': dict(names=['سلمى', 'كريم'], turns=[
   ('سلمى', 'f', 'أهلًا، أنا سلمى. هل أنت جديد هنا؟'),
   ('كريم', 'm', 'نعم، انتقلت إلى هنا الأسبوع الماضي. أنا كريم.'),
   ('سلمى', 'f', 'تشرّفت يا كريم. من أين أنت؟'),
   ('كريم', 'm', 'من الإسكندرية، لكنني أعمل في القاهرة الآن.'),
 ], quiz=dict(
   question='لماذا جاء كريم إلى هنا؟',
   options=['في إجازة لمدة أسبوع', 'لأنه انتقل من أجل العمل', 'لزيارة عائلته', 'للبحث عن شقة'],
   correct=1,
   explanation='يقول كريم إنه انتقل الأسبوع الماضي وإنه يعمل في القاهرة الآن، فهو هنا من أجل العمل.')),
 'cafe': dict(names=['كريم', 'سلمى'], turns=[
   ('كريم', 'm', 'صباح الخير. ممكن قهوة، لو سمحتِ؟'),
   ('سلمى', 'f', 'صغيرة أم كبيرة؟'),
   ('كريم', 'm', 'صغيرة، وقطعة من الكيكة هذه.'),
   ('سلمى', 'f', 'الحساب أربعة جنيهات ونصف. اجلس وسأحضرها لك.'),
 ], quiz=dict(
   question='ماذا يريد كريم أن يشرب؟',
   options=['شاي كبير', 'قهوة صغيرة', 'كوب ماء', 'لا شيء'],
   correct=1,
   explanation='يطلب قهوة، ويقول «صغيرة» عندما تسأله سلمى عن الحجم.')),
 'directions': dict(names=['كريم', 'سلمى'], turns=[
   ('كريم', 'm', 'لو سمحتِ، كيف أصل إلى المحطة؟'),
   ('سلمى', 'f', 'امشِ على طول، ثم اتجه يسارًا عند البنك.'),
   ('كريم', 'm', 'هل هي بعيدة؟'),
   ('سلمى', 'f', 'حوالي عشر دقائق على القدم. يمكنك أيضًا أن تأخذ الحافلة.'),
 ], quiz=dict(
   question='أين تقول سلمى لكريم أن يتجه؟',
   options=['يمينًا عند المدرسة', 'يسارًا عند البنك', 'يسارًا عند المحطة', 'يمينًا بعد الكوبري'],
   correct=1,
   explanation='تقول له أن يمشي على طول ثم يتجه يسارًا عند البنك.')),
 'pharmacy': dict(names=['كريم', 'سلمى'], turns=[
   ('كريم', 'm', 'مساء الخير. عندي التهاب في الحلق وصداع.'),
   ('سلمى', 'f', 'منذ متى وهما معك؟'),
   ('كريم', 'm', 'منذ أمس. لا توجد عندي حرارة.'),
   ('سلمى', 'f', 'خُذ هذه الأقراص مرتين يوميًا بعد الأكل. وإذا ساءت الحالة، راجع طبيبًا.'),
 ], quiz=dict(
   question='ماذا تطلب الصيدلانية من كريم أن يفعل؟',
   options=['أن يأخذ الأقراص مرة في الأسبوع', 'أن يأخذ الأقراص مرتين يوميًا بعد الأكل', 'أن يمتنع عن الأكل يومًا', 'أن يعود صباح الغد'],
   correct=1,
   explanation='تقول «مرتين يوميًا بعد الأكل»، وتنصحه بمراجعة طبيب إذا ساءت الحالة.')),
}

DIALOGUES['es'] = {
 'meet': dict(names=['Lucía', 'Mateo'], turns=[
   ('Lucía', 'f', 'Hola, soy Lucía. ¿Eres nuevo aquí?'),
   ('Mateo', 'm', 'Sí, me mudé la semana pasada. Soy Mateo.'),
   ('Lucía', 'f', 'Encantada, Mateo. ¿De dónde eres?'),
   ('Mateo', 'm', 'De Sevilla, pero ahora trabajo en Madrid.'),
 ], quiz=dict(
   question='¿Por qué está Mateo aquí?',
   options=['Está de vacaciones una semana.', 'Se mudó por trabajo.', 'Está visitando a su familia.', 'Está buscando un piso.'],
   correct=1,
   explanation='Dice que se mudó la semana pasada y que ahora trabaja en Madrid, así que está aquí por trabajo.')),
 'cafe': dict(names=['Mateo', 'Lucía'], turns=[
   ('Mateo', 'm', 'Buenos días. ¿Me pones un café, por favor?'),
   ('Lucía', 'f', '¿Pequeño o grande?'),
   ('Mateo', 'm', 'Pequeño, y un trozo de ese pastel.'),
   ('Lucía', 'f', 'Son cuatro con cincuenta. Siéntate y te lo llevo.'),
 ], quiz=dict(
   question='¿Qué quiere beber Mateo?',
   options=['Un té grande', 'Un café pequeño', 'Un vaso de agua', 'Nada de beber'],
   correct=1,
   explanation='Pide un café y dice «pequeño» cuando Lucía pregunta por el tamaño.')),
 'directions': dict(names=['Mateo', 'Lucía'], turns=[
   ('Mateo', 'm', 'Perdona, ¿cómo llego a la estación?'),
   ('Lucía', 'f', 'Sigue recto y luego gira a la izquierda en el banco.'),
   ('Mateo', 'm', '¿Está lejos?'),
   ('Lucía', 'f', 'Unos diez minutos andando. También puedes coger el autobús.'),
 ], quiz=dict(
   question='¿Dónde le dice Lucía a Mateo que gire?',
   options=['A la derecha en la escuela', 'A la izquierda en el banco', 'A la izquierda en la estación', 'A la derecha después del puente'],
   correct=1,
   explanation='Le dice que siga recto y gire a la izquierda en el banco.')),
 'pharmacy': dict(names=['Mateo', 'Lucía'], turns=[
   ('Mateo', 'm', 'Buenas tardes. Me duele la garganta y la cabeza.'),
   ('Lucía', 'f', '¿Desde cuándo?'),
   ('Mateo', 'm', 'Desde ayer. No tengo fiebre.'),
   ('Lucía', 'f', 'Toma estas pastillas dos veces al día después de comer. Si empeora, ve al médico.'),
 ], quiz=dict(
   question='¿Qué le dice la farmacéutica a Mateo que haga?',
   options=['Tomar las pastillas una vez por semana', 'Tomar las pastillas dos veces al día después de comer', 'No comer durante un día', 'Volver mañana por la mañana'],
   correct=1,
   explanation='Le dice dos veces al día después de comer, y que vaya al médico si empeora.')),
}

DIALOGUES['fr'] = {
 'meet': dict(names=['Camille', 'Youssef'], turns=[
   ('Camille', 'f', 'Bonjour, je suis Camille. Tu es nouveau ici ?'),
   ('Youssef', 'm', 'Oui, j’ai déménagé la semaine dernière. Je m’appelle Youssef.'),
   ('Camille', 'f', 'Enchantée, Youssef. Tu viens d’où ?'),
   ('Youssef', 'm', 'De Lyon, mais je travaille à Paris maintenant.'),
 ], quiz=dict(
   question='Pourquoi Youssef est-il ici ?',
   options=['Il est en vacances pour une semaine.', 'Il a déménagé pour son travail.', 'Il rend visite à sa famille.', 'Il cherche un appartement.'],
   correct=1,
   explanation='Il dit qu’il a déménagé la semaine dernière et qu’il travaille à Paris maintenant : il est ici pour son travail.')),
 'cafe': dict(names=['Youssef', 'Camille'], turns=[
   ('Youssef', 'm', 'Bonjour. Je voudrais un café, s’il vous plaît.'),
   ('Camille', 'f', 'Petit ou grand ?'),
   ('Youssef', 'm', 'Petit, et une part de ce gâteau.'),
   ('Camille', 'f', 'Ça fait quatre euros cinquante. Asseyez-vous, je vous l’apporte.'),
 ], quiz=dict(
   question='Que veut boire Youssef ?',
   options=['Un grand thé', 'Un petit café', 'Un verre d’eau', 'Rien à boire'],
   correct=1,
   explanation='Il commande un café et répond « petit » quand Camille demande la taille.')),
 'directions': dict(names=['Youssef', 'Camille'], turns=[
   ('Youssef', 'm', 'Excusez-moi, comment aller à la gare ?'),
   ('Camille', 'f', 'Allez tout droit, puis tournez à gauche devant la banque.'),
   ('Youssef', 'm', 'C’est loin ?'),
   ('Camille', 'f', 'Environ dix minutes à pied. Vous pouvez aussi prendre le bus.'),
 ], quiz=dict(
   question='Où Camille dit-elle à Youssef de tourner ?',
   options=['À droite devant l’école', 'À gauche devant la banque', 'À gauche devant la gare', 'À droite après le pont'],
   correct=1,
   explanation='Elle dit d’aller tout droit puis de tourner à gauche devant la banque.')),
 'pharmacy': dict(names=['Youssef', 'Camille'], turns=[
   ('Youssef', 'm', 'Bonsoir. J’ai mal à la gorge et à la tête.'),
   ('Camille', 'f', 'Depuis quand ?'),
   ('Youssef', 'm', 'Depuis hier. Je n’ai pas de fièvre.'),
   ('Camille', 'f', 'Prenez ces comprimés deux fois par jour après les repas. Si ça empire, voyez un médecin.'),
 ], quiz=dict(
   question='Que dit la pharmacienne à Youssef de faire ?',
   options=['Prendre les comprimés une fois par semaine', 'Prendre les comprimés deux fois par jour après les repas', 'Ne pas manger pendant une journée', 'Revenir demain matin'],
   correct=1,
   explanation='Elle dit deux fois par jour après les repas, et de voir un médecin si ça empire.')),
}

DIALOGUES['de'] = {
 'meet': dict(names=['Lena', 'Yusuf'], turns=[
   ('Lena', 'f', 'Hallo, ich bin Lena. Bist du neu hier?'),
   ('Yusuf', 'm', 'Ja, ich bin letzte Woche umgezogen. Ich heiße Yusuf.'),
   ('Lena', 'f', 'Freut mich, Yusuf. Woher kommst du?'),
   ('Yusuf', 'm', 'Aus Hamburg, aber jetzt arbeite ich in Berlin.'),
 ], quiz=dict(
   question='Warum ist Yusuf hier?',
   options=['Er macht eine Woche Urlaub.', 'Er ist wegen der Arbeit umgezogen.', 'Er besucht seine Familie.', 'Er sucht eine Wohnung.'],
   correct=1,
   explanation='Er sagt, er ist letzte Woche umgezogen und arbeitet jetzt in Berlin – also wegen der Arbeit.')),
 'cafe': dict(names=['Yusuf', 'Lena'], turns=[
   ('Yusuf', 'm', 'Guten Morgen. Ich möchte einen Kaffee, bitte.'),
   ('Lena', 'f', 'Klein oder groß?'),
   ('Yusuf', 'm', 'Klein, und ein Stück von diesem Kuchen.'),
   ('Lena', 'f', 'Das macht vier Euro fünfzig. Setz dich, ich bringe es dir.'),
 ], quiz=dict(
   question='Was möchte Yusuf trinken?',
   options=['Einen großen Tee', 'Einen kleinen Kaffee', 'Ein Glas Wasser', 'Nichts zu trinken'],
   correct=1,
   explanation='Er bestellt einen Kaffee und sagt „klein“, als Lena nach der Größe fragt.')),
 'directions': dict(names=['Yusuf', 'Lena'], turns=[
   ('Yusuf', 'm', 'Entschuldigung, wie komme ich zum Bahnhof?'),
   ('Lena', 'f', 'Geh geradeaus und dann links an der Bank.'),
   ('Yusuf', 'm', 'Ist es weit?'),
   ('Lena', 'f', 'Etwa zehn Minuten zu Fuß. Du kannst auch den Bus nehmen.'),
 ], quiz=dict(
   question='Wo soll Yusuf abbiegen?',
   options=['Rechts an der Schule', 'Links an der Bank', 'Links am Bahnhof', 'Rechts nach der Brücke'],
   correct=1,
   explanation='Sie sagt: geradeaus und dann links an der Bank.')),
 'pharmacy': dict(names=['Yusuf', 'Lena'], turns=[
   ('Yusuf', 'm', 'Guten Abend. Ich habe Halsschmerzen und Kopfschmerzen.'),
   ('Lena', 'f', 'Seit wann?'),
   ('Yusuf', 'm', 'Seit gestern. Fieber habe ich nicht.'),
   ('Lena', 'f', 'Nimm diese Tabletten zweimal täglich nach dem Essen. Wenn es schlimmer wird, geh zum Arzt.'),
 ], quiz=dict(
   question='Was soll Yusuf laut der Apothekerin tun?',
   options=['Die Tabletten einmal pro Woche nehmen', 'Die Tabletten zweimal täglich nach dem Essen nehmen', 'Einen Tag nichts essen', 'Morgen früh wiederkommen'],
   correct=1,
   explanation='Sie sagt zweimal täglich nach dem Essen und beim Arzt vorbeigehen, wenn es schlimmer wird.')),
}

DIALOGUES['it'] = {
 'meet': dict(names=['Giulia', 'Omar'], turns=[
   ('Giulia', 'f', 'Ciao, sono Giulia. Sei nuovo qui?'),
   ('Omar', 'm', 'Sì, mi sono trasferito la settimana scorsa. Sono Omar.'),
   ('Giulia', 'f', 'Piacere, Omar. Di dove sei?'),
   ('Omar', 'm', 'Di Napoli, ma adesso lavoro a Milano.'),
 ], quiz=dict(
   question='Perché Omar è qui?',
   options=['È in vacanza per una settimana.', 'Si è trasferito per lavoro.', 'Sta visitando la famiglia.', 'Sta cercando un appartamento.'],
   correct=1,
   explanation='Dice che si è trasferito la settimana scorsa e che adesso lavora a Milano: è qui per lavoro.')),
 'cafe': dict(names=['Omar', 'Giulia'], turns=[
   ('Omar', 'm', 'Buongiorno. Vorrei un caffè, per favore.'),
   ('Giulia', 'f', 'Piccolo o grande?'),
   ('Omar', 'm', 'Piccolo, e un pezzo di quella torta.'),
   ('Giulia', 'f', 'Sono quattro e cinquanta. Siediti, te lo porto io.'),
 ], quiz=dict(
   question='Cosa vuole bere Omar?',
   options=['Un tè grande', 'Un caffè piccolo', 'Un bicchiere d’acqua', 'Niente da bere'],
   correct=1,
   explanation='Ordina un caffè e dice «piccolo» quando Giulia chiede la dimensione.')),
 'directions': dict(names=['Omar', 'Giulia'], turns=[
   ('Omar', 'm', 'Scusi, come arrivo alla stazione?'),
   ('Giulia', 'f', 'Vada dritto e poi giri a sinistra davanti alla banca.'),
   ('Omar', 'm', 'È lontano?'),
   ('Giulia', 'f', 'Circa dieci minuti a piedi. Può anche prendere l’autobus.'),
 ], quiz=dict(
   question='Dove deve girare Omar?',
   options=['A destra davanti alla scuola', 'A sinistra davanti alla banca', 'A sinistra davanti alla stazione', 'A destra dopo il ponte'],
   correct=1,
   explanation='Gli dice di andare dritto e girare a sinistra davanti alla banca.')),
 'pharmacy': dict(names=['Omar', 'Giulia'], turns=[
   ('Omar', 'm', 'Buonasera. Ho mal di gola e mal di testa.'),
   ('Giulia', 'f', 'Da quando?'),
   ('Omar', 'm', 'Da ieri. Non ho la febbre.'),
   ('Giulia', 'f', 'Prenda queste compresse due volte al giorno dopo i pasti. Se peggiora, vada dal medico.'),
 ], quiz=dict(
   question='Cosa dice la farmacista a Omar di fare?',
   options=['Prendere le compresse una volta a settimana', 'Prendere le compresse due volte al giorno dopo i pasti', 'Non mangiare per un giorno', 'Tornare domani mattina'],
   correct=1,
   explanation='Dice due volte al giorno dopo i pasti, e di andare dal medico se peggiora.')),
}

DIALOGUES['pt'] = {
 'meet': dict(names=['Beatriz', 'Rui'], turns=[
   ('Beatriz', 'f', 'Olá, eu sou a Beatriz. És novo aqui?'),
   ('Rui', 'm', 'Sim, mudei-me na semana passada. Sou o Rui.'),
   ('Beatriz', 'f', 'Prazer, Rui. De onde és?'),
   ('Rui', 'm', 'Do Porto, mas agora trabalho em Lisboa.'),
 ], quiz=dict(
   question='Porque é que o Rui está aqui?',
   options=['Está de férias uma semana.', 'Mudou-se por causa do trabalho.', 'Está a visitar a família.', 'Está à procura de um apartamento.'],
   correct=1,
   explanation='Diz que se mudou na semana passada e que agora trabalha em Lisboa, por isso está aqui por causa do trabalho.')),
 'cafe': dict(names=['Rui', 'Beatriz'], turns=[
   ('Rui', 'm', 'Bom dia. Queria um café, por favor.'),
   ('Beatriz', 'f', 'Pequeno ou grande?'),
   ('Rui', 'm', 'Pequeno, e uma fatia daquele bolo.'),
   ('Beatriz', 'f', 'São quatro euros e cinquenta. Sente-se, eu levo.'),
 ], quiz=dict(
   question='O que é que o Rui quer beber?',
   options=['Um chá grande', 'Um café pequeno', 'Um copo de água', 'Nada para beber'],
   correct=1,
   explanation='Pede um café e diz «pequeno» quando a Beatriz pergunta o tamanho.')),
 'directions': dict(names=['Rui', 'Beatriz'], turns=[
   ('Rui', 'm', 'Desculpe, como é que vou para a estação?'),
   ('Beatriz', 'f', 'Siga em frente e depois vire à esquerda no banco.'),
   ('Rui', 'm', 'É longe?'),
   ('Beatriz', 'f', 'Cerca de dez minutos a pé. Também pode apanhar o autocarro.'),
 ], quiz=dict(
   question='Onde é que a Beatriz diz ao Rui para virar?',
   options=['À direita na escola', 'À esquerda no banco', 'À esquerda na estação', 'À direita depois da ponte'],
   correct=1,
   explanation='Diz para seguir em frente e virar à esquerda no banco.')),
 'pharmacy': dict(names=['Rui', 'Beatriz'], turns=[
   ('Rui', 'm', 'Boa noite. Tenho dor de garganta e dor de cabeça.'),
   ('Beatriz', 'f', 'Desde quando?'),
   ('Rui', 'm', 'Desde ontem. Não tenho febre.'),
   ('Beatriz', 'f', 'Tome estes comprimidos duas vezes por dia depois das refeições. Se piorar, vá ao médico.'),
 ], quiz=dict(
   question='O que é que a farmacêutica diz ao Rui para fazer?',
   options=['Tomar os comprimidos uma vez por semana', 'Tomar os comprimidos duas vezes por dia depois das refeições', 'Não comer durante um dia', 'Voltar amanhã de manhã'],
   correct=1,
   explanation='Diz duas vezes por dia depois das refeições, e para ir ao médico se piorar.')),
}

DIALOGUES['ru'] = {
 'meet': dict(names=['Анна', 'Тимур'], turns=[
   ('Анна', 'f', 'Привет, я Анна. Ты здесь новенький?'),
   ('Тимур', 'm', 'Да, я переехал на прошлой неделе. Меня зовут Тимур.'),
   ('Анна', 'f', 'Очень приятно, Тимур. Откуда ты?'),
   ('Тимур', 'm', 'Из Казани, но сейчас я работаю в Москве.'),
 ], quiz=dict(
   question='Почему Тимур здесь?',
   options=['Он в отпуске на неделю.', 'Он переехал из-за работы.', 'Он приехал к родным.', 'Он ищет квартиру.'],
   correct=1,
   explanation='Он говорит, что переехал на прошлой неделе и сейчас работает в Москве, значит он здесь из-за работы.')),
 'cafe': dict(names=['Тимур', 'Анна'], turns=[
   ('Тимур', 'm', 'Доброе утро. Можно кофе, пожалуйста?'),
   ('Анна', 'f', 'Маленький или большой?'),
   ('Тимур', 'm', 'Маленький, и кусок вот того пирога.'),
   ('Анна', 'f', 'С вас четыре пятьдесят. Садитесь, я принесу.'),
 ], quiz=dict(
   question='Что Тимур хочет пить?',
   options=['Большой чай', 'Маленький кофе', 'Стакан воды', 'Ничего'],
   correct=1,
   explanation='Он заказывает кофе и говорит «маленький», когда Анна спрашивает про размер.')),
 'directions': dict(names=['Тимур', 'Анна'], turns=[
   ('Тимур', 'm', 'Извините, как пройти к вокзалу?'),
   ('Анна', 'f', 'Идите прямо, потом поверните налево у банка.'),
   ('Тимур', 'm', 'Это далеко?'),
   ('Анна', 'f', 'Минут десять пешком. Можно ещё поехать на автобусе.'),
 ], quiz=dict(
   question='Где Анна велит Тимуру повернуть?',
   options=['Направо у школы', 'Налево у банка', 'Налево у вокзала', 'Направо за мостом'],
   correct=1,
   explanation='Она говорит идти прямо и повернуть налево у банка.')),
 'pharmacy': dict(names=['Тимур', 'Анна'], turns=[
   ('Тимур', 'm', 'Добрый вечер. У меня болит горло и голова.'),
   ('Анна', 'f', 'С какого времени?'),
   ('Тимур', 'm', 'Со вчерашнего дня. Температуры нет.'),
   ('Анна', 'f', 'Принимайте эти таблетки два раза в день после еды. Если станет хуже, идите к врачу.'),
 ], quiz=dict(
   question='Что аптекарь советует Тимуру?',
   options=['Принимать таблетки раз в неделю', 'Принимать таблетки два раза в день после еды', 'Не есть целый день', 'Прийти завтра утром'],
   correct=1,
   explanation='Она говорит: два раза в день после еды, а если станет хуже — к врачу.')),
}

DIALOGUES['tr'] = {
 'meet': dict(names=['Elif', 'Mert'], turns=[
   ('Elif', 'f', 'Merhaba, ben Elif. Burada yeni misin?'),
   ('Mert', 'm', 'Evet, geçen hafta taşındım. Ben Mert.'),
   ('Elif', 'f', 'Memnun oldum Mert. Nerelisin?'),
   ('Mert', 'm', 'İzmirliyim ama şimdi İstanbul’da çalışıyorum.'),
 ], quiz=dict(
   question='Mert neden burada?',
   options=['Bir hafta tatilde.', 'İş için taşınmış.', 'Ailesini ziyaret ediyor.', 'Ev arıyor.'],
   correct=1,
   explanation='Geçen hafta taşındığını ve şimdi İstanbul’da çalıştığını söylüyor; yani iş için burada.')),
 'cafe': dict(names=['Mert', 'Elif'], turns=[
   ('Mert', 'm', 'Günaydın. Bir kahve alabilir miyim?'),
   ('Elif', 'f', 'Küçük mü büyük mü?'),
   ('Mert', 'm', 'Küçük, bir de şu pastadan bir dilim.'),
   ('Elif', 'f', 'Dört buçuk lira. Oturun, ben getiriyorum.'),
 ], quiz=dict(
   question='Mert ne içmek istiyor?',
   options=['Büyük bir çay', 'Küçük bir kahve', 'Bir bardak su', 'Hiçbir şey'],
   correct=1,
   explanation='Kahve istiyor ve Elif boyutunu sorunca «küçük» diyor.')),
 'directions': dict(names=['Mert', 'Elif'], turns=[
   ('Mert', 'm', 'Affedersiniz, istasyona nasıl gidebilirim?'),
   ('Elif', 'f', 'Düz gidin, sonra bankanın önünde sola dönün.'),
   ('Mert', 'm', 'Uzak mı?'),
   ('Elif', 'f', 'Yürüyerek on dakika kadar. Otobüse de binebilirsiniz.'),
 ], quiz=dict(
   question='Elif, Mert’e nerede dönmesini söylüyor?',
   options=['Okulun önünde sağa', 'Bankanın önünde sola', 'İstasyonun önünde sola', 'Köprüden sonra sağa'],
   correct=1,
   explanation='Düz gitmesini ve bankanın önünde sola dönmesini söylüyor.')),
 'pharmacy': dict(names=['Mert', 'Elif'], turns=[
   ('Mert', 'm', 'İyi akşamlar. Boğazım ve başım ağrıyor.'),
   ('Elif', 'f', 'Ne zamandan beri?'),
   ('Mert', 'm', 'Dünden beri. Ateşim yok.'),
   ('Elif', 'f', 'Bu hapları günde iki kez yemekten sonra alın. Kötüleşirse doktora gidin.'),
 ], quiz=dict(
   question='Eczacı Mert’e ne yapmasını söylüyor?',
   options=['Hapları haftada bir almasını', 'Hapları günde iki kez yemekten sonra almasını', 'Bir gün hiçbir şey yememesini', 'Yarın sabah gelmesini'],
   correct=1,
   explanation='Günde iki kez yemekten sonra diyor ve kötüleşirse doktora gitmesini söylüyor.')),
}

DIALOGUES['ja'] = {
 'meet': dict(names=['さくら', 'はると'], turns=[
   ('さくら', 'f', 'こんにちは、さくらです。ここは初めてですか。'),
   ('はると', 'm', 'はい、先週引っ越してきました。はるとです。'),
   ('さくら', 'f', 'はじめまして、はるとさん。ご出身はどちらですか。'),
   ('はると', 'm', '大阪です。でも今は東京で働いています。'),
 ], quiz=dict(
   question='はるとさんはどうしてここにいますか。',
   options=['一週間の休みです。', '仕事のために引っ越しました。', '家族に会いに来ました。', '部屋を探しています。'],
   correct=1,
   explanation='先週引っ越して、今は東京で働いていると言っているので、仕事のためです。')),
 'cafe': dict(names=['はると', 'さくら'], turns=[
   ('はると', 'm', 'おはようございます。コーヒーを一つお願いします。'),
   ('さくら', 'f', '小さいのと大きいの、どちらにしますか。'),
   ('はると', 'm', '小さいので、それからそのケーキも一つください。'),
   ('さくら', 'f', '四百五十円です。お席へどうぞ、お持ちします。'),
 ], quiz=dict(
   question='はるとさんは何を飲みますか。',
   options=['大きいお茶', '小さいコーヒー', 'お水', '何も飲みません'],
   correct=1,
   explanation='コーヒーを頼んで、大きさを聞かれて「小さいの」と答えています。')),
 'directions': dict(names=['はると', 'さくら'], turns=[
   ('はると', 'm', 'すみません、駅へはどう行けばいいですか。'),
   ('さくら', 'f', 'まっすぐ行って、銀行のところで左に曲がってください。'),
   ('はると', 'm', '遠いですか。'),
   ('さくら', 'f', '歩いて十分ぐらいです。バスでも行けますよ。'),
 ], quiz=dict(
   question='さくらさんはどこで曲がると言いましたか。',
   options=['学校のところで右', '銀行のところで左', '駅のところで左', '橋のあとで右'],
   correct=1,
   explanation='まっすぐ行って銀行のところで左に曲がると言っています。')),
 'pharmacy': dict(names=['はると', 'さくら'], turns=[
   ('はると', 'm', 'こんばんは。のどと頭が痛いです。'),
   ('さくら', 'f', 'いつからですか。'),
   ('はると', 'm', '昨日からです。熱はありません。'),
   ('さくら', 'f', 'この薬を一日二回、食後に飲んでください。悪くなったら医者に行ってください。'),
 ], quiz=dict(
   question='薬剤師ははるとさんに何をするように言いましたか。',
   options=['薬を週に一回飲む', '薬を一日二回、食後に飲む', '一日何も食べない', '明日の朝また来る'],
   correct=1,
   explanation='一日二回、食後に飲むように言い、悪くなったら医者に行くように言っています。')),
}

DIALOGUES['ko'] = {
 'meet': dict(names=['지민', '도윤'], turns=[
   ('지민', 'f', '안녕하세요, 저는 지민이에요. 여기 처음이세요?'),
   ('도윤', 'm', '네, 지난주에 이사 왔어요. 저는 도윤이에요.'),
   ('지민', 'f', '반가워요, 도윤 씨. 고향이 어디예요?'),
   ('도윤', 'm', '부산이에요. 그런데 지금은 서울에서 일해요.'),
 ], quiz=dict(
   question='도윤 씨는 왜 여기에 있나요?',
   options=['일주일 휴가예요.', '일 때문에 이사 왔어요.', '가족을 만나러 왔어요.', '집을 구하고 있어요.'],
   correct=1,
   explanation='지난주에 이사 왔고 지금 서울에서 일한다고 했으니 일 때문입니다.')),
 'cafe': dict(names=['도윤', '지민'], turns=[
   ('도윤', 'm', '안녕하세요. 커피 한 잔 주세요.'),
   ('지민', 'f', '작은 걸로 드릴까요, 큰 걸로 드릴까요?'),
   ('도윤', 'm', '작은 걸로 주시고, 그 케이크도 하나 주세요.'),
   ('지민', 'f', '사천오백 원입니다. 앉으세요, 가져다 드릴게요.'),
 ], quiz=dict(
   question='도윤 씨는 무엇을 마시나요?',
   options=['큰 차', '작은 커피', '물 한 잔', '아무것도 안 마셔요'],
   correct=1,
   explanation='커피를 주문하고 크기를 물었을 때 «작은 걸로»라고 말합니다.')),
 'directions': dict(names=['도윤', '지민'], turns=[
   ('도윤', 'm', '실례합니다, 역에 어떻게 가요?'),
   ('지민', 'f', '쭉 가시다가 은행에서 왼쪽으로 도세요.'),
   ('도윤', 'm', '멀어요?'),
   ('지민', 'f', '걸어서 십 분쯤 걸려요. 버스를 타셔도 돼요.'),
 ], quiz=dict(
   question='지민 씨는 어디에서 돌라고 했나요?',
   options=['학교에서 오른쪽', '은행에서 왼쪽', '역에서 왼쪽', '다리 지나서 오른쪽'],
   correct=1,
   explanation='쭉 가다가 은행에서 왼쪽으로 돌라고 했습니다.')),
 'pharmacy': dict(names=['도윤', '지민'], turns=[
   ('도윤', 'm', '안녕하세요. 목이 아프고 머리도 아파요.'),
   ('지민', 'f', '언제부터 그러셨어요?'),
   ('도윤', 'm', '어제부터요. 열은 없어요.'),
   ('지민', 'f', '이 약을 하루에 두 번 식사 후에 드세요. 더 나빠지면 병원에 가세요.'),
 ], quiz=dict(
   question='약사가 도윤 씨에게 무엇을 하라고 했나요?',
   options=['약을 일주일에 한 번 먹기', '약을 하루에 두 번 식사 후에 먹기', '하루 동안 아무것도 먹지 않기', '내일 아침에 다시 오기'],
   correct=1,
   explanation='하루에 두 번 식사 후에 먹으라고 했고, 더 나빠지면 병원에 가라고 했습니다.')),
}

DIALOGUES['zh'] = {
 'meet': dict(names=['小雨', '志强'], turns=[
   ('小雨', 'f', '你好，我叫小雨。你是新来的吗？'),
   ('志强', 'm', '是的，我上星期搬来的。我叫志强。'),
   ('小雨', 'f', '很高兴认识你，志强。你是哪里人？'),
   ('志强', 'm', '我是南京人，不过现在在上海工作。'),
 ], quiz=dict(
   question='志强为什么在这里？',
   options=['来休假一个星期。', '因为工作搬来的。', '来看家人。', '在找房子。'],
   correct=1,
   explanation='他说上星期搬来，现在在上海工作，所以是因为工作。')),
 'cafe': dict(names=['志强', '小雨'], turns=[
   ('志强', 'm', '早上好。请给我一杯咖啡。'),
   ('小雨', 'f', '要小杯还是大杯？'),
   ('志强', 'm', '小杯，再要一块那个蛋糕。'),
   ('小雨', 'f', '一共四块五。请坐，我给您送过来。'),
 ], quiz=dict(
   question='志强想喝什么？',
   options=['大杯茶', '小杯咖啡', '一杯水', '什么都不喝'],
   correct=1,
   explanation='他要了咖啡，小雨问杯型时他说“小杯”。')),
 'directions': dict(names=['志强', '小雨'], turns=[
   ('志强', 'm', '请问，去火车站怎么走？'),
   ('小雨', 'f', '一直往前走，到银行那儿向左拐。'),
   ('志强', 'm', '远吗？'),
   ('小雨', 'f', '走路大约十分钟。您也可以坐公交车。'),
 ], quiz=dict(
   question='小雨让志强在哪儿拐弯？',
   options=['在学校那儿向右拐', '在银行那儿向左拐', '在火车站那儿向左拐', '过桥以后向右拐'],
   correct=1,
   explanation='她说一直往前走，到银行那儿向左拐。')),
 'pharmacy': dict(names=['志强', '小雨'], turns=[
   ('志强', 'm', '晚上好。我嗓子疼，头也疼。'),
   ('小雨', 'f', '从什么时候开始的？'),
   ('志强', 'm', '从昨天开始的。我没有发烧。'),
   ('小雨', 'f', '这个药一天吃两次，饭后吃。如果更严重，就去看医生。'),
 ], quiz=dict(
   question='药师让志强怎么做？',
   options=['一个星期吃一次药', '一天吃两次，饭后吃', '一天不吃东西', '明天早上再来'],
   correct=1,
   explanation='她说一天两次、饭后吃，如果更严重就去看医生。')),
}
