/* Quiz da Família: jogo separado do karaokê, só no navegador. Usa o visual de ../estilo.css e guarda tudo em "quiz:" no localStorage. */
(function () {
  'use strict';

  var TEMAS = [
    { id: 'ti', nome: 'TI', icone: '💻', cor: '#1f63d6' },
    { id: 'games', nome: 'Games', icone: '🎮', cor: '#7b3fc4' },
    { id: 'filmes', nome: 'Filmes e Séries', icone: '🎬', cor: '#b3141d' },
    { id: 'musica', nome: 'Música', icone: '🎵', cor: '#d92f6b' },
    { id: 'novela', nome: 'Novela Brasileira', icone: '📺', cor: '#0b7f8c' },
    { id: 'moda', nome: 'Moda', icone: '👗', cor: '#a8327e' },
    { id: 'comida', nome: 'Comida', icone: '🍕', cor: '#c94a00' },
    { id: 'geografia', nome: 'Geografia', icone: '🌎', cor: '#2b7d2f' },
    { id: 'historia', nome: 'História', icone: '📜', cor: '#7a4a1c' },
  ];
  var SURPRESA = { id: 'surpresa', nome: 'SURPRESA!', icone: '🎁', cor: '#f0372b' };
  var NIVEIS = ['Muito fácil', 'Fácil', 'Fácil/intermediário', 'Intermediário', 'Intermediário', 'Intermediário/avançado', 'Avançado', 'Difícil', 'Muito difícil', 'Desafio final'];
  var FAMILIA = [
    { id: 'carol', nome: 'Carol', cor: '#d92f6b' }, { id: 'cassiano', nome: 'Cassiano', cor: '#1f63d6' }, { id: 'nando', nome: 'Nando', cor: '#c94a00' },
    { id: 'joceli', nome: 'Joceli', cor: '#0b7f8c' }, { id: 'be', nome: 'Be', cor: '#2b7d2f' }, { id: 'maria', nome: 'Maria', cor: '#7b3fc4' },
  ];
  var LETRAS = ['A', 'B', 'C', 'D'];
  var app = document.getElementById('app'), telaAtual = '', limpar = [], modal = null;

  // ---------- memória ----------
  var memoria = {};
  function ler(chave, padrao) {
    try { var v = JSON.parse(localStorage.getItem('quiz:' + chave)); return v === null ? padrao : v; }
    catch (e) { return chave in memoria ? memoria[chave] : padrao; }
  }
  function gravar(chave, valor) {
    memoria[chave] = valor;
    try { localStorage.setItem('quiz:' + chave, JSON.stringify(valor)); } catch (e) { /* navegador sem armazenamento */ }
  }
  var partida, recordes, vistas, jogador;
  function carrega() {
    partida = ler('partida', null);     // partida atual, com as perguntas e as respostas
    recordes = ler('recordes', []);     // resultados de todas as partidas
    vistas = ler('vistas', {});         // perguntas que já saíram, para demorar a repetir
    jogador = ler('jogador', null);     // último a jogar
  }
  carrega();

  // ---------- utilidades ----------
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function el(s) { return app.querySelector(s); }
  function ao(s, fn) { var e = el(s); if (e) e.onclick = fn; }
  function depois(fn, ms) { var t = setTimeout(fn, ms); limpar.push(function () { clearTimeout(t); }); }
  function embaralha(l) {
    l = l.slice();
    for (var i = l.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = l[i]; l[i] = l[j]; l[j] = t; }
    return l;
  }
  function tema(id) { return TEMAS.filter(function (t) { return t.id === id; })[0] || SURPRESA; }
  function pessoa(j) { return j && FAMILIA.filter(function (p) { return p.id === j.id; })[0]; }
  function rosto(j) {
    var p = pessoa(j);
    return p ? '<i class="cara" style="--cor:' + p.cor + ';background-image:url(../img/' + p.id + '.png?v=6)"></i>' : '<i class="cara letra">' + esc((j && j.nome || '?').charAt(0).toUpperCase()) + '</i>';
  }
  function nomeDe(j) { return j && j.nome ? j.nome : 'Sem nome'; }
  function acertos(p) { return p.perguntas.filter(function (q) { return q.resposta === q.certa; }).length; }
  function abrir(nome) {
    limpar.forEach(function (f) { f(); });
    limpar = []; pecas = [];
    telaAtual = nome;
    TELAS[nome]();
    window.scrollTo(0, 0);
    var foco = el('[data-foco]') || el('button');
    if (foco) foco.focus({ preventScroll: true });
  }

  // ---------- Reinaldo ----------
  var sacola = {};
  // Tira as falas de uma sacola: só repete depois de usar todas.
  function fala(chave, lista) {
    lista = lista || QUIZ.falas[chave];
    if (!sacola[chave] || !sacola[chave].length) sacola[chave] = embaralha(lista);
    var nome = jogador && jogador.nome, f = sacola[chave].pop();
    return nome ? f.replace(/\{nome\}/g, nome) : f.replace(/,\s*\{nome\}|\{nome\},\s*/g, '').replace(/\{nome\}/g, 'Essa pessoa').replace(/^./, function (c) { return c.toUpperCase(); });
  }
  function palco() { return '<div class="estudio"><div class="luz"></div><div class="luz dois"></div>' + QUIZ.reinaldo + '<div class="bancada"><b>QUIZ</b></div></div>'; }
  var calaBoca;
  function diz(texto, pose, extra) {
    var b = el('.balao'), r = el('.rei');
    if (!b || !r) return;
    b.innerHTML = '<p>' + esc(texto) + '</p>' + (extra ? '<small>' + extra + '</small>' : '');
    b.classList.remove('chega'); void b.offsetWidth; b.classList.add('chega');
    r.setAttribute('class', 'rei falando ' + (pose || ''));
    clearTimeout(calaBoca);
    calaBoca = setTimeout(function () { r.classList.remove('falando'); }, 700 + texto.length * 45);
  }

  // ---------- partida ----------
  function banco(t, nivel) {
    return QUIZ.perguntas[t][nivel].trim().split('\n').map(function (l) { return l.split('|').map(function (x) { return x.trim(); }); });
  }
  function novaPergunta() {
    var nivel = partida.perguntas.length + 1, t = partida.roteiro[nivel - 1], chave = t + nivel;
    var todas = banco(t, nivel), ja = vistas[chave] || [];
    var livres = todas.filter(function (p) { return ja.indexOf(p[0]) < 0; });
    if (!livres.length) { ja = ja.slice(-1); livres = todas.filter(function (p) { return ja.indexOf(p[0]) < 0; }); } // já saíram todas: recomeça, menos a última
    var p = livres[Math.floor(Math.random() * livres.length)], alts = embaralha(p.slice(1));
    vistas[chave] = ja.concat(p[0]); gravar('vistas', vistas);
    partida.perguntas.push({ tema: t, texto: p[0], alternativas: alts, certa: alts.indexOf(p[1]), resposta: null });
    partida.fase = 'pergunta';
    gravar('partida', partida);
  }
  function comeca(idTema) {
    var ids = TEMAS.map(function (t) { return t.id; }), roteiro = [];
    if (idTema === SURPRESA.id) {
      roteiro = embaralha(ids);
      roteiro.push(embaralha(ids.filter(function (x) { return x !== roteiro[8]; }))[0]);
    } else for (var i = 0; i < 10; i++) roteiro.push(idTema);
    partida = { jogador: jogador, tema: idTema, roteiro: roteiro, perguntas: [], fase: 'pergunta' };
    novaPergunta();
    abrir('jogo');
  }
  // Grava a resposta na hora do clique: recarregar a página não dá segunda chance.
  function responde(i) {
    var q = partida.perguntas[partida.perguntas.length - 1], certo = i === q.certa;
    q.resposta = i;
    partida.fase = certo && partida.perguntas.length < 10 ? 'acertou' : 'fim';
    if (partida.fase === 'fim') {
      var melhor = recordes.reduce(function (m, r) { return Math.max(m, r.acertos); }, 0), n = acertos(partida);
      partida.recorde = n > melhor;
      recordes.push({ jogador: partida.jogador, tema: partida.tema, nivel: partida.perguntas.length, acertos: n });
      recordes = ordena(recordes).slice(0, 100);
      gravar('recordes', recordes);
    }
    gravar('partida', partida);
    return certo;
  }
  function ordena(l) {
    return l.map(function (r, i) { return [r, i]; }).sort(function (a, b) { return b[0].acertos - a[0].acertos || a[1] - b[1]; }).map(function (x) { return x[0]; });
  }
  function emAndamento() { return partida && partida.fase !== 'fim'; }

  // ---------- telas ----------
  var TROCA = '<button class="bt troca" id="troca">🎤 Karaokê</button>';
  function ligaTroca() { ao('#troca', function () { location.href = '../'; }); }

  var TELAS = {
    inicio: function () {
      var c = emAndamento();
      app.innerHTML = '<section class="tela abertura"><div class="letreiro"><h1>Quiz <small>da Família</small></h1></div>' +
        '<div class="programa"><div class="plateia">' + FAMILIA.slice(0, 3).map(boneco).join('') + '</div>' + palco() + '<div class="plateia">' + FAMILIA.slice(3).map(boneco).join('') + '</div><div class="balao" aria-live="polite"></div></div>' +
        '<div class="fila">' + (c ? '<button class="bt forte" id="cont" data-foco>Continuar: nível ' + partida.perguntas.length + '</button>' : '') +
        '<button class="bt ' + (c ? '' : 'forte" data-foco="') + '" id="nova">Nova partida</button><button class="bt" id="rec">Recordes</button><button class="bt" id="zera">Reiniciar tudo</button></div>' + TROCA + '</section>';
      ligaTroca();
      ao('#cont', function () { jogador = partida.jogador; abrir('jogo'); });
      ao('#nova', function () { abrir('quem'); });
      ao('#rec', function () { abrir('recordes'); });
      ao('#zera', confirmaReinicio);
      depois(function () { diz(fala('boasVindas'), 'ola'); }, 350);
      depois(function () { var r = el('.rei'); r.classList.remove('ola'); }, 4200);
    },

    quem: function () {
      app.innerHTML = '<section class="tela"><h1 class="titulo">' + esc(fala('quemJoga')) + '</h1><p class="sub">Escolha quem vai responder.</p><div class="pessoas">' +
        FAMILIA.map(function (p) { return '<button class="pessoa sim" data-id="' + p.id + '" style="--cor:' + p.cor + '">' + boneco(p) + '<b>' + p.nome + '</b></button>'; }).join('') +
        '</div><form class="fila visita"><label for="nome">É visita?</label><input class="busca" id="nome" maxlength="16" autocomplete="off" placeholder="Nome (opcional)"><button class="bt" id="visita" type="submit">Jogar como visita</button><button class="bt" id="volta" type="button">Voltar</button></form></section>';
      app.querySelectorAll('.pessoa').forEach(function (b) {
        b.onclick = function () { escolhe({ id: b.dataset.id, nome: b.querySelector('b').textContent }); };
        if (jogador && jogador.id === b.dataset.id) b.setAttribute('data-foco', '');
      });
      function escolhe(j) { jogador = j; gravar('jogador', j); som('plim'); abrir('temas'); }
      el('.visita').onsubmit = function (e) { e.preventDefault(); escolhe({ id: '', nome: el('#nome').value.trim() }); };
      ao('#volta', function () { abrir('inicio'); });
    },

    temas: function () {
      app.innerHTML = '<section class="tela tela-temas"><h1 class="titulo">Escolha o tema</h1><p class="sub">' + esc(fala('temas')) + '</p><div class="temas">' +
        TEMAS.concat(SURPRESA).map(function (t) {
          return '<button class="tema ' + t.id + '" data-t="' + t.id + '" style="--cor:' + t.cor + '"' + (t === SURPRESA ? ' data-foco' : '') + '><i>' + t.icone + '</i><b>' + t.nome + '</b>' + (t === SURPRESA ? '<span>Mistura todos os temas</span>' : t.id === 'ti' ? '<span>Tecnologia da Informação</span>' : '') + '</button>';
        }).join('') + '</div><div class="fila"><button class="bt" id="volta">Voltar</button></div></section>';
      app.querySelectorAll('.tema').forEach(function (b) { b.onclick = function () { som('plim'); comeca(b.dataset.t); }; });
      ao('#volta', function () { abrir('quem'); });
    },

    jogo: function () {
      var n = partida.perguntas.length, q = partida.perguntas[n - 1], t = tema(q.tema), pronto = false, abriu = Date.now();
      app.innerHTML = '<section class="jogo" style="--cor:' + t.cor + '"><aside>' + palco() + '<div class="balao" aria-live="polite"></div></aside>' +
        '<div class="quadro"><div class="topo"><span class="etiqueta">' + t.icone + ' ' + t.nome + '</span><span class="quem">' + rosto(partida.jogador) + (partida.jogador && partida.jogador.nome ? esc(partida.jogador.nome) : '') + '</span>' +
        '<button class="bt" id="outra">Nova partida</button><button class="bt" id="sair">Sair</button></div>' +
        '<div class="trilha" role="img" aria-label="Nível ' + n + ' de 10"><div class="barra-nivel"><div style="width:' + (acertos(partida) - (q.resposta === q.certa ? 1 : 0)) * 100 / 9 + '%"></div></div>' + NIVEIS.map(function (_, i) { return '<span class="' + (i + 1 < n ? 'ok' : i + 1 === n ? 'atual' : '') + '">' + (i + 1) + '</span>'; }).join('') + '</div>' +
        '<div class="cartao"><h2>Nível ' + n + '<small>' + NIVEIS[n - 1] + '</small></h2><p>' + esc(q.texto) + '</p></div>' +
        '<div class="respostas">' + q.alternativas.map(function (a, i) { return '<button class="alt" data-i="' + i + '"><i>' + LETRAS[i] + '</i><span>' + esc(a) + '</span></button>'; }).join('') + '</div>' +
        '<div class="fila passo"><button class="bt forte" id="seg" hidden></button></div></div></section>';
      var alts = [].slice.call(app.querySelectorAll('.alt'));
      alts[0].setAttribute('data-foco', '');
      alts.forEach(function (b, i) { b.onclick = function () { escolhe(i); }; });
      ao('#sair', function () { abrir('inicio'); });
      ao('#outra', function () {
        if (partida.fase === 'fim') { abrir('temas'); return; }
        pergunta('Começar outra partida?', 'A partida atual será perdida. Os recordes continuam guardados.', [['Continuar jogando', null], ['Nova partida', function () { partida = null; gravar('partida', null); abrir('temas'); }]]);
      });

      // Página recarregada depois da resposta: mostra direto o resultado.
      if (q.resposta !== null) { alts.forEach(function (b) { b.disabled = true; }); revela(true); return; }
      depois(function () { diz(fala(n === 1 ? 'comeco' : n === 10 ? 'final' : n > 6 ? 'alto' : 'pergunta'), 'aponta'); }, 250);
      depois(function () { if (!pronto) el('.rei').classList.remove('aponta'); }, 3600);

      function escolhe(i) {
        if (pronto || Date.now() - abriu < 500) return; // evita responder sem querer com o clique da tela anterior
        pronto = true;
        responde(i);
        alts.forEach(function (b, k) { b.disabled = true; b.classList.toggle('marcada', k === i); b.classList.toggle('apagada', k !== i); });
        el('.jogo').classList.add('suspense');
        diz(fala('suspense'), 'tensao'); som('tambor');
        depois(function () { revela(false); }, n > 7 ? 2300 : 1500);
      }
      function revela(jaVisto) {
        var certo = q.resposta === q.certa, zerou = certo && n === 10;
        pronto = true;
        el('.jogo').classList.remove('suspense');
        el('.jogo').classList.add(certo ? 'acertou' : 'errou');
        alts.forEach(function (b, k) {
          b.classList.remove('marcada'); b.classList.toggle('apagada', k !== q.certa && k !== q.resposta);
          if (k === q.certa) b.classList.add('certa'); else if (k === q.resposta) b.classList.add('errada');
          if (k === q.certa || k === q.resposta) b.insertAdjacentHTML('beforeend', '<em>' + (k === q.certa ? '✔ Certa' : '✘ Errada') + '</em>');
        });
        if (certo) {
          el('.trilha .atual').className = 'ok'; el('.barra-nivel div').style.width = Math.min(100, n * 100 / 9) + '%';
          diz(fala(n > 6 ? 'acertoAlto' : 'acerto'), 'feliz', zerou ? 'Você zerou o Quiz!' : 'Próxima etapa: nível ' + (n + 1) + ', ' + NIVEIS[n].toLowerCase() + '.');
        } else {
          el('.trilha .atual').className = 'atual caiu';
          diz(fala('erro'), 'triste', 'A resposta certa é <b>' + LETRAS[q.certa] + ': ' + esc(q.alternativas[q.certa]) + '</b>.');
        }
        if (!jaVisto) { som(certo ? (zerou ? 'vitoria' : 'certo') : 'trombone'); if (certo) festa(['⭐', '🎉', '👏'], 25 + n * 5); }
        var s = el('#seg');
        s.textContent = partida.fase === 'fim' ? 'Ver resultado' : n === 9 ? 'Ir para o desafio final!' : 'Próxima pergunta';
        s.hidden = false;
        s.onclick = function () { if (partida.fase === 'fim') abrir('fim'); else { novaPergunta(); abrir('jogo'); } };
        s.focus({ preventScroll: true });
        if (s.getBoundingClientRect().bottom > innerHeight) s.scrollIntoView({ block: 'end', behavior: 'smooth' });
      }
    },

    fim: function () {
      var n = acertos(partida), t = tema(partida.tema), nome = partida.jogador && partida.jogador.nome, usados = [];
      var grupo = n === 10 ? 'campeao' : n >= 7 ? 'muito' : n >= 4 ? 'medio' : n >= 1 ? 'pouco' : 'nada';
      partida.perguntas.forEach(function (q) { if (usados.indexOf(q.tema) < 0) usados.push(q.tema); });
      var melhor = recordes[0], outro = recordes.filter(function (r) { return r.jogador && r.jogador.nome && r.jogador.nome !== nome; })[0];
      var recado = n === 10 ? '' : outro && outro.acertos > n ? 'Para passar ' + esc(outro.jogador.nome) + ', faltou acertar ' + (outro.acertos - n + 1) + '.' : outro && outro.acertos < n ? esc(outro.jogador.nome) + ' ficou para trás. Será que vai deixar barato?' : 'Quem da família encara a próxima?';
      app.innerHTML = '<section class="tela encerra ' + grupo + '"><div class="lado">' + palco() + '<div class="balao" aria-live="polite"></div></div><div class="ficha">' +
        '<h1 class="titulo">' + (n === 10 ? 'Zerou o Quiz!' : 'Fim de jogo!') + '</h1>' + (nome ? '<div class="quem">' + rosto(partida.jogador) + esc(nome) + '</div>' : '') +
        (partida.recorde ? '<div class="selo">Novo recorde da família!</div>' : '') +
        '<div class="numeros"><div><b>' + partida.perguntas.length + '</b>Maior nível</div><div><b>' + n + '</b>' + (n === 1 ? 'Acerto' : 'Acertos') + '</div></div>' +
        '<p class="jogados"><b>' + (partida.tema === SURPRESA.id ? 'Temas da SURPRESA:' : 'Tema:') + '</b> ' + usados.map(function (x) { return tema(x).icone + ' ' + tema(x).nome; }).join(', ') + '</p>' + (recado ? '<p class="recado">' + recado + '</p>' : '') +
        '<div class="fila"><button class="bt forte" id="dinovo" data-foco>Jogar novamente</button><button class="bt" id="temas">Escolher tema</button><button class="bt" id="quem">Trocar jogador</button><button class="bt" id="ini">Início</button></div></div></section>';
      depois(function () { diz(fala('fim-' + grupo, QUIZ.falas.fim[grupo]), n >= 4 ? 'feliz' : 'ola'); }, 300);
      if (n >= 4) { som('vitoria'); festa(n === 10 ? ['🏆', '⭐', '🎉', '👑'] : ['🎉', '⭐', '👏'], n * 14); }
      if (n === 10) depois(function () { festa(['🏆', '🎉', '👑'], 90); }, 2200);
      ao('#dinovo', function () { comeca(t.id); });
      ao('#temas', function () { abrir('temas'); });
      ao('#quem', function () { abrir('quem'); });
      ao('#ini', function () { abrir('inicio'); });
    },

    recordes: function () {
      app.innerHTML = '<section class="tela"><h1 class="titulo">Recordes do Quiz</h1><div class="tabela historico">' + (recordes.slice(0, 8).map(function (r, i) {
        var t = tema(r.tema);
        return '<div class="linha"><span class="pos">' + (i + 1) + 'º</span>' + rosto(r.jogador) + '<span class="nm">' + esc(nomeDe(r.jogador)) + '</span><span class="d"><b>' + r.acertos + (r.acertos === 1 ? ' acerto' : ' acertos') + '</b>, chegou ao nível ' + r.nivel + '<br>' + t.icone + ' ' + t.nome + '</span></div>';
      }).join('') || '<p class="vazio">Ninguém jogou ainda. Quem vai estrear?</p>') +
        '</div><div class="fila"><button class="bt forte" id="ini" data-foco>Início</button>' + (recordes.length ? '<button class="bt" id="zera">Reiniciar tudo</button>' : '') + '</div></section>';
      ao('#ini', function () { abrir('inicio'); });
      ao('#zera', confirmaReinicio);
    },
  };
  function boneco(p) { return '<img class="boneco" src="../img/' + p.id + '.png?v=6" alt="' + p.nome + '">'; }

  // ---------- confirmação ----------
  // opcoes: [texto, função]; a primeira é a segura e já vem em foco. Voltar também cancela.
  function pergunta(titulo, texto, opcoes) {
    var volta = document.activeElement;
    modal = document.createElement('div');
    modal.className = 'modal';
    modal.innerHTML = '<div role="alertdialog" aria-modal="true" aria-labelledby="mt" aria-describedby="mx"><h2 id="mt">' + titulo + '</h2><p id="mx">' + texto + '</p><div class="fila">' +
      opcoes.map(function (o, i) { return '<button class="bt' + (i ? ' forte' : '') + '">' + o[0] + '</button>'; }).join('') + '</div></div>';
    document.body.appendChild(modal);
    modal.fecha = function () { document.body.removeChild(modal); modal = null; if (volta && volta.focus) volta.focus(); };
    [].forEach.call(modal.querySelectorAll('button'), function (b, i) { b.onclick = function () { modal.fecha(); if (opcoes[i][1]) opcoes[i][1](); }; });
    modal.querySelector('button').focus();
  }
  function confirmaReinicio() {
    pergunta('Reiniciar tudo?', 'Isso apaga a partida atual, os resultados e todos os recordes do Quiz. O Karaokê não muda.', [['Cancelar', null], ['Sim, apagar tudo', function () {
      try { Object.keys(localStorage).forEach(function (k) { if (k.indexOf('quiz:') === 0) localStorage.removeItem(k); }); } catch (e) { /* navegador sem armazenamento */ }
      memoria = {}; sacola = {}; carrega();
      abrir('inicio');
    }]]);
  }

  // ---------- sons ----------
  var ctx;
  function nota(freq, quando, dura, tipo, vol, ate) {
    var o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + quando;
    o.type = tipo; o.frequency.setValueAtTime(freq, t);
    if (ate) o.frequency.linearRampToValueAtTime(ate, t + dura);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dura);
    o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + dura);
  }
  function som(qual) {
    try {
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === 'suspended') ctx.resume();
      if (qual === 'plim') nota(880, 0, .2, 'triangle', .2);
      if (qual === 'tambor') for (var i = 0; i < 24; i++) nota(110, i * .06, .06, 'triangle', .08 + i * .008, 60);
      if (qual === 'certo') [659, 784, 1047, 1319].forEach(function (f, k) { nota(f, k * .1, k === 3 ? .5 : .16, 'square', .09); });
      if (qual === 'vitoria') [523, 659, 784, 1047, 784, 1047].forEach(function (f, k) { nota(f, k * .13, k === 5 ? .8 : .2, 'square', .1); });
      if (qual === 'trombone') [311, 294, 277, 262].forEach(function (f, k) { nota(f, k * .38, k === 3 ? 1.1 : .36, 'sawtooth', .12, k === 3 ? 220 : f - 6); });
    } catch (e) { /* TV sem áudio web: segue sem efeitos */ }
  }

  // ---------- chuva de emojis ----------
  var tela = document.getElementById('festa'), pincel = tela.getContext('2d'), pecas = [], rodando = false;
  function festa(simbolos, qtd) {
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    tela.width = innerWidth; tela.height = innerHeight;
    for (var i = 0; i < qtd; i++) pecas.push({ s: simbolos[i % simbolos.length], x: Math.random() * tela.width, y: -Math.random() * tela.height * .8 - 40, v: tela.height * (.004 + Math.random() * .006), g: Math.random() * 6, t: tela.width * (.018 + Math.random() * .02) });
    if (!rodando) { rodando = true; requestAnimationFrame(quadro); }
  }
  function quadro() {
    pincel.clearRect(0, 0, tela.width, tela.height);
    pecas = pecas.filter(function (p) { return p.y < tela.height + 60; });
    pecas.forEach(function (p) {
      p.y += p.v; p.g += .04;
      pincel.save(); pincel.translate(p.x + Math.sin(p.g) * 20, p.y); pincel.rotate(Math.sin(p.g) * .5);
      pincel.font = p.t + 'px sans-serif'; pincel.fillText(p.s, 0, 0); pincel.restore();
    });
    if (pecas.length) requestAnimationFrame(quadro); else rodando = false;
  }

  // ---------- controle remoto e teclado ----------
  var DIR = { 37: [-1, 0], 38: [0, -1], 39: [1, 0], 40: [0, 1] };
  var VOLTAR = { quem: 'inicio', temas: 'quem', jogo: 'inicio', fim: 'inicio', recordes: 'inicio' };
  document.addEventListener('keydown', function (e) {
    var a = document.activeElement, digitando = a && a.tagName === 'INPUT', k = e.keyCode;
    // Voltar: Samsung 10009, LG 461, teclado Esc/Backspace
    if (k === 10009 || k === 461 || k === 27 || (k === 8 && !digitando)) {
      e.preventDefault();
      if (modal) modal.fecha(); else if (VOLTAR[telaAtual]) abrir(VOLTAR[telaAtual]);
      return;
    }
    // Atalhos A B C D ou 1 2 3 4
    var i = k >= 65 && k <= 68 ? k - 65 : k >= 49 && k <= 52 ? k - 49 : -1;
    if (i >= 0 && telaAtual === 'jogo' && !modal && !e.ctrlKey && !e.metaKey && !e.altKey) { var b = app.querySelectorAll('.alt')[i]; if (!b.disabled) b.click(); return; }
    var d = DIR[k];
    if (!d || (digitando && d[0] && a.value)) return;
    e.preventDefault();
    var todos = [].slice.call((modal || app).querySelectorAll('button:not([disabled]):not([hidden]), input'));
    if (todos.indexOf(a) < 0) { if (todos[0]) todos[0].focus(); return; }
    var r = a.getBoundingClientRect(), melhor = null, menor = Infinity;
    todos.forEach(function (b) {
      if (b === a) return;
      var q = b.getBoundingClientRect(), frente, lado;
      if (d[0]) { frente = d[0] > 0 ? q.left - r.right : r.left - q.right; lado = Math.max(0, q.top - r.bottom, r.top - q.bottom) + Math.abs(q.top + q.bottom - r.top - r.bottom) * .05; }
      else { frente = d[1] > 0 ? q.top - r.bottom : r.top - q.bottom; lado = Math.max(0, q.left - r.right, r.left - q.right) + Math.abs(q.left - r.left) * .05; }
      if (frente < -4) return;
      var custo = Math.max(0, frente) + lado * 3;
      if (custo < menor) { menor = custo; melhor = b; }
    });
    if (melhor) { melhor.focus({ preventScroll: true }); melhor.scrollIntoView({ block: 'nearest' }); }
  });

  // ---------- início ----------
  function escala() { document.documentElement.style.fontSize = Math.max(innerWidth <= 800 ? 11 : 7, Math.min(innerWidth / 100, innerHeight / 56.25)) + 'px'; }
  escala(); window.addEventListener('resize', escala);
  abrir('inicio');
})();
