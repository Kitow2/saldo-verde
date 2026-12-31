import { loja, porInv, tirarInv, porConfig, sugestoes } from './loja.js';
import { carteira, saldoEm, RESERVA, chaveInv } from './contas.js';
import { hoje, mesDe, reais, numero, lerValor, lerData, dataBR, esc, novoId, avisar, LIXO, LAPIS, topoPagina, validarCampo } from './util.js';

const CLASSES = [RESERVA, 'Renda fixa', 'Fundos', 'Ações', 'Fundos imobiliários', 'Criptomoedas', 'Previdência', 'Outros'];
const NOMES = ['Tesouro Selic', 'CDB', 'Poupança', 'Caixinha', 'LCI', 'LCA', 'Tesouro IPCA+', 'Bitcoin'];
const BANCOS = ['Nubank', 'NEON', 'Itaú', 'Bradesco', 'Banco do Brasil', 'Caixa', 'Inter', 'Mercado Pago', 'PicPay', 'XP', 'Rico'];

export function telaInvestimentos(app) {
  let editando = null;
  app.innerHTML = `${topoPagina('Investimentos')}
  <main class="p-corpo invest">
    <div id="resumo"></div>
    <section aria-labelledby="t-novo"><h2 id="t-novo">Anotar investimento</h2>
      <form class="i-form" novalidate>
        <label>O que você fez<select name="movimento"><option value="aporte">Guardei dinheiro</option><option value="resgate">Retirei dinheiro</option></select></label>
        <label>Investimento<input name="nome" list="d-inv" maxlength="120" autocomplete="off" placeholder="Ex.: Tesouro Selic"></label>
        <label>Tipo<select name="classe">${CLASSES.map((c) => `<option>${c}</option>`).join('')}</select></label>
        <label>Instituição<input name="instituicao" list="d-inst" maxlength="120" autocomplete="off"></label>
        <label>Data<input name="data" maxlength="10" autocomplete="off" placeholder="dd/mm/aaaa"></label>
        <label>Valor (R$)<input name="valor" inputmode="decimal" autocomplete="off" placeholder="0,00"></label>
        <label class="i-check"><input type="checkbox" name="noSaldo" checked><span><span id="r-saldo"></span><small>Desmarque se o dinheiro já estava investido antes de você usar este programa.</small></span></label>
        <div class="i-botoes"><button class="botao" type="submit">Salvar</button><button class="botao-2" type="button" id="cancelar" hidden>Cancelar</button></div>
      </form>
    </section>
    <div id="tabelas"></div>
  </main>
  <datalist id="d-inv"></datalist><datalist id="d-inst"></datalist>`;
  const form = app.querySelector('form');
  const f = form.elements;

  function rotulo() { document.getElementById('r-saldo').textContent = f.movimento.value === 'aporte' ? 'Descontar do meu saldo' : 'Devolver ao meu saldo'; }
  function limparForm() {
    editando = null;
    form.reset();
    f.data.value = dataBR(hoje());
    document.getElementById('t-novo').textContent = 'Anotar investimento';
    document.getElementById('cancelar').hidden = true;
    [f.nome, f.data, f.valor].forEach((c) => validarCampo(c, true));
    rotulo();
  }

  function desenhar() {
    const c = carteira();
    const op = (v) => v.map((n) => `<option value="${esc(n)}">`).join('');
    document.getElementById('d-inv').innerHTML = op(sugestoes('nome', NOMES, loja.inv));
    document.getElementById('d-inst').innerHTML = op(sugestoes('instituicao', BANCOS, loja.inv));
    document.getElementById('resumo').innerHTML = c.itens.length ? `<dl class="i-resumo">
      <div><dt>Total hoje</dt><dd>${reais(c.valor)}</dd></div><div><dt>Você guardou</dt><dd>${reais(c.investido)}</dd></div>
      <div><dt>${c.rende < 0 ? 'Perdeu' : 'Rendeu'}</dt><dd>${reais(Math.abs(c.rende))}</dd></div><div><dt>Saldo fora dos investimentos</dt><dd>${reais(saldoEm(hoje()))}</dd></div></dl>`
      : '<p class="i-vazio">Você ainda não anotou nenhum investimento. Comece pelo formulário abaixo: o total e o rendimento aparecem aqui.</p>';
    const hist = [...loja.inv.values()].sort((a, b) => b.data.localeCompare(a.data) || b.id.localeCompare(a.id));
    document.getElementById('tabelas').innerHTML = !hist.length ? '' : `
      <section aria-labelledby="t-cart"><h2 id="t-cart">Meus investimentos</h2>
        <p class="ajuda">Para ver o rendimento, atualize “Vale hoje” com o valor que aparece no app do banco.</p>
        <div class="rolar"><table class="tabela i-cart"><thead><tr><th scope="col">Investimento</th><th scope="col">Tipo</th><th scope="col">Guardado</th><th scope="col">Vale hoje (R$)</th><th scope="col">Rendimento</th></tr></thead><tbody>
        ${c.itens.map((x, i) => `<tr><th scope="row">${esc(x.nome)}<small>${esc(x.instituicao || 'Sem instituição')}</small></th><td class="esq">${esc(x.classe)}</td><td>${reais(x.investido)}</td>
          <td><input class="hoje-vale" data-i="${i}" inputmode="decimal" autocomplete="off" value="${numero(x.valor)}" aria-label="Quanto vale hoje: ${esc(x.nome)}">${x.atualizado ? `<small>atualizado em ${dataBR(x.atualizado)}</small>` : ''}</td>
          <td class="${x.rende > 0 ? 't-ganho' : ''}">${x.rende ? `${x.rende > 0 ? '+' : '−'}\u00a0${reais(Math.abs(x.rende))}${x.investido > 0 ? `<small>${(x.rende / x.investido * 100).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%</small>` : ''}` : '<span class="traco">–</span>'}</td></tr>`).join('')}
        </tbody></table></div></section>
      <section aria-labelledby="t-hist"><h2 id="t-hist">Histórico</h2><div class="rolar"><table class="tabela i-hist"><tbody>
        ${hist.map((l) => `<tr data-id="${esc(l.id)}"><td class="esq">${dataBR(l.data)}</td><th scope="row">${l.movimento === 'aporte' ? 'Guardou em' : 'Retirou de'} ${esc(l.nome)}<small>${esc(l.instituicao || 'Sem instituição')}${l.noSaldo ? '' : ', sem mexer no saldo'}</small></th><td>${reais(l.centavos)}</td>
          <td class="i-acoes"><button type="button" class="apagar" data-a="editar" aria-label="Editar ${esc(l.nome)}" title="Editar">${LAPIS}</button><button type="button" class="apagar" data-a="apagar" aria-label="Apagar ${esc(l.nome)}" title="Apagar">${LIXO}</button></td></tr>`).join('')}
      </tbody></table></div></section>`;

    app.querySelectorAll('.hoje-vale').forEach((el) => {
      const x = c.itens[el.dataset.i];
      el.onfocus = () => el.select();
      el.onkeydown = (e) => { if (e.key === 'Enter') el.blur(); };
      el.onchange = () => {
        const v = lerValor(el.value);
        if (v === null || v < 0) { avisar('Não entendi esse valor. Digite só números, como 1.250,90.'); el.value = numero(x.valor); return; }
        porConfig({ rendimentos: { ...loja.config.rendimentos, [x.chave]: { centavos: v - x.investido, data: hoje() } } });
        desenhar();
        avisar(`${x.nome} atualizado para ${reais(v)}.`);
      };
    });
  }

  form.onsubmit = (e) => {
    e.preventDefault();
    const v = lerValor(f.valor.value);
    const data = lerData(f.data.value, mesDe(hoje()));
    const nome = f.nome.value.trim();
    validarCampo(f.nome, Boolean(nome)); validarCampo(f.data, Boolean(data)); validarCampo(f.valor, v > 0);
    const falta = !nome ? [f.nome, 'Escreva o nome do investimento.'] : !data ? [f.data, 'Digite a data como 05/12/2026.'] : !(v > 0) ? [f.valor, 'Digite o valor só com números, como 1.250,90.'] : null;
    if (falta) { falta[0].focus(); avisar(falta[1]); return; }
    const l = { id: editando || novoId(), data, movimento: f.movimento.value, nome, classe: f.classe.value, instituicao: f.instituicao.value.trim(), centavos: v, noSaldo: f.noSaldo.checked };
    if (l.movimento === 'resgate') {
      const tem = carteira().itens.find((x) => x.chave === chaveInv(l));
      const antes = editando && loja.inv.get(editando);
      const livre = (tem ? tem.valor : 0) + (antes && antes.movimento === 'resgate' && chaveInv(antes) === chaveInv(l) ? antes.centavos : 0);
      if (v > livre) { avisar(tem ? `Você só tem ${reais(livre)} em ${nome}. Atualize “Vale hoje” se rendeu mais.` : `Não encontrei ${nome} nessa instituição. Confira o nome e a instituição.`); return; }
    }
    porInv(l);
    const era = editando;
    limparForm();
    desenhar();
    f.nome.focus();
    avisar(era ? 'Alteração salva.' : l.noSaldo ? `Salvo. Seu saldo agora é ${reais(saldoEm(hoje()))}.` : 'Salvo sem mexer no saldo.');
  };
  f.movimento.onchange = rotulo;
  f.nome.onchange = () => {
    const x = carteira().itens.find((i) => i.nome.toLowerCase() === f.nome.value.trim().toLowerCase());
    if (x) { f.classe.value = x.classe; if (!f.instituicao.value) f.instituicao.value = x.instituicao; }
  };
  document.getElementById('cancelar').onclick = limparForm;
  document.getElementById('tabelas').addEventListener('click', (e) => {
    const b = e.target.closest('[data-a]');
    if (!b) return;
    const l = loja.inv.get(b.closest('tr').dataset.id);
    if (!l) return;
    if (b.dataset.a === 'apagar') {
      tirarInv(l.id);
      if (editando === l.id) limparForm();
      desenhar();
      avisar(`Apagado: ${l.nome}, ${reais(l.centavos)}`, 'Desfazer', () => { porInv(l); if (form.isConnected) desenhar(); });
      return;
    }
    editando = l.id;
    f.movimento.value = l.movimento; f.nome.value = l.nome; f.classe.value = l.classe; f.instituicao.value = l.instituicao;
    f.data.value = dataBR(l.data); f.valor.value = numero(l.centavos); f.noSaldo.checked = l.noSaldo;
    document.getElementById('t-novo').textContent = 'Editar investimento';
    document.getElementById('cancelar').hidden = false;
    rotulo();
    form.scrollIntoView({ block: 'center' });
    f.valor.focus();
  });
  limparForm();
  desenhar();
  return null;
}
