import { loja, lerDados, trocarPerfil, mudarPerfil, salvarTudo, PRINCIPAL } from './loja.js';
import { lembretes } from './contas.js';
import { esc, avisar, validarCampo } from './util.js';

const SETA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9.5l6 6 6-6"/></svg>';
const avisosDe = new Map();
const inicial = (nome) => esc([...nome.trim()][0].toUpperCase());
const cor = (id) => loja.perfis.findIndex((p) => p.id === id) % 4;
const foto = (p) => `<i class="foto foto-${cor(p.id)}" aria-hidden="true">${inicial(p.nome)}</i>`;
const contasPerto = (n) => (n === 1 ? '1 conta pede atenção' : `${n} contas pedem atenção`);

/** Conta os lembretes das outras pessoas, para avisar mesmo sem trocar de perfil. */
export async function contarOutros() {
  await Promise.all(loja.perfis.filter((p) => p.id !== loja.perfil).map(async (p) => {
    try {
      const d = await lerDados(p.id);
      avisosDe.set(p.id, lembretes(d.contas, d.lancamentos.filter((l) => l.data && l.centavos)).length);
    } catch (_) { avisosDe.delete(p.id); }
  }));
  mostrarPerfil();
}

export function mostrarPerfil() {
  const el = document.getElementById('perfil');
  if (!el) return;
  const atual = loja.perfis.find((p) => p.id === loja.perfil) || loja.perfis[0];
  const outros = loja.perfis.filter((p) => p.id !== atual.id);
  const temAviso = outros.some((p) => avisosDe.get(p.id));
  el.innerHTML = `<button type="button" class="perfil-botao" aria-expanded="false" aria-controls="perfil-menu" aria-label="Pessoa: ${esc(atual.nome)}. Trocar${temAviso ? '. Outra pessoa tem contas perto de vencer' : ''}">${foto(atual)}<span>${esc(atual.nome)}</span>${temAviso ? '<i class="ponto"></i>' : ''}${SETA}</button>
    <div class="perfil-menu" id="perfil-menu" hidden>
      <ul>${loja.perfis.map((p) => `<li><button type="button" data-ir="${p.id}"${p.id === atual.id ? ' aria-current="true"' : ''}>${foto(p)}<span>${esc(p.nome)}${p.id === atual.id ? '<small>Você está aqui</small>' : avisosDe.get(p.id) ? `<small>${contasPerto(avisosDe.get(p.id))}</small>` : ''}</span></button></li>`).join('')}</ul>
      <button type="button" data-f="criar">Adicionar pessoa</button>
      <button type="button" data-f="renomear">Mudar o nome de ${esc(atual.nome)}</button>
      ${atual.id !== PRINCIPAL ? `<button type="button" data-f="remover">Remover ${esc(atual.nome)}</button>` : ''}
    </div>`;
  const botao = el.querySelector('.perfil-botao');
  const menu = el.querySelector('.perfil-menu');
  const abrir = (v) => { menu.hidden = !v; botao.setAttribute('aria-expanded', v); };
  botao.onclick = () => abrir(menu.hidden);
  el.onkeydown = (e) => { if (e.key === 'Escape' && !menu.hidden) { abrir(false); botao.focus(); } };
  menu.onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    abrir(false);
    if (b.dataset.ir) { if (b.dataset.ir !== atual.id) trocar(b.dataset.ir); } else janela(b.dataset.f, atual);
  };
}
document.addEventListener('pointerdown', (e) => {
  const menu = document.getElementById('perfil-menu');
  if (menu && !menu.hidden && !e.target.closest('#perfil')) { menu.hidden = true; document.querySelector('.perfil-botao').setAttribute('aria-expanded', 'false'); }
});

async function trocar(id) {
  if (!await trocarPerfil(id)) avisar('Ainda não consegui salvar as últimas mudanças, então não troquei de pessoa. Tente de novo em instantes.');
}

function janela(acao, atual) {
  const j = document.createElement('dialog');
  j.className = 'janela';
  const remover = acao === 'remover';
  j.innerHTML = `<form novalidate><h2>${{ criar: 'Adicionar pessoa', renomear: 'Mudar nome', remover: `Remover ${esc(atual.nome)}?` }[acao]}</h2>
    ${remover ? `<p>${esc(atual.nome)} sai da lista. A planilha, as contas e os investimentos dessa pessoa ficam guardados na pasta “dados/perfis-removidos”.</p>`
    : `<label>Nome<input name="nome" maxlength="40" autocomplete="off" value="${acao === 'renomear' ? esc(atual.nome) : ''}"></label>${acao === 'criar' ? '<p class="ajuda">Cada pessoa tem planilha, contas fixas e investimentos separados.</p>' : ''}`}
    <div class="j-botoes"><button type="button" class="botao-2">Cancelar</button><button type="submit" class="botao">${{ criar: 'Adicionar', renomear: 'Salvar nome', remover: 'Remover' }[acao]}</button></div></form>`;
  document.body.append(j);
  j.querySelector('.botao-2').onclick = () => j.close();
  j.onclose = () => j.remove();
  j.querySelector('form').onsubmit = async (e) => {
    e.preventDefault();
    const campo = e.target.elements.nome;
    const nome = campo ? campo.value.trim() : '';
    if (campo) { validarCampo(campo, Boolean(nome)); if (!nome) { campo.focus(); return; } }
    try {
      if (remover) { await removerAtual(atual.id); return; }
      const id = await mudarPerfil({ acao, id: atual.id, nome });
      j.close();
      if (acao === 'criar') await trocar(id); else { mostrarPerfil(); avisar('Nome salvo.'); }
    } catch (_) { j.close(); avisar('Não consegui salvar. Confira se o programa está ligado e tente de novo.'); }
  };
  j.showModal();
}
/** Para remover, primeiro salva o que falta, depois tira da lista e volta para o perfil principal. */
async function removerAtual(id) {
  if (!await salvarTudo()) throw new Error('pendente');
  await mudarPerfil({ acao: 'remover', id });
  await trocarPerfil(PRINCIPAL);
}
