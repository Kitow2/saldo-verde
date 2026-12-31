'use strict';
// Saldo Verde (meu controle financeiro): servidor local. Só responde a este computador (127.0.0.1).
const http = require('http');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

const PUBLICO = path.join(__dirname, 'publico');
const DADOS = process.env.DADOS_DIR || path.join(__dirname, '..', 'dados');
const ARQUIVO = path.join(DADOS, 'lancamentos.json');
const ANTERIOR = path.join(DADOS, 'lancamentos-anterior.json');
const BACKUP = path.join(DADOS, 'backup');
const PORTA_BASE = Number(process.env.PORTA) || 4827;
const ABRIR = !process.env.SEM_JANELA;
const ESPERA_PARA_FECHAR = 10 * 60 * 1000;
const MARCA = 'meu-controle-financeiro';

/* ---------- dados ---------- */
const VERSAO = 2;
const VAZIO = () => ({ versao: VERSAO, config: { saldoInicial: 0, rendimentos: {} }, lancamentos: [], investimentos: [] });

function ler(arquivo) {
  const d = JSON.parse(fs.readFileSync(arquivo, 'utf8'));
  if (!d || !Array.isArray(d.lancamentos)) throw new Error('formato inesperado');
  d.versao = VERSAO;
  d.config = Object.assign({ saldoInicial: 0, rendimentos: {} }, d.config);
  if (!Array.isArray(d.investimentos)) d.investimentos = [];
  return d;
}

function carregar() {
  fs.mkdirSync(BACKUP, { recursive: true });
  if (!fs.existsSync(ARQUIVO)) return VAZIO();
  try {
    return ler(ARQUIVO);
  } catch (e) {
    // Nunca sobrescreve um arquivo que não conseguiu ler: guarda e tenta o backup mais novo.
    fs.copyFileSync(ARQUIVO, path.join(DADOS, `lancamentos-com-problema-${Date.now()}.json`));
    const copias = fs.readdirSync(BACKUP).filter((n) => n.endsWith('.json')).sort().reverse().map((n) => path.join(BACKUP, n));
    for (const copia of [ANTERIOR, ...copias]) {
      try {
        const d = ler(copia);
        fs.copyFileSync(copia, ARQUIVO);
        console.log(`Arquivo de dados com problema. Usando a cópia ${path.basename(copia)}.`);
        return d;
      } catch (_) { /* tenta o anterior */ }
    }
    return VAZIO();
  }
}

let dados = carregar();

function hoje() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function salvar() {
  const copia = path.join(BACKUP, `${hoje()}.json`);
  if (fs.existsSync(ARQUIVO) && !fs.existsSync(copia)) {
    fs.copyFileSync(ARQUIVO, copia);
    const velhos = fs.readdirSync(BACKUP).filter((n) => n.endsWith('.json')).sort().slice(0, -60);
    for (const n of velhos) fs.unlinkSync(path.join(BACKUP, n));
  }
  if (fs.existsSync(ARQUIVO)) fs.copyFileSync(ARQUIVO, ANTERIOR);
  const tmp = ARQUIVO + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(dados, null, 1), 'utf8');
  fs.renameSync(tmp, ARQUIVO);
}

const texto = (v) => (typeof v === 'string' ? v.trim().slice(0, 120) : '');
function limpar(l) {
  if (!l || typeof l.id !== 'string' || !/^[\w-]{1,60}$/.test(l.id)) return null;
  return {
    id: l.id,
    data: /^\d{4}-\d{2}-\d{2}$/.test(l.data) ? l.data : '',
    tipo: l.tipo === 'ganho' ? 'ganho' : 'gasto',
    natureza: texto(l.natureza),
    instituicao: texto(l.instituicao),
    centavos: Number.isSafeInteger(l.centavos) && l.centavos > 0 ? l.centavos : null,
  };
}

function limparInv(l) {
  const base = limpar(l);
  if (!base) return null;
  return {
    id: base.id, data: base.data, movimento: l.movimento === 'resgate' ? 'resgate' : 'aporte',
    nome: texto(l.nome), classe: texto(l.classe), instituicao: base.instituicao, centavos: base.centavos, noSaldo: l.noSaldo === true,
  };
}
function limparRendimentos(r) {
  const saida = {};
  for (const [k, v] of Object.entries(r).slice(0, 1000)) {
    if (k.length <= 260 && v && Number.isSafeInteger(v.centavos) && /^\d{4}-\d{2}-\d{2}$/.test(v.data)) saida[k] = { centavos: v.centavos, data: v.data };
  }
  return saida;
}
function mesclar(atuais, gravar, remover, limpa) {
  const mapa = new Map(atuais.map((l) => [l.id, l]));
  for (const id of Array.isArray(remover) ? remover : []) mapa.delete(id);
  for (const l of Array.isArray(gravar) ? gravar : []) {
    const ok = limpa(l);
    if (ok) mapa.set(ok.id, ok);
  }
  return [...mapa.values()];
}

function aplicar(m) {
  const antes = dados;
  const config = { ...dados.config };
  if (m.config && Number.isSafeInteger(m.config.saldoInicial)) config.saldoInicial = m.config.saldoInicial;
  if (m.config && m.config.rendimentos && typeof m.config.rendimentos === 'object') config.rendimentos = limparRendimentos(m.config.rendimentos);
  dados = {
    versao: VERSAO, config,
    lancamentos: mesclar(dados.lancamentos, m.gravar, m.remover, limpar),
    investimentos: mesclar(dados.investimentos, m.gravarInv, m.removerInv, limparInv),
  };
  try { salvar(); } catch (e) { dados = antes; throw e; }
}

/* ---------- janelas abertas ---------- */
const janelas = new Set();
let relogio = null;
function conferirJanelas() {
  clearTimeout(relogio);
  if (janelas.size === 0 && ABRIR) relogio = setTimeout(() => process.exit(0), ESPERA_PARA_FECHAR);
}

/* ---------- http ---------- */
const TIPOS = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.txt': 'text/plain; charset=utf-8' };

function json(res, status, corpo) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(corpo));
}

const servidor = http.createServer((req, res) => {
  const porta = servidor.address().port;
  const hosts = [`127.0.0.1:${porta}`, `localhost:${porta}`];
  // Impede que outros sites abertos no navegador leiam ou alterem os dados.
  if (!hosts.includes(req.headers.host)) return json(res, 403, { erro: 'acesso negado' });
  const origem = req.headers.origin;
  if (origem && !hosts.some((h) => origem === `http://${h}`)) return json(res, 403, { erro: 'acesso negado' });

  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Content-Security-Policy', "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-ancestors 'none'");

  const rota = new URL(req.url, 'http://x').pathname;

  if (rota === '/api/ping') return json(res, 200, { app: MARCA, versao: VERSAO });
  if (rota === '/api/dados' && req.method === 'GET') return json(res, 200, dados);

  if (rota === '/api/janela' && req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', Connection: 'keep-alive' });
    res.write('retry: 2000\n\n');
    janelas.add(res);
    conferirJanelas();
    req.on('close', () => { janelas.delete(res); conferirJanelas(); });
    return;
  }

  if (rota === '/api/mudancas' && req.method === 'POST') {
    if (!/^application\/json/.test(req.headers['content-type'] || '')) return json(res, 415, { erro: 'formato' });
    const partes = [];
    let tamanho = 0;
    req.on('data', (c) => {
      tamanho += c.length;
      if (tamanho > 20e6) req.destroy();
      else partes.push(c);
    });
    req.on('end', () => {
      let m;
      try { m = JSON.parse(Buffer.concat(partes).toString('utf8')); } catch (_) { return json(res, 400, { erro: 'formato' }); }
      try {
        aplicar(m || {});
        json(res, 200, { ok: true });
        for (const j of janelas) j.write(`data: ${JSON.stringify({ de: String((m && m.janela) || '') })}\n\n`);
      } catch (e) {
        console.error('Não consegui salvar:', e.message);
        json(res, 500, { erro: 'Não foi possível gravar o arquivo de dados.' });
      }
    });
    return;
  }

  if (req.method !== 'GET') return json(res, 405, { erro: 'método' });
  const nome = rota === '/' ? 'index.html' : rota.slice(1);
  if (!/^[\w-]+\.\w+$/.test(nome)) return json(res, 404, { erro: 'não encontrado' });
  fs.readFile(path.join(PUBLICO, nome), (e, conteudo) => {
    if (e) return json(res, 404, { erro: 'não encontrado' });
    res.writeHead(200, { 'Content-Type': TIPOS[path.extname(nome)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(conteudo);
  });
});

/* ---------- abrir ---------- */
function abrirJanela(porta) {
  const url = `http://127.0.0.1:${porta}/`;
  console.log(`\n  Saldo Verde: ${url}\n  Feche esta janela para desligar o programa.\n`);
  if (!ABRIR || process.platform !== 'win32') return;
  const bases = [process.env['ProgramFiles(x86)'], process.env.ProgramFiles, process.env.LOCALAPPDATA].filter(Boolean);
  const candidatos = [
    ...bases.map((b) => path.join(b, 'Microsoft', 'Edge', 'Application', 'msedge.exe')),
    ...bases.map((b) => path.join(b, 'Google', 'Chrome', 'Application', 'chrome.exe')),
  ];
  const exe = candidatos.find((c) => fs.existsSync(c));
  const p = exe
    ? spawn(exe, [`--app=${url}`, '--window-size=1360,900'], { detached: true, stdio: 'ignore' })
    : spawn('explorer.exe', [url], { detached: true, stdio: 'ignore' });
  p.on('error', () => console.log(`  Abra no navegador: ${url}`));
  p.unref();
}

function jaAberto(porta) {
  return new Promise((ok) => {
    const r = http.get({ host: '127.0.0.1', port: porta, path: '/api/ping', timeout: 1500 }, (res) => {
      let t = '';
      res.on('data', (c) => { t += c; if (t.length > 1000) r.destroy(); });
      res.on('end', () => ok(t.includes(MARCA)));
      res.on('error', () => ok(false));
    });
    r.on('error', () => ok(false));
    r.on('timeout', () => { r.destroy(); ok(false); });
  });
}

function ligar(porta, tentativas) {
  servidor.once('error', async (e) => {
    if (e.code !== 'EADDRINUSE' && e.code !== 'EACCES') throw e;
    if (await jaAberto(porta)) { abrirJanela(porta); setTimeout(() => process.exit(0), 800); return; }
    if (tentativas <= 0) { console.error('Nenhuma porta livre.'); process.exit(1); }
    ligar(porta + 1, tentativas - 1);
  });
  servidor.listen(porta, '127.0.0.1');
}
servidor.on('listening', () => { conferirJanelas(); abrirJanela(servidor.address().port); });
ligar(PORTA_BASE, 10);
