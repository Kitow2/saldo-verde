export const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const SEMANA = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const p2 = (n) => String(n).padStart(2, '0');

export function hoje() {
  const d = new Date();
  return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
}
export const mesDe = (data) => data.slice(0, 7);
export const diaDe = (data) => Number(data.slice(8, 10));
export const diasNoMes = (mes) => { const [a, m] = mes.split('-').map(Number); return new Date(a, m, 0).getDate(); };
export const andarMes = (mes, n) => { const [a, m] = mes.split('-').map(Number); const d = new Date(a, m - 1 + n, 1); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}`; };
export const nomeMes = (mes) => MESES[Number(mes.slice(5, 7)) - 1];
export const mesAno = (mes) => `${nomeMes(mes)} de ${mes.slice(0, 4)}`;
export const dataCurta = (data) => `${data.slice(8, 10)}/${data.slice(5, 7)}`;
export const diaDaSemana = (data) => { const [a, m, d] = data.split('-').map(Number); return SEMANA[new Date(a, m - 1, d).getDay()]; };
export const naDia = (mes, d) => `${mes}-${p2(d)}`;

const fmt = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fmtCurto = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });
/** Centavos para "R$ 1.234,56". Negativo fica "R$-1.234,56". */
export const reais = (c) => `R$${c < 0 ? '-' : '\u00a0'}${fmt.format(Math.abs(c) / 100)}`;
/** Resultado de um período: "Sobrou" ou, se negativo, "Saldo" com o valor em vermelho. */
export const nomeSaldo = (c) => (c < 0 ? 'Saldo' : 'Sobrou');
export const saldoHtml = (c) => `<b${c < 0 ? ' class="negativo"' : ''}>${reais(c)}</b>`;
export const numero = (c) => fmt.format(c / 100);
export const curto = (c) => {
  const v = Math.abs(c) / 100;
  const s = c < 0 ? '−' : '';
  return v >= 1000 ? `${s}${fmtCurto.format(v / 1000)} mil` : `${s}${fmtCurto.format(v)}`;
};

/** Lê "1.234,56", "1234,5", "R$ 1.234", "12.50". Devolve centavos com sinal, ou null. */
export function lerValor(t) {
  let s = String(t).replace(/r\$/i, '').replace(/[\s\u00a0]/g, '').replace('−', '-');
  if (!s) return null;
  const neg = /^-|^\(.*\)$/.test(s);
  s = s.replace(/^[-+(]+|\)$/g, '');
  if (!/^[\d.,]+$/.test(s) || !/\d/.test(s)) return null;
  const v = s.lastIndexOf(',');
  const p = s.lastIndexOf('.');
  if (v > p) s = s.replace(/\./g, '').replace(',', '.');
  else if (v >= 0) s = s.replace(/,/g, '');
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  const n = Math.round(Number(s) * 100);
  if (!Number.isSafeInteger(n)) return null;
  return neg ? -n : n;
}

/** Lê "31/12/2026", "31/12/26", "31/12" ou "2026-12-31". Devolve AAAA-MM-DD, ou ''. */
export const dataBR = (data) => data.split('-').reverse().join('/');
/** Com mesRef, aceita também só o dia ("5") ou só números ("3112", "31122026"). */
export function lerData(t, mesRef) {
  let s = String(t).trim();
  if (mesRef && /^\d{1,2}$/.test(s)) s = `${s}/${mesRef.slice(5, 7)}/${mesRef.slice(0, 4)}`;
  else if (mesRef && /^(\d{4}|\d{6}|\d{8})$/.test(s)) s = [s.slice(0, 2), s.slice(2, 4), s.slice(4)].filter(Boolean).join('/');
  let a, m, d;
  let r = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (r) [, a, m, d] = r.map(Number);
  else {
    r = s.match(/^(\d{1,2})[/.-](\d{1,2})(?:[/.-](\d{2}|\d{4}))?$/);
    if (!r) return '';
    d = Number(r[1]); m = Number(r[2]);
    a = r[3] ? Number(r[3]) : Number((mesRef || hoje()).slice(0, 4));
    if (a < 100) a += 2000;
  }
  const o = new Date(a, m - 1, d);
  if (o.getMonth() !== m - 1 || o.getDate() !== d) return '';
  return `${a}-${p2(m)}-${p2(d)}`;
}

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ESC[c]);
export const semAcento = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
export const novoId = () => `l-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
export const completo = (l) => Boolean(l.data && l.centavos);
export const soma = (ls, tipo) => ls.reduce((t, l) => t + (l.tipo === tipo ? l.centavos : 0), 0);
export const LAPIS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19l1-4L16.5 4.5l3 3L9 18z"/></svg>';
export const LIXO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h14M10 7V4.5h4V7M7 7l.8 12.5h8.4L17 7M10.3 10.5v5.5M13.7 10.5v5.5"/></svg>';
export const VOLTAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
export const topoPagina = (titulo) => `
  <header class="p-topo"><div class="p-topo-linha">
    <a class="voltar" href="#/">${VOLTAR}Voltar ao painel</a><h1>${titulo}</h1><div class="p-direita"><span id="estado" class="estado" role="status"></span><div class="perfil" id="perfil"></div></div>
  </div></header>`;
export const ehSalario = (l) => l.tipo === 'ganho' && semAcento(l.natureza).startsWith('salario');

let tempo;
/** Mensagem curta no rodapé, com ação opcional (ex.: Desfazer). */
export function avisar(texto, acao, fazer) {
  const el = document.getElementById('aviso');
  clearTimeout(tempo);
  el.textContent = '';
  const s = document.createElement('span');
  s.textContent = texto;
  el.append(s);
  if (acao) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = acao;
    b.onclick = () => { el.classList.remove('visivel'); fazer(); };
    el.append(b);
  }
  el.classList.add('visivel');
  tempo = setTimeout(() => el.classList.remove('visivel'), acao ? 9000 : 4000);
}
export const emDias = (a, b) => Math.round((Date.parse(`${b}T00:00Z`) - Date.parse(`${a}T00:00Z`)) / 864e5);
export const somarDias = (data, n) => new Date(Date.parse(`${data}T00:00Z`) + n * 864e5).toISOString().slice(0, 10);
/** Vencimento digitado sem ano ou só com o dia: vale a próxima vez que esse dia chega. */
export function lerVencimento(t) {
  const s = String(t).trim();
  const h = hoje();
  const d = lerData(s, mesDe(h));
  if (!d || d >= h) return d;
  if (/^\d{1,2}$/.test(s)) { const m = andarMes(mesDe(h), 1); return naDia(m, Math.min(Number(s), diasNoMes(m))); }
  if (/^\d{1,2}[/.-]\d{1,2}$/.test(s) || /^\d{4}$/.test(s)) return `${Number(d.slice(0, 4)) + 1}${d.slice(4)}`;
  return d;
}
export function validarCampo(el, ok) { if (ok) el.removeAttribute('aria-invalid'); else el.setAttribute('aria-invalid', 'true'); }
