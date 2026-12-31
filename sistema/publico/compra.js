import { situacao, avaliar } from './contas.js';
import { reais, numero, lerValor, dataCurta, topoPagina, validarCampo } from './util.js';

const ICONE = {
  verde: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7"/></svg>',
  amarelo: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v9M12 18.5v.1"/></svg>',
  vermelho: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
};
const NOMES = { verde: 'Pode comprar', amarelo: 'Risco médio', vermelho: 'Risco alto' };
const pct = (v) => (!Number.isFinite(v) ? 'mais de 100%' : v > 0 && v < 0.01 ? 'menos de 1%' : `${Math.round(v * 100)}%`);
const memoria = { preco: '', vezes: '1', previsto: null };

export function telaCompra(app) {
  const s = situacao();
  const previstoInicial = memoria.previsto === null ? s.previsto : memoria.previsto;
  app.innerHTML = `${topoPagina('Posso comprar?')}
  <main class="p-corpo compra">
    <form class="c-form" novalidate>
      <label class="c-preco">Valor do produto
        <span class="cifra"><i>R$</i><input id="preco" inputmode="decimal" autocomplete="off" placeholder="0,00" value="${memoria.preco}"></span></label>
      <label>Como vai pagar
        <select id="vezes">${Array.from({ length: 24 }, (_, i) => `<option value="${i + 1}">${i ? `Em ${i + 1} vezes` : 'À vista'}</option>`).join('')}</select></label>
      <label>Gastos até o próximo salário
        <span class="cifra"><i>R$</i><input id="previsto" inputmode="decimal" autocomplete="off" value="${numero(previstoInicial)}" aria-describedby="a-previsto"></span></label>
      <p id="a-previsto" class="ajuda">${s.poucos ? `Estimei pelos gastos que você já lançou, mas ainda há poucos dias na planilha. Corrija com o que você espera gastar até ${dataCurta(s.salario)}.` : `Estimado pela média dos seus últimos meses até ${dataCurta(s.salario)}. Corrija se souber o valor certo.`}${s.fixas ? ` Já conta ${reais(s.fixas)} de contas fixas a pagar.` : ''}</p>
    </form>
    <div id="resultado" aria-live="polite"></div>
    <section class="regras" aria-labelledby="t-regras"><h2 id="t-regras">Como o risco é calculado</h2>
      <table class="tabela"><thead><tr><th scope="col">O que é conferido</th><th scope="col">${selo('verde')}</th><th scope="col">${selo('amarelo')}</th><th scope="col">${selo('vermelho')}</th></tr></thead><tbody>
        <tr><th scope="row">Quanto a compra pesa no seu saldo</th><td>até 10%</td><td>de 10% a 30%</td><td>mais de 30%</td></tr>
        <tr><th scope="row">Dinheiro que sobra até o próximo salário</th><td>cobre os gastos com folga de 20%</td><td>cobre, mas sem folga</td><td>não cobre</td></tr>
        <tr><th scope="row">Se parcelar: empréstimos e parcelas sobre o que você ganha</th><td>até 20%</td><td>de 20% a 30%</td><td>mais de 30%</td></tr>
      </tbody></table>
      <p class="ajuda">Vale sempre o pior resultado. São regras gerais de organização financeira, para ajudar você a pensar: não garantem que a compra é uma boa ideia nem conhecem contas que você não lançou.</p>
    </section>
  </main>`;
  const preco = document.getElementById('preco');
  const vezes = document.getElementById('vezes');
  const previsto = document.getElementById('previsto');
  const alvo = document.getElementById('resultado');
  vezes.value = memoria.vezes;

  function calcular() {
    memoria.preco = preco.value.replace(/["<>&]/g, '');
    memoria.vezes = vezes.value;
    const p = lerValor(preco.value);
    const g = previsto.value.trim() ? lerValor(previsto.value) : 0;
    validarCampo(preco, !preco.value.trim() || p > 0);
    validarCampo(previsto, g !== null && g >= 0);
    if (g === null || g < 0) { alvo.innerHTML = '<p class="c-vazio">Digite os gastos só com números, como 350,00.</p>'; return; }
    const n = Number(vezes.value);
    const r = avaliar(s, p > 0 ? p : 0, n, g);
    const lim = `<p>Com seu saldo de hoje, ${reais(s.saldo)}, ${r.limites.verde > 0 ? `<b>até ${reais(r.limites.verde)}</b> fica no verde${r.limites.amarelo > r.limites.verde ? ` e até ${reais(r.limites.amarelo)} fica no amarelo` : ''}` : r.limites.amarelo > 0 ? `nada fica no verde agora; até ${reais(r.limites.amarelo)} fica no amarelo` : 'qualquer compra agora é de risco alto'}${n > 1 ? ', por parcela' : ''}.</p>`;
    if (!(p > 0)) {
      alvo.innerHTML = `<div class="c-vazio">${preco.value.trim() ? '<p>Não entendi o valor do produto. Digite só números, como 199,90.</p>' : '<p>Digite o valor do produto para ver o risco.</p>'}${lim}</div>`;
      return;
    }
    const peso = r.itens[0].peso;
    const sobra = r.itens[1].sobra;
    const textos = {
      peso: s.saldo > 0 ? `${n > 1 ? 'A primeira parcela usa' : 'A compra usa'} ${pct(peso)} do seu saldo de ${reais(s.saldo)}.` : 'Você não tem saldo disponível hoje.',
      salario: sobra < 0 ? `Vão faltar ${reais(-sobra)} para seus gastos até o salário, em ${dataCurta(s.salario)}.` : `Pagando seus gastos até ${dataCurta(s.salario)}, ainda sobram ${reais(sobra)}.`,
      parcelas: r.itens[2] && (s.renda ? `Com esta parcela, empréstimos e parcelas levam ${pct(r.itens[2].parte)} do que você ganha por mês.` : 'Não há ganhos lançados para comparar com a parcela.'),
    };
    const frase = {
      verde: 'Cabe no seu saldo sem apertar o resto do mês.',
      amarelo: 'Dá para pagar, mas vai apertar. Se não for urgente, espere o próximo salário ou procure um preço menor.',
      vermelho: 'Essa compra pode deixar você sem dinheiro para o que precisa. O mais seguro é não comprar agora.',
    }[r.nivel];
    // A régua mostra onde o valor cai entre as três faixas.
    const fim = Math.max(r.limites.amarelo * 1.7, r.agora * 1.12, 1);
    const pos = (v) => `${Math.min(100, (v / fim) * 100).toFixed(2)}%`;
    alvo.innerHTML = `
      <section class="veredito v-${r.nivel}">
        <span class="v-icone">${ICONE[r.nivel]}</span>
        <div><h2>${NOMES[r.nivel]}</h2><p>${frase}</p></div>
        <p class="v-valor"><b>${reais(r.agora)}</b>${n > 1 ? `por mês, ${n} vezes` : 'à vista'}</p>
      </section>
      <div class="regua" aria-hidden="true">
        <div class="r-faixas"><i class="r-verde" style="width:${pos(r.limites.verde)}"></i><i class="r-amarelo" style="width:${pos(r.limites.amarelo - r.limites.verde)}"></i><i class="r-vermelho"></i></div>
        <span class="r-marca" style="left:${pos(r.agora)}"></span>
      </div>
      ${lim}
      <ul class="motivos">${r.itens.map((i) => `<li>${selo(i.nivel)}<span>${textos[i.id]}</span></li>`).join('')}</ul>
      ${reserva(s)}`;
  }
  preco.oninput = calcular;
  vezes.onchange = calcular;
  previsto.oninput = () => { memoria.previsto = lerValor(previsto.value) || 0; calcular(); };
  previsto.onfocus = () => previsto.select();
  app.querySelector('form').onsubmit = (e) => e.preventDefault();
  calcular();
  preco.focus();
  return null;
}

const selo = (n) => `<span class="selo s-${n}">${ICONE[n]}${NOMES[n]}</span>`;
function reserva(s) {
  if (!s.gastoMensal) return '';
  const m = s.reserva / s.gastoMensal;
  if (m >= 3) return `<p class="ajuda">Sua reserva de emergência cobre ${m >= 12 ? 'mais de 12' : Math.floor(m)} meses de gastos.</p>`;
  return `<p class="ajuda">${s.reserva > 0 ? `Sua reserva de emergência cobre ${m < 1 ? 'menos de 1 mês' : Math.floor(m) === 1 ? '1 mês' : `${Math.floor(m)} meses`} de gastos.` : 'Você ainda não tem uma reserva de emergência em Investimentos.'} A referência mais comum é guardar de 3 a 6 meses, cerca de ${reais(s.gastoMensal * 3)} para começar.</p>`;
}
