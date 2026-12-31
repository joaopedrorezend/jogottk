import * as THREE from 'three';
import { AJUSTES as A, PRESENTES } from './dados.js';
import { Noite } from './regras.js';
import { criarCasa, resolverColisao, livre, comodoEm } from './casa.js';
import { criarJogador, criarBebe, criarCachorro, criarBrinquedo } from './bonecos.js';
import { som, ligarSom, alternarMudo, pararMusica, sonsProntos, RITMO } from './sons.js';
import * as tela from './tela.js';

const canvas = document.querySelector('#cena');
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
} catch (e) {
  document.querySelector('#tela h1').textContent = 'Seu navegador não abriu o 3D';
  document.querySelector('#corpo').textContent = 'Ative a aceleração de hardware nas configurações do navegador e recarregue a página.';
  document.querySelector('#jogar').hidden = true;
  throw e;
}
let nitidez = Math.min(devicePixelRatio, 1.5);
renderer.setPixelRatio(nitidez);
renderer.shadowMap.enabled = true;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

const cena = new THREE.Scene();
cena.background = new THREE.Color(0x131a33);
cena.fog = new THREE.Fog(0x131a33, 42, 75);
const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 90);
const casa = criarCasa(cena);
const jogador = criarJogador(cena);
const bebe = criarBebe(casa.pecas.berco);
const cachorro = criarCachorro(cena);
const luzBebe = new THREE.PointLight(0xfff0d0, 0, 6, 1.6); // acende quando ele acorda
luzBebe.position.set(-6.6, 2.4, -3.2);
cena.add(luzBebe);
const INICIO = { x: -1.5, z: 2.4 };

let n = null;
let recorde = 0;
try { recorde = Number(localStorage.getItem('recorde')) || 0; } catch { /* sem armazenamento: recorde só desta sessão */ }
let brinquedos = [];
let tremor = 0, panelaCaindo = 0, automatico = false, proximoAuto = 0;
let movimento = 'parado', ultimoPasso = 0, ultimoSom = 0, fimEm = 0;
const guardados = []; // presentes que chegaram entre uma noite e outra

// Setas que marcam onde agir
const marcas = Array.from({ length: 9 }, () => {
  const m = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.38, 4),
    new THREE.MeshBasicMaterial({ color: 0xffd05c, depthTest: false, transparent: true, opacity: 0.95, toneMapped: false }));
  m.rotation.x = Math.PI;
  m.renderOrder = 5;
  m.visible = false;
  cena.add(m);
  return m;
});

function novoBrinquedo(perto = null) {
  if (brinquedos.length >= A.maximoBrinquedos) return;
  for (let i = 0; i < 60; i++) {
    const x = perto ? perto.x + (Math.random() - 0.5) * 4 : (Math.random() - 0.5) * 15;
    const z = perto ? perto.z + (Math.random() - 0.5) * 4 : (Math.random() - 0.5) * 11;
    const p = jogador.grupo.position;
    if (!livre(x, z, 0.25, casa.solidos) || Math.hypot(x - p.x, z - p.z) < 0.9) continue;
    if (perto && comodoEm(x, z) !== comodoEm(p.x, p.z)) continue;
    const b = criarBrinquedo(cena, x, z, Math.floor(Math.random() * 12));
    b.queda = perto ? 1 : 0;
    brinquedos.push(b);
    return;
  }
}

function comecar(noite) {
  ligarSom();
  n = new Noite({ noite, aoEvento });
  jogador.grupo.position.set(INICIO.x, 0, INICIO.z);
  jogador.grupo.rotation.y = 0;
  jogador.saco.visible = false;
  for (const b of brinquedos) {
    b.grupo.traverse((o) => o.geometry?.dispose());
    cena.remove(b.grupo);
  }
  brinquedos = [];
  for (let i = 0; i < A.brinquedosNoite1 + noite - 1; i++) novoBrinquedo();
  const p = casa.pecas;
  p.pratos.forEach((x) => { x.visible = true; });
  p.roupas.forEach((x) => { x.visible = false; });
  p.lixo.visible = p.gota.visible = p.cesto.visible = true;
  p.folhaJanela.position.x = -4.92;
  teclas.clear();
  tremor = panelaCaindo = 0;
  proximoAuto = 3;
  tela.montarTarefas(n.tarefas);
  tela.mostrarJogo();
  guardados.splice(0).forEach((g) => n.receber(g));
}

function aoEvento(tipo, d) {
  const p = casa.pecas;
  if (tipo === 'presente') {
    tela.avisar(`${d.dados.icone} ${d.usuario} ${d.dados.aviso}`, d.dados.lado);
    if (d.dados.id === 'rosa') { som.cair(); novoBrinquedo(jogador.grupo.position); }
    if (d.dados.id === 'coracao') som.chupeta();
    if (d.dados.id === 'rosquinha') { som.soltar(); cachorro.latir(); }
    if (d.dados.id === 'bone') som.ninar();
    if (d.dados.id === 'galaxia') {
      som.tremor();
      tremor = 2.2;
      panelaCaindo = 1;
      for (let i = 0; i < 4; i++) novoBrinquedo();
    }
  } else if (tipo === 'latido') { som.latido(); cachorro.latir(); }
  else if (tipo === 'acordando') som.alerta();
  else if (tipo === 'salvo') tela.avisar(d.usuario ? `${d.usuario} salvou a noite!` : 'Ufa! O bebê voltou a dormir', 'ajuda');
  else if (tipo === 'nao-achou') { som.naoAchou(); tela.avisar('O controle não está aqui', 'atrapalha'); }
  else if (tipo === 'etapa') { som.tarefa(); jogador.saco.visible = true; p.lixo.visible = false; tela.avisar('Agora leve até a porta da rua'); }
  else if (tipo === 'tarefa') {
    som.tarefa();
    tela.riscarTarefa(d.tarefa.id);
    if (d.tarefa.id === 'louca') p.pratos.forEach((x) => { x.visible = false; });
    if (d.tarefa.id === 'janela') p.folhaJanela.position.x = -4.5;
    if (d.tarefa.id === 'lixo') jogador.saco.visible = false;
    if (d.tarefa.id === 'roupa') p.roupas.forEach((x) => { x.visible = true; });
    if (d.tarefa.id === 'torneira') p.gota.visible = false;
  } else if (tipo === 'fim') {
    pararMusica();
    d.estado === 'ganhou' ? som.vitoria() : d.motivo === 'bebe' ? som.choro() : som.amanheceu();
    if (d.estado === 'ganhou' && n.noite > recorde) {
      recorde = n.noite;
      try { localStorage.setItem('recorde', recorde); } catch { /* idem */ }
    }
    fimEm = 1.8; // deixa ver o bebê chorando antes do placar
  }
}

// Porta de entrada dos presentes. O conector da live vai chamar só isto.
function presente(id, usuario, quantidade = 1) {
  const p = { presente: id, usuario, quantidade };
  if (n && !n.acabou) return n.receber(p);
  if (!PRESENTES.some((x) => x.id === id)) return false;
  if (guardados.length < 10) guardados.push(p);
  return true;
}

const NOMES = ['@maria', '@juninho', '@bia.gamer', '@carlos_10', '@vovo.neide', '@duda', '@leozin', '@tia.rosa'];
const nomeAleatorio = () => NOMES[Math.floor(Math.random() * NOMES.length)];
// Chat simulado: presente barato chega muito, caro chega pouco (como numa live de verdade).
const PESOS = [...Array(8).fill('rosa'), ...Array(6).fill('coracao'), ...Array(3).fill('rosquinha'), 'bone', 'bone', 'galaxia'];
function alternarAutomatico() {
  automatico = !automatico;
  proximoAuto = 1;
  tela.mostrarAutomatico(automatico);
}
tela.montarPresentes((id) => presente(id, nomeAleatorio()), alternarAutomatico);
tela.telaInicial(recorde);

const teclas = new Set();
const TECLA = { ArrowUp: 'KeyW', ArrowDown: 'KeyS', ArrowLeft: 'KeyA', ArrowRight: 'KeyD', Space: 'KeyE', ShiftRight: 'ShiftLeft' };
addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const jogando = n && !n.acabou;
  if (jogando && (TECLA[e.code] || e.code === 'KeyE')) e.preventDefault();
  if (e.repeat) return;
  teclas.add(TECLA[e.code] || e.code);
  if (e.code === 'KeyM') tela.avisar(alternarMudo() ? 'Som desligado' : 'Som ligado');
  if (!jogando) return;
  if (e.code === 'KeyH') tela.alternarPresentes();
  if (e.code === 'KeyC') alternarAutomatico();
  const i = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5'].indexOf(e.code);
  if (i >= 0) presente(PRESENTES[i].id, nomeAleatorio());
});
addEventListener('keyup', (e) => teclas.delete(TECLA[e.code] || e.code));
addEventListener('blur', () => teclas.clear());
document.querySelector('#jogar').onclick = (e) => {
  e.target.blur();
  comecar(n?.estado === 'ganhou' ? n.noite + 1 : 1);
};

const alvoCamera = new THREE.Vector3();
function ajustarTela() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
addEventListener('resize', ajustarTela);
ajustarTela();

function moverCamera(dt, t) {
  const p = jogador.grupo.position, emPe = camera.aspect < 1.1;
  // Deitada: a casa toda, no espaço entre os painéis. Em pé: perto do jogador.
  const area = tela.areaLivre();
  let distancia = 17;
  if (!emPe) {
    // A 18,5 m, numa tela de 720 de altura, a casa ocupa 1240 x 660.
    distancia = 18.5 * (innerHeight / 720) * Math.max(1240 / (area.x2 - area.x1), 660 / (area.y2 - area.y1));
  }
  const destino = emPe
    ? new THREE.Vector3(THREE.MathUtils.clamp(p.x, -5.2, 5.2), 0, p.z * 0.6 + 0.6)
    : new THREE.Vector3(0, 0, 0.35);
  // Quando o bebê acorda, a câmera vai até ele.
  const mostrarBebe = n?.motivo === 'bebe';
  if (mostrarBebe) destino.set(-6.8, 0.8, -4.6);
  const desvio = emPe || mostrarBebe ? [0, 0]
    : [innerWidth / 2 - (area.x1 + area.x2) / 2, innerHeight / 2 - (area.y1 + area.y2) / 2];
  camera.setViewOffset(innerWidth, innerHeight, desvio[0], desvio[1], innerWidth, innerHeight);
  alvoCamera.lerp(destino, 1 - Math.exp(-dt * 4));
  const d = mostrarBebe ? 6 : distancia;
  moverCamera.d = THREE.MathUtils.lerp(moverCamera.d ?? d, d, 1 - Math.exp(-dt * 4));
  camera.position.set(alvoCamera.x, moverCamera.d * 0.82, alvoCamera.z + moverCamera.d * 0.57);
  if (tremor > 0) {
    camera.position.x += Math.sin(t * 61) * 0.13 * Math.min(1, tremor);
    camera.position.y += Math.sin(t * 47) * 0.1 * Math.min(1, tremor);
  }
  camera.lookAt(alvoCamera);
}

function moverJogador(dt) {
  const p = jogador.grupo.position;
  let dx = (teclas.has('KeyD') ? 1 : 0) - (teclas.has('KeyA') ? 1 : 0);
  let dz = (teclas.has('KeyS') ? 1 : 0) - (teclas.has('KeyW') ? 1 : 0);
  const tam = Math.hypot(dx, dz);
  movimento = 'parado';
  if (!tam) return;
  const correndo = teclas.has('ShiftLeft');
  movimento = correndo ? 'correndo' : 'andando';
  const v = correndo ? A.velocidadeCorrendo : A.velocidadeAndando;
  dx /= tam; dz /= tam;
  const antes = { x: p.x, z: p.z };
  p.x += dx * v * dt;
  p.z += dz * v * dt;
  resolverColisao(p, 0.3, casa.solidos);
  const giro = Math.atan2(dx, dz) - jogador.grupo.rotation.y;
  jogador.grupo.rotation.y += Math.atan2(Math.sin(giro), Math.cos(giro)) * Math.min(1, dt * 12);

  const quarto = comodoEm(p.x, p.z) === 'bebe';
  for (const porta of casa.portas) {
    const e = porta.eixo, outro = e === 'z' ? 'x' : 'z';
    const cruzou = (antes[e] - porta[e]) * (p[e] - porta[e]) <= 0 && antes[e] !== p[e];
    if (cruzou && Math.abs(p[outro] - porta[outro]) < 0.8 && porta.balanco < 0.3) {
      porta.balanco = 1;
      som.porta();
      n.susto(correndo ? A.portaCorrendo : A.portaAndando, quarto);
    }
  }
  for (const b of brinquedos) {
    if (b.espera > 0 || b.queda > 0 || Math.hypot(b.x - p.x, b.z - p.z) > 0.42) continue;
    b.espera = 2.5;
    som.brinquedo();
    n.susto(correndo ? A.brinquedoCorrendo : A.brinquedoAndando, quarto);
    tela.avisar('Você pisou num brinquedo!', 'atrapalha');
  }
}

function alvoPerto() {
  const p = jogador.grupo.position;
  let melhor = null, menor = 1;
  for (const l of n.locaisAtivos()) {
    const d = Math.hypot(l.local.x - p.x, l.local.z - p.z);
    if (d < menor) { menor = d; melhor = l; }
  }
  return melhor;
}

const projecao = new THREE.Vector3();
let anterior = performance.now();
// PC sem folga: diminui a nitidez aos poucos, em vez de deixar o jogo travar.
let inicioMedida = 0, quadrosMedidos = 0;
function ajustarNitidez(agora) {
  quadrosMedidos++;
  const passou = agora - inicioMedida;
  if (passou < 1000) return;
  // Mais de 3 s sem quadro é aba escondida, não lentidão.
  if (inicioMedida && passou < 3000 && quadrosMedidos / passou * 1000 < 50 && nitidez > 0.6) {
    nitidez = Math.max(0.6, nitidez * 0.85);
    renderer.setPixelRatio(nitidez);
    ajustarTela();
  }
  inicioMedida = agora;
  quadrosMedidos = 0;
}

let velocidade = 1;
let agindo = false;
function quadro(agora) {
  const dt = Math.min(0.05, (agora - anterior) / 1000), t = agora / 1000;
  anterior = agora;
  ajustarNitidez(agora);
  for (let i = 0; i < velocidade; i++) simular(dt, t);
  desenhar(dt, t);
  requestAnimationFrame(quadro);
}
function simular(dt, t) {
  const p = jogador.grupo.position;
  agindo = false;

  if (n && !n.acabou) {
    if (automatico && (proximoAuto -= dt) <= 0) {
      proximoAuto = 2.5 + Math.random() * 5;
      presente(PESOS[Math.floor(Math.random() * PESOS.length)], nomeAleatorio());
    }
    moverJogador(dt);
    const alvo = movimento === 'parado' ? alvoPerto() : null;
    agindo = Boolean(alvo && teclas.has('KeyE') && n.estado === 'jogando');
    if (agindo) {
      const giro = Math.atan2(alvo.local.x - p.x, alvo.local.z - p.z - 0.6) - jogador.grupo.rotation.y;
      jogador.grupo.rotation.y += Math.atan2(Math.sin(giro), Math.cos(giro)) * Math.min(1, dt * 8);
      if (t - ultimoSom > RITMO[alvo.tarefa.som]) { ultimoSom = t; som[alvo.tarefa.som](); }
    }
    const intervalo = movimento === 'correndo' ? 0.21 : 0.48;
    if (movimento !== 'parado' && t - ultimoPasso > intervalo) { ultimoPasso = t; som.passo(movimento === 'correndo'); }
    n.atualizar(dt, { movimento, noQuarto: comodoEm(p.x, p.z) === 'bebe', alvo: agindo ? alvo : null });
    if (!n.acabou) {
      projecao.set(p.x, 2.05, p.z).project(camera);
      tela.mostrarAcao(alvo && !alvo.local.visto ? alvo : null, (projecao.x + 1) / 2 * innerWidth, (1 - projecao.y) / 2 * innerHeight, agindo);
    }
    tela.atualizarHud(n);
  } else {
    movimento = 'parado';
    if (n && fimEm > 0 && (fimEm -= dt) <= 0) tela.telaFim(n, recorde);
  }
}
function desenhar(dt, t) {
  jogador.animar(dt, movimento, agindo);
  bebe.animar(t, n?.barulho ?? 0, n?.motivo === 'bebe' || n?.estado === 'acordando');
  cachorro.animar(dt, t, Boolean(n && !n.acabou && n.cachorro > 0), jogador.grupo.position);

  const ativos = n && !n.acabou ? n.locaisAtivos() : [];
  marcas.forEach((m, i) => {
    m.visible = Boolean(ativos[i]);
    if (!ativos[i]) return;
    m.position.set(ativos[i].local.x, 1.75 + Math.sin(t * 4 + i) * 0.12, ativos[i].local.z - 0.35);
    m.rotation.y = t * 2;
  });
  for (const b of brinquedos) {
    b.espera = Math.max(0, b.espera - dt);
    b.queda = Math.max(0, b.queda - dt * 2.2);
    b.grupo.position.y = b.queda * b.queda * 5 + (b.espera > 2.2 ? Math.sin((b.espera - 2.2) * 10) * 0.3 : 0);
  }
  for (const porta of casa.portas) {
    porta.balanco = Math.max(0, porta.balanco - dt * 0.8);
    porta.eixo3d.rotation.y = porta.base - Math.sin(porta.balanco * 14) * porta.balanco * 0.35;
  }

  tremor = Math.max(0, tremor - dt);
  panelaCaindo = Math.max(0, panelaCaindo - dt * 0.4);
  const { panela, gota, cortinas } = casa.pecas;
  panela.position.y = panelaCaindo > 0 ? Math.max(0.12, 1.05 - (1 - panelaCaindo) * 4) : 1.05;
  panela.position.z = panelaCaindo > 0 ? -4.85 : -5.55;
  panela.rotation.x = panelaCaindo > 0 ? 1.4 : 0;
  gota.position.y = 1.1 - ((t * 0.9) % 1) * 0.2;
  const ventoAberto = n?.tarefas.find((x) => x.id === 'janela').feita ? 0.02 : 0.16;
  cortinas.forEach((c, i) => { c.rotation.x = -Math.abs(Math.sin(t * 1.6 + i)) * ventoAberto; });

  // No tremor a luz acaba e sobra a lanterna.
  const luz = n && n.escuro > 0 && !n.acabou ? 0.25 : 1, l = casa.luzes, k = Math.min(1, dt * 7);
  const ir = (obj, valor) => { obj.intensity += (valor * luz - obj.intensity) * k; };
  const acordado = n?.motivo === 'bebe' || n?.estado === 'acordando';
  luzBebe.intensity += ((acordado ? 16 : 0) - luzBebe.intensity) * k;
  ir(l.ambiente, 1.25);
  ir(l.lua, 1.5);
  ir(l.luzAbajur, 14);
  ir(l.luzCozinha, 9);
  ir(l.luzTv, 8 + Math.sin(t * 9) * 1.2 + Math.sin(t * 23));

  moverCamera(dt, t);
  renderer.render(cena, camera);
}
requestAnimationFrame(quadro);

// Usado pelos testes e, na próxima etapa, pelo conector da live.
window.jogo = {
  presente,
  acelerar: (v) => { velocidade = v; },
  estado: () => ({
    fase: n?.estado ?? 'inicio', noite: n?.noite, tempo: n?.tempo, barulho: n?.barulho, feitas: n?.feitas,
    motivo: n?.motivo, x: jogador.grupo.position.x, z: jogador.grupo.position.z,
    brinquedos: brinquedos.length, nitidez, sons: sonsProntos(),
    cachorro: { x: cachorro.grupo.position.x, y: cachorro.grupo.position.y, z: cachorro.grupo.position.z, giro: cachorro.grupo.rotation.y },
    chamadas: renderer.info.render.calls, triangulos: renderer.info.render.triangles,
    locais: n ? n.locaisAtivos().map(({ tarefa, local }) => ({ id: tarefa.id, x: local.x, z: local.z })) : [],
  }),
};
