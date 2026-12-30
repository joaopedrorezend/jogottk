// Testa o jogo no navegador, só com o teclado, e tira fotos em testes/telas.
// Uso: node testes/navegador.js <partida|chat|telas>
//   partida: vence a noite 1 sem presentes    chat: joga com presentes automáticos
//   telas: presentes, bebê acordando, derrota e tela em pé
// Partida e chat rodam com o jogo `V` vezes mais rápido.
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const fotos = path.join(raiz, 'testes', 'telas');
mkdirSync(fotos, { recursive: true });
const modo = process.argv[2] ?? 'partida';
const comChat = modo === 'chat', V = 3;
const nav = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--use-angle=d3d11'] });
const pag = await nav.newPage({ viewport: { width: 1280, height: 720 } });
const erros = [];
pag.on('pageerror', (e) => erros.push(e.message));
pag.on('console', (m) => ['error', 'warning'].includes(m.type()) && erros.push(m.text()));
const foto = (nome) => pag.screenshot({ path: path.join(fotos, nome + '.png') });
const estado = () => pag.evaluate(() => window.jogo.estado());

await pag.goto(pathToFileURL(path.join(raiz, 'index.html')).href);
await pag.waitForTimeout(1200);
if (modo === 'telas') await telas(); else await partida();
console.log(modo + ', erros no navegador:', erros.length ? erros : 'nenhum');
await nav.close();
process.exit(erros.length || process.exitCode ? 1 : 0);

async function partida() {
await pag.click('#jogar');
await pag.evaluate((v) => window.jogo.acelerar(v), V);
if (comChat) await pag.keyboard.press('KeyC');

const presas = new Set();
async function segurar(...teclas) {
  for (const t of [...presas]) if (!teclas.includes(t)) { await pag.keyboard.up(t); presas.delete(t); }
  for (const t of teclas) if (!presas.has(t)) { await pag.keyboard.down(t); presas.add(t); }
}
const acabou = (e) => ['ganhou', 'perdeu'].includes(e.fase);
async function ir(x, z) {
  const limite = Date.now() + 25000;
  for (;;) {
    const e = await estado();
    if (acabou(e)) return false;
    const dx = x - e.x, dz = z - e.z;
    if (Math.hypot(dx, dz) < 0.3) { await segurar(); return true; }
    if (Date.now() > limite) throw new Error(`preso em ${e.x.toFixed(1)}, ${e.z.toFixed(1)} indo para ${x}, ${z}`);
    if (e.barulho > 88) { await segurar(); await pag.waitForTimeout(400 / V); continue; }
    const t = [];
    if (Math.abs(dx) > 0.15) t.push(dx > 0 ? 'KeyD' : 'KeyA');
    if (Math.abs(dz) > 0.15) t.push(dz > 0 ? 'KeyS' : 'KeyW');
    await segurar(...t);
    await pag.waitForTimeout(15);
  }
}
const PORTA = {
  bebe: [[-5, 1], [-5, -1]], banheiro: [[0, 1], [0, -1]], cozinha: [[3, 1], [3, -1]], lavanderia: [[3.1, 3], [4.9, 3]],
};
const comodo = (x, z) => (z > 0 ? (x > 4 ? 'lavanderia' : 'sala') : x < -2 ? 'bebe' : x < 2 ? 'banheiro' : 'cozinha');
async function rota(x, z) {
  const e = await estado(), de = comodo(e.x, e.z), para = comodo(x, z);
  const pontos = [];
  let px = e.x;
  if (de !== para && de !== 'sala') { pontos.push(PORTA[de][1], PORTA[de][0]); px = PORTA[de][0][0]; }
  if (de !== para || de === 'sala') {
    pontos.push([px, 1.05]);
    const fim = para === 'sala' ? [x, 1.05] : [PORTA[para][0][0], 1.05];
    pontos.push(fim);
    if (para !== 'sala') pontos.push(...PORTA[para]);
  }
  pontos.push([x, z]);
  for (const [a, b] of pontos) if (!(await ir(a, b))) return false;
  return true;
}

const inicio = Date.now();
let fotografou = false;
for (;;) {
  let e = await estado();
  if (acabou(e) || !e.locais.length) break;
  const alvo = e.locais[0];
  if (!(await rota(alvo.x, alvo.z))) break;
  const chave = (l) => l.id + l.x;
  for (;;) {
    e = await estado();
    if (acabou(e) || !e.locais.some((l) => chave(l) === chave(alvo))) break;
    if (e.barulho > 78) { await segurar(); await pag.waitForTimeout(3500 / V); } else {
      await segurar('KeyE');
      await pag.waitForTimeout(40);
      if (!fotografou && e.barulho > 40) { fotografou = true; await foto('3-agindo-' + modo); }
    }
  }
  await segurar();
  console.log(`${Math.round((Date.now() - inicio) / 1000 * V)}s: ${alvo.id}, ${e.feitas}/6, barulho ${Math.round(e.barulho)}`);
}
const fim = await estado();
console.log(modo, 'resultado:', fim.fase, fim.motivo ?? '', `| tempo restante ${Math.round(fim.tempo)}s | brinquedos ${fim.brinquedos} | desenhos ${fim.chamadas}`);
await pag.waitForTimeout(1500);
await foto('4-fim-' + modo);
// Com o chat, perder é resultado normal. Sem ele, a noite 1 tem que ser vencível.
if (!comChat && fim.fase !== 'ganhou') process.exitCode = 1;
}

async function telas() {
await foto('1-inicio');
await pag.click('#jogar');
await pag.waitForTimeout(1500);
await foto('2-jogo');
const { sons } = await estado();
console.log('sons carregados:', sons);
if (sons.split('/')[0] !== sons.split('/')[1]) process.exitCode = 1;
const fps = await pag.evaluate(() => new Promise((ok) => {
  let q = 0; const t0 = performance.now();
  (function f() { q++; performance.now() - t0 > 2000 ? ok(Math.round(q / 2)) : requestAnimationFrame(f); })();
}));
const placa = await pag.evaluate(() => {
  const g = document.createElement('canvas').getContext('webgl');
  const e = g.getExtension('WEBGL_debug_renderer_info');
  return e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : '?';
});
console.log('quadros por segundo:', fps, '|', placa);
  for (const d of ['1', '3', '5']) await pag.keyboard.press(`Digit${d}`);
  await pag.waitForTimeout(1900);
  await foto('5-presentes');
  for (let i = 0; i < 4; i++) await pag.keyboard.press('Digit5');
  await pag.waitForFunction(() => window.jogo.estado().fase === 'acordando', null, { timeout: 9000 });
  await foto('6-acordando');
  await pag.waitForFunction(() => window.jogo.estado().fase === 'perdeu', null, { timeout: 9000 });
  await pag.waitForTimeout(1200);
  await foto('7-chorando');
  await pag.waitForTimeout(1500);
  await foto('8-derrota');
  await pag.setViewportSize({ width: 540, height: 960 });
  await pag.click('#jogar');
  await pag.waitForTimeout(1500);
  await foto('9-em-pe');
}
