/* Karaokê da Família: site estático. Tudo que precisa ser lembrado fica no localStorage do navegador. */
(function () {
  'use strict';

  var PESSOAS = [
    { id: 'carol', nome: 'Carol', cor: '#d92f6b' },
    { id: 'cassiano', nome: 'Cassiano', cor: '#1f63d6' },
    { id: 'nando', nome: 'Nando', cor: '#c94a00' },
    { id: 'joceli', nome: 'Joceli', cor: '#0b7f8c' },
    { id: 'be', nome: 'Be', cor: '#2b7d2f' },
    { id: 'maria', nome: 'Maria', cor: '#7b3fc4' },
  ];
  // Personagem secreto: W + A + D na tela "Quem vai cantar?" faz entrar e sair. Para trocar o nome, mude só aqui.
  var SECRETO = { id: 'lenda', nome: 'Reinaldo', cor: '#3b4a5a' };
  PESSOAS.concat(SECRETO).forEach(function (p) { p.membros = [p]; });
  // Casais: quando cantam juntos em dupla, ganham animação e bônus (a nota nunca passa de 100).
  var CASAIS = [['carol', 'cassiano'], ['be', 'maria'], ['nando', 'joceli']], BONUS_CASAL = 10;
  var app = document.getElementById('app');
  var catalogo = [], genero = 'Todas', busca = '', online = null, avisoBusca = '';
  var telaAtual = 'inicio', limpar = [];

  // ---------- memória ----------
  var memoria = {};
  function ler(chave, padrao) {
    try { var v = JSON.parse(localStorage.getItem('karaoke:' + chave)); return v === null ? padrao : v; }
    catch (e) { return chave in memoria ? memoria[chave] : padrao; }
  }
  function gravar(chave, valor) {
    memoria[chave] = valor;
    try { localStorage.setItem('karaoke:' + chave, JSON.stringify(valor)); } catch (e) { /* navegador sem armazenamento */ }
  }
  // Volta ao estado de fábrica: some com a competição, o ranking, os escolhidos e o personagem secreto.
  function reinicia() {
    try { Object.keys(localStorage).forEach(function (k) { if (k.indexOf('karaoke:') === 0) localStorage.removeItem(k); }); } catch (e) { /* navegador sem armazenamento */ }
    location.reload();
  }
  var jogo = ler('jogo', null);      // competição em andamento
  var ranking = ler('ranking', {});  // histórico por pessoa
  if (ler('segredo', false)) PESSOAS.push(SECRETO);
  var preparo = ler('preparo', { jogadores: [], rodadas: 2 });

  // ---------- utilidades ----------
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function norm(s) { return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/([a-z])\1+/g, '$1'); } // letras repetidas contam uma vez: "mila" acha "Milla"
  // Quem compete é uma pessoa ("carol") ou uma dupla ("carol+be").
  function pessoa(id) {
    var m = id.split('+').map(function (x) { return x === SECRETO.id ? SECRETO : PESSOAS.filter(function (p) { return p.id === x; })[0]; });
    return m.length === 1 ? m[0] : { id: id, membros: m, cor: m[0].cor, nome: m[0].nome + ' & ' + m[1].nome };
  }
  function ehDupla(p) { return p.membros.length > 1; }
  function ehCasal(p) {
    return ehDupla(p) && CASAIS.some(function (c) { return p.membros.every(function (x) { return c.indexOf(x.id) >= 0; }); });
  }
  function coracao(classe) {
    return '<svg class="coracao ' + (classe || '') + '" viewBox="0 0 100 92" aria-hidden="true"><path d="M50 85C18 62 7 46 7 29 7 14 18 6 29 6c10 0 17 6 21 14C54 12 61 6 71 6c11 0 22 8 22 23 0 17-11 33-43 56Z" fill="#f0372b" stroke="#1d1420" stroke-width="7" stroke-linejoin="round"/><path d="M22 30c0-6 4-9 8-10" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/></svg>';
  }
  function agora(p) { return (ehDupla(p) ? 'Agora são ' : 'Agora é ') + p.nome; }
  function img(p, classe) {
    var h = p.membros.map(function (x) { return '<img class="boneco ' + (classe || '') + '" src="img/' + x.id + '.png?v=6" alt="' + x.nome + '">'; }).join('');
    return ehDupla(p) && !classe ? '<div class="dupla' + (ehCasal(p) ? ' casal">' + h + coracao() : '">' + h) + '</div>' : h;
  }
  // Onde fica a boca em cada desenho (em pixels da imagem) e a cor da pele que cobre a boca original.
  var BOCAS = {
    carol: { w: 474, h: 688, x: 250, y: 366, px: 60, py: 29, rx: 39, ry: 30, desce: 2, pele: '#fcd0aa' },
    cassiano: { w: 420, h: 766, x: 210, y: 400, px: 62, py: 12, rx: 38, ry: 22, desce: 7, pele: '#facfba' },
    nando: { w: 436, h: 750, x: 217, y: 368, px: 70, py: 15, rx: 41, ry: 28, desce: 6, pele: '#f8b89b' },
    joceli: { w: 458, h: 708, x: 228, y: 373, px: 65, py: 30, rx: 42, ry: 31, desce: 2, pele: '#f4bb93' },
    be: { w: 418, h: 746, x: 209, y: 390, px: 62, py: 10, rx: 37, ry: 22, desce: 8, pele: '#f1ba91' },
    maria: { w: 414, h: 646, x: 195, y: 330, px: 46, py: 14, rx: 31, ry: 23, desce: 3, pele: '#f2c49a' },
  };
  BOCAS.lenda = { w: 404, h: 752, x: 202, y: 388, px: 68, py: 17, rx: 41, ry: 27, desce: 7, pele: '#eaa983' };
  function cantores(p) {
    return '<div class="cantores' + (ehDupla(p) ? ' par' : '') + (ehCasal(p) ? ' casal' : '') + '">' + p.membros.map(function (x) {
      var b = BOCAS[x.id];
      return '<div class="cantor"><img src="img/' + x.id + '.png?v=6" alt="' + x.nome + '"><svg viewBox="0 0 ' + b.w + ' ' + b.h + '" aria-hidden="true"><g transform="translate(' + b.x + ' ' + b.y + ')">' +
        '<rect x="' + -b.px + '" y="' + -b.py + '" width="' + b.px * 2 + '" height="' + b.py * 2 + '" rx="' + Math.min(b.py, 14) + '" fill="' + b.pele + '"/>' +
        '<g transform="translate(0 ' + b.desce + ')"><g class="boca"><ellipse rx="' + b.rx + '" ry="' + b.ry + '" fill="#5a1018" stroke="#1a1214" stroke-width="6"/>' +
        '<ellipse cy="' + b.ry * .5 + '" rx="' + b.rx * .6 + '" ry="' + b.ry * .36 + '" fill="#f0626c"/>' +
        '<path d="M' + -b.rx * .68 + ' ' + -b.ry * .55 + 'Q0 ' + -b.ry * 1.05 + ' ' + b.rx * .68 + ' ' + -b.ry * .55 + 'Q0 ' + -b.ry * .3 + ' ' + -b.rx * .68 + ' ' + -b.ry * .55 + 'Z" fill="#fff"/></g></g></g></svg></div>';
    }).join('') + (ehCasal(p) ? coracao('voa') + coracao('voa') + coracao('voa') : '') + '</div>';
  }
  function cara(p) { return p.membros.map(function (x) { return '<i class="cara" style="--cor:' + x.cor + ';background-image:url(img/' + x.id + '.png?v=6)"></i>'; }).join(''); }
  function sorteia(lista) { return lista[Math.floor(Math.random() * lista.length)]; }
  function depois(fn, ms) { var t = setTimeout(fn, ms); limpar.push(function () { clearTimeout(t); }); }
  function el(seletor) { return app.querySelector(seletor); }
  function ao(seletor, fn) { var e = el(seletor); if (e) e.onclick = fn; }

  function abrir(nome) {
    limpar.forEach(function (f) { f(); });
    limpar = []; pecas = [];
    telaAtual = nome;
    TELAS[nome]();
    window.scrollTo(0, 0);
    var foco = el('[data-foco]') || el('button');
    if (foco) foco.focus();
  }

  // ---------- competição ----------
  function vezDe(n) { return pessoa(jogo.jogadores[n % jogo.jogadores.length]); }
  function totalVezes() { return jogo.jogadores.length * jogo.rodadas; }
  function acabou() { return jogo.notas.length >= totalVezes(); }

  // Quem empata divide a mesma posição.
  function classificacao() {
    var l = jogo.jogadores.map(function (id) {
      var minhas = jogo.notas.filter(function (n) { return n.quem === id; });
      return { p: pessoa(id), pontos: minhas.reduce(function (a, n) { return a + n.nota; }, 0) };
    }).sort(function (a, b) { return b.pontos - a.pontos; });
    l.forEach(function (x, i) { x.pos = i && l[i - 1].pontos === x.pontos ? l[i - 1].pos : i + 1; });
    return l;
  }
  function linhas(lista) {
    return lista.map(function (x) {
      return '<div class="linha"><span class="pos">' + x.pos + 'º</span>' + cara(x.p) + '<span class="nm">' + x.p.nome + '</span><span class="pts">' + x.pontos + '</span></div>';
    }).join('');
  }

  function darNota() {
    var p = vezDe(jogo.notas.length), nota = Math.floor(Math.random() * 101);
    var bonus = ehCasal(p) ? Math.min(BONUS_CASAL, 100 - nota) : 0;
    nota += bonus;
    var grupo = nota < 20 ? 'pessimo' : nota < 50 ? 'ruim' : nota < 80 ? 'bom' : 'otimo';
    var frases = (ehDupla(p) ? window.FRASES_DUPLA : window.FRASES)[grupo];
    var usadas = jogo.notas.map(function (n) { return n.frase; });
    var novas = frases.filter(function (f) { return usadas.indexOf(f) < 0; });
    jogo.notas.push({ quem: p.id, nota: nota, bonus: bonus, musica: jogo.musica.titulo, frase: sorteia(novas.length ? novas : frases) });
    jogo.fase = 'nota';

    // Em dupla, a nota e a vitória contam no ranking de cada um.
    p.membros.forEach(function (x) {
      var r = ranking[x.id] || { titulos: 0, musicas: 0, soma: 0, melhor: -1, melhorMusica: '' };
      r.musicas++; r.soma += nota;
      if (nota > r.melhor) { r.melhor = nota; r.melhorMusica = jogo.musica.titulo; }
      ranking[x.id] = r;
    });
    if (acabou() && jogo.jogadores.length > 1) {
      classificacao().forEach(function (x) { if (x.pos === 1) x.p.membros.forEach(function (m) { ranking[m.id].titulos++; }); });
    }
    gravar('ranking', ranking);
    gravar('jogo', jogo);
    abrir('nota');
  }

  // ---------- telas ----------
  function tira(i) {
    if (!preparo.duplas) { preparo.jogadores.splice(i, 1); return; }
    preparo.jogadores[i] = null;
    var ini = i - i % 2;
    if (!preparo.jogadores[ini] && !preparo.jogadores[ini + 1]) preparo.jogadores.splice(ini, 2);
  }

  var TELAS = {
    inicio: function () {
      var continua = jogo && jogo.fase !== 'fim';
      app.innerHTML = '<section class="tela inicio"><div class="letreiro"><h1>Karaokê <small>da Família</small></h1></div>' +
        '<div class="turma' + (PESSOAS.length > 6 ? ' sete' : '') + '">' + PESSOAS.map(function (p) { return img(p); }).join('') + '</div>' +
        '<div class="fila">' + (continua ? '<button class="bt forte" id="cont" data-foco>Continuar competição</button>' : '') +
        '<button class="bt ' + (continua ? '' : 'forte') + '" id="nova">Nova competição</button><button class="bt" id="rank">Ranking da família</button><button class="bt" id="reiniciar">Reiniciar tudo</button></div><button class="bt troca" id="quiz">❓ Quiz</button></section>';
      if (!continua) el('#nova').setAttribute('data-foco', '');
      ao('#cont', function () { abrir(jogo.fase === 'nota' ? 'nota' : 'musica'); });
      // Toda competição nova começa em Individual, com as mesmas pessoas da última vez.
      ao('#nova', function () { preparo.duplas = false; preparo.jogadores = preparo.jogadores.filter(Boolean); abrir('preparo'); });
      var certeza = false;
      ao('#reiniciar', function () {
        var b = this;
        if (certeza) { reinicia(); return; }
        certeza = true; b.textContent = 'Apagar tudo mesmo?';
        depois(function () { certeza = false; b.textContent = 'Reiniciar tudo'; }, 5000);
      });
      ao('#rank', function () { abrir('ranking'); });
      ao('#quiz', function () { location.href = 'quiz/'; });
    },

    preparo: function () {
      app.innerHTML = '<section class="tela"><h1 class="titulo">Quem vai cantar?</h1><p class="sub" id="dica" aria-live="polite"></p>' +
        '<div class="fila modos"><button class="bt" data-m="">Individual</button><button class="bt" data-m="1">Duplas</button></div><div class="fila modos sorteio"><button class="bt" id="sortear">Sortear duplas</button></div><div class="pessoas' + (PESSOAS.length > 6 ? ' sete' : '') + '">' +
        PESSOAS.map(function (p) { return '<button class="pessoa" data-id="' + p.id + '" style="--cor:' + p.cor + '">' + img(p) + '<b>' + p.nome + '</b><span></span></button>'; }).join('') +
        '</div><div class="fila"><strong id="por"></strong>' + [1, 2, 3, 5].map(function (n) { return '<button class="bt" data-r="' + n + '">' + n + '</button>'; }).join('') +
        '<button class="bt" id="volta">Voltar</button><button class="bt forte" id="vai">Começar!</button></div></section>';
      // Nas duplas, quem sai deixa a vaga aberta (null) para não desmanchar os outros pares.
      function sozinho() {
        if (!preparo.duplas) return null;
        for (var i = 0; i < preparo.jogadores.length; i += 2) {
          var a = preparo.jogadores[i], b = preparo.jogadores[i + 1];
          if (!a !== !b) return a || b;
        }
        return null;
      }
      function cheios() { return preparo.jogadores.filter(Boolean); }
      function poe(id) {
        var vaga = preparo.jogadores.indexOf(null);
        if (vaga >= 0) preparo.jogadores[vaga] = id; else preparo.jogadores.push(id);
        som('plim');
      }
      function parDe(i) {
        var a = preparo.jogadores[i - i % 2], b = preparo.jogadores[i - i % 2 + 1];
        return preparo.duplas && a && b ? pessoa(a + '+' + b) : null;
      }
      function casais() {
        return preparo.jogadores.map(function (_, i) { return i % 2 ? null : parDe(i); }).filter(function (d) { return d && ehCasal(d); });
      }
      function comemora() { var c = casais(); if (c.length) apresentaCasais(c); }
      function pinta() {
        app.querySelectorAll('.pessoa').forEach(function (b) {
          var i = preparo.jogadores.indexOf(b.dataset.id);
          var par = preparo.jogadores[i - i % 2] || preparo.jogadores[i];
          b.style.setProperty('--cor', pessoa(preparo.duplas && i >= 0 ? par : b.dataset.id).cor);
          b.classList.toggle('sim', i >= 0);
          b.setAttribute('aria-pressed', i >= 0);
          var d = i >= 0 && parDe(i), casal = !!d && ehCasal(d), c = b.querySelector('.coracao');
          if (casal && !c) b.insertAdjacentHTML('beforeend', coracao()); else if (!casal && c) c.remove();
          b.querySelector('span').textContent = i < 0 ? 'Fora' : preparo.duplas ? 'Dupla ' + (Math.floor(i / 2) + 1) : 'Canta em ' + (i + 1) + 'º';
        });
        app.querySelectorAll('[data-r]').forEach(function (b) { b.classList.toggle('ligado', +b.dataset.r === preparo.rodadas); });
        app.querySelectorAll('[data-m]').forEach(function (b) { b.classList.toggle('ligado', !!b.dataset.m === !!preparo.duplas); });
        el('#sortear').style.visibility = preparo.duplas ? 'visible' : 'hidden';
        el('#por').textContent = preparo.duplas ? 'Músicas por dupla' : 'Músicas por pessoa';
        var so = sozinho();
        el('#vai').disabled = !preparo.jogadores.length || !!so;
        el('#dica').textContent = preparo.duplas ? (so ? 'Escolha quem vai cantar com ' + pessoa(so).nome + '.' : preparo.jogadores.length === 2 ? 'Forme mais uma dupla para virar competição!' : casais().length ? 'Casal na disputa: +' + BONUS_CASAL + ' pontos em cada música!' : 'Escolha de dois em dois: cada par vira uma dupla. Casal ganha bônus!') : preparo.jogadores.length === 1 ? 'Chame mais alguém para virar competição!' : 'Escolha os participantes na ordem em que vão cantar.';
        gravar('preparo', preparo);
      }
      app.querySelectorAll('.pessoa').forEach(function (b) {
        b.onclick = function () {
          var i = preparo.jogadores.indexOf(b.dataset.id);
          if (i >= 0) tira(i); else poe(b.dataset.id);
          pinta();
          var d = i < 0 && parDe(preparo.jogadores.indexOf(b.dataset.id));
          if (d && ehCasal(d)) apresentaCasais([d]);
        };
      });
      app.querySelectorAll('[data-r]').forEach(function (b) { b.onclick = function () { preparo.rodadas = +b.dataset.r; pinta(); }; });
      app.querySelectorAll('[data-m]').forEach(function (b) { b.onclick = function () { preparo.duplas = !!b.dataset.m; preparo.jogadores = cheios(); pinta(); comemora(); }; });
      ao('#sortear', function () {
        var l = cheios();
        if (l.length < 4) l = PESSOAS.map(function (p) { return p.id; });
        for (var i = l.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = l[i]; l[i] = l[j]; l[j] = t; }
        if (l.length % 2 && l.length === PESSOAS.length) l.pop(); // todos escolhidos e número ímpar: um descansa
        preparo.jogadores = l; som('plim'); pinta(); comemora();
      });
      ao('#volta', function () { abrir('inicio'); });
      ao('#vai', function () {
        var times = cheios();
        if (preparo.duplas) times = times.filter(function (_, i) { return i % 2 === 0; }).map(function (a, i) { return a + '+' + preparo.jogadores[i * 2 + 1]; });
        jogo = { jogadores: times, rodadas: preparo.rodadas, notas: [], fase: 'musica', musica: null };
        gravar('jogo', jogo);
        abrir('musica');
      });
      pinta();
    },

    musica: function () {
      var p = vezDe(jogo.notas.length), rodada = Math.floor(jogo.notas.length / jogo.jogadores.length) + 1;
      jogo.fase = 'musica'; gravar('jogo', jogo);
      busca = ''; online = null; avisoBusca = '';
      var generos = ['Todas'];
      catalogo.forEach(function (m) { if (generos.indexOf(m.genero) < 0) generos.push(m.genero); });
      app.innerHTML = '<section class="tela escolha"><aside class="vez" style="--cor:' + p.cor + '"><div class="display">' + agora(p) + '!</div>' + img(p) +
        '<p>Rodada ' + rodada + ' de ' + jogo.rodadas + (ehCasal(p) ? '<br>Bônus de casal: +' + BONUS_CASAL : '') + '</p><button class="bt" id="sair">Sair</button></aside>' +
        '<div class="acervo"><div class="topo"><input class="busca" type="search" placeholder="Buscar música ou artista" aria-label="Buscar música ou artista">' +
        (window.CHAVE_YOUTUBE ? '<button class="bt" id="yt" style="margin-right:1.2rem">Buscar no YouTube</button>' : '') +
        '<button class="bt" id="pdf" title="Baixar a lista de músicas em PDF">Lista em PDF</button><button class="bt forte" id="sorte" data-foco>Me surpreenda</button></div><div class="chips">' +
        generos.map(function (g) { return '<button class="chip" data-g="' + esc(g) + '">' + esc(g) + '</button>'; }).join('') + '</div><div class="lista"></div></div></section>';

      function visiveis() {
        if (online) return online;
        var q = norm(busca).split(/[\s,]+/).filter(Boolean);
        return catalogo.filter(function (m) {
          var nome = norm(m.titulo + ' ' + m.artista);
          return q.length ? q.every(function (x) { return nome.indexOf(x) >= 0; }) : genero === 'Todas' || m.genero === genero;
        });
      }
      function lista() {
        var v = visiveis(), cantadas = jogo.notas.map(function (n) { return n.musica; });
        app.querySelectorAll('.chip').forEach(function (c) { c.classList.toggle('ligado', !busca && !online && c.dataset.g === genero); });
        el('.lista').innerHTML = v.map(function (m, i) {
          return '<button class="musica" data-i="' + i + '"><b>' + esc(m.titulo) + '</b><span>' + esc(m.artista) + '</span>' + (cantadas.indexOf(m.titulo) >= 0 ? '<em>Já cantaram hoje</em>' : '') + '</button>';
        }).join('') || '<p class="vazio">' + (avisoBusca || (catalogo.length ? 'Não achei essa. Tente outro nome ou escolha um estilo acima.' : 'As músicas não carregaram. Confira a internet e recarregue a página.')) + '</p>';
        app.querySelectorAll('.musica').forEach(function (b) { b.onclick = function () { cantar(v[+b.dataset.i]); }; });
        el('.lista').scrollTop = 0;
      }
      function cantar(m) { jogo.musica = m; jogo.versao = 0; gravar('jogo', jogo); abrir('palco'); }

      el('.busca').oninput = function () { busca = this.value; online = null; avisoBusca = ''; lista(); };
      app.querySelectorAll('.chip').forEach(function (c) { c.onclick = function () { genero = c.dataset.g; busca = ''; online = null; avisoBusca = ''; el('.busca').value = ''; lista(); }; });
      ao('#sair', function () { abrir('inicio'); });
      ao('#sorte', function () { var v = visiveis(); if (!v.length) v = catalogo; if (v.length) cantar(sorteia(v)); });
      ao('#pdf', function () {
        var b = this, a = document.createElement('a');
        a.href = 'musicas-karaoke.pdf'; a.download = 'musicas-karaoke.pdf';
        document.body.appendChild(a); a.click(); document.body.removeChild(a);
        b.textContent = 'Baixando...';
        depois(function () { b.textContent = 'Lista em PDF'; }, 2500);
      });
      ao('#yt', function () {
        if (!busca.trim()) return el('.busca').focus();
        online = []; avisoBusca = 'Buscando no YouTube...'; lista();
        var pedido = busca;
        fetch('https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&videoEmbeddable=true&maxResults=18&q=' +
          encodeURIComponent(busca + ' karaoke') + '&key=' + encodeURIComponent(window.CHAVE_YOUTUBE))
          .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
          .then(function (d) {
            if (telaAtual !== 'musica' || pedido !== busca) return;
            var t = document.createElement('textarea');
            online = d.items.map(function (x) { t.innerHTML = x.snippet.title; return { titulo: t.value, artista: x.snippet.channelTitle, videos: [x.id.videoId] }; });
            avisoBusca = 'O YouTube não achou nada com esse nome.'; lista();
          })
          .catch(function () { if (telaAtual !== 'musica' || pedido !== busca) return; online = []; avisoBusca = 'A busca do YouTube falhou. Confira a chave ou o limite diário.'; lista(); });
      });
      lista();
    },

    palco: function () {
      var p = vezDe(jogo.notas.length), m = jogo.musica, player = null, tocou = false, fim = false, falhas = 0, espera;
      app.innerHTML = '<section class="palco"><div class="tv"><div class="video"><div id="player"></div></div></div>' + cantores(p) +
        '<div class="barra"><div class="info"><b>' + p.nome + '</b><span>' + esc(m.titulo) + '</span><span id="st">Carregando...</span></div>' +
        '<button class="bt" id="pausa">Pausar</button><button class="bt" id="zero">Recomeçar</button>' +
        (m.videos.length > 1 ? '<button class="bt" id="outra">Outra versão</button>' : '') +
        '<button class="bt" id="troca">Trocar música</button><button class="bt forte" id="fim" data-foco>Terminei!</button></div></section>';
      function st(t) { var e = el('#st'); if (e) e.textContent = t; }
      function medir() {
        var tv = el('.tv'), v = el('.video'); if (!tv) return;
        var livre = tv.clientWidth - parseFloat(getComputedStyle(tv).paddingLeft);
        var larg = Math.min(livre, tv.clientHeight * 16 / 9);
        v.style.width = larg + 'px'; v.style.height = larg * 9 / 16 + 'px';
      }
      medir(); window.addEventListener('resize', medir);
      function vigia() {
        clearTimeout(espera); tocou = false; st('Carregando...');
        espera = setTimeout(function () { if (!tocou) st('Se for anúncio, a música já vem. Se travou, aperte "Tocar".'); }, 7000);
      }
      function proxima() {
        jogo.versao = (jogo.versao + 1) % m.videos.length; gravar('jogo', jogo);
        vigia(); player.loadVideoById(m.videos[jogo.versao]);
      }
      function termina() { if (!fim) { fim = true; darNota(); } }
      // O vídeo não pode "roubar" o controle remoto.
      function devolveFoco() { setTimeout(function () { if (telaAtual === 'palco' && document.activeElement && document.activeElement.tagName === 'IFRAME') el('#fim').focus(); }, 300); }
      window.addEventListener('blur', devolveFoco);
      limpar.push(function () {
        fim = true; clearTimeout(espera);
        window.removeEventListener('resize', medir); window.removeEventListener('blur', devolveFoco);
        if (player && player.destroy) try { player.destroy(); } catch (e) { /* já removido */ }
      });

      vigia();
      carregaYouTube(function () {
        if (fim) return;
        player = new window.YT.Player('player', {
          width: '100%', height: '100%', videoId: m.videos[jogo.versao],
          // cc_load_policy liga a legenda nas músicas cujo vídeo não traz a letra.
          playerVars: Object.assign({ autoplay: 1, rel: 0, playsinline: 1, iv_load_policy: 3, hl: 'pt', origin: location.origin }, m.legenda ? { cc_load_policy: 1, cc_lang_pref: 'pt' } : {}),
          events: {
            onReady: function (e) { if (!fim) e.target.playVideo(); },
            onStateChange: function (e) {
              if (fim) return;
              if (e.data === 1) { tocou = true; falhas = 0; st('Solta a voz!'); }
              if (e.data === 2) st('Pausado');
              el('.cantores').classList.toggle('cantando', e.data === 1);
              el('#pausa').textContent = e.data === 1 || e.data === 3 ? 'Pausar' : 'Tocar';
              if (e.data === 0) termina();
            },
            onError: function () {
              if (fim) return;
              falhas++;
              if (falhas < m.videos.length) { proxima(); st('Essa versão não abriu. Tentando outra...'); }
              else { clearTimeout(espera); st('Esse karaokê não abriu. Troque a música.'); el('#troca').focus(); }
            },
          },
        });
      }, function () { clearTimeout(espera); st('Sem conexão com o YouTube.'); });

      function pronto() { return player && player.getPlayerState; }
      ao('#pausa', function () { if (pronto()) { if (player.getPlayerState() === 1) player.pauseVideo(); else player.playVideo(); } });
      ao('#zero', function () { if (pronto()) { player.seekTo(0, true); player.playVideo(); } });
      ao('#outra', function () { if (pronto()) { falhas = 0; proxima(); } });
      ao('#troca', function () { abrir('musica'); });
      ao('#fim', termina);
    },

    nota: function () {
      var n = jogo.notas[jogo.notas.length - 1], p = pessoa(n.quem), ultimo = acabou();
      app.innerHTML = '<section class="tela nota"><div class="show">' + img(p) + '<div class="placar"><div class="numero">0</div><div class="frase" aria-live="polite">Os jurados estão decidindo...</div>' +
        '<button class="bt forte" id="seg" disabled>...</button></div></div><div class="tabela"><h2>Placar</h2><div id="tab"></div></div></section>';
      var numero = el('.numero'), inicio = Date.now(), dura = 2600;
      // Enquanto o suspense rola, o placar ainda não entrega a nota nova.
      var ultima = jogo.notas.pop(); el('#tab').innerHTML = linhas(classificacao()); jogo.notas.push(ultima);
      som('tambor');
      var giro = setInterval(function () {
        if (Date.now() - inicio < dura) { numero.textContent = Math.floor(Math.random() * 101); return; }
        clearInterval(giro);
        if (!n.bonus) { revela(); return; }
        // Casal: primeiro a nota dos jurados, depois o bônus entra ponto a ponto.
        var antes = n.nota - n.bonus;
        numero.textContent = antes;
        el('.frase').textContent = 'Esperem! Tem bônus de casal...';
        depois(function () {
          numero.insertAdjacentHTML('afterend', '<div class="bonus">' + coracao() + '<b>+' + n.bonus + '</b></div>');
          som('amor'); festa(AMOR, 60);
          for (var k = 1; k <= n.bonus; k++) (function (k) { depois(function () { numero.textContent = antes + k; }, 500 + k * 90); })(k);
          depois(revela, 1100 + n.bonus * 90);
        }, 1100);
      }, 70);
      function revela() {
        var bom = n.nota >= 50;
        numero.textContent = n.nota;
        el('.show').classList.add(bom ? 'feliz' : 'triste');
        el('.frase').textContent = n.frase.replace(/\{nome\}/g, p.nome);
        el('#tab').innerHTML = linhas(classificacao());
        som(bom ? 'vitoria' : 'trombone');
        festa(bom ? ['🎉', '⭐', '🎵', '👏'] : ['🍅', '🙉', '🥚'], n.nota >= 80 ? 90 : 40);
        var b = el('#seg');
        b.disabled = false;
        b.textContent = ultimo ? 'Ver resultado final' : agora(vezDe(jogo.notas.length));
        b.focus();
      }
      limpar.push(function () { clearInterval(giro); });
      ao('#seg', function () { abrir(ultimo ? 'fim' : 'musica'); });
    },

    fim: function () {
      jogo.fase = 'fim'; gravar('jogo', jogo);
      var c = classificacao(), campeoes = c.filter(function (x) { return x.pos === 1; }).map(function (x) { return x.p.nome; });
      var titulo = c.length === 1 ? 'Fim de show, ' + c[0].p.nome + '!' : campeoes.length > 1 ? 'Empate: ' + campeoes.slice(0, -1).join(', ') + ' e ' + campeoes[campeoes.length - 1] + '!' : campeoes[0] + (ehDupla(c[0].p) ? ' venceram!' : ' venceu!');
      var ordem = [c[1], c[0], c[2]].filter(Boolean);
      app.innerHTML = '<section class="tela" style="height:100vh"><h1 class="titulo">' + titulo + '</h1><div class="podio">' +
        ordem.map(function (x) {
          return '<div class="degrau l' + Math.min(x.pos, 3) + '">' + img(x.p) + '<div class="bloco" style="--cor:' + x.p.cor + '"><b>' + x.pos + 'º ' + x.p.nome + '</b><span>' + x.pontos + ' pontos</span></div></div>';
        }).join('') + (c.length > 3 ? '<div class="tabela resto">' + linhas(c.slice(3)) + '</div>' : '') +
        '</div><div class="fila rodape"><button class="bt forte" id="rev" data-foco>Revanche</button><button class="bt" id="rank">Ranking da família</button><button class="bt" id="ini">Início</button></div></section>';
      som('vitoria'); festa(['🎉', '🏆', '⭐', '🎤'], 120);
      depois(function () { festa(['🎉', '🏆', '⭐'], 80); }, 2200);
      ao('#rev', function () {
        jogo = { jogadores: jogo.jogadores, rodadas: jogo.rodadas, notas: [], fase: 'musica', musica: null };
        gravar('jogo', jogo); abrir('musica');
      });
      ao('#rank', function () { abrir('ranking'); });
      ao('#ini', function () { abrir('inicio'); });
    },

    ranking: function () {
      var l = PESSOAS.filter(function (p) { return ranking[p.id]; }).map(function (p) { var r = ranking[p.id]; return { p: p, r: r, media: Math.round(r.soma / r.musicas) }; })
        .sort(function (a, b) { return b.r.titulos - a.r.titulos || b.media - a.media; });
      app.innerHTML = '<section class="tela"><h1 class="titulo">Ranking da família</h1><div class="tabela historico">' + (l.map(function (x, i) {
        return '<div class="linha"><span class="pos">' + (i + 1) + 'º</span>' + cara(x.p) + x.p.nome + '<span class="d"><b>' + x.r.titulos + (x.r.titulos === 1 ? ' vitória' : ' vitórias') + '</b>, média ' + x.media +
          ' em ' + x.r.musicas + (x.r.musicas === 1 ? ' música' : ' músicas') + '<br>Melhor nota: ' + x.r.melhor + ' com ' + esc(x.r.melhorMusica) + '</span></div>';
      }).join('') || '<p class="vazio">Ninguém cantou ainda. Façam a primeira competição!</p>') +
        '</div><div class="fila"><button class="bt forte" id="ini" data-foco>Início</button>' + (l.length ? '<button class="bt" id="zerar">Zerar ranking</button>' : '') + '</div></section>';
      ao('#ini', function () { abrir('inicio'); });
      var certeza = false;
      ao('#zerar', function () {
        if (!certeza) { certeza = true; this.textContent = 'Apagar tudo mesmo?'; return; }
        ranking = {}; gravar('ranking', ranking); abrir('ranking');
      });
    },
  };

  // ---------- YouTube ----------
  function carregaYouTube(ok, erro) {
    if (window.YT && window.YT.Player) return ok();
    window.onYouTubeIframeAPIReady = ok;
    var velho = document.getElementById('yt-api'); if (velho) velho.remove();
    var s = document.createElement('script');
    s.id = 'yt-api'; s.src = 'https://www.youtube.com/iframe_api'; s.onerror = erro;
    document.head.appendChild(s);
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
      if (qual === 'amor') [523, 659, 784, 988, 1175, 1568].forEach(function (f, k) { nota(f, k * .11, .5, 'sine', .16); });
      if (qual === 'tambor') for (var i = 0; i < 42; i++) nota(110, i * .06, .06, 'triangle', .08 + i * .006, 60);
      if (qual === 'vitoria') [523, 659, 784, 1047, 784, 1047].forEach(function (f, k) { nota(f, k * .13, k === 5 ? .8 : .2, 'square', .1); });
      if (qual === 'trombone') [311, 294, 277, 262].forEach(function (f, k) { nota(f, k * .38, k === 3 ? 1.1 : .36, 'sawtooth', .12, k === 3 ? 220 : f - 6); });
    } catch (e) { /* TV sem áudio web: segue sem efeitos */ }
  }

  // ---------- chuva de emojis ----------
  var tela = document.getElementById('festa'), pincel = tela.getContext('2d'), pecas = [], rodando = false, AMOR = ['❤️', '💕', '💖'];
  function festa(simbolos, qtd) {
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    tela.width = innerWidth; tela.height = innerHeight;
    for (var i = 0; i < qtd; i++) pecas.push({ s: sorteia(simbolos), x: Math.random() * tela.width, y: -Math.random() * tela.height * .8 - 40, v: tela.height * (.004 + Math.random() * .006), g: Math.random() * 6, t: tela.width * (.018 + Math.random() * .02) });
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

  // ---------- personagem secreto ----------
  var liberando = null, teclas = {};
  function libera() {
    if (PESSOAS.indexOf(SECRETO) >= 0) { despede(); return; }
    var capa = document.createElement('div');
    capa.className = 'segredo';
    capa.setAttribute('role', 'status');
    capa.innerHTML = '<div class="holofote"></div><p class="chamada">Personagem secreto...</p><div class="vulto"><img src="img/' + SECRETO.id + '.png?v=6" alt=""></div>' +
      '<div class="faixa"><b>' + SECRETO.nome + '</b><span>entrou para o karaokê!</span></div><div class="clarao"></div>';
    document.body.appendChild(capa);
    var fecha = setTimeout(sai, 6600);
    liberando = { sai: sai, revelado: false };
    som('tambor');
    var revela = setTimeout(function () {
      liberando.revelado = true;
      capa.classList.add('revelado');
      tela.style.zIndex = 31;
      som('vitoria'); festa(['🎉', '⭐', '🎤', '✨'], 110);
    }, 2600);
    PESSOAS.push(SECRETO); gravar('segredo', true);
    function sai() {
      clearTimeout(fecha); clearTimeout(revela);
      liberando = null; tela.style.zIndex = '';
      capa.remove();
      abrir('preparo');
      var carta = el('[data-id="' + SECRETO.id + '"]');
      carta.classList.add('estreia'); carta.focus();
    }
    capa.onclick = function () { if (liberando && liberando.revelado) sai(); };
  }
  // Os dois entram correndo, se encontram e o coração estoura. OK, Voltar ou clique pulam.
  function apresentaCasais(lista) {
    var capa = document.createElement('div');
    capa.className = 'segredo revelado amor';
    capa.setAttribute('role', 'status');
    capa.innerHTML = '<div class="holofote"></div><div class="encontro' + (lista.length > 1 ? ' varios' : '') + '">' + lista.map(function (p) {
      return '<section>' + p.membros.map(function (x) { return '<div><img src="img/' + x.id + '.png?v=6" alt=""></div>'; }).join('') + coracao() + '</section>';
    }).join('') + '</div>' +
      '<div class="faixa"><b>' + (lista.length > 1 ? lista.length + ' casais!' : lista[0].nome) + '</b><span>' + (lista.length > 1 ? 'Cada um' : 'Casal') + ' ganha +' + BONUS_CASAL + ' por música!</span></div>';
    document.body.appendChild(capa);
    var chuva = setTimeout(function () { tela.style.zIndex = 31; som('amor'); festa(AMOR, 80); }, 800);
    var fecha = setTimeout(sai, 4200);
    liberando = { sai: sai, revelado: true };
    function sai() {
      clearTimeout(chuva); clearTimeout(fecha);
      liberando = null; pecas = []; tela.style.zIndex = '';
      capa.remove();
    }
    capa.onclick = sai;
  }
  // Sai da seleção; as notas dele no ranking ficam guardadas para quando voltar.
  function despede() {
    var carta = el('[data-id="' + SECRETO.id + '"]');
    liberando = { sai: function () {}, revelado: false };
    carta.classList.add('despedida'); app.style.pointerEvents = 'none';
    som('trombone');
    setTimeout(function () {
      liberando = null; app.style.pointerEvents = '';
      PESSOAS.splice(PESSOAS.indexOf(SECRETO), 1); gravar('segredo', false);
      var i = preparo.jogadores.indexOf(SECRETO.id);
      if (i >= 0) tira(i);
      abrir('preparo');
      el('#dica').textContent = SECRETO.nome + ' saiu de fininho...';
    }, 1500);
  }
  document.addEventListener('keyup', function (e) { delete teclas[e.keyCode]; });
  window.addEventListener('blur', function () { teclas = {}; });

  // ---------- controle remoto ----------
  var DIR = { 37: [-1, 0], 38: [0, -1], 39: [1, 0], 40: [0, 1] };
  document.addEventListener('keydown', function (e) {
    teclas[e.keyCode] = true;
    if (liberando) {
      e.preventDefault();
      if (liberando.revelado && !e.repeat && (e.keyCode === 13 || e.keyCode === 27 || e.keyCode === 32)) liberando.sai();
      return;
    }
    if (telaAtual === 'preparo' && teclas[87] && teclas[65] && teclas[68]) { teclas = {}; libera(); return; }
    var a = document.activeElement, digitando = a && a.tagName === 'INPUT';
    // Voltar: Samsung 10009, LG 461, teclado Esc/Backspace
    if (e.keyCode === 10009 || e.keyCode === 461 || e.keyCode === 27 || (e.keyCode === 8 && !digitando)) {
      e.preventDefault();
      if (telaAtual === 'palco') abrir('musica'); else if (telaAtual !== 'nota' && telaAtual !== 'inicio') abrir('inicio');
      return;
    }
    var d = DIR[e.keyCode];
    if (!d || (digitando && d[0] && a.value)) return;
    e.preventDefault();
    var todos = [].slice.call(app.querySelectorAll('button:not([disabled]), input'));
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
    if (melhor) { melhor.focus({ preventScroll: true }); melhor.scrollIntoView({ block: melhor.classList.contains('musica') ? 'center' : 'nearest' }); }
  });

  // ---------- partida ----------
  function escala() { document.documentElement.style.fontSize = Math.max(innerWidth <= 800 ? 11 : 7, Math.min(innerWidth / 100, innerHeight / 56.25)) + 'px'; }
  escala(); window.addEventListener('resize', escala);
  fetch('catalogo.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (c) { catalogo = c; }).catch(function () { /* a tela de músicas avisa */ })
    .then(function () { abrir('inicio'); });
})();
