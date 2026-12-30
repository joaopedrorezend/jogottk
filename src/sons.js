// Gravações reais, todas CC0 (ver sons/LICENCAS.md), embutidas no jogo.js.
import brinquedo1 from './sons/brinquedo1.wav';
import brinquedo2 from './sons/brinquedo2.wav';
import cair from './sons/cair.ogg';
import choro from './sons/choro.wav';
import chupeta from './sons/chupeta.ogg';
import despertador from './sons/despertador.ogg';
import ferramenta1 from './sons/ferramenta1.ogg';
import ferramenta2 from './sons/ferramenta2.ogg';
import janela1 from './sons/janela1.ogg';
import janela2 from './sons/janela2.ogg';
import latido from './sons/latido.wav';
import louca1 from './sons/louca1.ogg';
import louca2 from './sons/louca2.ogg';
import louca3 from './sons/louca3.ogg';
import louca4 from './sons/louca4.ogg';
import nada from './sons/nada.ogg';
import ninar from './sons/ninar.wav';
import panela from './sons/panela.ogg';
import pano1 from './sons/pano1.ogg';
import pano2 from './sons/pano2.ogg';
import pano3 from './sons/pano3.ogg';
import passo0 from './sons/passo0.ogg';
import passo1 from './sons/passo1.ogg';
import passo2 from './sons/passo2.ogg';
import passo3 from './sons/passo3.ogg';
import passo4 from './sons/passo4.ogg';
import porta1 from './sons/porta1.ogg';
import porta2 from './sons/porta2.ogg';
import resmungo from './sons/resmungo.wav';
import tarefa from './sons/tarefa.ogg';
import tremor from './sons/tremor.wav';
import vitoria from './sons/vitoria.ogg';

const ARQUIVOS = { brinquedo1, brinquedo2, cair, choro, chupeta, despertador, ferramenta1, ferramenta2, janela1, janela2, latido, louca1, louca2, louca3, louca4, nada, ninar, panela, pano1, pano2, pano3, passo0, passo1, passo2, passo3, passo4, porta1, porta2, resmungo, tarefa, tremor, vitoria };
const audios = {}; // nome -> { buffer, ganho }
let ctx = null, saida = null, musica = null;
let mudo = false;
const VOLUME = 0.7;

export function ligarSom() {
  if (!ctx) {
    const Classe = window.AudioContext || window.webkitAudioContext;
    if (!Classe) return;
    ctx = new Classe();
    saida = ctx.createGain();
    saida.gain.value = mudo ? 0 : VOLUME;
    saida.connect(ctx.createDynamicsCompressor()).connect(ctx.destination);
    for (const [nome, bytes] of Object.entries(ARQUIVOS)) {
      ctx.decodeAudioData(bytes.slice().buffer).then((buffer) => {
        // Iguala os volumes: cada gravação veio de um lugar.
        let pico = 0.01;
        for (const v of buffer.getChannelData(0)) pico = Math.max(pico, Math.abs(v));
        audios[nome] = { buffer, ganho: 0.9 / pico };
      }, (e) => console.error('som não abriu:', nome, e));
    }
  }
  ctx.resume?.().catch(() => {});
}
export function alternarMudo() {
  mudo = !mudo;
  if (saida) saida.gain.value = mudo ? 0 : VOLUME;
  return mudo;
}
export const sonsProntos = () => `${Object.keys(audios).length}/${Object.keys(ARQUIVOS).length}`;

// nomes: um som ou vários, para sortear. variar muda um pouco o tom, para não
// repetir sempre igual.
function tocar(nomes, volume, { atraso = 0, duracao, variar = 0, abafar = 0 } = {}) {
  const nome = [].concat(nomes)[Math.floor(Math.random() * [].concat(nomes).length)];
  const a = audios[nome];
  if (!a) return null;
  const f = ctx.createBufferSource(), g = ctx.createGain(), t = ctx.currentTime + atraso;
  f.buffer = a.buffer;
  f.playbackRate.value = 1 + (Math.random() * 2 - 1) * variar;
  g.gain.value = volume * a.ganho;
  let ultimo = f;
  if (abafar) {
    const filtro = ctx.createBiquadFilter();
    filtro.type = 'lowpass';
    filtro.frequency.value = abafar;
    ultimo = f.connect(filtro);
  }
  ultimo.connect(g).connect(saida);
  if (duracao) f.start(t, 0, duracao); else f.start(t);
  return { f, g };
}
export function pararMusica() {
  if (!musica) return;
  musica.g.gain.setTargetAtTime(0, ctx.currentTime, 0.15);
  musica.f.stop(ctx.currentTime + 0.8);
  musica = null;
}

// De quanto em quanto tempo cada som se repete durante uma tarefa (segundos).
export const RITMO = { louca: 0.55, revirar: 0.5, ranger: 0.75, ferramenta: 0.6 };

const PASSOS = ['passo0', 'passo1', 'passo2', 'passo3', 'passo4'];
export const som = {
  passo: (correndo) => tocar(PASSOS, correndo ? 0.5 : 0.12, { variar: 0.08, abafar: correndo ? 0 : 900 }),
  brinquedo: () => tocar(['brinquedo1', 'brinquedo2'], 0.6, { variar: 0.1 }),
  porta: () => tocar(['porta1', 'porta2'], 0.45, { variar: 0.08 }),
  louca: () => tocar(['louca1', 'louca2', 'louca3', 'louca4'], 0.4, { variar: 0.06 }),
  revirar: () => tocar(['pano1', 'pano2', 'pano3'], 0.4, { variar: 0.08 }),
  ranger: () => tocar(['janela1', 'janela2'], 0.4, { variar: 0.08 }),
  ferramenta: () => tocar(['ferramenta1', 'ferramenta2'], 0.4, { variar: 0.06 }),
  cair: () => tocar('cair', 0.5, { variar: 0.08 }),
  latido: () => tocar('latido', 0.8, { duracao: 0.98, variar: 0.04 }), // dois latidos
  soltar: () => tocar('latido', 0.8),                                  // quatro
  tremor() {
    tocar('tremor', 1);
    tocar('panela', 0.6, { atraso: 0.35 });
    for (let i = 0; i < 3; i++) tocar(['louca1', 'louca2', 'louca3'], 0.35, { atraso: 0.2 + i * 0.5, variar: 0.1 });
  },
  chupeta: () => tocar('chupeta', 0.35),
  ninar() { pararMusica(); musica = tocar('ninar', 0.5); },
  choro: () => tocar('choro', 0.85),
  alerta: () => tocar('resmungo', 0.75),
  tarefa: () => tocar('tarefa', 0.35),
  vitoria: () => tocar('vitoria', 0.5),
  naoAchou: () => tocar('nada', 0.4),
  amanheceu: () => [0, 0.5, 1].forEach((atraso) => tocar('despertador', 0.4, { atraso })),
};
