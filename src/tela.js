// Tudo o que é texto por cima do jogo. Nomes vindos da live entram sempre por
// textContent, nunca como HTML.
import { PRESENTES } from './dados.js';

const $ = (s) => document.querySelector(s);
const COR = { ajuda: 'var(--ajuda)', atrapalha: 'var(--atrapalha)' };
function el(tag, texto, classe) {
  const e = document.createElement(tag);
  if (texto != null) e.textContent = texto;
  if (classe) e.className = classe;
  return e;
}

const leds = Array.from({ length: 20 }, (_, i) => {
  const e = el('i');
  e.style.setProperty('--c', i < 10 ? '#5fe0a8' : i < 15 ? '#ffd05c' : '#ff5a4a');
  $('#leds').append(e);
  return e;
});

export function montarPresentes(aoClicar, aoAutomatico) {
  PRESENTES.forEach((p, i) => {
    const b = el('button');
    b.style.setProperty('--lado', COR[p.lado]);
    const texto = el('span', `${i + 1}. ${p.nome}`);
    texto.append(el('small', p.efeito));
    b.append(el('span', p.icone, 'icone'), texto);
    b.title = p.efeito;
    b.onclick = () => { b.blur(); aoClicar(p.id); };
    $('#presentes').append(b);
  });
  const auto = el('button', 'Chat automático: desligado', 'auto');
  auto.onclick = () => { auto.blur(); aoAutomatico(); };
  $('#presentes').append(auto);
}
export function mostrarAutomatico(ligado) {
  const b = $('#presentes .auto');
  b.textContent = `Chat automático: ${ligado ? 'ligado' : 'desligado'}`;
  b.classList.toggle('ligado', ligado);
}
export const alternarPresentes = () => { $('#presentes').hidden = !$('#presentes').hidden; };

export function montarTarefas(tarefas) {
  $('#tarefas ul').replaceChildren(...tarefas.map((t) => {
    const li = el('li', t.nome);
    li.dataset.id = t.id;
    return li;
  }));
}
export function riscarTarefa(id) { $(`#tarefas li[data-id="${id}"]`)?.classList.add('feita'); }
export const relogio = (s) => {
  const t = Math.ceil(Math.max(0, s));
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
};

export function atualizarHud(n) {
  $('#noite').textContent = `Noite ${n.noite}`;
  $('#tempo').textContent = relogio(n.tempo);
  $('#tempo').classList.toggle('pouco', n.tempo < 30);
  const acesos = Math.ceil(n.barulho / 5);
  leds.forEach((l, i) => l.classList.toggle('on', i < acesos));
  $('#leds').setAttribute('aria-valuenow', Math.round(n.barulho));
  const acordando = n.estado === 'acordando';
  $('#cara').textContent = acordando || n.motivo === 'bebe' ? '😭' : n.barulho > 75 ? '😣' : n.barulho > 45 ? '😕' : '😴';
  $('#monitor').classList.toggle('perigo', acordando || n.barulho > 80);
  $('#alarme').hidden = !acordando;
  if (acordando) $('#alarme span').textContent = `Mande uma ajuda! ${Math.ceil(n.contagem)}`;
}

export function avisar(texto, lado = 'ajuda') {
  const e = el('div', texto);
  e.style.setProperty('--lado', COR[lado]);
  $('#avisos').append(e);
  while ($('#avisos').children.length > 3) $('#avisos').firstChild.remove();
  setTimeout(() => e.remove(), 2600);
}

export function mostrarAcao(alvo, x, y, agindo) {
  const caixa = $('#acao');
  caixa.hidden = !alvo;
  if (!alvo) return;
  const s = caixa.querySelector('span');
  const texto = alvo.local.acao;
  if (s.dataset.t !== texto) {
    s.dataset.t = texto;
    s.replaceChildren(el('kbd', 'E'), texto);
  }
  caixa.style.left = `${x}px`;
  caixa.style.top = `${y}px`;
  caixa.style.borderColor = agindo ? 'var(--ajuda)' : '';
  caixa.querySelector('i').style.width = `${alvo.local.progresso * 100}%`;
}

let relogioRodape;
export function mostrarJogo() {
  $('#tela').hidden = true;
  $('#hud').hidden = false;
  // Os controles somem depois de um tempo para não tampar a porta da rua.
  $('#rodape').hidden = false;
  clearTimeout(relogioRodape);
  relogioRodape = setTimeout(() => { $('#rodape').hidden = true; }, 12000);
}
// Pedaço da tela que sobra entre os painéis: a casa inteira cabe nele.
export function areaLivre() {
  const jogando = !$('#hud').hidden;
  const caixa = (s) => $(s).getBoundingClientRect();
  return {
    x1: jogando ? caixa('#tarefas').right + 6 : 0,
    x2: innerWidth - 8,
    y1: jogando ? caixa('#monitor').bottom + 6 : 20,
    y2: jogando && !$('#presentes').hidden ? caixa('#presentes').top - 6 : innerHeight - 8,
  };
}

export function telaInicial(recorde) {
  $('#tela h1').textContent = 'Não Acorda o Bebê';
  $('#corpo').replaceChildren(
    el('p', 'São 3 da manhã e o bebê finalmente dormiu. Termine 6 tarefas em 5 minutos sem encher a barra de barulho.'),
    el('p', 'Correr é rápido, mas faz barulho. Ficar parado acalma o bebê. Cuidado com os brinquedos no chão.'),
    ...(recorde ? [el('p', `Seu recorde: ${recorde} ${recorde === 1 ? 'noite vencida' : 'noites vencidas'}`)] : []),
  );
  $('#jogar').textContent = 'Começar a noite 1';
}

export function telaFim(n, recorde) {
  const venceu = n.estado === 'ganhou';
  $('#tela h1').textContent = venceu ? `Noite ${n.noite} vencida!` : n.motivo === 'tempo' ? 'Amanheceu!' : 'O bebê acordou!';
  const frase = venceu ? `Sobraram ${relogio(n.tempo)} e o bebê continua dormindo.`
    : n.motivo === 'tempo' ? `O tempo acabou com ${n.feitas} de 6 tarefas feitas.`
      : n.culpado ? `Foi ${n.culpado} que acordou o bebê!` : 'E dessa vez a culpa foi sua.';
  const quadro = el('div', null, 'ranking');
  for (const [lado, titulo] of [['atrapalha', 'Quem mais atrapalhou'], ['ajuda', 'Quem mais salvou']]) {
    const m = n.maior(lado), d = el('div');
    d.style.setProperty('--lado', COR[lado]);
    d.append(el('small', titulo), el('strong', m ? m.usuario : 'Ninguém'), el('small', m ? `${m[lado]} moedas` : ''));
    quadro.append(d);
  }
  $('#corpo').replaceChildren(el('p', frase), quadro, el('p', `Recorde: ${recorde} ${recorde === 1 ? 'noite vencida' : 'noites vencidas'}`));
  $('#jogar').textContent = venceu ? `Ir para a noite ${n.noite + 1}` : 'Tentar de novo';
  $('#acao').hidden = true;
  $('#alarme').hidden = true;
  $('#tela').hidden = false;
}
