import { completo, semAcento } from './util.js';

// Guarda os dados em memória e envia cada mudança ao arquivo no computador.
const JANELA = Math.random().toString(36).slice(2);
export const PRINCIPAL = 'principal';
const guardado = { ler: (k) => { try { return localStorage.getItem(k); } catch (_) { return null; } }, por: (k, v) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (_) { /* sem armazenamento */ } } };
export const loja = { perfil: PRINCIPAL, perfis: [], config: { saldoInicial: 0, rendimentos: {}, folha: null, irpf: [] }, itens: new Map(), inv: new Map(), contas: new Map(), estado: 'salvo' };
const ouvintes = { estado: () => {}, dados: () => {}, perfis: () => {} };
export const ao = (ev, f) => { ouvintes[ev] = f; };
// Rascunho separado por pessoa. O perfil principal mantém o nome antigo.
const chave = () => (loja.perfil === PRINCIPAL ? 'mudancas-nao-salvas' : `mudancas-nao-salvas:${loja.perfil}`);

// Cada coleção: onde fica em memória, e os nomes de gravar e remover no envio.
const COLECOES = [['itens', 'gravar', 'remover'], ['inv', 'gravarInv', 'removerInv'], ['contas', 'gravarConta', 'removerConta']];
const filaVazia = () => Object.assign({ config: null }, ...COLECOES.map(([, g, r]) => ({ [g]: new Map(), [r]: new Set() })));
let fila = filaVazia();
let timer = null;
let enviando = null;

const pendente = () => fila.config !== null || COLECOES.some(([, g, r]) => fila[g].size || fila[r].size);
const pacote = (f) => Object.assign({ janela: JANELA, perfil: loja.perfil, config: f.config || undefined }, ...COLECOES.map(([, g, r]) => ({ [g]: [...f[g].values()], [r]: [...f[r]] })));
const mandar = (rota, corpo, extra) => fetch(rota, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo), ...extra });
function estado(e) { loja.estado = e; ouvintes.estado(e); }
const rascunho = () => guardado.por(chave(), pendente() ? JSON.stringify(pacote(fila)) : null);

export async function lerDados(id) {
  const r = await fetch(`/api/dados?perfil=${encodeURIComponent(id)}`);
  if (!r.ok) throw new Error('dados');
  const d = await r.json();
  if (!Array.isArray(d.contas) || !Array.isArray(d.config.irpf)) throw new Error('antigo');
  d.lancamentos.forEach((l) => { l.descricao = l.descricao || ''; });
  return d;
}
async function baixar() {
  const d = await lerDados(loja.perfil);
  const mapa = (ls) => new Map(ls.map((l) => [l.id, l]));
  Object.assign(loja, { config: d.config, itens: mapa(d.lancamentos), inv: mapa(d.investimentos), contas: mapa(d.contas) });
}
async function baixarPerfis() {
  const r = await fetch('/api/perfis');
  if (!r.ok) throw new Error('antigo');
  loja.perfis = (await r.json()).perfis;
}

export async function iniciar() {
  await baixarPerfis();
  const ultimo = guardado.ler('perfil');
  loja.perfil = loja.perfis.some((p) => p.id === ultimo) ? ultimo : PRINCIPAL;
  await baixar();
  try {
    const s = JSON.parse(guardado.ler(chave()) || 'null');
    if (s) {
      for (const [m, g, r] of COLECOES) {
        (s[g] || []).forEach((l) => gravar(m, l));
        (s[r] || []).forEach((id) => remover(m, id));
      }
      if (s.config) porConfig(s.config);
    }
  } catch (_) { /* rascunho ilegível */ }
  const fonte = new EventSource('/api/janela');
  fonte.onmessage = async (e) => {
    const a = JSON.parse(e.data);
    if (a.de === JANELA) return;
    try {
      if (a.perfis) { await baixarPerfis(); ouvintes.perfis(); return; }
      if (a.perfil !== loja.perfil) { ouvintes.perfis(); return; }
      if (pendente() || enviando) return;
      await baixar();
      ouvintes.dados();
    } catch (_) { /* tenta na próxima */ }
  };
  fonte.onopen = () => { if (pendente()) agendar(0); else if (loja.estado === 'desligado') estado('salvo'); };
  fonte.onerror = () => estado('desligado');
}

function agendar(ms = 350) {
  if (loja.estado !== 'desligado') estado('salvando');
  rascunho();
  clearTimeout(timer);
  timer = setTimeout(enviar, ms);
}

function enviar() {
  if (!enviando && pendente()) enviando = enviarLote().finally(() => { enviando = null; if (pendente() && loja.estado === 'salvando') agendar(0); });
  return enviando;
}
async function enviarLote() {
  const lote = fila;
  fila = filaVazia();
  try {
    const r = await mandar('/api/mudancas', pacote(lote));
    if (!r.ok) throw new Error('gravar');
    rascunho();
    if (!pendente()) estado('salvo');
  } catch (e) {
    // Devolve o lote à fila sem passar por cima de edições mais novas.
    for (const [, g, r] of COLECOES) {
      for (const [id, l] of lote[g]) if (!fila[g].has(id) && !fila[r].has(id)) fila[g].set(id, l);
      for (const id of lote[r]) if (!fila[g].has(id)) fila[r].add(id);
    }
    if (lote.config) fila.config = { ...lote.config, ...fila.config };
    rascunho();
    estado(e.message === 'gravar' ? 'erro' : 'desligado');
    clearTimeout(timer);
    timer = setTimeout(enviar, 3000);
  }
}

const nomes = Object.fromEntries(COLECOES.map(([m, g, r]) => [m, [g, r]]));
function gravar(m, l) { const [g, r] = nomes[m]; loja[m].set(l.id, l); fila[r].delete(l.id); fila[g].set(l.id, l); agendar(); }
function remover(m, id) { const [g, r] = nomes[m]; loja[m].delete(id); fila[g].delete(id); fila[r].add(id); agendar(); }
export const por = (l) => gravar('itens', l);
export const tirar = (id) => remover('itens', id);
export const porInv = (l) => gravar('inv', l);
export const tirarInv = (id) => remover('inv', id);
export const porConta = (l) => gravar('contas', l);
export const tirarConta = (id) => remover('contas', id);
export function porConfig(c) { loja.config = { ...loja.config, ...c }; fila.config = { ...fila.config, ...c }; agendar(); }

/* ---------- perfis ---------- */
export async function salvarTudo() {
  for (let i = 0; i < 5 && (pendente() || enviando); i++) { clearTimeout(timer); await enviar(); }
  return !pendente();
}
/** Troca de pessoa só depois de salvar tudo da atual. Recarrega a página para não misturar nada. */
export async function trocarPerfil(id) {
  if (!await salvarTudo()) return false;
  guardado.por('perfil', id);
  location.hash = '#/';
  location.reload();
  return true;
}
export async function mudarPerfil(m) {
  const r = await mandar('/api/perfis', { janela: JANELA, ...m });
  if (!r.ok) throw new Error('perfil');
  const d = await r.json();
  loja.perfis = d.perfis;
  return d.id;
}

export const todos = () => [...loja.itens.values()];
export const validos = () => todos().filter(completo);

addEventListener('pagehide', () => { if (pendente()) mandar('/api/mudancas', pacote(fila), { keepalive: true }).catch(() => {}); });

/** Sugestões: primeiro o que a pessoa mais usa, depois as comuns. */
export function sugestoes(campo, comuns, onde = loja.itens) {
  const conta = new Map();
  for (const l of onde.values()) if (l[campo]) conta.set(l[campo], (conta.get(l[campo]) || 0) + 1);
  const usadas = [...conta].sort((a, b) => b[1] - a[1]).map(([n]) => n);
  const vistas = new Set(usadas.map(semAcento));
  return [...usadas, ...comuns.filter((c) => !vistas.has(semAcento(c)))];
}
