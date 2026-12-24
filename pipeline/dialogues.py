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

SITUATIONS.extend([
    dict(key='family', level='A1', minutes=3,
         en='Talking about family', ar='الحديث عن العائلة', de='Über die Familie sprechen',
         es='Hablar de la familia', fr='Parler de sa famille', it='Parlare della famiglia',
         pt='Falar da família', ru='Разговор о семье', tr='Aileden bahsetmek',
         ja='家族の話', ko='가족 이야기', zh='聊家人'),
    dict(key='shopping', level='A1', minutes=3,
         en='Buying clothes', ar='شراء ملابس', de='Kleidung kaufen',
         es='Comprar ropa', fr='Acheter des vêtements', it='Comprare vestiti',
         pt='Comprar roupa', ru='Покупка одежды', tr='Kıyafet almak',
         ja='服を買う', ko='옷 사기', zh='买衣服'),
])

DIALOGUES['en'].update({
 'family': dict(names=['Nora', 'Sam'], turns=[
   ('Nora', 'f', 'Is that your family in the photo?'),
   ('Sam', 'm', 'Yes, that’s my sister and her two children.'),
   ('Nora', 'f', 'Do they live near you?'),
   ('Sam', 'm', 'About an hour away. We meet every Friday at my mother’s house.'),
 ], quiz=dict(
   question='When does Sam see his family?',
   options=['Every morning', 'Every Friday at his mother’s house', 'Once a month at his sister’s house', 'Only in the summer'],
   correct=1,
   explanation='He says they meet every Friday at his mother’s house.')),
 'shopping': dict(names=['Sam', 'Nora'], turns=[
   ('Sam', 'm', 'Excuse me, do you have this shirt in a medium?'),
   ('Nora', 'f', 'Only in blue and grey. The white one is small.'),
   ('Sam', 'm', 'I’ll take the blue one. How much is it?'),
   ('Nora', 'f', 'Twenty-two pounds. The fitting room is at the back.'),
 ], quiz=dict(
   question='What does Sam decide to buy?',
   options=['The white shirt in small', 'The blue shirt in medium', 'The grey shirt in large', 'Nothing'],
   correct=1,
   explanation='The white one is only small, so he takes the blue in medium.')),
})

DIALOGUES['ar'].update({
 'family': dict(names=['سلمى', 'كريم'], turns=[
   ('سلمى', 'f', 'هل هذه عائلتك في الصورة؟'),
   ('كريم', 'm', 'نعم، هذه أختي وطفلاها.'),
   ('سلمى', 'f', 'هل يسكنون قريبًا منك؟'),
   ('كريم', 'm', 'على بعد ساعة تقريبًا. نتقابل كل جمعة في بيت أمي.'),
 ], quiz=dict(
   question='متى يرى كريم عائلته؟',
   options=['كل صباح', 'كل جمعة في بيت أمه', 'مرة في الشهر في بيت أخته', 'في الصيف فقط'],
   correct=1,
   explanation='يقول إنهم يتقابلون كل جمعة في بيت أمه.')),
 'shopping': dict(names=['كريم', 'سلمى'], turns=[
   ('كريم', 'm', 'لو سمحتِ، عندكم هذا القميص مقاس وسط؟'),
   ('سلمى', 'f', 'عندنا بالأزرق والرمادي فقط. الأبيض مقاس صغير.'),
   ('كريم', 'm', 'سآخذ الأزرق. بكام؟'),
   ('سلمى', 'f', 'اثنان وعشرون جنيهًا. غرفة القياس في الخلف.'),
 ], quiz=dict(
   question='ماذا يقرّر كريم أن يشتري؟',
   options=['القميص الأبيض مقاس صغير', 'القميص الأزرق مقاس وسط', 'القميص الرمادي مقاس كبير', 'لا شيء'],
   correct=1,
   explanation='الأبيض مقاس صغير فقط، لذلك يأخذ الأزرق مقاس وسط.')),
})

DIALOGUES['es'].update({
 'family': dict(names=['Lucía', 'Mateo'], turns=[
   ('Lucía', 'f', '¿Es tu familia en la foto?'),
   ('Mateo', 'm', 'Sí, son mi hermana y sus dos hijos.'),
   ('Lucía', 'f', '¿Viven cerca de ti?'),
   ('Mateo', 'm', 'A una hora más o menos. Nos vemos todos los viernes en casa de mi madre.'),
 ], quiz=dict(
   question='¿Cuándo ve Mateo a su familia?',
   options=['Todas las mañanas', 'Todos los viernes en casa de su madre', 'Una vez al mes en casa de su hermana', 'Solo en verano'],
   correct=1,
   explanation='Dice que se ven todos los viernes en casa de su madre.')),
 'shopping': dict(names=['Mateo', 'Lucía'], turns=[
   ('Mateo', 'm', 'Perdona, ¿tienes esta camisa en talla mediana?'),
   ('Lucía', 'f', 'Solo en azul y gris. La blanca es talla pequeña.'),
   ('Mateo', 'm', 'Me llevo la azul. ¿Cuánto cuesta?'),
   ('Lucía', 'f', 'Veintidós euros. El probador está al fondo.'),
 ], quiz=dict(
   question='¿Qué decide comprar Mateo?',
   options=['La camisa blanca en talla pequeña', 'La camisa azul en talla mediana', 'La camisa gris en talla grande', 'Nada'],
   correct=1,
   explanation='La blanca solo hay en talla pequeña, así que se lleva la azul en mediana.')),
})

DIALOGUES['fr'].update({
 'family': dict(names=['Camille', 'Youssef'], turns=[
   ('Camille', 'f', 'C’est ta famille sur la photo ?'),
   ('Youssef', 'm', 'Oui, c’est ma sœur et ses deux enfants.'),
   ('Camille', 'f', 'Ils habitent près de chez toi ?'),
   ('Youssef', 'm', 'À une heure environ. On se voit tous les vendredis chez ma mère.'),
 ], quiz=dict(
   question='Quand Youssef voit-il sa famille ?',
   options=['Tous les matins', 'Tous les vendredis chez sa mère', 'Une fois par mois chez sa sœur', 'Seulement en été'],
   correct=1,
   explanation='Il dit qu’ils se voient tous les vendredis chez sa mère.')),
 'shopping': dict(names=['Youssef', 'Camille'], turns=[
   ('Youssef', 'm', 'Excusez-moi, vous avez cette chemise en taille moyenne ?'),
   ('Camille', 'f', 'Seulement en bleu et en gris. La blanche est en petite taille.'),
   ('Youssef', 'm', 'Je prends la bleue. Elle coûte combien ?'),
   ('Camille', 'f', 'Vingt-deux euros. La cabine est au fond.'),
 ], quiz=dict(
   question='Qu’est-ce que Youssef décide d’acheter ?',
   options=['La chemise blanche en petite taille', 'La chemise bleue en taille moyenne', 'La chemise grise en grande taille', 'Rien'],
   correct=1,
   explanation='La blanche n’existe qu’en petite taille, il prend donc la bleue en moyenne.')),
})

DIALOGUES['de'].update({
 'family': dict(names=['Lena', 'Yusuf'], turns=[
   ('Lena', 'f', 'Ist das deine Familie auf dem Foto?'),
   ('Yusuf', 'm', 'Ja, das ist meine Schwester mit ihren zwei Kindern.'),
   ('Lena', 'f', 'Wohnen sie in der Nähe?'),
   ('Yusuf', 'm', 'Etwa eine Stunde entfernt. Wir treffen uns jeden Freitag bei meiner Mutter.'),
 ], quiz=dict(
   question='Wann sieht Yusuf seine Familie?',
   options=['Jeden Morgen', 'Jeden Freitag bei seiner Mutter', 'Einmal im Monat bei seiner Schwester', 'Nur im Sommer'],
   correct=1,
   explanation='Er sagt, sie treffen sich jeden Freitag bei seiner Mutter.')),
 'shopping': dict(names=['Yusuf', 'Lena'], turns=[
   ('Yusuf', 'm', 'Entschuldigung, haben Sie dieses Hemd in mittlerer Größe?'),
   ('Lena', 'f', 'Nur in Blau und Grau. Das weiße ist klein.'),
   ('Yusuf', 'm', 'Ich nehme das blaue. Was kostet es?'),
   ('Lena', 'f', 'Zweiundzwanzig Euro. Die Umkleide ist hinten.'),
 ], quiz=dict(
   question='Was kauft Yusuf?',
   options=['Das weiße Hemd in kleiner Größe', 'Das blaue Hemd in mittlerer Größe', 'Das graue Hemd in großer Größe', 'Nichts'],
   correct=1,
   explanation='Das weiße gibt es nur klein, deshalb nimmt er das blaue in mittlerer Größe.')),
})

DIALOGUES['it'].update({
 'family': dict(names=['Giulia', 'Omar'], turns=[
   ('Giulia', 'f', 'È la tua famiglia nella foto?'),
   ('Omar', 'm', 'Sì, è mia sorella con i suoi due figli.'),
   ('Giulia', 'f', 'Abitano vicino a te?'),
   ('Omar', 'm', 'A circa un’ora. Ci vediamo ogni venerdì a casa di mia madre.'),
 ], quiz=dict(
   question='Quando vede la famiglia Omar?',
   options=['Ogni mattina', 'Ogni venerdì a casa di sua madre', 'Una volta al mese a casa di sua sorella', 'Solo d’estate'],
   correct=1,
   explanation='Dice che si vedono ogni venerdì a casa di sua madre.')),
 'shopping': dict(names=['Omar', 'Giulia'], turns=[
   ('Omar', 'm', 'Scusi, avete questa camicia in taglia media?'),
   ('Giulia', 'f', 'Solo in blu e grigio. Quella bianca è una taglia piccola.'),
   ('Omar', 'm', 'Prendo quella blu. Quanto costa?'),
   ('Giulia', 'f', 'Ventidue euro. Il camerino è in fondo.'),
 ], quiz=dict(
   question='Cosa decide di comprare Omar?',
   options=['La camicia bianca in taglia piccola', 'La camicia blu in taglia media', 'La camicia grigia in taglia grande', 'Niente'],
   correct=1,
   explanation='La bianca c’è solo in taglia piccola, quindi prende la blu in media.')),
})

DIALOGUES['pt'].update({
 'family': dict(names=['Beatriz', 'Rui'], turns=[
   ('Beatriz', 'f', 'É a tua família na fotografia?'),
   ('Rui', 'm', 'Sim, é a minha irmã e os dois filhos dela.'),
   ('Beatriz', 'f', 'Moram perto de ti?'),
   ('Rui', 'm', 'A cerca de uma hora. Encontramo-nos todas as sextas em casa da minha mãe.'),
 ], quiz=dict(
   question='Quando é que o Rui vê a família?',
   options=['Todas as manhãs', 'Todas as sextas em casa da mãe dele', 'Uma vez por mês em casa da irmã', 'Só no verão'],
   correct=1,
   explanation='Diz que se encontram todas as sextas em casa da mãe dele.')),
 'shopping': dict(names=['Rui', 'Beatriz'], turns=[
   ('Rui', 'm', 'Desculpe, tem esta camisa em tamanho médio?'),
   ('Beatriz', 'f', 'Só em azul e cinzento. A branca é tamanho pequeno.'),
   ('Rui', 'm', 'Levo a azul. Quanto custa?'),
   ('Beatriz', 'f', 'Vinte e dois euros. O provador é ao fundo.'),
 ], quiz=dict(
   question='O que é que o Rui decide comprar?',
   options=['A camisa branca em tamanho pequeno', 'A camisa azul em tamanho médio', 'A camisa cinzenta em tamanho grande', 'Nada'],
   correct=1,
   explanation='A branca só há em tamanho pequeno, por isso leva a azul em médio.')),
})

DIALOGUES['ru'].update({
 'family': dict(names=['Анна', 'Тимур'], turns=[
   ('Анна', 'f', 'Это твоя семья на фотографии?'),
   ('Тимур', 'm', 'Да, это моя сестра и двое её детей.'),
   ('Анна', 'f', 'Они живут рядом с тобой?'),
   ('Тимур', 'm', 'Примерно в часе езды. Мы встречаемся каждую пятницу у моей мамы.'),
 ], quiz=dict(
   question='Когда Тимур видит свою семью?',
   options=['Каждое утро', 'Каждую пятницу у мамы', 'Раз в месяц у сестры', 'Только летом'],
   correct=1,
   explanation='Он говорит, что они встречаются каждую пятницу у его мамы.')),
 'shopping': dict(names=['Тимур', 'Анна'], turns=[
   ('Тимур', 'm', 'Извините, у вас есть эта рубашка среднего размера?'),
   ('Анна', 'f', 'Только синяя и серая. Белая — маленького размера.'),
   ('Тимур', 'm', 'Возьму синюю. Сколько она стоит?'),
   ('Анна', 'f', 'Двадцать два евро. Примерочная в конце зала.'),
 ], quiz=dict(
   question='Что Тимур решает купить?',
   options=['Белую рубашку маленького размера', 'Синюю рубашку среднего размера', 'Серую рубашку большого размера', 'Ничего'],
   correct=1,
   explanation='Белая есть только маленького размера, поэтому он берёт синюю среднего.')),
})

DIALOGUES['tr'].update({
 'family': dict(names=['Elif', 'Mert'], turns=[
   ('Elif', 'f', 'Fotoğraftaki senin ailen mi?'),
   ('Mert', 'm', 'Evet, bu ablam ve onun iki çocuğu.'),
   ('Elif', 'f', 'Sana yakın mı oturuyorlar?'),
   ('Mert', 'm', 'Yaklaşık bir saat uzakta. Her cuma annemin evinde buluşuyoruz.'),
 ], quiz=dict(
   question='Mert ailesini ne zaman görüyor?',
   options=['Her sabah', 'Her cuma annesinin evinde', 'Ayda bir ablasının evinde', 'Sadece yazın'],
   correct=1,
   explanation='Her cuma annesinin evinde buluştuklarını söylüyor.')),
 'shopping': dict(names=['Mert', 'Elif'], turns=[
   ('Mert', 'm', 'Affedersiniz, bu gömleğin orta bedeni var mı?'),
   ('Elif', 'f', 'Sadece mavi ve gri var. Beyazı küçük beden.'),
   ('Mert', 'm', 'Maviyi alayım. Ne kadar?'),
   ('Elif', 'f', 'Yirmi iki lira. Deneme kabini arkada.'),
 ], quiz=dict(
   question='Mert ne almaya karar veriyor?',
   options=['Küçük beden beyaz gömleği', 'Orta beden mavi gömleği', 'Büyük beden gri gömleği', 'Hiçbir şey'],
   correct=1,
   explanation='Beyazı sadece küçük beden olduğu için orta beden maviyi alıyor.')),
})

DIALOGUES['ja'].update({
 'family': dict(names=['さくら', 'はると'], turns=[
   ('さくら', 'f', '写真の人はご家族ですか。'),
   ('はると', 'm', 'はい、姉とその子ども二人です。'),
   ('さくら', 'f', 'お近くに住んでいますか。'),
   ('はると', 'm', '一時間ぐらいのところです。毎週金曜日に母の家で会います。'),
 ], quiz=dict(
   question='はるとさんはいつ家族に会いますか。',
   options=['毎朝', '毎週金曜日に母の家で', '月に一度、姉の家で', '夏だけ'],
   correct=1,
   explanation='毎週金曜日に母の家で会うと言っています。')),
 'shopping': dict(names=['はると', 'さくら'], turns=[
   ('はると', 'm', 'すみません、このシャツのМサイズはありますか。'),
   ('さくら', 'f', '青とグレーだけです。白はSサイズです。'),
   ('はると', 'm', 'では青をください。いくらですか。'),
   ('さくら', 'f', '二千二百円です。試着室は奥です。'),
 ], quiz=dict(
   question='はるとさんは何を買うことにしましたか。',
   options=['白のSサイズ', '青のМサイズ', 'グレーのLサイズ', '何も買いません'],
   correct=1,
   explanation='白はSサイズだけなので、青のМサイズを買います。')),
})

DIALOGUES['ko'].update({
 'family': dict(names=['지민', '도윤'], turns=[
   ('지민', 'f', '사진 속이 가족이에요?'),
   ('도윤', 'm', '네, 누나와 조카 둘이에요.'),
   ('지민', 'f', '가까이 살아요?'),
   ('도윤', 'm', '한 시간쯤 떨어져 있어요. 매주 금요일 어머니 댁에서 만나요.'),
 ], quiz=dict(
   question='도윤 씨는 언제 가족을 만나나요?',
   options=['매일 아침', '매주 금요일 어머니 댁에서', '한 달에 한 번 누나 집에서', '여름에만'],
   correct=1,
   explanation='매주 금요일 어머니 댁에서 만난다고 했습니다.')),
 'shopping': dict(names=['도윤', '지민'], turns=[
   ('도윤', 'm', '실례합니다, 이 셔츠 미디엄 사이즈 있어요?'),
   ('지민', 'f', '파란색과 회색만 있어요. 흰색은 스몰 사이즈예요.'),
   ('도윤', 'm', '그럼 파란색으로 주세요. 얼마예요?'),
   ('지민', 'f', '이만 이천 원이에요. 탈의실은 안쪽에 있어요.'),
 ], quiz=dict(
   question='도윤 씨는 무엇을 사기로 했나요?',
   options=['흰색 스몰 사이즈', '파란색 미디엄 사이즈', '회색 라지 사이즈', '아무것도 안 사요'],
   correct=1,
   explanation='흰색은 스몰만 있어서 파란색 미디엄을 삽니다.')),
})

DIALOGUES['zh'].update({
 'family': dict(names=['小雨', '志强'], turns=[
   ('小雨', 'f', '照片里是你的家人吗？'),
   ('志强', 'm', '是的，这是我姐姐和她的两个孩子。'),
   ('小雨', 'f', '他们住得离你近吗？'),
   ('志强', 'm', '大约一小时的路。我们每星期五在我妈妈家见面。'),
 ], quiz=dict(
   question='志强什么时候见家人？',
   options=['每天早上', '每星期五在他妈妈家', '每月一次在他姐姐家', '只在夏天'],
   correct=1,
   explanation='他说每星期五在他妈妈家见面。')),
 'shopping': dict(names=['志强', '小雨'], turns=[
   ('志强', 'm', '请问，这件衬衫有中号吗？'),
   ('小雨', 'f', '只有蓝色和灰色。白色的是小号。'),
   ('志强', 'm', '那我要蓝色的。多少钱？'),
   ('小雨', 'f', '二十二块。试衣间在里面。'),
 ], quiz=dict(
   question='志强决定买什么？',
   options=['小号的白色衬衫', '中号的蓝色衬衫', '大号的灰色衬衫', '什么都不买'],
   correct=1,
   explanation='白色只有小号，所以他买了中号的蓝色。')),
})

SITUATIONS.extend([
    dict(key='transport', level='A1', minutes=3,
         en='Buying a train ticket', ar='شراء تذكرة قطار', de='Eine Fahrkarte kaufen',
         es='Comprar un billete de tren', fr='Acheter un billet de train', it='Comprare un biglietto del treno',
         pt='Comprar um bilhete de comboio', ru='Покупка билета на поезд', tr='Tren bileti almak',
         ja='切符を買う', ko='기차표 사기', zh='买火车票'),
    dict(key='work', level='B1', minutes=3,
         en='Asking about a job', ar='السؤال عن عمل', de='Nach einem Job fragen',
         es='Preguntar por un trabajo', fr='Se renseigner sur un emploi', it='Chiedere di un lavoro',
         pt='Perguntar por um trabalho', ru='Разговор о работе', tr='İş hakkında sormak',
         ja='仕事のことを聞く', ko='일자리 문의', zh='询问工作'),
])

DIALOGUES['en'].update({
 'transport': dict(names=['Nora', 'Sam'], turns=[
   ('Sam', 'm', 'Two tickets to Brighton, please.'),
   ('Nora', 'f', 'Single or return?'),
   ('Sam', 'm', 'Return, coming back on Sunday evening.'),
   ('Nora', 'f', 'That’s thirty pounds. The train leaves from platform four at ten past nine.'),
 ], quiz=dict(
   question='What kind of tickets does Sam buy?',
   options=['Two singles', 'Two returns, back on Sunday evening', 'One return and one single', 'Two returns for Monday morning'],
   correct=1,
   explanation='He asks for returns and says he is coming back on Sunday evening.')),
 'work': dict(names=['Sam', 'Nora'], turns=[
   ('Sam', 'm', 'I saw the notice about the job in the kitchen. Is it still open?'),
   ('Nora', 'f', 'Yes, we need someone for the evenings, Wednesday to Sunday.'),
   ('Sam', 'm', 'How many hours is that?'),
   ('Nora', 'f', 'About twenty-five a week. The pay is eleven pounds an hour.'),
 ], quiz=dict(
   question='Which hours is the job for?',
   options=['Mornings, Monday to Friday', 'Evenings, Wednesday to Sunday', 'Weekends only, all day', 'Every night, Monday to Sunday'],
   correct=1,
   explanation='Nora says they need someone for the evenings, Wednesday to Sunday.')),
})

DIALOGUES['ar'].update({
 'transport': dict(names=['كريم', 'سلمى'], turns=[
   ('كريم', 'm', 'تذكرتان إلى الإسكندرية، لو سمحتِ.'),
   ('سلمى', 'f', 'ذهاب فقط أم ذهاب وعودة؟'),
   ('كريم', 'm', 'ذهاب وعودة، والعودة مساء الأحد.'),
   ('سلمى', 'f', 'الحساب ثلاثون جنيهًا. القطار يقوم من الرصيف الرابع في الساعة التاسعة وعشر دقائق.'),
 ], quiz=dict(
   question='أي نوع من التذاكر يشتري كريم؟',
   options=['تذكرتان ذهاب فقط', 'تذكرتان ذهاب وعودة، والعودة مساء الأحد', 'تذكرة ذهاب وتذكرة عودة منفصلتان', 'تذكرتان للعودة صباح الاثنين'],
   correct=1,
   explanation='يطلب ذهابًا وعودة ويقول إنه سيعود مساء الأحد.')),
 'work': dict(names=['كريم', 'سلمى'], turns=[
   ('كريم', 'm', 'رأيت الإعلان عن العمل في المطبخ. هل ما زال متاحًا؟'),
   ('سلمى', 'f', 'نعم، نحتاج شخصًا للفترة المسائية من الأربعاء إلى الأحد.'),
   ('كريم', 'm', 'كم عدد الساعات؟'),
   ('سلمى', 'f', 'حوالي خمس وعشرين ساعة في الأسبوع، والأجر أحد عشر جنيهًا في الساعة.'),
 ], quiz=dict(
   question='ما مواعيد العمل المطلوبة؟',
   options=['صباحًا من الاثنين إلى الجمعة', 'مساءً من الأربعاء إلى الأحد', 'عطلة نهاية الأسبوع فقط', 'كل ليلة من الاثنين إلى الأحد'],
   correct=1,
   explanation='تقول سلمى إنهم يحتاجون شخصًا للفترة المسائية من الأربعاء إلى الأحد.')),
})

DIALOGUES['es'].update({
 'transport': dict(names=['Mateo', 'Lucía'], turns=[
   ('Mateo', 'm', 'Dos billetes a Valencia, por favor.'),
   ('Lucía', 'f', '¿Ida o ida y vuelta?'),
   ('Mateo', 'm', 'Ida y vuelta, y vuelvo el domingo por la tarde.'),
   ('Lucía', 'f', 'Son treinta euros. El tren sale del andén cuatro a las nueve y diez.'),
 ], quiz=dict(
   question='¿Qué billetes compra Mateo?',
   options=['Dos de ida', 'Dos de ida y vuelta, con regreso el domingo por la tarde', 'Uno de ida y otro de vuelta', 'Dos de vuelta el lunes por la mañana'],
   correct=1,
   explanation='Pide ida y vuelta y dice que vuelve el domingo por la tarde.')),
 'work': dict(names=['Mateo', 'Lucía'], turns=[
   ('Mateo', 'm', 'He visto el anuncio del trabajo en la cocina. ¿Sigue libre?'),
   ('Lucía', 'f', 'Sí, buscamos a alguien para las tardes, de miércoles a domingo.'),
   ('Mateo', 'm', '¿Cuántas horas son?'),
   ('Lucía', 'f', 'Unas veinticinco a la semana. Se paga a once euros la hora.'),
 ], quiz=dict(
   question='¿Qué horario tiene el trabajo?',
   options=['Mañanas, de lunes a viernes', 'Tardes, de miércoles a domingo', 'Solo los fines de semana', 'Todas las noches'],
   correct=1,
   explanation='Lucía dice que buscan a alguien para las tardes, de miércoles a domingo.')),
})

DIALOGUES['fr'].update({
 'transport': dict(names=['Youssef', 'Camille'], turns=[
   ('Youssef', 'm', 'Deux billets pour Lyon, s’il vous plaît.'),
   ('Camille', 'f', 'Aller simple ou aller-retour ?'),
   ('Youssef', 'm', 'Aller-retour, je reviens dimanche soir.'),
   ('Camille', 'f', 'Trente euros. Le train part du quai quatre à neuf heures dix.'),
 ], quiz=dict(
   question='Quels billets Youssef achète-t-il ?',
   options=['Deux allers simples', 'Deux allers-retours, retour dimanche soir', 'Un aller et un retour séparés', 'Deux retours pour lundi matin'],
   correct=1,
   explanation='Il demande des allers-retours et dit qu’il revient dimanche soir.')),
 'work': dict(names=['Youssef', 'Camille'], turns=[
   ('Youssef', 'm', 'J’ai vu l’annonce pour l’emploi dans la cuisine. C’est toujours libre ?'),
   ('Camille', 'f', 'Oui, on cherche quelqu’un pour les soirées, du mercredi au dimanche.'),
   ('Youssef', 'm', 'Ça fait combien d’heures ?'),
   ('Camille', 'f', 'Environ vingt-cinq par semaine. Onze euros de l’heure.'),
 ], quiz=dict(
   question='Quels sont les horaires du poste ?',
   options=['Le matin, du lundi au vendredi', 'Le soir, du mercredi au dimanche', 'Le week-end seulement', 'Toutes les nuits'],
   correct=1,
   explanation='Camille dit qu’ils cherchent quelqu’un pour les soirées, du mercredi au dimanche.')),
})

DIALOGUES['de'].update({
 'transport': dict(names=['Yusuf', 'Lena'], turns=[
   ('Yusuf', 'm', 'Zwei Fahrkarten nach München, bitte.'),
   ('Lena', 'f', 'Einfach oder hin und zurück?'),
   ('Yusuf', 'm', 'Hin und zurück, ich komme Sonntagabend zurück.'),
   ('Lena', 'f', 'Das macht dreißig Euro. Der Zug fährt um neun Uhr zehn von Gleis vier.'),
 ], quiz=dict(
   question='Welche Fahrkarten kauft Yusuf?',
   options=['Zwei einfache Fahrkarten', 'Zwei Hin-und-zurück-Fahrkarten, Rückfahrt Sonntagabend', 'Eine Hinfahrt und eine Rückfahrt einzeln', 'Zwei Rückfahrten für Montagmorgen'],
   correct=1,
   explanation='Er möchte hin und zurück und sagt, er kommt Sonntagabend zurück.')),
 'work': dict(names=['Yusuf', 'Lena'], turns=[
   ('Yusuf', 'm', 'Ich habe die Anzeige wegen des Jobs in der Küche gesehen. Ist die Stelle noch frei?'),
   ('Lena', 'f', 'Ja, wir suchen jemanden für die Abende, Mittwoch bis Sonntag.'),
   ('Yusuf', 'm', 'Wie viele Stunden sind das?'),
   ('Lena', 'f', 'Etwa fünfundzwanzig pro Woche. Elf Euro die Stunde.'),
 ], quiz=dict(
   question='Für welche Zeiten ist die Stelle?',
   options=['Morgens, Montag bis Freitag', 'Abends, Mittwoch bis Sonntag', 'Nur am Wochenende', 'Jede Nacht'],
   correct=1,
   explanation='Lena sagt, sie suchen jemanden für die Abende, Mittwoch bis Sonntag.')),
})

DIALOGUES['it'].update({
 'transport': dict(names=['Omar', 'Giulia'], turns=[
   ('Omar', 'm', 'Due biglietti per Firenze, per favore.'),
   ('Giulia', 'f', 'Solo andata o andata e ritorno?'),
   ('Omar', 'm', 'Andata e ritorno, torno domenica sera.'),
   ('Giulia', 'f', 'Sono trenta euro. Il treno parte dal binario quattro alle nove e dieci.'),
 ], quiz=dict(
   question='Quali biglietti compra Omar?',
   options=['Due solo andata', 'Due andata e ritorno, ritorno domenica sera', 'Un andata e un ritorno separati', 'Due ritorni per lunedì mattina'],
   correct=1,
   explanation='Chiede andata e ritorno e dice che torna domenica sera.')),
 'work': dict(names=['Omar', 'Giulia'], turns=[
   ('Omar', 'm', 'Ho visto l’annuncio per il lavoro in cucina. È ancora libero?'),
   ('Giulia', 'f', 'Sì, cerchiamo qualcuno per le sere, da mercoledì a domenica.'),
   ('Omar', 'm', 'Quante ore sono?'),
   ('Giulia', 'f', 'Circa venticinque a settimana. Undici euro all’ora.'),
 ], quiz=dict(
   question='Quali sono gli orari del lavoro?',
   options=['Mattina, da lunedì a venerdì', 'Sera, da mercoledì a domenica', 'Solo nel fine settimana', 'Tutte le notti'],
   correct=1,
   explanation='Giulia dice che cercano qualcuno per le sere, da mercoledì a domenica.')),
})

DIALOGUES['pt'].update({
 'transport': dict(names=['Rui', 'Beatriz'], turns=[
   ('Rui', 'm', 'Dois bilhetes para o Porto, por favor.'),
   ('Beatriz', 'f', 'Só ida ou ida e volta?'),
   ('Rui', 'm', 'Ida e volta, volto domingo à noite.'),
   ('Beatriz', 'f', 'São trinta euros. O comboio parte da linha quatro às nove e dez.'),
 ], quiz=dict(
   question='Que bilhetes compra o Rui?',
   options=['Dois só de ida', 'Dois de ida e volta, regresso domingo à noite', 'Um de ida e um de volta separados', 'Dois de volta para segunda de manhã'],
   correct=1,
   explanation='Pede ida e volta e diz que volta domingo à noite.')),
 'work': dict(names=['Rui', 'Beatriz'], turns=[
   ('Rui', 'm', 'Vi o anúncio do trabalho na cozinha. Ainda está disponível?'),
   ('Beatriz', 'f', 'Sim, procuramos alguém para as noites, de quarta a domingo.'),
   ('Rui', 'm', 'Quantas horas são?'),
   ('Beatriz', 'f', 'Cerca de vinte e cinco por semana. Onze euros à hora.'),
 ], quiz=dict(
   question='Qual é o horário do trabalho?',
   options=['Manhãs, de segunda a sexta', 'Noites, de quarta a domingo', 'Só ao fim de semana', 'Todas as noites'],
   correct=1,
   explanation='A Beatriz diz que procuram alguém para as noites, de quarta a domingo.')),
})

DIALOGUES['ru'].update({
 'transport': dict(names=['Тимур', 'Анна'], turns=[
   ('Тимур', 'm', 'Два билета до Казани, пожалуйста.'),
   ('Анна', 'f', 'В одну сторону или туда и обратно?'),
   ('Тимур', 'm', 'Туда и обратно, вернусь в воскресенье вечером.'),
   ('Анна', 'f', 'Тридцать евро. Поезд отправляется с четвёртого пути в девять десять.'),
 ], quiz=dict(
   question='Какие билеты покупает Тимур?',
   options=['Два билета в одну сторону', 'Два билета туда и обратно, возвращение в воскресенье вечером', 'Один туда и один обратно отдельно', 'Два обратных на утро понедельника'],
   correct=1,
   explanation='Он просит туда и обратно и говорит, что вернётся в воскресенье вечером.')),
 'work': dict(names=['Тимур', 'Анна'], turns=[
   ('Тимур', 'm', 'Я видел объявление о работе на кухне. Место ещё свободно?'),
   ('Анна', 'f', 'Да, мы ищем человека на вечера, со среды по воскресенье.'),
   ('Тимур', 'm', 'Сколько это часов?'),
   ('Анна', 'f', 'Около двадцати пяти в неделю. Одиннадцать евро в час.'),
 ], quiz=dict(
   question='Какие часы работы?',
   options=['Утро, с понедельника по пятницу', 'Вечера, со среды по воскресенье', 'Только выходные', 'Каждую ночь'],
   correct=1,
   explanation='Анна говорит, что ищут человека на вечера, со среды по воскресенье.')),
})

DIALOGUES['tr'].update({
 'transport': dict(names=['Mert', 'Elif'], turns=[
   ('Mert', 'm', 'İki bilet, Ankara’ya lütfen.'),
   ('Elif', 'f', 'Tek yön mü, gidiş dönüş mü?'),
   ('Mert', 'm', 'Gidiş dönüş, pazar akşamı döneceğim.'),
   ('Elif', 'f', 'Otuz lira. Tren dokuzu on geçe dördüncü perondan kalkıyor.'),
 ], quiz=dict(
   question='Mert hangi biletleri alıyor?',
   options=['İki tek yön', 'İki gidiş dönüş, pazar akşamı dönüş', 'Bir gidiş, bir dönüş ayrı ayrı', 'Pazartesi sabahı için iki dönüş'],
   correct=1,
   explanation='Gidiş dönüş istiyor ve pazar akşamı döneceğini söylüyor.')),
 'work': dict(names=['Mert', 'Elif'], turns=[
   ('Mert', 'm', 'Mutfaktaki iş ilanını gördüm. Hâlâ boş mu?'),
   ('Elif', 'f', 'Evet, akşamlar için biri aranıyor, çarşambadan pazara kadar.'),
   ('Mert', 'm', 'Kaç saat?'),
   ('Elif', 'f', 'Haftada yaklaşık yirmi beş saat. Saati on bir lira.'),
 ], quiz=dict(
   question='İşin saatleri nedir?',
   options=['Sabahları, pazartesiden cumaya', 'Akşamları, çarşambadan pazara', 'Sadece hafta sonu', 'Her gece'],
   correct=1,
   explanation='Elif akşamlar için, çarşambadan pazara kadar biri arandığını söylüyor.')),
})

DIALOGUES['ja'].update({
 'transport': dict(names=['はると', 'さくら'], turns=[
   ('はると', 'm', '京都までの切符を二枚ください。'),
   ('さくら', 'f', '片道ですか、往復ですか。'),
   ('はると', 'm', '往復で、日曜の夜に戻ります。'),
   ('さくら', 'f', '三千円です。電車は四番線から九時十分に出ます。'),
 ], quiz=dict(
   question='はるとさんはどんな切符を買いますか。',
   options=['片道二枚', '往復二枚、日曜の夜に戻る', '片道と往復を一枚ずつ', '月曜の朝の往復二枚'],
   correct=1,
   explanation='往復を頼んで、日曜の夜に戻ると言っています。')),
 'work': dict(names=['はると', 'さくら'], turns=[
   ('はると', 'm', '台所の求人の貼り紙を見ました。まだ募集していますか。'),
   ('さくら', 'f', 'はい、夜の担当を探しています。水曜から日曜までです。'),
   ('はると', 'm', '週に何時間ですか。'),
   ('さくら', 'f', '週に二十五時間ぐらいです。時給は千円です。'),
 ], quiz=dict(
   question='仕事の時間はいつですか。',
   options=['月曜から金曜の朝', '水曜から日曜の夜', '週末だけ', '毎晩'],
   correct=1,
   explanation='夜の担当で、水曜から日曜までと説明しています。')),
})

DIALOGUES['ko'].update({
 'transport': dict(names=['도윤', '지민'], turns=[
   ('도윤', 'm', '부산까지 표 두 장 주세요.'),
   ('지민', 'f', '편도예요, 왕복이에요?'),
   ('도윤', 'm', '왕복이요. 일요일 저녁에 돌아와요.'),
   ('지민', 'f', '삼만 원입니다. 기차는 사 번 승강장에서 아홉 시 십 분에 출발해요.'),
 ], quiz=dict(
   question='도윤 씨는 어떤 표를 사나요?',
   options=['편도 두 장', '왕복 두 장, 일요일 저녁에 돌아옴', '편도와 왕복 한 장씩', '월요일 아침 왕복 두 장'],
   correct=1,
   explanation='왕복을 달라고 하고 일요일 저녁에 돌아온다고 했습니다.')),
 'work': dict(names=['도윤', '지민'], turns=[
   ('도윤', 'm', '주방에 붙은 구인 공고를 봤어요. 아직 자리가 있나요?'),
   ('지민', 'f', '네, 저녁 시간에 일할 사람을 찾고 있어요. 수요일부터 일요일까지요.'),
   ('도윤', 'm', '몇 시간이에요?'),
   ('지민', 'f', '일주일에 이십오 시간쯤이에요. 시급은 만 원이에요.'),
 ], quiz=dict(
   question='일하는 시간은 언제인가요?',
   options=['월요일부터 금요일 아침', '수요일부터 일요일 저녁', '주말만', '매일 밤'],
   correct=1,
   explanation='저녁 시간, 수요일부터 일요일까지라고 했습니다.')),
})

DIALOGUES['zh'].update({
 'transport': dict(names=['志强', '小雨'], turns=[
   ('志强', 'm', '请给我两张去杭州的票。'),
   ('小雨', 'f', '单程还是往返？'),
   ('志强', 'm', '往返，星期日晚上回来。'),
   ('小雨', 'f', '三十块。火车九点十分从四号站台出发。'),
 ], quiz=dict(
   question='志强买什么样的票？',
   options=['两张单程', '两张往返，星期日晚上回来', '一张单程一张往返', '星期一早上的两张往返'],
   correct=1,
   explanation='他要往返票，并说星期日晚上回来。')),
 'work': dict(names=['志强', '小雨'], turns=[
   ('志强', 'm', '我看到了厨房里的招聘启事。还招人吗？'),
   ('小雨', 'f', '招，我们要找上晚班的人，星期三到星期日。'),
   ('志强', 'm', '一共多少小时？'),
   ('小雨', 'f', '一星期大约二十五小时，每小时十一块。'),
 ], quiz=dict(
   question='这份工作的时间是什么？',
   options=['星期一到星期五早上', '星期三到星期日晚班', '只在周末', '每天夜里'],
   correct=1,
   explanation='小雨说晚班，星期三到星期日。')),
})

SITUATIONS.extend([
    dict(key='housing', level='A2', minutes=3,
         en='Renting a room', ar='استئجار غرفة', de='Ein Zimmer mieten',
         es='Alquilar una habitación', fr='Louer une chambre', it='Affittare una stanza',
         pt='Alugar um quarto', ru='Аренда комнаты', tr='Oda kiralamak',
         ja='部屋を借りる', ko='방 구하기', zh='租房间'),
    dict(key='phone', level='A2', minutes=3,
         en='A phone call to book a visit', ar='مكالمة لحجز موعد', de='Ein Anruf für einen Termin',
         es='Una llamada para pedir cita', fr='Un appel pour un rendez-vous', it='Una telefonata per un appuntamento',
         pt='Um telefonema para marcar', ru='Звонок для записи', tr='Randevu için telefon',
         ja='電話で予約する', ko='전화로 예약하기', zh='打电话预约'),
])

DIALOGUES['en'].update({
 'housing': dict(names=['Sam', 'Nora'], turns=[
   ('Sam', 'm', 'I’m calling about the room. Is it still available?'),
   ('Nora', 'f', 'It is. Four hundred a month, bills included.'),
   ('Sam', 'm', 'Is there a deposit?'),
   ('Nora', 'f', 'One month. You can see it tomorrow at six if that suits you.'),
 ], quiz=dict(
   question='What does Nora want before Sam moves in?',
   options=['Two months of rent in advance', 'One month as a deposit', 'A letter from his employer', 'Nothing at all'],
   correct=1,
   explanation='She asks for one month as a deposit, on top of the four hundred a month.')),
 'phone': dict(names=['Nora', 'Sam'], turns=[
   ('Nora', 'f', 'Good morning, City Dental. How can I help?'),
   ('Sam', 'm', 'I’d like to book a check-up, please.'),
   ('Nora', 'f', 'We have Thursday at four, or Monday morning at nine.'),
   ('Sam', 'm', 'Thursday at four is better for me.'),
 ], quiz=dict(
   question='Which appointment does Sam take?',
   options=['Monday at nine in the morning', 'Thursday at four', 'Friday afternoon', 'He does not book one'],
   correct=1,
   explanation='He says Thursday at four is better for him.')),
})

DIALOGUES['ar'].update({
 'housing': dict(names=['كريم', 'سلمى'], turns=[
   ('كريم', 'm', 'أتصل بخصوص الغرفة. هل ما زالت متاحة؟'),
   ('سلمى', 'f', 'نعم، أربعمئة في الشهر شاملًا الفواتير.'),
   ('كريم', 'm', 'هل هناك تأمين؟'),
   ('سلمى', 'f', 'شهر واحد. يمكنك رؤيتها غدًا في السادسة إذا ناسبك.'),
 ], quiz=dict(
   question='ماذا تريد سلمى قبل أن يسكن كريم؟',
   options=['إيجار شهرين مقدمًا', 'شهرًا واحدًا تأمينًا', 'خطابًا من جهة عمله', 'لا شيء'],
   correct=1,
   explanation='تطلب شهرًا واحدًا تأمينًا، بالإضافة إلى أربعمئة في الشهر.')),
 'phone': dict(names=['سلمى', 'كريم'], turns=[
   ('سلمى', 'f', 'صباح الخير، عيادة المدينة. كيف أساعدك؟'),
   ('كريم', 'm', 'أريد حجز موعد للفحص، لو سمحتِ.'),
   ('سلمى', 'f', 'لدينا الخميس الساعة الرابعة، أو الاثنين صباحًا الساعة التاسعة.'),
   ('كريم', 'm', 'الخميس الساعة الرابعة أنسب لي.'),
 ], quiz=dict(
   question='أي موعد يختار كريم؟',
   options=['الاثنين الساعة التاسعة صباحًا', 'الخميس الساعة الرابعة', 'الجمعة بعد الظهر', 'لا يحجز موعدًا'],
   correct=1,
   explanation='يقول إن الخميس الساعة الرابعة أنسب له.')),
})

DIALOGUES['es'].update({
 'housing': dict(names=['Mateo', 'Lucía'], turns=[
   ('Mateo', 'm', 'Llamo por la habitación. ¿Sigue disponible?'),
   ('Lucía', 'f', 'Sí. Cuatrocientos al mes, con los gastos incluidos.'),
   ('Mateo', 'm', '¿Hay fianza?'),
   ('Lucía', 'f', 'Un mes. Puedes verla mañana a las seis si te viene bien.'),
 ], quiz=dict(
   question='¿Qué pide Lucía antes de que Mateo se mude?',
   options=['Dos meses de alquiler por adelantado', 'Un mes de fianza', 'Una carta de su empresa', 'Nada'],
   correct=1,
   explanation='Pide un mes de fianza, además de los cuatrocientos al mes.')),
 'phone': dict(names=['Lucía', 'Mateo'], turns=[
   ('Lucía', 'f', 'Buenos días, Clínica Dental. ¿En qué puedo ayudarle?'),
   ('Mateo', 'm', 'Querría pedir cita para una revisión.'),
   ('Lucía', 'f', 'Tenemos el jueves a las cuatro o el lunes a las nueve.'),
   ('Mateo', 'm', 'El jueves a las cuatro me va mejor.'),
 ], quiz=dict(
   question='¿Qué cita elige Mateo?',
   options=['El lunes a las nueve', 'El jueves a las cuatro', 'El viernes por la tarde', 'No pide cita'],
   correct=1,
   explanation='Dice que el jueves a las cuatro le va mejor.')),
})

DIALOGUES['fr'].update({
 'housing': dict(names=['Youssef', 'Camille'], turns=[
   ('Youssef', 'm', 'J’appelle pour la chambre. Elle est toujours libre ?'),
   ('Camille', 'f', 'Oui. Quatre cents par mois, charges comprises.'),
   ('Youssef', 'm', 'Il y a une caution ?'),
   ('Camille', 'f', 'Un mois. Vous pouvez la voir demain à six heures si ça vous va.'),
 ], quiz=dict(
   question='Que demande Camille avant que Youssef emménage ?',
   options=['Deux mois de loyer d’avance', 'Un mois de caution', 'Une lettre de son employeur', 'Rien du tout'],
   correct=1,
   explanation='Elle demande un mois de caution, en plus des quatre cents par mois.')),
 'phone': dict(names=['Camille', 'Youssef'], turns=[
   ('Camille', 'f', 'Bonjour, Cabinet dentaire. Que puis-je faire pour vous ?'),
   ('Youssef', 'm', 'Je voudrais prendre rendez-vous pour un contrôle.'),
   ('Camille', 'f', 'Nous avons jeudi à seize heures, ou lundi à neuf heures.'),
   ('Youssef', 'm', 'Jeudi à seize heures me convient mieux.'),
 ], quiz=dict(
   question='Quel rendez-vous Youssef choisit-il ?',
   options=['Lundi à neuf heures', 'Jeudi à seize heures', 'Vendredi après-midi', 'Il ne prend pas de rendez-vous'],
   correct=1,
   explanation='Il dit que jeudi à seize heures lui convient mieux.')),
})

DIALOGUES['de'].update({
 'housing': dict(names=['Yusuf', 'Lena'], turns=[
   ('Yusuf', 'm', 'Ich rufe wegen des Zimmers an. Ist es noch frei?'),
   ('Lena', 'f', 'Ja. Vierhundert im Monat, Nebenkosten inklusive.'),
   ('Yusuf', 'm', 'Gibt es eine Kaution?'),
   ('Lena', 'f', 'Eine Monatsmiete. Du kannst es morgen um sechs ansehen, wenn es dir passt.'),
 ], quiz=dict(
   question='Was verlangt Lena, bevor Yusuf einzieht?',
   options=['Zwei Monatsmieten im Voraus', 'Eine Monatsmiete als Kaution', 'Ein Schreiben seines Arbeitgebers', 'Nichts'],
   correct=1,
   explanation='Sie verlangt eine Monatsmiete Kaution zusätzlich zu den vierhundert im Monat.')),
 'phone': dict(names=['Lena', 'Yusuf'], turns=[
   ('Lena', 'f', 'Guten Morgen, Zahnarztpraxis. Was kann ich für Sie tun?'),
   ('Yusuf', 'm', 'Ich möchte einen Termin zur Kontrolle machen.'),
   ('Lena', 'f', 'Wir haben Donnerstag um vier oder Montag um neun.'),
   ('Yusuf', 'm', 'Donnerstag um vier passt mir besser.'),
 ], quiz=dict(
   question='Welchen Termin nimmt Yusuf?',
   options=['Montag um neun', 'Donnerstag um vier', 'Freitagnachmittag', 'Er macht keinen Termin'],
   correct=1,
   explanation='Er sagt, Donnerstag um vier passt ihm besser.')),
})

DIALOGUES['it'].update({
 'housing': dict(names=['Omar', 'Giulia'], turns=[
   ('Omar', 'm', 'Chiamo per la stanza. È ancora libera?'),
   ('Giulia', 'f', 'Sì. Quattrocento al mese, spese incluse.'),
   ('Omar', 'm', 'C’è una caparra?'),
   ('Giulia', 'f', 'Un mese. Puoi vederla domani alle sei, se ti va bene.'),
 ], quiz=dict(
   question='Cosa chiede Giulia prima che Omar si trasferisca?',
   options=['Due mesi di affitto in anticipo', 'Un mese di caparra', 'Una lettera del datore di lavoro', 'Niente'],
   correct=1,
   explanation='Chiede un mese di caparra, oltre ai quattrocento al mese.')),
 'phone': dict(names=['Giulia', 'Omar'], turns=[
   ('Giulia', 'f', 'Buongiorno, Studio dentistico. Come posso aiutarla?'),
   ('Omar', 'm', 'Vorrei prenotare un controllo.'),
   ('Giulia', 'f', 'Abbiamo giovedì alle quattro o lunedì alle nove.'),
   ('Omar', 'm', 'Giovedì alle quattro per me va meglio.'),
 ], quiz=dict(
   question='Quale appuntamento sceglie Omar?',
   options=['Lunedì alle nove', 'Giovedì alle quattro', 'Venerdì pomeriggio', 'Non prenota nulla'],
   correct=1,
   explanation='Dice che giovedì alle quattro va meglio per lui.')),
})

DIALOGUES['pt'].update({
 'housing': dict(names=['Rui', 'Beatriz'], turns=[
   ('Rui', 'm', 'Ligo por causa do quarto. Ainda está disponível?'),
   ('Beatriz', 'f', 'Está. Quatrocentos por mês, despesas incluídas.'),
   ('Rui', 'm', 'É preciso depósito?'),
   ('Beatriz', 'f', 'Um mês. Pode vê-lo amanhã às seis, se lhe der jeito.'),
 ], quiz=dict(
   question='O que é que a Beatriz pede antes de o Rui se mudar?',
   options=['Dois meses de renda adiantados', 'Um mês de depósito', 'Uma carta da entidade patronal', 'Nada'],
   correct=1,
   explanation='Pede um mês de depósito, além dos quatrocentos por mês.')),
 'phone': dict(names=['Beatriz', 'Rui'], turns=[
   ('Beatriz', 'f', 'Bom dia, Clínica Dentária. Em que posso ajudar?'),
   ('Rui', 'm', 'Queria marcar uma consulta de rotina.'),
   ('Beatriz', 'f', 'Temos quinta às quatro ou segunda às nove.'),
   ('Rui', 'm', 'Quinta às quatro dá-me mais jeito.'),
 ], quiz=dict(
   question='Que marcação escolhe o Rui?',
   options=['Segunda às nove', 'Quinta às quatro', 'Sexta à tarde', 'Não marca nada'],
   correct=1,
   explanation='Diz que quinta às quatro lhe dá mais jeito.')),
})

DIALOGUES['ru'].update({
 'housing': dict(names=['Тимур', 'Анна'], turns=[
   ('Тимур', 'm', 'Я звоню насчёт комнаты. Она ещё свободна?'),
   ('Анна', 'f', 'Да. Четыреста в месяц, с коммунальными.'),
   ('Тимур', 'm', 'Нужен залог?'),
   ('Анна', 'f', 'Один месяц. Можешь посмотреть завтра в шесть, если удобно.'),
 ], quiz=dict(
   question='Что Анна просит до того, как Тимур въедет?',
   options=['Два месяца вперёд', 'Один месяц залога', 'Письмо от работодателя', 'Ничего'],
   correct=1,
   explanation='Она просит один месяц залога вдобавок к четырёмстам в месяц.')),
 'phone': dict(names=['Анна', 'Тимур'], turns=[
   ('Анна', 'f', 'Доброе утро, стоматология. Чем могу помочь?'),
   ('Тимур', 'm', 'Я хотел бы записаться на осмотр.'),
   ('Анна', 'f', 'Есть четверг в четыре или понедельник в девять.'),
   ('Тимур', 'm', 'Четверг в четыре мне удобнее.'),
 ], quiz=dict(
   question='На какое время записывается Тимур?',
   options=['Понедельник в девять', 'Четверг в четыре', 'Пятница после обеда', 'Он не записывается'],
   correct=1,
   explanation='Он говорит, что четверг в четыре ему удобнее.')),
})

DIALOGUES['tr'].update({
 'housing': dict(names=['Mert', 'Elif'], turns=[
   ('Mert', 'm', 'Oda için arıyorum. Hâlâ boş mu?'),
   ('Elif', 'f', 'Boş. Ayda dört yüz, faturalar dahil.'),
   ('Mert', 'm', 'Depozito var mı?'),
   ('Elif', 'f', 'Bir ay. Uygunsa yarın altıda görebilirsin.'),
 ], quiz=dict(
   question='Elif, Mert taşınmadan önce ne istiyor?',
   options=['İki aylık kira peşin', 'Bir aylık depozito', 'İş yerinden bir yazı', 'Hiçbir şey'],
   correct=1,
   explanation='Ayda dört yüzün yanında bir aylık depozito istiyor.')),
 'phone': dict(names=['Elif', 'Mert'], turns=[
   ('Elif', 'f', 'Günaydın, Diş Kliniği. Nasıl yardımcı olabilirim?'),
   ('Mert', 'm', 'Kontrol için randevu almak istiyorum.'),
   ('Elif', 'f', 'Perşembe dörtte ya da pazartesi dokuzda var.'),
   ('Mert', 'm', 'Perşembe dört bana daha uygun.'),
 ], quiz=dict(
   question='Mert hangi randevuyu alıyor?',
   options=['Pazartesi dokuz', 'Perşembe dört', 'Cuma öğleden sonra', 'Randevu almıyor'],
   correct=1,
   explanation='Perşembe dördün kendisine daha uygun olduğunu söylüyor.')),
})

DIALOGUES['ja'].update({
 'housing': dict(names=['はると', 'さくら'], turns=[
   ('はると', 'm', '部屋のことで電話しました。まだ空いていますか。'),
   ('さくら', 'f', 'はい。月四万円で、光熱費込みです。'),
   ('はると', 'm', '敷金は必要ですか。'),
   ('さくら', 'f', '一か月分です。よければ明日の六時に見られますよ。'),
 ], quiz=dict(
   question='さくらさんは入居前に何を求めていますか。',
   options=['家賃二か月分の前払い', '敷金一か月分', '勤め先の手紙', '何も求めていません'],
   correct=1,
   explanation='月四万円のほかに、敷金一か月分を求めています。')),
 'phone': dict(names=['さくら', 'はると'], turns=[
   ('さくら', 'f', 'おはようございます、さくら歯科です。ご用件をどうぞ。'),
   ('はると', 'm', '検査の予約をお願いしたいのですが。'),
   ('さくら', 'f', '木曜の四時か、月曜の九時が空いています。'),
   ('はると', 'm', '木曜の四時がいいです。'),
 ], quiz=dict(
   question='はるとさんはどの予約を選びましたか。',
   options=['月曜の九時', '木曜の四時', '金曜の午後', '予約しませんでした'],
   correct=1,
   explanation='木曜の四時がいいと言っています。')),
})

DIALOGUES['ko'].update({
 'housing': dict(names=['도윤', '지민'], turns=[
   ('도윤', 'm', '방 때문에 전화했어요. 아직 있나요?'),
   ('지민', 'f', '네. 한 달에 사십만 원이고 관리비 포함이에요.'),
   ('도윤', 'm', '보증금이 있어요?'),
   ('지민', 'f', '한 달치예요. 괜찮으면 내일 여섯 시에 보실 수 있어요.'),
 ], quiz=dict(
   question='지민 씨는 입주 전에 무엇을 받나요?',
   options=['두 달치 월세를 미리', '한 달치 보증금', '회사 확인서', '아무것도 받지 않아요'],
   correct=1,
   explanation='한 달에 사십만 원 외에 한 달치 보증금을 받습니다.')),
 'phone': dict(names=['지민', '도윤'], turns=[
   ('지민', 'f', '안녕하세요, 지민 치과입니다. 무엇을 도와드릴까요?'),
   ('도윤', 'm', '검진 예약을 하고 싶어요.'),
   ('지민', 'f', '목요일 네 시나 월요일 아홉 시가 비어 있어요.'),
   ('도윤', 'm', '목요일 네 시가 좋아요.'),
 ], quiz=dict(
   question='도윤 씨는 어떤 예약을 했나요?',
   options=['월요일 아홉 시', '목요일 네 시', '금요일 오후', '예약하지 않았어요'],
   correct=1,
   explanation='목요일 네 시가 좋다고 했습니다.')),
})

DIALOGUES['zh'].update({
 'housing': dict(names=['志强', '小雨'], turns=[
   ('志强', 'm', '我打电话问一下那个房间。还有吗？'),
   ('小雨', 'f', '有。一个月四百，含水电网。'),
   ('志强', 'm', '要押金吗？'),
   ('小雨', 'f', '一个月。方便的话明天六点可以来看。'),
 ], quiz=dict(
   question='小雨在志强搬进来之前要什么？',
   options=['预付两个月房租', '一个月押金', '公司证明信', '什么都不要'],
   correct=1,
   explanation='除了每月四百，她还要一个月押金。')),
 'phone': dict(names=['小雨', '志强'], turns=[
   ('小雨', 'f', '早上好，小雨牙科。有什么可以帮您？'),
   ('志强', 'm', '我想预约检查。'),
   ('小雨', 'f', '星期四四点或者星期一上午九点都可以。'),
   ('志强', 'm', '星期四四点比较好。'),
 ], quiz=dict(
   question='志强约了哪个时间？',
   options=['星期一上午九点', '星期四四点', '星期五下午', '他没有预约'],
   correct=1,
   explanation='他说星期四四点比较好。')),
})

SITUATIONS.extend([
    dict(key='plan', level='A1', minutes=2,
         en='Making a plan with a friend', ar='اتفاق مع صديق', de='Sich mit einem Freund verabreden',
         es='Quedar con un amigo', fr='Se donner rendez-vous', it='Organizzare un incontro',
         pt='Combinar com um amigo', ru='Договориться с другом', tr='Arkadaşla buluşma planı',
         ja='友だちと予定を決める', ko='친구와 약속 잡기', zh='和朋友约时间'),
    dict(key='problem', level='B1', minutes=3,
         en='A problem with an order', ar='مشكلة في طلب', de='Ein Problem mit einer Bestellung',
         es='Un problema con un pedido', fr='Un problème de commande', it='Un problema con un ordine',
         pt='Um problema com um pedido', ru='Проблема с заказом', tr='Siparişle ilgili bir sorun',
         ja='注文のトラブル', ko='주문 문제', zh='订单出了问题'),
])

DIALOGUES['en'].update({
 'plan': dict(names=['Nora', 'Sam'], turns=[
   ('Nora', 'f', 'Are you free on Saturday?'),
   ('Sam', 'm', 'In the afternoon. I’m working until two.'),
   ('Nora', 'f', 'Shall we meet at the park at four?'),
   ('Sam', 'm', 'Perfect. I’ll bring the tickets.'),
 ], quiz=dict(
   question='When are they meeting?',
   options=['Saturday morning at ten', 'Saturday at four at the park', 'Sunday afternoon at two', 'Saturday at two at the station'],
   correct=1,
   explanation='They agree on the park at four, after Sam finishes work at two.')),
 'problem': dict(names=['Sam', 'Nora'], turns=[
   ('Sam', 'm', 'Hello, I ordered a lamp last week and the box arrived empty.'),
   ('Nora', 'f', 'I’m sorry about that. Do you have the order number?'),
   ('Sam', 'm', 'Yes, it’s 4471. The box was open when it came.'),
   ('Nora', 'f', 'We’ll send a replacement today and collect the empty box tomorrow.'),
 ], quiz=dict(
   question='What is Sam’s problem?',
   options=['The lamp arrived broken', 'The box arrived empty', 'The lamp was the wrong colour', 'The order never arrived'],
   correct=1,
   explanation='He says the box arrived empty and was already open.')),
})

DIALOGUES['ar'].update({
 'plan': dict(names=['سلمى', 'كريم'], turns=[
   ('سلمى', 'f', 'هل أنت متفرغ السبت؟'),
   ('كريم', 'm', 'بعد الظهر. أعمل حتى الثانية.'),
   ('سلمى', 'f', 'هل نتقابل في الحديقة الساعة الرابعة؟'),
   ('كريم', 'm', 'تمام. سأحضر التذاكر.'),
 ], quiz=dict(
   question='متى يتقابلان؟',
   options=['السبت صباحًا الساعة العاشرة', 'السبت الساعة الرابعة في الحديقة', 'الأحد بعد الظهر الساعة الثانية', 'السبت الساعة الثانية في المحطة'],
   correct=1,
   explanation='يتفقان على الحديقة الساعة الرابعة، بعد أن ينتهي كريم من العمل في الثانية.')),
 'problem': dict(names=['كريم', 'سلمى'], turns=[
   ('كريم', 'm', 'مرحبًا، طلبت مصباحًا الأسبوع الماضي ووصل الصندوق فارغًا.'),
   ('سلمى', 'f', 'أعتذر عن ذلك. هل معك رقم الطلب؟'),
   ('كريم', 'm', 'نعم، ٤٤٧١. كان الصندوق مفتوحًا عند وصوله.'),
   ('سلمى', 'f', 'سنرسل بديلًا اليوم ونستلم الصندوق الفارغ غدًا.'),
 ], quiz=dict(
   question='ما مشكلة كريم؟',
   options=['وصل المصباح مكسورًا', 'وصل الصندوق فارغًا', 'كان لون المصباح خطأ', 'لم يصل الطلب أبدًا'],
   correct=1,
   explanation='يقول إن الصندوق وصل فارغًا وكان مفتوحًا.')),
})

DIALOGUES['es'].update({
 'plan': dict(names=['Lucía', 'Mateo'], turns=[
   ('Lucía', 'f', '¿Estás libre el sábado?'),
   ('Mateo', 'm', 'Por la tarde. Trabajo hasta las dos.'),
   ('Lucía', 'f', '¿Nos vemos en el parque a las cuatro?'),
   ('Mateo', 'm', 'Perfecto. Llevo las entradas.'),
 ], quiz=dict(
   question='¿Cuándo quedan?',
   options=['El sábado por la mañana a las diez', 'El sábado a las cuatro en el parque', 'El domingo a las dos', 'El sábado a las dos en la estación'],
   correct=1,
   explanation='Quedan en el parque a las cuatro, después de que Mateo salga del trabajo a las dos.')),
 'problem': dict(names=['Mateo', 'Lucía'], turns=[
   ('Mateo', 'm', 'Hola, pedí una lámpara la semana pasada y la caja llegó vacía.'),
   ('Lucía', 'f', 'Lo siento mucho. ¿Tiene el número del pedido?'),
   ('Mateo', 'm', 'Sí, el 4471. La caja ya venía abierta.'),
   ('Lucía', 'f', 'Le enviamos otra hoy y recogemos la caja vacía mañana.'),
 ], quiz=dict(
   question='¿Cuál es el problema de Mateo?',
   options=['La lámpara llegó rota', 'La caja llegó vacía', 'La lámpara era de otro color', 'El pedido no llegó nunca'],
   correct=1,
   explanation='Dice que la caja llegó vacía y ya venía abierta.')),
})

DIALOGUES['fr'].update({
 'plan': dict(names=['Camille', 'Youssef'], turns=[
   ('Camille', 'f', 'Tu es libre samedi ?'),
   ('Youssef', 'm', 'L’après-midi. Je travaille jusqu’à deux heures.'),
   ('Camille', 'f', 'On se retrouve au parc à quatre heures ?'),
   ('Youssef', 'm', 'Parfait. J’apporte les billets.'),
 ], quiz=dict(
   question='Quand se retrouvent-ils ?',
   options=['Samedi matin à dix heures', 'Samedi à quatre heures au parc', 'Dimanche à deux heures', 'Samedi à deux heures à la gare'],
   correct=1,
   explanation='Ils se donnent rendez-vous au parc à quatre heures, après le travail de Youssef.')),
 'problem': dict(names=['Youssef', 'Camille'], turns=[
   ('Youssef', 'm', 'Bonjour, j’ai commandé une lampe la semaine dernière et le carton est arrivé vide.'),
   ('Camille', 'f', 'Je suis désolée. Vous avez le numéro de commande ?'),
   ('Youssef', 'm', 'Oui, le 4471. Le carton était déjà ouvert.'),
   ('Camille', 'f', 'Nous vous en envoyons une autre aujourd’hui et nous reprenons le carton demain.'),
 ], quiz=dict(
   question='Quel est le problème de Youssef ?',
   options=['La lampe est arrivée cassée', 'Le carton est arrivé vide', 'La lampe n’était pas de la bonne couleur', 'La commande n’est jamais arrivée'],
   correct=1,
   explanation='Il dit que le carton est arrivé vide et déjà ouvert.')),
})

DIALOGUES['de'].update({
 'plan': dict(names=['Lena', 'Yusuf'], turns=[
   ('Lena', 'f', 'Hast du am Samstag Zeit?'),
   ('Yusuf', 'm', 'Nachmittags. Ich arbeite bis zwei.'),
   ('Lena', 'f', 'Treffen wir uns um vier im Park?'),
   ('Yusuf', 'm', 'Perfekt. Ich bringe die Karten mit.'),
 ], quiz=dict(
   question='Wann treffen sie sich?',
   options=['Samstagmorgen um zehn', 'Samstag um vier im Park', 'Sonntag um zwei', 'Samstag um zwei am Bahnhof'],
   correct=1,
   explanation='Sie verabreden sich um vier im Park, nach Yusufs Arbeit.')),
 'problem': dict(names=['Yusuf', 'Lena'], turns=[
   ('Yusuf', 'm', 'Hallo, ich habe letzte Woche eine Lampe bestellt und der Karton kam leer an.'),
   ('Lena', 'f', 'Das tut mir leid. Haben Sie die Bestellnummer?'),
   ('Yusuf', 'm', 'Ja, die 4471. Der Karton war schon offen.'),
   ('Lena', 'f', 'Wir schicken heute Ersatz und holen den leeren Karton morgen ab.'),
 ], quiz=dict(
   question='Was ist Yusufs Problem?',
   options=['Die Lampe kam kaputt an', 'Der Karton kam leer an', 'Die Lampe hatte die falsche Farbe', 'Die Bestellung kam nie an'],
   correct=1,
   explanation='Er sagt, der Karton kam leer und schon offen an.')),
})

DIALOGUES['it'].update({
 'plan': dict(names=['Giulia', 'Omar'], turns=[
   ('Giulia', 'f', 'Sei libero sabato?'),
   ('Omar', 'm', 'Nel pomeriggio. Lavoro fino alle due.'),
   ('Giulia', 'f', 'Ci vediamo al parco alle quattro?'),
   ('Omar', 'm', 'Perfetto. Porto io i biglietti.'),
 ], quiz=dict(
   question='Quando si incontrano?',
   options=['Sabato mattina alle dieci', 'Sabato alle quattro al parco', 'Domenica alle due', 'Sabato alle due alla stazione'],
   correct=1,
   explanation='Si danno appuntamento al parco alle quattro, dopo il lavoro di Omar.')),
 'problem': dict(names=['Omar', 'Giulia'], turns=[
   ('Omar', 'm', 'Buongiorno, ho ordinato una lampada la settimana scorsa e il pacco è arrivato vuoto.'),
   ('Giulia', 'f', 'Mi dispiace molto. Ha il numero dell’ordine?'),
   ('Omar', 'm', 'Sì, il 4471. Il pacco era già aperto.'),
   ('Giulia', 'f', 'Le mandiamo un altro oggi e ritiriamo il pacco vuoto domani.'),
 ], quiz=dict(
   question='Qual è il problema di Omar?',
   options=['La lampada è arrivata rotta', 'Il pacco è arrivato vuoto', 'La lampada era di un altro colore', 'L’ordine non è mai arrivato'],
   correct=1,
   explanation='Dice che il pacco è arrivato vuoto e già aperto.')),
})

DIALOGUES['pt'].update({
 'plan': dict(names=['Beatriz', 'Rui'], turns=[
   ('Beatriz', 'f', 'Estás livre no sábado?'),
   ('Rui', 'm', 'À tarde. Trabalho até às duas.'),
   ('Beatriz', 'f', 'Encontramo-nos no parque às quatro?'),
   ('Rui', 'm', 'Combinado. Eu levo os bilhetes.'),
 ], quiz=dict(
   question='Quando é que se encontram?',
   options=['Sábado de manhã às dez', 'Sábado às quatro no parque', 'Domingo às duas', 'Sábado às duas na estação'],
   correct=1,
   explanation='Combinam o parque às quatro, depois do trabalho do Rui.')),
 'problem': dict(names=['Rui', 'Beatriz'], turns=[
   ('Rui', 'm', 'Bom dia, encomendei um candeeiro na semana passada e a caixa chegou vazia.'),
   ('Beatriz', 'f', 'Lamento muito. Tem o número da encomenda?'),
   ('Rui', 'm', 'Tenho, é o 4471. A caixa já vinha aberta.'),
   ('Beatriz', 'f', 'Enviamos outro hoje e recolhemos a caixa vazia amanhã.'),
 ], quiz=dict(
   question='Qual é o problema do Rui?',
   options=['O candeeiro chegou partido', 'A caixa chegou vazia', 'O candeeiro era de outra cor', 'A encomenda nunca chegou'],
   correct=1,
   explanation='Diz que a caixa chegou vazia e já vinha aberta.')),
})

DIALOGUES['ru'].update({
 'plan': dict(names=['Анна', 'Тимур'], turns=[
   ('Анна', 'f', 'Ты свободен в субботу?'),
   ('Тимур', 'm', 'После обеда. Я работаю до двух.'),
   ('Анна', 'f', 'Встретимся в парке в четыре?'),
   ('Тимур', 'm', 'Отлично. Билеты я принесу.'),
 ], quiz=dict(
   question='Когда они встречаются?',
   options=['В субботу утром в десять', 'В субботу в четыре в парке', 'В воскресенье в два', 'В субботу в два на вокзале'],
   correct=1,
   explanation='Они договариваются о парке в четыре, после работы Тимура.')),
 'problem': dict(names=['Тимур', 'Анна'], turns=[
   ('Тимур', 'm', 'Здравствуйте, я заказал лампу на прошлой неделе, а коробка пришла пустой.'),
   ('Анна', 'f', 'Мне очень жаль. У вас есть номер заказа?'),
   ('Тимур', 'm', 'Да, 4471. Коробка была уже открыта.'),
   ('Анна', 'f', 'Мы отправим замену сегодня, а пустую коробку заберём завтра.'),
 ], quiz=dict(
   question='В чём проблема Тимура?',
   options=['Лампа пришла разбитой', 'Коробка пришла пустой', 'Лампа была другого цвета', 'Заказ не пришёл вовсе'],
   correct=1,
   explanation='Он говорит, что коробка пришла пустой и уже открытой.')),
})

DIALOGUES['tr'].update({
 'plan': dict(names=['Elif', 'Mert'], turns=[
   ('Elif', 'f', 'Cumartesi boş musun?'),
   ('Mert', 'm', 'Öğleden sonra. İkiye kadar çalışıyorum.'),
   ('Elif', 'f', 'Parkta dörtte buluşalım mı?'),
   ('Mert', 'm', 'Harika. Biletleri ben getiririm.'),
 ], quiz=dict(
   question='Ne zaman buluşuyorlar?',
   options=['Cumartesi sabah onda', 'Cumartesi dörtte parkta', 'Pazar ikide', 'Cumartesi ikide istasyonda'],
   correct=1,
   explanation='Mert’in işi ikide bitiyor, dörtte parkta buluşuyorlar.')),
 'problem': dict(names=['Mert', 'Elif'], turns=[
   ('Mert', 'm', 'Merhaba, geçen hafta bir lamba sipariş ettim ama koli boş geldi.'),
   ('Elif', 'f', 'Çok üzgünüm. Sipariş numaranız var mı?'),
   ('Mert', 'm', 'Var, 4471. Koli zaten açıktı.'),
   ('Elif', 'f', 'Bugün yenisini gönderiyoruz, boş koliyi yarın alıyoruz.'),
 ], quiz=dict(
   question='Mert’in sorunu ne?',
   options=['Lamba kırık geldi', 'Koli boş geldi', 'Lamba başka renkti', 'Sipariş hiç gelmedi'],
   correct=1,
   explanation='Kolinin boş ve açık geldiğini söylüyor.')),
})

DIALOGUES['ja'].update({
 'plan': dict(names=['さくら', 'はると'], turns=[
   ('さくら', 'f', '土曜日は空いていますか。'),
   ('はると', 'm', '午後なら。二時まで仕事です。'),
   ('さくら', 'f', '四時に公園で会いませんか。'),
   ('はると', 'm', 'いいですね。切符は私が持っていきます。'),
 ], quiz=dict(
   question='二人はいつ会いますか。',
   options=['土曜の朝十時', '土曜の四時に公園で', '日曜の二時', '土曜の二時に駅で'],
   correct=1,
   explanation='はるとさんの仕事が二時に終わり、四時に公園で会うことになります。')),
 'problem': dict(names=['はると', 'さくら'], turns=[
   ('はると', 'm', 'こんにちは。先週ランプを注文したのですが、箱が空のまま届きました。'),
   ('さくら', 'f', '申し訳ございません。注文番号はお持ちですか。'),
   ('はると', 'm', 'はい、4471です。箱は最初から開いていました。'),
   ('さくら', 'f', '今日代わりの品をお送りし、明日空の箱を回収します。'),
 ], quiz=dict(
   question='はるとさんの問題は何ですか。',
   options=['ランプが壊れて届いた', '箱が空で届いた', 'ランプの色が違った', '注文が届かなかった'],
   correct=1,
   explanation='箱が空で、最初から開いていたと言っています。')),
})

DIALOGUES['ko'].update({
 'plan': dict(names=['지민', '도윤'], turns=[
   ('지민', 'f', '토요일에 시간 있어요?'),
   ('도윤', 'm', '오후에는요. 두 시까지 일해요.'),
   ('지민', 'f', '네 시에 공원에서 만날까요?'),
   ('도윤', 'm', '좋아요. 표는 제가 가져갈게요.'),
 ], quiz=dict(
   question='두 사람은 언제 만나나요?',
   options=['토요일 아침 열 시', '토요일 네 시에 공원에서', '일요일 두 시', '토요일 두 시에 역에서'],
   correct=1,
   explanation='도윤 씨가 두 시에 일이 끝나고, 네 시에 공원에서 만납니다.')),
 'problem': dict(names=['도윤', '지민'], turns=[
   ('도윤', 'm', '안녕하세요. 지난주에 램프를 주문했는데 상자가 비어서 왔어요.'),
   ('지민', 'f', '정말 죄송합니다. 주문 번호가 있으세요?'),
   ('도윤', 'm', '네, 4471이에요. 상자는 처음부터 열려 있었어요.'),
   ('지민', 'f', '오늘 새것을 보내고, 내일 빈 상자를 회수하겠습니다.'),
 ], quiz=dict(
   question='도윤 씨의 문제는 무엇인가요?',
   options=['램프가 깨져서 왔어요', '상자가 비어서 왔어요', '램프 색이 달랐어요', '주문이 오지 않았어요'],
   correct=1,
   explanation='상자가 비어 있었고 처음부터 열려 있었다고 했습니다.')),
})

DIALOGUES['zh'].update({
 'plan': dict(names=['小雨', '志强'], turns=[
   ('小雨', 'f', '星期六你有空吗？'),
   ('志强', 'm', '下午有空。我工作到两点。'),
   ('小雨', 'f', '我们四点在公园见吧？'),
   ('志强', 'm', '好。票我来带。'),
 ], quiz=dict(
   question='他们什么时候见面？',
   options=['星期六早上十点', '星期六四点在公园', '星期日两点', '星期六两点在车站'],
   correct=1,
   explanation='志强两点下班，他们约在四点、公园见面。')),
 'problem': dict(names=['志强', '小雨'], turns=[
   ('志强', 'm', '你好，我上星期订了一盏灯，可是箱子到的时候是空的。'),
   ('小雨', 'f', '非常抱歉。您有订单号吗？'),
   ('志强', 'm', '有，4471。箱子本来就是开着的。'),
   ('小雨', 'f', '我们今天给您寄一个新的，明天来取空箱子。'),
 ], quiz=dict(
   question='志强的问题是什么？',
   options=['灯到的时候坏了', '箱子到的时候是空的', '灯的颜色不对', '订单一直没到'],
   correct=1,
   explanation='他说箱子是空的，而且本来就是开着的。')),
})
