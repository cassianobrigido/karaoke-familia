// Busca de karaokês no YouTube (sem chave de API) devolvendo só vídeos que podem tocar embutidos.
const UA = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)', 'Accept-Language': 'pt-BR,pt;q=0.9' };
const cache = new Map();

function collect(node, out) {
  if (!node || typeof node !== 'object') return out;
  if (node.videoRenderer?.videoId) { out.push(node.videoRenderer); return out; }
  for (const v of Object.values(node)) collect(v, out);
  return out;
}

const seconds = (t) => (t || '').split(':').reduce((a, n) => a * 60 + Number(n), 0);

async function embeddable(id) {
  try {
    const url = 'https://www.youtube.com/oembed?format=json&url=' + encodeURIComponent('https://www.youtube.com/watch?v=' + id);
    return (await fetch(url, { headers: UA, signal: AbortSignal.timeout(8000) })).ok;
  } catch { return false; }
}

async function searchKaraoke(query, limit = 12) {
  const key = query.trim().toLowerCase();
  if (cache.has(key)) return cache.get(key).slice(0, limit);
  const res = await fetch('https://www.youtube.com/results?search_query=' + encodeURIComponent(key + ' karaoke'), {
    headers: UA, signal: AbortSignal.timeout(12000),
  });
  if (!res.ok) throw new Error('YouTube respondeu ' + res.status);
  const m = (await res.text()).match(/var ytInitialData = (\{.*?\});<\/script>/s);
  if (!m) throw new Error('Formato da busca do YouTube mudou');
  const seen = new Set();
  const found = collect(JSON.parse(m[1]), []).map((v) => ({
    id: v.videoId,
    title: (v.title?.runs || []).map((r) => r.text).join('') || v.title?.simpleText || '',
    channel: v.ownerText?.runs?.[0]?.text || '',
    duration: v.lengthText?.simpleText || '',
  })).filter((v) => {
    const s = seconds(v.duration);
    if (seen.has(v.id) || s < 60 || s > 600 || !/karaok|playback|instrumental/i.test(v.title + v.channel)) return false;
    return seen.add(v.id);
  }).slice(0, 10);
  const ok = await Promise.all(found.map((v) => embeddable(v.id)));
  const list = found.filter((_, i) => ok[i]);
  if (list.length) {
    if (cache.size > 200) cache.delete(cache.keys().next().value);
    cache.set(key, list);
  }
  return list.slice(0, limit);
}

const norm = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9 ]/g, '');

// Fica só com vídeos cujo título bate com a música; os que costumam vir sem letra vão para o fim.
function escolher(titulo, videos, max = 4) {
  const nome = norm(titulo);
  const palavras = nome.split(' ').filter((w) => w.length > 2 || nome.length < 10);
  const semLetra = (v) => /- topic$|instrumental/i.test(v.channel) || /instrumental oficial|vers[aã]o pagode/i.test(v.title);
  const certos = videos.filter((v) => { const t = norm(v.title); return palavras.every((w) => t.includes(w)); });
  return [...certos.filter((v) => !semLetra(v)), ...certos.filter(semLetra)].slice(0, max).map((v) => v.id);
}

module.exports = { searchKaraoke, escolher };
