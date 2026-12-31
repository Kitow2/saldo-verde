// Cálculo da folha. Tabelas oficiais por ano; sem tabela do ano, usa a mais recente e a tela avisa.
// INSS 2026: Portaria Interministerial MPS/MF nº 13, de 09/01/2026.
// IR 2026: tabela mensal da Lei nº 15.191/2025 e redução da Lei nº 15.270/2025.
const TABELAS = {
  2026: {
    inss: [[162100, 0.075], [290284, 0.09], [435427, 0.12], [847555, 0.14]],
    ir: [[242880, 0, 0], [282665, 0.075, 18216], [375105, 0.15, 39416], [466468, 0.225, 67549], [Infinity, 0.275, 90873]],
    dependente: 18959, simplificado: 60720, isencao65: 190398,
    reducao: { zera: 500000, ate: 735000, fixo: 97862, fator: 0.133145 },
  },
};
/** Limite de rendimentos tributáveis que obrigou a declarar em 2026 (ano-base 2025). O de 2027 ainda não saiu. */
export const LIMITE_DECLARAR = { ano: 2026, centavos: 3558400 };

export const VINCULOS = { clt: 'Carteira assinada (CLT)', aprendiz: 'Jovem aprendiz', estagio: 'Estágio', aposentado: 'Aposentadoria ou pensão do INSS' };

export function tabelaDe(mes) {
  const ano = Number(mes.slice(0, 4));
  const anos = Object.keys(TABELAS).map(Number).sort((a, b) => a - b);
  const usado = anos.filter((a) => a <= ano).pop() || anos[0];
  return { ...TABELAS[usado], ano: usado, exata: usado === ano };
}

/** INSS progressivo: cada alíquota só incide sobre a parte do salário dentro da faixa. */
export function calcularInss(base, t) {
  let de = 0;
  let total = 0;
  for (const [ate, aliquota] of t.inss) {
    if (base > de) total += (Math.min(base, ate) - de) * aliquota;
    de = ate;
  }
  return Math.round(total);
}

/** IR na fonte: usa a dedução que for melhor para a pessoa e depois aplica a redução de 2026. */
export function calcularIr(rendimento, deducoes, t) {
  const usada = Math.max(deducoes, t.simplificado);
  const base = Math.max(0, rendimento - usada);
  const [, aliquota, deduzir] = t.ir.find(([ate]) => base <= ate);
  const cheio = Math.max(0, Math.round(base * aliquota - deduzir));
  const r = t.reducao;
  const reducao = rendimento <= r.zera ? cheio : rendimento <= r.ate ? Math.min(cheio, Math.max(0, Math.round(r.fixo - r.fator * rendimento))) : 0;
  return { base, aliquota, cheio, reducao, simplificado: deducoes < t.simplificado, imposto: cheio - reducao };
}

export function valorItem(item, folha, mes) {
  const v = item.modo === 'variavel' ? item.valores[mes] : item.valor;
  if (!v) return 0;
  return item.unidade === 'porcento' ? Math.round((folha.bruto * v) / 10000) : v;
}

export function holerite(folha, mes) {
  const t = tabelaDe(mes);
  const itens = folha.itens.map((i) => ({ ...i, centavos: valorItem(i, folha, mes) }));
  const soma = (f) => itens.filter(f).reduce((s, i) => s + i.centavos, 0);
  const contrato = folha.vinculo === 'clt' || folha.vinculo === 'aprendiz';
  const tributavel = folha.bruto + soma((i) => i.tipo === 'ganho' && i.conta);
  const inss = contrato ? calcularInss(tributavel, t) : 0;
  const isento = folha.vinculo === 'aposentado' && folha.idoso ? Math.min(t.isencao65, tributavel) : 0;
  const ir = calcularIr(tributavel - isento, inss + folha.dependentes * t.dependente + soma((i) => i.tipo === 'desconto' && i.conta), t);
  // Vale-transporte: até 6% do salário básico, e nunca mais do que o custo real.
  const vt = contrato && folha.vt ? Math.min(folha.vt, Math.round(folha.bruto * 0.06)) : 0;
  const ganhos = folha.bruto + soma((i) => i.tipo === 'ganho');
  const descontos = inss + ir.imposto + vt + soma((i) => i.tipo === 'desconto');
  return {
    t, itens, tributavel: tributavel - isento, inss, ir, vt, ganhos, descontos, liquido: ganhos - descontos,
    fgts: contrato ? Math.round(tributavel * (folha.vinculo === 'aprendiz' ? 0.02 : 0.08)) : 0,
  };
}
