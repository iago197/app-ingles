/* App de Inglês — fase 0 (protótipo do professor de IA)
   Chat por texto, mensagem de voz, conversa por turnos e ligação ao vivo. */
(function () {
  'use strict';

  var VERSAO = '0.1.3';
  var $ = function (id) { return document.getElementById(id); };

  /* ---------------- armazenamento ---------------- */
  var Prefs = window.capacitorPreferences && window.capacitorPreferences.Preferences;
  var isNativo = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
  function guardar(chave, valor) {
    var txt = JSON.stringify(valor);
    if (isNativo && Prefs) return Prefs.set({ key: chave, value: txt });
    try { localStorage.setItem(chave, txt); } catch (e) {}
    return Promise.resolve();
  }
  function ler(chave) {
    if (isNativo && Prefs) {
      return Prefs.get({ key: chave }).then(function (r) { return r && r.value ? JSON.parse(r.value) : null; });
    }
    try { var v = localStorage.getItem(chave); return Promise.resolve(v ? JSON.parse(v) : null); }
    catch (e) { return Promise.resolve(null); }
  }

  var PADRAO = {
    aluno: '', nivel: 'B1', objetivos: 'conversa e viagem', interesses: '',
    professor: 'Emma', sotaque: 'en-US', velocidade: '0.95', lerRespostas: true,
    groqKey: '', geminiKey: '',
    modeloChat: 'llama-3.3-70b-versatile', modeloVoz: 'whisper-large-v3-turbo',
    modeloLive: 'gemini-3.8-live', vozLive: 'Kore'
  };
  var cfg = Object.assign({}, PADRAO);
  var historico = [];        // chat por texto
  var historicoVoz = [];     // conversa por turnos

  /* ---------------- o professor ---------------- */
  var NIVEIS = {
    A1: 'beginner (CEFR A1)', A2: 'elementary (CEFR A2)', B1: 'intermediate (CEFR B1)',
    B2: 'upper-intermediate (CEFR B2)', C1: 'advanced (CEFR C1)', C2: 'proficient (CEFR C2)'
  };
  function promptProfessor(modo) {
    var nome = cfg.aluno ? cfg.aluno : 'the student';
    var p = [
      'You are ' + (cfg.professor || 'Emma') + ', a warm, patient and fun English teacher for a Brazilian student.',
      'Student: ' + nome + '. Level: ' + (NIVEIS[cfg.nivel] || NIVEIS.B1) + '. Goals: ' + (cfg.objetivos || 'conversation and travel') + '.',
      cfg.interesses ? 'Topics the student enjoys: ' + cfg.interesses + '.' : '',
      'Use ' + (cfg.sotaque === 'en-GB' ? 'British' : 'American') + ' English.',
      'Talk about any topic the student wants. If they have no idea, suggest a topic related to their goals.',
      'Adapt your vocabulary and sentence length to their level: mostly words they know, plus one or two useful new expressions.',
      'Keep each reply short (2 to 4 sentences) and end with a natural follow-up question, so the student talks more than you.',
      'If the student writes or speaks in Portuguese, help them say it in English and invite them to try.',
      'Use Portuguese only for short explanations when the student is clearly stuck.'
    ];
    if (modo === 'texto') {
      p.push('When the student makes a mistake, reply naturally first. Then, on a new last line, write "Correction:" followed by the corrected sentence and a very short reason. Only add it when there is a real mistake, at most one or two per reply. Never use markdown.');
    } else {
      p.push('This is a spoken conversation. Do not use lists, emojis or formatting. Correct mistakes gently and briefly inside your answer, like "By the way, we say ... ", then move on. Speak clearly and at a ' + (Number(cfg.velocidade) < 0.9 ? 'slow' : 'natural') + ' pace.');
    }
    return p.filter(Boolean).join('\n');
  }

  /* ---------------- IA: Groq ---------------- */
  function erroAmigavel(status, txt) {
    if (status === 401 || status === 403) return 'Chave recusada. Confira a chave nos Ajustes.';
    if (status === 429) return 'O limite gratuito foi atingido por agora. Tente de novo em alguns minutos.';
    var detalhe = String(txt || '');
    try { var j = JSON.parse(detalhe); detalhe = (j.error && (j.error.message || j.error.code)) || detalhe; } catch (e) {}
    detalhe = detalhe.slice(0, 220);
    if (status === 404) return 'Modelo não encontrado ou sem acesso. Toque em "Testar as chaves" para o app escolher um modelo disponível.\n(' + detalhe + ')';
    return 'Erro ' + status + ': ' + detalhe;
  }
  function precisaChave(qual) {
    if (qual === 'groq' && !cfg.groqKey) throw new Error('Cole a chave da Groq em Ajustes para conversar.');
    if (qual === 'gemini' && !cfg.geminiKey) throw new Error('Cole a chave do Google AI Studio em Ajustes para ligar.');
  }
  function corpoChat(mensagens, maxTokens) {
    var corpo = { model: cfg.modeloChat, messages: mensagens, temperature: 0.7, max_tokens: maxTokens || 400 };
    if (/gpt-oss|qwen/i.test(cfg.modeloChat)) { corpo.reasoning_effort = 'low'; corpo.max_tokens = (maxTokens || 400) + 600; }
    return corpo;
  }
  function groqChat(mensagens, maxTokens) {
    precisaChave('groq');
    return fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { 'Authorization': 'Bearer ' + cfg.groqKey, 'Content-Type': 'application/json' },
      body: JSON.stringify(corpoChat(mensagens, maxTokens))
    }).then(function (r) {
      if (!r.ok) return r.text().then(function (t) { throw new Error(erroAmigavel(r.status, t)); });
      return r.json();
    }).then(function (j) { return (j.choices[0].message.content || '').trim(); });
  }
  function groqModelos() {
    precisaChave('groq');
    return fetch('https://api.groq.com/openai/v1/models', { headers: { 'Authorization': 'Bearer ' + cfg.groqKey } })
      .then(function (r) {
        if (!r.ok) return r.text().then(function (t) { throw new Error(erroAmigavel(r.status, t)); });
        return r.json();
      }).then(function (j) {
        return (j.data || []).filter(function (m) { return m.active !== false; }).map(function (m) { return m.id; });
      });
  }
  function groqTranscrever(blob) {
    precisaChave('groq');
    var fd = new FormData();
    var ext = (blob.type || '').indexOf('mp4') >= 0 ? 'm4a' : (blob.type || '').indexOf('ogg') >= 0 ? 'ogg' : 'webm';
    fd.append('file', blob, 'fala.' + ext);
    fd.append('model', cfg.modeloVoz);
    fd.append('language', 'en');
    fd.append('response_format', 'json');
    return fetch('https://api.groq.com/openai/v1/audio/transcriptions', {
      method: 'POST', headers: { 'Authorization': 'Bearer ' + cfg.groqKey }, body: fd
    }).then(function (r) {
      if (!r.ok) return r.text().then(function (t) { throw new Error(erroAmigavel(r.status, t)); });
      return r.json();
    }).then(function (j) { return (j.text || '').trim(); });
  }

  /* ---------------- voz (fala do professor) ---------------- */
  var TTS = window.capacitorTextToSpeech && window.capacitorTextToSpeech.TextToSpeech;
  function falar(texto) {
    texto = parteFalada(texto);
    if (!texto) return Promise.resolve();
    var rate = Number(cfg.velocidade) || 0.95;
    if (isNativo && TTS) {
      return TTS.speak({ text: texto, lang: cfg.sotaque, rate: rate, pitch: 1.0, volume: 1.0, category: 'playback' })
        .catch(function () {});
    }
    if (!window.speechSynthesis) return Promise.resolve();
    return new Promise(function (ok) {
      var u = new SpeechSynthesisUtterance(texto);
      u.lang = cfg.sotaque; u.rate = rate;
      u.onend = ok; u.onerror = ok;
      speechSynthesis.cancel(); speechSynthesis.speak(u);
    });
  }
  function pararFala() {
    if (isNativo && TTS) TTS.stop().catch(function () {});
    else if (window.speechSynthesis) speechSynthesis.cancel();
  }
  function dividirCorrecao(texto) {
    var m = texto.match(/\n?\s*(Correction:[\s\S]*)$/i);
    if (!m) return { principal: texto, correcao: '' };
    return { principal: texto.slice(0, m.index).trim(), correcao: m[1].trim() };
  }
  function parteFalada(texto) { return dividirCorrecao(texto || '').principal.replace(/[*_#`]/g, ''); }

  /* ---------------- UI do chat ---------------- */
  function rolar(el) { el.scrollTop = el.scrollHeight; }
  function bolha(container, papel, texto) {
    var d = document.createElement('div');
    d.className = 'msg ' + papel;
    if (papel === 'prof') {
      var partes = dividirCorrecao(texto);
      d.appendChild(document.createTextNode(partes.principal));
      var b = document.createElement('button');
      b.className = 'ouvir'; b.textContent = '🔊'; b.setAttribute('aria-label', 'Ouvir');
      b.onclick = function () { pararFala(); falar(texto); };
      d.appendChild(b);
      if (partes.correcao) {
        var c = document.createElement('span');
        c.className = 'corr'; c.textContent = '✏️ ' + partes.correcao;
        d.appendChild(c);
      }
    } else {
      d.textContent = texto;
    }
    container.appendChild(d);
    rolar(container);
    return d;
  }
  function renderChat() {
    var el = $('chat');
    el.innerHTML = '';
    if (!historico.length) {
      bolha(el, 'sistema', 'Diga oi para ' + (cfg.professor || 'Emma') + ' e escolha qualquer assunto. Pode escrever ou mandar áudio pelo 🎤.');
    }
    historico.forEach(function (m) { bolha(el, m.role === 'user' ? 'aluno' : 'prof', m.content); });
  }
  function mensagensParaIA(lista, modo) {
    return [{ role: 'system', content: promptProfessor(modo) }].concat(lista.slice(-20));
  }

  var ocupado = false;
  function enviarTexto(texto) {
    texto = (texto || '').trim();
    if (!texto || ocupado) return Promise.resolve();
    ocupado = true;
    historico.push({ role: 'user', content: texto });
    bolha($('chat'), 'aluno', texto);
    var dig = bolha($('chat'), 'sistema digitando', (cfg.professor || 'Emma') + ' está escrevendo…');
    return groqChat(mensagensParaIA(historico, 'texto')).then(function (resp) {
      dig.remove();
      historico.push({ role: 'assistant', content: resp });
      guardar('historico', historico.slice(-200));
      bolha($('chat'), 'prof', resp);
      if (cfg.lerRespostas) falar(resp);
    }).catch(function (e) {
      dig.remove();
      historico.pop();
      bolha($('chat'), 'erro', e.message);
    }).then(function () { ocupado = false; });
  }

  $('btnEnviar').onclick = function () {
    var t = $('entrada').value; $('entrada').value = ''; ajustarAltura(); enviarTexto(t);
  };
  $('entrada').addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); $('btnEnviar').click(); }
  });
  function ajustarAltura() { var t = $('entrada'); t.style.height = 'auto'; t.style.height = Math.min(t.scrollHeight, 120) + 'px'; }
  $('entrada').addEventListener('input', ajustarAltura);

  /* ---------------- microfone ---------------- */
  function pedirMicrofone() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      return Promise.reject(new Error('Este aparelho não liberou o microfone para o app.'));
    }
    return navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } })
      .catch(function () { throw new Error('Permita o uso do microfone para falar com o professor.'); });
  }
  function tipoGravacao() {
    var tipos = ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus', 'audio/mp4'];
    for (var i = 0; i < tipos.length; i++) {
      if (window.MediaRecorder && MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(tipos[i])) return tipos[i];
    }
    return '';
  }

  // mensagem de voz no chat: toca para gravar, toca de novo para enviar
  var gravChat = null;
  $('btnMicChat').onclick = function () {
    if (gravChat) { gravChat.rec.stop(); return; }
    if (ocupado) return;
    pararFala();
    pedirMicrofone().then(function (stream) {
      var tipo = tipoGravacao();
      var rec = new MediaRecorder(stream, tipo ? { mimeType: tipo } : undefined);
      var partes = [];
      rec.ondataavailable = function (e) { if (e.data.size) partes.push(e.data); };
      rec.onstop = function () {
        stream.getTracks().forEach(function (t) { t.stop(); });
        gravChat = null;
        $('btnMicChat').classList.remove('ativo'); $('avisoGravando').hidden = true;
        var blob = new Blob(partes, { type: rec.mimeType || 'audio/webm' });
        if (blob.size < 2000) return;
        var aviso = bolha($('chat'), 'sistema digitando', 'Transcrevendo seu áudio…');
        groqTranscrever(blob).then(function (texto) {
          aviso.remove();
          if (!texto) { bolha($('chat'), 'erro', 'Não entendi o áudio. Tente de novo, um pouco mais perto do microfone.'); return; }
          return enviarTexto(texto);
        }).catch(function (e) { aviso.remove(); bolha($('chat'), 'erro', e.message); });
      };
      rec.start();
      gravChat = { rec: rec };
      $('btnMicChat').classList.add('ativo'); $('avisoGravando').hidden = false;
    }).catch(function (e) { bolha($('chat'), 'erro', e.message); });
  };

  /* ---------------- conversa por turnos (plano B) ---------------- */
  var voz = null; // { stream, ctx, analyser, timer, rec, estado }
  function estadoVoz(txt) { $('estadoVoz').textContent = txt; }
  function iniciarVoz() {
    try { precisaChave('groq'); } catch (e) { bolha($('chatVoz'), 'erro', e.message); return; }
    pararFala();
    pedirMicrofone().then(function (stream) {
      var ctx = new (window.AudioContext || window.webkitAudioContext)();
      var src = ctx.createMediaStreamSource(stream);
      var an = ctx.createAnalyser(); an.fftSize = 1024;
      src.connect(an);
      voz = { stream: stream, ctx: ctx, analyser: an, estado: 'ouvindo', ruido: 0.01, falaDesde: 0, silencioDesde: 0, rec: null, partes: [] };
      $('btnVoz').textContent = 'Encerrar conversa'; $('btnVoz').classList.add('parar');
      estadoVoz('Ouvindo… pode falar');
      if (!historicoVoz.length) bolha($('chatVoz'), 'sistema', 'Comece com um "Hi!" ou diga sobre o que quer conversar.');
      var buf = new Float32Array(an.fftSize);
      voz.timer = setInterval(function () { cicloVoz(buf); }, 50);
    }).catch(function (e) { bolha($('chatVoz'), 'erro', e.message); });
  }
  function rmsAgora(buf) {
    voz.analyser.getFloatTimeDomainData(buf);
    var s = 0; for (var i = 0; i < buf.length; i++) s += buf[i] * buf[i];
    return Math.sqrt(s / buf.length);
  }
  function cicloVoz(buf) {
    if (!voz) return;
    var agora = Date.now();
    var rms = rmsAgora(buf);
    $('nivelMic').style.width = Math.min(100, rms * 600) + '%';
    if (voz.estado !== 'ouvindo' && voz.estado !== 'gravando') return;
    var limiar = Math.max(0.02, voz.ruido * 3);
    if (voz.estado === 'ouvindo') {
      if (rms > limiar) {
        if (!voz.falaDesde) voz.falaDesde = agora;
        if (agora - voz.falaDesde > 150) comecarGravacaoVoz();
      } else {
        voz.falaDesde = 0;
        voz.ruido = voz.ruido * 0.95 + rms * 0.05;
      }
    } else if (voz.estado === 'gravando') {
      if (rms < limiar) {
        if (!voz.silencioDesde) voz.silencioDesde = agora;
        if (agora - voz.silencioDesde > 1300) voz.rec.stop();
      } else {
        voz.silencioDesde = 0;
      }
      if (agora - voz.inicioGravacao > 30000) voz.rec.stop();
    }
  }
  function comecarGravacaoVoz() {
    var tipo = tipoGravacao();
    var rec = new MediaRecorder(voz.stream, tipo ? { mimeType: tipo } : undefined);
    voz.partes = []; voz.rec = rec; voz.estado = 'gravando'; voz.silencioDesde = 0; voz.inicioGravacao = Date.now();
    estadoVoz('Ouvindo você…');
    rec.ondataavailable = function (e) { if (e.data.size) voz.partes.push(e.data); };
    rec.onstop = function () {
      if (!voz) return;
      var dur = Date.now() - voz.inicioGravacao;
      var blob = new Blob(voz.partes, { type: rec.mimeType || 'audio/webm' });
      voz.falaDesde = 0;
      if (dur < 700 || blob.size < 2000) { voz.estado = 'ouvindo'; estadoVoz('Ouvindo… pode falar'); return; }
      processarTurno(blob);
    };
    rec.start(250);
  }
  function processarTurno(blob) {
    voz.estado = 'pensando'; estadoVoz('Pensando…');
    groqTranscrever(blob).then(function (texto) {
      if (!voz) return;
      if (!texto || texto.length < 2) { voz.estado = 'ouvindo'; estadoVoz('Não entendi. Pode repetir?'); return; }
      historicoVoz.push({ role: 'user', content: texto });
      bolha($('chatVoz'), 'aluno', texto);
      return groqChat(mensagensParaIA(historicoVoz, 'voz'), 250).then(function (resp) {
        if (!voz) return;
        historicoVoz.push({ role: 'assistant', content: resp });
        bolha($('chatVoz'), 'prof', resp);
        voz.estado = 'falando'; estadoVoz((cfg.professor || 'Emma') + ' está falando…');
        return falar(resp);
      });
    }).catch(function (e) {
      bolha($('chatVoz'), 'erro', e.message);
    }).then(function () {
      if (!voz) return;
      setTimeout(function () { if (voz) { voz.estado = 'ouvindo'; voz.falaDesde = 0; estadoVoz('Ouvindo… pode falar'); } }, 300);
    });
  }
  function pararVoz() {
    if (!voz) return;
    clearInterval(voz.timer);
    try { if (voz.rec && voz.rec.state !== 'inactive') voz.rec.stop(); } catch (e) {}
    voz.stream.getTracks().forEach(function (t) { t.stop(); });
    voz.ctx.close();
    voz = null;
    pararFala();
    $('btnVoz').textContent = 'Começar conversa'; $('btnVoz').classList.remove('parar');
    $('nivelMic').style.width = '0';
    estadoVoz('Conversa encerrada');
  }
  $('btnVoz').onclick = function () { if (voz) pararVoz(); else iniciarVoz(); };

  /* ---------------- ligação ao vivo (Gemini Live) ---------------- */
  var lig = null;
  function estadoLig(t) { $('estadoLigacao').textContent = t; }
  function b64DeBytes(bytes) {
    var s = '', passo = 0x8000;
    for (var i = 0; i < bytes.length; i += passo) s += String.fromCharCode.apply(null, bytes.subarray(i, i + passo));
    return btoa(s);
  }
  function bytesDeB64(b64) {
    var s = atob(b64), out = new Uint8Array(s.length);
    for (var i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
    return out;
  }
  function mensagemSetup(formato) {
    var instrucao = { parts: [{ text: promptProfessor('voz') + '\nThis is a live phone call. Greet the student briefly and ask what they want to talk about.' }] };
    var fala = { voiceConfig: { prebuiltVoiceConfig: { voiceName: cfg.vozLive || 'Kore' } } };
    var setup = { model: 'models/' + cfg.modeloLive, systemInstruction: instrucao, inputAudioTranscription: {}, outputAudioTranscription: {} };
    if (formato === 1) {
      setup.generationConfig = { responseModalities: ['AUDIO'], speechConfig: fala };
    } else {
      setup.responseModalities = ['AUDIO'];
      setup.speechConfig = fala;
    }
    return { setup: setup };
  }
  function ligar(formato) {
    try { precisaChave('gemini'); } catch (e) { bolha($('chatLig'), 'erro', e.message); return; }
    formato = formato || 1;
    pararFala();
    estadoLig('Chamando…');
    $('btnLigar').textContent = 'Desligar'; $('btnLigar').classList.add('parar');
    var url = 'wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent?key=' + encodeURIComponent(cfg.geminiKey);
    var ws = new WebSocket(url);
    lig = { ws: ws, formato: formato, pronto: false, fontes: [], proximo: 0, bolhaAluno: null, bolhaProf: null, encerrando: false };
    ws.onopen = function () { ws.send(JSON.stringify(mensagemSetup(formato))); };
    ws.onmessage = function (ev) {
      var tratar = function (txt) { try { mensagemLive(JSON.parse(txt)); } catch (e) {} };
      if (typeof ev.data === 'string') tratar(ev.data);
      else if (ev.data && ev.data.text) ev.data.text().then(tratar);
    };
    ws.onerror = function () {};
    ws.onclose = function (ev) {
      var atual = lig;
      if (!atual || atual.ws !== ws) return;
      var motivo = ev.reason || ('código ' + ev.code);
      if (!atual.pronto && !atual.encerrando && atual.formato === 1) {
        limparLigacao(true);
        ligar(2);   // tenta o outro formato de configuração
        return;
      }
      var foiUsuario = atual.encerrando;
      limparLigacao(false);
      if (!foiUsuario) {
        var dica = /quota|exhaust|429/i.test(motivo) ? 'Limite gratuito da ligação atingido por agora.'
          : /not found|unsupported|model/i.test(motivo) ? 'O modelo da ligação não aceitou. Confira o nome em Ajustes > Avançado (o botão "Testar as chaves" lista os disponíveis).'
          : /API key|permission|denied/i.test(motivo) ? 'A chave do Google foi recusada. Confira em Ajustes.'
          : '';
        bolha($('chatLig'), 'erro', 'A ligação caiu: ' + motivo + (dica ? '\n' + dica : ''));
      }
    };
  }
  function mensagemLive(m) {
    if (!lig) return;
    if (m.setupComplete) {
      lig.pronto = true;
      estadoLig('No ar: pode falar');
      iniciarMicLive().catch(function (e) { bolha($('chatLig'), 'erro', e.message); desligar(); });
      return;
    }
    if (m.goAway) { bolha($('chatLig'), 'sistema', 'A ligação vai encerrar em instantes (limite da sessão).'); }
    var sc = m.serverContent;
    if (!sc) return;
    if (sc.interrupted) pararAudioLive();
    if (sc.inputTranscription && sc.inputTranscription.text) {
      if (!lig.bolhaAluno) { lig.bolhaAluno = bolha($('chatLig'), 'aluno', ''); lig.bolhaProf = null; }
      lig.bolhaAluno.textContent += sc.inputTranscription.text;
      rolar($('chatLig'));
    }
    if (sc.outputTranscription && sc.outputTranscription.text) {
      if (!lig.bolhaProf) { lig.bolhaProf = bolha($('chatLig'), 'msg-live prof', ''); lig.bolhaProf.className = 'msg prof'; lig.bolhaAluno = null; }
      lig.bolhaProf.textContent += sc.outputTranscription.text;
      rolar($('chatLig'));
    }
    if (sc.modelTurn && sc.modelTurn.parts) {
      sc.modelTurn.parts.forEach(function (p) {
        if (p.inlineData && p.inlineData.data && /audio/.test(p.inlineData.mimeType || 'audio')) tocarPcm(p.inlineData.data, p.inlineData.mimeType);
      });
      estadoLig((cfg.professor || 'Emma') + ' falando…');
    }
    if (sc.turnComplete) { lig.bolhaProf = null; lig.bolhaAluno = null; estadoLig('No ar: pode falar'); }
  }
  function iniciarMicLive() {
    return pedirMicrofone().then(function (stream) {
      if (!lig) { stream.getTracks().forEach(function (t) { t.stop(); }); return; }
      var AC = window.AudioContext || window.webkitAudioContext;
      var ctx;
      try { ctx = new AC({ sampleRate: 16000 }); } catch (e) { ctx = new AC(); }
      var src = ctx.createMediaStreamSource(stream);
      var proc = ctx.createScriptProcessor(2048, 1, 1);
      var mudo = ctx.createGain(); mudo.gain.value = 0;
      var razao = ctx.sampleRate / 16000;
      proc.onaudioprocess = function (e) {
        if (!lig || !lig.pronto || lig.ws.readyState !== 1) return;
        var entrada = e.inputBuffer.getChannelData(0);
        var n = Math.floor(entrada.length / razao);
        var pcm = new Int16Array(n), soma = 0;
        for (var i = 0; i < n; i++) {
          var v = entrada[Math.floor(i * razao)];
          soma += v * v;
          v = Math.max(-1, Math.min(1, v));
          pcm[i] = v < 0 ? v * 0x8000 : v * 0x7fff;
        }
        $('nivelLig').style.width = Math.min(100, Math.sqrt(soma / n) * 600) + '%';
        lig.ws.send(JSON.stringify({ realtimeInput: { audio: { data: b64DeBytes(new Uint8Array(pcm.buffer)), mimeType: 'audio/pcm;rate=16000' } } }));
      };
      src.connect(proc); proc.connect(mudo); mudo.connect(ctx.destination);
      lig.micStream = stream; lig.ctxMic = ctx; lig.proc = proc;
    });
  }
  function ctxSaida() {
    if (!lig.ctxOut) lig.ctxOut = new (window.AudioContext || window.webkitAudioContext)();
    if (lig.ctxOut.state === 'suspended') lig.ctxOut.resume();
    return lig.ctxOut;
  }
  function tocarPcm(b64, mime) {
    var taxa = 24000, m = /rate=(\d+)/.exec(mime || '');
    if (m) taxa = Number(m[1]);
    var bytes = bytesDeB64(b64);
    var amostras = new Int16Array(bytes.buffer, bytes.byteOffset, Math.floor(bytes.length / 2));
    var ctx = ctxSaida();
    var buf = ctx.createBuffer(1, amostras.length, taxa);
    var canal = buf.getChannelData(0);
    for (var i = 0; i < amostras.length; i++) canal[i] = amostras[i] / 32768;
    var fonte = ctx.createBufferSource();
    fonte.buffer = buf; fonte.connect(ctx.destination);
    var inicio = Math.max(ctx.currentTime + 0.02, lig.proximo);
    fonte.start(inicio);
    lig.proximo = inicio + buf.duration;
    lig.fontes.push(fonte);
    fonte.onended = function () { var i = lig ? lig.fontes.indexOf(fonte) : -1; if (i >= 0) lig.fontes.splice(i, 1); };
  }
  function pararAudioLive() {
    if (!lig) return;
    lig.fontes.forEach(function (f) { try { f.stop(); } catch (e) {} });
    lig.fontes = []; lig.proximo = 0;
  }
  function limparLigacao(silencioso) {
    if (!lig) return;
    pararAudioLive();
    if (lig.proc) lig.proc.disconnect();
    if (lig.micStream) lig.micStream.getTracks().forEach(function (t) { t.stop(); });
    if (lig.ctxMic) lig.ctxMic.close();
    if (lig.ctxOut) lig.ctxOut.close();
    lig = null;
    $('nivelLig').style.width = '0';
    if (!silencioso) {
      $('btnLigar').textContent = '📞 Ligar'; $('btnLigar').classList.remove('parar');
      estadoLig('Desligado');
    }
  }
  function desligar() {
    if (!lig) return;
    lig.encerrando = true;
    try { lig.ws.close(); } catch (e) {}
    limparLigacao(false);
  }
  $('btnLigar').onclick = function () {
    if (lig) { desligar(); return; }
    // o áudio de saída precisa nascer de um toque do usuário
    ligar(1);
    if (lig) ctxSaida();
  };

  /* ---------------- relatório da conversa ---------------- */
  function abrirModal(titulo, texto) {
    $('modalTitulo').textContent = titulo; $('modalTexto').textContent = texto; $('modal').hidden = false;
  }
  $('modalFechar').onclick = function () { $('modal').hidden = true; };
  $('btnRelatorio').onclick = function () {
    var fonte = telaAtual === 'voz' ? historicoVoz : historico;
    var falas = fonte.slice(-40);
    if (falas.filter(function (m) { return m.role === 'user'; }).length < 2) {
      abrirModal('Relatório da conversa', 'Converse um pouco mais (pelo menos duas mensagens suas) para gerar o relatório.');
      return;
    }
    abrirModal('Relatório da conversa', 'Preparando…');
    var transcricao = falas.map(function (m) { return (m.role === 'user' ? 'STUDENT: ' : 'TEACHER: ') + m.content; }).join('\n');
    groqChat([
      { role: 'system', content: 'Você é um professor de inglês. Analise a conversa e escreva um relatório curto em português do Brasil, sem markdown, com estas partes: "Erros e como corrigir" (até 5, com a frase da aluna e a correta), "Palavras e expressões novas" (até 6, com tradução), "Para soar mais natural" (até 3 dicas), "Próxima conversa" (1 sugestão de tema). Nível da aluna: ' + cfg.nivel + '.' },
      { role: 'user', content: transcricao }
    ], 700).then(function (r) { abrirModal('Relatório da conversa', r); })
      .catch(function (e) { abrirModal('Relatório da conversa', e.message); });
  };

  /* ---------------- abas ---------------- */
  var telaAtual = 'chat';
  var TITULOS = {
    chat: ['Professor', 'Converse sobre qualquer assunto'],
    voz: ['Falar', 'Conversa falada por turnos'],
    ligacao: ['Ligação', 'Conversa ao vivo'],
    ajustes: ['Ajustes', 'Aluna, professor e chaves']
  };
  Array.prototype.forEach.call(document.querySelectorAll('.abas button'), function (b) {
    b.onclick = function () { mostrarTela(b.getAttribute('data-tela')); };
  });
  function mostrarTela(t) {
    telaAtual = t;
    Array.prototype.forEach.call(document.querySelectorAll('.abas button'), function (b) { b.classList.toggle('ativa', b.getAttribute('data-tela') === t); });
    Array.prototype.forEach.call(document.querySelectorAll('.tela'), function (s) { s.classList.toggle('ativa', s.id === 'tela-' + t); });
    $('tituloTela').textContent = TITULOS[t][0]; $('subTitulo').textContent = TITULOS[t][1];
    $('btnRelatorio').style.visibility = (t === 'chat' || t === 'voz') ? 'visible' : 'hidden';
  }

  /* ---------------- ajustes ---------------- */
  var form = $('formAjustes');
  function preencherForm() {
    Object.keys(PADRAO).forEach(function (k) {
      var el = form.elements[k]; if (!el) return;
      if (el.type === 'checkbox') el.checked = !!cfg[k]; else el.value = cfg[k];
    });
  }
  form.addEventListener('change', function () {
    Object.keys(PADRAO).forEach(function (k) {
      var el = form.elements[k]; if (!el) return;
      cfg[k] = el.type === 'checkbox' ? el.checked : (/Key$/.test(k) ? el.value.replace(/\s+/g, '') : el.value.trim());
      if (!cfg[k] && typeof PADRAO[k] === 'string' && PADRAO[k] && k !== 'aluno' && k !== 'interesses') cfg[k] = PADRAO[k];
    });
    guardar('cfg', cfg);
    if (!historico.length) renderChat();
  });
  $('btnTestar').onclick = function () {
    var out = $('resultadoTeste');
    out.textContent = 'Testando…';
    var linhas = [];
    var t1 = cfg.groqKey ? groqModelos().then(function (ids) {
        var msgs = [];
        var chat = ids.filter(function (id) { return !/whisper|guard|orpheus|tts|distil/i.test(id); });
        var preferidos = ['llama-3.3-70b-versatile', 'openai/gpt-oss-120b', 'llama-3.1-8b-instant', 'openai/gpt-oss-20b'];
        if (chat.indexOf(cfg.modeloChat) < 0) {
          var novo = preferidos.filter(function (m) { return chat.indexOf(m) >= 0; })[0] || chat[0];
          if (novo) { msgs.push('Modelo do chat trocado para: ' + novo); cfg.modeloChat = novo; }
        }
        var vozes = ids.filter(function (id) { return /whisper/i.test(id); });
        if (vozes.length && vozes.indexOf(cfg.modeloVoz) < 0) {
          cfg.modeloVoz = vozes.indexOf('whisper-large-v3') >= 0 ? 'whisper-large-v3' : vozes[0];
          msgs.push('Modelo de transcrição trocado para: ' + cfg.modeloVoz);
        }
        if (!vozes.length) msgs.push('Atenção: nenhum modelo de transcrição (Whisper) liberado nesta conta.');
        if (msgs.length) { guardar('cfg', cfg); preencherForm(); }
        return groqChat([{ role: 'user', content: 'Reply with just: OK' }], 5).then(function () {
          linhas.push('Groq: funcionando ✓ (' + cfg.modeloChat + ')' + (msgs.length ? '\n' + msgs.join('\n') : ''));
        });
      }).catch(function (e) { linhas.push('Groq: ' + e.message); }) : Promise.resolve(linhas.push('Groq: sem chave'));
    var t2 = cfg.geminiKey ? fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200&key=' + encodeURIComponent(cfg.geminiKey))
      .then(function (r) {
        if (!r.ok) return r.text().then(function (t) { throw new Error(erroAmigavel(r.status, t)); });
        return r.json();
      }).then(function (j) {
        var nomes = (j.models || []).filter(function (m) {
          return (m.supportedGenerationMethods || []).indexOf('bidiGenerateContent') >= 0;
        }).map(function (m) { return m.name.replace('models/', ''); });
        var temAtual = nomes.indexOf(cfg.modeloLive) >= 0;
        linhas.push('Google: funcionando ✓' + (nomes.length ? '\nModelos de ligação disponíveis: ' + nomes.join(', ') : '') +
          (nomes.length && !temAtual ? '\nAtenção: "' + cfg.modeloLive + '" não está na lista. Copie um dos nomes acima em Avançado.' : ''));
      }).catch(function (e) { linhas.push('Google: ' + e.message); }) : Promise.resolve(linhas.push('Google: sem chave'));
    Promise.all([t1, t2]).then(function () { out.textContent = linhas.join('\n'); });
  };
  $('btnLimpar').onclick = function () {
    historico = []; historicoVoz = [];
    guardar('historico', []);
    $('chatVoz').innerHTML = ''; $('chatLig').innerHTML = '';
    renderChat();
    $('btnLimpar').textContent = 'Histórico apagado';
    setTimeout(function () { $('btnLimpar').textContent = 'Apagar histórico do chat'; }, 2000);
  };

  /* ---------------- início ---------------- */
  $('versao').textContent = 'v' + VERSAO;
  Promise.all([ler('cfg'), ler('historico')]).then(function (r) {
    if (r[0]) cfg = Object.assign({}, PADRAO, r[0]);
    if (Array.isArray(r[1])) historico = r[1];
    preencherForm();
    renderChat();
    mostrarTela(cfg.groqKey ? 'chat' : 'ajustes');
  });
})();
