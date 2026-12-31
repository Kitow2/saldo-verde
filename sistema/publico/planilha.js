import { todos, por, tirar, porConfig, loja, sugestoes } from './loja.js';
import { faixaDuplicado, ligarDuplicado } from './contas.js';
import {
  hoje, mesDe, nomeMes, mesAno, andarMes, reais, numero, lerValor, lerData, dataBR, esc, semAcento, novoId, completo, avisar, LIXO, topoPagina, nomeSaldo, saldoHtml,
} from './util.js';

const GANHOS = ['Salário', '13º salário', 'Férias', 'Freelance', 'Rendimentos', 'Reembolso', 'Venda', 'Presente recebido'];
const GASTOS = ['Mercado', 'Aluguel', 'Restaurante', 'Delivery', 'Transporte', 'Combustível', 'Energia', 'Água', 'Internet', 'Celular', 'Saúde', 'Farmácia', 'Educação', 'Lazer', 'Jogos', 'Assinaturas', 'Roupas', 'Casa', 'Impostos', 'Fatura do cartão', 'Outros'];
const BANCOS = ['Nubank', 'Itaú', 'Bradesco', 'Banco do Brasil', 'Caixa', 'Santander', 'Inter', 'C6 Bank', 'PicPay', 'Mercado Pago', 'Dinheiro'];
const COLUNAS = ['data', 'natureza', 'tipo', 'instituicao', 'valor', 'descricao'];

const ehGanho = new Set(GANHOS.map(semAcento));

export function telaPlanilha(app, vista, opcoes) {
  let mostra = opcoes.get('mes') || vista.mes; // AAAA-MM, "todos" ou "incompletas"
  let ordem = { campo: 'data', sinal: 1 };
  const eMes = () => /^\d{4}-\d{2}$/.test(mostra);
  const pertence = (l) => (mostra === 'todos' ? true : mostra === 'incompletas' ? !completo(l) : !l.data || mesDe(l.data) === mostra);

  app.innerHTML = `
  ${topoPagina('Planilha')}
  <main class="p-corpo">
    <div class="p-barra">
      <label>Mostrar <select id="mostra"></select></label>
      <label class="p-inicial">Saldo inicial <span class="cifra"><i>R$</i><input id="inicial" inputmode="decimal" value="${loja.config.saldoInicial ? numero(loja.config.saldoInicial) : ''}" placeholder="0,00" aria-describedby="ajuda-inicial"></span></label>
      <span id="ajuda-inicial" class="ajuda">O que você já tinha antes do primeiro lançamento. Não inclua o salário que está na planilha.</span>
      <button type="button" class="botao-2" id="exportar">Exportar para Excel</button>
    </div>
    <div id="duplicado"></div>
    <div class="grade">
      <table>
        <colgroup><col class="k-data"><col class="k-nat"><col class="k-tipo"><col class="k-inst"><col class="k-valor"><col class="k-desc"><col class="k-x"></colgroup>
        <thead><tr>
          ${[['data', 'Data'], ['natureza', 'Natureza'], ['tipo', 'Tipo'], ['instituicao', 'Instituição'], ['centavos', 'Valor (R$)'], ['descricao', 'Descrição']].map(([c, n]) => `<th scope="col" data-col="${c}"><button type="button">${n}</button></th>`).join('')}
          <th scope="col"><span class="so-leitor">Apagar</span></th></tr></thead>
        <tbody></tbody>
      </table>
    </div>
    <p class="ajuda p-dica">Enter vai para a próxima célula. Na data, basta digitar o dia. Você também pode copiar linhas do Excel e colar aqui, nesta ordem: data, natureza, tipo, instituição, valor e descrição.</p>
  </main>
  <footer class="p-soma" id="soma"></footer>
  <datalist id="d-natureza"></datalist><datalist id="d-instituicao"></datalist>`;

  const corpo = app.querySelector('tbody');
  const sel = document.getElementById('mostra');

  function opcoesDeMes() {
    const meses = new Set(todos().filter((l) => l.data).map((l) => mesDe(l.data)));
    const atual = mesDe(hoje());
    [atual, andarMes(atual, -1), andarMes(atual, 1), vista.mes].forEach((m) => meses.add(m));
    if (eMes()) meses.add(mostra);
    const inc = todos().filter((l) => !completo(l)).length;
    sel.innerHTML = `<option value="todos">Todos os meses</option>${inc || mostra === 'incompletas' ? `<option value="incompletas">Linhas incompletas (${inc})</option>` : ''}
      ${[...meses].sort().reverse().map((m) => `<option value="${m}">${mesAno(m)}</option>`).join('')}`;
    sel.value = mostra;
  }
  function listas() {
    const op = (v) => v.map((n) => `<option value="${esc(n)}">`).join('');
    document.getElementById('d-natureza').innerHTML = op(sugestoes('natureza', [...GASTOS, ...GANHOS]));
    document.getElementById('d-instituicao').innerHTML = op(sugestoes('instituicao', BANCOS));
  }
  const visiveis = () => [...corpo.querySelectorAll('tr[data-id]')].map((tr) => loja.itens.get(tr.dataset.id)).filter(Boolean);
  function somar() {
    conferir();
    const ls = visiveis().filter(completo);
    const t = (k) => ls.reduce((s, l) => s + (l.tipo === k ? l.centavos : 0), 0);
    const g = t('ganho'); const s = t('gasto');
    document.getElementById('soma').innerHTML = `<div><span>${ls.length} ${ls.length === 1 ? 'lançamento' : 'lançamentos'}</span><span>Ganhos <b>${reais(g)}</b></span><span>Gastos <b>${reais(s)}</b></span><span>${nomeSaldo(g - s)} ${saldoHtml(g - s)}</span></div>`;
  }

  function conferir() {
    const el = document.getElementById('duplicado');
    const html = faixaDuplicado();
    if (el.dataset.html === html) return;
    el.dataset.html = html;
    el.innerHTML = html;
    ligarDuplicado(el, () => { document.getElementById('inicial').value = ''; conferir(); });
  }

  function linha(l, nova = false) {
    const tr = document.createElement('tr');
    if (nova) tr.className = 'nova'; else tr.dataset.id = l.id;
    tr.dataset.tipo = l.tipo;
    tr.innerHTML = `
      <td><input data-c="data" inputmode="numeric" maxlength="10" autocomplete="off" aria-label="Data (dia/mês/ano)" value="${l.data ? dataBR(l.data) : ''}" placeholder="dd/mm/aaaa"></td>
      <td><input data-c="natureza" list="d-natureza" aria-label="Natureza" maxlength="120" autocomplete="off" value="${esc(l.natureza)}" placeholder="${nova ? 'Novo lançamento' : ''}"></td>
      <td><select data-c="tipo" aria-label="Tipo"><option value="gasto">Gasto</option><option value="ganho">Ganho</option></select></td>
      <td><input data-c="instituicao" list="d-instituicao" aria-label="Instituição" maxlength="120" autocomplete="off" value="${esc(l.instituicao)}"></td>
      <td><input data-c="valor" inputmode="decimal" aria-label="Valor em reais" autocomplete="off" value="${l.centavos ? numero(l.centavos) : ''}" placeholder="0,00"></td>
      <td><input data-c="descricao" aria-label="Descrição" maxlength="300" autocomplete="off" value="${esc(l.descricao)}" title="${esc(l.descricao)}" placeholder="${nova ? 'Detalhes, se quiser' : ''}"></td>
      <td><button type="button" class="apagar" aria-label="Apagar linha" title="Apagar linha">${LIXO}</button></td>`;
    tr.querySelector('select').value = l.tipo;
    tr.registro = l;
    if (!nova) marcar(tr);
    return tr;
  }
  /** Mostra o que falta para a linha entrar nas contas. */
  function marcar(tr) {
    const l = tr.registro;
    tr.dataset.tipo = l.tipo;
    tr.querySelector('[data-c=data]').classList.toggle('falta', !l.data);
    tr.querySelector('[data-c=valor]').classList.toggle('falta', !l.centavos);
  }
  let ultimaData = '';
  function dataPadrao() {
    if (ultimaData && (!eMes() || mesDe(ultimaData) === mostra)) return ultimaData;
    if (!eMes() || mesDe(hoje()) === mostra) return hoje();
    return `${mostra}-01`;
  }
  const emBranco = () => ({ id: novoId(), data: dataPadrao(), tipo: 'gasto', natureza: '', instituicao: '', centavos: null, descricao: '' });

  function desenhar() {
    const { campo, sinal } = ordem;
    const ls = todos().filter(pertence).sort((a, b) => {
      const c = campo === 'centavos' ? (a.centavos || 0) - (b.centavos || 0) : String(a[campo]).localeCompare(String(b[campo]), 'pt-BR');
      return c * sinal || a.data.localeCompare(b.data) || a.id.localeCompare(b.id);
    });
    corpo.replaceChildren(...ls.map((l) => linha(l)), linha(emBranco(), true));
    app.querySelectorAll('th[data-col]').forEach((th) => {
      if (th.dataset.col === campo) th.setAttribute('aria-sort', sinal > 0 ? 'ascending' : 'descending');
      else th.removeAttribute('aria-sort');
    });
    opcoesDeMes(); listas(); somar();
  }

  function mudar(campo) {
    const tr = campo.closest('tr');
    const c = campo.dataset.c;
    const l = { ...tr.registro };
    if (c === 'valor') {
      const v = lerValor(campo.value);
      if (v !== null && v < 0) { l.tipo = 'gasto'; tr.querySelector('select').value = 'gasto'; }
      l.centavos = v ? Math.abs(v) : null;
    } else if (c === 'data') {
      const d = lerData(campo.value, eMes() ? mostra : mesDe(hoje()));
      if (campo.value.trim() && !d) {
        avisar('Não entendi essa data. Digite dia/mês/ano, como 05/12/2026.');
        campo.value = l.data ? dataBR(l.data) : '';
        return;
      }
      l.data = d;
      campo.value = d ? dataBR(d) : '';
    }
    else l[c] = campo.value;
    if (c === 'descricao') campo.title = campo.value;
    if (c === 'tipo') tr.tipoEscolhido = true;
    if (c === 'natureza' && !tr.tipoEscolhido && tr.classList.contains('nova')) tr.autoTipo = true;
    if (c === 'natureza' && tr.autoTipo && !tr.tipoEscolhido) {
      const n = semAcento(l.natureza);
      const antes = todos().find((o) => o.id !== l.id && o.natureza && semAcento(o.natureza) === n);
      l.tipo = antes ? antes.tipo : ehGanho.has(n) ? 'ganho' : 'gasto';
      tr.querySelector('select').value = l.tipo;
    }
    tr.registro = l;
    if (tr.classList.contains('nova')) {
      if (!l.natureza && !l.instituicao && !l.centavos && !l.descricao) { tr.dataset.tipo = l.tipo; return; }
      tr.classList.remove('nova');
      tr.dataset.id = l.id;
      tr.querySelector('[data-c=natureza]').placeholder = '';
      tr.querySelector('[data-c=descricao]').placeholder = '';
      if (l.data) ultimaData = l.data;
      corpo.append(linha(emBranco(), true));
    }
    if (c === 'data' && l.data) {
      ultimaData = l.data;
      const nova = corpo.querySelector('tr.nova');
      if (nova && !nova.contains(campo)) { nova.registro.data = dataPadrao(); nova.querySelector('[data-c=data]').value = dataBR(nova.registro.data); }
    }
    marcar(tr);
    por(l);
    somar();
  }

  corpo.addEventListener('input', (e) => { if (e.target.dataset.c && e.target.dataset.c !== 'data') mudar(e.target); });
  corpo.addEventListener('change', (e) => { if (e.target.dataset.c === 'data') mudar(e.target); });
  corpo.addEventListener('focusin', (e) => { if (['valor', 'data'].includes(e.target.dataset.c)) e.target.select(); });
  corpo.addEventListener('focusout', (e) => {
    const c = e.target.dataset.c;
    if (c !== 'valor') return;
    const l = e.target.closest('tr').registro;
    const lido = lerValor(e.target.value);
    e.target.value = l.centavos ? numero(l.centavos) : '';
    if (e.target.dataset.digitado && lido === null) avisar('Não entendi esse valor. Digite só números, como 1.250,90.');
    delete e.target.dataset.digitado;
  });
  corpo.addEventListener('input', (e) => { if (e.target.dataset.c === 'valor' && e.target.value.trim()) e.target.dataset.digitado = '1'; });
  corpo.addEventListener('change', (e) => { if (['natureza', 'instituicao', 'data'].includes(e.target.dataset.c)) { listas(); opcoesDeMes(); } });
  corpo.addEventListener('keydown', (e) => {
    const c = e.target.dataset.c;
    if (!c || e.key !== 'Enter' || e.isComposing) return;
    e.preventDefault();
    const tr = e.target.closest('tr');
    const i = COLUNAS.indexOf(c) + (e.shiftKey ? -1 : 1);
    let alvo;
    if (i >= COLUNAS.length) alvo = tr.nextElementSibling && tr.nextElementSibling.querySelector('[data-c=data]');
    else if (i < 0) alvo = tr.previousElementSibling && tr.previousElementSibling.querySelector('[data-c=descricao]');
    else alvo = tr.querySelector(`[data-c=${COLUNAS[i]}]`);
    if (alvo) { alvo.focus(); alvo.scrollIntoView({ block: 'nearest' }); }
  });
  corpo.addEventListener('click', (e) => {
    const b = e.target.closest('.apagar');
    if (!b) return;
    const tr = b.closest('tr');
    const l = loja.itens.get(tr.dataset.id);
    if (!l) return;
    const prox = tr.nextElementSibling;
    tr.remove();
    tirar(l.id);
    somar();
    if (prox) prox.querySelector('[data-c=natureza]').focus();
    avisar(`Apagado: ${l.natureza || 'lançamento'}${l.centavos ? `, ${reais(l.centavos)}` : ''}`, 'Desfazer', () => { por(l); if (corpo.isConnected) desenhar(); });
  });

  corpo.addEventListener('paste', (e) => {
    const t = e.clipboardData.getData('text/plain').replace(/\r/g, '').replace(/\n+$/, '');
    if (!/[\t\n]/.test(t) || !e.target.dataset.c) return;
    e.preventDefault();
    const novos = [];
    let ruins = 0;
    for (const bruta of t.split('\n')) {
      const cel = bruta.split('\t').map((c) => c.trim());
      if (!cel.some(Boolean)) continue;
      const data = lerData(cel[0]);
      if (!data && /data/i.test(cel[0])) continue; // cabeçalho
      const comTipo = /^(ganho|gasto|receita|despesa|entrada|sa[ií]da)s?$/i.test(cel[2] || '');
      const [natureza = '', instituicao = '', valor = '', descricao = ''] = comTipo ? [cel[1], cel[3], cel[4], cel[5]] : [cel[1], cel[2], cel[3], cel[4]];
      const v = lerValor(valor);
      if (!data || !v) { ruins++; if (!natureza && !v) continue; }
      const tipo = comTipo ? (/^(ganho|receita|entrada)/i.test(cel[2]) ? 'ganho' : 'gasto') : v < 0 ? 'gasto' : ehGanho.has(semAcento(natureza)) ? 'ganho' : 'gasto';
      novos.push({ id: novoId(), data, tipo, natureza: natureza.slice(0, 120), instituicao: instituicao.slice(0, 120), centavos: v ? Math.abs(v) : null, descricao: descricao.slice(0, 300) });
    }
    if (!novos.length) { avisar('Não encontrei lançamentos no que foi colado. Use as colunas data, natureza, tipo, instituição e valor.'); return; }
    novos.forEach(por);
    if (novos.some((l) => !pertence(l))) mostra = 'todos';
    desenhar();
    avisar(`${novos.length} ${novos.length === 1 ? 'linha colada' : 'linhas coladas'}${ruins ? `, ${ruins} sem data ou valor` : ''}`, 'Desfazer', () => { novos.forEach((l) => tirar(l.id)); if (corpo.isConnected) desenhar(); });
  });

  sel.onchange = () => {
    mostra = sel.value;
    if (eMes()) vista.mes = mostra;
    desenhar();
  };
  app.querySelectorAll('th[data-col] button').forEach((b) => {
    b.onclick = () => {
      const c = b.parentElement.dataset.col;
      ordem = { campo: c, sinal: ordem.campo === c ? -ordem.sinal : 1 };
      desenhar();
    };
  });
  const ini = document.getElementById('inicial');
  ini.onchange = () => {
    const v = ini.value.trim() ? lerValor(ini.value) : 0;
    if (v === null) { avisar('Não entendi esse valor. Digite só números, como 1.250,90.'); ini.value = numero(loja.config.saldoInicial); return; }
    const antes = loja.config.saldoInicial;
    const mostrar = (c) => { porConfig({ saldoInicial: c }); if (ini.isConnected) { ini.value = c ? numero(c) : ''; conferir(); } };
    mostrar(v);
    if (v !== antes) avisar(`Saldo inicial mudou de ${reais(antes)} para ${reais(v)}. Isso muda o saldo total.`, 'Desfazer', () => mostrar(antes));
  };

  document.getElementById('exportar').onclick = () => {
    const ls = visiveis().sort((a, b) => a.data.localeCompare(b.data));
    if (!ls.length) { avisar('Não há lançamentos para exportar neste período.'); return; }
    // Texto que começa com = + - @ viraria fórmula no Excel.
    const q = (s) => `"${(/^[=+\-@]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`;
    const csv = ['Data;Natureza;Tipo;Instituição;Valor;Descrição', ...ls.map((l) => [
      l.data.split('-').reverse().join('/'), q(l.natureza), l.tipo === 'ganho' ? 'Ganho' : 'Gasto', q(l.instituicao),
      l.centavos ? (l.centavos / 100).toFixed(2).replace('.', ',') : '', q(l.descricao)].join(';'))].join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8' }));
    a.download = `controle-financeiro-${mostra}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    avisar('Arquivo exportado para a pasta Downloads. Ele abre no Excel.');
  };

  desenhar();
  const nova = corpo.querySelector('tr.nova');
  if (opcoes.get('novo') === 'salario') {
    const n = nova.querySelector('[data-c=natureza]');
    n.value = 'Salário';
    mudar(n);
    const tr = n.closest('tr');
    tr.querySelector('[data-c=instituicao]').focus();
    tr.scrollIntoView({ block: 'center' });
    history.replaceState(null, '', '#/planilha');
    if (eMes() && mostra !== mesDe(hoje())) avisar(`Confira a data do salário de ${nomeMes(mostra)}.`);
  } else {
    nova.querySelector('[data-c=natureza]').focus({ preventScroll: false });
  }
  return null;
}
