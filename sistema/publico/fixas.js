import { loja, por, tirar, porConta, tirarConta, sugestoes, validos } from './loja.js';
import { aPagar, parcelasPagas, valorCheio, comDesconto, textoVence, textoDesconto } from './contas.js';
import {
  hoje, mesDe, diaDe, diasNoMes, naDia, nomeMes, reais, numero, lerValor, lerData, lerVencimento, dataBR, dataCurta, esc, novoId, avisar, LIXO, LAPIS, topoPagina, validarCampo,
} from './util.js';

const NATUREZAS = ['Energia', 'Água', 'Internet', 'Celular', 'Aluguel', 'Condomínio', 'Terreno', 'Empréstimo', 'Financiamento', 'Fatura do cartão', 'Assinaturas', 'Educação', 'Saúde', 'Impostos', 'Outros'];
const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;

/* ---------- pagar ---------- */
/** Janela para confirmar o pagamento. Chama `depois` quando algo muda. */
export function abrirPagamento(o, depois) {
  const c = o.conta;
  const lancs = validos();
  const cheio = valorCheio(c, lancs);
  const varia = c.valor === 'variavel';
  const j = document.createElement('dialog');
  j.className = 'janela';
  j.innerHTML = `<form novalidate>
    <h2>Pagar ${esc(c.nome)}</h2>
    <p class="ajuda">Vencimento ${dataBR(o.vence)}${o.parcela ? `, parcela ${o.parcela} de ${c.parcelas}` : ''}</p>
    <label>Data do pagamento<input name="data" maxlength="10" autocomplete="off" value="${dataBR(hoje())}"></label>
    <label>Valor pago (R$)<input name="valor" inputmode="decimal" autocomplete="off" placeholder="${varia && cheio ? `Costuma ser ${numero(cheio)}` : '0,00'}"></label>
    <p class="ajuda" id="j-desconto"></p>
    <label class="i-check"><input type="checkbox" name="lancar" checked><span>Lançar na planilha e descontar do saldo<small>Desmarque se você já anotou esse pagamento.</small></span></label>
    <div class="j-botoes"><button type="button" class="botao-2">Cancelar</button><button type="submit" class="botao">Registrar pagamento</button></div>
  </form>`;
  document.body.append(j);
  const f = j.querySelector('form').elements;
  let mexeu = false;
  const dataPaga = () => lerData(f.data.value, mesDe(hoje()));
  function sugerir() {
    const d = dataPaga();
    const v = d ? comDesconto(c, o.vence, cheio, d) : cheio;
    if (!varia && !mexeu) f.valor.value = v ? numero(v) : '';
    j.querySelector('#j-desconto').textContent = !c.desconto || !d ? '' : v < cheio ? `Com desconto de ${reais(cheio - v)} por pagar antes.` : varia ? '' : 'Sem o desconto: o prazo para ele já passou.';
  }
  f.data.onchange = sugerir;
  f.valor.oninput = () => { mexeu = true; };
  f.lancar.onchange = () => { f.valor.closest('label').hidden = !f.lancar.checked; f.data.closest('label').hidden = !f.lancar.checked; j.querySelector('#j-desconto').hidden = !f.lancar.checked; };
  j.querySelector('.botao-2').onclick = () => j.close();
  j.onclose = () => j.remove();
  j.querySelector('form').onsubmit = (e) => {
    e.preventDefault();
    if (!f.lancar.checked) {
      porConta({ ...loja.contas.get(c.id), quitadas: [...c.quitadas, mesDe(o.vence)] });
      j.close(); depois();
      avisar(`${c.nome}: vencimento de ${dataCurta(o.vence)} marcado como pago.`, 'Desfazer', () => { const a = loja.contas.get(c.id); if (a) porConta({ ...a, quitadas: a.quitadas.filter((m) => m !== mesDe(o.vence)) }); depois(); });
      return;
    }
    const data = dataPaga();
    const v = lerValor(f.valor.value);
    validarCampo(f.data, Boolean(data)); validarCampo(f.valor, v > 0);
    if (!data || !(v > 0)) { (data ? f.valor : f.data).focus(); return; }
    const l = {
      id: novoId(), data, tipo: 'gasto', natureza: c.natureza || c.nome, instituicao: c.instituicao, centavos: v,
      descricao: `${c.nome}, vencimento ${dataBR(o.vence)}${o.parcela ? `, parcela ${o.parcela} de ${c.parcelas}` : ''}`.slice(0, 300), conta: c.id, vence: o.vence,
    };
    por(l);
    j.close(); depois();
    avisar(`Pagamento de ${reais(v)} lançado na planilha.`, 'Desfazer', () => { tirar(l.id); depois(); });
  };
  sugerir();
  j.showModal();
  f.valor.focus(); f.valor.select();
}

/** Uma conta a pagar: usada na lista desta página e nos lembretes do painel. */
export const linhaPagar = (o, i) => `<li class="pg pg-${o.nivel}">
  <span class="pg-nome"><b>${esc(o.conta.nome)}</b><span>${textoVence(o)}${o.parcela ? `, parcela ${o.parcela} de ${o.conta.parcelas}` : ''}</span>${o.temDesconto ? `<span class="pg-desc">${textoDesconto(o)}</span>` : ''}</span>
  <span class="pg-valor">${o.valor ? `${o.conta.valor === 'variavel' ? '<small>cerca de</small> ' : ''}${reais(o.valor)}` : '<small>valor varia</small>'}</span>
  <button type="button" class="pg-botao" data-pagar="${i}" aria-label="Pagar ${esc(o.conta.nome)}, ${dataCurta(o.vence)}">Pagar</button></li>`;
export function ligarPagar(el, lista, depois) {
  el.querySelectorAll('[data-pagar]').forEach((b) => { b.onclick = () => abrirPagamento(lista[b.dataset.pagar], depois); });
}

/* ---------- página ---------- */
export function telaFixas(app) {
  let editando = null;
  app.innerHTML = `${topoPagina('Contas fixas')}
  <main class="p-corpo invest fixas">
    <div id="pagar"></div>
    <section aria-labelledby="t-conta"><h2 id="t-conta">Cadastrar conta</h2>
      <form class="i-form" novalidate>
        <label>Nome da conta<input name="nome" maxlength="120" autocomplete="off" placeholder="Ex.: Conta de luz"></label>
        <label>Natureza<input name="natureza" list="d-nat" maxlength="120" autocomplete="off" placeholder="Ex.: Energia"></label>
        <label>Instituição<input name="instituicao" list="d-inst" maxlength="120" autocomplete="off" placeholder="Ex.: Companhia de luz"></label>
        <label>Tipo de conta<select name="modo"><option value="recorrente">Recorrente, todo mês</option><option value="parcelado">Parcelamento</option></select></label>
        <label data-so="parcelado">Total de parcelas<input name="parcelas" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="Ex.: 120"></label>
        <label data-so="parcelado">Parcelas já pagas<input name="pagasAntes" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="0"></label>
        <label><span id="r-vence">Próximo vencimento</span><input name="primeira" maxlength="10" autocomplete="off" placeholder="Ex.: 10/01"></label>
        <label>O valor é<select name="valor"><option value="fixo">Sempre o mesmo</option><option value="variavel">Diferente a cada mês</option></select></label>
        <label><span id="r-valor">Valor (R$)</span><input name="centavos" inputmode="decimal" autocomplete="off" placeholder="0,00"></label>
        <label>Desconto por pagar antes<select name="desconto"><option value="">Não tem</option><option value="reais">Em reais</option><option value="porcento">Em porcentagem</option></select></label>
        <label data-so="desconto"><span id="r-quanto">Desconto (R$)</span><input name="quanto" inputmode="decimal" autocomplete="off" placeholder="0,00"></label>
        <label data-so="desconto">Vale pagando até<select name="dias"><option value="0">o dia do vencimento</option>${[1, 2, 3, 5, 7, 10, 15, 20, 30].map((n) => `<option value="${n}">${plural(n, 'dia', 'dias')} antes</option>`).join('')}</select></label>
        <label>Avisar com antecedência de<select name="aviso">${[1, 2, 3, 5, 7, 10, 15].map((n) => `<option value="${n}">${plural(n, 'dia', 'dias')}</option>`).join('')}</select></label>
        <div class="i-botoes"><button class="botao-2" type="button" id="cancelar" hidden>Cancelar</button><button class="botao" type="submit">Salvar conta</button></div>
      </form>
    </section>
    <div id="cadastradas"></div>
  </main>
  <datalist id="d-nat"></datalist><datalist id="d-inst"></datalist>`;
  const form = app.querySelector('form');
  const f = form.elements;

  function campos() {
    app.querySelectorAll('[data-so]').forEach((el) => { el.hidden = el.dataset.so === 'parcelado' ? f.modo.value !== 'parcelado' : !f.desconto.value; });
    document.getElementById('r-valor').textContent = f.valor.value === 'fixo' ? 'Valor (R$)' : 'Valor aproximado (R$), se souber';
    document.getElementById('r-quanto').textContent = f.desconto.value === 'porcento' ? 'Desconto (%)' : 'Desconto (R$)';
    f.quanto.placeholder = f.desconto.value === 'porcento' ? 'Ex.: 10' : '0,00';
  }
  function limparForm() {
    editando = null;
    form.reset();
    f.aviso.value = '5';
    document.getElementById('t-conta').textContent = 'Cadastrar conta';
    document.getElementById('r-vence').textContent = 'Próximo vencimento';
    document.getElementById('cancelar').hidden = true;
    [...f].forEach((c) => c.name && validarCampo(c, true));
    campos();
  }

  function desenhar() {
    const lancs = validos();
    const contas = [...loja.contas.values()].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
    const op = (v) => v.map((n) => `<option value="${esc(n)}">`).join('');
    document.getElementById('d-nat').innerHTML = op([...new Set([...NATUREZAS, ...sugestoes('natureza', [])])]);
    document.getElementById('d-inst').innerHTML = op(sugestoes('instituicao', []));
    const pagar = document.getElementById('pagar');
    const cad = document.getElementById('cadastradas');
    if (!contas.length) {
      pagar.innerHTML = '<p class="i-vazio">Cadastre aqui as contas que chegam todo mês e os parcelamentos. Quando o vencimento estiver perto, a tela principal avisa.</p>';
      cad.innerHTML = '';
      return;
    }
    const lista = aPagar(contas, lancs);
    const mes = mesDe(hoje());
    const fimDoMes = naDia(mes, diasNoMes(mes));
    const ate = lista.filter((o) => o.vence <= fimDoMes);
    const vencidas = lista.filter((o) => o.nivel === 'vencida');
    const total = (ls) => ls.reduce((t, o) => t + (o.valor || 0), 0);
    const mensal = contas.filter((c) => c.modo === 'recorrente' || parcelasPagas(c, lancs) < c.parcelas).reduce((t, c) => t + (valorCheio(c, lancs) || 0), 0);
    pagar.innerHTML = `<dl class="i-resumo"><div><dt>Falta pagar até o fim de ${nomeMes(mes)}</dt><dd>${reais(total(ate))}</dd></div>
        <div><dt>Vencidas</dt><dd>${vencidas.length ? `${vencidas.length}, somando ${reais(total(vencidas))}` : 'Nenhuma'}</dd></div><div><dt>Contas fixas por mês</dt><dd>${reais(mensal)}</dd></div></dl>
      <section aria-labelledby="t-pagar"><h2 id="t-pagar">A pagar</h2>${lista.length ? `<ul class="pagar">${lista.map(linhaPagar).join('')}</ul>` : '<p class="nada">Tudo pago. Nenhum vencimento em aberto.</p>'}</section>`;
    ligarPagar(pagar, lista, () => { if (form.isConnected) desenhar(); });

    cad.innerHTML = `<section aria-labelledby="t-cad"><h2 id="t-cad">Contas cadastradas</h2><div class="rolar"><table class="tabela i-cart"><thead><tr><th scope="col">Conta</th><th scope="col">Tipo</th><th scope="col">Vence</th><th scope="col">Valor</th><th scope="col"><span class="so-leitor">Editar ou apagar</span></th></tr></thead><tbody>
      ${contas.map((c) => {
    const pagas = c.modo === 'parcelado' ? parcelasPagas(c, lancs) : 0;
    const faltam = c.modo === 'parcelado' ? c.parcelas - pagas : 0;
    const v = valorCheio(c, lancs);
    const d = c.desconto;
    return `<tr data-id="${esc(c.id)}"><th scope="row">${esc(c.nome)}<small>${esc([c.natureza, c.instituicao].filter(Boolean).join(', '))}</small></th>
        <td class="esq">${c.modo === 'recorrente' ? 'Todo mês' : `${pagas} de ${plural(c.parcelas, 'parcela paga', 'parcelas pagas')}<span class="prog"><i style="width:${(pagas / c.parcelas) * 100}%"></i></span><small>${faltam ? `${faltam === 1 ? 'falta 1' : `faltam ${faltam}`}${v ? `, cerca de ${reais(v * faltam)}` : ''}` : 'Quitado'}</small>`}</td>
        <td>dia ${diaDe(c.primeira)}<small>aviso ${plural(c.aviso, 'dia', 'dias')} antes</small></td>
        <td>${v ? reais(v) : 'Varia'}<small>${c.valor === 'variavel' && v ? 'aproximado, varia' : ''}</small>${d ? `<small>−${d.tipo === 'porcento' ? `${(d.quanto / 100).toLocaleString('pt-BR')}%` : reais(d.quanto)} ${d.dias ? `até ${plural(d.dias, 'dia', 'dias')} antes` : 'até o vencimento'}</small>` : ''}</td>
        <td class="i-acoes"><button type="button" class="apagar" data-a="editar" aria-label="Editar ${esc(c.nome)}" title="Editar">${LAPIS}</button><button type="button" class="apagar" data-a="apagar" aria-label="Apagar ${esc(c.nome)}" title="Apagar">${LIXO}</button></td></tr>`;
  }).join('')}</tbody></table></div></section>`;
  }

  form.onsubmit = (e) => {
    e.preventDefault();
    const n = (c, padrao) => { const t = c.value.trim(); return t ? (/^\d+$/.test(t) ? Number(t) : NaN) : padrao; };
    const parcelado = f.modo.value === 'parcelado';
    const parcelas = parcelado ? n(f.parcelas, NaN) : null;
    const pagasAntes = parcelado ? n(f.pagasAntes, 0) : 0;
    const primeira = lerVencimento(f.primeira.value);
    const centavos = f.centavos.value.trim() ? lerValor(f.centavos.value) : null;
    const quanto = f.desconto.value ? lerValor(f.quanto.value) : null;
    const nome = f.nome.value.trim();
    const fixo = f.valor.value === 'fixo';
    const conferir = [
      [f.nome, Boolean(nome), 'Escreva o nome da conta.'],
      [f.parcelas, !parcelado || (parcelas >= 1 && parcelas <= 1200), 'Digite o total de parcelas, só com números.'],
      [f.pagasAntes, !parcelado || (pagasAntes >= 0 && !(pagasAntes > parcelas)), 'As parcelas já pagas não podem passar do total.'],
      [f.primeira, Boolean(primeira), 'Digite o vencimento como 10/01/2027.'],
      [f.centavos, centavos > 0 || (!fixo && centavos === null), 'Digite o valor só com números, como 1.250,90.'],
      [f.quanto, !f.desconto.value || (quanto > 0 && (f.desconto.value === 'porcento' ? quanto <= 10000 : !centavos || quanto < centavos)), f.desconto.value === 'porcento' ? 'Digite a porcentagem do desconto, de 1 a 100.' : 'Digite um desconto menor que o valor da conta.'],
    ];
    conferir.forEach(([c, ok]) => validarCampo(c, ok));
    const erro = conferir.find(([, ok]) => !ok);
    if (erro) { erro[0].focus(); avisar(erro[2]); return; }
    const antes = editando && loja.contas.get(editando);
    porConta({
      id: editando || novoId(), nome, natureza: f.natureza.value.trim(), instituicao: f.instituicao.value.trim(), modo: f.modo.value, parcelas, pagasAntes, primeira,
      valor: f.valor.value, centavos, desconto: f.desconto.value ? { tipo: f.desconto.value, quanto, dias: Number(f.dias.value) } : null,
      aviso: Number(f.aviso.value), quitadas: antes ? antes.quitadas : [],
    });
    const era = editando;
    limparForm();
    desenhar();
    avisar(era ? 'Alteração salva.' : `Conta salva. Próximo vencimento: ${dataBR(primeira)}.`);
  };
  f.modo.onchange = campos; f.valor.onchange = campos; f.desconto.onchange = campos;
  f.primeira.onchange = () => { const d = lerVencimento(f.primeira.value); if (d) f.primeira.value = dataBR(d); };
  document.getElementById('cancelar').onclick = limparForm;
  document.getElementById('cadastradas').addEventListener('click', (e) => {
    const b = e.target.closest('[data-a]');
    if (!b) return;
    const c = loja.contas.get(b.closest('tr').dataset.id);
    if (!c) return;
    if (b.dataset.a === 'apagar') {
      tirarConta(c.id);
      if (editando === c.id) limparForm();
      desenhar();
      avisar(`Apagada: ${c.nome}. Os pagamentos continuam na planilha.`, 'Desfazer', () => { porConta(c); if (form.isConnected) desenhar(); });
      return;
    }
    limparForm();
    editando = c.id;
    const opcao = (sel, v) => { if (![...sel.options].some((o) => o.value === String(v))) sel.add(new Option(`${plural(v, 'dia', 'dias')}`, v)); sel.value = v; };
    f.nome.value = c.nome; f.natureza.value = c.natureza; f.instituicao.value = c.instituicao; f.modo.value = c.modo;
    f.parcelas.value = c.parcelas || ''; f.pagasAntes.value = c.pagasAntes || ''; f.primeira.value = dataBR(c.primeira);
    f.valor.value = c.valor; f.centavos.value = c.centavos ? numero(c.centavos) : ''; opcao(f.aviso, c.aviso);
    if (c.desconto) { f.desconto.value = c.desconto.tipo; f.quanto.value = c.desconto.tipo === 'porcento' ? (c.desconto.quanto / 100).toLocaleString('pt-BR') : numero(c.desconto.quanto); opcao(f.dias, c.desconto.dias); }
    document.getElementById('t-conta').textContent = `Editar ${c.nome}`;
    document.getElementById('r-vence').textContent = 'Primeiro vencimento cadastrado';
    document.getElementById('cancelar').hidden = false;
    campos();
    form.scrollIntoView({ block: 'center' });
    f.nome.focus({ preventScroll: true });
  });
  limparForm();
  desenhar();
  return null;
}
