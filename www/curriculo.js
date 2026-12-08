/* Currículo do básico ao avançado. Cada aula: [id, título, gramática/foco, vocabulário/situação].
   O conteúdo de cada aula (slides e exercícios) é montado pela IA na primeira vez que a aula é aberta,
   a partir destas linhas, e fica salvo no celular. */
window.CURRICULO = [
  {
    nivel: 'A1', nome: 'Básico 1', descricao: 'Para quem está começando do zero.',
    modulos: [
      { id: 'a1m1', titulo: 'Primeiros passos', aulas: [
        ['a1m1a1', 'O alfabeto e os sons do inglês', 'alfabeto em inglês, soletrar (spell), sons que não existem em português (th, h aspirado, r)', 'letras, How do you spell…?, nomes e sobrenomes'],
        ['a1m1a2', 'Cumprimentos e apresentações', 'hello / hi / good morning / goodbye; My name is…; Nice to meet you', 'cumprimentos formais e informais, despedidas, How are you? / I\'m fine'],
        ['a1m1a3', 'Verbo to be: eu sou, você é', 'pronomes pessoais (I, you, he, she, it, we, they) e o verbo to be na afirmativa, com contrações (I\'m, you\'re)', 'adjetivos simples: happy, tired, busy, hungry'],
        ['a1m1a4', 'Números de 0 a 100 e idade', 'números cardinais 0–100; How old are you? I\'m 30 (nunca "I have 30 years")', 'números, telefone, idade']
      ] },
      { id: 'a1m2', titulo: 'Eu e minha vida', aulas: [
        ['a1m2a1', 'Países e nacionalidades', 'Where are you from? I\'m from Brazil. I\'m Brazilian.', 'países, nacionalidades, idiomas'],
        ['a1m2a2', 'Profissões', 'artigos a / an; What do you do? I\'m a vet / an engineer', 'profissões comuns e locais de trabalho'],
        ['a1m2a3', 'A família', 'possessivos my, your, his, her, our, their; \'s de posse (Ana\'s brother)', 'membros da família'],
        ['a1m2a4', 'Perguntas e negativas com to be', 'Are you…? Is she…? Respostas curtas (Yes, I am / No, she isn\'t); negativa (I\'m not, he isn\'t)', 'perguntas pessoais básicas']
      ] },
      { id: 'a1m3', titulo: 'Coisas e lugares', aulas: [
        ['a1m3a1', 'Objetos do dia a dia', 'this / that / these / those; plurais regulares e irregulares (children, people)', 'objetos da casa e da bolsa'],
        ['a1m3a2', 'Cores e adjetivos', 'o adjetivo vem antes do substantivo e não vai para o plural (a red car, two red cars)', 'cores, tamanhos, adjetivos de aparência'],
        ['a1m3a3', 'There is e there are', 'there is / there are na afirmativa, negativa e pergunta (Is there…?)', 'cômodos e móveis da casa'],
        ['a1m3a4', 'Onde está? Preposições de lugar', 'in, on, under, next to, between, behind, in front of', 'lugares da casa e da cidade']
      ] },
      { id: 'a1m4', titulo: 'Rotina', aulas: [
        ['a1m4a1', 'Presente simples: minha rotina', 'present simple afirmativo com I, you, we, they', 'verbos de rotina: wake up, have breakfast, work, go to bed'],
        ['a1m4a2', 'Presente simples com he, she, it', 'o -s da terceira pessoa (works, watches, has, goes)', 'rotina de outras pessoas'],
        ['a1m4a3', 'Do e does: perguntas e negativas', 'do / does nas perguntas e don\'t / doesn\'t nas negativas', 'gostos e hábitos: like, play, watch'],
        ['a1m4a4', 'Horas e dias da semana', 'What time is it? at 7 o\'clock, on Monday, in the morning', 'horas, dias da semana, partes do dia']
      ] },
      { id: 'a1m5', titulo: 'Comida e compras', aulas: [
        ['a1m5a1', 'Comida e bebida', 'substantivos contáveis e incontáveis; some / any', 'alimentos e bebidas'],
        ['a1m5a2', 'Pedindo no café', 'I\'d like…, Can I have…?, Could I get…? (pedidos educados)', 'café, lanches, para viagem (to go)'],
        ['a1m5a3', 'Preços e compras', 'How much is / are…? números acima de 100; dinheiro', 'roupas, lojas, pagamento'],
        ['a1m5a4', 'Can: saber e poder', 'can / can\'t para habilidade e permissão', 'habilidades e pedidos simples']
      ] }
    ]
  },
  {
    nivel: 'A2', nome: 'Básico 2', descricao: 'Para quem já se vira com frases simples.',
    modulos: [
      { id: 'a2m1', titulo: 'Falando do passado', aulas: [
        ['a2m1a1', 'Was e were', 'passado do verbo to be: was / were, wasn\'t / weren\'t, perguntas', 'ontem, semana passada, sentimentos'],
        ['a2m1a2', 'Passado simples: verbos regulares', 'terminação -ed e as três pronúncias (/t/, /d/, /ɪd/)', 'atividades do fim de semana'],
        ['a2m1a3', 'Passado simples: verbos irregulares', 'went, had, saw, made, got, took, came', 'viagens e acontecimentos'],
        ['a2m1a4', 'Perguntas e negativas no passado', 'did / didn\'t + verbo na forma base', 'contar o que fez ontem']
      ] },
      { id: 'a2m2', titulo: 'Planos e futuro', aulas: [
        ['a2m2a1', 'Going to: planos', 'be going to para planos e previsões com evidência', 'férias, planos do fim de semana'],
        ['a2m2a2', 'Presente contínuo para compromissos', 'present continuous para compromissos combinados (I\'m meeting Ana tomorrow)', 'agenda, compromissos'],
        ['a2m2a3', 'Will: decisões e promessas', 'will para decisões na hora, promessas e ofertas (I\'ll help you)', 'oferecer ajuda, prometer'],
        ['a2m2a4', 'Convites e sugestões', 'Would you like to…? Let\'s…, How about…? aceitar e recusar com educação', 'convites e encontros']
      ] },
      { id: 'a2m3', titulo: 'Comparando coisas', aulas: [
        ['a2m3a1', 'Comparativos', '-er / more … than; irregulares (better, worse)', 'cidades, preços, comparações'],
        ['a2m3a2', 'Superlativos', 'the -est / the most; irregulares (the best, the worst)', 'recordes, opiniões'],
        ['a2m3a3', 'Advérbios de frequência', 'always, usually, often, sometimes, never e a posição na frase', 'hábitos'],
        ['a2m3a4', 'Too e enough', 'too + adjetivo; adjetivo + enough; not … enough', 'reclamações e opiniões']
      ] },
      { id: 'a2m4', titulo: 'Viagem básica', aulas: [
        ['a2m4a1', 'Transporte e direções', 'imperativo para direções (turn left, go straight); How do I get to…?', 'transporte, ruas, pontos de referência'],
        ['a2m4a2', 'Hotel e reservas', 'I have a reservation; Could you…?; datas (the 5th of May)', 'hotel, quarto, check-in'],
        ['a2m4a3', 'Clima e estações', 'It\'s sunny / raining; will para previsão do tempo', 'clima, estações do ano'],
        ['a2m4a4', 'No aeroporto', 'perguntas úteis e frases prontas; present simple para horários (the flight leaves at 9)', 'aeroporto, embarque, bagagem']
      ] },
      { id: 'a2m5', titulo: 'Experiências e conselhos', aulas: [
        ['a2m5a1', 'Present perfect: ever e never', 'Have you ever…? I\'ve never…; particípios comuns', 'experiências de vida'],
        ['a2m5a2', 'Present perfect ou passado simples?', 'experiência sem tempo definido x momento definido (yesterday, in 2020)', 'viagens e conquistas'],
        ['a2m5a3', 'Must e have to', 'obrigação: must / have to; proibição: mustn\'t; não precisa: don\'t have to', 'regras e placas'],
        ['a2m5a4', 'Should: conselhos', 'should / shouldn\'t para conselhos e recomendações', 'saúde, viagem, dicas']
      ] }
    ]
  },
  {
    nivel: 'B1', nome: 'Intermediário', descricao: 'Para quem conversa, mas quer mais fluência e precisão.',
    modulos: [
      { id: 'b1m1', titulo: 'Contando histórias', aulas: [
        ['b1m1a1', 'Passado contínuo', 'was / were + -ing para ações em andamento no passado', 'cenas e cenários de histórias'],
        ['b1m1a2', 'When e while', 'past continuous x past simple (I was cooking when she called)', 'interrupções e imprevistos'],
        ['b1m1a3', 'Used to', 'used to para hábitos passados; didn\'t use to', 'infância, como as coisas eram'],
        ['b1m1a4', 'Conectores de sequência', 'first, then, after that, finally, suddenly, in the end', 'contar uma viagem ou um dia marcante']
      ] },
      { id: 'b1m2', titulo: 'Tempo e experiência', aulas: [
        ['b1m2a1', 'Present perfect com for e since', 'for (duração) x since (ponto de partida); How long have you…?', 'trabalho, moradia, relacionamentos'],
        ['b1m2a2', 'Present perfect contínuo', 'have been + -ing para ações que continuam ou acabaram de parar', 'atividades recentes, cansaço'],
        ['b1m2a3', 'Already, yet e just', 'posição e uso de already, yet, just com present perfect', 'tarefas e novidades'],
        ['b1m2a4', 'Falando de mudanças', 'get + adjetivo, become; comparativos para mudanças (more and more)', 'cidade, tecnologia, vida pessoal']
      ] },
      { id: 'b1m3', titulo: 'Hipóteses e condições', aulas: [
        ['b1m3a1', 'Primeira condicional', 'if + presente, will + verbo; possibilidades reais', 'planos e consequências'],
        ['b1m3a2', 'Segunda condicional', 'if + passado, would + verbo; situações imaginárias (If I were you…)', 'sonhos e conselhos'],
        ['b1m3a3', 'Unless, as long as e in case', 'conjunções condicionais e a diferença entre elas', 'combinados e precauções'],
        ['b1m3a4', 'Wish: desejos sobre o presente', 'I wish + passado; I wish I could…', 'desejos e arrependimentos leves']
      ] },
      { id: 'b1m4', titulo: 'Comunicação do dia a dia', aulas: [
        ['b1m4a1', 'Phrasal verbs essenciais (1)', 'get up, find out, look for, give up, turn on/off', 'rotina e problemas'],
        ['b1m4a2', 'Phrasal verbs essenciais (2)', 'pick up, run out of, come back, check in/out, set up', 'viagem e casa'],
        ['b1m4a3', 'Perguntas indiretas e educadas', 'Could you tell me where…? Do you know if…? (ordem da frase muda)', 'pedir informações com educação'],
        ['b1m4a4', 'Concordar, discordar e opinar', 'I agree / I see your point, but… / In my opinion…', 'debates leves do dia a dia']
      ] },
      { id: 'b1m5', titulo: 'Descrever e explicar', aulas: [
        ['b1m5a1', 'Orações relativas', 'who, which, that, where; quando dá para omitir o pronome', 'descrever pessoas, objetos e lugares'],
        ['b1m5a2', 'Adjetivos com -ed e -ing', 'bored x boring, interested x interesting, tired x tiring', 'sentimentos e opiniões'],
        ['b1m5a3', 'Gerúndio ou infinitivo?', 'verbos seguidos de -ing (enjoy, avoid) x to (want, decide); stop / remember / try', 'gostos, planos e hábitos'],
        ['b1m5a4', 'Voz passiva', 'passiva no presente e no passado (is made / was built); by', 'produtos, lugares históricos, notícias']
      ] }
    ]
  },
  {
    nivel: 'B2', nome: 'Intermediário avançado', descricao: 'Para falar com naturalidade sobre quase tudo.',
    modulos: [
      { id: 'b2m1', titulo: 'Narrativas completas', aulas: [
        ['b2m1a1', 'Past perfect', 'had + particípio para algo anterior a outro passado', 'histórias com flashback'],
        ['b2m1a2', 'Past perfect contínuo', 'had been + -ing para duração antes de um ponto no passado', 'explicar causas de situações passadas'],
        ['b2m1a3', 'Tempos narrativos juntos', 'past simple, continuous e perfect na mesma história', 'contar uma história completa'],
        ['b2m1a4', 'Expressões de tempo', 'by the time, as soon as, once, until, meanwhile', 'organizar acontecimentos']
      ] },
      { id: 'b2m2', titulo: 'Condicionais avançadas', aulas: [
        ['b2m2a1', 'Terceira condicional', 'if + past perfect, would have + particípio; arrependimentos', 'decisões do passado'],
        ['b2m2a2', 'Condicionais mistas', 'misturar passado e presente (If I had studied, I would be…)', 'consequências no presente'],
        ['b2m2a3', 'Wish e if only no passado', 'I wish I had… / If only I hadn\'t…', 'arrependimentos'],
        ['b2m2a4', 'I\'d rather e it\'s time', 'I\'d rather + verbo / + sujeito no passado; it\'s (high) time we…', 'preferências e cobranças']
      ] },
      { id: 'b2m3', titulo: 'Relatar o que foi dito', aulas: [
        ['b2m3a1', 'Discurso indireto: afirmações', 'say x tell; mudança de tempos e de referências (here → there)', 'contar conversas'],
        ['b2m3a2', 'Discurso indireto: perguntas e pedidos', 'asked if / whether; told me to…', 'recados e instruções'],
        ['b2m3a3', 'Verbos de relato', 'suggest, admit, deny, promise, refuse, warn e suas estruturas', 'resumir o que alguém disse'],
        ['b2m3a4', 'Have something done', 'causativo have / get something done', 'serviços: cabelo, carro, conserto']
      ] },
      { id: 'b2m4', titulo: 'Opinar com nuance', aulas: [
        ['b2m4a1', 'Dedução com modais', 'must / might / can\'t (have) para deduções no presente e no passado', 'mistérios e suposições'],
        ['b2m4a2', 'Suavizar opiniões', 'hedging: I tend to think, it seems that, arguably, to some extent', 'opinar sem soar rude'],
        ['b2m4a3', 'Conectores de contraste', 'however, although, even though, despite, in spite of, whereas', 'argumentar e comparar'],
        ['b2m4a4', 'Collocations', 'combinações naturais: make a decision, do research, take a risk, heavy rain', 'soar natural']
      ] },
      { id: 'b2m5', titulo: 'Inglês para trabalho e vida social', aulas: [
        ['b2m5a1', 'E-mails formais e informais', 'aberturas, fechamentos e frases úteis de cada registro', 'e-mails do dia a dia'],
        ['b2m5a2', 'Reuniões e videochamadas', 'interromper, pedir esclarecimento, resumir (Just to clarify…)', 'reuniões'],
        ['b2m5a3', 'Small talk com naturalidade', 'manter a conversa: follow-up questions, reações (That sounds great!)', 'eventos, viagens, networking'],
        ['b2m5a4', 'Expressões idiomáticas comuns', 'idioms do dia a dia: break the ice, piece of cake, under the weather', 'conversas informais']
      ] }
    ]
  },
  {
    nivel: 'C1', nome: 'Avançado', descricao: 'Para dominar estilo, precisão e nuances.',
    modulos: [
      { id: 'c1m1', titulo: 'Estilo e ênfase', aulas: [
        ['c1m1a1', 'Inversão para ênfase', 'Never have I…, Not only… but also, Hardly had… when', 'textos formais e discursos'],
        ['c1m1a2', 'Cleft sentences', 'What I need is…, It was Ana who…', 'dar ênfase na fala'],
        ['c1m1a3', 'Passiva avançada', 'It is said that…, He is believed to…, passiva com modais', 'notícias e textos formais'],
        ['c1m1a4', 'Elipse e substituição', 'so / not / do so / one(s) para evitar repetição', 'fala natural e concisa']
      ] },
      { id: 'c1m2', titulo: 'Precisão gramatical', aulas: [
        ['c1m2a1', 'Futuro perfeito e contínuo', 'will have done / will be doing', 'prazos e projeções'],
        ['c1m2a2', 'Nuances dos modais', 'needn\'t have x didn\'t need to; could have; may well', 'falar de possibilidades com precisão'],
        ['c1m2a3', 'Subjuntivo e formas formais', 'I suggest that he be…, were it not for…, should you need…', 'linguagem formal'],
        ['c1m2a4', 'Orações com particípio', 'Having finished…, Walking home, I…; orações reduzidas', 'escrita elegante']
      ] },
      { id: 'c1m3', titulo: 'Vocabulário avançado', aulas: [
        ['c1m3a1', 'Idioms avançados', 'expressões idiomáticas menos óbvias e seu uso', 'conversas e séries'],
        ['c1m3a2', 'Phrasal verbs avançados', 'phrasal verbs com vários sentidos (come up with, put off, bring about)', 'trabalho e discussão'],
        ['c1m3a3', 'Collocations formais', 'collocations acadêmicas e profissionais', 'relatórios e apresentações'],
        ['c1m3a4', 'Formação de palavras', 'prefixos e sufixos (un-, mis-, -ness, -ity, -ify)', 'ampliar vocabulário']
      ] },
      { id: 'c1m4', titulo: 'Comunicação avançada', aulas: [
        ['c1m4a1', 'Marcadores de discurso', 'that said, on the other hand, to put it simply, as a matter of fact', 'organizar ideias ao falar'],
        ['c1m4a2', 'Argumentar e persuadir', 'estruturas para defender um ponto e rebater objeções', 'debates e negociações'],
        ['c1m4a3', 'Registro formal e informal', 'ajustar vocabulário e estrutura ao contexto', 'situações diversas'],
        ['c1m4a4', 'Fala conectada e entonação', 'linking, sons que somem (weak forms), entonação de perguntas', 'pronúncia natural']
      ] }
    ]
  }
];
