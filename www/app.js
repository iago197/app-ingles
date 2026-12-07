/* App de Inglês — fase 0 (protótipo do professor de IA)
   Um chat só (texto, mensagem de voz e conversa mãos livres) e ligação ao vivo.
   IA: Google Gemini por padrão; Groq como reserva. */
(function () {
  'use strict';

  var VERSAO = '0.3';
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
    provedor: 'gemini', geminiKey: '', groqKey: '',
    modeloTexto: 'gemini-3.5-flash-lite', modeloLive: 'gemini-3.8-live', vozLive: 'Kore',
    modeloChat: 'openai/gpt-oss-120b', modeloVoz: 'whisper-large-v3-turbo',
    interromper: false, vivaVoz: true
  };
  var cfg = Object.assign({}, PADRAO);
  var historico = [];          // [{role:'user'|'assistant', content, audio?}]
  var transcricaoLigacao = []; // falas da última ligação

  /* ---------------- a professora ---------------- */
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
    if (modo === 'ligacao') {
      p.push('This is a live phone call. Do not use lists, emojis or formatting. Correct mistakes gently and briefly inside your answer, like "By the way, we say ...", then move on. Speak clearly and at a ' + (Number(cfg.velocidade) < 0.9 ? 'slow' : 'natural') + ' pace. Greet the student briefly and ask what they want to talk about.');
    } else {
      p.push('When the student makes a mistake, reply naturally first. Then, on a new last line, write "Correction:" followed by the corrected sentence and a very short reason. Only add it when there is a real mistake, at most one or two per reply. Never use markdown or emojis, because your reply may be read aloud.');
    }
    return p.filter(Boolean).join('\n');
  }

  /* ---------------- erros amigáveis ---------------- */
  function detalheErro(txt) {
    var d = String(txt || '');
    try { var j = JSON.parse(d); d = (j.error && (j.error.message || j.error.status || j.error.code)) || d; } catch (e) {}
    return d.slice(0, 240);
  }
  function erroAmigavel(status, txt, provedor) {
    var d = detalheErro(txt);
    if (status === 401 || status === 403) return 'Chave recusada (' + provedor + '). Confira em Ajustes > Configuração técnica.';
    if (status === 413 || (status === 429 && /per minute|TPM|RPM|minute/i.test(d))) return 'Muitas mensagens em pouco tempo para o plano grátis. Espere cerca de 1 minuto e tente de novo.';
    if (status === 429) return 'O limite gratuito do dia acabou (' + provedor + '). Amanhã ele renova; enquanto isso, dá para trocar de provedor em Ajustes.';
    if (status === 404) return 'Modelo não encontrado (' + provedor + '). Toque em "Testar as chaves" para o app escolher um disponível.\n(' + d + ')';
    return 'Erro ' + status + ' (' + provedor + '): ' + d;
  }
  function precisaChave(qual) {
    if (qual === 'gemini' && !cfg.geminiKey) throw new Error('Cole a chave do Google AI Studio em Ajustes > Configuração técnica.');
    if (qual === 'groq' && !cfg.groqKey) throw new Error('Cole a chave da Groq em Ajustes > Configuração técnica, ou use o Gemini.');
  }
  function lerJson(r, provedor) {
    if (!r.ok) return r.text().then(function (t) { throw new Error(erroAmigavel(r.status, t, provedor)); });
    return r.json();
  }

  /* ---------------- IA: Gemini ---------------- */
  var GEMINI = 'https://generativelanguage.googleapis.com/v1beta/';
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
  function geminiGerar(sistema, contents, opcoes) {
    precisaChave('gemini');
    opcoes = opcoes || {};
    var corpo = {
      contents: contents,
      generationConfig: { temperature: opcoes.temperatura == null ? 0.7 : opcoes.temperatura, maxOutputTokens: opcoes.maxTokens || 600 }
    };
    if (sistema) corpo.systemInstruction = { parts: [{ text: sistema }] };
    if (opcoes.esquema) { corpo.generationConfig.responseMimeType = 'application/json'; corpo.generationConfig.responseSchema = opcoes.esquema; }
    return fetch(GEMINI + 'models/' + encodeURIComponent(cfg.modeloTexto) + ':generateContent?key=' + encodeURIComponent(cfg.geminiKey), {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo)
    }).then(function (r) { return lerJson(r, 'Gemini'); }).then(function (j) {
      var c = j.candidates && j.candidates[0];
      var txt = c && c.content && c.content.parts ? c.content.parts.map(function (p) { return p.text || ''; }).join('').trim() : '';
      if (!txt) throw new Error('A professora não conseguiu responder agora. Tente de novo.');
      return txt;
    });
  }
  function geminiModelos() {
    precisaChave('gemini');
    return fetch(GEMINI + 'models?pageSize=200&key=' + encodeURIComponent(cfg.geminiKey))
      .then(function (r) { return lerJson(r, 'Gemini'); })
      .then(function (j) { return j.models || []; });
  }

  /* ---------------- IA: Groq (reserva) ---------------- */
  function groqChat(mensagens, maxTokens) {
    precisaChave('groq');
    var corpo = { model: cfg.modeloChat, messages: mensagens, temperature: 0.7, max_tokens: maxTokens || 300 };
    if (/gpt-oss|qwen/i.test(cfg.modeloChat)) { corpo.reasoning_effort = 'low'; corpo.max_tokens = (maxTokens || 300) + 300; }
    return fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { 'Authorization': 'Bearer ' + cfg.groqKey, 'Content-Type': 'application/json' },
      body: JSON.stringify(corpo)
    }).then(function (r) { return lerJson(r, 'Groq'); })
      .then(function (j) { return (j.choices[0].message.content || '').trim(); });
  }
  function groqTranscrever(blob) {
    precisaChave('groq');
    var fd = new FormData();
    var ext = (blob.type || '').indexOf('wav') >= 0 ? 'wav' : (blob.type || '').indexOf('mp4') >= 0 ? 'm4a' : 'webm';
    fd.append('file', blob, 'fala.' + ext);
    fd.append('model', cfg.modeloVoz);
    fd.append('language', 'en');
    return fetch('https://api.groq.com/openai/v1/audio/transcriptions', {
      method: 'POST', headers: { 'Authorization': 'Bearer ' + cfg.groqKey }, body: fd
    }).then(function (r) { return lerJson(r, 'Groq'); }).then(function (j) { return (j.text || '').trim(); });
  }
  function groqModelos() {
    precisaChave('groq');
    return fetch('https://api.groq.com/openai/v1/models', { headers: { 'Authorization': 'Bearer ' + cfg.groqKey } })
      .then(function (r) { return lerJson(r, 'Groq'); })
      .then(function (j) { return (j.data || []).filter(function (m) { return m.active !== false; }).map(function (m) { return m.id; }); });
  }

  /* ---------------- IA: camada única ---------------- */
  // resposta da professora a um texto
  function responder(lista) {
    if (cfg.provedor === 'groq') {
      return groqChat([{ role: 'system', content: promptProfessor('chat') }].concat(lista.slice(-12)));
    }
    return geminiGerar(promptProfessor('chat'), paraGemini(lista.slice(-30)));
  }
  // resposta a uma mensagem de voz: devolve { transcricao, resposta }
  function responderAudio(lista, wav) {
    if (cfg.provedor === 'groq') {
      return groqTranscrever(wav).then(function (t) {
        if (!t) return { transcricao: '', resposta: '' };
        return responder(lista.concat([{ role: 'user', content: t }])).then(function (r) { return { transcricao: t, resposta: r }; });
      });
    }
    return blobParaBase64(wav).then(function (b64) {
      var contents = paraGemini(lista.slice(-30));
      var pedido = { role: 'user', parts: [
        { inlineData: { mimeType: 'audio/wav', data: b64 } },
        { text: 'This is a voice message from the student. Transcribe exactly what they said (keep their mistakes; if it was in Portuguese, transcribe it in Portuguese). Then reply as the teacher, following all your instructions, including the "Correction:" line when needed.' }
      ] };
      if (contents.length && contents[contents.length - 1].role === 'user') contents.push({ role: 'model', parts: [{ text: 'OK.' }] });
      contents.push(pedido);
      return geminiGerar(promptProfessor('chat'), contents, {
        maxTokens: 800,
        esquema: { type: 'OBJECT', properties: { transcription: { type: 'STRING' }, reply: { type: 'STRING' } }, required: ['transcription', 'reply'] }
      }).then(function (txt) {
        var j = JSON.parse(txt);
        return { transcricao: (j.transcription || '').trim(), resposta: (j.reply || '').trim() };
      });
    });
  }
  // análise em português (feedback)
  function analisar(sistema, texto) {
    if (cfg.provedor === 'groq') return groqChat([{ role: 'system', content: sistema }, { role: 'user', content: texto }], 700);
    return geminiGerar(sistema, [{ role: 'user', parts: [{ text: texto }] }], { maxTokens: 1200, temperatura: 0.4 });
  }

  /* ---------------- áudio ---------------- */
  function blobParaBase64(blob) {
    return new Promise(function (ok, falha) {
      var fr = new FileReader();
      fr.onload = function () { ok(String(fr.result).split(',')[1]); };
      fr.onerror = falha;
      fr.readAsDataURL(blob);
    });
  }
  function pedirMicrofone() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      return Promise.reject(new Error('Este aparelho não liberou o microfone para o app.'));
    }
    return navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } })
      .catch(function () { throw new Error('Permita o uso do microfone para falar com a professora.'); });
  }
  /* ---------------- voz da professora no chat ---------------- */
  var TTS = window.capacitorTextToSpeech && window.capacitorTextToSpeech.TextToSpeech;
  function dividirCorrecao(texto) {
    var m = (texto || '').match(/\n?\s*(Correction:[\s\S]*)$/i);
    if (!m) return { principal: texto || '', correcao: '' };
    return { principal: texto.slice(0, m.index).trim(), correcao: m[1].trim() };
  }
  function falar(texto) {
    texto = dividirCorrecao(texto).principal.replace(/[*_#`]/g, '');
    if (!texto) return Promise.resolve();
    var rate = Number(cfg.velocidade) || 0.95;
    if (isNativo && TTS) {
      return TTS.speak({ text: texto, lang: cfg.sotaque, rate: rate, pitch: 1.0, volume: 1.0, category: 'playback' }).catch(function () {});
    }
    if (!window.speechSynthesis) return Promise.resolve();
    return new Promise(function (ok) {
      var u = new SpeechSynthesisUtterance(texto);
      u.lang = cfg.sotaque; u.rate = rate; u.onend = ok; u.onerror = ok;
      speechSynthesis.cancel(); speechSynthesis.speak(u);
    });
  }
  function pararFala() {
    if (isNativo && TTS) TTS.stop().catch(function () {});
    else if (window.speechSynthesis) speechSynthesis.cancel();
  }

  /* ---------------- UI do chat ---------------- */
  function rolar(el) { el.scrollTop = el.scrollHeight; }
  function bolha(container, papel, texto, extra) {
    var d = document.createElement('div');
    d.className = 'msg ' + papel + (extra ? ' ' + extra : '');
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
      bolha(el, 'sistema', 'Diga oi para ' + (cfg.professor || 'Emma') + ' e escolha qualquer assunto. Escreva ou toque no 🎤 para mandar um áudio.');
    }
    historico.forEach(function (m) { bolha(el, m.role === 'user' ? 'aluno' : 'prof', m.content, m.audio ? 'audio' : ''); });
  }
  function salvarHistorico() { guardar('historico', historico.slice(-200)); }

  var ocupado = false;
  function registrarResposta(resp, falarAgora) {
    historico.push({ role: 'assistant', content: resp });
    salvarHistorico();
    bolha($('chat'), 'prof', resp);
    if (falarAgora) return falar(resp);
    return Promise.resolve();
  }
  function enviarTexto(texto) {
    texto = (texto || '').trim();
    if (!texto || ocupado) return Promise.resolve();
    ocupado = true;
    historico.push({ role: 'user', content: texto });
    bolha($('chat'), 'aluno', texto);
    var dig = bolha($('chat'), 'sistema', (cfg.professor || 'Emma') + ' está escrevendo…', 'digitando');
    return responder(historico).then(function (resp) {
      dig.remove();
      return registrarResposta(resp, cfg.lerRespostas);
    }).catch(function (e) {
      dig.remove(); historico.pop();
      bolha($('chat'), 'erro', e.message);
    }).then(function () { ocupado = false; });
  }
  // usado pelo 🎤 e pelo modo mãos livres; devolve uma promessa que termina depois da fala da professora
  function enviarAudio(wav, falarAgora) {
    ocupado = true;
    var aviso = bolha($('chat'), 'sistema', (cfg.professor || 'Emma') + ' está ouvindo seu áudio…', 'digitando');
    return Promise.resolve().then(function () {
      return responderAudio(historico, wav).then(function (res) {
        aviso.remove();
        if (!res.transcricao) { bolha($('chat'), 'erro', 'Não entendi o áudio. Tente de novo, um pouco mais perto do microfone.'); return; }
        historico.push({ role: 'user', content: res.transcricao, audio: true });
        bolha($('chat'), 'aluno', res.transcricao, 'audio');
        if (!res.resposta) return;
        return registrarResposta(res.resposta, falarAgora);
      });
    }).catch(function (e) {
      aviso.remove();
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

  // 🎤 mensagem de voz: toca para gravar, toca de novo para enviar.
  // Grava o som cru do microfone e monta o WAV aqui mesmo (mesmo caminho da ligação, sem depender de conversão).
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
  $('btnMicChat').onclick = function () {
    if (grav) { pararGravacao(true); return; }
    if (ocupado) return;
    try { precisaChave(cfg.provedor === 'groq' ? 'groq' : 'gemini'); } catch (e) { bolha($('chat'), 'erro', e.message); return; }
    pararFala();
    pedirMicrofone().then(function (stream) {
      var AC = window.AudioContext || window.webkitAudioContext;
      var ctx = new AC();
      if (ctx.state === 'suspended') ctx.resume();
      var src = ctx.createMediaStreamSource(stream);
      var proc = ctx.createScriptProcessor(4096, 1, 1);
      var mudo = ctx.createGain(); mudo.gain.value = 0;
      grav = { stream: stream, ctx: ctx, src: src, proc: proc, pedacos: [], inicio: Date.now() };
      proc.onaudioprocess = function (e) {
        if (!grav) return;
        var d = e.inputBuffer.getChannelData(0);
        grav.pedacos.push(new Float32Array(d));
      };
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
  };

  /* ---------------- ligação ao vivo (Gemini Live) ---------------- */
  var lig = null;
  // plugin nativo do app: viva-voz, tela que apaga no ouvido e tela sempre acesa no viva-voz
  var Chamada = null;
  try { if (isNativo && window.capacitorExports && window.capacitorExports.registerPlugin) Chamada = window.capacitorExports.registerPlugin('Chamada'); } catch (e) {}
  function nativo(metodo, args) {
    if (!Chamada) return;
    try { var r = Chamada[metodo](args || {}); if (r && r.catch) r.catch(function () {}); } catch (e) {}
  }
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

  /* animação da professora no viva-voz */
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
    var cor = v >= a ? '34,211,238' : '167,139,250';
    var forca = Math.max(v, a);
    // núcleo
    var r0 = 34 + forca * 26;
    var grad = g.createRadialGradient(c, c, 0, c, c, r0 * 1.8);
    grad.addColorStop(0, 'rgba(' + cor + ',0.95)');
    grad.addColorStop(0.45, 'rgba(' + cor + ',0.35)');
    grad.addColorStop(1, 'rgba(' + cor + ',0)');
    g.fillStyle = grad; g.beginPath(); g.arc(c, c, r0 * 1.8, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(255,255,255,' + (0.55 + forca * 0.4) + ')';
    g.beginPath(); g.arc(c, c, 10 + forca * 8, 0, Math.PI * 2); g.fill();
    // anéis girando
    g.lineCap = 'round';
    g.strokeStyle = 'rgba(' + cor + ',0.8)'; g.lineWidth = 2;
    g.setLineDash([14, 10]); g.beginPath(); g.arc(c, c, 70, t * 0.8, t * 0.8 + Math.PI * 2); g.stroke();
    g.setLineDash([]);
    g.lineWidth = 3; g.strokeStyle = 'rgba(' + cor + ',0.55)';
    for (var k = 0; k < 3; k++) {
      var ini = -t * 0.5 + k * (Math.PI * 2 / 3);
      g.beginPath(); g.arc(c, c, 88, ini, ini + 1.2 + forca * 0.6); g.stroke();
    }
    // barras de frequência em volta
    var n = 64;
    for (var j = 0; j < n; j++) {
      var val = bins ? bins[2 + Math.floor(j * 0.7)] / 255 : 0;
      var amp = Math.max(val * v * 1.6, a * 0.5 * (0.5 + 0.5 * Math.sin(t * 8 + j)));
      var ang = (j / n) * Math.PI * 2 + t * 0.15;
      var r1 = 100, r2 = 100 + 4 + amp * 22;
      g.strokeStyle = 'rgba(' + cor + ',' + (0.35 + amp * 0.65) + ')'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(c + Math.cos(ang) * r1, c + Math.sin(ang) * r1); g.lineTo(c + Math.cos(ang) * r2, c + Math.sin(ang) * r2); g.stroke();
    }
    // aro externo com marcas
    g.strokeStyle = 'rgba(' + cor + ',0.35)'; g.lineWidth = 1;
    g.beginPath(); g.arc(c, c, 124, 0, Math.PI * 2); g.stroke();
    for (var m = 0; m < 12; m++) {
      var am = m / 12 * Math.PI * 2 - t * 0.1;
      g.beginPath(); g.moveTo(c + Math.cos(am) * 118, c + Math.sin(am) * 118); g.lineTo(c + Math.cos(am) * 124, c + Math.sin(am) * 124); g.stroke();
    }
  }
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
  // tentativas de configuração, da mais completa para a mais simples
  function mensagemSetup(tentativa) {
    var fala = { voiceConfig: { prebuiltVoiceConfig: { voiceName: cfg.vozLive || 'Kore' } } };
    var setup = {
      model: 'models/' + cfg.modeloLive,
      systemInstruction: { parts: [{ text: promptProfessor('ligacao') }] },
      inputAudioTranscription: {}, outputAudioTranscription: {}
    };
    var vad = { automaticActivityDetection: { disabled: false, startOfSpeechSensitivity: 'START_SENSITIVITY_HIGH', endOfSpeechSensitivity: 'END_SENSITIVITY_HIGH', prefixPaddingMs: 40, silenceDurationMs: 500 } };
    if (tentativa === 1) { setup.generationConfig = { responseModalities: ['AUDIO'], speechConfig: fala }; setup.realtimeInputConfig = vad; }
    else if (tentativa === 2) { setup.responseModalities = ['AUDIO']; setup.speechConfig = fala; setup.realtimeInputConfig = vad; }
    else { setup.generationConfig = { responseModalities: ['AUDIO'], speechConfig: fala }; }
    return { setup: setup };
  }
  function ligar(tentativa) {
    try { precisaChave('gemini'); } catch (e) { bolha($('chatLig'), 'erro', e.message); return; }
    tentativa = tentativa || 1;
    pararFala();
    estadoLig('Chamando…');
    $('btnLigar').textContent = 'Desligar'; $('btnLigar').classList.add('parar');
    if (tentativa === 1) { transcricaoLigacao = []; $('chatLig').innerHTML = ''; $('btnFeedbackLig').hidden = true; }
    var url = 'wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent?key=' + encodeURIComponent(cfg.geminiKey);
    var ws = new WebSocket(url);
    lig = { ws: ws, tentativa: tentativa, pronto: false, fontes: [], proximo: 0, falaAluno: null, falaProf: null, encerrando: false,
            falandoAte: 0, vozDesde: 0, silencioDesde: 0, falouNoTurno: false };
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
        limparLigacao(true);
        ligar(atual.tentativa + 1);
        if (lig) { ctxSaida(); lig.quadro = requestAnimationFrame(desenharOrbe); aplicarVivaVoz(); }
        return;
      }
      var foiUsuario = atual.encerrando;
      limparLigacao(false);
      if (!foiUsuario) {
        var dica = /quota|exhaust|429/i.test(motivo) ? 'Limite gratuito da ligação atingido por agora.'
          : /not found|unsupported|model/i.test(motivo) ? 'O modelo da ligação não aceitou. Confira o nome em Ajustes > Configuração técnica ("Testar as chaves" lista os disponíveis).'
          : /API key|permission|denied/i.test(motivo) ? 'A chave do Google foi recusada. Confira em Ajustes.'
          : '';
        bolha($('chatLig'), 'erro', 'A ligação caiu: ' + motivo + (dica ? '\n' + dica : ''));
      }
    };
  }
  function anotar(papel, texto) {
    var ult = transcricaoLigacao[transcricaoLigacao.length - 1];
    if (ult && ult.role === papel && !ult.fechada) ult.content += texto;
    else transcricaoLigacao.push({ role: papel, content: texto });
  }
  function fecharFalas() { transcricaoLigacao.forEach(function (m) { m.fechada = true; }); }
  function mensagemLive(m) {
    if (!lig) return;
    if (m.setupComplete) {
      lig.pronto = true;
      estadoLig('No ar: pode falar');
      iniciarMicLive().then(function () {
        if (!lig) return;
        // o microfone liga o modo de chamada do Android; só depois escolhemos alto-falante ou ouvido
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
      estadoLig((cfg.professor || 'Emma') + ' falando…');
    }
    if (sc.turnComplete) { lig.falaProf = null; lig.falaAluno = null; fecharFalas(); estadoLig('No ar: pode falar'); }
  }
  function iniciarMicLive() {
    return pedirMicrofone().then(function (stream) {
      if (!lig) { stream.getTracks().forEach(function (t) { t.stop(); }); return; }
      var AC = window.AudioContext || window.webkitAudioContext;
      var ctx;
      try { ctx = new AC({ sampleRate: 16000 }); } catch (e) { ctx = new AC(); }
      var src = ctx.createMediaStreamSource(stream);
      var proc = ctx.createScriptProcessor(1024, 1, 1);
      var mudo = ctx.createGain(); mudo.gain.value = 0;
      var razao = ctx.sampleRate / 16000;
      proc.onaudioprocess = function (e) {
        if (!lig || !lig.pronto || lig.ws.readyState !== 1) return;
        var entrada = e.inputBuffer.getChannelData(0);
        var n = Math.floor(entrada.length / razao);
        var pcm = new Int16Array(n), soma = 0;
        // sem fone, o microfone fica mudo enquanto a professora fala (evita que ela ouça a si mesma)
        // (só no viva-voz: no ouvido o som da professora não volta para o microfone)
        var professoraFalando = lig.ctxOut && lig.ctxOut.currentTime < lig.proximo + 0.25;
        var mutar = professoraFalando && cfg.vivaVoz && !cfg.interromper;
        for (var i = 0; i < n; i++) {
          var v = mutar ? 0 : entrada[Math.floor(i * razao)];
          soma += v * v;
          v = Math.max(-1, Math.min(1, v));
          pcm[i] = v < 0 ? v * 0x8000 : v * 0x7fff;
        }
        var rms = Math.sqrt(soma / Math.max(1, n));
        lig.nivelMic = rms;
        $('nivelLig').style.width = Math.min(100, rms * 600) + '%';
        lig.ws.send(JSON.stringify({ realtimeInput: { audio: { data: b64DeBytes(new Uint8Array(pcm.buffer)), mimeType: 'audio/pcm;rate=16000' } } }));
        // fim de fala detectado também no celular: avisa o servidor para responder sem esperar
        var agora = Date.now();
        if (rms > 0.03) { lig.falouNoTurno = true; lig.silencioDesde = 0; }
        else if (lig.falouNoTurno) {
          if (!lig.silencioDesde) lig.silencioDesde = agora;
          if (agora - lig.silencioDesde > 550) {
            lig.falouNoTurno = false; lig.silencioDesde = 0;
            lig.ws.send(JSON.stringify({ realtimeInput: { audioStreamEnd: true } }));
            estadoLig((cfg.professor || 'Emma') + ' pensando…');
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
    var buf = ctx.createBuffer(1, amostras.length, taxa);
    var canal = buf.getChannelData(0);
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
      estadoLig('Desligado');
      var falasAluna = transcricaoLigacao.filter(function (m) { return m.role === 'user'; }).length;
      $('btnFeedbackLig').hidden = falasAluna < 2;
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
    ligar(1);
    if (lig) { ctxSaida(); lig.quadro = requestAnimationFrame(desenharOrbe); aplicarVivaVoz(); } // o áudio de saída precisa nascer de um toque
  };
  $('chkInterromper').onchange = function () { cfg.interromper = this.checked; guardar('cfg', cfg); };

  /* ---------------- feedback (chat e ligação) ---------------- */
  function abrirModal(titulo, texto) {
    $('modalTitulo').textContent = titulo; $('modalTexto').textContent = texto; $('modal').hidden = false;
  }
  $('modalFechar').onclick = function () { $('modal').hidden = true; };
  var PROMPT_FEEDBACK = 'Você é uma professora de inglês. Analise a conversa e escreva um feedback curto e encorajador em português do Brasil, sem markdown, com estas partes: "Erros e como corrigir" (até 5, com a frase da aluna e a correta), "Palavras e expressões novas" (até 6, com tradução), "Para soar mais natural" (até 3 dicas), "Próxima conversa" (1 sugestão de tema). Se a conversa for uma transcrição automática de voz, ignore pequenos erros de transcrição. Nível da aluna: ';
  function gerarFeedback(titulo, falas) {
    if (falas.filter(function (m) { return m.role === 'user'; }).length < 2) {
      abrirModal(titulo, 'Converse um pouco mais (pelo menos duas falas suas) para gerar o feedback.');
      return;
    }
    abrirModal(titulo, 'Preparando…');
    var texto = falas.slice(-40).map(function (m) { return (m.role === 'user' ? 'STUDENT: ' : 'TEACHER: ') + m.content; }).join('\n');
    analisar(PROMPT_FEEDBACK + cfg.nivel + '.', texto)
      .then(function (r) { abrirModal(titulo, r); })
      .catch(function (e) { abrirModal(titulo, e.message); });
  }
  $('btnRelatorio').onclick = function () {
    if (telaAtual === 'ligacao') gerarFeedback('Feedback da ligação', transcricaoLigacao);
    else gerarFeedback('Feedback da conversa', historico);
  };
  $('btnFeedbackLig').onclick = function () { gerarFeedback('Feedback da ligação', transcricaoLigacao); };

  /* ---------------- abas ---------------- */
  var telaAtual = 'chat';
  var TITULOS = {
    chat: ['Professora', 'Escreva ou mande áudio pelo 🎤'],
    ligacao: ['Ligação', 'Conversa ao vivo'],
    ajustes: ['Ajustes', 'Aluna, professora e configuração']
  };
  Array.prototype.forEach.call(document.querySelectorAll('.abas button'), function (b) {
    b.onclick = function () { mostrarTela(b.getAttribute('data-tela')); };
  });
  function mostrarTela(t) {
    if (t !== 'chat' && grav) pararGravacao(false);
    telaAtual = t;
    Array.prototype.forEach.call(document.querySelectorAll('.abas button'), function (b) { b.classList.toggle('ativa', b.getAttribute('data-tela') === t); });
    Array.prototype.forEach.call(document.querySelectorAll('.tela'), function (s) { s.classList.toggle('ativa', s.id === 'tela-' + t); });
    $('tituloTela').textContent = TITULOS[t][0]; $('subTitulo').textContent = TITULOS[t][1];
    $('btnRelatorio').style.visibility = t === 'ajustes' ? 'hidden' : 'visible';
  }

  /* ---------------- ajustes ---------------- */
  var form = $('formAjustes');
  function preencherForm() {
    Object.keys(PADRAO).forEach(function (k) {
      var el = form.elements[k]; if (!el) return;
      if (el.type === 'checkbox') el.checked = !!cfg[k]; else el.value = cfg[k];
    });
    $('chkInterromper').checked = !!cfg.interromper;
    aplicarVivaVoz();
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
  function versaoNum(nome) { var m = nome.match(/(\d+(?:\.\d+)?)/); return m ? parseFloat(m[1]) : 0; }
  function testarGemini(linhas) {
    if (!cfg.geminiKey) { linhas.push('Google: sem chave'); return Promise.resolve(); }
    return geminiModelos().then(function (modelos) {
      var nomes = function (metodo) {
        return modelos.filter(function (m) { return (m.supportedGenerationMethods || []).indexOf(metodo) >= 0; })
          .map(function (m) { return m.name.replace('models/', ''); });
      };
      var texto = nomes('generateContent').filter(function (n) { return /flash/i.test(n) && !/tts|image|live|audio|embed|thinking/i.test(n); });
      var vivos = nomes('bidiGenerateContent');
      var msgs = [];
      if (texto.length && texto.indexOf(cfg.modeloTexto) < 0) {
        var lite = texto.filter(function (n) { return /lite/i.test(n) && !/preview|exp/i.test(n); }).sort(function (a, b) { return versaoNum(b) - versaoNum(a); });
        var novo = lite[0] || texto.filter(function (n) { return /lite/i.test(n); })[0] || texto[0];
        msgs.push('Modelo do chat trocado para: ' + novo); cfg.modeloTexto = novo;
      }
      if (vivos.length && vivos.indexOf(cfg.modeloLive) < 0) {
        msgs.push('Atenção: "' + cfg.modeloLive + '" não aparece entre os modelos de ligação: ' + vivos.join(', '));
      }
      if (msgs.length) { guardar('cfg', cfg); preencherForm(); }
      return geminiGerar('', [{ role: 'user', parts: [{ text: 'Reply with just: OK' }] }], { maxTokens: 10 }).then(function () {
        linhas.push('Google: funcionando ✓ (chat: ' + cfg.modeloTexto + ')' + (msgs.length ? '\n' + msgs.join('\n') : ''));
      });
    }).catch(function (e) { linhas.push('Google: ' + e.message); });
  }
  function testarGroq(linhas) {
    if (!cfg.groqKey) { linhas.push('Groq: sem chave (opcional)'); return Promise.resolve(); }
    return groqModelos().then(function (ids) {
      var chat = ids.filter(function (id) { return !/whisper|guard|orpheus|tts|distil/i.test(id); });
      var msgs = [];
      if (chat.indexOf(cfg.modeloChat) < 0) {
        var pref = ['openai/gpt-oss-120b', 'llama-3.3-70b-versatile', 'llama-3.1-8b-instant', 'openai/gpt-oss-20b'];
        var novo = pref.filter(function (m) { return chat.indexOf(m) >= 0; })[0] || chat[0];
        if (novo) { cfg.modeloChat = novo; msgs.push('Modelo trocado para: ' + novo); }
      }
      var vozes = ids.filter(function (id) { return /whisper/i.test(id); });
      if (vozes.length && vozes.indexOf(cfg.modeloVoz) < 0) cfg.modeloVoz = vozes[0];
      if (msgs.length) { guardar('cfg', cfg); preencherForm(); }
      return groqChat([{ role: 'user', content: 'Reply with just: OK' }], 5).then(function () {
        linhas.push('Groq: funcionando ✓ (' + cfg.modeloChat + ')' + (msgs.length ? '\n' + msgs.join('\n') : ''));
      });
    }).catch(function (e) { linhas.push('Groq: ' + e.message); });
  }
  $('btnTestar').onclick = function () {
    var out = $('resultadoTeste');
    out.textContent = 'Testando…';
    var linhas = [];
    testarGemini(linhas).then(function () { return testarGroq(linhas); }).then(function () { out.textContent = linhas.join('\n'); });
  };
  $('btnLimpar').onclick = function () {
    historico = []; transcricaoLigacao = [];
    salvarHistorico();
    $('chatLig').innerHTML = ''; $('btnFeedbackLig').hidden = true;
    renderChat();
    $('btnLimpar').textContent = 'Histórico apagado';
    setTimeout(function () { $('btnLimpar').textContent = 'Apagar histórico do chat'; }, 2000);
  };

  /* ---------------- início ---------------- */
  $('versao').textContent = 'v' + VERSAO;
  Promise.all([ler('cfg'), ler('historico')]).then(function (r) {
    if (r[0]) {
      cfg = Object.assign({}, PADRAO, r[0]);
      // quem vinha da versão 0.1 usava só a Groq: passa a usar o Gemini, que tem mais folga no plano grátis
      if (!r[0].provedor) cfg.provedor = 'gemini';
    }
    if (Array.isArray(r[1])) historico = r[1];
    preencherForm();
    renderChat();
    var semChave = cfg.provedor === 'groq' ? !cfg.groqKey : !cfg.geminiKey;
    if (semChave) { mostrarTela('ajustes'); $('tecnico').open = true; } else mostrarTela('chat');
  });
})();
