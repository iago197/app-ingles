/* Extras da fase 2: dicionário rápido, sugestões para assistir e ouvir, leituras e painel de progresso.
   O app.js chama window.criarExtras(A) com as funções comuns. */
window.criarExtras = function (A) {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var el = A.el;
  var dic = {};          // palavra (minúscula) -> verbete
  var leiturasIA = [];   // leituras geradas pela IA e guardadas
  var leiturasFeitas = {};

  function carregar() {
    return Promise.all([A.ler('dicionario'), A.ler('leiturasIA'), A.ler('leiturasFeitas')]).then(function (r) {
      dic = r[0] || {}; leiturasIA = r[1] || []; leiturasFeitas = r[2] || {};
    });
  }
  function dadosBackup() { return { dicionario: dic, leiturasIA: leiturasIA, leiturasFeitas: leiturasFeitas }; }
  function restaurar(d) {
    dic = d.dicionario || {}; leiturasIA = d.leiturasIA || []; leiturasFeitas = d.leiturasFeitas || {};
    A.guardar('dicionario', dic); A.guardar('leiturasIA', leiturasIA); A.guardar('leiturasFeitas', leiturasFeitas);
  }

  /* ---------- tela cheia genérica ---------- */
  var aoVoltar = null;
  function abrir(titulo, voltar) {
    A.pararFala();
    $('extraTitulo').textContent = titulo;
    $('extraCorpo').innerHTML = ''; $('extraRodape').innerHTML = ''; $('extraRodape').hidden = true;
    $('extraCorpo').scrollTop = 0;
    $('telaExtra').hidden = false;
    aoVoltar = voltar || null;
    return $('extraCorpo');
  }
  function fechar() { A.pararFala(); $('telaExtra').hidden = true; aoVoltar = null; A.renderInicio(); }
  $('btnFecharExtra').onclick = fechar;
  function voltar() {
    if ($('telaExtra').hidden) return false;
    if (aoVoltar) aoVoltar(); else fechar();
    return true;
  }
  function rodape(botoes) {
    var r = $('extraRodape'); r.innerHTML = ''; r.hidden = false;
    botoes.forEach(function (b) { if (b) r.appendChild(b); });
  }
  function botao(texto, classe, acao) { var b = el('button', classe || 'grande', texto); b.onclick = acao; return b; }
  function carregando(t) { var c = $('extraCorpo'); c.innerHTML = ''; c.appendChild(el('p', 'atv-carregando', t)); }

  /* =========================================================
     Dicionário rápido
     ========================================================= */
  var ESQUEMA_VERBETE = {
    type: 'OBJECT',
    properties: {
      palavra: { type: 'STRING' }, pronuncia: { type: 'STRING' }, classe: { type: 'STRING' },
      traducoes: { type: 'ARRAY', items: { type: 'STRING' } },
      exemplos: { type: 'ARRAY', items: { type: 'OBJECT', properties: { en: { type: 'STRING' }, pt: { type: 'STRING' } }, required: ['en', 'pt'] } },
      dica: { type: 'STRING' }
    },
    required: ['palavra', 'pronuncia', 'classe', 'traducoes', 'exemplos', 'dica']
  };
  function chave(p) { return String(p || '').trim().toLowerCase().replace(/[’]/g, "'").replace(/^[^a-zà-ú']+|[^a-zà-ú']+$/gi, ''); }
  // dicionário gratuito e sem IA (Free Dictionary API): pronúncia gravada, fonética e definições em inglês
  var CLASSES = { noun: 'substantivo', verb: 'verbo', adjective: 'adjetivo', adverb: 'advérbio', pronoun: 'pronome', preposition: 'preposição', conjunction: 'conjunção', interjection: 'interjeição', exclamation: 'exclamação' };
  function buscarLivre(palavra) {
    var p = chave(palavra);
    if (!/^[a-z' -]+$/.test(p)) return Promise.reject(new Error('O dicionário sem IA só aceita palavras em inglês. Use o botão do Google Tradutor abaixo.'));
    return fetch('https://api.dictionaryapi.dev/api/v2/entries/en/' + encodeURIComponent(p)).then(function (r) {
      if (r.status === 404) throw new Error('Não achei essa palavra no dicionário gratuito. Confira a escrita ou use o Google Tradutor.');
      if (!r.ok) throw new Error('O dicionário gratuito não respondeu agora.');
      return r.json();
    }).then(function (j) {
      var e = j[0] || {};
      var fon = e.phonetic || ((e.phonetics || []).filter(function (f) { return f.text; })[0] || {}).text || '';
      var audio = ((e.phonetics || []).filter(function (f) { return f.audio; })[0] || {}).audio || '';
      var defs = [], exemplos = [], classes = [];
      (e.meanings || []).forEach(function (m) {
        classes.push(CLASSES[m.partOfSpeech] || m.partOfSpeech);
        (m.definitions || []).slice(0, 2).forEach(function (d) {
          if (defs.length < 4) defs.push(d.definition);
          if (d.example && exemplos.length < 2) exemplos.push({ en: d.example, pt: '' });
        });
      });
      return { palavra: e.word || p, pronuncia: fon, classe: classes.filter(function (c, i) { return classes.indexOf(c) === i; }).join(', '), traducoes: [], definicoes: defs, exemplos: exemplos, dica: '', audio: audio, livre: true };
    });
  }
  function buscar(palavra, contexto) {
    var k = chave(palavra);
    if (!k) return Promise.reject(new Error('Digite uma palavra.'));
    if (dic[k]) return Promise.resolve(dic[k]);
    if (A.cfg().dicionario === 'livre' || !A.temIA()) return buscarLivre(palavra);
    var pedido = 'Dicionário de inglês para uma brasileira de nível ' + A.cfg().nivel + '. Explique a palavra ou expressão "' + palavra + '"' +
      (contexto ? ' como ela aparece nesta frase: "' + contexto + '"' : '') + '. Se ela escreveu em português, dê a palavra em inglês.\n' +
      'palavra: a palavra em inglês na forma de dicionário. pronuncia: como se fala, escrito como se lê em português (ex.: think = fink com a língua entre os dentes; seja simples). ' +
      'classe: em português (substantivo, verbo, adjetivo, expressão...). traducoes: 1 a 4 traduções, a mais comum primeiro. exemplos: 2 frases curtas e naturais com tradução. ' +
      'dica: um macete curto ou erro comum de brasileiros (ou texto vazio). Não use markdown.';
    return A.geminiJson('', [{ role: 'user', parts: [{ text: pedido }] }], ESQUEMA_VERBETE, 900).catch(function (e) {
      // sem cota ou sem resposta da IA: cai no dicionário gratuito
      return buscarLivre(palavra).then(function (v) { v.avisoIA = e.message; return { __livre: v }; });
    }).then(function (j) {
      if (j && j.__livre) return j.__livre;
      if (!j || !String(j.palavra || '').trim() || !Array.isArray(j.traducoes) || !j.traducoes.length) throw new Error('Não achei essa palavra. Confira a escrita.');
      j.exemplos = (j.exemplos || []).filter(function (e) { return e && e.en; }).slice(0, 3);
      j.consultada = A.hoje();
      dic[k] = j; dic[chave(j.palavra)] = j;
      var ks = Object.keys(dic);
      if (ks.length > 600) ks.slice(0, ks.length - 600).forEach(function (x) { delete dic[x]; });
      A.guardar('dicionario', dic);
      return j;
    });
  }
  function linkTradutor(p) {
    var pt = /[à-úç]/i.test(p);
    return 'https://translate.google.com/?sl=' + (pt ? 'pt' : 'auto') + '&tl=' + (pt ? 'en' : 'pt') + '&text=' + encodeURIComponent(p) + '&op=translate';
  }
  function botaoTradutor(p) {
    var a = el('a', 'secundario mini botao-link', '🌐 Abrir no Google Tradutor');
    a.href = linkTradutor(p); a.target = '_blank'; a.rel = 'noopener';
    return a;
  }
  function mostrarVerbete(area, v) {
    var card = el('div', 'slide verbete');
    var topo = el('div', 'verbete-topo');
    var t = el('div');
    t.appendChild(el('h2', 'slide-titulo', v.palavra));
    t.appendChild(el('p', 'nota', v.classe + (v.pronuncia ? ' · fala-se: ' + v.pronuncia : '')));
    var ouvir = el('button', 'ouvir-grande', '🔊');
    ouvir.onclick = function () {
      if (v.audio) { try { new Audio(v.audio).play().catch(function () { A.falar(v.palavra); }); return; } catch (e) {} }
      A.falar(v.palavra);
    };
    topo.appendChild(t); topo.appendChild(ouvir);
    card.appendChild(topo);
    if (v.traducoes.length) card.appendChild(el('p', 'slide-texto', v.traducoes.join(', ')));
    if (v.definicoes && v.definicoes.length) {
      var ol = el('ol', 'definicoes');
      v.definicoes.forEach(function (d) { ol.appendChild(el('li', null, d)); });
      card.appendChild(ol);
    }
    if (v.exemplos.length) {
      var ul = el('ul', 'expressoes');
      v.exemplos.forEach(function (e) {
        var li = el('li', 'expr');
        var tx = el('div', 'expr-txt'); tx.appendChild(el('strong', null, e.en)); tx.appendChild(el('span', null, e.pt));
        var b = el('button', 'ouvir-grande', '🔊'); b.onclick = function () { A.falar(e.en); };
        li.appendChild(tx); li.appendChild(b); ul.appendChild(li);
      });
      card.appendChild(ul);
    }
    if (v.dica) card.appendChild(el('p', 'slide-dica', '💡 ' + v.dica));
    var acoes = el('div', 'slide-acoes');
    if (v.traducoes.length) {
      var add = el('button', 'secundario mini', '➕ Pôr na revisão');
      add.onclick = function () { A.novoCartao(v.traducoes[0], v.palavra, 'palavra'); add.disabled = true; add.textContent = '✓ Está na revisão'; };
      acoes.appendChild(add);
    }
    acoes.appendChild(botaoTradutor(v.palavra));
    card.appendChild(acoes);
    if (v.livre) card.appendChild(el('p', 'nota', 'Dicionário gratuito sem IA: definições em inglês e pronúncia gravada.' + (v.avisoIA ? ' (A IA não respondeu: ' + v.avisoIA + ')' : '') + ' Para a tradução, use o Google Tradutor.'));
    area.appendChild(card);
  }
  function abrirDicionario(palavra, contexto) {
    var c = abrir('Dicionário');
    var linha = el('form', 'dic-busca');
    var inp = el('input'); inp.type = 'search'; inp.placeholder = 'Palavra em inglês ou português'; inp.value = palavra || ''; inp.autocomplete = 'off';
    var ir = el('button', 'grande mini', 'Buscar'); ir.type = 'submit';
    linha.appendChild(inp); linha.appendChild(ir);
    c.appendChild(linha);
    var res = el('div'); c.appendChild(res);
    var listarRecentes = function () {
      res.innerHTML = '';
      var vistos = {}, recentes = [];
      Object.keys(dic).reverse().forEach(function (k) { var v = dic[k]; if (!vistos[v.palavra]) { vistos[v.palavra] = 1; recentes.push(v); } });
      if (!recentes.length) { res.appendChild(el('p', 'nota', 'Dica: na conversa, toque em qualquer palavra da professora para ver o significado aqui.')); return; }
      res.appendChild(el('p', 'atv-rotulo', 'Consultadas'));
      var chips = el('div', 'chips-palavras');
      recentes.slice(0, 30).forEach(function (v) {
        var b = el('button', 'chip-palavra', v.palavra);
        b.onclick = function () { inp.value = v.palavra; procurar(); };
        chips.appendChild(b);
      });
      res.appendChild(chips);
    };
    var procurar = function (ctx) {
      var p = inp.value.trim();
      if (!p) { listarRecentes(); return; }
      res.innerHTML = ''; res.appendChild(el('p', 'atv-carregando', 'Procurando…'));
      buscar(p, ctx).then(function (v) { res.innerHTML = ''; mostrarVerbete(res, v); })
        .catch(function (e) { res.innerHTML = ''; res.appendChild(el('p', 'atv-carregando', e.message)); res.appendChild(botaoTradutor(p)); });
    };
    linha.onsubmit = function (ev) { ev.preventDefault(); inp.blur(); procurar(); };
    if (palavra) procurar(contexto); else { listarRecentes(); setTimeout(function () { inp.focus(); }, 200); }
  }
  // texto da professora com cada palavra tocável
  function textoTocavel(alvo, texto) {
    var partes = String(texto).split(/([A-Za-z][A-Za-z'’-]*)/);
    partes.forEach(function (p, i) {
      if (i % 2 === 1) {
        var s = el('span', 'pal', p);
        s.onclick = function (ev) { ev.stopPropagation(); abrirDicionario(p, texto.length < 300 ? texto : ''); };
        alvo.appendChild(s);
      } else if (p) alvo.appendChild(document.createTextNode(p));
    });
  }

  /* =========================================================
     Para assistir e ouvir
     ========================================================= */
  // nível mínimo recomendado; tipo; por que ajuda; como usar
  var MIDIA = [
    ['Extra English', 'série', 'A1', 'Sitcom feita para quem está aprendendo: fala devagar e com vocabulário do dia a dia.', 'Assista com legenda em inglês.'],
    ['Peppa Pig', 'desenho', 'A1', 'Frases curtas e claras, sotaque britânico, episódios de 5 minutos.', 'Repita as falas em voz alta.'],
    ['BBC Learning English: 6 Minute English', 'podcast', 'A2', 'Seis minutos sobre um assunto, com o vocabulário explicado.', 'Ouça no caminho do trabalho.'],
    ['Easy English', 'canal no YouTube', 'A2', 'Entrevistas curtas na rua, com legenda em inglês e português.', 'Pause e repita respostas curtas.'],
    ['Toy Story', 'filme', 'A2', 'Diálogos simples e uma história que você provavelmente já conhece.', 'Veja primeiro com legenda em português, depois em inglês.'],
    ['Paddington', 'filme', 'A2', 'Inglês britânico educado e claro, ótimo para frases de cortesia.', 'Anote 5 expressões novas.'],
    ['English with Lucy', 'canal no YouTube', 'A2', 'Aulas curtas de vocabulário, gramática e pronúncia britânica.', 'Escolha um vídeo por semana.'],
    ['Friends', 'série', 'B1', 'Conversas do dia a dia entre amigos, piadas que ensinam expressões comuns.', 'Episódios de 20 minutos: um por dia.'],
    ['Modern Family', 'série', 'B1', 'Família falando de rotina, trabalho e escola, com muito inglês natural.', 'Legenda em inglês desde o começo.'],
    ['Emily in Paris', 'série', 'B1', 'Inglês de trabalho e de viagem, com uma americana se virando no exterior.', 'Repare nas frases de reunião.'],
    ['The Incredible Dr. Pol', 'reality', 'B1', 'Rotina de um veterinário: vocabulário de consulta, animais e tutores.', 'Anote os termos veterinários.'],
    ['The Devil Wears Prada', 'filme', 'B1', 'Ambiente de escritório, pedidos e conversas rápidas de trabalho.', 'Veja duas vezes: a segunda sem legenda em português.'],
    ['All Ears English', 'podcast', 'B1', 'Inglês americano de conversa, com dicas para soar natural.', 'Ouça em velocidade normal e depois repita.'],
    ['Rachel’s English', 'canal no YouTube', 'B1', 'Pronúncia americana explicada em detalhes: sons, ritmo e entonação.', 'Treine um som por semana.'],
    ['Brooklyn Nine-Nine', 'série', 'B1', 'Comédia rápida e divertida, com gírias do inglês americano.', 'Use legenda em inglês.'],
    ['All Creatures Great and Small', 'série', 'B2', 'Drama sobre veterinários no interior da Inglaterra: vocabulário da profissão e sotaque britânico.', 'Ótima para a área veterinária.'],
    ['Ted Lasso', 'série', 'B2', 'Americano na Inglaterra: dá para comparar os dois sotaques.', 'Repare nas diferenças de vocabulário.'],
    ['The Office', 'série', 'B2', 'Humor de escritório, muito inglês de trabalho e reuniões.', 'Legenda em inglês.'],
    ['TED Talks', 'palestras', 'B2', 'Palestras curtas sobre todos os assuntos, com transcrição.', 'Escolha temas do seu interesse.'],
    ['Planet Money (NPR)', 'podcast', 'B2', 'Economia e mercado explicados de forma leve e com histórias.', 'Para quem gosta de finanças.'],
    ['Planet Earth', 'documentário', 'B2', 'Narração clara e pausada sobre natureza e animais.', 'Vocabulário de animais e ambientes.'],
    ['The Big Short', 'filme', 'C1', 'Mercado financeiro e a crise de 2008, com muito vocabulário técnico.', 'Veja com legenda em inglês.'],
    ['Suits', 'série', 'C1', 'Inglês jurídico e de negociação, falado bem rápido.', 'Ótimo para treinar o ouvido.'],
    ['Luke’s English Podcast', 'podcast', 'C1', 'Episódios longos sobre cultura, língua e humor britânico.', 'Para ouvir sem pressa.'],
    ['Músicas: Ed Sheeran, Adele, Jack Johnson', 'música', 'A2', 'Cantores com dicção clara e letras do dia a dia.', 'Procure a letra e cante junto; o site LyricsTraining transforma músicas em exercícios.']
  ];
  var ORDEM = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
  function linkBusca(titulo, tipo) {
    var q = encodeURIComponent(titulo + (tipo === 'podcast' ? ' podcast' : tipo.indexOf('YouTube') >= 0 ? '' : ' ' + tipo));
    return tipo.indexOf('YouTube') >= 0 || tipo === 'podcast' || tipo === 'palestras' || tipo === 'desenho'
      ? 'https://www.youtube.com/results?search_query=' + q
      : 'https://www.google.com/search?q=' + encodeURIComponent(titulo + ' onde assistir');
  }
  function cartaoMidia(m) {
    var d = el('div', 'cartao-ini midia');
    var t = el('div', 'midia-txt');
    t.appendChild(el('small', 'rotulo-mini', m[1] + ' · a partir do ' + m[2]));
    t.appendChild(el('h2', null, m[0]));
    t.appendChild(el('p', null, m[3]));
    t.appendChild(el('p', 'nota', '👉 ' + m[4]));
    d.appendChild(t);
    if (m[1] !== 'música') {
      var a = el('a', 'link-pequeno', 'Procurar');
      a.href = linkBusca(m[0], m[1]); a.target = '_blank'; a.rel = 'noopener';
      d.appendChild(a);
    }
    return d;
  }
  function abrirMidia(filtro) {
    var c = abrir('Para assistir e ouvir');
    var nivel = A.cfg().nivel, idx = ORDEM.indexOf(nivel === 'C2' ? 'C1' : nivel);
    c.appendChild(el('p', 'nota', 'Sugestões para o seu nível (' + nivel + ') e um pouco acima. Assistir com legenda em inglês é um dos jeitos mais rápidos de destravar o ouvido.'));
    var tipos = [['tudo', 'Tudo'], ['série', 'Séries'], ['filme', 'Filmes'], ['podcast', 'Podcasts'], ['YouTube', 'YouTube']];
    var chips = el('div', 'chips-nivel');
    tipos.forEach(function (t) {
      var b = el('button', 'chip-nivel' + ((filtro || 'tudo') === t[0] ? ' sel' : ''), t[1]);
      b.onclick = function () { abrirMidia(t[0]); };
      chips.appendChild(b);
    });
    c.appendChild(chips);
    var lista = MIDIA.filter(function (m) {
      var ok = ORDEM.indexOf(m[2]) <= idx + 1;
      if (filtro && filtro !== 'tudo') ok = ok && m[1].indexOf(filtro) >= 0;
      return ok;
    }).sort(function (a, b) { return Math.abs(ORDEM.indexOf(a[2]) - idx) - Math.abs(ORDEM.indexOf(b[2]) - idx); });
    lista.forEach(function (m) { c.appendChild(cartaoMidia(m)); });
    rodape([botao('✨ Sugerir algo para mim', 'grande', sugerirParaMim)]);
  }
  function sugerirParaMim() {
    if (!A.temIA()) { A.avisoToast('Precisa de internet e da chave do Google.'); return; }
    var c = abrir('Sugestões para você', function () { abrirMidia(); });
    carregando('Pensando no que combina com você…');
    var p = A.perfil(), cfg = A.cfg();
    var pedido = 'Sugira 4 filmes, séries, podcasts ou canais do YouTube REAIS e conhecidos, em inglês, para uma brasileira de nível ' + cfg.nivel +
      ' aprendendo inglês. Objetivos: ' + (cfg.objetivos || 'conversa e viagem') + '. Interesses: ' + ([cfg.interesses].concat(p.gostos || []).filter(Boolean).join(', ') || 'variados') +
      '. Profissão e áreas de interesse podem incluir veterinária e mercado financeiro. Evite: ' + MIDIA.map(function (m) { return m[0]; }).join(', ') +
      '. Para cada um: titulo (nome original), tipo (série, filme, podcast, canal no YouTube ou documentário), nivel (A1 a C1), porque (1 frase em português), dica (1 frase em português de como usar para estudar). Só sugira títulos que você tem certeza de que existem.';
    A.geminiJson('', [{ role: 'user', parts: [{ text: pedido }] }], {
      type: 'OBJECT', properties: { itens: { type: 'ARRAY', items: { type: 'OBJECT', properties: {
        titulo: { type: 'STRING' }, tipo: { type: 'STRING' }, nivel: { type: 'STRING' }, porque: { type: 'STRING' }, dica: { type: 'STRING' } },
        required: ['titulo', 'tipo', 'nivel', 'porque', 'dica'] } } }, required: ['itens']
    }, 1200).then(function (j) {
      c.innerHTML = '';
      (j.itens || []).filter(function (x) { return x && x.titulo; }).slice(0, 4).forEach(function (x) {
        c.appendChild(cartaoMidia([x.titulo, x.tipo || 'série', ORDEM.indexOf(x.nivel) >= 0 ? x.nivel : cfg.nivel, x.porque, x.dica]));
      });
      if (!c.children.length) c.appendChild(el('p', 'atv-carregando', 'Não consegui sugerir agora. Tente de novo.'));
      rodape([botao('‹ Lista', 'secundario', function () { abrirMidia(); }), botao('Outras sugestões', 'grande', sugerirParaMim)]);
    }).catch(function (e) {
      c.innerHTML = ''; c.appendChild(el('p', 'atv-carregando', e.message || 'Não consegui sugerir agora.'));
      rodape([botao('‹ Lista', 'secundario', function () { abrirMidia(); })]);
    });
  }

  /* =========================================================
     Leituras: textos curtos com áudio, tradução por frase e perguntas
     ========================================================= */
  function L(id, nivel, titulo, frases, perguntas) { return { id: id, nivel: nivel, titulo: titulo, frases: frases, perguntas: perguntas }; }
  function Q(enunciado, opcoes, correta, explicacao) { return { tipo: 'escolha', enunciado: enunciado, frase: '', opcoes: opcoes, correta: correta, explicacao: explicacao || '' }; }
  var LEITURAS = [
    L('l-a1-1', 'A1', 'Meet Ana', [
      ['Hi! My name is Ana.', 'Oi! Meu nome é Ana.'], ['I’m thirty-two years old.', 'Tenho trinta e dois anos.'],
      ['I’m from São Paulo, in Brazil.', 'Sou de São Paulo, no Brasil.'], ['I’m a vet and I work at an animal hospital.', 'Sou veterinária e trabalho num hospital de animais.'],
      ['My husband is Pedro.', 'Meu marido é o Pedro.'], ['He’s a teacher.', 'Ele é professor.'],
      ['We have two dogs, Mel and Bolt.', 'Temos dois cachorros, a Mel e o Bolt.'], ['I’m happy, but I’m very busy!', 'Sou feliz, mas estou muito ocupada!']
    ], [
      Q('How old is Ana?', ['32', '23', '30', '42'], 0, 'I’m thirty-two years old.'),
      Q('What does Ana do?', ['She’s a vet.', 'She’s a teacher.', 'She’s a doctor.', 'She’s a student.'], 0, 'I’m a vet.'),
      Q('Who is Pedro?', ['Her husband.', 'Her brother.', 'Her dog.', 'Her father.'], 0, 'My husband is Pedro.')
    ]),
    L('l-a1-2', 'A1', 'My family', [
      ['This is my family.', 'Esta é a minha família.'], ['My mother’s name is Lúcia.', 'O nome da minha mãe é Lúcia.'],
      ['She’s a nurse.', 'Ela é enfermeira.'], ['My father is Carlos.', 'Meu pai é o Carlos.'],
      ['He isn’t a doctor. He’s an engineer.', 'Ele não é médico. É engenheiro.'], ['I have one sister and one brother.', 'Tenho uma irmã e um irmão.'],
      ['My sister’s name is Julia. She’s a student.', 'O nome da minha irmã é Julia. Ela é estudante.'], ['Her favorite color is purple.', 'A cor favorita dela é roxo.']
    ], [
      Q('What does the mother do?', ['She’s a nurse.', 'She’s a doctor.', 'She’s an engineer.', 'She’s a student.'], 0),
      Q('Is the father a doctor?', ['No, he isn’t.', 'Yes, he is.', 'Yes, she is.', 'No, she isn’t.'], 0, 'He isn’t a doctor. He’s an engineer.'),
      Q('What is Julia’s favorite color?', ['Purple', 'Pink', 'Blue', 'Red'], 0)
    ]),
    L('l-a1-3', 'A1', 'A small hotel', [
      ['The hotel is small, but it’s very nice.', 'O hotel é pequeno, mas é muito bom.'], ['There are ten rooms.', 'Tem dez quartos.'],
      ['In my room, there is a big bed and a small table.', 'No meu quarto, tem uma cama grande e uma mesa pequena.'],
      ['There isn’t a TV, but there is Wi-Fi.', 'Não tem TV, mas tem wi-fi.'], ['The bathroom is next to the bedroom.', 'O banheiro fica ao lado do quarto.'],
      ['There’s a café in front of the hotel.', 'Tem um café na frente do hotel.'], ['The coffee there is cheap and good.', 'O café lá é barato e bom.']
    ], [
      Q('How many rooms are there?', ['Ten', 'Two', 'Twelve', 'One'], 0),
      Q('Is there a TV in the room?', ['No, there isn’t.', 'Yes, there is.', 'Yes, there are.', 'No, it isn’t.'], 0),
      Q('Where is the café?', ['In front of the hotel.', 'Next to the bathroom.', 'Behind the hotel.', 'In the room.'], 0)
    ]),
    L('l-a1-4', 'A1', 'Pedro’s day', [
      ['Pedro wakes up at six o’clock.', 'Pedro acorda às seis horas.'], ['He takes a shower and has breakfast.', 'Ele toma banho e toma café da manhã.'],
      ['He goes to work by bus.', 'Ele vai trabalhar de ônibus.'], ['He teaches English at a school.', 'Ele ensina inglês numa escola.'],
      ['He has lunch at twelve thirty.', 'Ele almoça ao meio-dia e meia.'], ['In the evening, he goes to the gym.', 'À noite, ele vai à academia.'],
      ['He doesn’t watch TV. He reads books.', 'Ele não assiste TV. Ele lê livros.'], ['He goes to bed at ten.', 'Ele vai dormir às dez.']
    ], [
      Q('How does Pedro go to work?', ['By bus.', 'By car.', 'By bike.', 'On foot.'], 0),
      Q('What time does he have lunch?', ['12:30', '12:00', '1:30', '6:00'], 0),
      Q('What does he do in the evening?', ['He goes to the gym.', 'He watches TV.', 'He goes to bed.', 'He teaches English.'], 0)
    ]),
    L('l-a1-5', 'A1', 'At the café', [
      ['Waiter: Good morning! What can I get you?', 'Garçom: Bom dia! O que vai querer?'],
      ['Ana: Hi! I’d like a large cappuccino, please.', 'Ana: Oi! Eu queria um cappuccino grande, por favor.'],
      ['Waiter: For here or to go?', 'Garçom: Para comer aqui ou para viagem?'], ['Ana: To go, please. And a piece of cake.', 'Ana: Para viagem, por favor. E um pedaço de bolo.'],
      ['Waiter: Anything else?', 'Garçom: Mais alguma coisa?'], ['Ana: No, that’s all. How much is it?', 'Ana: Não, é só isso. Quanto é?'],
      ['Waiter: It’s eight fifty.', 'Garçom: São oito e cinquenta.'], ['Ana: Can I pay by card?', 'Ana: Posso pagar com cartão?'], ['Waiter: Sure!', 'Garçom: Claro!']
    ], [
      Q('What size is the cappuccino?', ['Large', 'Small', 'Medium', 'Extra small'], 0),
      Q('Does Ana eat at the café?', ['No, it’s to go.', 'Yes, it’s for here.', 'Yes, at a table.', 'She doesn’t order.'], 0),
      Q('How much is it?', ['$8.50', '$5.80', '$18.50', '$8.15'], 0)
    ])
  ];
  function todasLeituras() { return LEITURAS.concat(leiturasIA); }
  function abrirLeituras() {
    var c = abrir('Leituras');
    var nivel = A.cfg().nivel === 'C2' ? 'C1' : A.cfg().nivel;
    c.appendChild(el('p', 'nota', 'Textos curtos para ler, ouvir e entender. Toque numa frase para ver a tradução. No fim, 3 perguntas.'));
    var lista = todasLeituras().slice().sort(function (a, b) { return (a.nivel === nivel ? 0 : 1) - (b.nivel === nivel ? 0 : 1); });
    lista.forEach(function (l) {
      var b = el('button', 'item-aula' + (leiturasFeitas[l.id] ? ' feita' : ''));
      b.appendChild(el('span', 'item-num', leiturasFeitas[l.id] ? '✓' : l.nivel));
      var t = el('span', 'item-txt'); t.appendChild(el('strong', null, l.titulo)); t.appendChild(el('small', null, l.frases.length + ' frases' + (l.ia ? ' · criada pela IA' : '')));
      b.appendChild(t); b.appendChild(el('span', 'item-seta', '›'));
      b.onclick = function () { lerTexto(l); };
      c.appendChild(b);
    });
    rodape([botao('✨ Nova leitura sobre um assunto', 'grande', novaLeitura)]);
  }
  var narrando = 0;
  function lerTexto(l) {
    var c = abrir(l.titulo, abrirLeituras);
    c.appendChild(el('p', 'atv-rotulo', l.nivel + ' · leitura'));
    var txt = el('div', 'slide leitura');
    l.frases.forEach(function (f) {
      var p = el('p', 'frase-leitura');
      p.appendChild(el('span', 'frase-en', f[0]));
      var trad = el('span', 'frase-pt', f[1]); trad.hidden = true;
      p.appendChild(trad);
      p.onclick = function () { trad.hidden = !trad.hidden; if (!trad.hidden) A.falar(f[0]); };
      txt.appendChild(p);
    });
    c.appendChild(txt);
    var ouvir = el('button', 'secundario mini', '🔊 Ouvir o texto');
    ouvir.onclick = function () {
      if (ouvir.dataset.on) { narrando++; A.pararFala(); ouvir.dataset.on = ''; ouvir.textContent = '🔊 Ouvir o texto'; return; }
      var meu = ++narrando; ouvir.dataset.on = '1'; ouvir.textContent = '⏹ Parar';
      var k = 0;
      var seguir = function () {
        if (meu !== narrando) return;
        if (k >= l.frases.length) { ouvir.dataset.on = ''; ouvir.textContent = '🔊 Ouvir o texto'; return; }
        A.falar(l.frases[k++][0]).then(function () { setTimeout(seguir, 300); });
      };
      seguir();
    };
    c.appendChild(ouvir);
    rodape([botao('Responder às perguntas ›', 'grande', function () { narrando++; A.pararFala(); perguntas(l); })]);
  }
  function perguntas(l) {
    var i = 0, acertos = 0;
    var passo = function () {
      var c = abrir(l.titulo, function () { lerTexto(l); });
      if (i >= l.perguntas.length) {
        leiturasFeitas[l.id] = { data: A.hoje(), acertos: acertos }; A.guardar('leiturasFeitas', leiturasFeitas);
        A.registrarEstudo();
        c.appendChild(el('div', 'atv-fim-emoji', acertos === l.perguntas.length ? '🌟' : '📖'));
        c.appendChild(el('h2', 'atv-pergunta', 'Leitura concluída!'));
        c.appendChild(el('p', null, 'Você acertou ' + acertos + ' de ' + l.perguntas.length + '.'));
        rodape([botao('Ler de novo', 'secundario', function () { lerTexto(l); }), botao('Outras leituras', 'grande', abrirLeituras)]);
        return;
      }
      c.appendChild(el('p', 'atv-rotulo', 'Pergunta ' + (i + 1) + ' de ' + l.perguntas.length));
      A.renderExercicio(c, l.perguntas[i], function (ok) { if (ok) acertos++; i++; passo(); }, $('extraRodape'));
    };
    passo();
  }
  function novaLeitura() {
    if (!A.temIA()) { A.avisoToast('Precisa de internet e da chave do Google.'); return; }
    var c = abrir('Nova leitura', abrirLeituras);
    c.appendChild(el('p', null, 'Sobre o que você quer ler? (em português mesmo)'));
    var f = el('form', 'dic-busca');
    var inp = el('input'); inp.placeholder = 'ex.: viagem para Nova York, cuidar de gatos'; inp.value = A.cfg().interesses || '';
    var ir = el('button', 'grande mini', 'Criar'); ir.type = 'submit';
    f.appendChild(inp); f.appendChild(ir); c.appendChild(f);
    f.onsubmit = function (ev) {
      ev.preventDefault();
      var tema = inp.value.trim() || 'dia a dia';
      carregando('Escrevendo um texto para você…');
      var nivel = A.cfg().nivel === 'C2' ? 'C1' : A.cfg().nivel;
      var n = { A1: '6 a 8', A2: '8 a 10', B1: '10 a 12', B2: '12 a 14', C1: '12 a 16' }[nivel] || '8 a 10';
      var pedido = 'Escreva um texto em inglês de nível ' + nivel + ' (CEFR) sobre: ' + tema + '. Use só vocabulário e gramática desse nível. ' +
        'O texto tem ' + n + ' frases, divididas em frases (en) com tradução natural em português (pt). Dê um titulo curto em inglês. ' +
        'Crie 3 perguntas de compreensão em inglês simples sobre o texto, cada uma com 4 opcoes curtas e diferentes, correta = índice 0 a 3, e explicacao curta em português citando o trecho. Não use markdown.';
      A.geminiJson('', [{ role: 'user', parts: [{ text: pedido }] }], {
        type: 'OBJECT', properties: {
          titulo: { type: 'STRING' },
          frases: { type: 'ARRAY', items: { type: 'OBJECT', properties: { en: { type: 'STRING' }, pt: { type: 'STRING' } }, required: ['en', 'pt'] } },
          perguntas: { type: 'ARRAY', items: { type: 'OBJECT', properties: { enunciado: { type: 'STRING' }, opcoes: { type: 'ARRAY', items: { type: 'STRING' } }, correta: { type: 'INTEGER' }, explicacao: { type: 'STRING' } }, required: ['enunciado', 'opcoes', 'correta', 'explicacao'] } }
        }, required: ['titulo', 'frases', 'perguntas']
      }, 2500).then(function (j) {
        var frases = (j.frases || []).filter(function (x) { return x && x.en; }).map(function (x) { return [String(x.en).trim(), String(x.pt || '').trim()]; });
        var pq = (j.perguntas || []).filter(function (q) {
          return q && q.enunciado && Array.isArray(q.opcoes) && q.opcoes.length === 4 && new Set(q.opcoes.map(function (o) { return String(o).toLowerCase(); })).size === 4 && q.correta >= 0 && q.correta <= 3;
        }).map(function (q) { return Q(q.enunciado, q.opcoes.map(String), q.correta, q.explicacao); });
        if (frases.length < 4 || pq.length < 2) throw new Error('O texto veio incompleto. Tente de novo.');
        var l = L('l-ia-' + Date.now(), nivel, String(j.titulo || tema).trim(), frases, pq.slice(0, 3)); l.ia = true;
        leiturasIA.unshift(l); leiturasIA = leiturasIA.slice(0, 30); A.guardar('leiturasIA', leiturasIA);
        lerTexto(l);
      }).catch(function (e) { carregando(e.message || 'Não consegui criar agora.'); rodape([botao('Tentar de novo', 'grande', novaLeitura)]); });
    };
  }

  /* =========================================================
     Painel de progresso
     ========================================================= */
  function abrirPainel() {
    var c = abrir('Meu progresso');
    var r = A.resumoProgresso();
    var grade = el('div', 'painel-grade');
    [['🔥', r.sequencia, 'dias seguidos'], ['🏆', r.recorde, 'recorde de dias'], ['📅', r.diasEstudados, 'dias de estudo'],
     ['💬', r.conversas, 'conversas'], ['🧳', r.missoes, 'missões feitas'], ['📚', r.aulas, 'aulas feitas'],
     ['📝', r.provas, 'provas aprovadas'], ['📖', Object.keys(leiturasFeitas).length, 'leituras'], ['🧠', r.palavras, 'palavras aprendidas']
    ].forEach(function (x) {
      var d = el('div', 'painel-item');
      d.appendChild(el('span', 'painel-ic', x[0])); d.appendChild(el('strong', null, String(x[1]))); d.appendChild(el('small', null, x[2]));
      grade.appendChild(d);
    });
    c.appendChild(grade);
    c.appendChild(el('h2', 'painel-titulo', 'Níveis'));
    r.niveis.forEach(function (n) {
      var d = el('div', 'painel-nivel' + (n.atual ? ' atual' : ''));
      var t = el('div', 'painel-nivel-topo');
      t.appendChild(el('strong', null, n.nivel + ' · ' + n.nome + (n.atual ? ' (seu nível)' : '')));
      t.appendChild(el('small', null, n.total ? n.feitas + '/' + n.total + ' aulas · ' + n.provas + '/' + n.modulos + ' provas' : 'em breve'));
      d.appendChild(t);
      var tr = el('span', 'mod-trilho'); var bar = el('span'); bar.style.width = (n.total ? Math.round((n.feitas + n.provas) / (n.total + n.modulos) * 100) : 0) + '%'; tr.appendChild(bar);
      d.appendChild(tr);
      c.appendChild(d);
    });
    if (r.erros.length) {
      c.appendChild(el('h2', 'painel-titulo', 'Erros que mais se repetem'));
      var ul = el('ul', 'expressoes');
      r.erros.forEach(function (e) {
        var li = el('li', 'expr'); var tx = el('div', 'expr-txt');
        tx.appendChild(el('strong', null, e.certo)); tx.appendChild(el('span', null, 'em vez de “' + e.errado + '” · ' + e.n + 'x'));
        li.appendChild(tx); ul.appendChild(li);
      });
      c.appendChild(ul);
    }
  }

  return {
    carregar: carregar, dadosBackup: dadosBackup, restaurar: restaurar, voltar: voltar,
    abrirDicionario: abrirDicionario, textoTocavel: textoTocavel, abrirMidia: abrirMidia,
    abrirLeituras: abrirLeituras, abrirPainel: abrirPainel
  };
};
