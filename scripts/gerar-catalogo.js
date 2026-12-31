// Atualiza public/catalogo.json: para cada música da LISTA, guarda até 4 versões de karaokê.
//   node scripts/gerar-catalogo.js          busca só as músicas novas
//   (um terceiro campo, 'Música|Artista|ID', fixa um vídeo do YouTube e liga a legenda dele)
//   node scripts/gerar-catalogo.js --tudo   refaz o catálogo inteiro
const fs = require('fs'), path = require('path');
const { searchKaraoke, escolher } = require('./youtube');
const LISTA = {
  Sertanejo: ['Evidências|Chitãozinho & Xororó', 'Boate Azul|Bruno & Marrone', 'Dormi na Praça|Bruno & Marrone', 'É o Amor|Zezé Di Camargo & Luciano', 'Pense em Mim|Leandro & Leonardo', 'Infiel|Marília Mendonça', 'Ai Se Eu Te Pego|Michel Teló', 'Fio de Cabelo|Chitãozinho & Xororó', 'Romaria|Renato Teixeira', 'No Dia em Que Eu Saí de Casa|Zezé Di Camargo & Luciano', 'Telefone Mudo|Trio Parada Dura', 'Ainda Ontem Chorei de Saudade|João Mineiro & Marciano', 'Nuvem de Lágrimas|Fafá de Belém', 'Temporal de Amor|Leandro & Leonardo', 'Medo Bobo|Maiara & Maraisa', 'Supera|Marília Mendonça', 'Cuida Bem Dela|Henrique & Juliano', 'Te Esperando|Luan Santana', 'Menino da Porteira|Sérgio Reis', 'Mais Amor e Menos Drama|Henrique & Juliano', 'Nocaute|Jorge & Mateus', 'Postinho de Gasolina|João Gustavo & Murilo', 'Mega Hair|Netto Brito', 'Foi Por Conveniência|Marília Mendonça', 'Suíte 14|Henrique & Diego', 'Na Hora da Raiva|Henrique & Juliano', 'Eu Era|Marcos & Belutti', 'O Nosso Santo Bateu|Matheus & Kauan', 'Loka|Simone & Simaria', 'Barulho do Foguete|Zé Neto & Cristiano', 'Chora, Me Liga|João Bosco & Vinícius', 'Farra, Pinga e Foguete|Bruno & Barretto', 'Aquela Pessoa|Henrique & Juliano', 'Lê Lê Lê|João Neto & Frederico'],
  'Rock e pop BR': ['Tempo Perdido|Legião Urbana', 'Pais e Filhos|Legião Urbana', 'Exagerado|Cazuza', 'Anna Júlia|Los Hermanos', 'Primeiros Erros|Capital Inicial', 'Mulher de Fases|Raimundos', 'Whisky a Go Go|Roupa Nova', 'Velha Infância|Tribalistas', 'Do Seu Lado|Jota Quest', 'Lanterna dos Afogados|Os Paralamas do Sucesso', 'Só os Loucos Sabem|Charlie Brown Jr.', 'Pescador de Ilusões|O Rappa', 'Epitáfio|Titãs', 'À Sua Maneira|Capital Inicial', 'Pro Dia Nascer Feliz|Barão Vermelho', 'Lança Perfume|Rita Lee', 'Ovelha Negra|Rita Lee', 'Malandragem|Cássia Eller', 'Me Adora|Pitty', 'Vento no Litoral|Legião Urbana', 'Trem Bala|Ana Vilela', 'Dias de Luta, Dias de Glória|Charlie Brown Jr.', 'Lugar ao Sol|Charlie Brown Jr.', 'Senhor do Tempo|Charlie Brown Jr.', "Eu Não Matei Joana D'Arc|Camisa de Vênus", 'Camila, Camila|Nenhum de Nós', 'Olhar 43|RPM', 'Fácil|Jota Quest', 'Menina Veneno|Ritchie', 'Pintura Íntima|Kid Abelha', 'Índios|Legião Urbana', 'Ciúme|Ultraje a Rigor', 'Sonífera Ilha|Titãs'],
  'Pra dançar': ['Festa|Ivete Sangalo', 'Sorte Grande|Ivete Sangalo', 'Eva|Banda Eva', 'Não Quero Dinheiro|Tim Maia', 'Descobridor dos Sete Mares|Tim Maia', 'Show das Poderosas|Anitta', 'País Tropical|Jorge Ben Jor', 'Anunciação|Alceu Valença', 'Ilariê|Xuxa', 'Fogo e Paixão|Wando', 'Deixa a Vida Me Levar|Zeca Pagodinho', 'Lepo Lepo|Psirico', 'Baianidade Nagô|Banda Mel', 'O Canto da Cidade|Daniela Mercury', 'Amor e Sexo|Rita Lee', 'Macarena|Los Del Rio', 'Milla|Netinho'],
  'Clássicos BR': ['Garota de Ipanema|Tom Jobim', 'Como Nossos Pais|Elis Regina', 'Detalhes|Roberto Carlos', 'Como É Grande o Meu Amor por Você|Roberto Carlos', 'Oceano|Djavan', 'O Que É, O Que É|Gonzaguinha', 'Asa Branca|Luiz Gonzaga', 'Trem das Onze|Adoniran Barbosa', 'Borbulhas de Amor|Fagner', 'Deslizes|Fagner', 'Aquarela|Toquinho', 'Emoções|Roberto Carlos', 'Sozinho|Caetano Veloso', 'Gostava Tanto de Você|Tim Maia', 'O Bêbado e a Equilibrista|Elis Regina', 'Andança|Beth Carvalho', 'Sinais de Fogo|Preta Gil', 'Casa Amarela|Guilherme & Santiago', 'Guardanapo|Rainha Musical', 'Não Era Eu|César Menotti & Fabiano', 'Panela Velha|Sérgio Reis', 'Entre a Serpente e a Estrela|Zé Ramalho', 'Mulher|Erasmo Carlos', 'Mil e Uma Noites de Amor|Pepeu Gomes'],
  Pagode: ['Cheia de Manias|Raça Negra', 'Cerveja de Garrafa|Atitude 67', 'Me Apaixonei Pela Pessoa Errada|Exaltasamba', 'P do Pecado|Grupo Menos É Mais', 'Nem de Graça|Pixote', 'Deixa em Off|Turma do Pagode', 'Vai Me Dando Corda|Grupo Menos É Mais', 'Deixa Acontecer|Grupo Revelação', 'Ousadia e Alegria|Thiaguinho', 'Saudade Arregaça|Pixote', 'Deixa Alagar|Grupo Revelação', 'Sua Mãe Vai Me Amar|Turma do Pagode', 'Tá Vendo Aquela Lua|Exaltasamba', 'Dança da Vassoura|Molejo', 'Canta, Canta, Minha Gente|Martinho da Vila', 'É Tarde Demais|Raça Negra'],
  Reggae: ['Tarde de Sol|Armandinho (com a voz original)|AuYXSK5Ohx8', 'Rosa Norte|Armandinho', 'Anjos (Pra Quem Tem Fé)|O Rappa'],
  Forró: ['Xote da Alegria|Falamansa'],
  Internacionais: ['Bohemian Rhapsody|Queen', 'I Will Survive|Gloria Gaynor', 'Dancing Queen|ABBA', 'Billie Jean|Michael Jackson', "Livin' on a Prayer|Bon Jovi", 'Someone Like You|Adele', 'Shallow|Lady Gaga', 'Total Eclipse of the Heart|Bonnie Tyler', 'Wonderwall|Oasis', 'I Want It That Way|Backstreet Boys', 'My Heart Will Go On|Celine Dion', 'Zombie|The Cranberries', 'Flowers|Miley Cyrus', "Don't Stop Believin'|Journey", 'Let It Be|The Beatles', 'Hey Jude|The Beatles', 'Hotel California|Eagles', 'Rolling in the Deep|Adele', 'Perfect|Ed Sheeran', 'Girls Just Want to Have Fun|Cyndi Lauper', 'Like a Virgin|Madonna', 'Creep|Radiohead', 'Sweet Child O Mine|Guns N Roses', 'I Will Always Love You|Whitney Houston', 'YMCA|Village People'],
};
const ARQUIVO = path.join(__dirname, '../public/catalogo.json');
const chave = (m) => m.titulo + '|' + m.artista;
const espera = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const antigas = new Map(fs.existsSync(ARQUIVO) ? JSON.parse(fs.readFileSync(ARQUIVO, 'utf8')).map((m) => [chave(m), m]) : []);
  const tudo = process.argv.includes('--tudo');
  const musicas = Object.entries(LISTA).flatMap(([genero, l]) => l.map((x) => { const [titulo, artista, fixo] = x.split('|'); return { titulo, artista, genero, ...(fixo && { videos: [fixo], legenda: true }) }; }));
  const fila = musicas.filter((m) => !m.videos && (tudo || !antigas.has(chave(m))));
  const achadas = new Map();
  await Promise.all([1, 2, 3].map(async () => {
    while (fila.length) {
      const m = fila.shift();
      for (let tentativa = 1; tentativa <= 4; tentativa++) {
        try {
          const videos = escolher(m.titulo, await searchKaraoke(m.titulo + ' ' + m.artista, 10));
          if (videos.length) achadas.set(chave(m), videos);
          console.log(videos.length ? 'ok ' : 'SEM', m.titulo, videos.length);
          break;
        } catch (e) { console.log('ERRO', m.titulo, tentativa, e.message); await espera(tentativa * 4000); }
      }
    }
  }));
  // Se a busca falhar, a versão que já existia continua valendo.
  const saida = musicas.map((m) => ({ ...m, videos: m.videos || achadas.get(chave(m)) || (antigas.get(chave(m)) || {}).videos })).filter((m) => m.videos);
  fs.writeFileSync(ARQUIVO, JSON.stringify(saida, null, 1));
  console.log('Total:', saida.length, 'de', musicas.length);
  require('./gerar-pdf.js'); // o PDF do site acompanha o catálogo
})();
