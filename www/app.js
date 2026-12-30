/* Lero — app de inglês com professora de IA
   Início (check-in, sequência, metas, atividade diária, missões), chat (texto e áudio),
   ligação ao vivo com viva-voz, memória da professora, lembretes e backup.
   IA: Google Gemini (chat, áudio e análises) e Gemini Live (ligação). */
(function () {
  'use strict';

  var VERSAO = '0.11';
  var $ = function (id) { return document.getElementById(id); };
  var C = window.CONTEUDO;

  /* =========================================================
     Armazenamento e datas
     ========================================================= */
  var Prefs = window.capacitorPreferences && window.capacitorPreferences.Preferences;
  var isNativo = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
  function guardar(chave, valor) {
    var txt = JSON.stringify(valor);
    if (isNativo && Prefs) return Prefs.set({ key: chave, value: txt }).catch(function () {});
    try { localStorage.setItem(chave, txt); } catch (e) {}
    return Promise.resolve();
  }
  function ler(chave) {
    if (isNativo && Prefs) {
      return Prefs.get({ key: chave }).then(function (r) { return r && r.value ? JSON.parse(r.value) : null; }).catch(function () { return null; });
    }
    try { var v = localStorage.getItem(chave); return Promise.resolve(v ? JSON.parse(v) : null); }
    catch (e) { return Promise.resolve(null); }
  }
  function apagar(chave) {
    if (isNativo && Prefs) return Prefs.remove({ key: chave }).catch(function () {});
    try { localStorage.removeItem(chave); } catch (e) {}
    return Promise.resolve();
  }
  function dataStr(d) {
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  }
  function hoje() { return dataStr(new Date()); }
  function deStr(s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function somarDias(s, n) { var d = deStr(s); d.setDate(d.getDate() + n); return dataStr(d); }
  function inicioSemana(s) { var d = deStr(s); var dia = (d.getDay() + 6) % 7; d.setDate(d.getDate() - dia); return dataStr(d); } // segunda
  function diasEntre(a, b) { return Math.round((deStr(b) - deStr(a)) / 86400000); }
  function maiuscula(t) { t = String(t || ''); return t.charAt(0).toUpperCase() + t.slice(1); }
  // nome da professora (ou do professor), que a própria aluna escolhe
  function ehProfessor() { return cfg.generoProf === 'm'; }
  function nomeProf() { return cfg.professor || (ehProfessor() ? 'O professor' : 'A professora'); }
  function aProf() { return cfg.professor ? (ehProfessor() ? 'o ' : 'a ') + cfg.professor : (ehProfessor() ? 'o professor' : 'a professora'); }

  /* =========================================================
     Estado
     ========================================================= */
  var PADRAO = {
    aluno: '', nivel: 'B1', objetivos: 'conversa e viagem', interesses: '',
    professor: '', generoProf: 'f', profDefinido: false, narrarAuto: false, tamanhoTexto: '1', tema: 'auto', dicionario: 'ia', vozChat: '', sotaque: 'en-US', velocidade: '0.95', lerRespostas: true,
    geminiKey: '', modeloTexto: 'gemini-3.5-flash-lite', modeloLive: 'gemini-3.8-live', vozLive: 'Kore',
    interromper: false, vivaVoz: true,
    lembreteHora: '19:00', metaConversas: 3, metaAtividades: 5,
    onboardingFeito: false, inicio: '', ultimoBackup: '', missaoAtiva: ''
  };
  var cfg = Object.assign({}, PADRAO);
  var historico = [];            // chat: [{role, content, audio?}]
  var perfil = perfilVazio();    // memória da professora
  var diario = {};               // 'AAAA-MM-DD': {falas, conversas, atividade}
  var cartoes = [];              // revisão espaçada
  var missoes = {};              // id: 'AAAA-MM-DD' quando concluída
  var atividade = null;          // atividade do dia
  var transcricaoLigacao = [];
  var missaoFeitaNaLigacao = false;
  var sessao = { falas: 0, contou: false, ultimo: 0, falasMissao: 0, exprUsadas: {} };

  function perfilVazio() {
    return { erros: [], palavras: [], assuntos: [], gostos: [], conversas: 0, processadoAte: 0, nivelSugerido: '', conversasDesdeNivel: 0 };
  }
  function salvarTudo() {
    guardar('cfg', cfg); salvarHistorico(); guardar('perfil', perfil); guardar('diario', diario);
    guardar('cartoes', cartoes); guardar('missoes', missoes); guardar('atividade', atividade);
  }
  function salvarHistorico() {
    if (historico.length > 200) {
      var tirar = historico.length - 200;
      historico = historico.slice(tirar);
      perfil.processadoAte = Math.max(0, perfil.processadoAte - tirar);
      guardar('perfil', perfil);
    }
    guardar('historico', historico);
  }
  function diaDe(s) {
    if (!diario[s]) diario[s] = { falas: 0, conversas: 0, atividade: false };
    return diario[s];
  }
  function diaContou(s) { var d = diario[s]; return !!(d && (d.atividade || d.aula || d.falas >= 5)); }

  /* =========================================================
     A professora (prompt, memória e missões)
     ========================================================= */
  var NIVEIS = {
    A1: 'beginner (CEFR A1)', A2: 'elementary (CEFR A2)', B1: 'intermediate (CEFR B1)',
    B2: 'upper-intermediate (CEFR B2)', C1: 'advanced (CEFR C1)', C2: 'proficient (CEFR C2)'
  };
  function todasMissoes() {
    var l = []; C.unidades.forEach(function (u) { u.missoes.forEach(function (m) { l.push(m); }); }); return l;
  }
  function missaoPorId(id) { return todasMissoes().filter(function (m) { return m.id === id; })[0] || null; }

  function resumoMemoria() {
    var p = perfil, linhas = [];
    var erros = p.erros.slice().sort(function (a, b) { return b.n - a.n; }).slice(0, 5);
    if (erros.length) linhas.push('- Recurring mistakes: ' + erros.map(function (e) { return '"' + e.errado + '" → "' + e.certo + '"'; }).join('; '));
    var pal = p.palavras.slice(-8);
    if (pal.length) linhas.push('- Recently learned words: ' + pal.map(function (w) { return w.en; }).join(', '));
    if (p.assuntos.length) linhas.push('- Topics already discussed recently (avoid repeating unless the student asks): ' + p.assuntos.slice(0, 6).join(', '));
    if (p.gostos.length) linhas.push('- Things the student likes: ' + p.gostos.slice(0, 8).join(', '));
    if (!linhas.length) return '';
    return 'What you remember about this student from past lessons:\n' + linhas.join('\n') +
      '\nUse it naturally: bring back recent words, create chances to practice the recurring mistakes and suggest new topics they would enjoy. Never list this information back to the student.';
  }
  function promptProfessor(modo) {
    var nome = cfg.aluno ? cfg.aluno : 'the student';
    var p = [
      'You are ' + (cfg.professor ? cfg.professor + ', ' : '') + 'a warm, patient and fun English teacher for a Brazilian student' + (ehProfessor() ? ' (you are a man).' : ' (you are a woman).'),
      'Student: ' + nome + '. Level: ' + (NIVEIS[cfg.nivel] || NIVEIS.B1) + '. Goals: ' + (cfg.objetivos || 'conversation and travel') + '.',
      cfg.interesses ? 'Topics the student enjoys: ' + cfg.interesses + '.' : '',
      'Use ' + (cfg.sotaque === 'en-GB' ? 'British' : 'American') + ' English.',
      'Talk about any topic the student wants. If they have no idea, suggest a topic related to their goals.',
      'Adapt your vocabulary and sentence length to their level: mostly words they know, plus one or two useful new expressions.',
      'Keep each reply short (2 to 4 sentences) and end with a natural follow-up question, so the student talks more than you.',
      'If the student writes or speaks in Portuguese, help them say it in English and invite them to try.',
      (cfg.nivel === 'A1' || cfg.nivel === 'A2')
        ? 'This student is a BEGINNER. Use very short, simple sentences and the most common words. Explain in Portuguese whenever it helps, give the Portuguese meaning of new words in parentheses, and praise every attempt. Never overwhelm the student.'
        : 'Use Portuguese only for short explanations when the student is clearly stuck.',
      resumoMemoria(),
      AU.resumoAulas()
    ];
    var m = cfg.missaoAtiva ? missaoPorId(cfg.missaoAtiva) : null;
    if (m) {
      p.push('ROLE-PLAY MISSION "' + m.titulo + '": you play ' + m.papel + '. Goal for the student (in Portuguese): ' + m.objetivo +
        ' Stay in character and keep the scene realistic. Give the student chances to use these expressions: ' +
        m.expressoes.map(function (e) { return e[0]; }).join(' | ') +
        '. Keep the scene moving: do not stretch it. When the student has reached the goal (usually after 6 to 10 exchanges), or if they say they want to stop, close the scene naturally in character and congratulate them in one short sentence.' +
        (modo === 'ligacao' ? ' At that moment say exactly the words "Mission complete!".' : ' At that moment add a last line with exactly [MISSION_COMPLETE]. Never write that tag before the goal is reached.'));
    }
    if (modo === 'ligacao') {
      p.push('This is a live phone call. Do not use lists, emojis or formatting. Correct mistakes gently and briefly inside your answer, like "By the way, we say ...", then move on. Speak clearly and at a ' + (Number(cfg.velocidade) < 0.9 ? 'slow' : 'natural') + ' pace. ' +
        (m ? 'Start the scene right away, in character.' : 'Greet the student briefly and ask what they want to talk about.'));
    } else {
      p.push('When the student makes a mistake, reply naturally first. Then, on a new last line, write "Correction:" followed by the corrected sentence and a very short reason. Only add it when there is a real mistake, at most one or two per reply. Never use markdown or emojis, because your reply may be read aloud.');
    }
    return p.filter(Boolean).join('\n');
  }

  /* =========================================================
     IA: Gemini
     ========================================================= */
  var GEMINI = 'https://generativelanguage.googleapis.com/v1beta/';
  function detalheErro(txt) {
    var d = String(txt || '');
    try { var j = JSON.parse(d); d = (j.error && (j.error.message || j.error.status || j.error.code)) || d; } catch (e) {}
    return d.slice(0, 240);
  }
  function erroAmigavel(status, txt) {
    var d = detalheErro(txt);
    if (status === 401 || status === 403) return 'Chave do Google recusada. Confira em Ajustes > Configuração técnica.';
    if (status === 429 && /minute|RPM|per min/i.test(d)) return 'Muitas mensagens em pouco tempo para o plano grátis. Espere cerca de 1 minuto e tente de novo.';
    if (status === 429) return 'O limite gratuito do dia acabou. Amanhã ele renova.';
    if (status === 404) return 'Modelo não encontrado. Toque em "Testar a chave" em Ajustes para o app escolher um disponível.\n(' + d + ')';
    return 'Erro ' + status + ': ' + d;
  }
  function precisaChave() {
    if (!cfg.geminiKey) throw new Error('Cole a chave do Google AI Studio em Ajustes > Configuração técnica.');
  }
  function lerJson(r) {
    if (!r.ok) return r.text().then(function (t) { throw new Error(erroAmigavel(r.status, t)); });
    return r.json();
  }
  function paraGemini(lista) {
    var out = [];
    lista.forEach(function (m) {
      var papel = m.role === 'assistant' ? 'model' : 'user';
      if (out.length && out[out.length - 1].role === papel) out[out.length - 1].parts[0].text += '\n' + m.content;
      else out.push({ role: papel, parts: [{ text: m.content }] });
    });
    if (out.length && out[0].role === 'model') out.unshift({ role: 'user', parts: [{ text: 'Hi!' }] });
    return out;
  }
  /* contador de uso da IA, por dia: texto (chat, correções, aulas da IA), voz (falas com a voz da IA) e ligação */
  var usoIA = {};
  function contarUso(tipo, n) {
    var d = hoje(); usoIA[d] = usoIA[d] || { texto: 0, voz: 0, ligacao: 0, minutos: 0 };
    usoIA[d][tipo] = (usoIA[d][tipo] || 0) + (n || 1);
    var ks = Object.keys(usoIA).sort(); while (ks.length > 30) delete usoIA[ks.shift()];
    clearTimeout(contarUso.t); contarUso.t = setTimeout(function () { guardar('usoIA', usoIA); renderUsoIA(); }, 800);
  }
  function renderUsoIA() {
    var e = $('usoIA'); if (!e) return;
    var u = usoIA[hoje()] || { texto: 0, voz: 0, ligacao: 0, minutos: 0 };
    var sem = { texto: 0, voz: 0, ligacao: 0, minutos: 0 };
    for (var i = 0; i < 7; i++) { var x = usoIA[somarDias(hoje(), -i)]; if (x) Object.keys(sem).forEach(function (k) { sem[k] += x[k] || 0; }); }
    e.textContent = 'Hoje: ' + u.texto + ' pedidos de texto, ' + u.voz + ' falas com a voz da IA, ' + u.ligacao + ' ligações (' + Math.round(u.minutos) + ' min). ' +
      'Últimos 7 dias: ' + sem.texto + ' de texto, ' + sem.voz + ' de voz, ' + sem.ligacao + ' ligações (' + Math.round(sem.minutos) + ' min). ' +
      'O plano grátis tem limite por dia; se ele acabar, o app avisa e a cota volta no dia seguinte.';
  }
  function geminiGerar(sistema, contents, opcoes) {
    precisaChave();
    contarUso('texto');
    opcoes = opcoes || {};
    var corpo = {
      contents: contents,
      generationConfig: { temperature: opcoes.temperatura == null ? 0.7 : opcoes.temperatura, maxOutputTokens: opcoes.maxTokens || 600 }
    };
    if (sistema) corpo.systemInstruction = { parts: [{ text: sistema }] };
    if (opcoes.esquema) { corpo.generationConfig.responseMimeType = 'application/json'; corpo.generationConfig.responseSchema = opcoes.esquema; }
    return fetch(GEMINI + 'models/' + encodeURIComponent(cfg.modeloTexto) + ':generateContent?key=' + encodeURIComponent(cfg.geminiKey), {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo)
    }).then(lerJson).then(function (j) {
      var c = j.candidates && j.candidates[0];
      var txt = c && c.content && c.content.parts ? c.content.parts.map(function (p) { return p.text || ''; }).join('').trim() : '';
      if (!txt) throw new Error('A professora não conseguiu responder agora. Tente de novo.');
      return txt;
    });
  }
  function geminiJson(sistema, contents, esquema, maxTokens) {
    return geminiGerar(sistema, contents, { esquema: esquema, maxTokens: maxTokens || 1500, temperatura: 0.4 }).then(function (t) { return JSON.parse(t); });
  }
  function responder(lista, extraUsuario) {
    var contents = paraGemini(lista.slice(-30));
    if (extraUsuario) {
      if (contents.length && contents[contents.length - 1].role === 'user') contents.push({ role: 'model', parts: [{ text: 'OK.' }] });
      contents.push({ role: 'user', parts: [{ text: extraUsuario }] });
    }
    return geminiGerar(promptProfessor('chat'), contents.length ? contents : [{ role: 'user', parts: [{ text: 'Hi!' }] }]);
  }
  function responderAudio(lista, wav) {
    return blobParaBase64(wav).then(function (b64) {
      var contents = paraGemini(lista.slice(-30));
      if (contents.length && contents[contents.length - 1].role === 'user') contents.push({ role: 'model', parts: [{ text: 'OK.' }] });
      contents.push({ role: 'user', parts: [
        { inlineData: { mimeType: 'audio/wav', data: b64 } },
        { text: 'This is a voice message from the student. Transcribe exactly what they said (keep their mistakes; if it was in Portuguese, transcribe it in Portuguese). Then reply as the teacher, following all your instructions, including the "Correction:" line when needed.' }
      ] });
      return geminiJson(promptProfessor('chat'), contents,
        { type: 'OBJECT', properties: { transcription: { type: 'STRING' }, reply: { type: 'STRING' } }, required: ['transcription', 'reply'] }, 800)
        .then(function (j) { return { transcricao: (j.transcription || '').trim(), resposta: (j.reply || '').trim() }; });
    });
  }
  function blobParaBase64(blob) {
    return new Promise(function (ok, falha) {
      var fr = new FileReader();
      fr.onload = function () { ok(String(fr.result).split(',')[1]); };
      fr.onerror = falha;
      fr.readAsDataURL(blob);
    });
  }

  /* =========================================================
     Memória: análise das conversas
     ========================================================= */
  var ESQUEMA_ANALISE = {
    type: 'OBJECT',
    properties: {
      feedback: { type: 'STRING' },
      erros: { type: 'ARRAY', items: { type: 'OBJECT', properties: { errado: { type: 'STRING' }, certo: { type: 'STRING' } }, required: ['errado', 'certo'] } },
      palavras: { type: 'ARRAY', items: { type: 'OBJECT', properties: { en: { type: 'STRING' }, pt: { type: 'STRING' } }, required: ['en', 'pt'] } },
      assuntos: { type: 'ARRAY', items: { type: 'STRING' } },
      gostos: { type: 'ARRAY', items: { type: 'STRING' } },
      nivel: { type: 'STRING', enum: ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] }
    },
    required: ['feedback', 'erros', 'palavras', 'assuntos', 'gostos', 'nivel']
  };
  var PROMPT_ANALISE = 'Você é uma professora de inglês analisando uma conversa entre a professora (TEACHER) e uma aluna brasileira (STUDENT). Responda em JSON.\n' +
    '- feedback: texto curto e encorajador em português do Brasil, sem markdown, com as partes "Erros e como corrigir" (até 5, frase da aluna e a correta), "Palavras e expressões novas" (até 6, com tradução), "Para soar mais natural" (até 3 dicas) e "Próxima conversa" (1 sugestão de tema).\n' +
    '- erros: até 5 erros reais da aluna, com a frase dela (errado) e a corrigida (certo), curtas.\n' +
    '- palavras: até 6 palavras ou expressões em inglês que ela aprendeu ou usou pela primeira vez, com tradução (pt).\n' +
    '- assuntos: até 3 assuntos conversados, em português, 1 a 3 palavras cada.\n' +
    '- gostos: coisas de que a aluna disse gostar (em português), se houver.\n' +
    '- nivel: o nível CEFR que a fala da aluna demonstra.\n' +
    'Se for transcrição automática de voz, ignore pequenos erros de transcrição. Nível atual da aluna: ';

  function analisarConversa(falas) {
    var texto = falas.slice(-40).map(function (m) { return (m.role === 'user' ? 'STUDENT: ' : 'TEACHER: ') + m.content; }).join('\n');
    return geminiJson(PROMPT_ANALISE + cfg.nivel + '.', [{ role: 'user', parts: [{ text: texto }] }], ESQUEMA_ANALISE, 1800)
      .then(function (r) { aprender(r); return r; });
  }
  function normal(s) { return String(s || '').toLowerCase().replace(/[^a-z0-9à-ú ]/gi, '').trim(); }
  function novoCartao(frente, verso, tipo) {
    var chave = normal(frente + '|' + verso);
    if (cartoes.some(function (c) { return c.chave === chave; })) return;
    cartoes.push({ chave: chave, frente: frente, verso: verso, tipo: tipo, caixa: 1, devido: somarDias(hoje(), 1) });
  }
  function aprender(r) {
    (r.erros || []).slice(0, 5).forEach(function (e) {
      if (!e.errado || !e.certo) return;
      var k = normal(e.certo);
      var ex = perfil.erros.filter(function (x) { return normal(x.certo) === k; })[0];
      if (ex) { ex.n++; ex.ultima = hoje(); ex.errado = e.errado; }
      else perfil.erros.push({ errado: e.errado, certo: e.certo, n: 1, ultima: hoje() });
      novoCartao('Como corrigir: "' + e.errado + '"', e.certo, 'erro');
    });
    (r.palavras || []).slice(0, 6).forEach(function (w) {
      if (!w.en) return;
      if (perfil.palavras.some(function (x) { return normal(x.en) === normal(w.en); })) return;
      perfil.palavras.push({ en: w.en, pt: w.pt || '', data: hoje() });
      novoCartao(w.pt || w.en, w.en, 'palavra');
    });
    (r.assuntos || []).slice(0, 3).forEach(function (a) {
      perfil.assuntos = [a].concat(perfil.assuntos.filter(function (x) { return normal(x) !== normal(a); })).slice(0, 20);
    });
    (r.gostos || []).forEach(function (g) {
      if (!perfil.gostos.some(function (x) { return normal(x) === normal(g); })) perfil.gostos.unshift(g);
    });
    perfil.gostos = perfil.gostos.slice(0, 15);
    perfil.erros = perfil.erros.slice(-60);
    perfil.palavras = perfil.palavras.slice(-200);
    perfil.conversas++;
    perfil.conversasDesdeNivel = (perfil.conversasDesdeNivel || 0) + 1;
    var ordem = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
    if (r.nivel && ordem.indexOf(r.nivel) > ordem.indexOf(cfg.nivel) && perfil.conversasDesdeNivel >= 10) perfil.nivelSugerido = r.nivel;
    guardar('perfil', perfil); guardar('cartoes', cartoes);
    renderInicio(); renderMemoria();
  }
  // analisa o que ainda não foi analisado do chat; silencioso = sem abrir a janela
  var analisandoChat = null;
  function analisarChatPendente(silencioso) {
    var novas = historico.slice(perfil.processadoAte);
    var falasAluna = novas.filter(function (m) { return m.role === 'user'; }).length;
    if (falasAluna < (silencioso ? 6 : 2)) return Promise.resolve(null);
    if (analisandoChat) return analisandoChat;
    var ate = historico.length;
    analisandoChat = analisarConversa(novas).then(function (r) {
      perfil.processadoAte = ate; guardar('perfil', perfil);
      return r;
    }).then(function (r) { analisandoChat = null; return r; }, function (e) { analisandoChat = null; throw e; });
    return analisandoChat;
  }

  /* =========================================================
     Registro do dia (falas, conversas, missões)
     ========================================================= */
  function registrarFalaAluna(n) {
    n = n || 1;
    var agora = Date.now();
    if (agora - sessao.ultimo > 30 * 60000) { sessao.falas = 0; sessao.contou = false; }
    sessao.ultimo = agora;
    sessao.falas += n;
    var d = diaDe(hoje());
    var contavaAntes = diaContou(hoje());
    d.falas += n;
    if (sessao.falas >= 5 && !sessao.contou) { sessao.contou = true; d.conversas++; }
    if (cfg.missaoAtiva) {
      sessao.falasMissao += n;
      if (sessao.falasMissao === 12) avisoToast('A cena já rendeu bastante. Toque em "Concluir" quando quiser encerrar a missão.');
    }
    guardar('diario', diario);
    if (!contavaAntes && diaContou(hoje())) diaQueContou();
    renderInicio();
  }
  // aula, prova ou quiz feitos contam o dia
  function registrarEstudo() {
    var contavaAntes = diaContou(hoje());
    diaDe(hoje()).aula = true; guardar('diario', diario);
    if (!contavaAntes) diaQueContou();
  }
  function diaQueContou() {
    avisoToast('🔥 Dia contou! Sequência de ' + calcularSequencia().dias + ' dia(s).');
    agendarLembretes();
  }

  /* sequência com 2 folgas por semana (segunda a domingo) */
  function calcularSequencia() {
    var h = hoje(), inicio = cfg.inicio || h;
    var faltas = {}, dias = 0;
    var d = diaContou(h) ? h : somarDias(h, -1);
    while (diasEntre(inicio, d) >= 0) {
      if (diaContou(d)) dias++;
      else {
        var sem = inicioSemana(d);
        faltas[sem] = (faltas[sem] || 0) + 1;
        if (faltas[sem] > 2) break;
      }
      d = somarDias(d, -1);
    }
    // folgas que ainda restam nesta semana (hoje não conta como falta enquanto o dia não acaba)
    var semAtual = inicioSemana(h), usadas = 0, x = semAtual;
    while (diasEntre(x, h) > 0) { if (diasEntre(inicio, x) >= 0 && !diaContou(x)) usadas++; x = somarDias(x, 1); }
    return { dias: dias, folgas: Math.max(0, 2 - usadas) };
  }
  function metasSemana() {
    var sem = inicioSemana(hoje()), conv = 0, ativ = 0;
    for (var i = 0; i < 7; i++) {
      var d = diario[somarDias(sem, i)];
      if (d) { conv += d.conversas || 0; if (d.atividade) ativ++; }
    }
    return { conversas: conv, atividades: ativ };
  }

  /* =========================================================
     Voz da professora (texto para fala do Android)
     ========================================================= */
  var TTS = window.capacitorTextToSpeech && window.capacitorTextToSpeech.TextToSpeech;
  function dividirCorrecao(texto) {
    var m = (texto || '').match(/\n?\s*(Correction:[\s\S]*)$/i);
    if (!m) return { principal: texto || '', correcao: '' };
    return { principal: texto.slice(0, m.index).trim(), correcao: m[1].trim() };
  }
  function falar(texto, idioma, ritmo, opc) {
    texto = dividirCorrecao(texto).principal.replace(/[*_#`]/g, '');
    if (!texto) return Promise.resolve();
    var rate = ritmo || Number(cfg.velocidade) || 0.95, lang = idioma || cfg.sotaque;
    if (usarVozIA()) {
      return falarIA(texto, rate, opc && opc.guardar).catch(function (e) {
        if (e && e.parado) return;
        vozIAFalhou(e);
        return falarCelular(texto, lang, rate);
      });
    }
    return falarCelular(texto, lang, rate);
  }
  function falarCelular(texto, lang, rate) {
    var v = vozEscolhida(lang);
    if (isNativo && TTS) {
      var op = { text: texto, lang: lang, rate: rate, pitch: 1.0, volume: 1.0, category: 'playback' };
      if (v) op.voice = v.idx;
      return TTS.speak(op).catch(function () {});
    }
    if (!window.speechSynthesis) return Promise.resolve();
    return new Promise(function (ok) {
      var u = new SpeechSynthesisUtterance(texto);
      u.lang = lang; u.rate = rate; u.onend = ok; u.onerror = ok;
      if (v && v.web) { try { u.voice = v.web; } catch (e) {} }
      speechSynthesis.cancel(); speechSynthesis.speak(u);
    });
  }
  // cor primária do tema atual (cereja no claro, tangerina no escuro) para a animação da ligação
  var _corMarca = null;
  function corMarcaRgb() {
    if (!_corMarca) {
      var h = getComputedStyle(document.documentElement).getPropertyValue('--cor').trim().replace('#', '');
      _corMarca = h.length === 6 ? [0, 2, 4].map(function (i) { return parseInt(h.substr(i, 2), 16); }).join(',') : '215,38,61';
    }
    return _corMarca;
  }
  /* vozes do celular para o chat e as aulas (a da ligação é outra, escolhida na IA) */
  var vozesCelular = [];
  function carregarVozes() {
    var montar = function (lista, web) {
      vozesCelular = lista.map(function (v, i) { return { idx: i, uri: v.voiceURI || v.name, lang: String(v.lang || '').replace('_', '-'), local: v.localService !== false, web: web ? v : null, nome: v.name }; })
        .filter(function (v) { return /^en/i.test(v.lang); });
      preencherVozes();
    };
    if (isNativo && TTS && TTS.getSupportedVoices) return TTS.getSupportedVoices().then(function (r) { montar((r && r.voices) || [], false); }).catch(function () {});
    if (window.speechSynthesis) {
      montar(speechSynthesis.getVoices(), true);
      speechSynthesis.onvoiceschanged = function () { montar(speechSynthesis.getVoices(), true); };
    }
    return Promise.resolve();
  }
  function vozEscolhida(lang) {
    if (!cfg.vozChat || cfg.vozChat === VOZ_IA || !/^en/i.test(lang || '')) return null;
    for (var i = 0; i < vozesCelular.length; i++) if (vozesCelular[i].uri === cfg.vozChat) return vozesCelular[i];
    return null;
  }
  function preencherVozes() {
    var sel = $('selVozChat'); if (!sel) return;
    sel.innerHTML = '';
    var pad = el('option', null, 'Padrão do celular'); pad.value = ''; sel.appendChild(pad);
    var ia = el('option', null, '✨ Mesma voz da ligação (IA, precisa de internet)'); ia.value = VOZ_IA; sel.appendChild(ia);
    var cont = { US: 0, GB: 0, outra: 0 };
    vozesCelular.slice().sort(function (a, b) {
      var pa = a.lang.toLowerCase() === cfg.sotaque.toLowerCase() ? 0 : 1, pb = b.lang.toLowerCase() === cfg.sotaque.toLowerCase() ? 0 : 1;
      return pa - pb || a.lang.localeCompare(b.lang) || (b.local - a.local) || a.uri.localeCompare(b.uri);
    }).forEach(function (v) {
      var pais = /-US$/i.test(v.lang) ? 'US' : /-GB$/i.test(v.lang) ? 'GB' : 'outra';
      cont[pais]++;
      var rot = (pais === 'US' ? 'Americana' : pais === 'GB' ? 'Britânica' : 'Inglês (' + v.lang + ')') + ' ' + cont[pais] +
        (v.web && v.nome ? ' · ' + v.nome : '') + (v.local ? '' : ' · precisa de internet');
      var o = el('option', null, rot); o.value = v.uri; sel.appendChild(o);
    });
    sel.value = cfg.vozChat || '';
    if (sel.value !== (cfg.vozChat || '')) sel.value = '';
  }
  /* ===== voz da IA (a mesma da ligação) para o chat e as aulas =====
     Cada fala abre uma sessão curtinha da ligação, que lê o texto em voz alta.
     Nas aulas, leituras e dicionário o áudio fica salvo no celular e depois toca na hora, sem internet. */
  var VOZ_IA = '__ia__';
  var falhaIA = 0, avisouFalhaIA = false, falaIA = null, memoriaVoz = {};
  function usarVozIA() { return cfg.vozChat === VOZ_IA && !!cfg.geminiKey && !lig && Date.now() - falhaIA > 10 * 60000; }
  function vozIAFalhou(e) {
    falhaIA = Date.now();
    if (!avisouFalhaIA) { avisouFalhaIA = true; avisoToast('A voz da IA não respondeu' + (e && e.message ? ' (' + e.message + ')' : '') + '. Usando a voz do celular por enquanto.'); }
  }
  function hashTexto(t) { var h = 5381; for (var i = 0; i < t.length; i++) h = ((h << 5) + h + t.charCodeAt(i)) | 0; return (h >>> 0).toString(36); }
  function chaveVoz(texto, rate) { return hashTexto((cfg.vozLive || 'Kore') + '|' + (rate < 0.85 ? 'devagar' : 'normal') + '|' + texto); }
  function lerVozGuardada(k) {
    if (memoriaVoz[k]) return Promise.resolve(memoriaVoz[k]);
    if (!(isNativo && FS)) return Promise.resolve(null);
    return FS.readFile({ path: 'voz/' + k + '.txt', directory: 'DATA', encoding: 'utf8' }).then(function (r) { return r && r.data ? String(r.data) : null; }).catch(function () { return null; });
  }
  // índice das vozes salvas (tamanho e data) para mostrar o espaço usado e apagar as mais antigas acima de 80 MB
  var vozIndice = {}, LIMITE_VOZ = 80 * 1024 * 1024;
  function tamanhoVozes() { return Object.keys(vozIndice).reduce(function (t, k) { return t + (vozIndice[k].b || 0); }, 0); }
  function guardarVoz(k, b64) {
    memoriaVoz[k] = b64;
    var ks = Object.keys(memoriaVoz); if (ks.length > 40) delete memoriaVoz[ks[0]];
    if (!(isNativo && FS)) return;
    FS.writeFile({ path: 'voz/' + k + '.txt', data: b64, directory: 'DATA', encoding: 'utf8', recursive: true }).then(function () {
      vozIndice[k] = { b: b64.length, t: Date.now() };
      var total = tamanhoVozes();
      if (total > LIMITE_VOZ) {
        Object.keys(vozIndice).sort(function (a, b) { return vozIndice[a].t - vozIndice[b].t; }).forEach(function (x) {
          if (total <= LIMITE_VOZ * 0.8 || x === k) return;
          total -= vozIndice[x].b; delete vozIndice[x];
          FS.deleteFile({ path: 'voz/' + x + '.txt', directory: 'DATA' }).catch(function () {});
        });
      }
      guardar('vozIndice', vozIndice); renderEspacoVoz();
    }).catch(function () {});
  }
  function renderEspacoVoz() {
    var e = $('espacoVoz'); if (!e) return;
    var mb = tamanhoVozes() / 1048576, n = Object.keys(vozIndice).length;
    e.textContent = n ? n + ' falas salvas (' + (mb < 1 ? mb.toFixed(1) : Math.round(mb)) + ' MB)' : 'Nenhuma fala salva ainda.';
    $('btnApagarVozes').hidden = !n;
  }
  function tocarPcm24(b64) {
    var AC = window.AudioContext || window.webkitAudioContext, ctx = new AC({ sampleRate: 24000 });
    var bytes = bytesDeB64(b64), n = bytes.length >> 1, dv = new DataView(bytes.buffer, bytes.byteOffset, n * 2);
    var buf = ctx.createBuffer(1, Math.max(1, n), 24000), ch = buf.getChannelData(0);
    for (var i = 0; i < n; i++) ch[i] = dv.getInt16(i * 2, true) / 32768;
    return new Promise(function (ok, erro) {
      var src = ctx.createBufferSource(); src.buffer = buf; src.connect(ctx.destination);
      var acabou = function (parado) { if (falaIA && falaIA.src === src) falaIA = null; try { ctx.close(); } catch (e) {} if (parado) erro({ parado: true }); else ok(); };
      src.onended = function () { acabou(false); };
      falaIA = { src: src, parar: function () { src.onended = null; try { src.stop(); } catch (e) {} acabou(true); } };
      if (ctx.state === 'suspended') ctx.resume();
      src.start();
    });
  }
  function gerarVozIA(texto, rate) {
    return new Promise(function (ok, erro) {
      var partes = [], terminou = false;
      var ws = new WebSocket('wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent?key=' + encodeURIComponent(cfg.geminiKey));
      var fim = function (e) { if (terminou) return; terminou = true; clearTimeout(limite); try { ws.close(); } catch (x) {} if (e) erro(e); else if (!partes.length) erro(new Error('sem áudio')); else ok(juntarB64(partes)); };
      var limite = setTimeout(function () { fim(new Error('demorou demais')); }, 20000);
      falaIA = { parar: function () { fim({ parado: true }); } };
      contarUso('voz');
      ws.onopen = function () {
        ws.send(JSON.stringify({ setup: { model: 'models/' + cfg.modeloLive,
          generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: cfg.vozLive || 'Kore' } } } },
          systemInstruction: { parts: [{ text: 'You are a text-to-speech reader for an English learning app. Read the text you receive aloud exactly as written, word for word, in the language it is written in (English or Brazilian Portuguese), with warm, natural intonation' + (rate < 0.85 ? ', speaking slowly and clearly' : '') + '. Never add, remove, translate, explain or answer anything. Say nothing else.' }] } } }));
      };
      ws.onmessage = function (ev) {
        var tratar = function (txt) {
          var m; try { m = JSON.parse(txt); } catch (e) { return; }
          if (m.setupComplete) { ws.send(JSON.stringify({ clientContent: { turns: [{ role: 'user', parts: [{ text: texto }] }], turnComplete: true } })); return; }
          var sc = m.serverContent; if (!sc) return;
          (sc.modelTurn && sc.modelTurn.parts || []).forEach(function (p) { if (p.inlineData && p.inlineData.data) partes.push(p.inlineData.data); });
          if (sc.turnComplete) fim();
        };
        if (typeof ev.data === 'string') tratar(ev.data); else if (ev.data && ev.data.text) ev.data.text().then(tratar);
      };
      ws.onerror = function () { fim(new Error('sem conexão')); };
      ws.onclose = function (ev) { if (!terminou) fim(partes.length ? null : new Error(ev.reason || 'código ' + ev.code)); };
    });
  }
  function juntarB64(partes) {
    if (partes.length === 1) return partes[0];
    var bs = partes.map(bytesDeB64), total = bs.reduce(function (t, b) { return t + b.length; }, 0), out = new Uint8Array(total), o = 0;
    bs.forEach(function (b) { out.set(b, o); o += b.length; });
    return b64DeBytes(out);
  }
  function falarIA(texto, rate, guardar) {
    pararFala();
    var k = chaveVoz(texto, rate);
    return lerVozGuardada(k).then(function (b64) {
      if (b64) return tocarPcm24(b64);
      if (navigator.onLine === false) throw new Error('sem internet');
      return gerarVozIA(texto, rate).then(function (novo) {
        if (guardar) guardarVoz(k, novo);
        return tocarPcm24(novo);
      });
    });
  }
  function pararFala() {
    if (falaIA) { var f = falaIA; falaIA = null; f.parar(); }
    if (isNativo && TTS) TTS.stop().catch(function () {});
    else if (window.speechSynthesis) speechSynthesis.cancel();
  }

  /* =========================================================
     Elementos comuns de tela
     ========================================================= */
  function rolar(el) { el.scrollTop = el.scrollHeight; }
  function bolha(container, papel, texto, extra) {
    var d = document.createElement('div');
    d.className = 'msg ' + papel + (extra ? ' ' + extra : '');
    if (papel === 'prof') {
      var partes = dividirCorrecao(texto);
      if (window.__EX) window.__EX.textoTocavel(d, partes.principal); else d.appendChild(document.createTextNode(partes.principal));
      var b = document.createElement('button');
      b.className = 'ouvir'; b.textContent = '🔊'; b.setAttribute('aria-label', 'Ouvir');
      b.onclick = function () { pararFala(); falar(texto); };
      d.appendChild(b);
      if (partes.correcao) {
        var c = document.createElement('span');
        c.className = 'corr'; c.textContent = '✏️ ' + partes.correcao;
        d.appendChild(c);
      }
    } else d.textContent = texto;
    container.appendChild(d);
    rolar(container);
    return d;
  }
  function el(tag, cls, texto) { var e = document.createElement(tag); if (cls) e.className = cls; if (texto != null) e.textContent = texto; return e; }
  var toastTimer = null;
  function avisoToast(t) {
    var e = $('toast'); e.textContent = t; e.hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { e.hidden = true; }, 3200);
  }
  function abrirModal(titulo, texto, botoes) {
    $('modalTitulo').textContent = titulo;
    $('modalTexto').textContent = texto;
    var area = $('modalBotoes'); area.innerHTML = '';
    (botoes || [{ texto: 'Fechar' }]).forEach(function (b) {
      var x = el('button', b.classe || 'secundario', b.texto);
      x.onclick = function () { $('modal').hidden = true; if (b.acao) b.acao(); };
      area.appendChild(x);
    });
    $('modal').hidden = false;
  }

  /* =========================================================
     Chat (texto e áudio)
     ========================================================= */
  var ocupado = false;
  function renderChat() {
    var c = $('chat');
    c.innerHTML = '';
    if (!historico.length) bolha(c, 'sistema', 'Diga oi para ' + aProf() + ' e escolha qualquer assunto. Escreva ou toque no 🎤 para mandar um áudio.');
    historico.forEach(function (m) {
      if (m.role === 'marco') bolha(c, 'sistema', m.content);
      else bolha(c, m.role === 'user' ? 'aluno' : 'prof', m.content, m.audio ? 'audio' : '');
    });
    renderFaixaMissao();
  }
  function conversaParaIA() { return historico.filter(function (m) { return m.role !== 'marco'; }); }
  var MARCA_MISSAO = /\[\s*MISSION[_ ]COMPLETE\s*\]/gi;
  function registrarResposta(resp, falarAgora) {
    var fimMissao = MARCA_MISSAO.test(resp);
    MARCA_MISSAO.lastIndex = 0;
    resp = resp.replace(MARCA_MISSAO, '').replace(/\n{3,}/g, '\n\n').trim();
    historico.push({ role: 'assistant', content: resp });
    salvarHistorico();
    bolha($('chat'), 'prof', resp);
    var fala = falarAgora ? falar(resp) : Promise.resolve();
    if (fimMissao && cfg.missaoAtiva && sessao.falasMissao >= 2) fala.then(function () { concluirMissao(true); });
    return fala;
  }
  function enviarTexto(texto, deVoz) {
    texto = (texto || '').trim();
    if (!texto || ocupado) return Promise.resolve();
    try { precisaChave(); } catch (e) { bolha($('chat'), 'erro', e.message); return Promise.resolve(); }
    ocupado = true;
    historico.push(deVoz ? { role: 'user', content: texto, audio: true } : { role: 'user', content: texto });
    bolha($('chat'), 'aluno', texto, deVoz ? 'audio' : '');
    registrarFalaAluna(1);
    marcarExpressoes(texto);
    var dig = bolha($('chat'), 'sistema', nomeProf() + ' está escrevendo…', 'digitando');
    return responder(conversaParaIA()).then(function (resp) {
      dig.remove();
      return registrarResposta(resp, cfg.lerRespostas);
    }).catch(function (e) {
      dig.remove(); historico.pop(); salvarHistorico();
      bolha($('chat'), 'erro', e.message);
    }).then(function () { ocupado = false; });
  }
  function enviarAudio(wav, falarAgora) {
    ocupado = true;
    var aviso = bolha($('chat'), 'sistema', nomeProf() + ' está ouvindo seu áudio…', 'digitando');
    return responderAudio(conversaParaIA(), wav).then(function (res) {
      aviso.remove();
      if (!res.transcricao) { bolha($('chat'), 'erro', 'Não entendi o áudio. Tente de novo, um pouco mais perto do microfone.'); return; }
      historico.push({ role: 'user', content: res.transcricao, audio: true });
      bolha($('chat'), 'aluno', res.transcricao, 'audio');
      registrarFalaAluna(1);
      marcarExpressoes(res.transcricao);
      if (res.resposta) return registrarResposta(res.resposta, falarAgora);
    }).catch(function (e) {
      aviso.remove();
      bolha($('chat'), 'erro', e.message);
    }).then(function () { ocupado = false; });
  }
  $('btnEnviar').onclick = function () { var t = $('entrada').value; $('entrada').value = ''; ajustarAltura(); enviarTexto(t); };
  $('entrada').addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); $('btnEnviar').click(); } });
  function ajustarAltura() { var t = $('entrada'); t.style.height = 'auto'; t.style.height = Math.min(t.scrollHeight, 120) + 'px'; }
  $('entrada').addEventListener('input', ajustarAltura);

  /* microfone: grava o som cru e monta o WAV aqui mesmo */
  function pedirMicrofone() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return Promise.reject(new Error('Este aparelho não liberou o microfone para o app.'));
    return navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } })
      .catch(function () { throw new Error('Permita o uso do microfone para falar com a professora.'); });
  }
  var grav = null;
  function fmtTempo(ms) { var s = Math.floor(ms / 1000); return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); }
  function montarWav(pedacos, taxaOrigem) {
    var total = 0; pedacos.forEach(function (p) { total += p.length; });
    var razao = taxaOrigem / 16000, n = Math.floor(total / razao);
    var tudo = new Float32Array(total), pos = 0;
    pedacos.forEach(function (p) { tudo.set(p, pos); pos += p.length; });
    var bytes = new ArrayBuffer(44 + n * 2), v = new DataView(bytes);
    var esc = function (o, t) { for (var i = 0; i < t.length; i++) v.setUint8(o + i, t.charCodeAt(i)); };
    esc(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); esc(8, 'WAVE'); esc(12, 'fmt ');
    v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, 16000, true); v.setUint32(28, 32000, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
    esc(36, 'data'); v.setUint32(40, n * 2, true);
    for (var i = 0; i < n; i++) {
      var x = Math.max(-1, Math.min(1, tudo[Math.floor(i * razao)]));
      v.setInt16(44 + i * 2, x < 0 ? x * 0x8000 : x * 0x7fff, true);
    }
    return { wav: new Blob([bytes], { type: 'audio/wav' }), segundos: n / 16000 };
  }
  function pararGravacao(enviar) {
    if (!grav) return;
    var g = grav; grav = null;
    clearInterval(g.relogio);
    try { g.proc.disconnect(); g.src.disconnect(); } catch (e) {}
    g.stream.getTracks().forEach(function (t) { t.stop(); });
    var taxa = g.ctx.sampleRate;
    g.ctx.close();
    $('btnMicChat').classList.remove('ativo'); $('avisoGravando').hidden = true;
    if (!enviar) return;
    var r = montarWav(g.pedacos, taxa);
    if (r.segundos < 0.6) { bolha($('chat'), 'erro', 'Áudio muito curto. Toque no 🎤, fale e toque de novo para enviar.'); return; }
    enviarAudio(r.wav, cfg.lerRespostas);
  }
  // reserva: grava e manda o áudio para o Gemini transcrever (quando o celular não tem reconhecimento de fala)
  function gravarParaGemini() {
    pedirMicrofone().then(function (stream) {
      var AC = window.AudioContext || window.webkitAudioContext;
      var ctx = new AC();
      if (ctx.state === 'suspended') ctx.resume();
      var src = ctx.createMediaStreamSource(stream);
      var proc = ctx.createScriptProcessor(4096, 1, 1);
      var mudo = ctx.createGain(); mudo.gain.value = 0;
      grav = { stream: stream, ctx: ctx, src: src, proc: proc, pedacos: [], inicio: Date.now() };
      proc.onaudioprocess = function (e) { if (grav) grav.pedacos.push(new Float32Array(e.inputBuffer.getChannelData(0))); };
      src.connect(proc); proc.connect(mudo); mudo.connect(ctx.destination);
      $('btnMicChat').classList.add('ativo');
      $('avisoGravando').hidden = false;
      $('avisoGravando').textContent = 'Gravando 0:00… toque no 🎤 de novo para enviar';
      grav.relogio = setInterval(function () {
        if (!grav) return;
        var t = Date.now() - grav.inicio;
        $('avisoGravando').textContent = 'Gravando ' + fmtTempo(t) + '… toque no 🎤 de novo para enviar';
        if (t > 90000) pararGravacao(true);
      }, 250);
    }).catch(function (e) { bolha($('chat'), 'erro', e.message); });
  }

  /* reconhecimento de fala do próprio Android: rápido, mostra o texto enquanto a aluna fala */
  var SR = window.capacitorSpeechRecognition && window.capacitorSpeechRecognition.SpeechRecognition;
  var srDisponivel = false;
  function checarReconhecimento() {
    if (!isNativo || !SR) return Promise.resolve(false);
    return SR.available().then(function (r) { srDisponivel = !!(r && r.available); return srDisponivel; })
      .catch(function () { srDisponivel = false; return false; });
  }
  function temReconhecimento() { return srDisponivel; }
  function reconhecer(op) {
    var texto = '', acabou = false, parou = false, ouvintes = [], tFim = null;
    var terminar = function (erro) {
      if (acabou) return; acabou = true;
      clearTimeout(tFim); clearTimeout(tNada);
      ouvintes.forEach(function (h) { try { h.remove(); } catch (e) {} });
      SR.stop().catch(function () {});
      op.fim(texto.trim(), erro);
    };
    var agendarFim = function () { clearTimeout(tFim); tFim = setTimeout(function () { terminar(); }, 1300); };
    var tNada = setTimeout(function () { if (!texto) terminar(); }, 9000);
    SR.checkPermissions()
      .then(function (p) { return p.speechRecognition === 'granted' ? p : SR.requestPermissions(); })
      .then(function (p) {
        if (p.speechRecognition !== 'granted') throw new Error('Permita o microfone para o app entender sua fala.');
        return Promise.all([
          SR.addListener('partialResults', function (d) {
            var t = d && d.matches && d.matches[0];
            if (!t || acabou) return;
            texto = t; if (op.parcial) op.parcial(t);
            if (parou) agendarFim();
          }),
          SR.addListener('listeningState', function (d) { if (d && d.status === 'stopped') { parou = true; agendarFim(); } })
        ]);
      })
      .then(function (hs) { ouvintes = hs; if (acabou) return; return SR.start({ language: op.idioma || 'en-US', maxResults: 1, partialResults: true, popup: false }); })
      .catch(function (e) { terminar(e && e.message ? (/permit/i.test(e.message) ? e.message : 'Não consegui ouvir: ' + e.message) : 'Não consegui ouvir.'); });
    return {
      parar: function () { if (acabou) return; parou = true; SR.stop().catch(function () {}); agendarFim(); },
      cancelar: function () { op.fim = function () {}; terminar(); }
    };
  }
  var escutaChat = null, idiomaVoz = 'en';
  function mostrarEscuta(t) {
    var a = $('avisoGravando'); a.hidden = false; a.innerHTML = '';
    a.appendChild(el('span', 'escuta-txt', t || (idiomaVoz === 'pt' ? 'Ouvindo em português…' : 'Ouvindo… fale em inglês') + ' · toque no 🎤 para enviar'));
    var troca = el('button', 'escuta-btn', idiomaVoz === 'pt' ? '🇺🇸 Inglês' : '🇧🇷 Português');
    troca.onclick = function () { idiomaVoz = idiomaVoz === 'pt' ? 'en' : 'pt'; if (escutaChat) escutaChat.cancelar(); escutaChat = null; comecarEscutaChat(); };
    var canc = el('button', 'escuta-btn', 'Cancelar');
    canc.onclick = function () { if (escutaChat) escutaChat.cancelar(); escutaChat = null; fimEscutaUI(); };
    a.appendChild(troca); a.appendChild(canc);
  }
  function fimEscutaUI() { $('btnMicChat').classList.remove('ativo'); $('avisoGravando').hidden = true; }
  function comecarEscutaChat() {
    pararFala();
    $('btnMicChat').classList.add('ativo');
    mostrarEscuta();
    escutaChat = reconhecer({
      idioma: idiomaVoz === 'pt' ? 'pt-BR' : cfg.sotaque,
      parcial: function (t) { mostrarEscuta('“' + t + '”'); },
      fim: function (t, erro) {
        escutaChat = null; fimEscutaUI();
        if (t) enviarTexto(t, true);
        else bolha($('chat'), 'erro', erro || 'Não ouvi nada. Toque no 🎤 e fale; o texto aparece enquanto você fala.');
      }
    });
  }
  $('btnMicChat').onclick = function () {
    if (grav) { pararGravacao(true); return; }
    if (escutaChat) { escutaChat.parar(); return; }
    if (ocupado) return;
    try { precisaChave(); } catch (e) { bolha($('chat'), 'erro', e.message); return; }
    pararFala();
    if (temReconhecimento()) comecarEscutaChat(); else gravarParaGemini();
  };

  /* encerrar a conversa: feedback + memória */
  function encerrarConversa() {
    var novas = historico.slice(perfil.processadoAte).filter(function (m) { return m.role === 'user'; }).length;
    if (novas < 2) {
      abrirModal('Feedback da conversa', 'Converse um pouco mais (pelo menos duas falas suas desde o último feedback) para ' + aProf() + ' analisar.');
      return;
    }
    abrirModal('Feedback da conversa', 'Analisando a conversa…');
    analisarChatPendente(false).then(function (r) {
      historico.push({ role: 'marco', content: 'Conversa encerrada · feedback salvo' });
      salvarHistorico(); sessao.falas = 0; sessao.contou = false;
      if (cfg.missaoAtiva) sairMissao(true);
      renderChat();
      abrirModal('Feedback da conversa', r ? r.feedback : 'Nada novo para analisar.');
    }).catch(function (e) { abrirModal('Feedback da conversa', e.message); });
  }

  /* =========================================================
     Missões
     ========================================================= */
  function renderFaixaMissao() {
    var m = cfg.missaoAtiva ? missaoPorId(cfg.missaoAtiva) : null;
    ['faixaMissao', 'faixaMissaoLig'].forEach(function (id) {
      var f = $(id);
      f.hidden = !m;
      if (m) f.querySelector('span').textContent = m.icone + ' ' + m.titulo + ' · expressões ' + Object.keys(sessao.exprUsadas).length + '/' + m.expressoes.length;
    });
  }
  // conta as expressões da cena que a aluna já usou (basta usar a maior parte das palavras)
  function marcarExpressoes(texto) {
    var m = cfg.missaoAtiva ? missaoPorId(cfg.missaoAtiva) : null;
    if (!m) return;
    var dito = ' ' + normal(texto) + ' ';
    m.expressoes.forEach(function (e, k) {
      if (sessao.exprUsadas[k]) return;
      var pal = normal(e[0]).split(' ').filter(function (p) { return p.length > 2; });
      if (!pal.length) return;
      var ok = pal.filter(function (p) { return dito.indexOf(' ' + p + ' ') >= 0; }).length;
      if (ok / pal.length >= 0.7) { sessao.exprUsadas[k] = true; avisoToast('✓ Usou: ' + e[0]); }
    });
    renderFaixaMissao();
  }
  function concluirMissao(noChat) {
    var m = missaoPorId(cfg.missaoAtiva);
    if (!m) return;
    var primeira = !missoes[m.id];
    missoes[m.id] = hoje(); guardar('missoes', missoes);
    var usadas = Object.keys(sessao.exprUsadas).length;
    if (noChat) { historico.push({ role: 'marco', content: '🏁 Missão concluída: ' + m.titulo }); salvarHistorico(); }
    sairMissao(true);
    if (noChat) renderChat();
    abrirModal('🏁 Missão concluída!', m.titulo + (primeira ? ' entrou para as suas missões feitas.' : ' foi praticada de novo.') +
      ' Você usou ' + usadas + ' de ' + m.expressoes.length + ' expressões da cena.', [
      { texto: 'Continuar conversando' },
      { texto: 'Ver feedback', classe: 'grande', acao: function () { if (noChat) encerrarConversa(); else feedbackLigacao(); } }
    ]);
  }
  function abrirMissao(id) {
    var m = missaoPorId(id);
    if (!m) return;
    $('missaoTitulo').textContent = m.icone + ' ' + m.titulo;
    $('missaoObjetivo').textContent = m.objetivo;
    $('missaoStatus').textContent = (missoes[id] ? 'Concluída em ' + deStr(missoes[id]).toLocaleDateString('pt-BR') + '. Dá para praticar de novo. ' : '') +
      'A cena termina quando você alcançar o objetivo: ' + aProf() + ' avisa. Você também pode tocar em "Concluir" a qualquer momento.';
    var lista = $('missaoExpressoes'); lista.innerHTML = '';
    m.expressoes.forEach(function (e) {
      var li = el('li', 'expr');
      var t = el('div', 'expr-txt');
      t.appendChild(el('strong', null, e[0])); t.appendChild(el('span', null, e[1]));
      var b = el('button', 'ouvir-grande', '🔊'); b.setAttribute('aria-label', 'Ouvir ' + e[0]);
      b.onclick = function () { pararFala(); falar(e[0]); };
      li.appendChild(t); li.appendChild(b); lista.appendChild(li);
    });
    $('btnMissaoChat').onclick = function () { fecharTelaMissao(); iniciarMissao(id, 'chat'); };
    $('btnMissaoLig').onclick = function () { fecharTelaMissao(); iniciarMissao(id, 'ligacao'); };
    $('telaMissao').hidden = false;
  }
  function fecharTelaMissao() { $('telaMissao').hidden = true; }
  $('btnFecharMissao').onclick = fecharTelaMissao;
  function iniciarMissao(id, onde) {
    try { precisaChave(); } catch (e) { avisoToast(e.message); mostrarTela('ajustes'); return; }
    var m = missaoPorId(id);
    cfg.missaoAtiva = id; guardar('cfg', cfg);
    sessao.falasMissao = 0; sessao.exprUsadas = {};
    renderFaixaMissao();
    if (onde === 'ligacao') { mostrarTela('ligacao'); return; }
    mostrarTela('chat');
    historico.push({ role: 'marco', content: m.icone + ' Missão começou: ' + m.titulo });
    salvarHistorico(); renderChat();
    ocupado = true;
    var dig = bolha($('chat'), 'sistema', nomeProf() + ' está preparando a cena…', 'digitando');
    responder(conversaParaIA(), 'Start the role-play scene now, in character, with one short line.').then(function (resp) {
      dig.remove(); return registrarResposta(resp, cfg.lerRespostas);
    }).catch(function (e) { dig.remove(); bolha($('chat'), 'erro', e.message); })
      .then(function () { ocupado = false; });
  }
  function sairMissao(silencioso) {
    var m = missaoPorId(cfg.missaoAtiva);
    cfg.missaoAtiva = ''; guardar('cfg', cfg);
    if (m && !silencioso) { historico.push({ role: 'marco', content: 'Missão encerrada: ' + m.titulo }); salvarHistorico(); renderChat(); }
    renderFaixaMissao(); renderInicio();
  }
  $('btnSairMissao').onclick = function () {
    if (sessao.falasMissao >= 3) concluirMissao(true); else sairMissao(false);
  };
  $('btnSairMissaoLig').onclick = function () { if (!lig) sairMissao(true); };

  /* =========================================================
     Atividade curta diária e revisão de cartões
     ========================================================= */
  var gerandoAtividade = null;
  function embaralhar(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function questaoValida(q) {
    return q && typeof q.pergunta === 'string' && q.pergunta.trim() && Array.isArray(q.opcoes) && q.opcoes.length === 4 &&
      q.opcoes.every(function (o) { return typeof o === 'string' && o.trim(); }) &&
      new Set(q.opcoes.map(function (o) { return o.trim().toLowerCase(); })).size === 4 &&
      Number.isInteger(q.correta) && q.correta >= 0 && q.correta <= 3;
  }
  function questoesDoBanco(n) { return embaralhar(C.questoes).slice(0, n); }
  function cartaoDoDia() {
    var h = hoje();
    var devidos = cartoes.filter(function (c) { return c.devido <= h; });
    if (devidos.length) { var c = devidos[0]; return { frente: c.frente, verso: c.verso, chave: c.chave }; }
    var exprs = []; todasMissoes().forEach(function (m) { m.expressoes.forEach(function (e) { exprs.push(e); }); });
    var e = exprs[Math.floor(Math.random() * exprs.length)];
    return { frente: e[1], verso: e[0], chave: '' };
  }
  function prepararAtividade() {
    var h = hoje();
    var semIA = !cfg.geminiKey || !navigator.onLine;
    // reaproveita a de hoje; só refaz se ela saiu do banco por falta de chave/internet e agora dá para usar a IA
    if (atividade && atividade.data === h && (atividade.fonte !== 'sem-ia' || atividade.feita || semIA)) return Promise.resolve(atividade);
    if (gerandoAtividade) return gerandoAtividade;
    var base = { data: h, questoes: [], cartao: cartaoDoDia(), curiosidade: '', feita: false, fonte: 'banco' };
    var completar = function (qs, cur, fonte) {
      var validas = (qs || []).filter(questaoValida).slice(0, 3);
      base.questoes = validas.concat(questoesDoBanco(3 - validas.length));
      base.curiosidade = (cur && String(cur).trim()) || C.curiosidades[Math.floor(Math.random() * C.curiosidades.length)];
      base.fonte = validas.length ? fonte : 'banco';
      atividade = base; guardar('atividade', atividade);
      gerandoAtividade = null;
      renderInicio();
      return atividade;
    };
    if (semIA) { var r0 = completar(null, null); r0.fonte = 'sem-ia'; guardar('atividade', r0); return Promise.resolve(r0); }
    var erros = perfil.erros.slice().sort(function (a, b) { return b.n - a.n; }).slice(0, 4)
      .map(function (e) { return '"' + e.errado + '" → "' + e.certo + '"'; }).join('; ');
    var proxima = todasMissoes().filter(function (m) { return !missoes[m.id]; })[0] || todasMissoes()[0];
    var pedido = 'Crie uma atividade rápida de inglês para uma aluna brasileira de nível ' + cfg.nivel + ' (objetivos: ' + cfg.objetivos + ').\n' +
      '- questoes: exatamente 3 questões de múltipla escolha, cada uma com pergunta em português, 4 opções diferentes (opcoes), o índice da correta de 0 a 3 (correta) e uma explicação curta em português (explicacao). Só uma opção pode ser correta.\n' +
      (erros ? '- Pelo menos 2 questões devem treinar estes erros que ela costuma cometer: ' + erros + '.\n' : '- Foque em erros comuns de brasileiros nesse nível.\n') +
      '- 1 questão sobre o tema "' + proxima.titulo + '".\n' +
      '- curiosidade: 1 curiosidade curta e verdadeira sobre a língua inglesa ou sobre viajar para países de língua inglesa, em português (1 ou 2 frases).';
    gerandoAtividade = geminiJson('', [{ role: 'user', parts: [{ text: pedido }] }], {
      type: 'OBJECT',
      properties: {
        questoes: { type: 'ARRAY', items: { type: 'OBJECT', properties: { pergunta: { type: 'STRING' }, opcoes: { type: 'ARRAY', items: { type: 'STRING' } }, correta: { type: 'INTEGER' }, explicacao: { type: 'STRING' } }, required: ['pergunta', 'opcoes', 'correta', 'explicacao'] } },
        curiosidade: { type: 'STRING' }
      },
      required: ['questoes', 'curiosidade']
    }, 1500).then(function (j) { return completar(j.questoes, j.curiosidade, 'ia'); }, function () { return completar(null, null); });
    return gerandoAtividade;
  }

  // a tela de atividade serve para a atividade do dia e para revisar cartões
  var passo = null;
  function abrirAtividade() {
    $('telaAtividade').hidden = false;
    $('atvConteudo').innerHTML = '';
    $('atvConteudo').appendChild(el('p', 'atv-carregando', 'Preparando sua atividade…'));
    prepararAtividade().then(function (a) {
      var etapas = a.questoes.map(function (q) { return { tipo: 'questao', q: q }; });
      etapas.push({ tipo: 'cartao', c: a.cartao });
      etapas.push({ tipo: 'curiosidade', t: a.curiosidade });
      passo = { modo: 'atividade', etapas: etapas, i: 0, acertos: 0, questoes: a.questoes.length };
      mostrarEtapa();
    });
  }
  function abrirRevisao() {
    var h = hoje();
    var devidos = cartoes.filter(function (c) { return c.devido <= h; }).slice(0, 10);
    if (!devidos.length) { avisoToast('Nenhum cartão para revisar hoje.'); return; }
    $('telaAtividade').hidden = false;
    passo = { modo: 'revisao', etapas: devidos.map(function (c) { return { tipo: 'cartao', c: c }; }), i: 0, acertos: 0 };
    mostrarEtapa();
  }
  function fecharAtividade() { $('telaAtividade').hidden = true; passo = null; renderInicio(); }
  $('btnFecharAtividade').onclick = fecharAtividade;
  function progresso() {
    var p = $('atvProgresso'); p.innerHTML = '';
    passo.etapas.forEach(function (_, k) { p.appendChild(el('span', 'ponto' + (k < passo.i ? ' feito' : k === passo.i ? ' atual' : ''))); });
  }
  function proximaEtapa() { passo.i++; mostrarEtapa(); }
  function mostrarEtapa() {
    var area = $('atvConteudo'); area.innerHTML = '';
    if (passo.i >= passo.etapas.length) return concluirAtividade();
    progresso();
    var e = passo.etapas[passo.i];
    if (e.tipo === 'questao') {
      area.appendChild(el('p', 'atv-rotulo', 'Questão ' + (passo.i + 1) + ' de ' + passo.questoes));
      AU.renderExercicio(area, { tipo: 'escolha', enunciado: e.q.pergunta, opcoes: e.q.opcoes, correta: e.q.correta, explicacao: e.q.explicacao }, function (acertou) {
        if (acertou) passo.acertos++;
        proximaEtapa();
      });
    } else if (e.tipo === 'cartao') {
      area.appendChild(el('p', 'atv-rotulo', passo.modo === 'revisao' ? 'Cartão ' + (passo.i + 1) + ' de ' + passo.etapas.length : 'Cartão de memorização'));
      var cart = el('div', 'cartao');
      cart.appendChild(el('p', 'cartao-frente', e.c.frente));
      var verso = el('p', 'cartao-verso', e.c.verso); verso.hidden = true;
      cart.appendChild(verso);
      area.appendChild(cart);
      var botoes = el('div', 'atv-botoes');
      var revelar = el('button', 'grande', 'Mostrar resposta');
      revelar.onclick = function () {
        verso.hidden = false; revelar.remove();
        falar(e.c.verso);
        var nao = el('button', 'secundario', 'Não lembrei');
        var sim = el('button', 'grande', 'Lembrei');
        nao.onclick = function () { avaliarCartao(e.c, false); proximaEtapa(); };
        sim.onclick = function () { avaliarCartao(e.c, true); passo.acertos++; proximaEtapa(); };
        botoes.appendChild(nao); botoes.appendChild(sim);
      };
      botoes.appendChild(revelar);
      area.appendChild(botoes);
    } else {
      area.appendChild(el('p', 'atv-rotulo', 'Curiosidade do dia'));
      area.appendChild(el('p', 'atv-curiosidade', e.t));
      var ok = el('button', 'grande', 'Concluir'); ok.onclick = proximaEtapa;
      area.appendChild(ok);
    }
  }
  var INTERVALOS = [0, 1, 3, 7, 14, 30];
  function avaliarCartao(c, lembrou) {
    var real = c.chave ? cartoes.filter(function (x) { return x.chave === c.chave; })[0] : null;
    if (!real) return;
    real.caixa = lembrou ? Math.min(5, real.caixa + 1) : 1;
    real.devido = somarDias(hoje(), lembrou ? INTERVALOS[real.caixa] : 1);
    guardar('cartoes', cartoes);
  }
  function concluirAtividade() {
    var area = $('atvConteudo'); area.innerHTML = ''; $('atvProgresso').innerHTML = '';
    if (passo.modo === 'atividade') {
      var contavaAntes = diaContou(hoje());
      atividade.feita = true; guardar('atividade', atividade);
      diaDe(hoje()).atividade = true; guardar('diario', diario);
      area.appendChild(el('div', 'atv-fim-emoji', '🎉'));
      area.appendChild(el('h2', 'atv-pergunta', 'Atividade concluída!'));
      // só questões e o cartão valem ponto; a curiosidade é só leitura
      var valem = passo.etapas.filter(function (x) { return x.tipo !== 'curiosidade'; }).length;
      area.appendChild(el('p', null, 'Você acertou ' + passo.acertos + ' de ' + valem + '. ' + (contavaAntes ? '' : 'Seu dia contou para a sequência.')));
      if (!contavaAntes) diaQueContou();
    } else {
      area.appendChild(el('div', 'atv-fim-emoji', '🧠'));
      area.appendChild(el('h2', 'atv-pergunta', 'Revisão feita!'));
      area.appendChild(el('p', null, 'Você lembrou ' + passo.acertos + ' de ' + passo.etapas.length + ' cartões.'));
    }
    var b = el('button', 'grande', 'Voltar ao início'); b.onclick = fecharAtividade;
    area.appendChild(b);
  }

  /* =========================================================
     Aulas (aulas.js)
     ========================================================= */
  var APP = {
    el: el, guardar: guardar, ler: ler, hoje: hoje, embaralhar: embaralhar, normal: normal,
    cfg: function () { return cfg; }, perfil: function () { return perfil; },
    geminiJson: geminiJson, temIA: function () { return !!cfg.geminiKey && navigator.onLine !== false; },
    falar: function (t, i, r) { return falar(t, i, r, { guardar: true }); }, pararFala: pararFala, reconhecer: reconhecer, temReconhecimento: temReconhecimento, reportarErro: function (o) { reportarErro(o); },
    avisoToast: avisoToast, abrirModal: abrirModal, renderInicio: function () { renderInicio(); },
    novoCartao: function (f, v, t) { novoCartao(f, v, t); guardar('cartoes', cartoes); }, registrarEstudo: registrarEstudo,
    comProf: aProf, questoesBanco: function () { return C.questoes; }
  };
  var AU = window.criarAulas(APP);
  APP.renderExercicio = AU.renderExercicio;
  APP.resumoProgresso = function () {
    var seq = calcularSequencia();
    if (seq.dias > (perfil.recorde || 0)) { perfil.recorde = seq.dias; guardar('perfil', perfil); }
    var est = AU.estatisticas();
    est.push({ nivel: 'C2', nome: 'Proficiente', total: 0, feitas: 0, modulos: 0, provas: 0, atual: cfg.nivel === 'C2' });
    return {
      sequencia: seq.dias, recorde: perfil.recorde || seq.dias,
      diasEstudados: Object.keys(diario).filter(diaContou).length,
      conversas: perfil.conversas || 0, missoes: Object.keys(missoes).length,
      aulas: est.reduce(function (t, n) { return t + n.feitas; }, 0), provas: est.reduce(function (t, n) { return t + n.provas; }, 0),
      palavras: (perfil.palavras || []).length, niveis: est,
      erros: (perfil.erros || []).slice().sort(function (a, b) { return b.n - a.n; }).slice(0, 5)
    };
  };
  var EX = window.criarExtras(APP);
  window.__EX = EX;
  $('btnDicionario').onclick = function () { EX.abrirDicionario(); };
  $('btnProgresso').onclick = function () { EX.abrirPainel(); };
  $('btnLeituras').onclick = function () { EX.abrirLeituras(); };
  $('btnMidia').onclick = function () { EX.abrirMidia(); };
  $('btnDicInicio').onclick = function () { EX.abrirDicionario(); };
  // som das respostas no chat, direto no topo
  var ICONE_SOM = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9h4l5-4v14l-5-4H4z"/>';
  function renderBotaoSom() { var b = $('btnSom'); b.innerHTML = ICONE_SOM + (cfg.lerRespostas ? '<path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/>' : '<path d="M17 9l5 6M22 9l-5 6"/>') + '</svg>'; b.setAttribute('aria-label', cfg.lerRespostas ? 'Desligar a voz das respostas' : 'Ligar a voz das respostas'); }
  $('btnSom').onclick = function () {
    cfg.lerRespostas = !cfg.lerRespostas; guardar('cfg', cfg); renderBotaoSom(); preencherForm();
    if (!cfg.lerRespostas) pararFala();
    avisoToast(cfg.lerRespostas ? 'Respostas em voz alta: ligado' : 'Respostas em voz alta: desligado');
  };
  // widget da tela inicial do Android
  function atualizarWidget() {
    var dados = { dias: calcularSequencia().dias, contou: diaContou(hoje()), dia: hoje(), prox: AU.proxima() };
    guardar('widget', dados).then(function () { nativo('atualizarWidget'); });
  }

  /* =========================================================
     Tela Início
     ========================================================= */
  function renderInicio() {
    if (!$('tela-inicio')) return;
    var h = hoje();
    var nome = cfg.aluno ? cfg.aluno.split(' ')[0] : '';
    var hora = new Date().getHours();
    $('saudacao').textContent = (hora < 12 ? 'Bom dia' : hora < 18 ? 'Boa tarde' : 'Boa noite') + (nome ? ', ' + nome : '') + '!';
    var dt = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
    $('dataHoje').textContent = dt.charAt(0).toUpperCase() + dt.slice(1);
    var seq = calcularSequencia();
    $('seqDias').textContent = seq.dias;
    $('seqRotulo').textContent = seq.dias === 1 ? 'dia seguido' : 'dias seguidos';
    $('folgas').textContent = '';
    for (var i = 0; i < 2; i++) $('folgas').appendChild(el('span', 'folga' + (i < seq.folgas ? ' livre' : ''), '❄'));
    $('folgasTxt').textContent = seq.folgas + (seq.folgas === 1 ? ' folga disponível' : ' folgas disponíveis') + ' nesta semana';
    var contou = diaContou(h), d = diario[h] || { falas: 0 };
    $('checkin').classList.toggle('feito', contou);
    $('checkinIcone').textContent = contou ? '✓' : Math.min(5, d.falas) + '/5';
    $('checkinTxt').textContent = contou ? 'Dia contou!' : 'Faça a atividade, uma aula ou 5 falas com ' + aProf();
    var aFeita = atividade && atividade.data === h && atividade.feita;
    $('atvStatus').textContent = aFeita ? 'Feita hoje ✓' : '3 questões, 1 cartão e 1 curiosidade';
    $('btnAtividade').textContent = aFeita ? 'Refazer' : 'Começar';
    $('itemAtividade').classList.toggle('feito', !!aFeita);
    var ms = metasSemana();
    barra('metaConv', ms.conversas, Number(cfg.metaConversas) || 3);
    barra('metaAtiv', ms.atividades, Number(cfg.metaAtividades) || 5);
    AU.renderCartaoInicio();
    atualizarWidget();
    var devidos = cartoes.filter(function (c) { return c.devido <= h; }).length;
    $('cardRevisao').hidden = devidos === 0;
    $('revisaoTxt').textContent = devidos + (devidos === 1 ? ' cartão para revisar' : ' cartões para revisar');
    // avisos
    $('avisoNivel').hidden = !perfil.nivelSugerido;
    if (perfil.nivelSugerido) $('avisoNivelTxt').textContent = maiuscula(aProf()) + ' acha que você já está no nível ' + perfil.nivelSugerido + '. Quer subir?';
    var semBackup = cfg.ultimoBackup ? diasEntre(cfg.ultimoBackup, h) > 7 : (cfg.inicio && diasEntre(cfg.inicio, h) > 7);
    $('avisoBackup').hidden = !semBackup;
    $('avisoChave').hidden = !!cfg.geminiKey;
    // missões
    C.unidades.forEach(function (u) {
      $('unidadeTitulo').textContent = u.titulo;
      var feitas = u.missoes.filter(function (m) { return missoes[m.id]; }).length;
      $('unidadeProg').textContent = feitas + ' de ' + u.missoes.length + ' missões';
      var lista = $('listaMissoes'); lista.innerHTML = '';
      u.missoes.forEach(function (m) {
        var b = el('button', 'missao' + (missoes[m.id] ? ' feita' : ''));
        b.appendChild(el('span', 'missao-icone', m.icone));
        b.appendChild(el('span', 'missao-nome', m.titulo));
        b.appendChild(el('span', 'missao-check', missoes[m.id] ? '✓' : '›'));
        b.onclick = function () { abrirMissao(m.id); };
        lista.appendChild(b);
      });
    });
  }
  function barra(id, valor, meta) {
    $(id + 'Txt').textContent = Math.min(valor, 99) + ' de ' + meta;
    $(id + 'Barra').style.width = Math.min(100, Math.round(valor / meta * 100)) + '%';
  }
  $('btnConversar').onclick = function () { mostrarTela('chat'); };
  $('btnAtividade').onclick = abrirAtividade;
  $('btnRevisar').onclick = abrirRevisao;
  $('btnNivelSim').onclick = function () {
    cfg.nivel = perfil.nivelSugerido; perfil.nivelSugerido = ''; perfil.conversasDesdeNivel = 0; AU.nivelReset();
    guardar('cfg', cfg); guardar('perfil', perfil); preencherForm(); renderInicio();
    avisoToast('Nível atualizado para ' + cfg.nivel + '.');
  };
  $('btnNivelNao').onclick = function () { perfil.nivelSugerido = ''; perfil.conversasDesdeNivel = 0; guardar('perfil', perfil); renderInicio(); };
  $('btnBackupAviso').onclick = exportarBackup;
  $('btnChaveAviso').onclick = function () { mostrarTela('ajustes'); abrirGrupoAjustes('tecnico'); };

  /* =========================================================
     Ligação ao vivo (Gemini Live) com viva-voz
     ========================================================= */
  var lig = null;
  var Chamada = null;
  try { if (isNativo && window.capacitorExports && window.capacitorExports.registerPlugin) Chamada = window.capacitorExports.registerPlugin('Chamada'); } catch (e) {}
  function nativo(metodo, args) {
    if (!Chamada) return;
    try { var r = Chamada[metodo](args || {}); if (r && r.catch) r.catch(function () {}); } catch (e) {}
  }
  function estadoLig(t) { $('estadoLigacao').textContent = t; }
  function aplicarVivaVoz() {
    var b = $('btnVivaVoz');
    b.classList.toggle('ligado', !!cfg.vivaVoz);
    b.setAttribute('aria-pressed', cfg.vivaVoz ? 'true' : 'false');
    b.textContent = cfg.vivaVoz ? '🔊 Viva-voz ligado' : '🔈 Viva-voz desligado';
    var emLigacao = !!lig;
    $('orbeWrap').hidden = !(emLigacao && cfg.vivaVoz);
    $('avisoOuvido').hidden = !(emLigacao && !cfg.vivaVoz);
    $('explicaLig').hidden = emLigacao;
    if (emLigacao && lig.pronto) nativo('alternar', { vivaVoz: !!cfg.vivaVoz });
  }
  $('btnVivaVoz').onclick = function () { cfg.vivaVoz = !cfg.vivaVoz; guardar('cfg', cfg); aplicarVivaVoz(); };

  function desenharOrbe() {
    if (!lig) return;
    lig.quadro = requestAnimationFrame(desenharOrbe);
    if ($('orbeWrap').hidden) return;
    var cv = $('orbe'), dpr = window.devicePixelRatio || 1, tam = 260, lado = 220, esc = dpr * lado / tam;
    if (cv.width !== Math.round(lado * dpr)) { cv.width = Math.round(lado * dpr); cv.height = Math.round(lado * dpr); }
    var g = cv.getContext('2d');
    g.setTransform(esc, 0, 0, esc, 0, 0);
    g.clearRect(0, 0, tam, tam);
    var t = performance.now() / 1000, c = tam / 2;
    var bins = null, voz = 0;
    if (lig.analisador) {
      bins = lig.bins || (lig.bins = new Uint8Array(lig.analisador.frequencyBinCount));
      lig.analisador.getByteFrequencyData(bins);
      var soma = 0; for (var i = 0; i < 48; i++) soma += bins[i];
      voz = Math.min(1, soma / (48 * 160));
    }
    lig.vozSuave = (lig.vozSuave || 0) * 0.8 + voz * 0.2;
    var aluna = Math.min(1, (lig.nivelMic || 0) * 8);
    lig.alunaSuave = (lig.alunaSuave || 0) * 0.8 + aluna * 0.2;
    var v = lig.vozSuave, a = lig.alunaSuave;
    var cor = v >= a ? '34,211,238' : corMarcaRgb();
    var forca = Math.max(v, a);
    var r0 = 34 + forca * 26;
    var grad = g.createRadialGradient(c, c, 0, c, c, r0 * 1.8);
    grad.addColorStop(0, 'rgba(' + cor + ',0.95)'); grad.addColorStop(0.45, 'rgba(' + cor + ',0.35)'); grad.addColorStop(1, 'rgba(' + cor + ',0)');
    g.fillStyle = grad; g.beginPath(); g.arc(c, c, r0 * 1.8, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(255,255,255,' + (0.55 + forca * 0.4) + ')';
    g.beginPath(); g.arc(c, c, 10 + forca * 8, 0, Math.PI * 2); g.fill();
    g.lineCap = 'round';
    g.strokeStyle = 'rgba(' + cor + ',0.8)'; g.lineWidth = 2;
    g.setLineDash([14, 10]); g.beginPath(); g.arc(c, c, 70, t * 0.8, t * 0.8 + Math.PI * 2); g.stroke(); g.setLineDash([]);
    g.lineWidth = 3; g.strokeStyle = 'rgba(' + cor + ',0.55)';
    for (var k = 0; k < 3; k++) { var ini = -t * 0.5 + k * (Math.PI * 2 / 3); g.beginPath(); g.arc(c, c, 88, ini, ini + 1.2 + forca * 0.6); g.stroke(); }
    var n = 64;
    for (var j = 0; j < n; j++) {
      var val = bins ? bins[2 + Math.floor(j * 0.7)] / 255 : 0;
      var amp = Math.max(val * v * 1.6, a * 0.5 * (0.5 + 0.5 * Math.sin(t * 8 + j)));
      var ang = (j / n) * Math.PI * 2 + t * 0.15, r1 = 100, r2 = 104 + amp * 22;
      g.strokeStyle = 'rgba(' + cor + ',' + (0.35 + amp * 0.65) + ')'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(c + Math.cos(ang) * r1, c + Math.sin(ang) * r1); g.lineTo(c + Math.cos(ang) * r2, c + Math.sin(ang) * r2); g.stroke();
    }
    g.strokeStyle = 'rgba(' + cor + ',0.35)'; g.lineWidth = 1;
    g.beginPath(); g.arc(c, c, 124, 0, Math.PI * 2); g.stroke();
    for (var mm = 0; mm < 12; mm++) {
      var am = mm / 12 * Math.PI * 2 - t * 0.1;
      g.beginPath(); g.moveTo(c + Math.cos(am) * 118, c + Math.sin(am) * 118); g.lineTo(c + Math.cos(am) * 124, c + Math.sin(am) * 124); g.stroke();
    }
  }
  function b64DeBytes(bytes) {
    var s = '', p = 0x8000;
    for (var i = 0; i < bytes.length; i += p) s += String.fromCharCode.apply(null, bytes.subarray(i, i + p));
    return btoa(s);
  }
  function bytesDeB64(b64) {
    var s = atob(b64), out = new Uint8Array(s.length);
    for (var i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
    return out;
  }
  function mensagemSetup(tentativa) {
    var fala = { voiceConfig: { prebuiltVoiceConfig: { voiceName: cfg.vozLive || 'Kore' } } };
    var setup = { model: 'models/' + cfg.modeloLive, systemInstruction: { parts: [{ text: promptProfessor('ligacao') }] }, inputAudioTranscription: {}, outputAudioTranscription: {} };
    var vad = { automaticActivityDetection: { disabled: false, startOfSpeechSensitivity: 'START_SENSITIVITY_HIGH', endOfSpeechSensitivity: 'END_SENSITIVITY_HIGH', prefixPaddingMs: 40, silenceDurationMs: 500 } };
    if (tentativa === 1) { setup.generationConfig = { responseModalities: ['AUDIO'], speechConfig: fala }; setup.realtimeInputConfig = vad; }
    else if (tentativa === 2) { setup.responseModalities = ['AUDIO']; setup.speechConfig = fala; setup.realtimeInputConfig = vad; }
    else setup.generationConfig = { responseModalities: ['AUDIO'], speechConfig: fala };
    return { setup: setup };
  }
  function comecarLigacaoUI() { if (lig) { ctxSaida(); lig.quadro = requestAnimationFrame(desenharOrbe); aplicarVivaVoz(); } }
  function ligar(tentativa) {
    try { precisaChave(); } catch (e) { bolha($('chatLig'), 'erro', e.message); return; }
    tentativa = tentativa || 1;
    pararFala();
    estadoLig('Chamando…');
    $('btnLigar').textContent = 'Desligar'; $('btnLigar').classList.add('parar');
    if (tentativa === 1) { transcricaoLigacao = []; missaoFeitaNaLigacao = false; sessao.exprUsadas = {}; $('chatLig').innerHTML = ''; $('btnFeedbackLig').hidden = true; ultimaAnaliseLig = null; }
    var ws = new WebSocket('wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent?key=' + encodeURIComponent(cfg.geminiKey));
    if (tentativa === 1) { contarUso('ligacao'); inicioLigUso = Date.now(); }
    lig = { ws: ws, tentativa: tentativa, pronto: false, fontes: [], proximo: 0, falaAluno: null, falaProf: null, encerrando: false, silencioDesde: 0, falouNoTurno: false };
    ws.onopen = function () { ws.send(JSON.stringify(mensagemSetup(tentativa))); };
    ws.onmessage = function (ev) {
      var tratar = function (txt) { try { mensagemLive(JSON.parse(txt)); } catch (e) {} };
      if (typeof ev.data === 'string') tratar(ev.data);
      else if (ev.data && ev.data.text) ev.data.text().then(tratar);
    };
    ws.onclose = function (ev) {
      var atual = lig;
      if (!atual || atual.ws !== ws) return;
      var motivo = ev.reason || ('código ' + ev.code);
      if (!atual.pronto && !atual.encerrando && atual.tentativa < 3) {
        limparLigacao(true); ligar(atual.tentativa + 1); comecarLigacaoUI(); return;
      }
      var foiUsuario = atual.encerrando;
      limparLigacao(false);
      if (!foiUsuario) {
        var dica = /quota|exhaust|429/i.test(motivo) ? 'Limite gratuito da ligação atingido por agora.'
          : /not found|unsupported|model/i.test(motivo) ? 'O modelo da ligação não aceitou. Confira em Ajustes > Configuração técnica ("Testar a chave" lista os disponíveis).'
          : /API key|permission|denied/i.test(motivo) ? 'A chave do Google foi recusada. Confira em Ajustes.' : '';
        bolha($('chatLig'), 'erro', 'A ligação caiu: ' + motivo + (dica ? '\n' + dica : ''));
      }
    };
  }
  function anotar(papel, texto) {
    var ult = transcricaoLigacao[transcricaoLigacao.length - 1];
    if (ult && ult.role === papel && !ult.fechada) ult.content += texto;
    else { transcricaoLigacao.push({ role: papel, content: texto }); ult = transcricaoLigacao[transcricaoLigacao.length - 1]; }
    if (cfg.missaoAtiva && lig) {
      if (papel === 'user') marcarExpressoes(texto);
      else if (!missaoFeitaNaLigacao && /mission complete/i.test(ult.content)) { missaoFeitaNaLigacao = true; avisoToast('🏁 Missão concluída! Pode desligar quando quiser.'); }
    }
  }
  function fecharFalas() { transcricaoLigacao.forEach(function (m) { m.fechada = true; }); }
  function mensagemLive(m) {
    if (!lig) return;
    if (m.setupComplete) {
      lig.pronto = true;
      estadoLig('No ar: pode falar');
      iniciarMicLive().then(function () {
        if (!lig) return;
        nativo('iniciar', { vivaVoz: !!cfg.vivaVoz });
        setTimeout(function () { if (lig) nativo('alternar', { vivaVoz: !!cfg.vivaVoz }); }, 700);
        aplicarVivaVoz();
      }).catch(function (e) { bolha($('chatLig'), 'erro', e.message); desligar(); });
      return;
    }
    if (m.goAway) bolha($('chatLig'), 'sistema', 'A ligação vai encerrar em instantes (limite da sessão).');
    var sc = m.serverContent;
    if (!sc) return;
    if (sc.interrupted) pararAudioLive();
    if (sc.inputTranscription && sc.inputTranscription.text) {
      if (!lig.falaAluno) { lig.falaAluno = bolha($('chatLig'), 'aluno', ''); lig.falaProf = null; fecharFalas(); }
      lig.falaAluno.textContent += sc.inputTranscription.text;
      anotar('user', sc.inputTranscription.text);
      rolar($('chatLig'));
    }
    if (sc.outputTranscription && sc.outputTranscription.text) {
      if (!lig.falaProf) { lig.falaProf = bolha($('chatLig'), 'aluno', ''); lig.falaProf.className = 'msg prof'; lig.falaAluno = null; fecharFalas(); }
      lig.falaProf.textContent += sc.outputTranscription.text;
      anotar('assistant', sc.outputTranscription.text);
      rolar($('chatLig'));
    }
    if (sc.modelTurn && sc.modelTurn.parts) {
      sc.modelTurn.parts.forEach(function (p) {
        if (p.inlineData && p.inlineData.data && /audio/.test(p.inlineData.mimeType || 'audio')) tocarPcm(p.inlineData.data, p.inlineData.mimeType);
      });
      estadoLig(nomeProf() + ' falando…');
    }
    if (sc.turnComplete) { lig.falaProf = null; lig.falaAluno = null; fecharFalas(); estadoLig('No ar: pode falar'); }
  }
  function iniciarMicLive() {
    return pedirMicrofone().then(function (stream) {
      if (!lig) { stream.getTracks().forEach(function (t) { t.stop(); }); return; }
      var AC = window.AudioContext || window.webkitAudioContext, ctx;
      try { ctx = new AC({ sampleRate: 16000 }); } catch (e) { ctx = new AC(); }
      var src = ctx.createMediaStreamSource(stream);
      var proc = ctx.createScriptProcessor(1024, 1, 1);
      var mudo = ctx.createGain(); mudo.gain.value = 0;
      var razao = ctx.sampleRate / 16000;
      proc.onaudioprocess = function (e) {
        if (!lig || !lig.pronto || lig.ws.readyState !== 1) return;
        var entrada = e.inputBuffer.getChannelData(0);
        var n = Math.floor(entrada.length / razao), pcm = new Int16Array(n), soma = 0;
        // no viva-voz sem fone, o microfone fica mudo enquanto a professora fala
        var professoraFalando = lig.ctxOut && lig.ctxOut.currentTime < lig.proximo + 0.25;
        var mutar = professoraFalando && cfg.vivaVoz && !cfg.interromper;
        for (var i = 0; i < n; i++) {
          var v = mutar ? 0 : entrada[Math.floor(i * razao)];
          soma += v * v; v = Math.max(-1, Math.min(1, v));
          pcm[i] = v < 0 ? v * 0x8000 : v * 0x7fff;
        }
        var rms = Math.sqrt(soma / Math.max(1, n));
        lig.nivelMic = rms;
        $('nivelLig').style.width = Math.min(100, rms * 600) + '%';
        lig.ws.send(JSON.stringify({ realtimeInput: { audio: { data: b64DeBytes(new Uint8Array(pcm.buffer)), mimeType: 'audio/pcm;rate=16000' } } }));
        var agora = Date.now();
        if (rms > 0.03) { lig.falouNoTurno = true; lig.silencioDesde = 0; }
        else if (lig.falouNoTurno) {
          if (!lig.silencioDesde) lig.silencioDesde = agora;
          if (agora - lig.silencioDesde > 550) {
            lig.falouNoTurno = false; lig.silencioDesde = 0;
            lig.ws.send(JSON.stringify({ realtimeInput: { audioStreamEnd: true } }));
            estadoLig(nomeProf() + ' pensando…');
          }
        }
      };
      src.connect(proc); proc.connect(mudo); mudo.connect(ctx.destination);
      lig.micStream = stream; lig.ctxMic = ctx; lig.proc = proc;
    });
  }
  function ctxSaida() {
    if (!lig.ctxOut) {
      lig.ctxOut = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
      lig.analisador = lig.ctxOut.createAnalyser();
      lig.analisador.fftSize = 256; lig.analisador.smoothingTimeConstant = 0.6;
      lig.analisador.connect(lig.ctxOut.destination);
    }
    if (lig.ctxOut.state === 'suspended') lig.ctxOut.resume();
    return lig.ctxOut;
  }
  function tocarPcm(b64, mime) {
    var taxa = 24000, m = /rate=(\d+)/.exec(mime || '');
    if (m) taxa = Number(m[1]);
    var bytes = bytesDeB64(b64);
    var amostras = new Int16Array(bytes.buffer, bytes.byteOffset, Math.floor(bytes.length / 2));
    var ctx = ctxSaida();
    var buf = ctx.createBuffer(1, amostras.length, taxa), canal = buf.getChannelData(0);
    for (var i = 0; i < amostras.length; i++) canal[i] = amostras[i] / 32768;
    var fonte = ctx.createBufferSource();
    fonte.buffer = buf; fonte.connect(lig.analisador || ctx.destination);
    var inicio = Math.max(ctx.currentTime, lig.proximo);
    fonte.start(inicio);
    lig.proximo = inicio + buf.duration;
    lig.fontes.push(fonte);
    fonte.onended = function () { var k = lig ? lig.fontes.indexOf(fonte) : -1; if (k >= 0) lig.fontes.splice(k, 1); };
  }
  function pararAudioLive() {
    if (!lig) return;
    lig.fontes.forEach(function (f) { try { f.stop(); } catch (e) {} });
    lig.fontes = []; lig.proximo = 0;
  }
  var ultimaAnaliseLig = null;
  function limparLigacao(silencioso) {
    if (!lig) return;
    pararAudioLive();
    if (lig.quadro) cancelAnimationFrame(lig.quadro);
    nativo('encerrar');
    if (lig.proc) lig.proc.disconnect();
    if (lig.micStream) lig.micStream.getTracks().forEach(function (t) { t.stop(); });
    if (lig.ctxMic) lig.ctxMic.close();
    if (lig.ctxOut) lig.ctxOut.close();
    lig = null;
    $('nivelLig').style.width = '0';
    aplicarVivaVoz();
    if (!silencioso) {
      $('btnLigar').textContent = '📞 Ligar'; $('btnLigar').classList.remove('parar');
      estadoLig('Pronta para ligar');
      if (inicioLigUso) { contarUso('minutos', (Date.now() - inicioLigUso) / 60000); inicioLigUso = 0; }
      posLigacao();
    }
  }
  // depois da ligação: conta as falas, conclui missão e guarda o que a professora aprendeu
  function posLigacao() {
    var falasAluna = transcricaoLigacao.filter(function (m) { return m.role === 'user' && m.content.trim(); }).length;
    $('btnFeedbackLig').hidden = falasAluna < 2;
    if (!falasAluna) return;
    var d = diaDe(hoje()), contavaAntes = diaContou(hoje());
    d.falas += falasAluna;
    if (falasAluna >= 3) d.conversas++;
    if (cfg.missaoAtiva && (missaoFeitaNaLigacao || falasAluna >= 10)) concluirMissao(false);
    else if (cfg.missaoAtiva) sairMissao(true);
    guardar('diario', diario);
    if (!contavaAntes && diaContou(hoje())) diaQueContou();
    renderInicio();
    if (falasAluna >= 2 && cfg.geminiKey) ultimaAnaliseLig = analisarConversa(transcricaoLigacao.slice());
  }
  var inicioLigUso = 0;
  function desligar() {
    if (inicioLigUso) { contarUso('minutos', (Date.now() - inicioLigUso) / 60000); inicioLigUso = 0; }
    if (!lig) return;
    lig.encerrando = true;
    try { lig.ws.close(); } catch (e) {}
    limparLigacao(false);
  }
  $('btnLigar').onclick = function () { if (lig) { desligar(); return; } ligar(1); comecarLigacaoUI(); };
  $('chkInterromper').onchange = function () { cfg.interromper = this.checked; guardar('cfg', cfg); };
  function feedbackLigacao() {
    if (!ultimaAnaliseLig) { abrirModal('Feedback da ligação', 'Converse um pouco mais (pelo menos duas falas suas) para gerar o feedback.'); return; }
    abrirModal('Feedback da ligação', 'Analisando a ligação…');
    ultimaAnaliseLig.then(function (r) { abrirModal('Feedback da ligação', r.feedback); })
      .catch(function (e) { abrirModal('Feedback da ligação', e.message); ultimaAnaliseLig = null; });
  }
  $('btnFeedbackLig').onclick = feedbackLigacao;

  /* =========================================================
     Lembretes (notificações locais)
     ========================================================= */
  var LN = window.capacitorLocalNotifications && window.capacitorLocalNotifications.LocalNotifications;
  function pedirPermissaoLembretes() {
    if (!isNativo || !LN) return Promise.resolve(false);
    return LN.requestPermissions().then(function (r) { return r.display === 'granted'; }).catch(function () { return false; });
  }
  // o lembrete diz o que fazer: revisão pendente, a próxima aula ou a atividade
  function textoLembrete(fimDoDia) {
    var devidos = cartoes.filter(function (c) { return c.devido <= hoje(); }).length;
    var prox = AU.proxima();
    if (devidos >= 3) return devidos + ' cartões esperando revisão. Leva 2 minutos e conta o dia' + (fimDoDia ? ' 🔥' : '.');
    if (prox) return (prox.indexOf('Prova:') === 0 ? 'Sua ' + prox.charAt(0).toLowerCase() + prox.slice(1) : 'Sua aula "' + prox + '"') + ' te espera. Bora?';
    return 'Bora praticar 5 minutinhos com ' + aProf() + '?';
  }
  function agendarLembretes() {
    if (!isNativo || !LN) return Promise.resolve();
    return LN.checkPermissions().then(function (p) {
      if (p.display !== 'granted') return;
      var ids = [100]; for (var i = 0; i < 7; i++) ids.push(200 + i);
      return LN.createChannel({ id: 'lembretes', name: 'Lembretes de estudo', importance: 4 }).catch(function () {})
        .then(function () { return LN.cancel({ notifications: ids.map(function (id) { return { id: id }; }) }).catch(function () {}); })
        .then(function () {
          var hm = (cfg.lembreteHora || '19:00').split(':');
          var lista = [{
            id: 100, channelId: 'lembretes', title: 'Hora do inglês!',
            body: textoLembrete(),
            schedule: { on: { hour: +hm[0], minute: +hm[1] }, allowWhileIdle: true }
          }];
          var agora = new Date();
          for (var k = 0; k < 7; k++) {
            var dia = somarDias(hoje(), k);
            if (diaContou(dia)) continue;
            var quando = deStr(dia); quando.setHours(20, 0, 0, 0);
            if (quando <= agora) continue;
            lista.push({ id: 200 + k, channelId: 'lembretes', title: 'Seu dia ainda não contou',
              body: k === 0 ? textoLembrete(true) : 'Uma atividade de 5 minutos mantém sua sequência 🔥', schedule: { at: quando, allowWhileIdle: true } });
          }
          return LN.schedule({ notifications: lista });
        });
    }).catch(function () {});
  }

  /* =========================================================
     Backup
     ========================================================= */
  var FS = window.capacitorFilesystemPluginCapacitor && window.capacitorFilesystemPluginCapacitor.Filesystem;
  var Share = window.capacitorShare && window.capacitorShare.Share;
  function dadosBackup() {
    var c = Object.assign({}, cfg); delete c.geminiKey;
    return Object.assign({ app: 'app-ingles', versao: VERSAO, data: new Date().toISOString(), cfg: c, historico: historico, perfil: perfil, diario: diario, cartoes: cartoes, missoes: missoes }, AU.dadosBackup(), EX.dadosBackup());
  }
  function exportarBackup() {
    var json = JSON.stringify(dadosBackup());
    var nome = 'backup-app-ingles-' + hoje() + '.json';
    var marcar = function () { cfg.ultimoBackup = hoje(); guardar('cfg', cfg); renderInicio(); };
    if (isNativo && FS && Share) {
      FS.writeFile({ path: nome, data: json, directory: 'CACHE', encoding: 'utf8' })
        .then(function (r) { return Share.share({ title: 'Backup do Lero', files: [r.uri] }); })
        .then(marcar)
        .catch(function (e) { if (!/cancel/i.test(String(e && e.message))) avisoToast('Não foi possível exportar: ' + (e && e.message)); });
      return;
    }
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
    a.download = nome; document.body.appendChild(a); a.click(); a.remove();
    marcar();
  }
  function importarBackup(arquivo) {
    var fr = new FileReader();
    fr.onload = function () {
      var d;
      try { d = JSON.parse(fr.result); } catch (e) { avisoToast('Arquivo inválido.'); return; }
      if (!d || d.app !== 'app-ingles') { avisoToast('Este arquivo não é um backup do Lero.'); return; }
      abrirModal('Restaurar backup', 'Isso substitui o histórico, a memória, a sequência, as aulas e os cartões deste celular pelos do backup de ' +
        new Date(d.data).toLocaleDateString('pt-BR') + '. A chave do Google deste celular continua.', [
        { texto: 'Cancelar' },
        { texto: 'Restaurar', classe: 'grande', acao: function () {
          var chave = cfg.geminiKey;
          cfg = Object.assign({}, PADRAO, d.cfg || {}, { geminiKey: chave, onboardingFeito: true });
          historico = d.historico || []; perfil = Object.assign(perfilVazio(), d.perfil || {});
          diario = d.diario || {}; cartoes = d.cartoes || []; missoes = d.missoes || {}; atividade = null;
          AU.restaurar(d); AU.nivelReset(); EX.restaurar(d);
          salvarTudo(); preencherForm(); renderChat(); renderInicio(); renderMemoria(); agendarLembretes();
          avisoToast('Backup restaurado.');
        } }
      ]);
    };
    fr.readAsText(arquivo);
  }
  $('btnExportar').onclick = exportarBackup;
  $('btnImportar').onclick = function () { $('arquivoBackup').click(); };
  $('arquivoBackup').onchange = function () { if (this.files[0]) importarBackup(this.files[0]); this.value = ''; };

  /* =========================================================
     Primeiro acesso
     ========================================================= */
  var obPasso = 0;
  function abrirOnboarding() {
    $('obNome').value = cfg.aluno || '';
    $('obNivel').value = cfg.nivel;
    $('obHora').value = cfg.lembreteHora || '19:00';
    var objs = (cfg.objetivos || '').toLowerCase();
    Array.prototype.forEach.call(document.querySelectorAll('.ob-chip[data-obj]'), function (c) {
      c.classList.toggle('sel', objs.indexOf(c.getAttribute('data-obj').toLowerCase()) >= 0);
      c.onclick = function () { c.classList.toggle('sel'); };
    });
    $('obProfNome').value = cfg.professor || '';
    marcarGeneroOb(cfg.generoProf || 'f');
    obPasso = 0; mostrarOb();
    $('onboarding').hidden = false;
  }
  function marcarGeneroOb(g) {
    Array.prototype.forEach.call(document.querySelectorAll('.ob-genero'), function (b) { b.classList.toggle('sel', b.getAttribute('data-g') === g); });
    $('obProfNome').placeholder = g === 'm' ? 'ex.: Leo, Sam, Mike' : 'ex.: Lia, Kate, Sophie';
  }
  Array.prototype.forEach.call(document.querySelectorAll('.ob-genero'), function (b) {
    b.onclick = function () { marcarGeneroOb(b.getAttribute('data-g')); };
  });
  function generoOb() { var s = document.querySelector('.ob-genero.sel'); return s ? s.getAttribute('data-g') : 'f'; }
  function ajustarVozPorGenero() {
    if (cfg.vozLive === 'Kore' || cfg.vozLive === 'Charon' || !cfg.vozLive) cfg.vozLive = ehProfessor() ? 'Charon' : 'Kore';
  }
  // para quem já usava o app: escolher o nome da professora uma vez
  function pedirNomeProf() {
    abrirModal('Dê um nome para sua professora', '', [
      { texto: 'Depois' , acao: function () { cfg.profDefinido = true; guardar('cfg', cfg); } },
      { texto: 'Salvar', classe: 'grande', acao: function () {
        cfg.professor = $('mpNome').value.trim();
        cfg.generoProf = $('mpGenero').value;
        cfg.profDefinido = true; ajustarVozPorGenero();
        guardar('cfg', cfg); preencherForm(); renderChat(); renderInicio();
        avisoToast(cfg.professor ? 'Prazer, eu sou ' + cfg.professor + '!' : 'Tudo certo.');
      } }
    ]);
    var t = $('modalTexto');
    t.appendChild(el('p', null, 'Agora quem escolhe o nome é você. Pode ser professora ou professor.'));
    var sel = el('select', 'campo-modal'); sel.id = 'mpGenero';
    [['f', 'Professora'], ['m', 'Professor']].forEach(function (o) { var op = el('option', null, o[1]); op.value = o[0]; sel.appendChild(op); });
    sel.value = cfg.generoProf || 'f';
    var inp = el('input', 'campo-modal'); inp.id = 'mpNome'; inp.placeholder = 'Nome (ex.: Lia, Kate, Leo)'; inp.value = cfg.professor || '';
    t.appendChild(sel); t.appendChild(inp);
  }
  function mostrarOb() {
    Array.prototype.forEach.call(document.querySelectorAll('.ob-passo'), function (p, k) { p.hidden = k !== obPasso; });
    Array.prototype.forEach.call(document.querySelectorAll('.ob-ponto'), function (p, k) { p.classList.toggle('atual', k === obPasso); });
    $('obVoltar').style.visibility = obPasso ? 'visible' : 'hidden';
    $('obSeguir').textContent = obPasso === 3 ? 'Começar' : 'Continuar';
    if (obPasso === 1) $('obOla').textContent = 'Oi! Eu sou ' + (cfg.professor || (ehProfessor() ? 'seu professor' : 'sua professora')) + (cfg.professor ? (ehProfessor() ? ', seu professor de inglês.' : ', sua professora de inglês.') : ' de inglês.');
  }
  $('obVoltar').onclick = function () { if (obPasso) { obPasso--; mostrarOb(); } };
  $('obSeguir').onclick = function () {
    if (obPasso === 0) {
      if (!$('obProfNome').value.trim()) { $('obProfNome').focus(); return; }
      cfg.professor = $('obProfNome').value.trim();
      cfg.generoProf = generoOb(); cfg.profDefinido = true; ajustarVozPorGenero();
    } else if (obPasso === 1) {
      if (!$('obNome').value.trim()) { $('obNome').focus(); return; }
      cfg.aluno = $('obNome').value.trim();
    } else if (obPasso === 2) {
      var sel = Array.prototype.filter.call(document.querySelectorAll('.ob-chip[data-obj].sel'), function () { return true; })
        .map(function (c) { return c.getAttribute('data-obj'); });
      if (sel.length) cfg.objetivos = sel.join(', ');
      cfg.nivel = $('obNivel').value; AU.nivelReset();
    }
    if (obPasso < 3) { obPasso++; mostrarOb(); return; }
    cfg.lembreteHora = $('obHora').value || '19:00';
    cfg.onboardingFeito = true;
    guardar('cfg', cfg); preencherForm();
    $('onboarding').hidden = true;
    pedirPermissaoLembretes().then(agendarLembretes);
    renderInicio(); renderChat();
    mostrarTela('inicio');
    if (!cfg.geminiKey) {
      abrirModal('Falta um passo para ' + aProf() + ' falar com você',
        'Para conversar e corrigir você, o Lero usa a inteligência artificial do Google, que é gratuita mas pede uma "chave" (um código). Quem instalou o app para você pode colar essa chave. As aulas escritas, as leituras e a revisão já funcionam sem ela.', [
          { texto: 'Depois' },
          { texto: 'Colar a chave agora', classe: 'grande', acao: function () { mostrarTela('ajustes'); abrirGrupoAjustes('tecnico'); } }
        ]);
    }
  };

  /* =========================================================
     Abas e cabeçalho
     ========================================================= */
  var telaAtual = 'inicio';
  var TITULOS = {
    inicio: ['Início', 'Seu inglês de hoje'],
    aulas: ['Aulas', 'Módulos, exercícios e provas'],
    chat: ['Professora', 'Escreva ou mande áudio pelo 🎤'],
    ligacao: ['Ligação', 'Conversa ao vivo'],
    ajustes: ['Ajustes', 'Aluna, professora e app']
  };
  Array.prototype.forEach.call(document.querySelectorAll('.abas button'), function (b) {
    b.onclick = function () { mostrarTela(b.getAttribute('data-tela')); };
  });
  // tamanho do texto escolhido em Ajustes (aumenta a tela inteira por igual)
  function aplicarTamanhoTexto() { document.body.style.zoom = String(Number(cfg.tamanhoTexto) || 1); aplicarTema(); }
  // tema claro, escuro ou automático (segue o celular)
  var mqEscuro = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  function aplicarTema() {
    var escuro = cfg.tema === 'escuro' || (cfg.tema !== 'claro' && mqEscuro && mqEscuro.matches);
    document.documentElement.setAttribute('data-tema', escuro ? 'escuro' : 'claro');
    var m = document.getElementById('corTema'); if (m) m.setAttribute('content', escuro ? '#111827' : '#FAFAF7');
    _corMarca = null;
    if (document.getElementById('btnTema')) renderBotaoTema();
  }
  if (mqEscuro && mqEscuro.addEventListener) mqEscuro.addEventListener('change', aplicarTema);
  var historicoTelas = [];
  function mostrarTela(t, voltando) {
    if (!voltando && t !== telaAtual) { historicoTelas.push(telaAtual); if (historicoTelas.length > 20) historicoTelas.shift(); }
    if (t === 'inicio') historicoTelas = [];
    if (t !== 'chat' && grav) pararGravacao(false);
    if (t !== 'chat' && escutaChat) { escutaChat.cancelar(); escutaChat = null; fimEscutaUI(); }
    if (telaAtual === 'chat' && t !== 'chat') analisarChatPendente(true).catch(function () {});
    telaAtual = t;
    Array.prototype.forEach.call(document.querySelectorAll('.abas button'), function (b) { b.classList.toggle('ativa', b.getAttribute('data-tela') === t); });
    Array.prototype.forEach.call(document.querySelectorAll('.tela'), function (s) { s.classList.toggle('ativa', s.id === 'tela-' + t); });
    $('tituloTela').textContent = t === 'chat' ? (cfg.professor || (ehProfessor() ? 'Professor' : 'Professora')) : TITULOS[t][0];
    $('subTitulo').textContent = TITULOS[t][1];
    var btn = $('btnRelatorio');
    btn.hidden = !(t === 'chat' || t === 'ligacao');
    btn.textContent = t === 'chat' ? 'Encerrar' : 'Feedback';
    $('btnSom').hidden = t !== 'chat'; renderBotaoSom();
    // no chat e na ligação o topo fica só com o essencial; o tema troca nas outras abas
    $('btnTema').hidden = t === 'chat' || t === 'ligacao';
    if (t === 'inicio') { renderInicio(); prepararAtividade(); }
    if (t === 'ajustes') { renderMemoria(); abrirGrupoAjustes(null); }
    if (t === 'aulas') AU.render();
    renderFaixaMissao();
  }
  /* botão voltar do Android: fecha o que estiver aberto, volta para a tela anterior e, no Início, pergunta antes de sair */
  var confirmandoSaida = false;
  function botaoVoltar() {
    if (!$('modal').hidden) { $('modal').hidden = true; confirmandoSaida = false; return; }
    if (AU.voltar()) return;
    if (EX.voltar()) return;
    if (!$('telaAtividade').hidden) { fecharAtividade(); return; }
    if (!$('telaMissao').hidden) { fecharTelaMissao(); return; }
    if (!$('onboarding').hidden) { if (obPasso) { obPasso--; mostrarOb(); return; } }
    else {
      if (grav) { pararGravacao(false); return; }
      if (escutaChat) { escutaChat.cancelar(); escutaChat = null; fimEscutaUI(); return; }
      if (lig && telaAtual === 'ligacao') {
        abrirModal('Encerrar a ligação?', 'A ligação com ' + aProf() + ' será encerrada.', [
          { texto: 'Continuar' }, { texto: 'Encerrar', classe: 'grande', acao: desligar }]);
        return;
      }
      if (telaAtual === 'ajustes' && grupoAjustes) { abrirGrupoAjustes(null); return; }
      if (telaAtual !== 'inicio') { mostrarTela(historicoTelas.pop() || 'inicio', true); return; }
    }
    confirmandoSaida = true;
    abrirModal('Sair do app?', 'Seu progresso fica salvo.', [
      { texto: 'Ficar', acao: function () { confirmandoSaida = false; } },
      { texto: 'Sair', classe: 'grande', acao: function () { if (AppPlugin) AppPlugin.exitApp(); } }
    ]);
  }
  var AppPlugin = window.capacitorApp && window.capacitorApp.App;
  if (isNativo && AppPlugin) AppPlugin.addListener('backButton', botaoVoltar);
  window.__botaoVoltar = botaoVoltar; // para os testes no navegador

  $('btnRelatorio').onclick = function () { if (telaAtual === 'ligacao') feedbackLigacao(); else encerrarConversa(); };
  $('modalFechar') && ($('modalFechar').onclick = function () { $('modal').hidden = true; });

  /* =========================================================
     Ajustes
     ========================================================= */
  var form = $('formAjustes');
  function preencherForm() {
    Object.keys(PADRAO).forEach(function (k) {
      var e = form.elements[k]; if (!e) return;
      if (e.type === 'checkbox') e.checked = !!cfg[k]; else e.value = cfg[k];
    });
    $('chkInterromper').checked = !!cfg.interromper;
    aplicarVivaVoz();
  }
  form.addEventListener('change', function (ev) {
    var horaAntes = cfg.lembreteHora;
    Object.keys(PADRAO).forEach(function (k) {
      var e = form.elements[k]; if (!e) return;
      cfg[k] = e.type === 'checkbox' ? e.checked : (k === 'geminiKey' ? e.value.replace(/\s+/g, '') : e.value.trim());
      if (!cfg[k] && typeof PADRAO[k] === 'string' && PADRAO[k] && k !== 'aluno' && k !== 'interesses' && k !== 'professor') cfg[k] = PADRAO[k];
    });
    cfg.metaConversas = Math.max(1, Math.min(21, parseInt(cfg.metaConversas, 10) || 3));
    cfg.metaAtividades = Math.max(1, Math.min(7, parseInt(cfg.metaAtividades, 10) || 5));
    if (ev && ev.target && ev.target.name === 'generoProf') { ajustarVozPorGenero(); preencherForm(); }
    if (ev && ev.target && (ev.target.name === 'vozChat' || ev.target.name === 'vozLive')) { falhaIA = 0; avisouFalhaIA = false; }
    if (ev && ev.target && (ev.target.name === 'vozChat' || ev.target.name === 'sotaque')) { if (ev.target.name === 'sotaque') preencherVozes(); setTimeout(function () { $('btnOuvirVoz').click(); }, 50); }
    if (ev && ev.target && ev.target.name === 'professor') cfg.profDefinido = true;
    if (ev && ev.target && ev.target.name === 'nivel') AU.nivelReset();
    guardar('cfg', cfg);
    aplicarTamanhoTexto();
    renderMemoria();
    if (telaAtual === 'ajustes' && grupoAjustes === 'professor') abrirGrupoAjustes('professor');
    if (cfg.lembreteHora !== horaAntes) agendarLembretes();
    if (!historico.length) renderChat();
    renderInicio();
  });
  function versaoNum(nome) { var m = nome.match(/(\d+(?:\.\d+)?)/); return m ? parseFloat(m[1]) : 0; }
  $('btnTestar').onclick = function () {
    var out = $('resultadoTeste');
    if (!cfg.geminiKey) { out.textContent = 'Cole a chave primeiro.'; return; }
    out.textContent = 'Testando…';
    fetch(GEMINI + 'models?pageSize=200&key=' + encodeURIComponent(cfg.geminiKey)).then(lerJson).then(function (j) {
      var modelos = j.models || [];
      var nomes = function (metodo) {
        return modelos.filter(function (m) { return (m.supportedGenerationMethods || []).indexOf(metodo) >= 0; }).map(function (m) { return m.name.replace('models/', ''); });
      };
      var texto = nomes('generateContent').filter(function (n) { return /flash/i.test(n) && !/tts|image|live|audio|embed|thinking/i.test(n); });
      var vivos = nomes('bidiGenerateContent');
      var msgs = [];
      if (texto.length && texto.indexOf(cfg.modeloTexto) < 0) {
        var lite = texto.filter(function (n) { return /lite/i.test(n) && !/preview|exp/i.test(n); }).sort(function (a, b) { return versaoNum(b) - versaoNum(a); });
        cfg.modeloTexto = lite[0] || texto.filter(function (n) { return /lite/i.test(n); })[0] || texto[0];
        msgs.push('Modelo do chat trocado para: ' + cfg.modeloTexto);
      }
      if (vivos.length && vivos.indexOf(cfg.modeloLive) < 0) msgs.push('Atenção: "' + cfg.modeloLive + '" não aparece entre os modelos de ligação: ' + vivos.join(', '));
      if (msgs.length) { guardar('cfg', cfg); preencherForm(); }
      return geminiGerar('', [{ role: 'user', parts: [{ text: 'Reply with just: OK' }] }], { maxTokens: 10 }).then(function () {
        out.textContent = 'Funcionando ✓ (chat: ' + cfg.modeloTexto + ')' + (msgs.length ? '\n' + msgs.join('\n') : '');
        renderInicio();
      });
    }).catch(function (e) { out.textContent = e.message; });
  };
  $('btnLimpar').onclick = function () {
    abrirModal('Apagar histórico do chat', 'As mensagens do chat somem deste celular. A memória da professora, a sequência e os cartões continuam.', [
      { texto: 'Cancelar' },
      { texto: 'Apagar', classe: 'perigo', acao: function () {
        historico = []; perfil.processadoAte = 0; salvarHistorico(); guardar('perfil', perfil);
        $('chatLig').innerHTML = ''; $('btnFeedbackLig').hidden = true; renderChat(); avisoToast('Histórico apagado.');
      } }
    ]);
  };
  $('btnRefazerOb').onclick = abrirOnboarding;

  /* o que a professora sabe (ver e apagar) */
  function listaApagavel(area, grupos) {
    var vazio = true;
    grupos.forEach(function (gr) {
      if (!gr[1].length) return;
      vazio = false;
      area.appendChild(el('h3', 'mem-titulo', gr[0] + ' (' + gr[1].length + ')'));
      var ul = el('ul', 'mem-lista');
      gr[1].slice(0, gr[4] || 40).forEach(function (item) {
        var li = el('li', null);
        li.appendChild(el('span', null, gr[2](item)));
        var x = el('button', 'mem-apagar', '✕'); x.type = 'button'; x.setAttribute('aria-label', 'Apagar');
        x.onclick = function () {
          var lista = perfil[gr[3]], k = lista.indexOf(item);
          if (k >= 0) lista.splice(k, 1);
          guardar('perfil', perfil); renderMemoria();
        };
        li.appendChild(x); ul.appendChild(li);
      });
      area.appendChild(ul);
    });
    return vazio;
  }
  function renderMemoria() {
    var area = $('memoria'); if (!area) return;
    // o que a professora lembra da aluna (gostos e assuntos preferidos)
    area.innerHTML = '';
    var vazio = listaApagavel(area, [['Do que você gosta', perfil.gostos, function (g) { return g; }, 'gostos']]);
    if (vazio) area.appendChild(el('p', 'nota', 'Ainda nada. Depois de cada conversa ou ligação, ' + aProf() + ' guarda aqui o que descobriu sobre você.'));
    // aprendizado: erros, palavras e temas
    var ap = $('aprendizado'); ap.innerHTML = '';
    var vazioAp = listaApagavel(ap, [
      ['Erros que se repetem', perfil.erros.slice().sort(function (x, y) { return y.n - x.n; }), function (e) { return '"' + e.errado + '" → "' + e.certo + '"' + (e.n > 1 ? ' (' + e.n + 'x)' : ''); }, 'erros'],
      ['Palavras aprendidas', perfil.palavras.slice().reverse(), function (w) { return w.en + (w.pt ? ' = ' + w.pt : ''); }, 'palavras', 60],
      ['Temas já conversados', perfil.assuntos.slice().reverse(), function (a) { return a; }, 'assuntos']
    ]);
    if (vazioAp) ap.appendChild(el('p', 'nota', 'Ainda nada. Converse com ' + aProf() + ' e encerre a conversa para ver aqui o que você aprendeu.'));
    $('btnApagarMemoria').hidden = vazio && vazioAp;
    $('btnApagarMemoria').textContent = 'Apagar tudo o que ' + aProf() + ' sabe (gostos, erros, palavras e temas)';
    // resumos no menu
    $('ajResumoAluno').textContent = [cfg.aluno || 'Sem nome', 'nível ' + cfg.nivel, cfg.objetivos].filter(Boolean).join(' · ');
    $('ajTituloProf').textContent = tituloProf();
    var pl = function (n, um, varios) { return n + ' ' + (n === 1 ? um : varios); };
    $('ajResumoAprend').textContent = pl(perfil.palavras.length, 'palavra', 'palavras') + ', ' + pl(perfil.erros.length, 'erro anotado', 'erros anotados') + ', ' + pl(perfil.assuntos.length, 'tema', 'temas');
    Array.prototype.forEach.call(document.querySelectorAll('.nome-prof-a'), function (x) { x.textContent = aProf(); });
  }
  // Ajustes: menu principal e telas de cada grupo
  var grupoAjustes = null;
  function tituloProf() { return (ehProfessor() ? 'Professor' : 'Professora') + (cfg.professor ? ' ' + cfg.professor : ''); }
  var NOMES_GRUPOS = { aluno: 'Aluna', professor: 'Professora', aprendizado: 'Aprendizado', rotina: 'Rotina e metas', app: 'Aparência e app', backup: 'Backup', tecnico: 'Configuração técnica' };
  function abrirGrupoAjustes(g) {
    grupoAjustes = g;
    $('ajustesMenu').hidden = !!g;
    Array.prototype.forEach.call(document.querySelectorAll('.ajustes-grupo'), function (d) { d.hidden = d.getAttribute('data-grupo') !== g; });
    if (telaAtual === 'ajustes') {
      var nome = g === 'professor' ? tituloProf() : NOMES_GRUPOS[g];
      $('tituloTela').textContent = g ? nome : 'Ajustes';
      $('subTitulo').textContent = g ? 'Ajustes' : TITULOS.ajustes[1];
    }
    $('formAjustes').scrollTop = 0;
  }
  Array.prototype.forEach.call(document.querySelectorAll('.ajuste-item'), function (b) {
    b.onclick = function () { renderMemoria(); renderEspacoVoz(); renderUsoIA(); renderErrosConteudo(); if (b.getAttribute('data-grupo') === 'professor') carregarVozes(); abrirGrupoAjustes(b.getAttribute('data-grupo')); };
  });
  Array.prototype.forEach.call(document.querySelectorAll('.ajustes-grupo'), function (d) {
    var v = el('button', 'voltar-ajustes', '‹ Ajustes'); v.type = 'button';
    v.onclick = function () { abrirGrupoAjustes(null); };
    d.insertBefore(v, d.firstChild);
  });
  $('btnOuvirVoz').onclick = function () {
    pararFala();
    falar('Hi' + (cfg.aluno ? ' ' + cfg.aluno.split(' ')[0] : '') + '! I am ' + (cfg.professor || 'your teacher') + '. Let us practice English together!');
  };
  // erros que a aluna encontrou nas aulas escritas, para quem cuida do app corrigir
  var errosConteudo = [];
  function reportarErro(onde) {
    abrirModal('Achei um erro', 'Conte o que parece errado (pode ser bem curto). Fica salvo aqui no celular.', [
      { texto: 'Cancelar' },
      { texto: 'Salvar', classe: 'grande', acao: function () {
        var t = ($('erroTexto').value || '').trim();
        errosConteudo.push({ onde: onde, texto: t || '(sem descrição)', data: hoje(), versao: VERSAO });
        guardar('errosConteudo', errosConteudo); renderErrosConteudo();
        avisoToast('Anotado. Obrigado! ✓');
      } }
    ]);
    var ta = el('textarea', 'campo-modal'); ta.id = 'erroTexto'; ta.rows = 3; ta.placeholder = 'ex.: a tradução está estranha, o áudio fala outra coisa…';
    $('modalTexto').appendChild(el('p', 'nota', onde));
    $('modalTexto').appendChild(ta);
    setTimeout(function () { ta.focus(); }, 100);
  }
  function textoErros() {
    return 'Erros encontrados nas aulas do Lero (' + errosConteudo.length + '):\n\n' + errosConteudo.map(function (e, i) {
      return (i + 1) + '. [' + e.data + ', v' + e.versao + '] ' + e.onde + '\n   ' + e.texto;
    }).join('\n\n');
  }
  function renderErrosConteudo() {
    var area = $('errosConteudo'); if (!area) return;
    area.innerHTML = '';
    $('errosConteudoTxt').hidden = errosConteudo.length > 0;
    $('btnEnviarErros').hidden = !errosConteudo.length;
    if (!errosConteudo.length) return;
    var ul = el('ul', 'mem-lista');
    errosConteudo.forEach(function (e, k) {
      var li = el('li', null); li.appendChild(el('span', null, e.onde + ' — ' + e.texto));
      var x = el('button', 'mem-apagar', '✕'); x.type = 'button'; x.setAttribute('aria-label', 'Apagar');
      x.onclick = function () { errosConteudo.splice(k, 1); guardar('errosConteudo', errosConteudo); renderErrosConteudo(); };
      li.appendChild(x); ul.appendChild(li);
    });
    area.appendChild(ul);
  }
  $('btnEnviarErros').onclick = function () {
    var txt = textoErros();
    var Sh = window.capacitorShare && window.capacitorShare.Share;
    if (isNativo && Sh) Sh.share({ title: 'Erros nas aulas do Lero', text: txt }).catch(function () {});
    else if (navigator.clipboard) navigator.clipboard.writeText(txt).then(function () { avisoToast('Lista copiada. Cole no WhatsApp ou no e-mail.'); });
  };
  // amostra da voz da ligação: uma conversa curtinha com a IA, só para ouvir a voz escolhida
  var amostraLig = null;
  function ouvirVozLigacao() {
    var b = $('btnOuvirVozLig');
    if (amostraLig) { amostraLig.fim(); return; }
    try { precisaChave(); } catch (e) { avisoToast(e.message); return; }
    if (lig) { avisoToast('Termine a ligação antes de testar a voz.'); return; }
    pararFala();
    var AC = window.AudioContext || window.webkitAudioContext, ctx = new AC({ sampleRate: 24000 });
    var proximo = 0, terminou = false;
    var ws = new WebSocket('wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent?key=' + encodeURIComponent(cfg.geminiKey));
    var fim = function (msg) {
      if (terminou) return; terminou = true; amostraLig = null;
      try { ws.close(); } catch (e) {}
      setTimeout(function () { try { ctx.close(); } catch (e) {} }, Math.max(0, (proximo - ctx.currentTime) * 1000) + 300);
      b.textContent = '🔊 Ouvir a voz da ligação';
      if (msg) avisoToast(msg);
    };
    amostraLig = { fim: function () { fim(); } };
    b.textContent = '⏳ Chamando a voz…';
    var limite = setTimeout(function () { fim('A voz não respondeu. Tente de novo.'); }, 15000);
    ws.onopen = function () {
      ws.send(JSON.stringify({ setup: { model: 'models/' + cfg.modeloLive, generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: cfg.vozLive || 'Kore' } } } },
        systemInstruction: { parts: [{ text: 'You are an English teacher. When asked, say only the requested sentence, warmly and naturally.' }] } } }));
    };
    ws.onmessage = function (ev) {
      var tratar = function (txt) {
        var m; try { m = JSON.parse(txt); } catch (e) { return; }
        if (m.setupComplete) {
          ws.send(JSON.stringify({ clientContent: { turns: [{ role: 'user', parts: [{ text: 'Say exactly: "Hi' + (cfg.aluno ? ' ' + cfg.aluno.split(' ')[0] : '') + '! I\'m ' + (cfg.professor || 'your teacher') + '. This is how I sound on our calls."' }] }], turnComplete: true } }));
          b.textContent = '⏹ Parar';
          return;
        }
        var sc = m.serverContent; if (!sc) return;
        (sc.modelTurn && sc.modelTurn.parts || []).forEach(function (p) {
          if (!p.inlineData || !p.inlineData.data) return;
          var bytes = bytesDeB64(p.inlineData.data), n = bytes.length >> 1, dv = new DataView(bytes.buffer), buf = ctx.createBuffer(1, n, 24000), ch = buf.getChannelData(0);
          for (var i = 0; i < n; i++) ch[i] = dv.getInt16(i * 2, true) / 32768;
          var src = ctx.createBufferSource(); src.buffer = buf; src.connect(ctx.destination);
          proximo = Math.max(proximo, ctx.currentTime + 0.05); src.start(proximo); proximo += buf.duration;
        });
        if (sc.turnComplete) { clearTimeout(limite); setTimeout(function () { fim(); }, Math.max(0, (proximo - ctx.currentTime) * 1000)); }
      };
      if (typeof ev.data === 'string') tratar(ev.data); else if (ev.data && ev.data.text) ev.data.text().then(tratar);
    };
    ws.onerror = function () { clearTimeout(limite); fim('Não consegui testar a voz agora.'); };
    ws.onclose = function (ev) { clearTimeout(limite); if (!terminou) fim(ev.code === 1000 ? '' : 'A IA recusou o teste (' + (ev.reason || ev.code) + ').'); };
  }
  $('btnOuvirVozLig').onclick = ouvirVozLigacao;
  $('btnApagarVozes').onclick = function () {
    abrirModal('Apagar vozes salvas?', 'As falas das aulas com a voz da IA serão geradas de novo quando precisar (com internet).', [
      { texto: 'Cancelar' },
      { texto: 'Apagar', classe: 'grande', acao: function () {
        memoriaVoz = {}; vozIndice = {}; guardar('vozIndice', vozIndice);
        if (isNativo && FS) FS.rmdir({ path: 'voz', directory: 'DATA', recursive: true }).catch(function () {});
        renderEspacoVoz(); avisoToast('Vozes salvas apagadas.');
      } }
    ]);
  };
  // botão de tema no topo: alterna entre claro e escuro
  function renderBotaoTema() {
    var escuro = document.documentElement.getAttribute('data-tema') === 'escuro';
    $('btnTema').setAttribute('aria-checked', escuro ? 'true' : 'false');
  }
  $('btnTema').onclick = function () {
    cfg.tema = document.documentElement.getAttribute('data-tema') === 'escuro' ? 'claro' : 'escuro';
    guardar('cfg', cfg); aplicarTema(); preencherForm();
    avisoToast(cfg.tema === 'escuro' ? 'Tema escuro' : 'Tema claro');
  };

  $('btnApagarMemoria').onclick = function () {
    abrirModal('Apagar o que a professora sabe', 'A professora esquece seus erros, palavras, assuntos e gostos. Os cartões de revisão continuam.', [
      { texto: 'Cancelar' },
      { texto: 'Apagar', classe: 'perigo', acao: function () {
        var p = perfilVazio(); p.processadoAte = historico.length; p.conversas = perfil.conversas; perfil = p;
        guardar('perfil', perfil); renderMemoria(); avisoToast('Memória apagada.');
      } }
    ]);
  };

  /* =========================================================
     Início do app
     ========================================================= */
  $('versao').textContent = 'v' + VERSAO;
  Promise.all(['cfg', 'historico', 'perfil', 'diario', 'cartoes', 'missoes', 'atividade'].map(ler).concat([AU.carregar(), EX.carregar(), ler('usoIA').then(function (v) { usoIA = v || {}; }), ler('errosConteudo').then(function (v) { errosConteudo = v || []; }), checarReconhecimento(), carregarVozes(), ler('vozIndice').then(function (v) { vozIndice = v || {}; })])).then(function (r) {
    if (r[0]) {
      cfg = Object.assign({}, PADRAO, r[0]);
      if (!r[0].profDefinido && cfg.professor === 'Emma') cfg.professor = '';
      // a Groq saiu do app: apaga o que restou dela no celular
      ['groqKey', 'provedor', 'modeloChat', 'modeloVoz'].forEach(function (k) { delete cfg[k]; });
    }
    if (!cfg.inicio) cfg.inicio = hoje();
    if (Array.isArray(r[1])) historico = r[1];
    if (r[2]) perfil = Object.assign(perfilVazio(), r[2]);
    if (r[3]) diario = r[3];
    if (Array.isArray(r[4])) cartoes = r[4];
    if (r[5]) missoes = r[5];
    if (r[6]) atividade = r[6];
    guardar('cfg', cfg);
    preencherForm(); aplicarTamanhoTexto();
    renderChat();
    renderInicio();
    renderMemoria();
    if (!cfg.onboardingFeito) { mostrarTela('inicio'); abrirOnboarding(); }
    else if (!cfg.geminiKey) { mostrarTela('ajustes'); abrirGrupoAjustes('tecnico'); }
    else mostrarTela('inicio');
    // quem instalou antes da v0.5 tinha a professora "Emma" fixa: pergunta o nome uma vez
    if (cfg.onboardingFeito && !cfg.profDefinido) pedirNomeProf();
    agendarLembretes();
    // ao voltar para o app, atualiza o dia (a data pode ter mudado)
    document.addEventListener('visibilitychange', function () { if (!document.hidden) { renderInicio(); agendarLembretes(); } });
  });
})();
