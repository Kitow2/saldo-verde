import { loja, validos, porConfig } from './loja.js';
import { hoje, mesDe, diaDe, diasNoMes, andarMes, naDia, reais, semAcento, soma, ehSalario } from './util.js';

/* ---------- saldo ---------- */
/** Tudo que mexe no saldo: lançamentos e dinheiro que foi para investimentos ou voltou deles. */
export function efeitos() {
  const inv = [...loja.inv.values()].filter((i) => i.noSaldo && i.data && i.centavos).map((i) => ({
    data: i.data, centavos: i.centavos, investimento: true, instituicao: i.instituicao,
    tipo: i.movimento === 'aporte' ? 'gasto' : 'ganho',
    natureza: `${i.movimento === 'aporte' ? 'Investido em' : 'Resgate de'} ${i.nome}`,
  }));
  return [...validos(), ...inv];
}
export const saldoEm = (data) => efeitos().reduce((t, l) => (l.data <= data ? t + (l.tipo === 'ganho' ? l.centavos : -l.centavos) : t), loja.config.saldoInicial);

/** O engano mais comum: pôr o salário no saldo inicial e lançar de novo na planilha. */
export function faixaDuplicado() {
  const s = loja.config.saldoInicial;
  const igual = s > 0 && validos().find((l) => l.tipo === 'ganho' && l.centavos === s);
  if (!igual) return '';
  return `<p class="faixa">O saldo inicial (${reais(s)}) é igual ao ganho “${igual.natureza.replace(/[<>&"]/g, '') || 'sem natureza'}” que você lançou. Se for o mesmo dinheiro, ele está contando duas vezes. <button type="button" class="elo">Zerar saldo inicial</button></p>`;
}
export function ligarDuplicado(el, depois) {
  const b = el.querySelector('.elo');
  if (b) b.onclick = () => { porConfig({ saldoInicial: 0 }); depois(); };
}

/* ---------- investimentos ---------- */
export const RESERVA = 'Reserva de emergência';
export const chaveInv = (i) => `${semAcento(i.nome)}|${semAcento(i.instituicao)}`;
export function carteira() {
  const g = new Map();
  for (const i of [...loja.inv.values()].filter((x) => x.data && x.centavos).sort((a, b) => a.data.localeCompare(b.data))) {
    const k = chaveInv(i);
    const x = g.get(k) || { chave: k, investido: 0 };
    Object.assign(x, { nome: i.nome, instituicao: i.instituicao, classe: i.classe });
    x.investido += i.movimento === 'aporte' ? i.centavos : -i.centavos;
    g.set(k, x);
  }
  const itens = [...g.values()].map((x) => {
    const r = (loja.config.rendimentos || {})[x.chave];
    return { ...x, rende: r ? r.centavos : 0, atualizado: r ? r.data : '', valor: x.investido + (r ? r.centavos : 0) };
  }).sort((a, b) => b.valor - a.valor);
  const t = (c) => itens.reduce((s, x) => s + x[c], 0);
  return { itens, investido: t('investido'), rende: t('rende'), valor: t('valor'), reserva: itens.filter((x) => x.classe === RESERVA).reduce((s, x) => s + x.valor, 0) };
}

/* ---------- posso comprar? ---------- */
export const REGRAS = { verde: 0.10, amarelo: 0.30, folga: 0.20, dividaVerde: 0.20, dividaAmarela: 0.30 };

/** Primeiro dia da próxima semana de salário (última semana do mês). */
export function proximoSalario(dia = hoje()) {
  const mes = mesDe(dia);
  const janela = (m) => naDia(m, diasNoMes(m) - 6);
  if (validos().some((l) => ehSalario(l) && mesDe(l.data) === mes && l.data <= dia)) return janela(andarMes(mes, 1));
  if (dia < janela(mes)) return janela(mes);
  return dia < naDia(mes, diasNoMes(mes)) ? naDia(mes, diasNoMes(mes)) : janela(andarMes(mes, 1));
}
const emDias = (a, b) => Math.round((Date.parse(`${b}T00:00Z`) - Date.parse(`${a}T00:00Z`)) / 864e5);

/** Retrato do momento: saldo, gastos e ganhos típicos de um mês e dias até o salário. */
export function situacao() {
  const h = hoje();
  const atual = mesDe(h);
  const ls = validos().filter((l) => l.data <= h);
  let meses = [...new Set(ls.map((l) => mesDe(l.data)))].filter((m) => m < atual).sort().slice(-3);
  const poucos = !ls.length || emDias(ls.reduce((m, l) => (l.data < m ? l.data : m), h), h) < 28;
  if (!meses.length || poucos) meses = [atual, ...meses];
  const media = (tipo) => Math.round(soma(ls.filter((l) => meses.includes(mesDe(l.data))), tipo) / (poucos ? 1 : meses.length));
  const doMes = (l) => meses.includes(mesDe(l.data));
  const dividas = Math.round(soma(ls.filter((l) => doMes(l) && /emprestimo|parcela|financiamento/.test(semAcento(l.natureza))), 'gasto') / (poucos ? 1 : meses.length));
  const salario = proximoSalario(h);
  const dias = Math.max(1, emDias(h, salario));
  const gastoMensal = media('gasto');
  const marcados = soma(validos().filter((l) => l.data > h && l.data < salario), 'gasto');
  return {
    saldo: saldoEm(h), gastoMensal, renda: media('ganho'), dividas, dias, salario, poucos,
    previsto: Math.max(marcados, Math.round((gastoMensal * Math.min(dias, 31)) / 30)), reserva: carteira().reserva,
  };
}

/**
 * Risco de uma compra. A nota final é a pior entre as conferências:
 * peso no saldo (10% / 30%), dinheiro até o salário e, se parcelado, parcelas sobre a renda (20% / 30%).
 */
export function avaliar(s, preco, vezes, previsto) {
  const agora = Math.ceil(preco / vezes);
  const saldo = Math.max(0, s.saldo);
  const limites = {
    verde: Math.max(0, Math.floor(Math.min(saldo * REGRAS.verde, saldo - previsto * (1 + REGRAS.folga)))),
    amarelo: Math.max(0, Math.floor(Math.min(saldo * REGRAS.amarelo, saldo - previsto))),
  };
  if (vezes > 1) {
    limites.verde = Math.max(0, Math.min(limites.verde, Math.floor(s.renda * REGRAS.dividaVerde) - s.dividas));
    limites.amarelo = Math.max(0, Math.min(limites.amarelo, Math.floor(s.renda * REGRAS.dividaAmarela) - s.dividas));
  }
  limites.verde = Math.min(limites.verde, limites.amarelo);
  const nivel = (v, a, b) => (v <= a ? 'verde' : v <= b ? 'amarelo' : 'vermelho');
  const peso = saldo ? agora / saldo : Infinity;
  const sobra = s.saldo - agora - previsto;
  const itens = [
    { id: 'peso', nivel: saldo ? nivel(agora, Math.floor(saldo * REGRAS.verde), Math.floor(saldo * REGRAS.amarelo)) : 'vermelho', peso },
    { id: 'salario', nivel: sobra < 0 ? 'vermelho' : sobra < previsto * REGRAS.folga ? 'amarelo' : 'verde', sobra },
  ];
  if (vezes > 1) {
    const parte = s.renda ? (s.dividas + agora) / s.renda : Infinity;
    itens.push({ id: 'parcelas', nivel: nivel(parte, REGRAS.dividaVerde, REGRAS.dividaAmarela), parte });
  }
  const ordem = ['verde', 'amarelo', 'vermelho'];
  return { agora, limites, itens, nivel: ordem[Math.max(...itens.map((i) => ordem.indexOf(i.nivel)))] };
}
