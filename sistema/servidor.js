'use strict';
// Saldo Verde (meu controle financeiro): servidor local. Só responde a este computador (127.0.0.1).
const http = require('http');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

process.title = 'Saldo Verde'; // nome da janela preta

const PUBLICO = path.join(__dirname, 'publico');
const DADOS = process.env.DADOS_DIR || path.join(__dirname, '..', 'dados');
const PORTA_BASE = Number(process.env.PORTA) || 4827;
const ABRIR = !process.env.SEM_JANELA;
const ESPERA_PARA_FECHAR = 10 * 60 * 1000;
const MARCA = 'meu-controle-financeiro';

/* ---------- perfis ---------- */
// O primeiro perfil usa a própria pasta "dados"; os outros ficam em dados/perfis/<id>.
const PRINCIPAL = 'principal';
const ARQ_PERFIS = path.join(DADOS, 'perfis.json');
const idValido = (id) => typeof id === 'string' && /^[a-z0-9-]{1,40}$/.test(id);
const pastaDe = (id) => (id === PRINCIPAL ? DADOS : path.join(DADOS, 'perfis', id));

function gravarArquivo(arquivo, corpo) {
  const tmp = arquivo + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(corpo, null, 1), 'utf8');
  fs.renameSync(tmp, arquivo);
}

function lerPerfis() {
  const padrao = [{ id: PRINCIPAL, nome: 'Meu perfil' }];
  if (!fs.existsSync(ARQ_PERFIS)) return padrao;
  try {
    const ls = JSON.parse(fs.readFileSync(ARQ_PERFIS, 'utf8')).perfis.filter((p) => p && idValido(p.id) && typeof p.nome === 'string');
    return ls.some((p) => p.id === PRINCIPAL) ? ls : [...padrao, ...ls];
  } catch (_) {
    // Lista ilegível: guarda o arquivo e remonta a partir das pastas, para ninguém sumir.
    fs.copyFileSync(ARQ_PERFIS, path.join(DADOS, `perfis-com-problema-${Date.now()}.json`));
    const pasta = path.join(DADOS, 'perfis');
    const ids = fs.existsSync(pasta) ? fs.readdirSync(pasta).filter(idValido) : [];
    return [...padrao, ...ids.map((id) => ({ id, nome: id }))];
  }
}
fs.mkdirSync(DADOS, { recursive: true });
let perfis = lerPerfis();

function mudarPerfis(m) {
  const nome = typeof m.nome === 'string' ? m.nome.trim().slice(0, 40) : '';
  const existe = perfis.find((p) => p.id === m.id);
  let novos;
  let id = m.id;
  if (m.acao === 'criar' && nome) {
    if (perfis.length >= 20) return null;
    id = `p-${Date.now().toString(36)}`;
    while (fs.existsSync(pastaDe(id))) id += 'x';
    novos = [...perfis, { id, nome }];
  } else if (m.acao === 'renomear' && nome && existe) {
    novos = perfis.map((p) => (p.id === id ? { id, nome } : p));
  } else if (m.acao === 'remover' && existe && id !== PRINCIPAL) {
    novos = perfis.filter((p) => p.id !== id);
  } else return null;
  gravarArquivo(ARQ_PERFIS, { perfis: novos });
  perfis = novos;
  if (m.acao === 'remover') {
    abertos.delete(id);
    // Nada é apagado de verdade: a pasta da pessoa vai para "perfis-removidos".
    if (fs.existsSync(pastaDe(id))) {
      fs.mkdirSync(path.join(DADOS, 'perfis-removidos'), { recursive: true });
      fs.renameSync(pastaDe(id), path.join(DADOS, 'perfis-removidos', `${id}-${Date.now()}`));
    }
  }
  return { perfis, id };
}

/* ---------- dados de cada perfil ---------- */
const VERSAO = 4;
const CONFIG = () => ({ saldoInicial: 0, rendimentos: {}, folha: null, irpf: [] });
const VAZIO = () => ({ versao: VERSAO, config: CONFIG(), lancamentos: [], investimentos: [], contas: [] });

function ler(arquivo) {
  const d = JSON.parse(fs.readFileSync(arquivo, 'utf8'));
  if (!d || !Array.isArray(d.lancamentos)) throw new Error('formato inesperado');
  d.versao = VERSAO;
  d.config = Object.assign(CONFIG(), d.config);
  if (!Array.isArray(d.investimentos)) d.investimentos = [];
  if (!Array.isArray(d.contas)) d.contas = [];
  return d;
}

const caminhos = (id) => {
  const pasta = pastaDe(id);
  return { pasta, arquivo: path.join(pasta, 'lancamentos.json'), anterior: path.join(pasta, 'lancamentos-anterior.json'), backup: path.join(pasta, 'backup') };
};
const copiasDe = (backup) => fs.readdirSync(backup).filter((n) => /^\d{4}-\d{2}-\d{2}\.json$/.test(n)).sort();

function carregar(id) {
  const c = caminhos(id);
  fs.mkdirSync(c.backup, { recursive: true });
  if (!fs.existsSync(c.arquivo)) return VAZIO();
  try {
    return ler(c.arquivo);
  } catch (e) {
    // Nunca sobrescreve um arquivo que não conseguiu ler: guarda e tenta a cópia mais nova.
    fs.copyFileSync(c.arquivo, path.join(c.pasta, `lancamentos-com-problema-${Date.now()}.json`));
    for (const copia of [c.anterior, ...copiasDe(c.backup).reverse().map((n) => path.join(c.backup, n))]) {
      try {
        const d = ler(copia);
        fs.copyFileSync(copia, c.arquivo);
        console.log(`Arquivo de dados com problema. Usando a cópia ${path.basename(copia)}.`);
        return d;
      } catch (_) { /* tenta a anterior */ }
    }
    return VAZIO();
  }
}

const abertos = new Map();
function dadosDe(id) {
  if (!abertos.has(id)) abertos.set(id, carregar(id));
  return abertos.get(id);
}

function hoje() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function salvar(id, dados) {
  const c = caminhos(id);
  fs.mkdirSync(c.backup, { recursive: true });
  const copia = path.join(c.backup, `${hoje()}.json`);
  if (fs.existsSync(c.arquivo)) {
    if (!fs.existsSync(copia)) {
      fs.copyFileSync(c.arquivo, copia);
      for (const n of copiasDe(c.backup).slice(0, -60)) fs.unlinkSync(path.join(c.backup, n));
    }
    fs.copyFileSync(c.arquivo, c.anterior);
  }
  gravarArquivo(c.arquivo, dados);
}

const texto = (v, max = 120) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const ehData = (v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);
const inteiro = (v, min, max, padrao) => (Number.isSafeInteger(v) && v >= min && v <= max ? v : padrao);
function limpar(l) {
  if (!l || typeof l.id !== 'string' || !/^[\w-]{1,60}$/.test(l.id)) return null;
  const saida = {
    id: l.id,
    data: ehData(l.data) ? l.data : '',
    tipo: l.tipo === 'ganho' ? 'ganho' : 'gasto',
    natureza: texto(l.natureza),
    instituicao: texto(l.instituicao),
    centavos: Number.isSafeInteger(l.centavos) && l.centavos > 0 ? l.centavos : null,
    descricao: texto(l.descricao, 300),
  };
  // Pagamento de uma conta fixa: qual conta e qual vencimento.
  if (typeof l.conta === 'string' && /^[\w-]{1,60}$/.test(l.conta) && ehData(l.vence)) { saida.conta = l.conta; saida.vence = l.vence; }
  return saida;
}

function limparConta(c) {
  if (!c || typeof c.id !== 'string' || !/^[\w-]{1,60}$/.test(c.id) || !texto(c.nome) || !ehData(c.primeira)) return null;
  const parcelado = c.modo === 'parcelado';
  const parcelas = parcelado ? inteiro(c.parcelas, 1, 1200, 1) : null;
  const d = c.desconto;
  return {
    id: c.id, nome: texto(c.nome), natureza: texto(c.natureza), instituicao: texto(c.instituicao),
    modo: parcelado ? 'parcelado' : 'recorrente', parcelas, pagasAntes: parcelado ? inteiro(c.pagasAntes, 0, parcelas, 0) : 0,
    primeira: c.primeira, valor: c.valor === 'variavel' ? 'variavel' : 'fixo', centavos: inteiro(c.centavos, 1, Number.MAX_SAFE_INTEGER, null),
    desconto: d && Number.isSafeInteger(d.quanto) && d.quanto > 0
      ? { tipo: d.tipo === 'porcento' ? 'porcento' : 'reais', quanto: d.tipo === 'porcento' ? Math.min(d.quanto, 10000) : d.quanto, dias: inteiro(d.dias, 0, 60, 0) } : null,
    aviso: inteiro(c.aviso, 0, 60, 5),
    quitadas: (Array.isArray(c.quitadas) ? c.quitadas : []).filter((m) => /^\d{4}-\d{2}$/.test(m)).slice(-1200),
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
/** Salário bruto e os outros ganhos e descontos do holerite. */
function limparFolha(f) {
  if (!f || typeof f !== 'object') return null;
  const max = 1e11;
  return {
    vinculo: ['clt', 'aprendiz', 'estagio', 'aposentado'].includes(f.vinculo) ? f.vinculo : 'clt',
    empresa: texto(f.empresa), bruto: inteiro(f.bruto, 0, max, 0), dependentes: inteiro(f.dependentes, 0, 20, 0), vt: inteiro(f.vt, 0, max, 0), idoso: f.idoso === true,
    itens: (Array.isArray(f.itens) ? f.itens : []).slice(0, 60).filter((i) => i && typeof i.id === 'string' && /^[\w-]{1,60}$/.test(i.id) && texto(i.nome)).map((i) => ({
      id: i.id, nome: texto(i.nome, 80), tipo: i.tipo === 'ganho' ? 'ganho' : 'desconto', modo: i.modo === 'variavel' ? 'variavel' : 'fixo',
      unidade: i.unidade === 'porcento' ? 'porcento' : 'reais', valor: inteiro(i.valor, 0, max, 0), conta: i.conta === true,
      valores: Object.fromEntries(Object.entries(i.valores || {}).filter(([m, v]) => /^\d{4}-\d{2}$/.test(m) && inteiro(v, 1, max, 0)).slice(-600)),
    })),
  };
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

function aplicar(id, m) {
  const dados = dadosDe(id);
  const config = { ...dados.config };
  if (m.config && Number.isSafeInteger(m.config.saldoInicial)) config.saldoInicial = m.config.saldoInicial;
  if (m.config && m.config.rendimentos && typeof m.config.rendimentos === 'object') config.rendimentos = limparRendimentos(m.config.rendimentos);
  if (m.config && 'folha' in m.config) config.folha = limparFolha(m.config.folha);
  if (m.config && Array.isArray(m.config.irpf)) config.irpf = m.config.irpf.filter((a) => inteiro(a, 2000, 2100, 0)).slice(-50);
  const novos = {
    versao: VERSAO, config,
    lancamentos: mesclar(dados.lancamentos, m.gravar, m.remover, limpar),
    investimentos: mesclar(dados.investimentos, m.gravarInv, m.removerInv, limparInv),
    contas: mesclar(dados.contas, m.gravarConta, m.removerConta, limparConta),
  };
  salvar(id, novos);
  abertos.set(id, novos);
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

const contar = (aviso) => { for (const j of janelas) j.write(`data: ${JSON.stringify(aviso)}\n\n`); };

/** Lê o corpo em JSON e entrega para `fazer`, que pode falhar ao gravar no disco. */
function receber(req, res, fazer) {
  if (!/^application\/json/.test(req.headers['content-type'] || '')) { json(res, 415, { erro: 'formato' }); return; }
  const partes = [];
  let tamanho = 0;
  req.on('data', (c) => {
    tamanho += c.length;
    if (tamanho > 20e6) req.destroy();
    else partes.push(c);
  });
  req.on('end', () => {
    let m;
    try { m = JSON.parse(Buffer.concat(partes).toString('utf8')); } catch (_) { m = null; }
    if (!m || typeof m !== 'object') { json(res, 400, { erro: 'formato' }); return; }
    try { fazer(m); } catch (e) {
      console.error('Não consegui salvar:', e.message);
      json(res, 500, { erro: 'Não foi possível gravar o arquivo de dados.' });
    }
  });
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

  const url = new URL(req.url, 'http://x');
  const rota = url.pathname;

  if (rota === '/api/ping') return json(res, 200, { app: MARCA, versao: VERSAO });
  if (rota === '/api/perfis' && req.method === 'GET') return json(res, 200, { perfis });
  if (rota === '/api/dados' && req.method === 'GET') {
    const id = url.searchParams.get('perfil') || PRINCIPAL;
    if (!perfis.some((p) => p.id === id)) return json(res, 404, { erro: 'perfil' });
    return json(res, 200, dadosDe(id));
  }

  if (rota === '/api/janela' && req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', Connection: 'keep-alive' });
    res.write('retry: 2000\n\n');
    janelas.add(res);
    conferirJanelas();
    req.on('close', () => { janelas.delete(res); conferirJanelas(); });
    return;
  }

  if ((rota === '/api/mudancas' || rota === '/api/perfis') && req.method === 'POST') {
    receber(req, res, (m) => {
      const de = String(m.janela || '');
      if (rota === '/api/perfis') {
        const r = mudarPerfis(m);
        if (!r) return json(res, 400, { erro: 'perfil' });
        json(res, 200, r);
        return contar({ de, perfis: true });
      }
      const id = m.perfil || PRINCIPAL;
      if (!perfis.some((p) => p.id === id)) return json(res, 404, { erro: 'perfil' });
      aplicar(id, m);
      json(res, 200, { ok: true });
      return contar({ de, perfil: id });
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
