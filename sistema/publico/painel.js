import { validos, todos, loja } from './loja.js';
import { ir } from './app.js';
import { efeitos, saldoEm, faixaDuplicado, ligarDuplicado, carteira } from './contas.js';
import {
  hoje, mesDe, diaDe, diasNoMes, andarMes, nomeMes, mesAno, dataCurta, diaDaSemana, naDia,
  reais, curto, esc, semAcento, completo, soma, ehSalario, MESES,
} from './util.js';

const SETA_E = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
const SETA_D = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';
const GRADE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v14H4zM4 10h16M4 14.5h16M10 5v14"/></svg>';

const GRAFICO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h16M6.5 16v-4M12 16V8M17.5 16V4"/></svg>';
const SACOLA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14l1 12H4zM9 8V7a3 3 0 0 1 6 0v1"/></svg>';

let filtro = 'tudo';
let busca = '';

export function telaPainel(app, vista) {
  const { mes } = vista;
  const base = validos();
  const doMes = base.filter((l) => mesDe(l.data) === mes);
  const ganhos = soma(doMes, 'ganho');
  const gastos = soma(doMes, 'gasto');
  const saldo = ganhos - gastos;
  // O saldo da conta também muda quando o dinheiro vai para investimentos ou volta deles.
  const movimentos = efeitos();
  const inicio = loja.config.saldoInicial + movimentos.filter((l) => mesDe(l.data) < mes).reduce((t, l) => t + (l.tipo === 'ganho' ? l.centavos : -l.centavos), 0);
  const movMes = movimentos.filter((l) => mesDe(l.data) === mes);
  const invMes = movMes.filter((l) => l.investimento).reduce((t, l) => t + (l.tipo === 'gasto' ? l.centavos : -l.centavos), 0);
  const temBase = base.length > 0 || movimentos.length > 0;
  const incompletas = todos().filter((l) => !completo(l)).length;

  const mesAnt = andarMes(mes, -1);
  const doAnt = base.filter((l) => mesDe(l.data) === mesAnt);
  const comparar = (tipo, agora) => {
    if (!doAnt.length) return '';
    const dif = agora - soma(doAnt, tipo);
    if (dif === 0) return `igual a ${nomeMes(mesAnt)}`;
    return `${reais(Math.abs(dif))} a ${dif > 0 ? 'mais' : 'menos'} que em ${nomeMes(mesAnt)}`;
  };

  app.innerHTML = `
  <header class="topo">
    <div class="topo-linha">
      <nav class="mes" aria-label="Escolher mês">
        <button type="button" class="redondo" data-mes="-1" aria-label="Mês anterior">${SETA_E}</button>
        <span class="mes-nome" aria-live="polite">${mesAno(mes)}</span>
        <button type="button" class="redondo" data-mes="1" aria-label="Próximo mês">${SETA_D}</button>
        ${mes !== mesDe(hoje()) ? '<button type="button" class="hoje" data-mes="0">Mês atual</button>' : ''}
      </nav>
      <h1>Meu controle financeiro</h1>
      <nav class="acoes" aria-label="Páginas">
        <a class="botao-3" href="#/investimentos">${GRAFICO}Investimentos</a>
        <a class="botao-3" href="#/comprar">${SACOLA}Posso comprar?</a>
        <a class="botao" href="#/planilha">${GRADE}Abrir planilha</a>
      </nav>
    </div>

    <dl class="balanca">
      <div><dt>Ganhos do mês</dt><dd class="v-ganho">${reais(ganhos)}</dd><dd class="nota">${comparar('ganho', ganhos)}</dd></div>
      <div class="meio"><dt>${saldo < 0 ? 'Faltou no mês' : 'Sobrou no mês'}</dt><dd>${reais(Math.abs(saldo))}</dd><dd class="nota">${saldo < 0 ? 'você gastou mais do que ganhou' : ganhos > 0 ? `${Math.round((saldo / ganhos) * 100)}% do que você ganhou` : ''}${invMes > 0 ? `<br>${reais(invMes)} foram para investimentos` : ''}</dd></div>
      <div><dt>Gastos do mês</dt><dd>${reais(gastos)}</dd><dd class="nota">${comparar('gasto', gastos)}</dd></div>
    </dl>

    <section class="saldo" aria-labelledby="t-saldo">
      <div class="saldo-cabeca"><h2 id="t-saldo">Saldo dia a dia${temBase && mes === mesDe(hoje()) ? `<span class="agora">Hoje: ${reais(saldoEm(hoje()))}</span>` : ''}</h2>${salario(mes, doMes)}</div>
      <div class="grafico-saldo" id="g-saldo"></div>
    </section>
  </header>

  <main class="corpo">
    <div id="duplicado">${faixaDuplicado()}</div>
    ${incompletas ? `<p class="faixa">${incompletas === 1 ? 'Uma linha da planilha está sem data ou valor e não entrou' : `${incompletas} linhas da planilha estão sem data ou valor e não entraram`} nas contas. <a href="#/planilha?mes=incompletas">Completar na planilha</a></p>` : ''}
    ${base.length === 0 ? vazio() : `
    <div class="colunas">
      <section aria-labelledby="t-nat"><h2 id="t-nat">Gastos por natureza</h2>${porNatureza(doMes, gastos, mes)}</section>
      <section aria-labelledby="t-inst"><h2 id="t-inst">Por instituição</h2>${porInstituicao(doMes, mes)}${investido()}</section>
    </div>
    <section class="ano" aria-labelledby="t-ano">
      <div class="linha-titulo"><h2 id="t-ano">Ano de ${mes.slice(0, 4)}</h2>
        <ul class="legenda"><li><i class="c-ganho"></i>Ganhos</li><li><i class="c-gasto"></i>Gastos</li></ul></div>
      <div id="g-ano"></div>
    </section>
    <section class="lista" aria-labelledby="t-lista">
      <div class="linha-titulo"><h2 id="t-lista">Lançamentos de ${nomeMes(mes)}</h2>
        <div class="filtros">
          <div class="segmentos" role="group" aria-label="Mostrar">
            ${[['tudo', 'Tudo'], ['ganho', 'Ganhos'], ['gasto', 'Gastos']].map(([k, n]) => `<button type="button" data-filtro="${k}" aria-pressed="${filtro === k}">${n}</button>`).join('')}
          </div>
          <input type="search" id="busca" placeholder="Buscar natureza ou instituição" aria-label="Buscar lançamentos" value="${esc(busca)}">
        </div></div>
      <div id="lista"></div>
    </section>`}
  </main>`;

  ligarDuplicado(document.getElementById('duplicado'), () => ir('#/'));
  const mudarMes = (n) => { vista.mes = n === 0 ? mesDe(hoje()) : andarMes(vista.mes, n); ir('#/'); };
  app.querySelectorAll('[data-mes]').forEach((b) => {
    b.onclick = () => {
      const passo = Number(b.dataset.mes);
      mudarMes(passo);
      const mesmo = app.querySelector(`[data-mes="${passo}"]`);
      if (mesmo) mesmo.focus({ preventScroll: true });
    };
  });

  const gSaldo = document.getElementById('g-saldo');
  const gAno = document.getElementById('g-ano');
  const pintar = () => {
    graficoSaldo(gSaldo, mes, movMes, inicio, temBase);
    if (gAno) graficoAno(gAno, mes, base, (m) => { vista.mes = m; ir('#/'); scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); });
  };
  const ro = new ResizeObserver(pintar);
  ro.observe(gSaldo);

  const elLista = document.getElementById('lista');
  if (elLista) {
    const listar = () => { elLista.innerHTML = lista(doMes, mes); };
    listar();
    app.querySelectorAll('[data-filtro]').forEach((b) => {
      b.onclick = () => {
        filtro = b.dataset.filtro;
        app.querySelectorAll('[data-filtro]').forEach((o) => o.setAttribute('aria-pressed', o === b));
        listar();
      };
    });
    document.getElementById('busca').oninput = (e) => { busca = e.target.value; listar(); };
  }
  return () => ro.disconnect();
}

/* ---------- salário na última semana do mês ---------- */
function salario(mes, doMes) {
  const dias = diasNoMes(mes);
  const primeiro = dias - 6;
  const caiu = doMes.filter(ehSalario).sort((a, b) => b.data.localeCompare(a.data))[0];
  if (caiu) return `<p>Salário lançado em ${dataCurta(caiu.data)}: <b>${reais(doMes.filter(ehSalario).reduce((t, l) => t + l.centavos, 0))}</b></p>`;
  const atual = mesDe(hoje());
  if (mes > atual) return `<p>Salário previsto a partir de ${dataCurta(naDia(mes, primeiro))}</p>`;
  const link = `<a href="#/planilha?novo=salario">Lançar salário</a>`;
  if (mes < atual) return `<p>Nenhum salário lançado em ${nomeMes(mes)}. ${link}</p>`;
  const falta = primeiro - diaDe(hoje());
  if (falta > 0) return `<p>Salário previsto a partir de ${dataCurta(naDia(mes, primeiro))}, ${falta === 1 ? 'amanhã' : `daqui a ${falta} dias`}</p>`;
  return `<p>É a semana do seu salário. Já caiu? ${link}</p>`;
}

/* ---------- blocos ---------- */
const vazio = () => `
  <section class="comeco">
    <h2>Sua planilha está em branco</h2>
    <p>Anote seus ganhos e gastos na planilha. Assim que você preencher a primeira linha, esta página mostra seu saldo dia a dia, para onde foi o dinheiro e quanto passou por cada instituição.</p>
    <p><a class="botao" href="#/planilha">${GRADE}Preencher a planilha</a></p>
  </section>`;

function agrupar(ls, campo, semNome) {
  const g = new Map();
  for (const l of ls) {
    const chave = semAcento(l[campo]);
    if (!g.has(chave)) g.set(chave, { nome: l[campo] || semNome, itens: [] });
    g.get(chave).itens.push(l);
  }
  return [...g.values()];
}

function porNatureza(doMes, total, mes) {
  const gastos = doMes.filter((l) => l.tipo === 'gasto');
  if (!gastos.length) return `<p class="nada">Nenhum gasto em ${nomeMes(mes)}.</p>`;
  const g = agrupar(gastos, 'natureza', 'Sem natureza').map((x) => ({ ...x, v: soma(x.itens, 'gasto') })).sort((a, b) => b.v - a.v);
  const max = g[0].v;
  return `<ol class="barras">${g.map((x) => {
    const pct = (x.v / total) * 100;
    return `<li><span class="b-nome">${esc(x.nome)}</span><span class="b-valor">${reais(x.v)}</span>
      <span class="b-trilho"><i style="width:${Math.max(0.6, (x.v / max) * 100)}%"></i></span>
      <span class="b-pct">${pct < 1 ? 'menos de 1' : Math.round(pct)}%</span></li>`;
  }).join('')}</ol>`;
}

function porInstituicao(doMes, mes) {
  if (!doMes.length) return `<p class="nada">Nenhum lançamento em ${nomeMes(mes)}.</p>`;
  const g = agrupar(doMes, 'instituicao', 'Sem instituição')
    .map((x) => ({ ...x, e: soma(x.itens, 'ganho'), s: soma(x.itens, 'gasto') }))
    .sort((a, b) => (b.e + b.s) - (a.e + a.s));
  const traco = '<span class="traco">–</span>';
  return `<table class="tabela"><thead><tr><th scope="col">Instituição</th><th scope="col">Entrou</th><th scope="col">Saiu</th></tr></thead>
    <tbody>${g.map((x) => `<tr><th scope="row">${esc(x.nome)}</th><td class="t-ganho">${x.e ? reais(x.e) : traco}</td><td>${x.s ? reais(x.s) : traco}</td></tr>`).join('')}</tbody></table>`;
}

function investido() {
  const c = carteira();
  if (!c.itens.length) return '';
  return `<div class="investido"><h2>Investimentos</h2><p><b>${reais(c.valor)}</b> guardados hoje</p><p><a href="#/investimentos">Ver investimentos</a></p></div>`;
}

function lista(doMes, mes) {
  const q = semAcento(busca);
  const ls = doMes
    .filter((l) => (filtro === 'tudo' || l.tipo === filtro) && (!q || semAcento(`${l.natureza} ${l.instituicao}`).includes(q)))
    .sort((a, b) => b.data.localeCompare(a.data) || b.centavos - a.centavos);
  if (!ls.length) {
    return `<p class="nada">${doMes.length ? 'Nenhum lançamento com esse filtro.' : `Nenhum lançamento em ${nomeMes(mes)}. <a href="#/planilha">Adicionar na planilha</a>`}</p>`;
  }
  const dias = new Map();
  for (const l of ls) { if (!dias.has(l.data)) dias.set(l.data, []); dias.get(l.data).push(l); }
  return [...dias].map(([data, itens]) => `
    <div class="dia"><h3><b>${diaDe(data)}</b> ${diaDaSemana(data)}</h3>
    <ul>${itens.map((l) => `<li><span class="l-nat">${esc(l.natureza || 'Sem natureza')}</span><span class="l-inst">${esc(l.instituicao || 'Sem instituição')}</span><span class="l-valor ${l.tipo === 'ganho' ? 't-ganho' : ''}">${l.tipo === 'ganho' ? '+' : '−'}\u00a0${reais(l.centavos)}</span></li>`).join('')}</ul></div>`).join('');
}

/* ---------- gráficos ---------- */
const dica = () => document.getElementById('dica');
function mostrarDica(html, x, y) {
  const d = dica();
  d.innerHTML = html;
  d.hidden = false;
  const r = d.getBoundingClientRect();
  d.style.left = `${Math.min(innerWidth - r.width - 8, Math.max(8, x + 16 + r.width > innerWidth ? x - r.width - 16 : x + 16))}px`;
  d.style.top = `${Math.max(8, Math.min(innerHeight - r.height - 8, y - r.height / 2))}px`;
}
const esconderDica = () => { dica().hidden = true; };

/** Marcas redondas para o eixo, sempre incluindo o zero. */
export function escala(min, max) {
  min = Math.min(0, min); max = Math.max(0, max);
  if (min === max) max = 100000;
  const bruto = (max - min) / 4;
  const pot = 10 ** Math.floor(Math.log10(bruto));
  const passo = [1, 2, 2.5, 5, 10].map((k) => k * pot).find((k) => k >= bruto);
  const de = Math.floor(min / passo) * passo;
  const ate = Math.ceil(max / passo) * passo;
  const marcas = [];
  for (let v = de; v <= ate + passo / 2; v += passo) marcas.push(Math.round(v));
  return { de, ate, marcas };
}

function graficoSaldo(el, mes, doMes, inicio, temDados) {
  const L = el.clientWidth;
  if (!L) return;
  const A = L < 600 ? 210 : 260;
  const m = { t: 30, r: 4, b: 28, l: 58 };
  const dias = diasNoMes(mes);
  const atual = mesDe(hoje());
  const ultimoLanc = doMes.reduce((x, l) => Math.max(x, diaDe(l.data)), 0);
  const fim = mes < atual ? dias : mes === atual ? Math.max(diaDe(hoje()), ultimoLanc) : ultimoLanc;

  const porDia = Array.from({ length: dias + 1 }, () => []);
  for (const l of doMes) porDia[diaDe(l.data)].push(l);
  const saldos = [inicio];
  for (let d = 1; d <= dias; d++) saldos[d] = saldos[d - 1] + soma(porDia[d], 'ganho') - soma(porDia[d], 'gasto');

  const vis = saldos.slice(0, fim + 1);
  const e = escala(Math.min(...vis), Math.max(...vis));
  const w = (L - m.l - m.r) / dias;
  const x = (d) => m.l + (d - 1) * w;
  const y = (v) => m.t + (1 - (v - e.de) / (e.ate - e.de)) * (A - m.t - m.b);
  const y0 = y(0);

  let linha = '';
  for (let d = 1; d <= fim; d++) linha += `${d === 1 ? 'M' : 'L'}${x(d).toFixed(1)} ${y(saldos[d]).toFixed(1)}H${x(d + 1).toFixed(1)}`;
  const area = fim ? `${linha}V${y0.toFixed(1)}H${x(1)}Z` : '';
  const xs = x(dias - 6);
  const rotulos = (L < 600 ? [1, 10, 20, dias] : [1, 5, 10, 15, 20, 25, dias]);

  el.innerHTML = `<svg width="${L}" height="${A}" role="img" aria-label="Saldo ao longo de ${mesAno(mes)}${fim && temDados ? `: começou em ${reais(inicio)} e está em ${reais(saldos[fim])} no dia ${fim}` : ''}. Os lançamentos de cada dia estão na lista abaixo.">
    <rect class="s-salario" x="${xs}" y="${m.t}" width="${w * 7}" height="${A - m.t - m.b}"/>
    <text class="s-rotulo" x="${L < 600 ? L - m.r : xs + w * 3.5}" y="${m.t - 10}" text-anchor="${L < 600 ? 'end' : 'middle'}">Semana do salário</text>
    ${temDados ? e.marcas.map((v) => `<line class="${v === 0 ? 's-zero' : 's-grade'}" x1="${m.l}" x2="${L - m.r}" y1="${y(v)}" y2="${y(v)}"/><text class="s-eixo" x="${m.l - 10}" y="${y(v) + 4}" text-anchor="end">${curto(v)}</text>`).join('') : `<line class="s-zero" x1="${m.l}" x2="${L - m.r}" y1="${A - m.b}" y2="${A - m.b}"/>`}
    ${rotulos.map((d) => `<text class="s-eixo" x="${x(d) + w / 2}" y="${A - 8}" text-anchor="middle">${d}</text>`).join('')}
    ${fim && temDados ? `<path class="s-area" d="${area}"/><path class="s-linha" d="${linha}"/>` : ''}
    <g class="s-foco" visibility="hidden"><rect y="${m.t}" width="${w}" height="${A - m.t - m.b}"/><circle r="5"/></g>
  </svg>`;
  if (!fim || !temDados) return;
  const svg = el.firstElementChild;
  const foco = svg.querySelector('.s-foco');
  const mover = (ev) => {
    const r = svg.getBoundingClientRect();
    const d = Math.floor((ev.clientX - r.left - m.l) / w) + 1;
    if (d < 1 || d > fim) { sair(); return; }
    foco.setAttribute('visibility', 'visible');
    foco.children[0].setAttribute('x', x(d));
    foco.children[1].setAttribute('cx', x(d) + w / 2);
    foco.children[1].setAttribute('cy', y(saldos[d]));
    const itens = [...porDia[d]].sort((a, b) => b.centavos - a.centavos);
    mostrarDica(`<b class="d-valor">${reais(saldos[d])}</b><span class="d-titulo">Saldo no fim do dia ${dataCurta(naDia(mes, d))}</span>
      ${itens.length ? `<ul>${itens.slice(0, 5).map((l) => `<li><span>${esc(l.natureza || 'Sem natureza')}</span><b>${l.tipo === 'ganho' ? '+' : '−'}\u00a0${reais(l.centavos)}</b></li>`).join('')}</ul>${itens.length > 5 ? `<span class="d-titulo">e mais ${itens.length - 5}</span>` : ''}` : ''}`, ev.clientX, ev.clientY);
  };
  const sair = () => { foco.setAttribute('visibility', 'hidden'); esconderDica(); };
  svg.onpointermove = mover;
  svg.onpointerdown = mover;
  svg.onpointerleave = sair;
}

function graficoAno(el, mes, base, escolher) {
  const L = el.clientWidth;
  if (!L) return;
  const ano = mes.slice(0, 4);
  const ds = MESES.map((nome, i) => {
    const m = `${ano}-${String(i + 1).padStart(2, '0')}`;
    const ls = base.filter((l) => mesDe(l.data) === m);
    return { nome, m, g: soma(ls, 'ganho'), s: soma(ls, 'gasto') };
  });
  const e = escala(0, Math.max(...ds.map((d) => Math.max(d.g, d.s))));
  const A = 240;
  const m = { t: 10, b: 30, l: 58, r: 4 };
  const w = (L - m.l - m.r) / 12;
  const larg = Math.min(22, (w - 8) / 2);
  const y = (v) => m.t + (1 - v / e.ate) * (A - m.t - m.b);
  const barra = (x, v, c) => {
    if (!v) return '';
    const h = Math.max(1.5, y(0) - y(v));
    const r = Math.min(4, h, larg / 2);
    return `<path class="${c}" d="M${x} ${y(0)}v${-(h - r)}q0 ${-r} ${r} ${-r}h${larg - 2 * r}q${r} 0 ${r} ${r}v${h - r}z"/>`;
  };
  el.innerHTML = `<svg width="${L}" height="${A}" role="group" aria-label="Ganhos e gastos por mês em ${ano}">
    ${e.marcas.map((v) => `<line class="${v === 0 ? 'a-zero' : 'a-grade'}" x1="${m.l}" x2="${L - m.r}" y1="${y(v)}" y2="${y(v)}"/><text class="a-eixo" x="${m.l - 10}" y="${y(v) + 4}" text-anchor="end">${curto(v)}</text>`).join('')}
    ${ds.map((d, i) => {
    const cx = m.l + w * (i + 0.5);
    return `<g class="a-mes" data-i="${i}" tabindex="0" role="button" aria-label="${d.nome}: ganhos ${reais(d.g)}, gastos ${reais(d.s)}. Abrir mês"${d.m === mes ? ' aria-current="true"' : ''}>
      <rect class="a-alvo" x="${cx - w / 2 + 1}" y="0" width="${w - 2}" height="${A}" rx="6"/>
      ${barra(cx - larg - 1, d.g, 'a-ganho')}${barra(cx + 1, d.s, 'a-gasto')}
      <text class="a-nome" x="${cx}" y="${A - 9}" text-anchor="middle">${w < 44 ? d.nome[0].toUpperCase() : d.nome.slice(0, 3)}</text></g>`;
  }).join('')}</svg>`;
  el.querySelectorAll('.a-mes').forEach((g) => {
    const d = ds[g.dataset.i];
    const html = `<span class="d-titulo d-mes">${d.nome} de ${ano}</span><ul><li><span>Ganhos</span><b>${reais(d.g)}</b></li><li><span>Gastos</span><b>${reais(d.s)}</b></li><li><span>${d.g - d.s < 0 ? 'Faltou' : 'Sobrou'}</span><b>${reais(Math.abs(d.g - d.s))}</b></li></ul>`;
    g.onpointermove = (ev) => mostrarDica(html, ev.clientX, ev.clientY);
    g.onpointerleave = esconderDica;
    g.onfocus = () => { if (g.matches(':focus-visible')) { const r = g.getBoundingClientRect(); mostrarDica(html, r.right - 12, r.top + r.height / 2); } };
    g.onblur = esconderDica;
    g.onclick = () => escolher(d.m);
    g.onkeydown = (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); escolher(d.m); } };
  });
}
