// Atualiza public/catalogo.json: para cada música, guarda até 4 versões de karaokê.
// Uso: node scripts/gerar-catalogo.js
const fs = require('fs'), path = require('path');
const { searchKaraoke } = require('./youtube');
const LISTA = {
  Sertanejo: ['Evidências|Chitãozinho & Xororó', 'Boate Azul|Bruno & Marrone', 'Dormi na Praça|Bruno & Marrone', 'É o Amor|Zezé Di Camargo & Luciano', 'Pense em Mim|Leandro & Leonardo', 'Infiel|Marília Mendonça', 'Ai Se Eu Te Pego|Michel Teló', 'Fio de Cabelo|Chitãozinho & Xororó', 'Romaria|Renato Teixeira', 'Cheia de Manias|Raça Negra', 'No Dia em Que Eu Saí de Casa|Zezé Di Camargo & Luciano', 'Telefone Mudo|Trio Parada Dura', 'Ainda Ontem Chorei de Saudade|João Mineiro & Marciano', 'Nuvem de Lágrimas|Fafá de Belém', 'Temporal de Amor|Leandro & Leonardo', 'Medo Bobo|Maiara & Maraisa', 'Supera|Marília Mendonça', 'Cuida Bem Dela|Henrique & Juliano', 'Te Esperando|Luan Santana', 'Menino da Porteira|Sérgio Reis'],
  'Rock e pop BR': ['Tempo Perdido|Legião Urbana', 'Pais e Filhos|Legião Urbana', 'Exagerado|Cazuza', 'Anna Júlia|Los Hermanos', 'Primeiros Erros|Capital Inicial', 'Mulher de Fases|Raimundos', 'Whisky a Go Go|Roupa Nova', 'Velha Infância|Tribalistas', 'Do Seu Lado|Jota Quest', 'Lanterna dos Afogados|Os Paralamas do Sucesso', 'Só os Loucos Sabem|Charlie Brown Jr.', 'Pescador de Ilusões|O Rappa', 'Epitáfio|Titãs', 'À Sua Maneira|Capital Inicial', 'Pro Dia Nascer Feliz|Barão Vermelho', 'Lança Perfume|Rita Lee', 'Ovelha Negra|Rita Lee', 'Malandragem|Cássia Eller', 'Me Adora|Pitty', 'Vento no Litoral|Legião Urbana', 'Trem Bala|Ana Vilela'],
  'Pra dançar': ['Festa|Ivete Sangalo', 'Sorte Grande|Ivete Sangalo', 'Eva|Banda Eva', 'Não Quero Dinheiro|Tim Maia', 'Descobridor dos Sete Mares|Tim Maia', 'Show das Poderosas|Anitta', 'País Tropical|Jorge Ben Jor', 'Anunciação|Alceu Valença', 'Ilariê|Xuxa', 'Fogo e Paixão|Wando', 'Deixa a Vida Me Levar|Zeca Pagodinho', 'Lepo Lepo|Psirico', 'Baianidade Nagô|Banda Mel', 'O Canto da Cidade|Daniela Mercury', 'Amor e Sexo|Rita Lee', 'Macarena|Los Del Rio'],
  'Clássicos BR': ['Garota de Ipanema|Tom Jobim', 'Como Nossos Pais|Elis Regina', 'Detalhes|Roberto Carlos', 'Como É Grande o Meu Amor por Você|Roberto Carlos', 'Oceano|Djavan', 'O Que É, O Que É|Gonzaguinha', 'Asa Branca|Luiz Gonzaga', 'Trem das Onze|Adoniran Barbosa', 'Borbulhas de Amor|Fagner', 'Deslizes|Fagner', 'Aquarela|Toquinho', 'Emoções|Roberto Carlos', 'Sozinho|Caetano Veloso', 'Gostava Tanto de Você|Tim Maia', 'O Bêbado e a Equilibrista|Elis Regina', 'Andança|Beth Carvalho'],
  Internacionais: ['Bohemian Rhapsody|Queen', 'I Will Survive|Gloria Gaynor', 'Dancing Queen|ABBA', 'Billie Jean|Michael Jackson', "Livin' on a Prayer|Bon Jovi", 'Someone Like You|Adele', 'Shallow|Lady Gaga', 'Total Eclipse of the Heart|Bonnie Tyler', 'Wonderwall|Oasis', 'I Want It That Way|Backstreet Boys', 'My Heart Will Go On|Celine Dion', 'Zombie|The Cranberries', 'Flowers|Miley Cyrus', "Don't Stop Believin'|Journey", 'Let It Be|The Beatles', 'Hey Jude|The Beatles', 'Hotel California|Eagles', 'Rolling in the Deep|Adele', 'Perfect|Ed Sheeran', 'Girls Just Want to Have Fun|Cyndi Lauper', 'Like a Virgin|Madonna', 'Creep|Radiohead', 'Sweet Child O Mine|Guns N Roses', 'I Will Always Love You|Whitney Houston'],
};
const norm = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9 ]/g, '');
(async () => {
  const out = [];
  for (const [genero, musicas] of Object.entries(LISTA)) {
    for (const item of musicas) {
      const [titulo, artista] = item.split('|');
      for (let tentativa = 1; tentativa <= 4; tentativa++) try {
        const words = norm(titulo).split(' ').filter((w) => w.length > 2);
        const r = (await searchKaraoke(titulo + ' ' + artista, 10)).filter((v) => { const t = norm(v.title); return words.every((w) => t.includes(w)); });
        if (r.length) out.push({ titulo, artista, genero, videos: r.slice(0, 4).map((v) => v.id) });
        console.log(r.length ? 'ok ' : 'SEM', titulo, '->', r.length, r[0]?.title || '');
        break;
      } catch (e) { console.log('ERRO', titulo, tentativa, e.message); await new Promise((r) => setTimeout(r, tentativa * 4000)); }
      await new Promise((r) => setTimeout(r, 400));
    }
  }
  if (out.length < 20) return console.error('Poucas músicas encontradas; catálogo antigo mantido.');
  fs.writeFileSync(path.join(__dirname, '../public/catalogo.json'), JSON.stringify(out, null, 1));
  console.log('Total:', out.length);
})();
