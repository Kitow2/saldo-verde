import { iniciar, ao, loja } from './loja.js';
import { hoje, mesDe } from './util.js';
import { telaPainel } from './painel.js';
import { telaPlanilha } from './planilha.js';
import { telaInvestimentos } from './investimentos.js';
import { telaCompra } from './compra.js';

const app = document.getElementById('app');
const falha = document.getElementById('falha');
export const vista = { mes: mesDe(hoje()) };
let limpar = null;

export function ir(rota) { if (location.hash === rota) desenhar(); else location.hash = rota; }

function desenhar() {
  if (limpar) limpar();
  document.getElementById('dica').hidden = true;
  const opcoes = new URLSearchParams(location.hash.split('?')[1] || '');
  const nome = (location.hash.match(/^#\/([a-z]+)/) || [])[1];
  const [titulo, tela] = { planilha: ['Planilha', telaPlanilha], investimentos: ['Investimentos', telaInvestimentos], comprar: ['Posso comprar?', telaCompra] }[nome] || ['', telaPainel];
  document.title = titulo ? `${titulo} | Saldo Verde` : 'Saldo Verde';
  document.body.dataset.tela = titulo ? nome : 'painel';
  limpar = tela(app, vista, opcoes);
  mostrarEstado();
}

function mostrarEstado() {
  const e = loja.estado;
  const el = document.getElementById('estado');
  if (el) {
    el.textContent = { salvo: 'Tudo salvo', salvando: 'Salvando…', erro: 'Não salvou', desligado: 'Sem conexão' }[e];
    el.dataset.estado = e;
  }
  falha.hidden = e !== 'erro' && e !== 'desligado';
  if (e === 'desligado') falha.textContent = 'O programa foi desligado. Abra de novo o Saldo Verde: o que você digitou aqui será salvo em seguida.';
  if (e === 'erro') falha.textContent = 'Não consegui gravar na pasta “dados”. Confira se o disco tem espaço e se a pasta não está bloqueada. Vou continuar tentando.';
}

ao('estado', mostrarEstado);
ao('dados', () => { if (!document.activeElement || !document.activeElement.closest('.grade, form')) desenhar(); });
addEventListener('hashchange', () => { scrollTo(0, 0); desenhar(); });

iniciar().then(desenhar).catch((e) => {
  app.innerHTML = e.message === 'antigo'
    ? '<p class="carregando">O programa foi atualizado. Feche a janela preta minimizada na barra de tarefas (Saldo Verde), feche esta janela e abra de novo o Saldo Verde. Seus dados continuam salvos.</p>'
    : '<p class="carregando">Não consegui ler seus dados. Feche esta janela e abra de novo o Saldo Verde.</p>';
});
