/* Conteúdo fixo do app: unidade Viagem e banco de atividades para usar sem internet. */
window.CONTEUDO = {
  unidades: [
    {
      id: 'viagem',
      titulo: 'Unidade 1: Viagem',
      nivel: 'B1',
      missoes: [
        {
          id: 'aeroporto', titulo: 'Aeroporto e check-in', icone: '✈️',
          papel: 'an airline check-in agent at the airport counter',
          objetivo: 'Fazer o check-in, despachar a mala e perguntar sobre o portão e o horário de embarque.',
          expressoes: [
            ['I\'d like to check in for my flight to London.', 'Quero fazer o check-in do meu voo para Londres.'],
            ['Can I have a window seat, please?', 'Pode me dar um assento na janela, por favor?'],
            ['How many bags can I check?', 'Quantas malas posso despachar?'],
            ['Is this carry-on OK?', 'Esta bagagem de mão está ok?'],
            ['What time does boarding start?', 'Que horas começa o embarque?'],
            ['Which gate is it?', 'Qual é o portão?'],
            ['Is the flight on time?', 'O voo está no horário?']
          ]
        },
        {
          id: 'hotel', titulo: 'Hotel: chegada e pedidos', icone: '🏨',
          papel: 'a friendly hotel receptionist',
          objetivo: 'Fazer o check-in no hotel, perguntar sobre café da manhã e Wi-Fi e pedir algo para o quarto.',
          expressoes: [
            ['I have a reservation under the name…', 'Tenho uma reserva no nome de…'],
            ['What time is breakfast served?', 'Que horas é servido o café da manhã?'],
            ['What\'s the Wi-Fi password?', 'Qual é a senha do Wi-Fi?'],
            ['Could I get an extra towel?', 'Poderia me trazer uma toalha extra?'],
            ['The air conditioning isn\'t working.', 'O ar-condicionado não está funcionando.'],
            ['What time is check-out?', 'Que horas é o check-out?'],
            ['Could you call a taxi for me?', 'Poderia chamar um táxi para mim?']
          ]
        },
        {
          id: 'restaurante', titulo: 'Restaurante e café', icone: '🍽️',
          papel: 'a waiter in a busy restaurant',
          objetivo: 'Pedir uma mesa, perguntar sobre o cardápio, fazer o pedido e pedir a conta.',
          expressoes: [
            ['A table for two, please.', 'Uma mesa para dois, por favor.'],
            ['Could we see the menu?', 'Podemos ver o cardápio?'],
            ['What do you recommend?', 'O que você recomenda?'],
            ['I\'ll have the…', 'Vou querer o…'],
            ['Does this have nuts in it?', 'Isto tem castanhas?'],
            ['Could we have the check, please?', 'Pode trazer a conta, por favor?'],
            ['Can I pay by card?', 'Posso pagar no cartão?']
          ]
        },
        {
          id: 'direcoes', titulo: 'Pedir e entender direções', icone: '🗺️',
          papel: 'a local person on the street who gives directions',
          objetivo: 'Perguntar como chegar a um lugar e entender as indicações.',
          expressoes: [
            ['Excuse me, how do I get to…?', 'Com licença, como chego a…?'],
            ['Is it far from here?', 'É longe daqui?'],
            ['Can I walk there?', 'Dá para ir a pé?'],
            ['Go straight ahead and turn left.', 'Siga em frente e vire à esquerda.'],
            ['It\'s on the corner.', 'Fica na esquina.'],
            ['Could you show me on the map?', 'Pode me mostrar no mapa?']
          ]
        },
        {
          id: 'compras', titulo: 'Compras', icone: '🛍️',
          papel: 'a shop assistant in a clothing store',
          objetivo: 'Perguntar preço e tamanho, experimentar uma peça e pagar.',
          expressoes: [
            ['How much is this?', 'Quanto custa isto?'],
            ['Do you have this in a medium?', 'Tem isto no tamanho M?'],
            ['Can I try it on?', 'Posso experimentar?'],
            ['Where are the fitting rooms?', 'Onde ficam os provadores?'],
            ['It\'s a bit too big.', 'Está um pouco grande demais.'],
            ['I\'m just looking, thanks.', 'Só estou olhando, obrigada.'],
            ['Can I get a tax refund?', 'Posso pedir o reembolso de imposto?']
          ]
        },
        {
          id: 'transporte', titulo: 'Transporte: táxi, metrô e trem', icone: '🚇',
          papel: 'a ticket office clerk at a train and subway station',
          objetivo: 'Comprar passagem, entender a linha e a plataforma e perguntar sobre horários.',
          expressoes: [
            ['A single ticket to…, please.', 'Uma passagem só de ida para…, por favor.'],
            ['Which line goes to…?', 'Qual linha vai para…?'],
            ['Which platform is it?', 'Qual é a plataforma?'],
            ['When is the next train?', 'Quando sai o próximo trem?'],
            ['Do I need to change trains?', 'Preciso trocar de trem?'],
            ['Could you take me to this address?', 'Pode me levar a este endereço?']
          ]
        },
        {
          id: 'imprevistos', titulo: 'Problemas e imprevistos', icone: '🧳',
          papel: 'an airport lost luggage desk agent',
          objetivo: 'Explicar que a mala não chegou, descrevê-la e combinar a entrega.',
          expressoes: [
            ['My suitcase didn\'t arrive.', 'Minha mala não chegou.'],
            ['It\'s a large black suitcase with a red tag.', 'É uma mala preta grande com uma etiqueta vermelha.'],
            ['I lost my passport.', 'Perdi meu passaporte.'],
            ['Could you help me, please?', 'Pode me ajudar, por favor?'],
            ['How long will it take?', 'Quanto tempo vai demorar?'],
            ['Please send it to my hotel.', 'Por favor, mande para o meu hotel.']
          ]
        },
        {
          id: 'moradores', titulo: 'Conversa informal com moradores', icone: '☕',
          papel: 'a friendly local you meet in a café who loves chatting with tourists',
          objetivo: 'Puxar conversa, falar de onde você é e pedir dicas de passeios e comidas.',
          expressoes: [
            ['Is this seat taken?', 'Este lugar está ocupado?'],
            ['I\'m from Brazil, it\'s my first time here.', 'Sou do Brasil, é minha primeira vez aqui.'],
            ['What would you recommend I see?', 'O que você recomenda que eu conheça?'],
            ['Any good local food I should try?', 'Alguma comida local boa que eu deveria provar?'],
            ['That sounds amazing!', 'Isso parece incrível!'],
            ['It was nice talking to you.', 'Foi bom conversar com você.']
          ]
        }
      ]
    }
  ],

  // banco para quando não houver internet ou a IA falhar (nível intermediário, tema viagem)
  questoes: [
    { pergunta: 'Escolha a frase correta:', opcoes: ['I go to London last year.', 'I went to London last year.', 'I have went to London last year.', 'I going to London last year.'], correta: 1, explicacao: 'Para algo terminado no passado (last year), usamos o simple past: went.' },
    { pergunta: 'Complete: "Could I ___ the menu, please?"', opcoes: ['see', 'seeing', 'saw', 'to see'], correta: 0, explicacao: 'Depois de could vem o verbo na forma base: could I see.' },
    { pergunta: 'Como pedir a conta num restaurante?', opcoes: ['Give me the account.', 'Could we have the check, please?', 'I want pay.', 'Bring the bill now.'], correta: 1, explicacao: '"Could we have the check (EUA) / bill (Reino Unido), please?" é a forma educada.' },
    { pergunta: '"Boarding pass" é:', opcoes: ['passaporte', 'cartão de embarque', 'portão de embarque', 'bagagem de mão'], correta: 1, explicacao: 'Boarding pass é o cartão de embarque.' },
    { pergunta: 'Complete: "I\'m looking forward ___ you."', opcoes: ['to see', 'seeing', 'to seeing', 'see'], correta: 2, explicacao: 'Look forward to é seguido de verbo com -ing: looking forward to seeing.' },
    { pergunta: 'Qual é a forma mais natural de dizer "faz 2 anos que moro aqui"?', opcoes: ['I live here for 2 years.', 'I have lived here for 2 years.', 'I am living here since 2 years.', 'I lived here since 2 years.'], correta: 1, explicacao: 'Para algo que começou no passado e continua, usamos present perfect + for.' },
    { pergunta: '"Carry-on" significa:', opcoes: ['mala despachada', 'bagagem de mão', 'esteira de bagagem', 'carrinho de mala'], correta: 1, explicacao: 'Carry-on (bag) é a bagagem de mão.' },
    { pergunta: 'Escolha a correta:', opcoes: ['How much costs this?', 'How much does this cost?', 'How much this cost?', 'How many costs this?'], correta: 1, explicacao: 'Em perguntas com o verbo cost no presente, usamos does: How much does this cost?' },
    { pergunta: 'Complete: "If it rains tomorrow, we ___ stay at the hotel."', opcoes: ['will', 'would', 'are', 'did'], correta: 0, explicacao: 'Primeira condicional: if + presente, will + verbo.' },
    { pergunta: '"Pode me mostrar no mapa?" em inglês:', opcoes: ['Can you show me on the map?', 'Can you show me in the map?', 'Can you showing me the map?', 'You can show me map?'], correta: 0, explicacao: 'Usamos on the map: "Can/Could you show me on the map?"' },
    { pergunta: 'Qual palavra completa: "Is this seat ___?"', opcoes: ['busy', 'taken', 'occupied for', 'using'], correta: 1, explicacao: '"Is this seat taken?" é a pergunta natural para saber se o lugar está ocupado.' },
    { pergunta: '"Actually" significa:', opcoes: ['atualmente', 'na verdade', 'exatamente', 'ativamente'], correta: 1, explicacao: 'Falso cognato: actually = na verdade. Atualmente = currently/nowadays.' },
    { pergunta: 'Complete: "I\'ve never ___ sushi."', opcoes: ['eat', 'ate', 'eaten', 'eating'], correta: 2, explicacao: 'Present perfect usa o particípio: eaten.' },
    { pergunta: '"Pull" numa porta quer dizer:', opcoes: ['empurre', 'puxe', 'entre', 'saída'], correta: 1, explicacao: 'Pull = puxe. Push = empurre.' },
    { pergunta: 'Escolha a correta:', opcoes: ['She don\'t like coffee.', 'She doesn\'t likes coffee.', 'She doesn\'t like coffee.', 'She not like coffee.'], correta: 2, explicacao: 'Com she/he/it, a negativa é doesn\'t + verbo na forma base.' },
    { pergunta: '"Pretend" significa:', opcoes: ['pretender', 'fingir', 'prever', 'preferir'], correta: 1, explicacao: 'Falso cognato: pretend = fingir. Pretender = intend/plan.' },
    { pergunta: 'Complete: "We arrived ___ the airport at 6 a.m."', opcoes: ['to', 'at', 'in', 'on'], correta: 1, explicacao: 'Arrive at para lugares específicos (airport, hotel); arrive in para cidades e países.' },
    { pergunta: '"Delayed" num painel do aeroporto quer dizer:', opcoes: ['cancelado', 'atrasado', 'embarcando', 'no horário'], correta: 1, explicacao: 'Delayed = atrasado. Cancelled = cancelado. On time = no horário.' },
    { pergunta: 'Forma educada de pedir algo:', opcoes: ['I want a coffee.', 'Give me a coffee.', 'I\'d like a coffee, please.', 'Coffee now.'], correta: 2, explicacao: 'I\'d like (I would like) é a forma educada de pedir.' },
    { pergunta: 'Complete: "There ___ a lot of people at the museum."', opcoes: ['was', 'were', 'is', 'be'], correta: 1, explicacao: 'People é plural, então there were.' },
    { pergunta: '"Fitting room" é:', opcoes: ['academia', 'provador', 'quarto pequeno', 'sala de reunião'], correta: 1, explicacao: 'Fitting room é o provador da loja.' },
    { pergunta: 'Escolha a correta:', opcoes: ['I\'m agree with you.', 'I agree with you.', 'I am agreeing you.', 'I agree you.'], correta: 1, explicacao: 'Agree já é verbo: I agree with you (sem "am").' },
    { pergunta: 'Complete: "How long ___ you been studying English?"', opcoes: ['do', 'are', 'have', 'did'], correta: 2, explicacao: 'Present perfect continuous: How long have you been studying…?' },
    { pergunta: '"Single ticket" (Reino Unido) é:', opcoes: ['passagem de ida e volta', 'passagem só de ida', 'passagem individual de grupo', 'bilhete premiado'], correta: 1, explicacao: 'Single = só ida. Return = ida e volta (nos EUA: one-way e round-trip).' }
  ],

  curiosidades: [
    'Nos EUA a conta do restaurante é "check"; no Reino Unido, "bill". As duas palavras são entendidas nos dois lugares.',
    'No metrô de Londres você vai ouvir "Mind the gap": cuidado com o vão entre o trem e a plataforma.',
    '"Restroom" (EUA) e "toilet" (Reino Unido) são os jeitos mais comuns de perguntar pelo banheiro em lugares públicos.',
    'Em inglês, "I\'m good" é uma resposta muito comum para "How are you?", tanto quanto "I\'m fine".',
    'Nos EUA o primeiro andar é o térreo ("first floor"); no Reino Unido, o térreo é "ground floor" e o "first floor" já é o andar de cima.',
    'Gorjeta: nos EUA é comum deixar de 15% a 20% em restaurantes; no Reino Unido, cerca de 10% a 12,5%, e às vezes já vem na conta.',
    '"Cheers" no Reino Unido serve para brindar, mas também é um jeito informal de dizer "obrigado".',
    'A palavra "sorry" é tão usada pelos britânicos que serve até para pedir licença ou pedir que repitam algo.',
    '"Pants" nos EUA são calças; no Reino Unido, "pants" é roupa íntima. Lá, calça é "trousers".',
    'O "th" de "think" se faz com a ponta da língua entre os dentes, soltando o ar. Treine com "three", "thanks" e "Thursday".',
    'Nos EUA a data se escreve mês/dia/ano: 03/10 é 10 de março. No Reino Unido é como no Brasil.',
    '"How do you do?" é um cumprimento formal antigo; hoje é mais comum "Nice to meet you".',
    'Em inglês não se diz "I have 30 years". A forma certa é "I\'m 30" ou "I\'m 30 years old".',
    'Para pedir que alguém repita, "Sorry?" ou "Could you say that again?" soam mais naturais que "What?".',
    '"Elevator" (EUA) e "lift" (Reino Unido) são a mesma coisa: o elevador.'
  ]
};
