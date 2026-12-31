// Gera public/musicas-karaoke.pdf com todas as músicas do catálogo (usa o Chrome instalado).
// Uso: node scripts/gerar-pdf.js
const fs = require('fs'), os = require('os'), path = require('path');
const { execFileSync } = require('child_process');
const { pathToFileURL } = require('url');
const raiz = path.join(__dirname, '..');
const musicas = JSON.parse(fs.readFileSync(path.join(raiz, 'public/catalogo.json'), 'utf8'));
const chrome = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find((p) => fs.existsSync(p));
if (!chrome) throw new Error('Chrome ou Edge não encontrado.');

const CORES = { Sertanejo: '#c94a00', 'Rock e pop BR': '#1f63d6', 'Pra dançar': '#d92f6b', 'Clássicos BR': '#7b3fc4', Pagode: '#0b7f8c', Reggae: '#2b7d2f', Forró: '#b3141d', Internacionais: '#1d1420' };
const esc = (s) => s.replace(/[&<>]/g, (c) => '&#' + c.charCodeAt(0) + ';');
const img = (n) => pathToFileURL(path.join(raiz, 'public/img', n + '.png')).href;
const turma = ['carol', 'cassiano', 'nando', 'joceli', 'be', 'maria'];

const generos = [...new Set(musicas.map((m) => m.genero))].map((g) => ({ g, l: musicas.filter((m) => m.genero === g).sort((a, b) => a.titulo.localeCompare(b.titulo, 'pt')) }));
// Distribui em colunas (medidas em mm), sem deixar título de estilo sozinho no pé da coluna.
const ALTURA = 262, TITULO = 15, LINHA = 8.6;
const colunas = [[]]; let usado = 0;
const nova = () => { colunas.push([]); usado = 0; };
for (const { g, l } of generos) {
  if (usado + TITULO + LINHA * Math.min(3, l.length) > ALTURA) nova();
  const cab = (cont) => { colunas[colunas.length - 1].push(`<h2 style="background:${CORES[g] || '#1d1420'}">${esc(g)}<small>${cont ? 'continuação' : l.length + (l.length === 1 ? ' música' : ' músicas')}</small></h2>`); usado += TITULO; };
  cab(false);
  for (const m of l) {
    if (usado + LINHA > ALTURA) { nova(); cab(true); }
    colunas[colunas.length - 1].push(`<p><b>${esc(m.titulo)}</b><span>${esc(m.artista)}</span></p>`); usado += LINHA;
  }
}
const paginas = []; for (let i = 0; i < colunas.length; i += 2) paginas.push([colunas[i], colunas[i + 1] || []]);
const sobra = ALTURA - usado;
const html = `<!DOCTYPE html><html lang="pt-BR"><meta charset="utf-8"><title>Músicas do Karaokê da Família</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Baloo+2:wght@500;700;800&family=Chango&display=block"><style>
@page{size:210mm 297mm;margin:0}*{box-sizing:border-box;margin:0;-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{font-family:'Baloo 2',sans-serif;color:#1d1420}.pg{width:210mm;height:297mm;position:relative;overflow:hidden;page-break-after:always}.pg:last-child{page-break-after:auto}
.capa{background:#ffc91f;text-align:center;padding-top:30mm}.capa>svg{position:absolute;left:0;top:0;width:100%;height:100%}.capa>*{position:relative}
.placa{display:inline-block;background:#f0372b;color:#fff;border:1.6mm solid #1d1420;border-radius:9mm;padding:2.5mm;box-shadow:0 3mm 0 #1d1420}.placa div{border:1.4mm dotted #ffe58a;border-radius:6mm;padding:8mm 14mm 9mm}
h1{font:400 50pt/1 Chango;}h1 small{display:block;font-size:26pt;color:#ffe58a;margin-top:2mm}
.turma{display:flex;justify-content:center;align-items:flex-end;margin:22mm 0 0}.turma img{height:46mm;margin:0 .3mm}
.total{font:400 30pt/1.1 Chango;margin-top:17mm}.capa .sub{display:block;font-weight:700;font-size:16pt;margin-top:2mm}
.selos{display:flex;flex-wrap:wrap;justify-content:center;margin:9mm 18mm 0}.selos i{font-style:normal;font-weight:800;font-size:12.5pt;color:#fff;border:.8mm solid #1d1420;border-radius:9mm;padding:1mm 5mm;margin:1.3mm}
.link{position:absolute!important;left:0;right:0;bottom:12mm;font-weight:700;font-size:12pt}
.lista{background:#fff7e0;padding:27mm 13mm 0}.topo{position:absolute;left:0;right:0;top:0;height:19mm;background:#ffc91f;border-bottom:1.2mm solid #1d1420;display:flex;align-items:center;justify-content:space-between;padding:0 13mm;font:400 15pt Chango}.topo span{font:700 11pt 'Baloo 2'}
.cols{display:flex;justify-content:space-between}.col{width:88mm}
h2{font:400 14pt/1 Chango;color:#fff;border-radius:3mm;height:10.5mm;margin:1.5mm 0 3mm;padding:0 4mm;display:flex;align-items:center;justify-content:space-between}h2 small{font:700 10pt 'Baloo 2'}
p{height:8.6mm;padding:.5mm 1mm 0;border-bottom:.25mm solid #e3d6ae;line-height:1.08;white-space:nowrap;overflow:hidden}p b{display:block;font-weight:800;font-size:11pt}p span{display:block;font-size:8.8pt;color:#51465a}
.tchau{text-align:center;padding-top:14mm}.tchau div{font:400 19pt/1.2 Chango;margin-top:5mm}.tchau .turma{margin:0}.tchau .turma img{height:19.5mm;margin:0}
</style><body><section class="pg capa"><svg viewBox="0 0 210 297">${Array.from({ length: 18 }, (_, i) => { const a = (i * 20 * Math.PI) / 180, b = a + Math.PI / 18, r = 300; return `<path fill="#ffb300" d="M105 150L${105 + r * Math.cos(a)} ${150 + r * Math.sin(a)}L${105 + r * Math.cos(b)} ${150 + r * Math.sin(b)}Z"/>`; }).join('')}</svg>
<div class="placa"><div><h1>Karaokê<small>da Família</small></h1></div></div><div class="turma">${turma.map((n) => `<img src="${img(n)}">`).join('')}</div>
<div class="total">${musicas.length} músicas</div><span class="sub">Escolha a sua e solte a voz!</span><div class="selos">${generos.map(({ g }) => `<i style="background:${CORES[g] || '#1d1420'}">${esc(g)}</i>`).join('')}</div>
<div class="link">cassianobrigido.github.io/karaoke-familia</div></section>
${paginas.map((c, i) => `<section class="pg lista"><div class="topo">Karaokê da Família<span>Página ${i + 1} de ${paginas.length}</span></div><div class="cols">${c.map((x, k) => `<div class="col">${x.join('')}${i === paginas.length - 1 && ((k === 1 && !x.length) || (sobra > 60 && c[1].length && x === colunas[colunas.length - 1])) ? `<div class="tchau"><div class="turma">${turma.map((n) => `<img src="${img(n)}">`).join('')}</div><div>Agora é a<br>sua vez!</div></div>` : ''}</div>`).join('')}</div></section>`).join('')}</body></html>`;
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'karaoke-'));
fs.writeFileSync(path.join(tmp, 'lista.html'), html);
const saida = path.join(raiz, 'public/musicas-karaoke.pdf');
execFileSync(chrome, ['--headless=new', '--disable-gpu', '--allow-file-access-from-files', '--no-pdf-header-footer', '--virtual-time-budget=8000', '--user-data-dir=' + path.join(tmp, 'perfil'), '--print-to-pdf=' + saida, pathToFileURL(path.join(tmp, 'lista.html')).href], { stdio: 'ignore', timeout: 60000 });
try { fs.rmSync(tmp, { recursive: true, force: true }); } catch { /* o Chrome ainda pode estar soltando os arquivos */ }
console.log(saida, musicas.length + ' músicas', paginas.length + 1 + ' páginas');
