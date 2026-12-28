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
- **Controle remoto:** setas, OK e Voltar.
