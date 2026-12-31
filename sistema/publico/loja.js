import { completo, semAcento } from './util.js';

// Guarda os dados em memória e envia cada mudança ao arquivo no computador.
const JANELA = Math.random().toString(36).slice(2);
const CHAVE = 'mudancas-nao-salvas';
export const loja = { config: { saldoInicial: 0, rendimentos: {} }, itens: new Map(), inv: new Map(), estado: 'salvo' };
const ouvintes = { estado: () => {}, dados: () => {} };
export const ao = (ev, f) => { ouvintes[ev] = f; };

// Cada par: o que gravar e o que remover, para lançamentos e para investimentos.
const PARES = [['gravar', 'remover'], ['gravarInv', 'removerInv']];
const filaVazia = () => ({ gravar: new Map(), remover: new Set(), gravarInv: new Map(), removerInv: new Set(), config: null });
let fila = filaVazia();
let timer = null;
let enviando = false;

const pendente = () => PARES.some(([g, r]) => fila[g].size || fila[r].size) || fila.config !== null;
const pacote = (f) => ({
  gravar: [...f.gravar.values()], remover: [...f.remover], gravarInv: [...f.gravarInv.values()], removerInv: [...f.removerInv], config: f.config || undefined,
});
function estado(e) { loja.estado = e; ouvintes.estado(e); }
function rascunho() {
  try {
    if (pendente()) localStorage.setItem(CHAVE, JSON.stringify(pacote(fila)));
    else localStorage.removeItem(CHAVE);
  } catch (_) { /* sem armazenamento: segue só com o arquivo */ }
}

async function baixar() {
  const r = await fetch('/api/dados');
  if (!r.ok) throw new Error('dados');
  const d = await r.json();
  if (!Array.isArray(d.investimentos)) throw new Error('antigo');
  loja.config = d.config;
  loja.itens = new Map(d.lancamentos.map((l) => [l.id, l]));
  loja.inv = new Map(d.investimentos.map((l) => [l.id, l]));
}

export async function iniciar() {
  await baixar();
  try {
    const s = JSON.parse(localStorage.getItem(CHAVE) || 'null');
    if (s) {
      (s.gravar || []).forEach(por);
      (s.remover || []).forEach(tirar);
      (s.gravarInv || []).forEach(porInv);
      (s.removerInv || []).forEach(tirarInv);
      if (s.config) porConfig(s.config);
    }
  } catch (_) { /* rascunho ilegível */ }
  const fonte = new EventSource('/api/janela');
  fonte.onmessage = async (e) => {
    if (JSON.parse(e.data).de === JANELA || pendente() || enviando) return;
    try { await baixar(); ouvintes.dados(); } catch (_) { /* tenta na próxima */ }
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

async function enviar() {
  if (enviando || !pendente()) return;
  enviando = true;
  const lote = fila;
  fila = filaVazia();
  try {
    const r = await fetch('/api/mudancas', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ janela: JANELA, ...pacote(lote) }),
    });
    if (!r.ok) throw new Error('gravar');
    enviando = false;
    rascunho();
    if (pendente()) agendar(0); else estado('salvo');
  } catch (e) {
    enviando = false;
    // Devolve o lote à fila sem passar por cima de edições mais novas.
    for (const [g, r] of PARES) {
      for (const [id, l] of lote[g]) if (!fila[g].has(id) && !fila[r].has(id)) fila[g].set(id, l);
      for (const id of lote[r]) if (!fila[g].has(id)) fila[r].add(id);
    }
    fila.config = fila.config || lote.config;
    rascunho();
    estado(e.message === 'gravar' ? 'erro' : 'desligado');
    clearTimeout(timer);
    timer = setTimeout(enviar, 3000);
  }
}

export function por(l) { loja.itens.set(l.id, l); fila.remover.delete(l.id); fila.gravar.set(l.id, l); agendar(); }
export function tirar(id) { loja.itens.delete(id); fila.gravar.delete(id); fila.remover.add(id); agendar(); }
export function porInv(l) { loja.inv.set(l.id, l); fila.removerInv.delete(l.id); fila.gravarInv.set(l.id, l); agendar(); }
export function tirarInv(id) { loja.inv.delete(id); fila.gravarInv.delete(id); fila.removerInv.add(id); agendar(); }
export function porConfig(c) { loja.config = { ...loja.config, ...c }; fila.config = { ...fila.config, ...c }; agendar(); }

export const todos = () => [...loja.itens.values()];
export const validos = () => todos().filter(completo);

addEventListener('pagehide', () => {
  if (!pendente()) return;
  fetch('/api/mudancas', {
    method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ janela: JANELA, ...pacote(fila) }),
  }).catch(() => {});
});

/** Sugestões: primeiro o que a pessoa mais usa, depois as comuns. */
export function sugestoes(campo, comuns, onde = loja.itens) {
  const conta = new Map();
  for (const l of onde.values()) if (l[campo]) conta.set(l[campo], (conta.get(l[campo]) || 0) + 1);
  const usadas = [...conta].sort((a, b) => b[1] - a[1]).map(([n]) => n);
  const vistas = new Set(usadas.map(semAcento));
  return [...usadas, ...comuns.filter((c) => !vistas.has(semAcento(c)))];
}
