/* Nível A1 — aulas escritas pela equipe. Vêm dentro do app e funcionam sem internet.
   Formato: slides (título, explicação lida em voz alta, exemplos, dica, grade opcional) e exercícios.
   Cada item de grade: [texto em inglês, pronúncia aproximada, texto que a voz lê (opcional)]. */
(function () {
  function S(titulo, explicacao, exemplos, dica, grade) {
    return { titulo: titulo, explicacao: explicacao, exemplos: (exemplos || []).map(function (e) { return { en: e[0], pt: e[1] || '' }; }), dica: dica || '', grade: grade || null };
  }
  function G(itens, colunas) { return { itens: itens, colunas: colunas || 4 }; }
  // exercícios
  function E(enunciado, opcoes, correta, explicacao) { return { tipo: 'escolha', enunciado: enunciado, frase: '', opcoes: opcoes, correta: correta, explicacao: explicacao || '' }; }
  function C(frase, opcoes, correta, explicacao, enunciado) { return { tipo: 'completar', enunciado: enunciado || 'Complete a frase', frase: frase, opcoes: opcoes, correta: correta, explicacao: explicacao || '' }; }
  function U(frase, opcoes, correta, explicacao, enunciado) { return { tipo: 'ouvir', enunciado: enunciado || 'O que você ouviu?', frase: frase, opcoes: opcoes, correta: correta, explicacao: explicacao || '' }; }
  function O(frase, traducao, explicacao) { return { tipo: 'ordenar', enunciado: 'Monte a frase: ' + traducao, frase: frase, opcoes: [], correta: 0, explicacao: explicacao || '' }; }
  function F(frase, traducao) { return { tipo: 'falar', enunciado: 'Fale em inglês: ' + traducao, frase: frase, opcoes: [], correta: 0, explicacao: '' }; }

  var A = {};

  /* ===================== MÓDULO 1 — Primeiros passos ===================== */

  A.a1m1a1 = { slides: [
    S('O alfabeto em inglês', 'Nesta aula você vai conhecer as 26 letras do alfabeto em inglês e aprender a soletrar o seu nome. Isso é muito útil para dizer seu nome no hotel, no aeroporto ou ao telefone. As letras são as mesmas do português, mas o nome de cada uma é diferente.',
      [['A, B, C', 'as três primeiras letras']], 'Ouça cada letra e repita em voz alta. Repetir é o que fixa.'),
    S('Letras de A até M', 'Aqui estão as primeiras treze letras. Embaixo de cada uma está um jeito aproximado de pronunciar, escrito como se fala em português. Toque em cada letra para ouvir.',
      [], 'Atenção: a letra H em inglês se diz eitch, e não agá.',
      G([['A', 'ei'], ['B', 'bi'], ['C', 'si'], ['D', 'di'], ['E', 'i'], ['F', 'éf'], ['G', 'dji'], ['H', 'eitch'], ['I', 'ai'], ['J', 'djei'], ['K', 'kei'], ['L', 'él'], ['M', 'ém']])),
    S('Letras de N até Z', 'Agora as outras treze letras. A letra W tem o nome mais comprido: dâbliu, que quer dizer U duplo. A letra Z se diz zi nos Estados Unidos e zéd na Inglaterra.',
      [], 'Y se diz uai, como na palavra why, que quer dizer por quê.',
      G([['N', 'én'], ['O', 'ou'], ['P', 'pi'], ['Q', 'kiu'], ['R', 'ar'], ['S', 'és'], ['T', 'ti'], ['U', 'iu'], ['V', 'vi'], ['W', 'dâbliu'], ['X', 'éks'], ['Y', 'uai'], ['Z', 'zi']])),
    S('As letras que mais confundem', 'Brasileiros costumam trocar algumas letras. Em inglês, a letra A se diz ei, a letra E se diz i e a letra I se diz ai. Também confundimos G e J: G se diz dji e J se diz djei.',
      [['A, E, I', 'ei, i, ai'], ['G, J', 'dji, djei']], 'Um macete: E se diz i, como em email. I se diz ai, como em iPhone.',
      G([['A', 'ei'], ['E', 'i'], ['I', 'ai'], ['G', 'dji'], ['J', 'djei'], ['R', 'ar']], 3)),
    S('Soletrando o seu nome', 'Para pedir que alguém soletre, a pergunta é: how do you spell your name? A resposta é dizer as letras, uma por uma. Se o nome tiver duas letras iguais seguidas, os nativos costumam dizer double, que quer dizer dupla.',
      [['How do you spell your name?', 'Como se soletra o seu nome?'], ['A, N, A. Ana.', 'A, N, A. Ana.'], ['Double S.', 'Dois esses.'], ['Can you spell that, please?', 'Você pode soletrar, por favor?']], 'Em Vanessa, você pode dizer: V, A, N, E, double S, A.'),
    S('Três sons que não existem em português', 'O TH tem um som novo: coloque a ponta da língua entre os dentes e sopre, como em think e thanks. O H no começo das palavras é um ar saindo da garganta, como um R carioca bem suave, em house e hello. E o R em inglês não vibra: a língua fica solta, sem tocar no céu da boca, como em red.',
      [['Thank you.', 'Obrigado.'], ['Hello! Happy birthday!', 'Olá! Feliz aniversário!'], ['Red, right, really.', 'Vermelho, certo, realmente.']], 'Não fale fank you nem tank you. Língua entre os dentes: thank you.'),
    S('Resumo', 'Você conheceu as 26 letras, viu as que mais confundem, aprendeu a pedir e a fazer a soletração e conheceu três sons novos. Antes de continuar, tente soletrar o seu nome em voz alta.',
      [['How do you spell your name?', 'Como se soletra o seu nome?'], ['My name is Ana. A, N, A.', 'Meu nome é Ana. A, N, A.']])
  ], exercicios: [
    E('Como se diz a letra E em inglês?', ['i', 'é', 'ei', 'ai'], 0, 'Em inglês, E se diz i. A letra que se diz ei é o A.'),
    E('Qual letra se diz “ai”?', ['I', 'E', 'A', 'Y'], 0, 'I se diz ai. Y se diz uai.'),
    U('G', ['G', 'J', 'Z', 'E'], 0, 'Você ouviu G, que se diz dji. J se diz djei.', 'Qual letra você ouviu?'),
    C('How do you ___ your name?', ['spell', 'speak', 'say', 'write'], 0, 'Spell quer dizer soletrar: how do you spell your name?'),
    C('In “Vanessa”, there is a ___ S.', ['double', 'two', 'second', 'big'], 0, 'Para duas letras iguais seguidas, dizemos double: double S.'),
    O('How do you spell your name?', 'Como se soletra o seu nome?', 'Em perguntas assim, o do vem antes de you.'),
    O('Can you spell that, please?', 'Você pode soletrar isso, por favor?'),
    F('Thank you.', 'Obrigado.')
  ] };

  A.a1m1a2 = { slides: [
    S('Cumprimentos', 'Nesta aula você vai aprender a cumprimentar, se apresentar e se despedir. São as frases que você mais vai usar numa viagem. Vamos começar pelas formas de dizer olá.',
      [['Hello!', 'Olá!'], ['Hi!', 'Oi!'], ['Hey!', 'E aí! (bem informal)']], 'Hi é o mais comum no dia a dia. Hello serve para qualquer situação.'),
    S('Bom dia, boa tarde, boa noite', 'Good morning é bom dia, usado até o meio-dia. Good afternoon é boa tarde. Good evening é boa noite quando você chega em algum lugar. Já good night só se usa para se despedir ou na hora de dormir.',
      [['Good morning!', 'Bom dia!'], ['Good afternoon!', 'Boa tarde!'], ['Good evening!', 'Boa noite! (ao chegar)'], ['Good night!', 'Boa noite! (ao sair ou dormir)']], 'Chegou num restaurante à noite? Diga good evening, e não good night.'),
    S('Apresentando-se', 'Para dizer seu nome, use my name is ou a forma curta I am, que na fala vira I’m. Depois que a pessoa se apresenta, é educado dizer nice to meet you, que quer dizer prazer em conhecer você.',
      [['My name is Andressa.', 'Meu nome é Andressa.'], ['I’m Andressa.', 'Eu sou a Andressa.'], ['Nice to meet you.', 'Prazer em conhecer você.'], ['Nice to meet you too.', 'O prazer é meu também.']], 'Para responder, basta dizer nice to meet you too.'),
    S('Como vai?', 'A pergunta how are you quer dizer como vai você. As respostas mais comuns são I’m fine, I’m good ou I’m great. É educado devolver a pergunta com and you.',
      [['How are you?', 'Como vai você?'], ['I’m fine, thanks. And you?', 'Estou bem, obrigada. E você?'], ['I’m good!', 'Estou bem!'], ['Not bad.', 'Nada mal.']], 'Nos Estados Unidos, how are you muitas vezes é só um oi. Responda curto e simpático.'),
    S('Despedidas', 'Para se despedir, use goodbye ou o mais informal bye. See you later quer dizer até mais tarde, e see you tomorrow é até amanhã. Have a nice day é tenha um bom dia.',
      [['Goodbye!', 'Tchau! (mais formal)'], ['Bye!', 'Tchau!'], ['See you later!', 'Até mais!'], ['See you tomorrow!', 'Até amanhã!'], ['Have a nice day!', 'Tenha um bom dia!']]),
    S('Resumo', 'Agora você sabe cumprimentar de acordo com a hora do dia, se apresentar, perguntar como a pessoa está e se despedir. Veja um diálogo completo.',
      [['Hi! I’m Kate. What’s your name?', 'Oi! Sou a Kate. Qual é o seu nome?'], ['My name is Ana. Nice to meet you.', 'Meu nome é Ana. Prazer.'], ['Nice to meet you too!', 'O prazer é meu!']])
  ], exercicios: [
    E('Você chega a um restaurante às 20h. O que diz?', ['Good evening!', 'Good night!', 'Good morning!', 'Goodbye!'], 0, 'Good evening é para chegar à noite. Good night é para sair ou dormir.'),
    E('Alguém diz “Nice to meet you”. O que você responde?', ['Nice to meet you too.', 'I’m fine.', 'Good night.', 'See you.'], 0, 'O prazer é meu também: nice to meet you too.'),
    C('How ___ you?', ['are', 'is', 'am', 'do'], 0, 'Com you, usamos are: how are you?'),
    C('See you ___!', ['later', 'after', 'soon day', 'night'], 0, 'See you later: até mais tarde.'),
    U('Good afternoon!', ['Good afternoon!', 'Good morning!', 'Good evening!', 'Good night!'], 0, 'Afternoon é a tarde.'),
    O('My name is Ana.', 'Meu nome é Ana.'),
    O('I’m fine, thanks. And you?', 'Estou bem, obrigada. E você?'),
    F('Nice to meet you.', 'Prazer em conhecer você.')
  ] };

  A.a1m1a3 = { slides: [
    S('O verbo to be', 'O verbo to be é o mais importante do inglês. Ele quer dizer ser e também estar. Com ele você diz quem é, como está, de onde é e muito mais.',
      [['I am happy.', 'Eu estou feliz.'], ['I am a teacher.', 'Eu sou professora.']], 'Em inglês, ser e estar são o mesmo verbo.'),
    S('Os pronomes pessoais', 'Antes do verbo vem sempre o sujeito. I é eu e se escreve sempre com letra maiúscula. You é você e também vocês. He é ele, she é ela, it é para coisas e animais, we é nós e they é eles ou elas.',
      [], 'Em inglês, o sujeito nunca some. Não dá para dizer só am happy: é I am happy.',
      G([['I', 'eu'], ['you', 'você, vocês'], ['he', 'ele'], ['she', 'ela'], ['it', 'coisa, animal'], ['we', 'nós'], ['they', 'eles, elas']], 3)),
    S('Am, is, are', 'O verbo to be muda conforme o sujeito. Com I usamos am. Com he, she e it usamos is. Com you, we e they usamos are.',
      [['I am tired.', 'Eu estou cansada.'], ['She is busy.', 'Ela está ocupada.'], ['It is cold.', 'Está frio.'], ['We are friends.', 'Nós somos amigos.'], ['They are hungry.', 'Eles estão com fome.']], 'Macete: I am, he she it is, o resto are.'),
    S('As contrações', 'Na fala, quase sempre juntamos o sujeito com o verbo. I am vira I’m, you are vira you’re, he is vira he’s, she is vira she’s, it is vira it’s, we are vira we’re e they are vira they’re.',
      [['I’m happy.', 'Estou feliz.'], ['You’re right.', 'Você está certa.'], ['He’s my brother.', 'Ele é meu irmão.'], ['It’s late.', 'Está tarde.'], ['They’re here.', 'Eles estão aqui.']], 'Usar as contrações deixa seu inglês muito mais natural.'),
    S('Adjetivos para usar com to be', 'Com o verbo to be você descreve como as pessoas estão. Happy é feliz, tired é cansado, busy é ocupado, hungry é com fome, thirsty é com sede, cold é com frio e hot é com calor.',
      [['I’m hungry.', 'Estou com fome.'], ['She’s thirsty.', 'Ela está com sede.'], ['We’re cold.', 'Estamos com frio.']], 'Em português dizemos estou com fome. Em inglês é estou faminto: I’m hungry. Nada de I have hunger.'),
    S('Resumo', 'Você aprendeu os pronomes, as formas am, is e are e as contrações. Lembre: I am, he she it is, you we they are.',
      [['I’m tired and hungry.', 'Estou cansada e com fome.'], ['My friends are happy.', 'Meus amigos estão felizes.']])
  ], exercicios: [
    E('Qual é a forma certa?', ['She is happy.', 'She are happy.', 'She am happy.', 'She be happy.'], 0, 'Com she, usamos is.'),
    E('Como se diz “Estou com fome”?', ['I’m hungry.', 'I have hunger.', 'I am hunger.', 'I’m thirsty.'], 0, 'I’m hungry. Thirsty é com sede.'),
    C('We ___ friends.', ['are', 'is', 'am', 'be'], 0, 'Com we, usamos are.'),
    C('___ late. Let’s go!', ['It’s', 'Its', 'It', 'Is'], 0, 'It’s é a contração de it is.'),
    U('They’re tired.', ['They’re tired.', 'They’re tried.', 'There tired.', 'They tired.'], 0, 'They’re é a contração de they are.'),
    O('I am a teacher.', 'Eu sou professora.'),
    O('She is very busy today.', 'Ela está muito ocupada hoje.'),
    F('I’m happy.', 'Estou feliz.')
  ] };

  var NUM1 = [['0', 'zero'], ['1', 'one'], ['2', 'two'], ['3', 'three'], ['4', 'four'], ['5', 'five'], ['6', 'six'], ['7', 'seven'], ['8', 'eight'], ['9', 'nine'], ['10', 'ten'], ['11', 'eleven'], ['12', 'twelve']];
  A.a1m1a4 = { slides: [
    S('Números de 0 a 12', 'Nesta aula você vai aprender a contar de 0 a 100 e a dizer sua idade. Comece pelos números de zero a doze, que têm nomes próprios. Toque em cada um para ouvir.',
      [], 'Para telefone, o zero muitas vezes é dito como a letra O: ou.',
      G(NUM1.map(function (n) { return [n[0], n[1], n[1]]; }), 4)),
    S('De 13 a 19', 'De treze a dezenove, os números terminam em teen. Thirteen, fourteen, fifteen, sixteen, seventeen, eighteen e nineteen. Repare que a força da voz fica no final: thirTEEN.',
      [], 'É por isso que adolescente em inglês é teenager.',
      G([['13', 'thirteen'], ['14', 'fourteen'], ['15', 'fifteen'], ['16', 'sixteen'], ['17', 'seventeen'], ['18', 'eighteen'], ['19', 'nineteen']].map(function (n) { return [n[0], n[1], n[1]]; }), 4)),
    S('As dezenas', 'As dezenas terminam em ty: twenty, thirty, forty, fifty, sixty, seventy, eighty e ninety. Aqui a força da voz fica no começo: THIRty. Essa diferença ajuda a não confundir thirteen com thirty.',
      [['thirteen, thirty', '13, 30'], ['fifteen, fifty', '15, 50']], 'Atenção: forty, quarenta, se escreve sem u.',
      G([['20', 'twenty'], ['30', 'thirty'], ['40', 'forty'], ['50', 'fifty'], ['60', 'sixty'], ['70', 'seventy'], ['80', 'eighty'], ['90', 'ninety'], ['100', 'one hundred']].map(function (n) { return [n[0], n[1], n[1]]; }), 3)),
    S('Juntando dezena e unidade', 'Para os números do meio, diga a dezena e depois a unidade, sem o e do português. Vinte e um é twenty one. Trinta e cinco é thirty five. Na escrita, usamos um hífen: twenty-one.',
      [['21, twenty-one', 'vinte e um'], ['35, thirty-five', 'trinta e cinco'], ['48, forty-eight', 'quarenta e oito'], ['99, ninety-nine', 'noventa e nove']]),
    S('Dizendo a idade', 'Para perguntar a idade, diga how old are you. Na resposta, use o verbo to be, e não o verbo ter. Em inglês dizemos eu sou trinta: I’m thirty. Também dá para dizer I’m thirty years old.',
      [['How old are you?', 'Quantos anos você tem?'], ['I’m thirty-two.', 'Tenho trinta e dois anos.'], ['She’s five years old.', 'Ela tem cinco anos.']], 'Nunca diga I have thirty years. É o erro mais comum de brasileiros.'),
    S('Números de telefone', 'Para telefone, dizemos os números um por um. A pergunta é what’s your phone number. Lembre que o zero pode ser zero ou ou.',
      [['What’s your phone number?', 'Qual é o seu telefone?'], ['It’s 9 8 7 6 5 4 3 2 1.', 'É 987654321.']]),
    S('Resumo', 'Você aprendeu os números de 0 a 100, a diferença entre teen e ty, a dizer a idade com o verbo to be e a falar um telefone.',
      [['How old are you? I’m twenty-five.', 'Quantos anos você tem? Tenho vinte e cinco.']])
  ], exercicios: [
    E('Como se diz “Tenho 30 anos”?', ['I’m thirty.', 'I have thirty years.', 'I have thirty.', 'I’m thirteen.'], 0, 'Idade em inglês usa o verbo to be: I’m thirty.'),
    E('Qual número é “forty-five”?', ['45', '54', '14', '40'], 0, 'Forty é 40 e five é 5.'),
    U('fifteen', ['15', '50', '5', '16'], 0, 'Fifteen termina em teen: 15. Fifty seria 50.', 'Qual número você ouviu?'),
    U('eighty', ['80', '18', '8', '88'], 0, 'Eighty termina em ty: 80.', 'Qual número você ouviu?'),
    C('How ___ are you?', ['old', 'many', 'age', 'years'], 0, 'How old are you: quantos anos você tem.'),
    C('She ___ six years old.', ['is', 'has', 'are', 'have'], 0, 'Idade usa o verbo to be: she is six.'),
    O('How old are you?', 'Quantos anos você tem?'),
    F('I’m thirty-two years old.', 'Tenho trinta e dois anos.')
  ] };

  /* ===================== MÓDULO 2 — Eu e minha vida ===================== */

  A.a1m2a1 = { slides: [
    S('De onde você é?', 'Nesta aula você vai dizer de onde é e falar de países, nacionalidades e idiomas. A pergunta é where are you from. A resposta é I’m from e o nome do país.',
      [['Where are you from?', 'De onde você é?'], ['I’m from Brazil.', 'Sou do Brasil.'], ['I’m from São Paulo.', 'Sou de São Paulo.']], 'Não esqueça o from no final da pergunta.'),
    S('País e nacionalidade', 'O país é o lugar, e a nacionalidade é a pessoa. Brazil é Brasil, e Brazilian é brasileiro. Em inglês, países, nacionalidades e idiomas sempre começam com letra maiúscula.',
      [['I’m from Brazil. I’m Brazilian.', 'Sou do Brasil. Sou brasileira.'], ['He’s from Japan. He’s Japanese.', 'Ele é do Japão. É japonês.']], 'Brazil se escreve com Z em inglês.',
      G([['Brazil', 'Brazilian'], ['the USA', 'American'], ['England', 'English'], ['Canada', 'Canadian'], ['Mexico', 'Mexican'], ['Argentina', 'Argentinian'], ['Portugal', 'Portuguese'], ['Spain', 'Spanish'], ['France', 'French'], ['Italy', 'Italian'], ['Germany', 'German'], ['Japan', 'Japanese']], 3)),
    S('Os idiomas', 'Muitas vezes o idioma tem o mesmo nome da nacionalidade. Mas no Brasil falamos português, que é Portuguese. Para perguntar que idiomas alguém fala, use what languages do you speak.',
      [['I speak Portuguese and a little English.', 'Falo português e um pouco de inglês.'], ['Do you speak Spanish?', 'Você fala espanhol?'], ['What languages do you speak?', 'Que idiomas você fala?']], 'A little quer dizer um pouco. Muito útil no começo!'),
    S('Falando de outras pessoas', 'Para perguntar de onde é outra pessoa, troque o are por is: where is she from. Lembre que ele e ela usam is, e eles usam are.',
      [['Where is she from?', 'De onde ela é?'], ['She’s from Canada.', 'Ela é do Canadá.'], ['They’re from Italy. They’re Italian.', 'Eles são da Itália. São italianos.']]),
    S('Resumo', 'Você aprendeu a perguntar e dizer de onde é, a diferença entre país e nacionalidade e os idiomas.',
      [['Hi! I’m Ana. I’m from Brazil. I speak Portuguese and English.', 'Oi! Sou a Ana. Sou do Brasil. Falo português e inglês.']])
  ], exercicios: [
    E('“Sou brasileira” em inglês é:', ['I’m Brazilian.', 'I’m Brazil.', 'I’m from Brazilian.', 'I’m a Brazil.'], 0, 'Nacionalidade: Brazilian, com letra maiúscula.'),
    E('Qual é a nacionalidade de quem é do Japão?', ['Japanese', 'Japan', 'Japanish', 'Japonese'], 0, 'Japan é o país; Japanese é a nacionalidade e o idioma.'),
    C('Where are you ___?', ['from', 'of', 'in', 'to'], 0, 'Where are you from: de onde você é.'),
    C('Where ___ she from?', ['is', 'are', 'am', 'do'], 0, 'Com she, usamos is.'),
    U('I speak a little English.', ['I speak a little English.', 'I speak little English.', 'I spoke a little English.', 'I speak English a lot.'], 0, 'A little: um pouco.'),
    O('I’m from Brazil.', 'Sou do Brasil.'),
    O('Do you speak Spanish?', 'Você fala espanhol?'),
    F('Where are you from?', 'De onde você é?')
  ] };

  A.a1m2a2 = { slides: [
    S('Falando do trabalho', 'Nesta aula você vai falar sobre profissões. Para perguntar a profissão de alguém, a forma mais natural é what do you do. A resposta é I’m a ou I’m an, mais a profissão.',
      [['What do you do?', 'O que você faz? (Qual é sua profissão?)'], ['I’m a vet.', 'Sou veterinária.'], ['I’m a teacher.', 'Sou professora.']], 'What do you do é a pergunta mais comum sobre trabalho.'),
    S('O artigo a ou an', 'Em inglês, a profissão sempre leva um artigo: a ou an, que querem dizer um ou uma. Usamos an antes de som de vogal, e a antes de som de consoante. Por isso dizemos a doctor, mas an engineer.',
      [['a doctor', 'um médico, uma médica'], ['a nurse', 'um enfermeiro'], ['an engineer', 'um engenheiro'], ['an architect', 'um arquiteto']], 'Em português dizemos sou médica. Em inglês precisa do artigo: I’m a doctor.'),
    S('Profissões comuns', 'Veja algumas profissões. Toque para ouvir a pronúncia de cada uma.',
      [], 'Muitas profissões servem para homens e mulheres sem mudar a palavra.',
      G([['doctor', 'médico'], ['vet', 'veterinário'], ['nurse', 'enfermeiro'], ['teacher', 'professor'], ['lawyer', 'advogado'], ['engineer', 'engenheiro'], ['student', 'estudante'], ['trader', 'trader'], ['cook', 'cozinheiro'], ['driver', 'motorista'], ['salesperson', 'vendedor'], ['dentist', 'dentista']], 3)),
    S('Onde você trabalha', 'Para dizer onde trabalha, use I work at ou I work in. At é para um lugar específico, como uma empresa ou um hospital. In é para áreas e cidades.',
      [['I work at a hospital.', 'Trabalho num hospital.'], ['I work at a bank.', 'Trabalho num banco.'], ['I work in São Paulo.', 'Trabalho em São Paulo.'], ['I work from home.', 'Trabalho de casa.']]),
    S('Resumo', 'Você aprendeu a perguntar a profissão, a usar a ou an e a dizer onde trabalha.',
      [['What do you do?', 'O que você faz?'], ['I’m a vet. I work at a vet hospital.', 'Sou veterinária. Trabalho num hospital veterinário.']])
  ], exercicios: [
    E('Qual está certo?', ['I’m an engineer.', 'I’m a engineer.', 'I’m engineer.', 'I an engineer.'], 0, 'Engineer começa com som de vogal: an engineer.'),
    E('Qual é a pergunta mais natural sobre profissão?', ['What do you do?', 'What is your work do?', 'What you do?', 'What are you do?'], 0, 'What do you do?'),
    C('She’s ___ doctor.', ['a', 'an', 'the', '—'], 0, 'Doctor começa com som de consoante: a doctor.'),
    C('I work ___ a hospital.', ['at', 'on', 'of', 'to'], 0, 'Para um lugar específico, usamos at.'),
    U('I’m a nurse.', ['I’m a nurse.', 'I’m a nose.', 'I’m an nurse.', 'I’m in nurse.'], 0, 'Nurse: enfermeiro ou enfermeira.'),
    O('What do you do?', 'O que você faz?'),
    O('I work from home.', 'Trabalho de casa.'),
    F('I’m a vet.', 'Sou veterinária.')
  ] };

  A.a1m2a3 = { slides: [
    S('A família', 'Nesta aula você vai falar da sua família e aprender as palavras que indicam de quem é alguma coisa. Primeiro, os membros da família. Toque para ouvir.',
      [], 'Parents quer dizer pais, e não parentes. Parentes em inglês é relatives.',
      G([['mother', 'mãe'], ['father', 'pai'], ['parents', 'pais'], ['sister', 'irmã'], ['brother', 'irmão'], ['husband', 'marido'], ['wife', 'esposa'], ['son', 'filho'], ['daughter', 'filha'], ['children', 'filhos'], ['grandmother', 'avó'], ['grandfather', 'avô']], 3)),
    S('Meu, seu, dele, dela', 'Para dizer de quem é algo, usamos os possessivos. My é meu ou minha. Your é seu ou sua. His é dele. Her é dela. Our é nosso. Their é deles. Eles não mudam para feminino nem para plural.',
      [['my husband', 'meu marido'], ['your sister', 'sua irmã'], ['his wife', 'a esposa dele'], ['her brother', 'o irmão dela'], ['our children', 'nossos filhos'], ['their dog', 'o cachorro deles']], 'My serve para meu, minha, meus e minhas.'),
    S('His ou her?', 'His e her dependem de quem é o dono, e não da coisa. A mãe do Pedro é his mother. O pai da Ana é her father.',
      [['Pedro and his mother.', 'Pedro e a mãe dele.'], ['Ana and her father.', 'Ana e o pai dela.']], 'Brasileiros costumam trocar. Pense: dono homem, his. Dona mulher, her.'),
    S('O apóstrofo com S', 'Para dizer que algo é de uma pessoa pelo nome, coloque apóstrofo e S depois do nome. O irmão da Ana é Ana’s brother. O carro do Iago é Iago’s car. A ordem é a inversa do português.',
      [['Ana’s brother', 'o irmão da Ana'], ['Iago’s car', 'o carro do Iago'], ['my mother’s name', 'o nome da minha mãe']], 'Primeiro o dono, depois a coisa.'),
    S('Resumo', 'Você aprendeu os membros da família, os possessivos my, your, his, her, our e their e o apóstrofo com S.',
      [['This is my husband. His name is Iago.', 'Este é meu marido. O nome dele é Iago.'], ['My sister’s name is Julia.', 'O nome da minha irmã é Julia.']])
  ], exercicios: [
    E('“O pai dela” em inglês é:', ['her father', 'his father', 'she father', 'hers father'], 0, 'Dona mulher: her.'),
    E('Parents quer dizer:', ['pais', 'parentes', 'primos', 'avós'], 0, 'Parents são pai e mãe. Parentes é relatives.'),
    C('Pedro loves ___ mother.', ['his', 'her', 'he', 'him'], 0, 'O dono é Pedro: his mother.'),
    C('This is ___ car. It’s ours.', ['our', 'we', 'us', 'their'], 0, 'Our: nosso.'),
    U('My daughter is five.', ['My daughter is five.', 'My doctor is five.', 'My daughter is fine.', 'My father is five.'], 0, 'Daughter: filha.'),
    O('This is my husband.', 'Este é meu marido.'),
    O('My sister’s name is Julia.', 'O nome da minha irmã é Julia.'),
    F('Her brother is a doctor.', 'O irmão dela é médico.')
  ] };

  A.a1m2a4 = { slides: [
    S('Perguntas com to be', 'Nesta aula você vai fazer perguntas e frases negativas com o verbo to be. Para perguntar, basta colocar o verbo antes do sujeito. You are tired vira are you tired.',
      [['You are tired.', 'Você está cansada.'], ['Are you tired?', 'Você está cansada?'], ['Is she a doctor?', 'Ela é médica?'], ['Are they from Italy?', 'Eles são da Itália?']], 'Não precisa de nenhuma palavra extra, é só trocar a ordem.'),
    S('Respostas curtas', 'Em inglês, é comum responder só com yes ou no mais o sujeito e o verbo. Yes, I am. No, I’m not. Yes, she is. No, she isn’t. Responder só yes também funciona, mas a resposta curta soa mais natural.',
      [['Are you Brazilian? Yes, I am.', 'Você é brasileira? Sou, sim.'], ['Is he married? No, he isn’t.', 'Ele é casado? Não, não é.'], ['Are they here? Yes, they are.', 'Eles estão aqui? Estão, sim.']], 'Na resposta afirmativa curta não se usa contração: yes, I am, e não yes, I’m.'),
    S('A negativa', 'Para negar, coloque not depois do verbo. I am not, he is not, they are not. Na fala usamos as contrações: I’m not, he isn’t, she isn’t, it isn’t, we aren’t, you aren’t, they aren’t.',
      [['I’m not tired.', 'Não estou cansada.'], ['He isn’t at home.', 'Ele não está em casa.'], ['We aren’t ready.', 'Não estamos prontos.'], ['It isn’t expensive.', 'Não é caro.']], 'I am not vira I’m not. Não existe I amn’t.'),
    S('Perguntas com palavras interrogativas', 'Muitas perguntas começam com uma palavra interrogativa e depois seguem a mesma ordem: verbo e sujeito. What é o quê, where é onde, who é quem, how é como.',
      [['What’s your name?', 'Qual é o seu nome?'], ['Where is the bathroom?', 'Onde fica o banheiro?'], ['Who is she?', 'Quem é ela?'], ['How is your mother?', 'Como está sua mãe?']]),
    S('Resumo', 'Para perguntar, inverta: are you. Para responder curto: yes, I am ou no, I’m not. Para negar, use not: isn’t e aren’t.',
      [['Are you ready? No, I’m not!', 'Você está pronta? Não, não estou!'], ['Where is your husband? He isn’t here.', 'Onde está seu marido? Ele não está aqui.']])
  ], exercicios: [
    E('Qual é a pergunta certa?', ['Is she a doctor?', 'She is a doctor?', 'Is a doctor she?', 'Does she a doctor?'], 0, 'Na pergunta, o verbo vem antes: is she.'),
    E('“Are you married?” Resposta curta negativa:', ['No, I’m not.', 'No, I amn’t.', 'No, I don’t.', 'No, I isn’t.'], 0, 'No, I’m not.'),
    C('He ___ at home now.', ['isn’t', 'aren’t', 'not', 'don’t'], 0, 'Com he, a negativa é isn’t.'),
    C('___ they from Italy?', ['Are', 'Is', 'Do', 'Am'], 0, 'Com they, usamos are.'),
    U('Where is the bathroom?', ['Where is the bathroom?', 'Where is the bedroom?', 'Where are the bathroom?', 'Where is the bus room?'], 0, 'Bathroom: banheiro.'),
    O('Are you ready?', 'Você está pronta?'),
    O('We aren’t ready yet.', 'Ainda não estamos prontos.'),
    F('Yes, I am.', 'Sim, sou. (resposta curta)')
  ] };

  /* ===================== MÓDULO 3 — Coisas e lugares ===================== */

  A.a1m3a1 = { slides: [
    S('Este, esse, aquele', 'Nesta aula você vai apontar para coisas e falar no plural. This é este ou esta, para algo perto de você. That é esse ou aquele, para algo longe.',
      [['This is my phone.', 'Este é o meu celular.'], ['That is my car.', 'Aquele é o meu carro.'], ['What’s this?', 'O que é isto?'], ['What’s that?', 'O que é aquilo?']], 'That is vira that’s na fala.'),
    S('No plural: these e those', 'No plural, this vira these, estes, e that vira those, aqueles. E o verbo muda de is para are.',
      [['These are my keys.', 'Estas são as minhas chaves.'], ['Those are my shoes.', 'Aqueles são os meus sapatos.']], 'Cuidado com a pronúncia: this é curtinho, these é mais longo: dhiiz.',
      G([['this', 'este, perto'], ['that', 'aquele, longe'], ['these', 'estes, perto'], ['those', 'aqueles, longe']], 2)),
    S('Objetos do dia a dia', 'Veja alguns objetos que você usa todo dia. Toque para ouvir.',
      [], 'Glasses no plural quer dizer óculos.',
      G([['phone', 'celular'], ['key', 'chave'], ['wallet', 'carteira'], ['bag', 'bolsa'], ['book', 'livro'], ['pen', 'caneta'], ['glasses', 'óculos'], ['watch', 'relógio'], ['umbrella', 'guarda-chuva'], ['passport', 'passaporte'], ['ticket', 'passagem'], ['charger', 'carregador']], 3)),
    S('Plural regular', 'Na maioria das palavras, o plural é só acrescentar S: key, keys. Palavras que terminam em s, sh, ch ou x ganham ES: bus, buses, watch, watches. Consoante mais Y vira IES: city, cities.',
      [['one book, two books', 'um livro, dois livros'], ['one watch, two watches', 'um relógio, dois relógios'], ['one city, two cities', 'uma cidade, duas cidades']]),
    S('Plurais irregulares', 'Algumas palavras mudam totalmente no plural. Man vira men, woman vira women, child vira children, person vira people, foot vira feet e tooth vira teeth.',
      [['one child, three children', 'uma criança, três crianças'], ['one person, ten people', 'uma pessoa, dez pessoas'], ['one woman, two women', 'uma mulher, duas mulheres']], 'People já é plural: people are, e nunca people is.'),
    S('Resumo', 'This e that para uma coisa, these e those para várias. Plural com S, ES ou IES, e alguns irregulares como people e children.',
      [['These are my children.', 'Estes são os meus filhos.'], ['Is that your bag?', 'Aquela é a sua bolsa?']])
  ], exercicios: [
    E('Você mostra duas chaves na sua mão. O que diz?', ['These are my keys.', 'This are my keys.', 'Those is my keys.', 'These is my keys.'], 0, 'Perto e plural: these are.'),
    E('Qual é o plural de “child”?', ['children', 'childs', 'childrens', 'childes'], 0, 'Child, children.'),
    C('Ten ___ are here.', ['people', 'persons', 'peoples', 'person'], 0, 'O plural natural de person é people.'),
    C('Two ___, please.', ['tickets', 'ticket', 'ticketes', 'tickies'], 0, 'Plural regular: ticket, tickets.'),
    U('Is that your umbrella?', ['Is that your umbrella?', 'Is this your umbrella?', 'Is that your hotel?', 'Are those your umbrellas?'], 0, 'That: aquele, longe.'),
    O('What is this?', 'O que é isto?'),
    O('Those are my shoes.', 'Aqueles são os meus sapatos.'),
    F('This is my passport.', 'Este é o meu passaporte.')
  ] };

  A.a1m3a2 = { slides: [
    S('As cores', 'Nesta aula você vai aprender cores e adjetivos para descrever coisas. Toque em cada cor para ouvir.',
      [], 'Gray é a grafia americana. Na Inglaterra escreve-se grey.',
      G([['red', 'vermelho'], ['blue', 'azul'], ['green', 'verde'], ['yellow', 'amarelo'], ['black', 'preto'], ['white', 'branco'], ['gray', 'cinza'], ['brown', 'marrom'], ['orange', 'laranja'], ['pink', 'rosa'], ['purple', 'roxo'], ['beige', 'bege']], 3)),
    S('O adjetivo vem antes', 'Em inglês, o adjetivo vem antes do substantivo. Carro vermelho é red car. Casa grande é big house. É o contrário do português.',
      [['a red car', 'um carro vermelho'], ['a big house', 'uma casa grande'], ['a black bag', 'uma bolsa preta']], 'Pense primeiro na cor, depois na coisa: blue sky.'),
    S('O adjetivo não vai para o plural', 'O adjetivo nunca ganha S em inglês. Dois carros vermelhos é two red cars, e não two reds cars. Só o substantivo vai para o plural.',
      [['two red cars', 'dois carros vermelhos'], ['beautiful flowers', 'flores bonitas'], ['old books', 'livros velhos']]),
    S('Adjetivos comuns', 'Veja pares de opostos que ajudam a descrever quase tudo. Toque para ouvir.',
      [], 'Com to be, o adjetivo vem depois do verbo: the car is red.',
      G([['big', 'grande'], ['small', 'pequeno'], ['new', 'novo'], ['old', 'velho'], ['cheap', 'barato'], ['expensive', 'caro'], ['beautiful', 'bonito'], ['ugly', 'feio'], ['long', 'comprido'], ['short', 'curto'], ['hot', 'quente'], ['cold', 'frio']], 4)),
    S('Muito: very', 'Para intensificar, use very antes do adjetivo. Very big é muito grande. Very expensive é muito caro.',
      [['The hotel is very nice.', 'O hotel é muito bom.'], ['It’s very cold today.', 'Está muito frio hoje.'], ['This bag is very expensive.', 'Esta bolsa é muito cara.']]),
    S('Resumo', 'A cor ou o adjetivo vem antes da coisa e nunca vai para o plural. Para dizer muito, use very.',
      [['I have a small white dog.', 'Tenho um cachorro branco pequeno.'], ['My car is old, but it’s very good.', 'Meu carro é velho, mas é muito bom.']])
  ], exercicios: [
    E('“Uma bolsa preta” em inglês é:', ['a black bag', 'a bag black', 'a blacks bag', 'black a bag'], 0, 'O adjetivo vem antes: black bag.'),
    E('“Dois carros vermelhos”:', ['two red cars', 'two reds cars', 'two cars red', 'two red car'], 0, 'O adjetivo não vai para o plural.'),
    C('The hotel is ___ expensive.', ['very', 'much', 'many', 'too much'], 0, 'Very antes do adjetivo: very expensive.'),
    C('The opposite of “cheap” is ___.', ['expensive', 'old', 'small', 'short'], 0, 'Cheap é barato; expensive é caro.'),
    U('I want the blue one.', ['I want the blue one.', 'I want the black one.', 'I want the new one.', 'I want the brown one.'], 0, 'Blue: azul.'),
    O('I have a small white dog.', 'Tenho um cachorro branco pequeno.'),
    O('It is very cold today.', 'Está muito frio hoje.'),
    F('The sky is blue.', 'O céu está azul.')
  ] };

  A.a1m3a3 = { slides: [
    S('There is e there are', 'Nesta aula você vai dizer o que existe num lugar. There is quer dizer há ou tem, para uma coisa. There are é para várias coisas. Na fala, there is vira there’s.',
      [['There’s a bed in the room.', 'Tem uma cama no quarto.'], ['There are two chairs.', 'Tem duas cadeiras.']], 'Em português usamos tem. Em inglês, nada de it has: use there is.'),
    S('A casa', 'Veja os cômodos e alguns móveis. Toque para ouvir.',
      [], 'Bathroom é banheiro. Restroom é o banheiro de lugares públicos nos Estados Unidos.',
      G([['kitchen', 'cozinha'], ['bedroom', 'quarto'], ['bathroom', 'banheiro'], ['living room', 'sala'], ['bed', 'cama'], ['table', 'mesa'], ['chair', 'cadeira'], ['sofa', 'sofá'], ['window', 'janela'], ['door', 'porta'], ['shower', 'chuveiro'], ['fridge', 'geladeira']], 3)),
    S('A negativa', 'Para dizer que não tem, use there isn’t para uma coisa e there aren’t para várias. Com várias, costumamos usar any: there aren’t any towels.',
      [['There isn’t a TV in the room.', 'Não tem TV no quarto.'], ['There aren’t any towels.', 'Não tem nenhuma toalha.']]),
    S('Perguntando', 'Para perguntar se tem, inverta: is there e are there. As respostas curtas são yes, there is e no, there isn’t. Isso é ótimo no hotel e na rua.',
      [['Is there a pharmacy near here?', 'Tem uma farmácia aqui perto?'], ['Yes, there is.', 'Tem, sim.'], ['Are there any restaurants nearby?', 'Tem restaurantes por perto?'], ['Is there Wi-Fi in the room?', 'Tem wi-fi no quarto?']], 'Is there a pharmacy near here é uma frase que salva viagens.'),
    S('Resumo', 'There is para uma coisa, there are para várias. Na negativa, isn’t e aren’t. Na pergunta, is there e are there.',
      [['There are two bedrooms and one bathroom.', 'Tem dois quartos e um banheiro.'], ['Is there a supermarket near here?', 'Tem um supermercado aqui perto?']])
  ], exercicios: [
    E('“Tem duas camas no quarto”:', ['There are two beds in the room.', 'There is two beds in the room.', 'It has two beds in the room.', 'Have two beds in the room.'], 0, 'Várias coisas: there are.'),
    E('Como perguntar se tem uma farmácia por perto?', ['Is there a pharmacy near here?', 'Has a pharmacy near here?', 'There is a pharmacy near here?', 'Are there a pharmacy near here?'], 0, 'Pergunta com uma coisa: is there.'),
    C('There ___ any towels in the bathroom.', ['aren’t', 'isn’t', 'not', 'don’t'], 0, 'Várias coisas na negativa: aren’t.'),
    C('___ there Wi-Fi in the room?', ['Is', 'Are', 'Has', 'Do'], 0, 'Wi-Fi é uma coisa só: is there.'),
    U('There’s a sofa in the living room.', ['There’s a sofa in the living room.', 'There’s a sofa in the bedroom.', 'There are sofas in the living room.', 'There’s no sofa in the living room.'], 0, 'Living room: sala.'),
    O('Is there a supermarket near here?', 'Tem um supermercado aqui perto?'),
    O('There are two chairs in the kitchen.', 'Tem duas cadeiras na cozinha.'),
    F('Is there a pharmacy near here?', 'Tem uma farmácia aqui perto?')
  ] };

  A.a1m3a4 = { slides: [
    S('Onde está?', 'Nesta aula você vai dizer onde as coisas estão, usando preposições de lugar. A pergunta é where is, ou where are no plural.',
      [['Where are my keys?', 'Onde estão minhas chaves?'], ['Where is the hotel?', 'Onde fica o hotel?']]),
    S('In, on e under', 'In é dentro. On é em cima, encostado na superfície. Under é embaixo.',
      [['The keys are in my bag.', 'As chaves estão na minha bolsa.'], ['The phone is on the table.', 'O celular está em cima da mesa.'], ['The cat is under the bed.', 'O gato está embaixo da cama.']], 'Em português, em serve para dentro e em cima. Em inglês, escolha in ou on.',
      G([['in', 'dentro'], ['on', 'em cima'], ['under', 'embaixo']], 3)),
    S('Ao lado, entre, atrás, na frente', 'Next to é ao lado de. Between é entre duas coisas. Behind é atrás de. In front of é na frente de.',
      [['The bank is next to the hotel.', 'O banco fica ao lado do hotel.'], ['The pharmacy is between the bank and the café.', 'A farmácia fica entre o banco e o café.'], ['The car is behind the house.', 'O carro está atrás da casa.'], ['I’m in front of the museum.', 'Estou na frente do museu.']], '',
      G([['next to', 'ao lado de'], ['between', 'entre'], ['behind', 'atrás de'], ['in front of', 'na frente de']], 2)),
    S('Lugares da cidade', 'Veja lugares que você vai procurar numa viagem. Toque para ouvir.',
      [], 'Para chamar alguém na rua, comece com excuse me.',
      G([['bank', 'banco'], ['pharmacy', 'farmácia'], ['supermarket', 'supermercado'], ['bus stop', 'ponto de ônibus'], ['station', 'estação'], ['museum', 'museu'], ['park', 'parque'], ['hospital', 'hospital'], ['restaurant', 'restaurante']], 3)),
    S('Resumo', 'In é dentro, on é em cima, under é embaixo, next to é ao lado, between é entre, behind é atrás e in front of é na frente.',
      [['Excuse me, where is the bus stop?', 'Com licença, onde fica o ponto de ônibus?'], ['It’s in front of the bank.', 'Fica na frente do banco.']])
  ], exercicios: [
    E('O celular está em cima da mesa:', ['The phone is on the table.', 'The phone is in the table.', 'The phone is under the table.', 'The phone is at the table.'], 0, 'Em cima, encostado: on.'),
    E('“Behind” quer dizer:', ['atrás de', 'na frente de', 'ao lado de', 'entre'], 0, 'Behind: atrás.'),
    C('The keys are ___ my bag.', ['in', 'on', 'under', 'between'], 0, 'Dentro: in.'),
    C('The bank is next ___ the hotel.', ['to', 'of', 'at', 'from'], 0, 'Next to: ao lado de.'),
    U('The cat is under the bed.', ['The cat is under the bed.', 'The cat is on the bed.', 'The cat is in the bed.', 'The cat is behind the bed.'], 0, 'Under: embaixo.'),
    O('Excuse me, where is the bus stop?', 'Com licença, onde fica o ponto de ônibus?'),
    O('It’s in front of the bank.', 'Fica na frente do banco.'),
    F('Where are my keys?', 'Onde estão minhas chaves?')
  ] };

  /* ===================== MÓDULO 4 — Rotina ===================== */

  A.a1m4a1 = { slides: [
    S('O presente simples', 'Nesta aula você vai falar da sua rotina com o presente simples. Ele serve para hábitos, coisas que você faz sempre. Com I, you, we e they, o verbo fica na forma básica, sem mudar nada.',
      [['I work every day.', 'Eu trabalho todo dia.'], ['We live in São Paulo.', 'Nós moramos em São Paulo.'], ['They drink coffee.', 'Eles bebem café.']]),
    S('Verbos da rotina', 'Veja os verbos mais usados para contar o seu dia. Toque para ouvir.',
      [], 'Have breakfast, lunch e dinner: em inglês, refeições usam o verbo have.',
      G([['wake up', 'acordar'], ['get up', 'levantar'], ['take a shower', 'tomar banho'], ['have breakfast', 'tomar café da manhã'], ['go to work', 'ir trabalhar'], ['have lunch', 'almoçar'], ['work', 'trabalhar'], ['study', 'estudar'], ['go home', 'ir para casa'], ['have dinner', 'jantar'], ['watch TV', 'ver TV'], ['go to bed', 'ir dormir']], 3)),
    S('Contando o dia', 'Para contar a rotina em ordem, use palavras como first, que é primeiro, then, que é depois, e after that, que é depois disso.',
      [['I wake up at six.', 'Acordo às seis.'], ['Then I take a shower.', 'Depois tomo banho.'], ['After that, I have breakfast.', 'Depois disso, tomo café.'], ['I go to bed at eleven.', 'Vou dormir às onze.']]),
    S('Frequência e hábito', 'Para dizer que é todo dia, use every day no final da frase. Every morning é toda manhã, e on weekends é nos fins de semana.',
      [['I go to the gym every morning.', 'Vou à academia toda manhã.'], ['We watch movies on weekends.', 'Vemos filmes nos fins de semana.']], 'Every day, separado, é todo dia. Everyday junto é um adjetivo: cotidiano.'),
    S('Resumo', 'Com I, you, we e they, o verbo não muda. Use os verbos de rotina e first, then e after that para contar o dia.',
      [['I wake up at seven, then I have breakfast and go to work.', 'Acordo às sete, depois tomo café e vou trabalhar.']])
  ], exercicios: [
    E('“Eu almoço ao meio-dia”:', ['I have lunch at noon.', 'I take lunch at noon.', 'I lunch at noon.', 'I eat a lunch in noon.'], 0, 'Refeições com have: have lunch.'),
    E('“Vou dormir às onze”:', ['I go to bed at eleven.', 'I go to sleep in eleven.', 'I go bed at eleven.', 'I sleeping at eleven.'], 0, 'Go to bed: ir dormir.'),
    C('We ___ in São Paulo.', ['live', 'lives', 'living', 'are live'], 0, 'Com we, o verbo fica na forma básica.'),
    C('I wake ___ at six.', ['up', 'on', 'in', 'off'], 0, 'Wake up: acordar.'),
    U('Then I take a shower.', ['Then I take a shower.', 'Then I take a show.', 'Then I make a shower.', 'Then I take the car.'], 0, 'Take a shower: tomar banho.'),
    O('I go to the gym every morning.', 'Vou à academia toda manhã.'),
    O('After that, I have breakfast.', 'Depois disso, tomo café da manhã.'),
    F('I work every day.', 'Eu trabalho todo dia.')
  ] };

  A.a1m4a2 = { slides: [
    S('Ele, ela: o S no verbo', 'Nesta aula você vai falar da rotina de outras pessoas. Com he, she e it, o verbo ganha um S no presente simples. I work vira she works.',
      [['I work. She works.', 'Eu trabalho. Ela trabalha.'], ['I live. He lives.', 'Eu moro. Ele mora.'], ['The shop opens at nine.', 'A loja abre às nove.']], 'Esse S é o detalhe mais esquecido por brasileiros. Preste atenção nele.'),
    S('Quando é ES', 'Verbos que terminam em s, sh, ch, x ou o ganham ES. Watch vira watches, go vira goes, do vira does. Consoante mais Y vira IES: study vira studies.',
      [['She watches TV.', 'Ela assiste TV.'], ['He goes to work by bus.', 'Ele vai trabalhar de ônibus.'], ['She studies English.', 'Ela estuda inglês.']]),
    S('O verbo have', 'O verbo have é irregular: com he, she e it vira has.',
      [['I have a dog. She has a cat.', 'Eu tenho um cachorro. Ela tem um gato.'], ['He has breakfast at eight.', 'Ele toma café às oito.']], 'Nunca diga she haves. É she has.'),
    S('Uma rotina completa', 'Veja a rotina da Ana, sempre com o S. Repare como cada verbo muda.',
      [['Ana wakes up at six.', 'Ana acorda às seis.'], ['She has breakfast and goes to work.', 'Ela toma café e vai trabalhar.'], ['She works at a hospital.', 'Ela trabalha num hospital.'], ['In the evening, she watches TV.', 'À noite, ela assiste TV.']]),
    S('Resumo', 'Com he, she e it: verbo mais S, ou ES, ou IES. Have vira has. Com I, you, we e they, nada muda.',
      [['My husband works from home and goes to the gym every day.', 'Meu marido trabalha de casa e vai à academia todo dia.']])
  ], exercicios: [
    E('Qual está certo?', ['She works at a bank.', 'She work at a bank.', 'She working at a bank.', 'She is work at a bank.'], 0, 'Com she: works.'),
    E('Qual está certo?', ['He has a car.', 'He haves a car.', 'He have a car.', 'He hass a car.'], 0, 'Have vira has.'),
    C('He ___ to work by bus.', ['goes', 'go', 'gos', 'going'], 0, 'Go vira goes.'),
    C('She ___ English every day.', ['studies', 'studys', 'study', 'studyes'], 0, 'Study vira studies.'),
    U('She watches TV in the evening.', ['She watches TV in the evening.', 'She washes TV in the evening.', 'She watch TV in the evening.', 'She watches TV in the morning.'], 0, 'Watch vira watches.'),
    O('My husband works from home.', 'Meu marido trabalha de casa.'),
    O('She has breakfast at eight.', 'Ela toma café às oito.'),
    F('She lives in São Paulo.', 'Ela mora em São Paulo.')
  ] };

  A.a1m4a3 = { slides: [
    S('Perguntas com do e does', 'Nesta aula você vai fazer perguntas e negativas no presente simples. Para isso usamos o auxiliar do, com I, you, we e they, e does, com he, she e it.',
      [['Do you like coffee?', 'Você gosta de café?'], ['Does she work here?', 'Ela trabalha aqui?']], 'O do não tem tradução. Ele só avisa que é uma pergunta.'),
    S('Com does, o verbo perde o S', 'Quando usamos does, o S sai do verbo e vai para o does. Ela trabalha é she works, mas ela trabalha? é does she work, sem S.',
      [['She works. Does she work?', 'Ela trabalha. Ela trabalha?'], ['He likes pizza. Does he like pizza?', 'Ele gosta de pizza. Ele gosta de pizza?']], 'Errado: does she works. Certo: does she work.'),
    S('A negativa', 'Para negar, use don’t, com I, you, we e they, e doesn’t, com he, she e it. O verbo fica na forma básica.',
      [['I don’t like coffee.', 'Não gosto de café.'], ['We don’t work on Sundays.', 'Não trabalhamos aos domingos.'], ['She doesn’t eat meat.', 'Ela não come carne.'], ['He doesn’t speak Spanish.', 'Ele não fala espanhol.']]),
    S('Respostas curtas e gostos', 'As respostas curtas usam do e does: yes, I do, no, I don’t, yes, she does, no, she doesn’t. Para gostos, use like, love e hate.',
      [['Do you like music? Yes, I do.', 'Você gosta de música? Gosto, sim.'], ['Does he play soccer? No, he doesn’t.', 'Ele joga futebol? Não.'], ['I love dogs, but I hate cold weather.', 'Amo cachorros, mas odeio frio.']]),
    S('Resumo', 'Perguntas: do ou does antes do sujeito. Negativas: don’t ou doesn’t. Com does e doesn’t, o verbo perde o S.',
      [['Do you work on weekends? No, I don’t.', 'Você trabalha nos fins de semana? Não.'], ['My husband doesn’t like horror movies.', 'Meu marido não gosta de filmes de terror.']])
  ], exercicios: [
    E('Qual pergunta está certa?', ['Does she work here?', 'Does she works here?', 'Do she work here?', 'She works here?'], 0, 'Com does, o verbo perde o S.'),
    E('“Ela não come carne”:', ['She doesn’t eat meat.', 'She don’t eat meat.', 'She doesn’t eats meat.', 'She not eat meat.'], 0, 'Com she: doesn’t eat.'),
    C('___ you like coffee?', ['Do', 'Does', 'Are', 'Is'], 0, 'Com you: do.'),
    C('We ___ work on Sundays.', ['don’t', 'doesn’t', 'aren’t', 'not'], 0, 'Com we: don’t.'),
    U('Does he play soccer?', ['Does he play soccer?', 'Does he play guitar?', 'Do he play soccer?', 'Does she play soccer?'], 0, 'Play soccer: jogar futebol.'),
    O('Do you work on weekends?', 'Você trabalha nos fins de semana?'),
    O('He doesn’t speak Spanish.', 'Ele não fala espanhol.'),
    F('Yes, I do.', 'Sim. (resposta curta com do)')
  ] };

  A.a1m4a4 = { slides: [
    S('Que horas são?', 'Nesta aula você vai dizer as horas e os dias da semana. A pergunta é what time is it. Para horas cheias, diga o número e o’clock: it’s three o’clock.',
      [['What time is it?', 'Que horas são?'], ['It’s three o’clock.', 'São três horas.'], ['It’s ten o’clock.', 'São dez horas.']]),
    S('Horas com minutos', 'O jeito mais fácil é dizer a hora e depois os minutos. Sete e quinze é seven fifteen. Sete e meia é seven thirty. Também existe half past seven para sete e meia e quarter past seven para sete e quinze.',
      [['It’s seven fifteen.', 'São sete e quinze.'], ['It’s seven thirty.', 'São sete e meia.'], ['It’s half past seven.', 'São sete e meia.'], ['It’s nine forty-five.', 'São nove e quarenta e cinco.']], 'Nos Estados Unidos usamos AM para manhã e PM para tarde e noite. Três da tarde é 3 PM.'),
    S('Os dias da semana', 'Os dias da semana sempre começam com letra maiúscula em inglês. Toque para ouvir.',
      [], 'Saturday e Sunday são o weekend, o fim de semana.',
      G([['Monday', 'segunda'], ['Tuesday', 'terça'], ['Wednesday', 'quarta'], ['Thursday', 'quinta'], ['Friday', 'sexta'], ['Saturday', 'sábado'], ['Sunday', 'domingo']], 3)),
    S('At, on e in', 'Usamos at para horas: at seven. On para dias: on Monday. In para partes do dia: in the morning, in the afternoon, in the evening. Mas à noite é at night.',
      [['I wake up at six.', 'Acordo às seis.'], ['I go to the gym on Mondays.', 'Vou à academia às segundas.'], ['I study in the evening.', 'Estudo à noite.'], ['I sleep at night.', 'Durmo à noite.']], 'Wednesday se pronuncia uénzdei: o primeiro D não aparece.'),
    S('Resumo', 'What time is it? It’s seven thirty. At para horas, on para dias, in para partes do dia e at night.',
      [['The meeting is on Friday at 3 PM.', 'A reunião é na sexta às três da tarde.'], ['What time do you have lunch?', 'Que horas você almoça?']])
  ], exercicios: [
    E('Como se diz “sete e meia”?', ['seven thirty', 'seven half', 'half seven past', 'thirty seven'], 0, 'Seven thirty ou half past seven.'),
    E('Qual dia vem depois de Tuesday?', ['Wednesday', 'Thursday', 'Monday', 'Friday'], 0, 'Tuesday é terça; Wednesday é quarta.'),
    C('I go to the gym ___ Mondays.', ['on', 'in', 'at', 'to'], 0, 'Dias da semana: on.'),
    C('The class is ___ seven o’clock.', ['at', 'on', 'in', 'to'], 0, 'Horas: at.'),
    U('It’s nine forty-five.', ['9:45', '9:15', '4:59', '5:45'], 0, 'Nine forty-five: nove e quarenta e cinco.', 'Que horas você ouviu?'),
    O('What time is it?', 'Que horas são?'),
    O('The meeting is on Friday.', 'A reunião é na sexta.'),
    F('It’s three o’clock.', 'São três horas.')
  ] };

  /* ===================== MÓDULO 5 — Comida e compras ===================== */

  A.a1m5a1 = { slides: [
    S('Comida e bebida', 'Nesta aula você vai aprender nomes de comidas e bebidas e a diferença entre o que dá e o que não dá para contar. Toque para ouvir.',
      [], 'Em inglês dizemos some water, e não a water.',
      G([['bread', 'pão'], ['cheese', 'queijo'], ['egg', 'ovo'], ['rice', 'arroz'], ['beans', 'feijão'], ['meat', 'carne'], ['chicken', 'frango'], ['fish', 'peixe'], ['apple', 'maçã'], ['water', 'água'], ['juice', 'suco'], ['milk', 'leite']], 3)),
    S('Contável e incontável', 'Algumas coisas dá para contar: an apple, two apples. Outras não: water, rice, milk e bread são incontáveis. Elas não têm plural e não usam a nem an.',
      [['an egg, three eggs', 'um ovo, três ovos'], ['some rice', 'um pouco de arroz'], ['some water', 'um pouco de água']], 'Para contar o incontável, use um recipiente: a glass of water, a piece of bread.'),
    S('Some e any', 'Some quer dizer algum ou um pouco, e usamos nas frases afirmativas. Any usamos nas negativas e nas perguntas.',
      [['There is some milk in the fridge.', 'Tem um pouco de leite na geladeira.'], ['We don’t have any eggs.', 'Não temos nenhum ovo.'], ['Do you have any juice?', 'Você tem suco?']], 'Ao oferecer algo, usamos some mesmo na pergunta: would you like some coffee?'),
    S('Quantidades', 'Veja como pedir quantidades de coisas incontáveis. Isso é muito útil em restaurantes e mercados.',
      [['a glass of water', 'um copo de água'], ['a cup of coffee', 'uma xícara de café'], ['a bottle of wine', 'uma garrafa de vinho'], ['a piece of cake', 'um pedaço de bolo'], ['a slice of pizza', 'uma fatia de pizza']]),
    S('Resumo', 'Contáveis têm plural e usam a ou an. Incontáveis não têm plural. Some nas afirmativas, any nas negativas e perguntas.',
      [['I’d like a glass of water and some bread, please.', 'Eu queria um copo de água e um pouco de pão, por favor.']])
  ], exercicios: [
    E('Qual está certo?', ['some water', 'a water', 'waters', 'an water'], 0, 'Water é incontável: some water.'),
    E('“Não temos nenhum ovo”:', ['We don’t have any eggs.', 'We don’t have some eggs.', 'We have any eggs.', 'We don’t have no eggs.'], 0, 'Negativa com any.'),
    C('There is ___ milk in the fridge.', ['some', 'any', 'a', 'many'], 0, 'Afirmativa com incontável: some.'),
    C('Can I have a ___ of coffee?', ['cup', 'piece', 'slice', 'bottle'], 0, 'A cup of coffee: uma xícara de café.'),
    U('a piece of cake', ['a piece of cake', 'a slice of pizza', 'a cup of coffee', 'a bottle of water'], 0, 'Piece: pedaço.'),
    O('Do you have any juice?', 'Você tem suco?'),
    O('I’d like a glass of water, please.', 'Eu queria um copo de água, por favor.'),
    F('Some bread, please.', 'Um pouco de pão, por favor.')
  ] };

  A.a1m5a2 = { slides: [
    S('Pedindo com educação', 'Nesta aula você vai fazer pedidos num café ou restaurante. As formas mais educadas são I’d like, que quer dizer eu gostaria, e can I have, que quer dizer posso pegar.',
      [['I’d like a coffee, please.', 'Eu gostaria de um café, por favor.'], ['Can I have a croissant?', 'Pode me ver um croissant?'], ['Could I get the menu, please?', 'Pode me trazer o cardápio, por favor?']], 'Evite I want. Soa direto demais num pedido. Prefira I’d like.'),
    S('O que o atendente pergunta', 'Prepare-se para estas perguntas. What can I get you é o que vai querer. For here or to go é para comer aqui ou para viagem. Anything else é mais alguma coisa.',
      [['What can I get you?', 'O que vai querer?'], ['For here or to go?', 'Para comer aqui ou para viagem?'], ['Anything else?', 'Mais alguma coisa?'], ['What size?', 'Qual tamanho?']], 'Na Inglaterra, para viagem é take away.'),
    S('Suas respostas', 'Para responder, você pode dizer to go, please, ou for here. Se não quer mais nada, diga that’s all, thanks. Para tamanhos, small, medium ou large.',
      [['To go, please.', 'Para viagem, por favor.'], ['A large latte, please.', 'Um latte grande, por favor.'], ['No, that’s all, thanks.', 'Não, é só isso, obrigada.']]),
    S('No restaurante', 'Para pedir mesa, a conta ou chamar o garçom, use estas frases. Em inglês americano, a conta é the check. Na Inglaterra, é the bill.',
      [['A table for two, please.', 'Uma mesa para dois, por favor.'], ['Excuse me!', 'Com licença! (para chamar)'], ['Can we have the check, please?', 'A conta, por favor.'], ['Is service included?', 'O serviço está incluso?']]),
    S('Resumo', 'Peça com I’d like ou can I have, entenda for here or to go e anything else, e peça a conta com the check, please.',
      [['Hi! I’d like a medium cappuccino to go, please.', 'Oi! Eu queria um cappuccino médio para viagem, por favor.'], ['That’s all, thanks.', 'É só isso, obrigada.']])
  ], exercicios: [
    E('Qual pedido é mais educado?', ['I’d like a coffee, please.', 'I want coffee.', 'Give me coffee.', 'Coffee now.'], 0, 'I’d like é educado e natural.'),
    E('O atendente pergunta “For here or to go?”. Você vai levar:', ['To go, please.', 'For here, please.', 'Anything else.', 'That’s all.'], 0, 'To go: para viagem.'),
    C('Can we have the ___, please?', ['check', 'count', 'bill of', 'pay'], 0, 'A conta: the check (EUA) ou the bill (Inglaterra).'),
    C('A table ___ two, please.', ['for', 'to', 'of', 'with'], 0, 'A table for two.'),
    U('Anything else?', ['Anything else?', 'Anything here?', 'Something else?', 'Any size?'], 0, 'Anything else: mais alguma coisa?'),
    O('Can I have a croissant?', 'Pode me ver um croissant?'),
    O('No, that’s all, thanks.', 'Não, é só isso, obrigada.'),
    F('I’d like a coffee, please.', 'Eu gostaria de um café, por favor.')
  ] };

  A.a1m5a3 = { slides: [
    S('Quanto custa?', 'Nesta aula você vai perguntar preços e fazer compras. Para uma coisa, a pergunta é how much is this. Para várias, how much are these.',
      [['How much is this?', 'Quanto custa isto?'], ['How much are these shoes?', 'Quanto custam estes sapatos?'], ['It’s twenty dollars.', 'Custa vinte dólares.']]),
    S('Números grandes e preços', 'Cem é one hundred e mil é one thousand. Para preços com centavos, dizemos os dólares e depois os centavos: nine ninety-nine é nove e noventa e nove.',
      [['$150: one hundred fifty dollars', 'cento e cinquenta dólares'], ['$1,200: one thousand two hundred dollars', 'mil e duzentos dólares'], ['$9.99: nine ninety-nine', 'nove e noventa e nove']], 'Em inglês, o ponto separa os centavos e a vírgula separa os milhares. É o contrário do Brasil.'),
    S('Roupas', 'Veja algumas roupas. Toque para ouvir.',
      [], 'Pants, jeans e shorts são sempre plurais em inglês.',
      G([['shirt', 'camisa'], ['T-shirt', 'camiseta'], ['pants', 'calça'], ['jeans', 'jeans'], ['dress', 'vestido'], ['skirt', 'saia'], ['jacket', 'jaqueta'], ['shoes', 'sapatos'], ['sneakers', 'tênis']], 3)),
    S('Na loja', 'Para experimentar, pergunte can I try this on. Para outro tamanho, do you have this in medium. Para pagar com cartão, can I pay by card.',
      [['Can I try this on?', 'Posso experimentar?'], ['Do you have this in a medium?', 'Tem esse no tamanho médio?'], ['Do you have it in black?', 'Tem em preto?'], ['Can I pay by card?', 'Posso pagar com cartão?'], ['I’m just looking, thanks.', 'Só estou olhando, obrigada.']], 'I’m just looking salva você do vendedor insistente.'),
    S('Resumo', 'How much is para uma coisa, how much are para várias. Ponto para centavos. Na loja: try on, outro tamanho e pay by card.',
      [['How much is this jacket? Can I try it on?', 'Quanto custa esta jaqueta? Posso experimentar?']])
  ], exercicios: [
    E('Pergunta certa para um par de sapatos:', ['How much are these shoes?', 'How much is these shoes?', 'How many are these shoes?', 'How much these shoes?'], 0, 'Shoes é plural: how much are.'),
    E('“$9.99” se lê:', ['nine ninety-nine', 'nine thousand ninety-nine', 'ninety-nine nine', 'nine and ninety-nine cents dollars'], 0, 'Dólares e depois centavos.'),
    C('Can I ___ this on?', ['try', 'test', 'put', 'dress'], 0, 'Try on: experimentar roupa.'),
    C('Can I pay ___ card?', ['by', 'with the', 'in', 'on'], 0, 'Pay by card: pagar com cartão.'),
    U('I’m just looking, thanks.', ['I’m just looking, thanks.', 'I’m just cooking, thanks.', 'I’m looking for this.', 'I just like it, thanks.'], 0, 'Just looking: só olhando.'),
    O('How much is this jacket?', 'Quanto custa esta jaqueta?'),
    O('Do you have this in black?', 'Tem esse em preto?'),
    F('Can I pay by card?', 'Posso pagar com cartão?')
  ] };

  A.a1m5a4 = { slides: [
    S('O verbo can', 'Nesta aula você vai usar can, que quer dizer poder ou saber fazer. Ele é igual para todas as pessoas e o verbo seguinte fica na forma básica.',
      [['I can swim.', 'Eu sei nadar.'], ['She can speak English.', 'Ela sabe falar inglês.'], ['We can meet tomorrow.', 'Podemos nos encontrar amanhã.']], 'Nada de she cans nem can to: é she can swim.'),
    S('Habilidade: saber fazer', 'Can mostra o que você sabe fazer. Para dizer que não sabe, use can’t.',
      [['I can cook.', 'Sei cozinhar.'], ['He can’t drive.', 'Ele não sabe dirigir.'], ['I can play the guitar.', 'Sei tocar violão.'], ['I can’t dance.', 'Não sei dançar.']], 'Na pronúncia americana, can é curtinho e can’t tem o A mais aberto e longo.'),
    S('Perguntas e pedidos', 'Para perguntar, coloque can antes do sujeito. Can you também serve para pedir favores, e can I para pedir permissão.',
      [['Can you swim? Yes, I can.', 'Você sabe nadar? Sei, sim.'], ['Can you help me, please?', 'Você pode me ajudar, por favor?'], ['Can I sit here?', 'Posso sentar aqui?'], ['Can you speak slowly, please?', 'Pode falar devagar, por favor?']], 'Could you é ainda mais educado: could you help me?'),
    S('Frases que salvam a viagem', 'Estas frases com can ajudam quando você não entende algo. Guarde todas.',
      [['Can you repeat that, please?', 'Pode repetir, por favor?'], ['Can you speak more slowly?', 'Pode falar mais devagar?'], ['Can you write it down?', 'Pode escrever para mim?'], ['Sorry, I can’t understand.', 'Desculpe, não consigo entender.']]),
    S('Resumo', 'Can é igual para todos e o verbo seguinte não muda. Can’t na negativa. Can you para pedir ajuda e can I para pedir permissão.',
      [['I can speak a little English. Can you speak slowly, please?', 'Falo um pouco de inglês. Pode falar devagar, por favor?']])
  ], exercicios: [
    E('Qual está certo?', ['She can speak English.', 'She cans speak English.', 'She can speaks English.', 'She can to speak English.'], 0, 'Can não muda e o verbo seguinte também não.'),
    E('Para pedir que alguém repita:', ['Can you repeat that, please?', 'Can I repeat that, please?', 'You can repeat?', 'Do you can repeat?'], 0, 'Can you: pedido.'),
    C('___ I sit here?', ['Can', 'Do', 'Am', 'Does'], 0, 'Pedir permissão: can I.'),
    C('He ___ drive. He doesn’t know how.', ['can’t', 'don’t', 'isn’t', 'not'], 0, 'Não sabe: can’t.'),
    U('Can you speak more slowly?', ['Can you speak more slowly?', 'Can you sleep more slowly?', 'Can you speak more loudly?', 'Can you sing more slowly?'], 0, 'Slowly: devagar.'),
    O('Can you help me, please?', 'Você pode me ajudar, por favor?'),
    O('I can’t dance very well.', 'Não sei dançar muito bem.'),
    F('Can you repeat that, please?', 'Pode repetir, por favor?')
  ] };

  /* ===================== PROVAS DOS MÓDULOS ===================== */
  var P = {};
  P.a1m1 = [
    E('Como se diz a letra A em inglês?', ['ei', 'a', 'é', 'ai'], 0),
    U('J', ['J', 'G', 'Y', 'A'], 0, 'J se diz djei.', 'Qual letra você ouviu?'),
    E('Você sai de uma festa às 23h. O que diz?', ['Good night!', 'Good evening!', 'Good afternoon!', 'Good morning!'], 0, 'Good night é para despedida à noite.'),
    C('Nice to meet you ___.', ['too', 'to', 'two', 'also'], 0),
    C('They ___ my friends.', ['are', 'is', 'am', 'be'], 0),
    E('A contração de “it is” é:', ['it’s', 'its', 'it is’', 'is’t'], 0),
    U('thirteen', ['13', '30', '3', '33'], 0, 'Thirteen termina em teen: 13.', 'Qual número você ouviu?'),
    E('“Ela tem 25 anos”:', ['She’s twenty-five.', 'She has twenty-five years.', 'She have twenty-five.', 'She’s twenty-five years.'], 0),
    O('How do you spell your name?', 'Como se soletra o seu nome?'),
    O('I’m fine, thanks. And you?', 'Estou bem, obrigada. E você?')
  ];
  P.a1m2 = [
    E('“Ele é japonês”:', ['He’s Japanese.', 'He’s Japan.', 'He’s a Japan.', 'He’s from Japanese.'], 0),
    C('Where ___ they from?', ['are', 'is', 'do', 'am'], 0),
    E('Qual está certo?', ['I’m an architect.', 'I’m a architect.', 'I’m architect.', 'I architect.'], 0),
    C('I work ___ a bank.', ['at', 'on', 'of', 'to'], 0),
    E('“A mãe dele”:', ['his mother', 'her mother', 'he mother', 'him mother'], 0),
    C('This is ___ car. (o carro do Iago)', ['Iago’s', 'Iagos', 'of Iago', 'Iago'], 0),
    E('“Is she married?” Resposta curta negativa:', ['No, she isn’t.', 'No, she doesn’t.', 'No, she not.', 'No, she aren’t.'], 0),
    U('What do you do?', ['What do you do?', 'What are you doing?', 'Where do you go?', 'What did you do?'], 0),
    O('Where are you from?', 'De onde você é?'),
    O('Her brother is a doctor.', 'O irmão dela é médico.')
  ];
  P.a1m3 = [
    E('Você aponta para sapatos longe de você:', ['Those are my shoes.', 'These are my shoes.', 'That are my shoes.', 'This is my shoes.'], 0),
    E('Plural de “person”:', ['people', 'persons', 'peoples', 'persones'], 0),
    E('“Um carro azul”:', ['a blue car', 'a car blue', 'a blues car', 'blue a car'], 0),
    C('It’s ___ expensive!', ['very', 'many', 'much', 'a lot'], 0),
    C('There ___ two beds in the room.', ['are', 'is', 'has', 'have'], 0),
    E('Como perguntar se tem um banco por perto?', ['Is there a bank near here?', 'Has a bank near here?', 'There is a bank near here?', 'Have a bank near here?'], 0),
    C('The phone is ___ the table.', ['on', 'in', 'under', 'at'], 0),
    U('The pharmacy is next to the bank.', ['The pharmacy is next to the bank.', 'The pharmacy is behind the bank.', 'The pharmacy is in front of the bank.', 'The pharmacy is between the banks.'], 0),
    O('Is there a supermarket near here?', 'Tem um supermercado aqui perto?'),
    O('These are my keys.', 'Estas são as minhas chaves.')
  ];
  P.a1m4 = [
    E('“Eu janto às oito”:', ['I have dinner at eight.', 'I take dinner at eight.', 'I dinner at eight.', 'I make dinner in eight.'], 0),
    C('She ___ at a hospital.', ['works', 'work', 'working', 'is work'], 0),
    C('He ___ two children.', ['has', 'have', 'haves', 'is'], 0),
    E('Qual pergunta está certa?', ['Does he like pizza?', 'Does he likes pizza?', 'Do he like pizza?', 'He likes pizza?'], 0),
    C('I ___ like horror movies.', ['don’t', 'doesn’t', 'not', 'am not'], 0),
    E('“Do you speak French?” Resposta curta afirmativa:', ['Yes, I do.', 'Yes, I speak.', 'Yes, I am.', 'Yes, I does.'], 0),
    C('I go to the gym ___ Mondays.', ['on', 'in', 'at', 'to'], 0),
    U('It’s half past seven.', ['7:30', '6:30', '7:15', '7:45'], 0, 'Half past seven: sete e meia.', 'Que horas você ouviu?'),
    O('She doesn’t eat meat.', 'Ela não come carne.'),
    O('What time do you have lunch?', 'Que horas você almoça?')
  ];
  P.a1m5 = [
    E('Qual está certo?', ['some rice', 'a rice', 'rices', 'an rice'], 0),
    C('Do you have ___ eggs?', ['any', 'some of', 'a', 'much'], 0),
    C('A ___ of wine, please.', ['bottle', 'piece', 'slice', 'cup of'], 0),
    E('Qual pedido é mais educado?', ['Can I have a tea, please?', 'Give me a tea.', 'I want tea.', 'Tea.'], 0),
    U('For here or to go?', ['For here or to go?', 'For her or to go?', 'Four here or two go?', 'For here or to stay?'], 0),
    E('Pergunta certa para uma jaqueta:', ['How much is this jacket?', 'How much are this jacket?', 'How many is this jacket?', 'How much this jacket costs?'], 0),
    C('Can I try this ___?', ['on', 'in', 'up', 'at'], 0),
    E('Qual está certo?', ['He can cook.', 'He cans cook.', 'He can cooks.', 'He can to cook.'], 0),
    O('Can you speak more slowly?', 'Pode falar mais devagar?'),
    O('Can we have the check, please?', 'A conta, por favor.')
  ];

  window.AULAS_PRONTAS = Object.assign(window.AULAS_PRONTAS || {}, A);
  window.PROVAS_PRONTAS = Object.assign(window.PROVAS_PRONTAS || {}, P);
})();
