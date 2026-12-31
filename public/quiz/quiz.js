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
  var partida, recordes, vistas, jogador, config, vitorias;
  function carrega() {
    partida = ler('partida', null);     // partida atual, com as perguntas e as respostas
    recordes = ler('recordes', []);     // resultados de todas as partidas
    vistas = ler('vistas', {});         // perguntas que já saíram, para demorar a repetir
    jogador = ler('jogador', null);     // último a jogar sozinho
    config = ler('config', { modo: 'disputa', jogadores: [], rodadas: 5 }); // última escolha de modo e de participantes
    vitorias = ler('vitorias', {});     // competições vencidas e disputadas por pessoa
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
  function chaveDe(j) { return j.id || 'visita:' + j.nome; }
  function corpo(j) { var p = pessoa(j); return p ? boneco(p) : '<div class="visitante">' + esc(j.nome.charAt(0).toUpperCase()) + '</div>'; }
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
  function fala(chave, lista, quem) {
    lista = lista || QUIZ.falas[chave];
    if (!sacola[chave] || !sacola[chave].length) sacola[chave] = embaralha(lista);
    var nome = quem || jogador && jogador.nome, f = sacola[chave].pop();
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
  // Sorteia sem repetir na partida; entre partidas, só repete quando acabam as perguntas daquele tema e nível.
  function sorteia(t, nivel) {
    var usadas = partida.perguntas.map(function (q) { return q.texto; }), livres = [], p, chave, ja;
    function sem(l, fora) { return l.filter(function (x) { return fora.indexOf(x[0]) < 0; }); }
    // Muita gente no mesmo tema pode esgotar o nível: usa os vizinhos e, em último caso, outro tema.
    var niveis = [0, -1, 1, -2, 2, -3, 3, -4, 4, -5, 5, -6, 6, -7, 7, -8, 8, -9, 9].map(function (d) { return nivel + d; }).filter(function (n) { return n >= 1 && n <= 10; });
    var temas = [t].concat(embaralha(TEMAS.map(function (x) { return x.id; }).filter(function (x) { return x !== t; })));
    for (var i = 0; i < temas.length && !livres.length; i++) for (var k = 0; k < niveis.length && !livres.length; k++) {
      var naPartida = sem(banco(temas[i], niveis[k]), usadas);
      if (!naPartida.length) continue;
      chave = temas[i] + niveis[k]; ja = vistas[chave] || []; t = temas[i];
      livres = sem(naPartida, ja);
      if (!livres.length) { ja = ja.slice(-1); livres = sem(naPartida, ja); if (!livres.length) livres = naPartida; }
    }
    p = livres[Math.floor(Math.random() * livres.length)];
    var alts = embaralha(p.slice(1));
    vistas[chave] = ja.concat(p[0]); gravar('vistas', vistas);
    return { tema: t, texto: p[0], alternativas: alts, certa: alts.indexOf(p[1]), resposta: null };
  }
  function novaPergunta() {
    var nivel = partida.perguntas.length + 1;
    partida.perguntas.push(sorteia(partida.roteiro[nivel - 1], nivel));
    partida.fase = 'pergunta';
    gravar('partida', partida);
  }
  function modo(m) { config.modo = m; gravar('config', config); }
  function telaPartida() { return partida.disputa ? 'disputa' : 'jogo'; }
  function comeca(idTema) {
    if (config.modo === 'disputa') { comecaDisputa(idTema); return; }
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

  // ---------- competição ----------
  // Todo mundo responde uma pergunta por rodada e ninguém é eliminado. A rodada N vale N x 10 pontos e a última vale o dobro.
  // Quem erra abre a chance de roubo, por metade dos pontos, para quem está mais atrás no placar.
  var NIVEIS_RODADA = { 5: [1, 3, 5, 7, 9], 10: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] };
  function comecaDisputa(idTema) {
    var js = config.jogadores, niveis = NIVEIS_RODADA[config.rodadas], fila = [];
    niveis.forEach(function (nivel, r) {
      // Quem começa muda a cada rodada.
      js.forEach(function (_, k) { fila.push({ j: (k + r) % js.length, rodada: r + 1, nivel: nivel, vale: (r + 1) * 10 * (r === niveis.length - 1 ? 2 : 1) }); });
    });
    partida = { disputa: true, jogadores: js.slice(), tema: idTema, rodadas: niveis.length, fila: fila, pontos: js.map(function () { return 0; }), perguntas: [], saco: [], desempates: 0, fase: 'pergunta' };
    novaVez();
    abrir('disputa');
  }
  function novaVez() {
    var t = partida.tema, v = partida.fila[partida.perguntas.length], ant = partida.perguntas[partida.perguntas.length - 1];
    if (t === SURPRESA.id) {
      if (!partida.saco.length) {
        partida.saco = embaralha(TEMAS.map(function (x) { return x.id; }));
        if (ant && partida.saco[8] === ant.tema) partida.saco.unshift(partida.saco.pop());
      }
      t = partida.saco.pop();
    }
    var q = sorteia(t, v.nivel);
    q.roubo = null; // quando existe: { j: quem tenta, resposta: null }
    partida.perguntas.push(q);
    partida.fase = 'pergunta';
    gravar('partida', partida);
  }
  function vezAtual() { return partida.fila[partida.perguntas.length - 1]; }
  // O último colocado tem a chance; no empate, quem joga logo depois de quem errou.
  function quemRouba(j) {
    var n = partida.jogadores.length, melhor = -1;
    for (var k = 1; k < n; k++) { var x = (j + k) % n; if (melhor < 0 || partida.pontos[x] < partida.pontos[melhor]) melhor = x; }
    return melhor;
  }
  function lideres() {
    var m = Math.max.apply(null, partida.pontos), l = [];
    partida.pontos.forEach(function (p, i) { if (p === m) l.push(i); });
    return l;
  }
  // Também grava na hora do clique.
  function respondeDisputa(i) {
    var q = partida.perguntas[partida.perguntas.length - 1], v = vezAtual(), certo = i === q.certa;
    if (partida.fase === 'roubo') { q.roubo.resposta = i; if (certo) partida.pontos[q.roubo.j] += v.vale / 2; }
    else {
      q.resposta = i;
      if (certo) partida.pontos[v.j] += v.vale;
      else if (!v.desempate) { q.roubo = { j: quemRouba(v.j), resposta: null }; partida.fase = 'roubo'; gravar('partida', partida); return certo; }
    }
    partida.fase = 'respondida';
    if (partida.perguntas.length === partida.fila.length) {
      var l = lideres();
      if (l.length > 1 && partida.desempates < 2) {
        partida.desempates++;
        l.forEach(function (j) { partida.fila.push({ j: j, rodada: partida.rodadas, nivel: 5 + partida.desempates, vale: 10, desempate: true }); });
      } else {
        partida.fase = 'fim';
        partida.jogadores.forEach(function (j, k) {
          var c = chaveDe(j), x = vitorias[c] || { jogador: j, titulos: 0, jogos: 0, recorde: 0 };
          x.jogos++; if (l.indexOf(k) >= 0 && partida.pontos[k]) x.titulos++;
          x.recorde = Math.max(x.recorde, partida.pontos[k]);
          vitorias[c] = x;
        });
        gravar('vitorias', vitorias);
      }
    }
    gravar('partida', partida);
    return certo;
  }
  function classificacao() {
    var l = partida.jogadores.map(function (j, i) {
      var c = 0, rb = 0;
      partida.perguntas.forEach(function (q, k) { if (partida.fila[k].j === i && q.resposta === q.certa) c++; if (q.roubo && q.roubo.j === i && q.roubo.resposta === q.certa) rb++; });
      return { jogador: j, pontos: partida.pontos[i], acertos: c, roubos: rb };
    }).sort(function (a, b) { return b.pontos - a.pontos; });
    l.forEach(function (x, i) { x.pos = i && l[i - 1].pontos === x.pontos ? l[i - 1].pos : i + 1; });
    return l;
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
        '<div class="fila">' + (c ? '<button class="bt forte" id="cont" data-foco>Continuar: ' + (partida.disputa ? 'rodada ' + vezAtual().rodada : 'nível ' + partida.perguntas.length) + '</button>' : '') +
        '<button class="bt ' + (c ? '' : 'forte" data-foco="') + '" id="nova">Nova partida</button><button class="bt" id="rec">Recordes</button><button class="bt" id="zera">Reiniciar tudo</button></div>' + TROCA + '</section>';
      ligaTroca();
      ao('#cont', function () { modo(partida.disputa ? 'disputa' : 'solo'); if (!partida.disputa) jogador = partida.jogador; abrir(telaPartida()); });
      ao('#nova', function () { abrir('quem'); });
      ao('#rec', function () { abrir('recordes'); });
      ao('#zera', confirmaReinicio);
      depois(function () { diz(fala('boasVindas'), 'ola'); }, 350);
      depois(function () { var r = el('.rei'); r.classList.remove('ola'); }, 4200);
    },

    quem: function () {
      var disputa = config.modo === 'disputa', js = config.jogadores;
      var visitas = disputa ? js.filter(function (j) { return !j.id; }) : [], total = FAMILIA.length + visitas.length;
      app.innerHTML = '<section class="tela"><h1 class="titulo">' + (disputa ? 'Quem entra na disputa?' : esc(fala('quemJoga'))) + '</h1><p class="sub" id="dica" aria-live="polite"></p>' +
        '<div class="fila modos"><button class="bt' + (disputa ? ' ligado' : '') + '" data-m="disputa">Competição</button><button class="bt' + (disputa ? '' : ' ligado') + '" data-m="solo">Sozinho</button></div>' +
        '<div class="pessoas' + (total === 7 ? ' sete' : total > 7 ? ' oito' : '') + '">' +
        FAMILIA.map(function (p) { return '<button class="pessoa' + (disputa ? '' : ' sim') + '" data-c="' + p.id + '" style="--cor:' + p.cor + '">' + boneco(p) + '<b>' + p.nome + '</b>' + (disputa ? '<span></span>' : '') + '</button>'; }).join('') +
        visitas.map(function (v) { return '<button class="pessoa" data-c="' + esc(chaveDe(v)) + '" style="--cor:#1d1420">' + corpo(v) + '<b>' + esc(v.nome) + '</b><span></span></button>'; }).join('') +
        '</div><form class="fila visita"><label for="nome">É visita?</label><input class="busca" id="nome" maxlength="12" autocomplete="off" placeholder="' + (disputa ? 'Nome' : 'Nome (opcional)') + '"><button class="bt" id="visita" type="submit">' + (disputa ? 'Adicionar' : 'Jogar como visita') + '</button>' +
        (disputa ? '' : '<button class="bt" id="volta" type="button">Voltar</button>') + '</form>' +
        (disputa ? '<div class="fila"><strong id="por">Rodadas</strong><button class="bt" data-r="5">5 (rápida)</button><button class="bt" data-r="10">10 (completa)</button><button class="bt" id="volta">Voltar</button><button class="bt forte" id="vai">Escolher tema</button></div>' : '') + '</section>';
      function indice(c) { for (var i = 0; i < js.length; i++) if (chaveDe(js[i]) === c) return i; return -1; }
      function pinta() {
        app.querySelectorAll('.pessoa').forEach(function (b) {
          var i = indice(b.dataset.c);
          b.classList.toggle('sim', i >= 0); b.setAttribute('aria-pressed', i >= 0);
          b.querySelector('span').textContent = i < 0 ? 'Fora' : 'Joga em ' + (i + 1) + 'º';
        });
        app.querySelectorAll('[data-r]').forEach(function (b) { b.classList.toggle('ligado', +b.dataset.r === config.rodadas); });
        el('#vai').disabled = js.length < 2;
        el('#dica').textContent = js.length < 2 ? (js.length ? 'Falta pelo menos mais uma pessoa!' : 'De 2 a 8 pessoas. Escolha na ordem em que vão jogar.') : js.length + ' pessoas, ' + js.length * config.rodadas + ' perguntas. Ninguém é eliminado, e quem erra pode ter a pergunta roubada!';
        gravar('config', config);
      }
      app.querySelectorAll('[data-m]').forEach(function (b) { b.onclick = function () { if (config.modo === b.dataset.m) return; modo(b.dataset.m); abrir('quem'); el('[data-m="' + config.modo + '"]').focus(); }; });
      ao('#volta', function () { abrir('inicio'); });
      if (!disputa) {
        el('#dica').textContent = 'Escolha quem vai responder.';
        app.querySelectorAll('.pessoa').forEach(function (b) {
          b.onclick = function () { escolhe({ id: b.dataset.c, nome: b.querySelector('b').textContent }); };
          if (jogador && jogador.id === b.dataset.c) b.setAttribute('data-foco', '');
        });
        el('.visita').onsubmit = function (e) { e.preventDefault(); escolhe({ id: '', nome: el('#nome').value.trim() }); };
        return;
      }
      function escolhe(j) { jogador = j; gravar('jogador', j); som('plim'); abrir('temas'); }
      app.querySelectorAll('.pessoa').forEach(function (b) {
        b.onclick = function () {
          var c = b.dataset.c, i = indice(c), p = pessoa({ id: c });
          if (i >= 0) js.splice(i, 1);
          else if (js.length < 8) { js.push({ id: p.id, nome: p.nome }); som('plim'); }
          if (!p) { gravar('config', config); abrir('quem'); return; } // visita que sai some da tela
          pinta();
        };
      });
      app.querySelectorAll('[data-r]').forEach(function (b) { b.onclick = function () { config.rodadas = +b.dataset.r; pinta(); }; });
      el('.visita').onsubmit = function (e) {
        e.preventDefault();
        var nome = el('#nome').value.trim();
        if (!nome) { el('#dica').textContent = 'Digite o nome da visita.'; el('#nome').focus(); return; }
        if (js.some(function (j) { return j.nome.toLowerCase() === nome.toLowerCase(); })) { el('#dica').textContent = 'Já tem ' + nome + ' na disputa. Use outro nome.'; return; }
        if (visitas.length >= 2 || js.length >= 8) { el('#dica').textContent = 'Cabem até 2 visitas por disputa.'; return; }
        js.push({ id: '', nome: nome }); som('plim'); gravar('config', config); abrir('quem');
      };
      ao('#vai', function () { abrir('temas'); });
      pinta();
      if (js.length > 1) el('#vai').setAttribute('data-foco', '');
    },

    temas: function () {
      var cheio = config.modo === 'disputa' && config.jogadores.length * config.rodadas > 40;
      app.innerHTML = '<section class="tela tela-temas"><h1 class="titulo">Escolha o tema</h1><p class="sub">' + (cheio ? 'Com tanta gente e 10 rodadas, só a SURPRESA tem perguntas para todos.' : esc(fala('temas'))) + '</p><div class="temas">' +
        TEMAS.concat(SURPRESA).map(function (t) {
          return '<button class="tema ' + t.id + '" data-t="' + t.id + '" style="--cor:' + t.cor + '"' + (t === SURPRESA ? ' data-foco' : cheio ? ' disabled' : '') + '><i>' + t.icone + '</i><b>' + t.nome + '</b>' + (t === SURPRESA ? '<span>Mistura todos os temas</span>' : t.id === 'ti' ? '<span>Tecnologia da Informação</span>' : '') + '</button>';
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
        cartao(q, 'Nível ' + n, NIVEIS[n - 1]) + '</div></section>';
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
          if (k === q.certa || k === q.resposta) carimba(b, k === q.certa);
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
        s.onclick = function () { if (partida.fase === 'fim') abrir('fim'); else { novaPergunta(); abrir('jogo'); } };
        mostraSeguir(s);
      }
    },

    disputa: function () {
      var v = vezAtual(), q = partida.perguntas[partida.perguntas.length - 1], t = tema(q.tema), n = partida.jogadores.length, pronto = false, abriu = Date.now();
      var dono = partida.jogadores[v.j], ultima = v.rodada === partida.rodadas, feitas = partida.perguntas.length - 1;
      app.innerHTML = '<section class="jogo disputa" style="--cor:' + t.cor + '"><aside>' + palco() + '<div class="balao" aria-live="polite"></div></aside>' +
        '<div class="quadro"><div class="topo"><span class="etiqueta">' + t.icone + ' ' + t.nome + '</span><span class="quem"></span>' +
        '<button class="bt" id="outra">Nova partida</button><button class="bt" id="sair">Sair</button></div>' +
        '<div class="placar-vivo n' + n + '">' + partida.jogadores.map(function (j) { return '<div class="ficha-j">' + rosto(j) + '<span>' + esc(j.nome) + '</span><b></b></div>'; }).join('') + '</div>' +
        '<div class="andamento" role="img" aria-label="Pergunta ' + (feitas + 1) + ' de ' + partida.fila.length + '"><div style="width:' + feitas * 100 / partida.fila.length + '%"></div></div>' +
        cartao(q, v.desempate ? 'Desempate!' : ultima ? 'Rodada final' : 'Rodada ' + v.rodada + ' de ' + partida.rodadas, 'vale ' + v.vale + ' pontos') + '</div></section>';
      var alts = [].slice.call(app.querySelectorAll('.alt'));
      alts.forEach(function (b, i) { b.onclick = function () { escolhe(i); }; });
      ao('#sair', function () { abrir('inicio'); });
      ao('#outra', function () {
        if (partida.fase === 'fim') { abrir('temas'); return; }
        pergunta('Começar outra disputa?', 'A disputa atual será perdida. As vitórias anteriores continuam guardadas.', [['Continuar jogando', null], ['Nova partida', function () { partida = null; gravar('partida', null); abrir('quem'); }]]);
      });
      function placar(vez, pontos) {
        app.querySelectorAll('.ficha-j').forEach(function (f, i) { f.classList.toggle('na-vez', i === vez); f.querySelector('b').textContent = (pontos || partida.pontos)[i]; });
        el('.quem').innerHTML = rosto(partida.jogadores[vez]) + esc(partida.jogadores[vez].nome);
      }

      if (partida.fase === 'pergunta') {
        placar(v.j);
        alts[0].setAttribute('data-foco', '');
        var primeiraDaRodada = !feitas || partida.fila[feitas - 1].rodada !== v.rodada || !partida.fila[feitas - 1].desempate !== !v.desempate;
        depois(function () {
          if (v.desempate) diz(fala('desempate', null, dono.nome), 'aponta');
          else if (!feitas) diz(fala('disputaComeco', null, dono.nome), 'aponta', 'Cada acerto vale ' + v.vale + ' pontos.');
          else if (primeiraDaRodada) diz(fala(ultima ? 'rodadaFinal' : 'rodada', null, dono.nome), 'aponta', ultima ? 'Vale o dobro: ' + v.vale + ' pontos!' : 'Agora cada acerto vale ' + v.vale + ' pontos.');
          else diz(fala('vez', null, dono.nome), 'aponta');
        }, 250);
        depois(function () { if (!pronto) el('.rei').classList.remove('aponta'); }, 3600);
      } else {
        // Página recarregada: volta para o roubo ou para o resultado.
        placar(q.roubo ? q.roubo.j : v.j);
        if (partida.fase === 'roubo') abreRoubo(true); else { alts.forEach(function (b) { b.disabled = true; }); resultado(true); }
      }

      function escolhe(i) {
        if (pronto || Date.now() - abriu < 500) return;
        pronto = true;
        var antes = partida.pontos.slice(), roubando = partida.fase === 'roubo';
        var certo = respondeDisputa(i);
        alts.forEach(function (b, k) { b.disabled = true; b.classList.toggle('marcada', k === i); b.classList.toggle('apagada', k !== i && !b.classList.contains('errada')); });
        el('.jogo').classList.add('suspense');
        placar(roubando ? q.roubo.j : v.j, antes);
        diz(fala('suspense'), 'tensao'); som('tambor');
        depois(function () {
          el('.jogo').classList.remove('suspense');
          if (!certo && !roubando && q.roubo) { som('trombone'); abreRoubo(false); } else resultado(false);
        }, 1500);
      }
      // A resposta certa ainda não aparece: só a errada é riscada.
      function abreRoubo(jaVisto) {
        var ladrao = partida.jogadores[q.roubo.j];
        alts.forEach(function (b, k) {
          var errada = k === q.resposta;
          b.classList.remove('marcada', 'apagada'); b.classList.toggle('errada', errada); b.disabled = errada;
          if (errada) carimba(b, false);
        });
        el('.jogo').classList.add('roubo');
        el('.cartao h2').innerHTML = 'Hora do roubo!<small>vale ' + v.vale / 2 + ' pontos</small>';
        placar(q.roubo.j);
        diz(fala('roubo', null, ladrao.nome), 'aponta', 'Quem responde agora é <b>' + esc(ladrao.nome) + '</b>.');
        abriu = Date.now() + (jaVisto ? 0 : 500); // tempo para passar o controle
        pronto = false;
        alts.filter(function (b) { return !b.disabled; })[0].focus({ preventScroll: true });
      }
      function resultado(jaVisto) {
        var roubou = q.roubo && q.roubo.resposta === q.certa, certo = q.resposta === q.certa, bom = certo || roubou, quem = partida.jogadores[q.roubo ? q.roubo.j : v.j];
        var dadas = [q.resposta].concat(q.roubo ? q.roubo.resposta : []);
        pronto = true;
        el('.jogo').classList.add(bom ? 'acertou' : 'errou');
        alts.forEach(function (b, k) {
          var usada = dadas.indexOf(k) >= 0;
          b.classList.remove('marcada'); b.classList.toggle('apagada', k !== q.certa && !usada);
          b.classList.toggle('certa', k === q.certa); b.classList.toggle('errada', usada && k !== q.certa);
          if (k === q.certa || usada) carimba(b, k === q.certa);
        });
        placar(q.roubo ? q.roubo.j : v.j);
        el('.andamento div').style.width = (feitas + 1) * 100 / partida.fila.length + '%';
        if (bom) {
          var f = app.querySelectorAll('.ficha-j')[q.roubo ? q.roubo.j : v.j];
          f.classList.add('ganhou'); f.insertAdjacentHTML('beforeend', '<em>+' + (roubou ? v.vale / 2 : v.vale) + '</em>');
          diz(fala(roubou ? 'roubou' : 'acerto', null, quem.nome), 'feliz', '+' + (roubou ? v.vale / 2 : v.vale) + ' pontos para <b>' + esc(quem.nome) + '</b>!');
        } else diz(fala(q.roubo ? 'ninguem' : 'erro', null, quem.nome), 'triste', 'A resposta certa é <b>' + LETRAS[q.certa] + ': ' + esc(q.alternativas[q.certa]) + '</b>.');
        if (!jaVisto) { som(bom ? 'certo' : 'trombone'); if (bom) festa(roubou ? ['💰', '⭐', '🎉'] : ['⭐', '🎉', '👏'], 25 + v.rodada * 4); }
        var s = el('#seg'), prox = partida.fila[partida.perguntas.length];
        s.textContent = partida.fase === 'fim' ? 'Ver o pódio' : (prox.desempate && !v.desempate ? 'Desempate! ' : '') + 'Agora é ' + partida.jogadores[prox.j].nome;
        s.onclick = function () { if (partida.fase === 'fim') abrir('podio'); else { novaVez(); abrir('disputa'); } };
        mostraSeguir(s);
      }
    },

    podio: function () {
      var c = classificacao(), campeoes = c.filter(function (x) { return x.pos === 1; }).map(function (x) { return x.jogador.nome; }), t = tema(partida.tema);
      var nomes = campeoes.length > 1 ? campeoes.slice(0, -1).join(', ') + ' e ' + campeoes[campeoes.length - 1] : campeoes[0];
      var ordem = [c[1], c[0], c[2]].filter(Boolean), dif = c[0].pontos - c[1].pontos;
      function conta(x) { return x.acertos + (x.acertos === 1 ? ' acerto' : ' acertos') + (x.roubos ? ', ' + x.roubos + (x.roubos === 1 ? ' roubo' : ' roubos') : ''); }
      app.innerHTML = '<section class="tela encerra final-disputa"><div class="lado">' + palco() + '<div class="balao" aria-live="polite"></div></div><div class="ficha">' +
        '<h1 class="titulo">' + esc(campeoes.length > 1 ? 'Empate: ' + nomes + '!' : nomes + ' venceu!') + '</h1><p class="jogados">' + t.icone + ' ' + t.nome + ', ' + partida.rodadas + ' rodadas' + (partida.desempates ? ' e desempate' : '') + '</p><div class="podio">' +
        ordem.map(function (x) { var p = pessoa(x.jogador); return '<div class="degrau l' + Math.min(x.pos, 3) + '">' + corpo(x.jogador) + '<div class="bloco" style="--cor:' + (p ? p.cor : '#1d1420') + '"><b>' + x.pos + 'º ' + esc(x.jogador.nome) + '</b><span>' + x.pontos + ' pontos</span><small>' + conta(x) + '</small></div></div>'; }).join('') + '</div>' +
        (c.length > 3 ? '<div class="resto-j">' + c.slice(3).map(function (x) { return '<span>' + x.pos + 'º ' + rosto(x.jogador) + esc(x.jogador.nome) + ' <b>' + x.pontos + '</b></span>'; }).join('') + '</div>' : '') +
        '<div class="fila"><button class="bt forte" id="rev" data-foco>Revanche</button><button class="bt" id="temas">Escolher tema</button><button class="bt" id="quem">Mudar jogadores</button><button class="bt" id="ini">Início</button></div></div></section>';
      depois(function () { diz(fala(campeoes.length > 1 ? 'empate' : dif <= 20 ? 'apertado' : 'vencedor', null, nomes), 'feliz'); }, 300);
      som('vitoria'); festa(['🏆', '⭐', '🎉'], 110);
      depois(function () { festa(['🎉', '🏆'], 70); }, 2200);
      ao('#rev', function () {
        // Na revanche, quem ficou em último começa.
        config.jogadores = partida.jogadores.slice(); config.rodadas = partida.rodadas;
        var u = partida.jogadores.indexOf(c[c.length - 1].jogador);
        config.jogadores = config.jogadores.slice(u).concat(config.jogadores.slice(0, u)); modo('disputa');
        comeca(partida.tema);
      });
      ao('#temas', function () { abrir('temas'); });
      ao('#quem', function () { abrir('quem'); });
      ao('#ini', function () { abrir('inicio'); });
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
      var v = Object.keys(vitorias).map(function (k) { return vitorias[k]; }).sort(function (a, b) { return b.titulos - a.titulos || a.jogos - b.jogos || b.recorde - a.recorde; });
      app.innerHTML = '<section class="tela"><h1 class="titulo">Recordes do Quiz</h1><div class="tabelas"><div class="tabela"><h2>Competição</h2>' + (v.slice(0, 7).map(function (x, i) {
        return '<div class="linha"><span class="pos">' + (i + 1) + 'º</span>' + rosto(x.jogador) + '<span class="nm">' + esc(x.jogador.nome) + '</span><span class="d"><b>' + x.titulos + (x.titulos === 1 ? ' vitória' : ' vitórias') + '</b> em ' + x.jogos + '<br>Recorde: ' + x.recorde + ' pontos</span></div>';
      }).join('') || '<p class="vazio">Nenhuma disputa ainda. Chame a família!</p>') + '</div><div class="tabela"><h2>Sozinho</h2>' + (recordes.slice(0, 7).map(function (r, i) {
        var t = tema(r.tema);
        return '<div class="linha"><span class="pos">' + (i + 1) + 'º</span>' + rosto(r.jogador) + '<span class="nm">' + esc(nomeDe(r.jogador)) + '</span><span class="d"><b>' + r.acertos + (r.acertos === 1 ? ' acerto' : ' acertos') + '</b><br>' + t.icone + ' ' + t.nome + '</span></div>';
      }).join('') || '<p class="vazio">Ninguém jogou ainda. Quem vai estrear?</p>') +
        '</div></div><div class="fila"><button class="bt forte" id="ini" data-foco>Início</button>' + (recordes.length || v.length ? '<button class="bt" id="zera">Reiniciar tudo</button>' : '') + '</div></section>';
      ao('#ini', function () { abrir('inicio'); });
      ao('#zera', confirmaReinicio);
    },
  };
  function cartao(q, titulo, sub) {
    return '<div class="cartao"><h2>' + titulo + '<small>' + sub + '</small></h2><p>' + esc(q.texto) + '</p></div>' +
      '<div class="respostas">' + q.alternativas.map(function (a, i) { return '<button class="alt" data-i="' + i + '"><i>' + LETRAS[i] + '</i><span>' + esc(a) + '</span></button>'; }).join('') + '</div>' +
      '<div class="fila passo"><button class="bt forte" id="seg" hidden></button></div>';
  }
  function carimba(b, certa) { if (!b.querySelector('em')) b.insertAdjacentHTML('beforeend', '<em>' + (certa ? '✔ Certa' : '✘ Errada') + '</em>'); }
  function mostraSeguir(s) {
    s.hidden = false;
    s.focus({ preventScroll: true });
    if (s.getBoundingClientRect().bottom > innerHeight) s.scrollIntoView({ block: 'end', behavior: 'smooth' });
  }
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
    pergunta('Reiniciar tudo?', 'Isso apaga a partida atual, as vitórias e todos os recordes do Quiz. O Karaokê não muda.', [['Cancelar', null], ['Sim, apagar tudo', function () {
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
  var VOLTAR = { quem: 'inicio', temas: 'quem', jogo: 'inicio', disputa: 'inicio', fim: 'inicio', podio: 'inicio', recordes: 'inicio' };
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
    if (i >= 0 && (telaAtual === 'jogo' || telaAtual === 'disputa') && !modal && !e.ctrlKey && !e.metaKey && !e.altKey) { var b = app.querySelectorAll('.alt')[i]; if (!b.disabled) b.click(); return; }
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
