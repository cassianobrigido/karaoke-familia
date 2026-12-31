# Karaokê da Família

Site estático (HTML, CSS e JS), sem backend. Tudo que vai ao ar está em `public/`.

- **Usar em casa:** dê dois cliques em `iniciar.bat` (precisa de Python) e abra na TV o endereço `http://IP-do-computador:8090`.
- **Usar pelo link:** https://cassianobrigido.github.io/karaoke-familia/ (atualiza sozinho a cada envio para a `main`).
- Abrir o `index.html` direto do disco não funciona: o YouTube exige um endereço http.
- **Pontuações e ranking** ficam no `localStorage` do navegador usado. Limpar os dados do navegador ou trocar de aparelho zera tudo. O botão "Reiniciar tudo", no início, faz o mesmo e esconde o personagem secreto.
- **Frases:** `public/frases.js`.
- **Casais:** em dupla, cada casal ganha animação e +10 por música (máximo 100). Mude em `CASAIS` e `BONUS_CASAL`, no começo de `public/app.js`.
- **Mais músicas:** edite a `LISTA` em `scripts/gerar-catalogo.js` e rode `node scripts/gerar-catalogo.js`.
- **Lista em PDF:** botão "Lista em PDF" na tela de músicas. O arquivo `public/musicas-karaoke.pdf` é refeito junto com o catálogo; para refazer só ele, rode `node scripts/gerar-pdf.js`.
- **Busca livre no YouTube (opcional):** coloque uma chave da YouTube Data API v3 em `public/config.js`.
- **Quiz da Família:** fica em `public/quiz/` e só divide com o karaokê o `estilo.css` e as imagens. Os dois se ligam pelo botão no canto superior direito do início.
  - Perguntas: `public/quiz/perguntas/`, um arquivo por tema, separadas por nível (uma por linha, com a resposta certa primeiro).
  - Competição (2 a 8 pessoas): 5 ou 10 rodadas, uma pergunta por pessoa em cada. A rodada N vale N x 10 pontos e a última vale o dobro. Quem erra dá a chance de roubo, por metade dos pontos, a quem está mais atrás. Empate na liderança tem até 2 rodadas de desempate.
  - Falas do Reinaldo: `public/quiz/falas.js`. Desenho e poses: `reinaldo.js` e `quiz.css`.
  - Partida, recordes e perguntas já vistas ficam no `localStorage`, com o prefixo `quiz:`.
- **Controle remoto:** setas, OK e Voltar.
