import { loja, por, tirar, porConfig, validos, sugestoes } from './loja.js';
import { holerite, VINCULOS, LIMITE_DECLARAR } from './holerite.js';
import {
  hoje, mesDe, mesAno, nomeMes, andarMes, reais, numero, lerValor, lerData, dataBR, dataCurta, esc, novoId, avisar, ehSalario, LIXO, topoPagina, validarCampo,
} from './util.js';

const pct = (v) => `${(v * 100).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%`;
const vazia = () => ({ vinculo: 'clt', empresa: '', bruto: 0, dependentes: 0, vt: 0, idoso: false, itens: [] });

export function telaSalario(app, vista) {
  let mes = vista.mes;
  const folha = () => loja.config.folha || vazia();
  const f0 = folha();
  app.innerHTML = `${topoPagina('Salário')}
  <main class="p-corpo invest salario">
    <section aria-labelledby="t-sal"><h2 id="t-sal">Meu salário</h2>
      <form class="i-form" id="f-sal" novalidate>
        <label>Tipo<select name="vinculo">${Object.entries(VINCULOS).map(([k, n]) => `<option value="${k}">${n}</option>`).join('')}</select></label>
        <label><span id="r-empresa">Empresa</span><input name="empresa" list="d-emp" maxlength="120" autocomplete="off" value="${esc(f0.empresa)}"></label>
        <label>Valor bruto por mês (R$)<input name="bruto" inputmode="decimal" autocomplete="off" placeholder="0,00" value="${f0.bruto ? numero(f0.bruto) : ''}"></label>
        <label>Dependentes no IR<input name="dependentes" inputmode="numeric" maxlength="2" autocomplete="off" placeholder="0" value="${f0.dependentes || ''}"></label>
        <label data-v="clt aprendiz">Custo do vale-transporte (R$)<input name="vt" inputmode="decimal" autocomplete="off" placeholder="Deixe vazio se não usa" value="${f0.vt ? numero(f0.vt) : ''}"></label>
        <label class="i-check" data-v="aposentado"><input type="checkbox" name="idoso"${f0.idoso ? ' checked' : ''}><span>Tem 65 anos ou mais<small>Uma parte da aposentadoria fica isenta de IR.</small></span></label>
        <div class="i-botoes"><button class="botao" type="submit">Salvar salário</button></div>
      </form>
    </section>
    <div id="holerite"></div>
    <section aria-labelledby="t-item" id="s-item"><h2 id="t-item">Outros ganhos e descontos</h2>
      <p class="ajuda">Plano de saúde, vale-refeição, adiantamento, sindicato, horas extras, comissão. INSS, imposto de renda e vale-transporte já são calculados.</p>
      <form class="i-form" id="f-item" novalidate>
        <label>Nome<input name="nome" maxlength="80" autocomplete="off" placeholder="Ex.: Plano de saúde"></label>
        <label>O que é<select name="tipo"><option value="desconto">Desconto</option><option value="ganho">Ganho a mais</option></select></label>
        <label>O valor é<select name="modo"><option value="fixo">Igual todo mês</option><option value="variavel">Diferente a cada mês</option></select></label>
        <label>Em<select name="unidade"><option value="reais">Reais</option><option value="porcento">% do salário bruto</option></select></label>
        <label><span id="r-valor">Valor (R$)</span><input name="valor" inputmode="decimal" autocomplete="off" placeholder="0,00"></label>
        <label class="i-check"><input type="checkbox" name="conta"><span id="r-conta"></span></label>
        <div class="i-botoes"><button class="botao" type="submit">Adicionar</button></div>
      </form>
    </section>
    <div id="anual"></div>
  </main><datalist id="d-emp">${sugestoes('instituicao', []).map((n) => `<option value="${esc(n)}">`).join('')}</datalist>`;

  const fs = document.getElementById('f-sal').elements;
  const fi = document.getElementById('f-item').elements;
  fs.vinculo.value = f0.vinculo;

  function campos() {
    app.querySelectorAll('[data-v]').forEach((el) => { el.hidden = !el.dataset.v.split(' ').includes(fs.vinculo.value); });
    document.getElementById('r-empresa').textContent = fs.vinculo.value === 'aposentado' ? 'Quem paga' : 'Empresa';
  }
  function camposItem() {
    const ganho = fi.tipo.value === 'ganho';
    document.getElementById('r-valor').textContent = `${fi.unidade.value === 'porcento' ? 'Porcentagem (%)' : 'Valor (R$)'}${fi.modo.value === 'variavel' ? ` em ${nomeMes(mes)}` : ''}`;
    document.getElementById('r-conta').innerHTML = ganho ? 'Entra no INSS e no IR<small>Marque para hora extra, comissão e adicional. Desmarque para vale-refeição e reembolso.</small>' : 'Diminui o imposto de renda<small>Só para pensão alimentícia judicial ou previdência privada.</small>';
  }

  function desenhar() {
    const fo = folha();
    const alvo = document.getElementById('holerite');
    const anual = document.getElementById('anual');
    document.getElementById('s-item').hidden = !fo.bruto;
    if (!fo.bruto) {
      alvo.innerHTML = '<p class="i-vazio">Digite o valor bruto, que é o salário antes dos descontos. Ele aparece no holerite como “salário base” ou “vencimentos”.</p>';
      anual.innerHTML = '';
      return;
    }
    const h = holerite(fo, mes);
    const linha = (nome, det, v, sinal, extra = '') => `<tr><th scope="row">${nome}${det ? `<small>${det}</small>` : ''}</th><td class="${sinal > 0 ? 't-ganho' : ''}">${v === null ? '' : `${sinal > 0 ? '+' : '−'}\u00a0${reais(v)}`}</td><td class="i-acoes">${extra}</td></tr>`;
    const linhaItem = (i) => {
      const campo = i.modo === 'variavel' ? `<label class="so-mes">${i.unidade === 'porcento' ? '%' : 'R$'} em ${nomeMes(mes)}<input class="hoje-vale" data-item="${esc(i.id)}" inputmode="decimal" autocomplete="off" placeholder="0,00" value="${i.valores[mes] ? numero(i.valores[mes]) : ''}"></label>` : i.unidade === 'porcento' ? `${numero(i.valor)}% do bruto` : 'igual todo mês';
      return linha(esc(i.nome), campo, i.centavos, i.tipo === 'ganho' ? 1 : -1, `<button type="button" class="apagar" data-tirar="${esc(i.id)}" aria-label="Apagar ${esc(i.nome)}" title="Apagar">${LIXO}</button>`);
    };
    const irTexto = h.ir.imposto ? `${pct(h.ir.imposto / h.tributavel)} do salário, na prática${h.ir.reducao ? `. Já com ${reais(h.ir.reducao)} de redução` : ''}` : h.tributavel <= h.t.reducao.zera ? 'isento: até R$ 5.000,00 por mês não paga' : 'isento neste mês';
    const lanc = validos().filter((l) => ehSalario(l) && mesDe(l.data) === mes);
    const lancado = lanc.reduce((t, l) => t + l.centavos, 0);
    const dif = lancado - h.liquido;
    alvo.innerHTML = `<section aria-labelledby="t-hol"><div class="linha-titulo"><h2 id="t-hol">Holerite de ${mesAno(mes)}</h2><div class="h-mes"><button type="button" class="botao-2" data-anda="-1">Mês anterior</button><button type="button" class="botao-2" data-anda="1">Próximo mês</button></div></div>
      ${h.t.exata ? '' : `<p class="faixa">Usei as tabelas de INSS e IR de ${h.t.ano}. As de ${mes.slice(0, 4)} ainda não estão neste programa, então o valor pode mudar um pouco.</p>`}
      <table class="tabela holerite"><tbody>
        ${linha('Salário bruto', esc(fo.empresa), fo.bruto, 1)}${h.itens.filter((i) => i.tipo === 'ganho').map(linhaItem).join('')}
        ${fo.vinculo === 'clt' || fo.vinculo === 'aprendiz' ? linha('INSS', `${pct(h.inss / h.tributavel)} do salário, na prática`, h.inss, -1) : ''}
        ${linha('Imposto de renda', irTexto, h.ir.imposto, -1)}
        ${h.vt ? linha('Vale-transporte', h.vt < fo.vt ? 'limitado a 6% do salário' : 'custo total, menor que 6% do salário', h.vt, -1) : ''}
        ${h.itens.filter((i) => i.tipo === 'desconto').map(linhaItem).join('')}
      </tbody><tfoot><tr><th scope="row">Líquido, o que cai na conta</th><td>${reais(h.liquido)}</td><td></td></tr></tfoot></table>
      ${h.fgts ? `<p class="ajuda">FGTS: a empresa deposita ${reais(h.fgts)} numa conta sua na Caixa. Não sai do seu salário.</p>` : ''}
      ${lanc.length ? `<p class="faixa">Salário de ${nomeMes(mes)} já lançado: ${reais(lancado)}. ${dif === 0 ? 'É igual ao calculado.' : `São ${reais(Math.abs(dif))} a ${dif > 0 ? 'mais' : 'menos'} que o calculado. Compare com o holerite da empresa: pode faltar algum ganho ou desconto aqui.`}</p>`
    : `<form class="h-lancar" novalidate><label>Data em que caiu<input name="data" maxlength="10" autocomplete="off" placeholder="dd/mm/aaaa" value="${mes === mesDe(hoje()) ? dataBR(hoje()) : ''}"></label><button class="botao" type="submit">Lançar ${reais(h.liquido)} na planilha</button></form>`}
    </section>`;

    const ano = h.tributavel * 12;
    const passa = ano > LIMITE_DECLARAR.centavos;
    anual.innerHTML = `<section aria-labelledby="t-ano-ir"><h2 id="t-ano-ir">Declaração do imposto de renda</h2>
      <p class="a-texto">Recebendo assim o ano inteiro, seriam <b>${reais(ano)}</b> de rendimentos tributáveis${h.ir.imposto ? ` e <b>${reais(h.ir.imposto * 12)}</b> de IR descontado em folha` : ', sem IR descontado em folha'}. ${passa ? `Isso passa de ${reais(LIMITE_DECLARAR.centavos)}, o limite que obrigou a declarar em ${LIMITE_DECLARAR.ano}. Conte com a declaração.` : `Isso fica abaixo de ${reais(LIMITE_DECLARAR.centavos)}, o limite que obrigou a declarar em ${LIMITE_DECLARAR.ano}. Só pelo salário, você não seria obrigado.`}</p>
      <ul class="a-lista"><li>Não pagar imposto não dispensa de declarar. Bens acima de R$ 800 mil, vendas na bolsa e outras rendas também podem obrigar.</li>
      <li>A Receita publica as regras e as datas todo ano, em geral em março. Em 2026, o prazo foi de 23 de março a 29 de maio. A tela principal lembra você de março a maio.</li></ul>
      <p class="ajuda">Este cálculo é uma estimativa do holerite mensal e não substitui o da empresa nem um contador. Férias, 13º e rescisão têm conta própria.</p></section>`;

    alvo.querySelectorAll('[data-anda]').forEach((b) => { b.onclick = () => { mes = andarMes(mes, Number(b.dataset.anda)); camposItem(); desenhar(); }; });
    alvo.querySelectorAll('[data-item]').forEach((el) => {
      el.onfocus = () => el.select();
      el.onkeydown = (e) => { if (e.key === 'Enter') el.blur(); };
      el.onchange = () => {
        const v = el.value.trim() ? lerValor(el.value) : 0;
        if (v === null || v < 0) { avisar('Não entendi esse valor. Digite só números, como 1.250,90.'); return; }
        const a = folha();
        porConfig({ folha: { ...a, itens: a.itens.map((i) => (i.id === el.dataset.item ? { ...i, valores: { ...i.valores, [mes]: v } } : i)) } });
        desenhar();
      };
    });
    alvo.querySelectorAll('[data-tirar]').forEach((b) => {
      b.onclick = () => {
        const a = folha();
        const i = a.itens.find((x) => x.id === b.dataset.tirar);
        porConfig({ folha: { ...a, itens: a.itens.filter((x) => x !== i) } });
        desenhar();
        avisar(`Apagado: ${i.nome}`, 'Desfazer', () => { const n = folha(); porConfig({ folha: { ...n, itens: [...n.itens, i] } }); if (alvo.isConnected) desenhar(); });
      };
    });
    const fl = alvo.querySelector('.h-lancar');
    if (fl) {
      fl.onsubmit = (e) => {
        e.preventDefault();
        const data = lerData(fl.elements.data.value, mes);
        validarCampo(fl.elements.data, Boolean(data));
        if (!data) { fl.elements.data.focus(); avisar('Digite a data como 30/12/2026.'); return; }
        if (h.liquido <= 0) { avisar('Os descontos passam do salário. Confira os valores.'); return; }
        const l = { id: novoId(), data, tipo: 'ganho', natureza: 'Salário', instituicao: fo.empresa, centavos: h.liquido, descricao: `Líquido de ${mesAno(mes)}. Bruto ${reais(h.ganhos)}, descontos ${reais(h.descontos)}` };
        por(l);
        desenhar();
        avisar(`Salário de ${reais(l.centavos)} lançado em ${dataCurta(data)}.`, 'Desfazer', () => { tirar(l.id); if (alvo.isConnected) desenhar(); });
      };
    }
  }

  document.getElementById('f-sal').onsubmit = (e) => {
    e.preventDefault();
    const bruto = lerValor(fs.bruto.value);
    const vt = fs.vt.value.trim() ? lerValor(fs.vt.value) : 0;
    const dep = fs.dependentes.value.trim() || '0';
    const erro = [[fs.bruto, bruto > 0, 'Digite o salário bruto só com números, como 2.500,00.'], [fs.dependentes, /^\d{1,2}$/.test(dep) && Number(dep) <= 20, 'Digite quantos dependentes, só com números.'], [fs.vt, vt !== null && vt >= 0, 'Digite o custo do vale-transporte só com números.']]
      .map((x) => { validarCampo(x[0], x[1]); return x; }).find((x) => !x[1]);
    if (erro) { erro[0].focus(); avisar(erro[2]); return; }
    porConfig({ folha: { ...folha(), vinculo: fs.vinculo.value, empresa: fs.empresa.value.trim(), bruto, vt, dependentes: Number(dep), idoso: fs.idoso.checked } });
    desenhar();
    avisar('Salário salvo.');
  };
  document.getElementById('f-item').onsubmit = (e) => {
    e.preventDefault();
    const nome = fi.nome.value.trim();
    const variavel = fi.modo.value === 'variavel';
    const v = fi.valor.value.trim() ? lerValor(fi.valor.value) : variavel ? 0 : null;
    const ok = v !== null && v >= 0 && (variavel || v > 0) && (fi.unidade.value === 'reais' || v <= 10000);
    validarCampo(fi.nome, Boolean(nome)); validarCampo(fi.valor, ok);
    if (!nome || !ok) { (nome ? fi.valor : fi.nome).focus(); avisar(nome ? 'Confira o valor. Digite só números, como 89,90.' : 'Escreva o nome.'); return; }
    const a = folha();
    porConfig({ folha: { ...a, itens: [...a.itens, { id: novoId(), nome, tipo: fi.tipo.value, modo: fi.modo.value, unidade: fi.unidade.value, valor: variavel ? 0 : v, conta: fi.conta.checked, valores: variavel && v ? { [mes]: v } : {} }] } });
    e.target.reset();
    camposItem();
    desenhar();
    avisar(`${nome} adicionado ao holerite.`);
  };
  fs.vinculo.onchange = campos;
  fi.tipo.onchange = () => { fi.conta.checked = fi.tipo.value === 'ganho'; camposItem(); };
  fi.modo.onchange = camposItem; fi.unidade.onchange = camposItem;
  campos(); camposItem(); desenhar();
  return null;
}
