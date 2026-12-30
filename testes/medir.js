// Mede o cachorro (dormindo e solto) e a fluidez em telas grandes.
// Uso: node testes/medir.js [chrome|msedge]
import { chromium } from 'playwright-core';
import { fileURLToPath } from 'node:url';
const nav = await chromium.launch({ channel: process.argv[2] ?? 'chrome', args: ['--enable-gpu', '--use-angle=d3d11'] });
const pag = await nav.newPage({ viewport: { width: 1920, height: 950 } });
const erros = [];
pag.on('pageerror', (e) => erros.push(e.message));
await pag.goto(new URL('../index.html', import.meta.url).href);
await pag.click('#jogar');
await pag.waitForTimeout(1500);
const amostrar = (ms) => pag.evaluate((ms) => new Promise((ok) => {
  const p = [], t0 = performance.now();
  let ant = t0, pior = 0;
  (function f(t) {
    const c = window.jogo.estado().cachorro;
    p.push(c); if (t) { pior = Math.max(pior, t - ant); ant = t; }
    if (performance.now() - t0 < ms) return requestAnimationFrame(f);
    const faixa = (k) => Math.max(...p.map((c) => c[k])) - Math.min(...p.map((c) => c[k]));
    let trocas = 0;
    for (let i = 2; i < p.length; i++) if ((p[i].y - p[i - 1].y) * (p[i - 1].y - p[i - 2].y) < 0) trocas++;
    let paradoEm = 0;
    for (let i = 1; i < p.length; i++) if (Math.hypot(p[i].x - p[i - 1].x, p[i].z - p[i - 1].z) < 0.001) paradoEm++;
    ok({ fps: Math.round(p.length / ms * 1000), piorQuadroMs: Math.round(pior), andouX: +faixa('x').toFixed(2), andouZ: +faixa('z').toFixed(2),
      tremidasNaAltura: trocas, quadrosParado: paradoEm + '/' + p.length });
  })();
}), ms);
const dormindo = await amostrar(3000);
console.log('dormindo:', dormindo);
await pag.screenshot({ path: fileURLToPath(new URL('telas/cachorro-dormindo.png', import.meta.url)) });
await pag.keyboard.press('Digit3');
await pag.waitForTimeout(400);
await pag.screenshot({ path: fileURLToPath(new URL('telas/cachorro-solto.png', import.meta.url)) });
const solto = await amostrar(5000);
console.log('solto:', solto);
await pag.waitForTimeout(4500);
const volta = await amostrar(2000);
console.log('de volta:', volta);
await pag.close();
for (const [w, h, s] of [[2560, 1300, 1], [1920, 950, 1.75]]) {
  const c = await nav.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: s });
  const q = await c.newPage();
  await q.goto(new URL('../index.html', import.meta.url).href);
  await q.click('#jogar');
  await q.waitForTimeout(6000); // tempo para a nitidez se ajustar
  const r = await q.evaluate(() => new Promise((ok) => { let n = 0; const t = performance.now();
    (function f() { n++; performance.now() - t < 3000 ? requestAnimationFrame(f) : ok({ fps: Math.round(n / 3), desenhos: window.jogo.estado().chamadas, nitidez: +window.jogo.estado().nitidez.toFixed(2) }); })(); }));
  console.log(`${w}x${h} escala ${s}:`, r);
  await c.close();
}
console.log('erros:', erros.length ? erros : 'nenhum');
await nav.close();
const ok = !erros.length && dormindo.tremidasNaAltura === 0 && volta.tremidasNaAltura === 0 && solto.andouX > 1;
console.log(ok ? 'cachorro: certo' : 'cachorro: COM PROBLEMA');
process.exit(ok ? 0 : 1);
