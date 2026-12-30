/* Aulas em módulos, exercícios, provas e quiz livre.
   O app.js chama window.criarAulas(A) passando as funções comuns (IA, voz, armazenamento, telas). */
window.criarAulas = function (A) {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var el = A.el;
  var CUR = window.CURRICULO || [];
  var PRONTAS = window.AULAS_PRONTAS || {};     // aulas escritas pela equipe (vêm dentro do app)
  var PROVAS = window.PROVAS_PRONTAS || {};     // provas escritas pela equipe, por módulo
  var cache = {};                          // id da aula: { slides, exercicios, criada }
  var prog = { aulas: {}, provas: {} };    // aulas[id] = {data, nota}; provas[modId] = {melhor, passou, data}
  var nivelAberto = '';
  var NOTA_MINIMA = 70;

  /* ---------- dados ---------- */
  function carregar() {
    return Promise.all([A.ler('aulasCache'), A.ler('progAulas')]).then(function (r) {
      if (r[0]) cache = r[0];
      if (r[1]) prog = Object.assign({ aulas: {}, provas: {} }, r[1]);
    });
  }
  function salvarCache() { A.guardar('aulasCache', cache); }
  function salvarProg() { A.guardar('progAulas', prog); }
  function dadosBackup() { return { progAulas: prog, aulasCache: cache }; }
  function restaurar(d) {
    prog = Object.assign({ aulas: {}, provas: {} }, d.progAulas || {});
    cache = d.aulasCache || {};
    salvarProg(); salvarCache();
  }

  function nivelDoAluno() { var n = A.cfg().nivel; return n === 'C2' ? 'C1' : (n || 'A1'); }
  function nivelObj(cod) { return CUR.filter(function (n) { return n.nivel === cod; })[0] || CUR[0]; }
  function info(idAula) {
    for (var i = 0; i < CUR.length; i++) {
      for (var j = 0; j < CUR[i].modulos.length; j++) {
        var m = CUR[i].modulos[j];
        for (var k = 0; k < m.aulas.length; k++) {
          var a = m.aulas[k];
          if (a[0] === idAula) return { id: a[0], titulo: a[1], gramatica: a[2], vocabulario: a[3], numero: k + 1, modulo: m, idxModulo: j, nivel: CUR[i] };
        }
      }
    }
    return null;
  }
  function moduloObj(modId) {
    for (var i = 0; i < CUR.length; i++) for (var j = 0; j < CUR[i].modulos.length; j++) {
      if (CUR[i].modulos[j].id === modId) return { modulo: CUR[i].modulos[j], idx: j, nivel: CUR[i] };
    }
    return null;
  }
  // todas as aulas ficam abertas; a prova marca o módulo como concluído (decisão de 30/12/2026)
  function liberado() { return true; }
  function aulasFeitas(mod) { return mod.aulas.filter(function (a) { return prog.aulas[a[0]]; }).length; }
  function proxima() {
    var n = nivelObj(nivelDoAluno());
    for (var j = 0; j < n.modulos.length; j++) {
      if (!liberado(n, j)) return null;
      var m = n.modulos[j];
      for (var k = 0; k < m.aulas.length; k++) if (!prog.aulas[m.aulas[k][0]]) return { aula: info(m.aulas[k][0]) };
      if (!(prog.provas[m.id] || {}).passou) return { prova: m.id, modulo: m };
    }
    return null;
  }
  function resumoAulas() {
    var feitas = Object.keys(prog.aulas).sort(function (a, b) { return String(prog.aulas[b].data).localeCompare(String(prog.aulas[a].data)); }).slice(0, 4);
    if (!feitas.length) return '';
    return 'Lessons the student studied recently in the app (practice these structures naturally when it fits): ' +
      feitas.map(function (id) { var i = info(id); return i ? i.titulo + ' (' + i.gramatica + ')' : ''; }).filter(Boolean).join('; ') + '.';
  }

  /* ---------- utilidades ---------- */
  function embaralhar(a) { return A.embaralhar(a); }
  function semPontuacao(s) { return String(s || '').toLowerCase().replace(/[’']/g, "'").replace(/[^a-z0-9' à-ú]/gi, ' ').replace(/\s+/g, ' ').trim(); }
  function palavrasFrase(f) { return String(f || '').trim().split(/\s+/).filter(Boolean); }
  function semelhanca(alvo, falado) {
    var a = semPontuacao(alvo).split(' ').filter(Boolean), f = semPontuacao(falado).split(' ');
    if (!a.length) return 0;
    var restantes = f.slice(), ok = 0;
    a.forEach(function (p) { var i = restantes.indexOf(p); if (i >= 0) { ok++; restantes.splice(i, 1); } });
    return ok / a.length;
  }
  function opcoesValidas(o, c) {
    return Array.isArray(o) && o.length === 4 && o.every(function (x) { return typeof x === 'string' && x.trim(); }) &&
      new Set(o.map(function (x) { return x.trim().toLowerCase(); })).size === 4 && Number.isInteger(c) && c >= 0 && c <= 3;
  }
  function exercicioValido(e) {
    if (!e || typeof e.tipo !== 'string') return false;
    var frase = String(e.frase || '').trim();
    switch (e.tipo) {
      case 'escolha': return !!String(e.enunciado || '').trim() && opcoesValidas(e.opcoes, e.correta);
      case 'completar': return /_{2,}/.test(frase) && opcoesValidas(e.opcoes, e.correta);
      case 'ouvir': return !!frase && opcoesValidas(e.opcoes, e.correta);
      case 'ordenar': var n = palavrasFrase(frase).length; return n >= 3 && n <= 11;
      case 'falar': return !!frase && palavrasFrase(frase).length <= 16;
    }
    return false;
  }
  function normalizarExercicio(e) {
    var x = Object.assign({}, e);
    x.frase = String(x.frase || '').trim().replace(/_{2,}/g, '___');
    x.enunciado = String(x.enunciado || '').trim();
    x.explicacao = String(x.explicacao || '').trim();
    if (x.opcoes) x.opcoes = x.opcoes.map(function (o) { return String(o).trim(); });
    return x;
  }
  function deQuestaoBanco(q) { return { tipo: 'escolha', enunciado: q.pergunta, opcoes: q.opcoes, correta: q.correta, explicacao: q.explicacao }; }

  var ESQUEMA_EXERCICIO = {
    type: 'OBJECT',
    properties: {
      tipo: { type: 'STRING', enum: ['escolha', 'completar', 'ordenar', 'ouvir', 'falar'] },
      enunciado: { type: 'STRING' }, frase: { type: 'STRING' },
      opcoes: { type: 'ARRAY', items: { type: 'STRING' } }, correta: { type: 'INTEGER' }, explicacao: { type: 'STRING' }
    },
    required: ['tipo', 'enunciado', 'frase', 'opcoes', 'correta', 'explicacao']
  };
  var REGRAS_EXERCICIOS =
    'Regras de cada tipo de exercício (enunciado e explicacao sempre em português, curtos):\n' +
    '- "escolha": pergunta de múltipla escolha em enunciado; opcoes com 4 alternativas diferentes; correta = índice de 0 a 3; frase vazia.\n' +
    '- "completar": frase em inglês com uma lacuna escrita como ___ ; enunciado = "Complete a frase" e, se ajudar, a tradução; opcoes com 4 alternativas para a lacuna; correta = índice.\n' +
    '- "ouvir": frase em inglês que o app vai ler em voz alta (curta); enunciado = a pergunta (por exemplo "O que você ouviu?" ou "O que significa?"); opcoes com 4 alternativas parecidas; correta = índice.\n' +
    '- "ordenar": frase em inglês correta de 3 a 9 palavras que a aluna vai montar a partir das palavras embaralhadas; enunciado = "Monte a frase:" seguido da tradução em português; opcoes vazio; correta = 0. A frase não pode ter outra ordem igualmente correta.\n' +
    '- "falar": frase curta em inglês para a aluna ler em voz alta; enunciado = "Fale em inglês:" seguido da tradução; opcoes vazio; correta = 0.\n' +
    'Só uma alternativa pode estar correta. Não use markdown.';

  function idiomaExplicacao(nivelCod) {
    return nivelCod === 'C1'
      ? 'As explicações dos slides são em inglês simples e claro, com a tradução de termos difíceis entre parênteses.'
      : 'As explicações dos slides são em português do Brasil, simples e acolhedoras, como um professor falando com a aluna; termos em inglês aparecem só nos exemplos e nas palavras estudadas.';
  }

  /* ---------- geração das aulas pela IA ---------- */
  var gerando = {};
  function pedidoAula(i) {
    var c = A.cfg();
    return 'Você é um professor experiente de inglês para brasileiros. Crie a aula "' + i.titulo + '" (aula ' + i.numero + ' do módulo "' + i.modulo.titulo + '", nível ' + i.nivel.nivel + ' – ' + i.nivel.nome + ').\n' +
      'Foco gramatical: ' + i.gramatica + '.\nVocabulário e situação: ' + i.vocabulario + '.\n' +
      'Aluna: objetivos ' + (c.objetivos || 'conversa e viagem') + (c.interesses ? '; gosta de ' + c.interesses : '') + '. Use exemplos ligados a isso quando fizer sentido.\n' +
      idiomaExplicacao(i.nivel.nivel) + '\n' +
      '- slides: de 5 a 7 slides. Cada slide tem titulo; explicacao com 2 a 4 frases curtas que serão lidas em voz alta (sem listas, sem símbolos, sem markdown); exemplos com 2 a 4 frases em inglês (en) e a tradução (pt); dica com um macete ou erro comum de brasileiros (ou texto vazio).\n' +
      '- O primeiro slide diz o que a aluna vai aprender e para que serve. Os do meio ensinam passo a passo, do mais simples ao mais difícil. O último resume a aula.\n' +
      '- Use só estruturas do nível da aula ou de aulas anteriores. Exemplos naturais, do dia a dia.\n' +
      '- exercicios: 8 exercícios sobre exatamente o que os slides ensinaram, nesta ordem: 2 "escolha", 2 "completar", 1 "ouvir", 2 "ordenar", 1 "falar".\n' + REGRAS_EXERCICIOS;
  }
  var ESQUEMA_AULA = {
    type: 'OBJECT',
    properties: {
      slides: { type: 'ARRAY', items: { type: 'OBJECT', properties: {
        titulo: { type: 'STRING' }, explicacao: { type: 'STRING' },
        exemplos: { type: 'ARRAY', items: { type: 'OBJECT', properties: { en: { type: 'STRING' }, pt: { type: 'STRING' } }, required: ['en', 'pt'] } },
        dica: { type: 'STRING' }
      }, required: ['titulo', 'explicacao', 'exemplos', 'dica'] } },
      exercicios: { type: 'ARRAY', items: ESQUEMA_EXERCICIO }
    },
    required: ['slides', 'exercicios']
  };
  function validarAula(j) {
    var slides = (j && j.slides || []).filter(function (s) {
      return s && String(s.titulo || '').trim() && String(s.explicacao || '').trim() && Array.isArray(s.exemplos);
    }).map(function (s) {
      return {
        titulo: String(s.titulo).trim(), explicacao: String(s.explicacao).replace(/[*_#`]/g, '').trim(),
        exemplos: s.exemplos.filter(function (e) { return e && String(e.en || '').trim(); }).slice(0, 4)
          .map(function (e) { return { en: String(e.en).trim(), pt: String(e.pt || '').trim() }; }),
        dica: String(s.dica || '').trim()
      };
    });
    var exs = (j && j.exercicios || []).filter(exercicioValido).map(normalizarExercicio);
    if (slides.length < 3 || exs.length < 4) throw new Error('A aula veio incompleta.');
    return { slides: slides.slice(0, 8), exercicios: exs.slice(0, 10), criada: A.hoje() };
  }
  function preparada(a) {
    return { slides: a.slides, exercicios: a.exercicios.filter(exercicioValido).map(normalizarExercicio), pronta: true };
  }
  function obterAula(id, refazer) {
    if (PRONTAS[id]) return Promise.resolve(preparada(PRONTAS[id]));
    if (cache[id] && !refazer) return Promise.resolve(cache[id]);
    if (gerando[id]) return gerando[id];
    if (!A.temIA()) return Promise.reject(new Error('Para abrir esta aula pela primeira vez, o celular precisa de internet e da chave do Google (em Ajustes). Depois ela fica salva e funciona sem internet.'));
    var i = info(id);
    var tentar = function () {
      return A.geminiJson('', [{ role: 'user', parts: [{ text: pedidoAula(i) }] }], ESQUEMA_AULA, 6000).then(validarAula);
    };
    gerando[id] = tentar().catch(tentar).then(function (aula) {
      cache[id] = aula; salvarCache(); delete gerando[id]; return aula;
    }, function (e) { delete gerando[id]; throw e; });
    return gerando[id];
  }
  function preCarregar(id) { if (id && !PRONTAS[id] && !cache[id] && A.temIA()) obterAula(id).catch(function () {}); }
  function aulaSeguinte(id) {
    var i = info(id); if (!i) return null;
    var m = i.modulo; return m.aulas[i.numero] ? m.aulas[i.numero][0] : null;
  }

  /* ---------- tela cheia das aulas ---------- */
  var narracao = 0;
  function pararNarracao() { narracao++; A.pararFala(); narrando(false); }
  var voltarPara = null;   // módulo para onde o botão voltar do celular leva
  function abrirTela() { $('telaAula').hidden = false; }
  function voltar() {
    if ($('telaAula').hidden) return false;
    if (voltarPara) abrirModulo(voltarPara); else fecharTela();
    return true;
  }
  function fecharTela() { pararNarracao(); aoMudarNarracao = null; pararEscuta(); $('telaAula').hidden = true; render(); A.renderInicio(); }
  $('btnFecharAula').onclick = fecharTela;
  function limpar() { aoMudarNarracao = null; $('aulaCorpo').innerHTML = ''; $('aulaRodape').innerHTML = ''; $('aulaRodape').hidden = true; $('aulaProgresso').innerHTML = ''; $('aulaCorpo').scrollTop = 0; }
  function carregando(txt) { limpar(); $('aulaCorpo').appendChild(el('p', 'atv-carregando', txt)); }
  function pontos(total, atual) {
    var p = $('aulaProgresso'); p.innerHTML = '';
    for (var k = 0; k < total; k++) p.appendChild(el('span', 'ponto' + (k < atual ? ' feito' : k === atual ? ' atual' : '')));
  }
  function rodape(botoes) {
    var r = $('aulaRodape'); r.innerHTML = ''; r.hidden = false;
    botoes.forEach(function (b) { if (b) r.appendChild(b); });
  }
  function botao(texto, classe, acao) { var b = el('button', classe || 'grande', texto); b.onclick = acao; return b; }

  /* ---------- módulo ---------- */
  function abrirModulo(modId) {
    var mo = moduloObj(modId); if (!mo) return;
    pararNarracao(); abrirTela(); limpar(); voltarPara = null;
    var c = $('aulaCorpo'), m = mo.modulo;
    c.appendChild(el('p', 'atv-rotulo', mo.nivel.nivel + ' · Módulo ' + (mo.idx + 1)));
    c.appendChild(el('h2', 'atv-pergunta', m.titulo));
    var lista = el('div', 'lista-aulas');
    m.aulas.forEach(function (a, k) {
      var feito = prog.aulas[a[0]];
      var b = el('button', 'item-aula' + (feito ? ' feita' : ''));
      b.appendChild(el('span', 'item-num', feito ? '✓' : String(k + 1)));
      var t = el('span', 'item-txt'); t.appendChild(el('strong', null, a[1])); t.appendChild(el('small', null, a[2]));
      b.appendChild(t);
      b.appendChild(el('span', 'item-seta', PRONTAS[a[0]] || cache[a[0]] ? '›' : '⬇'));
      b.onclick = function () { abrirAula(a[0]); };
      lista.appendChild(b);
    });
    c.appendChild(lista);
    var pv = prog.provas[m.id];
    var faltam = m.aulas.length - aulasFeitas(m);
    c.appendChild(el('p', 'nota', pv ? 'Prova: sua melhor nota foi ' + pv.melhor + '%' + (pv.passou ? ' ✓ módulo concluído.' : '. Precisa de ' + NOTA_MINIMA + '% para concluir o módulo.')
      : faltam ? 'Faça as ' + m.aulas.length + ' aulas e depois a prova. Com ' + NOTA_MINIMA + '% ou mais, o módulo fica concluído.' : 'Aulas feitas! Agora é a prova do módulo.'));
    if (m.aulas.some(function (a) { return !PRONTAS[a[0]]; })) c.appendChild(el('p', 'nota', '⬇ = aula provisória: é preparada pela IA na primeira vez que você abre (precisa de internet). A versão escrita pela equipe chega numa próxima atualização.'));
    rodape([botao('📝 Prova do módulo', faltam ? 'secundario' : 'grande', function () { abrirProva(m.id); })]);
  }

  /* ---------- aula: slides ---------- */
  function abrirAula(id) {
    pararNarracao(); abrirTela(); voltarPara = info(id).modulo.id;
    carregando(PRONTAS[id] || cache[id] ? 'Abrindo a aula…' : 'Preparando a aula… (só na primeira vez, leva alguns segundos)');
    obterAula(id).then(function (aula) {
      if ($('telaAula').hidden) return;
      var estado = { id: id, aula: aula, i: 0 };
      mostrarSlide(estado);
      preCarregar(aulaSeguinte(id));
    }).catch(function (e) {
      limpar();
      $('aulaCorpo').appendChild(el('p', 'atv-carregando', e.message));
      rodape([botao('Tentar de novo', 'grande', function () { abrirAula(id); }), botao('Voltar', 'secundario', function () { abrirModulo(info(id).modulo.id); })]);
    });
  }
  // narração: lê a explicação, os exemplos e a dica; para no botão, ao trocar de slide ou ao sair
  var aoMudarNarracao = null;
  function narrando(sim) { if (aoMudarNarracao) aoMudarNarracao(sim); }
  function narrar(slide) {
    var meu = ++narracao;
    var nivelCod = (info(slide._id) || {}).nivel;
    var sotaque = A.cfg().sotaque;
    var idioma = nivelCod && nivelCod.nivel === 'C1' ? sotaque : 'pt-BR';
    var fila = [[slide.titulo + '. ' + slide.explicacao, idioma]];
    if (slide.grade) fila.push([slide.grade.itens.map(function (g) { return g[0]; }).join(', '), sotaque]);
    slide.exemplos.forEach(function (e) { fila.push([e.en, sotaque]); });
    if (slide.dica) fila.push([slide.dica, idioma]);
    var seguir = function (k) {
      if (meu !== narracao) return;
      if (k >= fila.length) { narrando(false); return; }
      A.falar(fila[k][0], fila[k][1]).then(function () { setTimeout(function () { seguir(k + 1); }, 350); });
    };
    A.pararFala();
    narrando(true);
    setTimeout(function () { seguir(0); }, 150);
  }
  function mostrarSlide(st) {
    var c = $('aulaCorpo'); limpar();
    var info0 = info(st.id), s = st.aula.slides[st.i];
    s._id = st.id;
    pontos(st.aula.slides.length + 1, st.i);
    c.appendChild(el('p', 'atv-rotulo', info0.nivel.nivel + ' · ' + info0.titulo + ' · ' + (st.i + 1) + '/' + st.aula.slides.length));
    var card = el('div', 'slide');
    card.appendChild(el('h2', 'slide-titulo', s.titulo));
    card.appendChild(el('p', 'slide-texto', s.explicacao));
    if (s.grade) {
      var gr = el('div', 'grade-itens');
      gr.style.gridTemplateColumns = 'repeat(' + (s.grade.colunas || 4) + ', 1fr)';
      s.grade.itens.forEach(function (g) {
        var b = el('button', 'grade-item');
        b.appendChild(el('strong', null, g[0]));
        if (g[1]) b.appendChild(el('small', null, g[1]));
        b.onclick = function () { pararNarracao(); A.falar(g[2] || g[0]); };
        gr.appendChild(b);
      });
      card.appendChild(gr);
      card.appendChild(el('p', 'nota', 'Toque em cada item para ouvir.'));
    }
    if (s.exemplos.length) {
      var ul = el('ul', 'expressoes');
      s.exemplos.forEach(function (e) {
        var li = el('li', 'expr');
        var t = el('div', 'expr-txt'); t.appendChild(el('strong', null, e.en)); if (e.pt) t.appendChild(el('span', null, e.pt));
        var b = el('button', 'ouvir-grande', '🔊'); b.setAttribute('aria-label', 'Ouvir ' + e.en);
        b.onclick = function () { pararNarracao(); A.falar(e.en); };
        li.appendChild(t); li.appendChild(b); ul.appendChild(li);
      });
      card.appendChild(ul);
    }
    if (s.dica) card.appendChild(el('p', 'slide-dica', '💡 ' + s.dica));
    c.appendChild(card);
    var linha = el('div', 'slide-acoes');
    var narrarBtn = el('button', 'secundario mini', '🔊 Ouvir a explicação');
    aoMudarNarracao = function (sim) {
      narrarBtn.textContent = sim ? '⏹ Parar a voz' : '🔊 Ouvir a explicação';
      narrarBtn.classList.toggle('falando', sim);
      narrarBtn.dataset.falando = sim ? '1' : '';
    };
    narrarBtn.onclick = function () { if (narrarBtn.dataset.falando) pararNarracao(); else narrar(s); };
    var auto = el('label', 'auto-narrar');
    var chk = el('input'); chk.type = 'checkbox'; chk.checked = !!A.cfg().narrarAuto;
    chk.onchange = function () { A.cfg().narrarAuto = chk.checked; A.guardar('cfg', A.cfg()); if (!chk.checked) pararNarracao(); };
    auto.appendChild(chk); auto.appendChild(document.createTextNode(' Ler cada slide sozinho'));
    var refazer = el('button', 'link-pequeno', 'Algo errado nesta aula? Refazer');
    refazer.onclick = function () {
      A.abrirModal('Refazer a aula', 'A professora monta esta aula de novo do zero (precisa de internet). Seu progresso continua.', [
        { texto: 'Cancelar' },
        { texto: 'Refazer', classe: 'grande', acao: function () { pararNarracao(); carregando('Montando a aula de novo…'); obterAula(st.id, true).then(function (a) { st.aula = a; st.i = 0; mostrarSlide(st); }).catch(function (e) { A.avisoToast(e.message); abrirAula(st.id); }); } }
      ]);
    };
    linha.appendChild(narrarBtn); linha.appendChild(auto);
    c.appendChild(linha);
    if (!st.aula.pronta) c.appendChild(refazer);
    else {
      var erroB = el('button', 'link-pequeno', '⚑ Achei um erro neste slide');
      erroB.onclick = function () { pararNarracao(); A.reportarErro(info0.nivel.nivel + ' · ' + info0.titulo + ' · slide ' + (st.i + 1) + ' (' + s.titulo + ')'); };
      c.appendChild(erroB);
    }
    var ultimo = st.i === st.aula.slides.length - 1;
    rodape([
      st.i > 0 ? botao('‹ Voltar', 'secundario', function () { pararNarracao(); st.i--; mostrarSlide(st); }) : botao('‹ Módulo', 'secundario', function () { pararNarracao(); abrirModulo(info0.modulo.id); }),
      botao(ultimo ? 'Praticar ›' : 'Próximo ›', 'grande', function () {
        pararNarracao();
        if (ultimo) praticarAula(st); else { st.i++; mostrarSlide(st); }
      })
    ]);
    if (A.cfg().narrarAuto) narrar(s);
  }

  /* ---------- aula: exercícios ---------- */
  function praticarAula(st) {
    var info0 = info(st.id);
    rodarSequencia({
      rotulo: info0.titulo,
      itens: st.aula.exercicios,
      aoFim: function (acertos, total) {
        var nota = total ? Math.round(acertos / total * 100) : 100;
        var antes = prog.aulas[st.id];
        prog.aulas[st.id] = { data: A.hoje(), nota: Math.max(nota, antes ? antes.nota : 0) };
        salvarProg();
        // dois exemplos da aula viram cartões de revisão
        st.aula.slides.slice(1, 3).forEach(function (s) { var e = s.exemplos[0]; if (e && e.pt) A.novoCartao(e.pt, e.en, 'aula'); });
        A.registrarEstudo();
        limpar();
        var c = $('aulaCorpo');
        c.appendChild(el('div', 'atv-fim-emoji', nota >= 70 ? '🎉' : '💪'));
        c.appendChild(el('h2', 'atv-pergunta', 'Aula concluída!'));
        c.appendChild(el('p', null, total ? 'Você acertou ' + acertos + ' de ' + total + ' (' + nota + '%).' : 'Boa prática!'));
        c.appendChild(el('p', 'nota', nota >= 70 ? 'Dois exemplos desta aula entraram na sua revisão. Use o que aprendeu numa conversa com ' + A.comProf() + '.' : 'Vale rever os slides e tentar de novo quando quiser.'));
        var prox = aulaSeguinte(st.id);
        rodape([
          botao('Rever slides', 'secundario', function () { st.i = 0; mostrarSlide(st); }),
          prox ? botao('Próxima aula ›', 'grande', function () { abrirAula(prox); }) : botao('📝 Prova do módulo', 'grande', function () { abrirProva(info0.modulo.id); })
        ]);
      }
    });
  }

  // roda uma lista de exercícios em sequência e devolve acertos/total (exercícios sem nota não contam)
  function rodarSequencia(op) {
    var itens = op.itens, i = 0, acertos = 0, total = 0;
    var passo = function () {
      if (i >= itens.length) return op.aoFim(acertos, total);
      limpar();
      pontos(itens.length, i);
      var c = $('aulaCorpo');
      c.appendChild(el('p', 'atv-rotulo', op.rotulo + ' · ' + (i + 1) + ' de ' + itens.length));
      renderExercicio(c, itens[i], function (acertou) {
        if (acertou !== null) { total++; if (acertou) acertos++; }
        i++; passo();
      }, $('aulaRodape'));
    };
    passo();
  }

  /* ---------- um exercício (serve para aulas, provas, quiz e atividade do dia) ---------- */
  var escuta = null;
  function pararEscuta() { if (escuta) { try { escuta.parar(); } catch (e) {} escuta = null; } }
  function embaralharOpcoes(ex) {
    if (!ex.opcoes || ex.opcoes.length !== 4 || ex.fixo) return ex;
    var ordem = embaralhar([0, 1, 2, 3]);
    return Object.assign({}, ex, { opcoes: ordem.map(function (k) { return ex.opcoes[k]; }), correta: ordem.indexOf(ex.correta) });
  }
  function renderExercicio(area, ex, fim, rodapeEl) {
    ex = embaralharOpcoes(ex);
    var tipo = ex.tipo || 'escolha';
    var titulos = { escolha: 'Escolha a resposta', completar: 'Complete a frase', ouvir: 'Ouça e responda', ordenar: 'Monte a frase', falar: 'Fale em inglês' };
    var resp = el('div', 'atv-resposta'); resp.hidden = true;
    var acoes = el('div', 'atv-botoes');
    var usarRodape = function (botoes) {
      if (rodapeEl) { rodapeEl.innerHTML = ''; rodapeEl.hidden = false; botoes.forEach(function (b) { rodapeEl.appendChild(b); }); }
      else { acoes.innerHTML = ''; botoes.forEach(function (b) { acoes.appendChild(b); }); }
    };
    var concluir = function (acertou, textoTitulo, explicacao, extra) {
      resp.hidden = false; resp.innerHTML = '';
      resp.className = 'atv-resposta' + (acertou === true ? ' ok' : acertou === false ? ' nao' : '');
      resp.appendChild(el('strong', null, textoTitulo));
      if (extra) resp.appendChild(extra);
      if (explicacao) resp.appendChild(el('p', null, explicacao));
      if (A.reportarErro) {
        var eb = el('button', 'link-pequeno', '⚑ Achei um erro nesta questão');
        eb.onclick = function () { A.reportarErro('Exercício: ' + (ex.enunciado || '') + (ex.frase ? ' | ' + ex.frase : '') + ' | resposta do app: ' + (ex.opcoes && ex.opcoes.length ? ex.opcoes[ex.correta] : ex.frase)); };
        resp.appendChild(eb);
      }
      usarRodape([botao('Continuar', 'grande', function () { pararEscuta(); fim(acertou); })]);
      resp.scrollIntoView && resp.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    };

    // sem repetir o título: "Monte a frase: Eu sou do Brasil." vira só "Eu sou do Brasil."
    var enun = ex.enunciado && ex.enunciado !== titulos[tipo] ? ex.enunciado : '';
    if (enun && titulos[tipo] && enun.toLowerCase().indexOf(titulos[tipo].toLowerCase() + ':') === 0) enun = enun.slice(titulos[tipo].length + 1).trim();
    area.appendChild(el('h2', 'atv-pergunta', tipo === 'escolha' ? ex.enunciado : titulos[tipo]));
    if (tipo !== 'escolha' && enun) area.appendChild(el('p', 'atv-enunciado', enun));

    if (tipo === 'escolha' || tipo === 'completar' || tipo === 'ouvir') {
      if (tipo === 'completar') {
        var fr = el('p', 'atv-frase');
        ex.frase.split('___').forEach(function (parte, k) {
          if (k) fr.appendChild(el('span', 'lacuna', '____'));
          fr.appendChild(document.createTextNode(parte));
        });
        area.appendChild(fr);
      }
      if (tipo === 'ouvir') {
        var linhaOuvir = el('div', 'linha-ouvir');
        var b1 = el('button', 'grande mini', '🔊 Ouvir'); b1.onclick = function () { A.falar(ex.frase); };
        var b2 = el('button', 'secundario mini', '🐢 Devagar'); b2.onclick = function () { A.falar(ex.frase, null, 0.7); };
        linhaOuvir.appendChild(b1); linhaOuvir.appendChild(b2); area.appendChild(linhaOuvir);
        setTimeout(function () { A.falar(ex.frase); }, 300);
      }
      var lista = el('div', 'atv-opcoes'), escolhida = -1;
      var confirmar = botao('Confirmar', 'grande', function () {
        if (escolhida < 0) return;
        Array.prototype.forEach.call(lista.children, function (x, j) {
          x.disabled = true;
          if (j === ex.correta) x.classList.add('certa');
          else if (j === escolhida) x.classList.add('errada');
        });
        var acertou = escolhida === ex.correta;
        var extra = null;
        if (tipo === 'ouvir') extra = el('p', 'atv-frase-certa', '🔊 ' + ex.frase);
        else if (tipo === 'completar') extra = el('p', 'atv-frase-certa', ex.frase.replace('___', ex.opcoes[ex.correta]));
        concluir(acertou, acertou ? 'Isso mesmo!' : 'Quase! A certa é: ' + ex.opcoes[ex.correta], ex.explicacao, extra);
      });
      confirmar.disabled = true;
      ex.opcoes.forEach(function (o, k) {
        var b = el('button', 'atv-opcao', o);
        b.onclick = function () {
          escolhida = k;
          Array.prototype.forEach.call(lista.children, function (x, j) { x.classList.toggle('sel', j === k); });
          confirmar.disabled = false;
        };
        lista.appendChild(b);
      });
      area.appendChild(lista);
      area.appendChild(resp); area.appendChild(acoes);
      usarRodape([confirmar]);
      return;
    }

    if (tipo === 'ordenar') {
      var alvo = palavrasFrase(ex.frase);
      var montada = el('div', 'ordem-montada'), banco = el('div', 'ordem-banco');
      var escolhidas = [];
      var conf = botao('Confirmar', 'grande', function () {
        Array.prototype.forEach.call(banco.children, function (x) { x.disabled = true; });
        Array.prototype.forEach.call(montada.children, function (x) { x.disabled = true; });
        var acertou = semPontuacao(escolhidas.map(function (p) { return p.txt; }).join(' ')) === semPontuacao(ex.frase);
        var extra = el('p', 'atv-frase-certa', ex.frase);
        A.falar(ex.frase);
        concluir(acertou, acertou ? 'Perfeito!' : 'Quase! A ordem certa é:', ex.explicacao, extra);
      });
      conf.disabled = true;
      var atualizar = function () {
        montada.innerHTML = '';
        if (!escolhidas.length) montada.appendChild(el('span', 'ordem-vazia', 'Toque nas palavras abaixo, na ordem certa'));
        escolhidas.forEach(function (p, k) {
          var b = el('button', 'palavra', p.txt);
          b.onclick = function () { escolhidas.splice(k, 1); p.botao.hidden = false; atualizar(); };
          montada.appendChild(b);
        });
        conf.disabled = escolhidas.length !== alvo.length;
      };
      var embar = embaralhar(alvo.map(function (t, k) { return { txt: t, k: k }; }));
      if (embar.length > 2 && embar.every(function (p, k) { return p.k === k; })) embar.reverse();
      embar.forEach(function (p) {
        var b = el('button', 'palavra', p.txt);
        p.botao = b;
        b.onclick = function () { b.hidden = true; escolhidas.push(p); atualizar(); };
        banco.appendChild(b);
      });
      atualizar();
      area.appendChild(montada); area.appendChild(banco);
      area.appendChild(resp); area.appendChild(acoes);
      usarRodape([botao('Limpar', 'secundario', function () { escolhidas.forEach(function (p) { p.botao.hidden = false; }); escolhidas = []; atualizar(); }), conf]);
      return;
    }

    // falar
    area.appendChild(el('p', 'atv-frase grande-frase', ex.frase));
    var ouvirB = el('button', 'secundario mini', '🔊 Ouvir primeiro'); ouvirB.onclick = function () { A.falar(ex.frase); };
    area.appendChild(ouvirB);
    var ouvido = el('p', 'fala-ouvida'); area.appendChild(ouvido);
    area.appendChild(resp); area.appendChild(acoes);
    if (!A.temReconhecimento()) {
      ouvido.textContent = 'Ouça e repita em voz alta. (Este aparelho não tem reconhecimento de fala; este exercício não vale nota.)';
      usarRodape([botao('Já repeti ✓', 'grande', function () { fim(null); })]);
      return;
    }
    var tentativas = 0;
    var micB = botao('🎤 Falar', 'grande', function () {
      if (escuta) { pararEscuta(); return; }
      A.pararFala();
      micB.textContent = '⏹ Parar'; micB.classList.add('ativo');
      ouvido.textContent = 'Ouvindo…';
      escuta = A.reconhecer({
        idioma: A.cfg().sotaque,
        parcial: function (t) { ouvido.textContent = '“' + t + '”'; },
        fim: function (t, erro) {
          escuta = null;
          micB.textContent = '🎤 Falar de novo'; micB.classList.remove('ativo');
          if (erro || !t) { ouvido.textContent = erro || 'Não ouvi nada. Toque em 🎤 e fale a frase.'; return; }
          tentativas++;
          ouvido.textContent = 'Você disse: “' + t + '”';
          var s = semelhanca(ex.frase, t);
          if (s >= 0.75) concluir(true, s >= 0.95 ? 'Perfeito! Pronúncia entendida.' : 'Muito bem! Deu para entender.', '', null);
          else if (tentativas >= 3) concluir(false, 'Vamos seguir. Pratique essa frase depois.', 'A frase era: ' + ex.frase, null);
          else ouvido.textContent += ' — tente de novo, mais devagar.';
        }
      });
    });
    usarRodape([botao('Pular', 'secundario', function () { pararEscuta(); fim(null); }), micB]);
  }

  /* ---------- prova do módulo ---------- */
  function exerciciosGuardados(ids) {
    var l = [];
    ids.forEach(function (id) {
      var a = PRONTAS[id] ? preparada(PRONTAS[id]) : cache[id];
      if (a) a.exercicios.forEach(function (e) { if (e.tipo !== 'falar') l.push(e); });
    });
    return l;
  }
  function gerarExercicios(pedido, n) {
    return A.geminiJson('', [{ role: 'user', parts: [{ text: pedido + '\n' + REGRAS_EXERCICIOS }] }],
      { type: 'OBJECT', properties: { exercicios: { type: 'ARRAY', items: ESQUEMA_EXERCICIO } }, required: ['exercicios'] }, 4500)
      .then(function (j) { return (j.exercicios || []).filter(function (e) { return exercicioValido(e) && e.tipo !== 'falar'; }).map(normalizarExercicio).slice(0, n); });
  }
  function completarCom(lista, reserva, n) {
    var usados = new Set(lista.map(function (e) { return semPontuacao(e.enunciado + e.frase); }));
    embaralhar(reserva).forEach(function (e) {
      if (lista.length >= n) return;
      var k = semPontuacao(e.enunciado + e.frase); if (usados.has(k)) return;
      usados.add(k); lista.push(e);
    });
    return lista;
  }
  function abrirProva(modId) {
    var mo = moduloObj(modId); if (!mo) return;
    pararNarracao(); abrirTela(); voltarPara = modId; carregando('Preparando a prova do módulo…');
    var m = mo.modulo, ids = m.aulas.map(function (a) { return a[0]; });
    var guardados = exerciciosGuardados(ids);
    var pedido = 'Crie a prova final do módulo "' + m.titulo + '" (nível ' + mo.nivel.nivel + ') de um curso de inglês para brasileiros. Ela cobre estas aulas: ' +
      m.aulas.map(function (a) { return a[1] + ' (' + a[2] + '; vocabulário: ' + a[3] + ')'; }).join(' | ') +
      '.\nCrie 10 exercícios, pelo menos 2 de cada aula, misturando os tipos "escolha", "completar", "ouvir" e "ordenar". Dificuldade de prova: nem pegadinha, nem óbvio.';
    var escrita = (PROVAS[modId] || []).filter(exercicioValido).map(normalizarExercicio);
    var gerar = escrita.length >= 8 ? Promise.resolve(escrita)
      : A.temIA() ? gerarExercicios(pedido, 10).catch(function () { return []; }) : Promise.resolve([]);
    gerar.then(function (exs) {
      var itens = completarCom(exs.slice(), guardados, Math.max(10, exs.length));
      if (itens.length < 6) {
        limpar();
        $('aulaCorpo').appendChild(el('p', 'atv-carregando', 'Para fazer a prova é preciso internet e a chave do Google, ou ter aberto as aulas deste módulo antes.'));
        rodape([botao('Voltar', 'secundario', function () { abrirModulo(modId); })]);
        return;
      }
      rodarSequencia({
        rotulo: 'Prova · ' + m.titulo, itens: embaralhar(itens),
        aoFim: function (acertos, total) {
          var nota = Math.round(acertos / Math.max(1, total) * 100);
          var antes = prog.provas[m.id] || { melhor: 0, passou: false };
          var passou = nota >= NOTA_MINIMA;
          prog.provas[m.id] = { melhor: Math.max(antes.melhor, nota), passou: antes.passou || passou, data: A.hoje() };
          salvarProg(); A.registrarEstudo();
          limpar();
          var c = $('aulaCorpo');
          c.appendChild(el('div', 'atv-fim-emoji', passou ? '🏆' : '📚'));
          c.appendChild(el('h2', 'atv-pergunta', passou ? 'Aprovada!' : 'Quase lá'));
          c.appendChild(el('p', null, 'Nota: ' + nota + '% (' + acertos + ' de ' + total + ').'));
          var prox = mo.nivel.modulos[mo.idx + 1];
          c.appendChild(el('p', 'nota', passou ? (prox ? 'Módulo concluído! O próximo é "' + prox.titulo + '".' : 'Você terminou o nível ' + mo.nivel.nivel + '! Dá para seguir para o próximo nível na aba Aulas.')
            : 'Para concluir o módulo é preciso ' + NOTA_MINIMA + '%. Reveja as aulas e tente de novo: a prova muda a cada tentativa.'));
          rodape([
            botao('Voltar ao módulo', 'secundario', function () { abrirModulo(m.id); }),
            passou && prox ? botao('Próximo módulo ›', 'grande', function () { abrirModulo(prox.id); }) : botao('Tentar de novo', 'grande', function () { abrirProva(m.id); })
          ]);
        }
      });
    });
  }

  /* ---------- quiz livre ---------- */
  function abrirQuiz(tipo) {
    pararNarracao(); abrirTela(); voltarPara = null; carregando('Preparando o quiz…');
    var c = A.cfg(), nv = nivelObj(nivelDoAluno());
    var feitas = Object.keys(prog.aulas).map(info).filter(Boolean);
    var temas;
    if (tipo === 'erros') {
      var erros = A.perfil().erros.slice().sort(function (a, b) { return b.n - a.n; }).slice(0, 6);
      temas = erros.length ? 'os erros que esta aluna costuma cometer nas conversas: ' + erros.map(function (e) { return '"' + e.errado + '" (certo: "' + e.certo + '")'; }).join('; ')
        : 'os erros mais comuns de brasileiros no nível ' + nv.nivel;
    } else if (tipo === 'aulas' && feitas.length) {
      temas = 'estas aulas que a aluna já fez: ' + embaralhar(feitas).slice(0, 5).map(function (i) { return i.titulo + ' (' + i.gramatica + ')'; }).join('; ');
    } else {
      var todas = []; nv.modulos.forEach(function (m) { m.aulas.forEach(function (a) { todas.push(a[1] + ' (' + a[2] + ')'); }); });
      temas = 'assuntos variados do nível ' + nv.nivel + ', por exemplo: ' + embaralhar(todas).slice(0, 5).join('; ');
    }
    var pedido = 'Crie um quiz rápido de inglês para uma aluna brasileira de nível ' + c.nivel + ' (objetivos: ' + (c.objetivos || 'conversa e viagem') + '). Tema: ' + temas +
      '.\nCrie 6 exercícios misturando os tipos "escolha", "completar", "ouvir" e "ordenar".';
    var reserva = exerciciosGuardados(feitas.map(function (i) { return i.id; })).concat(A.questoesBanco().map(deQuestaoBanco));
    var gerar = A.temIA() ? gerarExercicios(pedido, 6).catch(function () { return []; }) : Promise.resolve([]);
    gerar.then(function (exs) {
      var itens = completarCom(exs, reserva, 6);
      var nomes = { erros: 'Quiz dos meus erros', aulas: 'Quiz das aulas', surpresa: 'Quiz surpresa' };
      rodarSequencia({
        rotulo: nomes[tipo] || 'Quiz', itens: itens,
        aoFim: function (acertos, total) {
          limpar();
          var cc = $('aulaCorpo');
          cc.appendChild(el('div', 'atv-fim-emoji', acertos === total ? '🌟' : '✅'));
          cc.appendChild(el('h2', 'atv-pergunta', 'Quiz feito!'));
          cc.appendChild(el('p', null, 'Você acertou ' + acertos + ' de ' + total + '.'));
          rodape([botao('Fechar', 'secundario', fecharTela), botao('Outro quiz', 'grande', function () { abrirQuiz(tipo); })]);
        }
      });
    });
  }

  /* ---------- aba Aulas ---------- */
  function render() {
    var area = $('aulasConteudo'); if (!area) return;
    area.innerHTML = '';
    if (!nivelAberto) nivelAberto = nivelDoAluno();
    var chips = el('div', 'chips-nivel');
    CUR.forEach(function (n) {
      var b = el('button', 'chip-nivel' + (n.nivel === nivelAberto ? ' sel' : ''), n.nivel);
      b.onclick = function () { nivelAberto = n.nivel; render(); };
      chips.appendChild(b);
    });
    area.appendChild(chips);
    var nv = nivelObj(nivelAberto);
    var cab = el('div', 'cartao-ini');
    cab.appendChild(el('h2', null, nv.nivel + ' · ' + nv.nome));
    cab.appendChild(el('p', 'nota', nv.descricao + (nv.nivel === nivelDoAluno() ? ' É o seu nível atual.' : '')));
    area.appendChild(cab);

    var quiz = el('div', 'cartao-ini');
    quiz.appendChild(el('h2', null, 'Quiz rápido'));
    quiz.appendChild(el('p', 'nota', '6 perguntas, quando quiser. Não conta nota, é só para treinar.'));
    var qb = el('div', 'quiz-botoes');
    qb.appendChild(botao('🎲 Surpresa', 'secundario mini', function () { abrirQuiz('surpresa'); }));
    if (Object.keys(prog.aulas).length) qb.appendChild(botao('📚 Das aulas', 'secundario mini', function () { abrirQuiz('aulas'); }));
    qb.appendChild(botao('🎯 Meus erros', 'secundario mini', function () { abrirQuiz('erros'); }));
    quiz.appendChild(qb);
    area.appendChild(quiz);

    nv.modulos.forEach(function (m, j) {
      var lib = liberado(nv, j), feitas = aulasFeitas(m), pv = prog.provas[m.id];
      var b = el('button', 'cartao-modulo' + (lib ? '' : ' bloqueado') + (pv && pv.passou ? ' concluido' : ''));
      b.appendChild(el('span', 'mod-num', pv && pv.passou ? '✓' : lib ? String(j + 1) : '🔒'));
      var t = el('span', 'mod-txt');
      t.appendChild(el('strong', null, m.titulo));
      t.appendChild(el('small', null, lib ? feitas + ' de ' + m.aulas.length + ' aulas' + (pv ? ' · prova ' + pv.melhor + '%' : '') : 'Passe na prova do módulo anterior para liberar'));
      var tr = el('span', 'mod-trilho'); var bar = el('span'); bar.style.width = Math.round((feitas + (pv && pv.passou ? 1 : 0)) / (m.aulas.length + 1) * 100) + '%'; tr.appendChild(bar);
      t.appendChild(tr);
      b.appendChild(t);
      b.onclick = function () {
        if (!lib) {
          A.abrirModal('Módulo bloqueado', 'Termine o módulo anterior e passe na prova (' + NOTA_MINIMA + '%) para liberar este. Se você já sabe o conteúdo, pode fazer a prova do módulo anterior direto.', [
            { texto: 'Fechar' }, { texto: 'Fazer a prova anterior', classe: 'grande', acao: function () { abrirProva(nv.modulos[j - 1].id); } }]);
          return;
        }
        abrirModulo(m.id);
      };
      area.appendChild(b);
    });
  }

  /* cartão "sua próxima aula" no Início */
  function renderCartaoInicio() {
    var card = $('cardAula'); if (!card) return;
    var p = proxima();
    if (!p) { card.hidden = true; return; }
    card.hidden = false;
    if (p.aula) {
      $('aulaInicioTitulo').textContent = p.aula.titulo;
      $('aulaInicioTxt').textContent = p.aula.nivel.nivel + ' · ' + p.aula.modulo.titulo + ' · aula ' + p.aula.numero + ' de ' + p.aula.modulo.aulas.length;
      $('btnAulaInicio').textContent = prog.aulas[p.aula.id] ? 'Rever' : 'Começar';
      $('btnAulaInicio').onclick = function () { abrirAula(p.aula.id); };
    } else {
      $('aulaInicioTitulo').textContent = 'Prova: ' + p.modulo.titulo;
      $('aulaInicioTxt').textContent = 'Aulas do módulo feitas. A prova fecha o módulo.';
      $('btnAulaInicio').textContent = 'Fazer prova';
      $('btnAulaInicio').onclick = function () { abrirProva(p.prova); };
    }
  }

  return {
    carregar: carregar, render: render, renderCartaoInicio: renderCartaoInicio, renderExercicio: renderExercicio,
    voltar: voltar, abrirAula: abrirAula, abrirModulo: abrirModulo, abrirProva: abrirProva, abrirQuiz: abrirQuiz,
    resumoAulas: resumoAulas, dadosBackup: dadosBackup, restaurar: restaurar, semelhanca: semelhanca,
    nivelReset: function () { nivelAberto = ''; },
    proxima: function () { var p = proxima(); return p && p.aula ? p.aula.titulo : p ? 'Prova: ' + p.modulo.titulo : ''; },
    estatisticas: function () {
      var aluno = nivelDoAluno();
      return CUR.map(function (n) {
        var total = 0, feitas = 0, provas = 0;
        n.modulos.forEach(function (m) { total += m.aulas.length; feitas += aulasFeitas(m); if ((prog.provas[m.id] || {}).passou) provas++; });
        return { nivel: n.nivel, nome: n.nome, total: total, feitas: feitas, modulos: n.modulos.length, provas: provas, atual: n.nivel === aluno };
      });
    }
  };
};
