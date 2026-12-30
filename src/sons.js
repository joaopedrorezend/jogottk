// Todos os sons são gerados na hora: nenhum arquivo, nenhuma licença.
let ctx = null, saida = null, ruidoBase = null;
let mudo = false;

export function ligarSom() {
  if (!ctx) {
    const Classe = window.AudioContext || window.webkitAudioContext;
    if (!Classe) return;
    ctx = new Classe();
    saida = ctx.createGain();
    saida.gain.value = mudo ? 0 : 0.5;
    const limite = ctx.createDynamicsCompressor();
    saida.connect(limite).connect(ctx.destination);
    ruidoBase = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = ruidoBase.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  ctx.resume?.().catch(() => {});
}
export function alternarMudo() {
  mudo = !mudo;
  if (saida) saida.gain.value = mudo ? 0 : 0.5;
  return mudo;
}

function envelope(volume, inicio, duracao) {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, inicio);
  g.gain.exponentialRampToValueAtTime(volume, inicio + Math.min(0.02, duracao / 4));
  g.gain.exponentialRampToValueAtTime(0.0001, inicio + duracao);
  g.connect(saida);
  return g;
}
function tom({ de, ate = de, duracao, volume = 0.3, tipo = 'sine', atraso = 0 }) {
  if (!ctx) return;
  const t = ctx.currentTime + atraso, o = ctx.createOscillator();
  o.type = tipo;
  o.frequency.setValueAtTime(de, t);
  o.frequency.exponentialRampToValueAtTime(ate, t + duracao);
  o.connect(envelope(volume, t, duracao));
  o.start(t);
  o.stop(t + duracao);
}
function ruido({ freq, duracao, volume = 0.3, tipo = 'bandpass', q = 1, atraso = 0 }) {
  if (!ctx) return;
  const t = ctx.currentTime + atraso, s = ctx.createBufferSource(), f = ctx.createBiquadFilter();
  s.buffer = ruidoBase;
  s.loop = true;
  f.type = tipo;
  f.frequency.value = freq;
  f.Q.value = q;
  s.connect(f).connect(envelope(volume, t, duracao));
  s.start(t, Math.random() * 0.5);
  s.stop(t + duracao);
}

const nota = (n) => 440 * 2 ** ((n - 69) / 12);
// Canção de ninar de Brahms (domínio público): [nota, tempo, duração]
const NINAR = [[64, 0, 1], [64, 1, 1], [67, 2, 3], [64, 5, 1], [64, 6, 1], [67, 7, 3],
  [64, 10, 1], [67, 11, 1], [72, 12, 2], [71, 14, 2], [69, 16, 2], [69, 18, 1], [67, 19, 3]];

export const som = {
  passo: (correndo) => ruido({ freq: correndo ? 210 : 130, duracao: correndo ? 0.1 : 0.06, volume: correndo ? 0.5 : 0.1, tipo: 'lowpass' }),
  brinquedo() {
    tom({ de: 900, ate: 1700, duracao: 0.12, volume: 0.35, tipo: 'square' });
    tom({ de: 1500, ate: 700, duracao: 0.16, volume: 0.3, tipo: 'square', atraso: 0.13 });
  },
  porta: () => tom({ de: 190, ate: 420, duracao: 0.5, volume: 0.13, tipo: 'sawtooth' }),
  louca: () => {
    tom({ de: 1900 + Math.random() * 1400, duracao: 0.18, volume: 0.1, tipo: 'triangle' });
    ruido({ freq: 2600, duracao: 0.25, volume: 0.07 });
  },
  revirar: () => ruido({ freq: 700 + Math.random() * 600, duracao: 0.16, volume: 0.2 }),
  ranger: () => tom({ de: 260 + Math.random() * 120, ate: 520, duracao: 0.22, volume: 0.09, tipo: 'sawtooth' }),
  cair: () => {
    ruido({ freq: 1500, duracao: 0.14, volume: 0.4 });
    tom({ de: 700, ate: 320, duracao: 0.2, volume: 0.2, tipo: 'triangle' });
  },
  latido() {
    for (const a of [0, 0.2]) {
      tom({ de: 520, ate: 170, duracao: 0.13, volume: 0.5, tipo: 'sawtooth', atraso: a });
      ruido({ freq: 900, duracao: 0.1, volume: 0.35, atraso: a });
    }
  },
  tremor() {
    ruido({ freq: 110, duracao: 2.2, volume: 1, tipo: 'lowpass' });
    for (let i = 0; i < 9; i++) tom({ de: 1200 + Math.random() * 2000, duracao: 0.25, volume: 0.12, tipo: 'triangle', atraso: 0.15 + i * 0.17 });
  },
  chupeta: () => [0, 0.12, 0.24].forEach((a, i) => tom({ de: nota(76 + i * 4), duracao: 0.2, volume: 0.2, atraso: a })),
  ninar: () => NINAR.forEach(([n, t, d]) => {
    tom({ de: nota(n + 12), duracao: d * 0.42 + 0.35, volume: 0.17, atraso: t * 0.42 });
  }),
  choro() {
    for (let i = 0; i < 4; i++) {
      tom({ de: 480, ate: 760, duracao: 0.3, volume: 0.3, tipo: 'sawtooth', atraso: i * 0.75 });
      tom({ de: 760, ate: 400, duracao: 0.4, volume: 0.3, tipo: 'sawtooth', atraso: i * 0.75 + 0.28 });
    }
  },
  alerta: () => [0, 0.16].forEach((a) => tom({ de: 880, duracao: 0.12, volume: 0.25, tipo: 'square', atraso: a })),
  tarefa: () => [72, 76, 79, 84].forEach((n, i) => tom({ de: nota(n), duracao: 0.24, volume: 0.17, tipo: 'triangle', atraso: i * 0.08 })),
  vitoria: () => [60, 64, 67, 72, 67, 72, 76].forEach((n, i) => tom({ de: nota(n), duracao: 0.35, volume: 0.2, tipo: 'triangle', atraso: i * 0.13 })),
  naoAchou: () => tom({ de: 300, ate: 180, duracao: 0.3, volume: 0.2, tipo: 'triangle' }),
};
