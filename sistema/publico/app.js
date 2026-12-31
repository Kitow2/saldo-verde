import { iniciar, ao, loja } from './loja.js';
import { hoje, mesDe } from './util.js';
import { telaPainel } from './painel.js';
import { telaPlanilha } from './planilha.js';
import { telaInvestimentos } from './investimentos.js';
import { telaCompra } from './compra.js';
import { telaFixas } from './fixas.js';
import { telaSalario } from './salario.js';
import { mostrarPerfil, contarOutros } from './perfil.js';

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
  const [titulo, tela] = { planilha: ['Planilha', telaPlanilha], investimentos: ['Investimentos', telaInvestimentos], comprar: ['Posso comprar?', telaCompra], contas: ['Contas fixas', telaFixas], salario: ['Salário', telaSalario] }[nome] || ['', telaPainel];
  document.title = titulo ? `${titulo} | Saldo Verde` : 'Saldo Verde';
  document.body.dataset.tela = titulo ? nome : 'painel';
  limpar = tela(app, vista, opcoes);
  mostrarPerfil();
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
const ocupado = () => Boolean(document.querySelector('dialog[open]') || (document.activeElement && document.activeElement.closest('.grade, form')));
ao('dados', () => { if (!ocupado()) desenhar(); });
ao('perfis', () => { contarOutros(); });
// Se o programa ficar aberto de um dia para o outro, os lembretes acompanham a data.
let dia = hoje();
setInterval(() => { if (hoje() !== dia && !ocupado()) { dia = hoje(); desenhar(); contarOutros(); } }, 30000);
addEventListener('hashchange', () => { scrollTo(0, 0); desenhar(); });

iniciar().then(() => { desenhar(); contarOutros(); }).catch((e) => {
  app.innerHTML = e.message === 'antigo'
    ? '<p class="carregando">O programa foi atualizado. Feche a janela preta minimizada na barra de tarefas (Saldo Verde), feche esta janela e abra de novo o Saldo Verde. Seus dados continuam salvos.</p>'
    : '<p class="carregando">Não consegui ler seus dados. Feche esta janela e abra de novo o Saldo Verde.</p>';
});
