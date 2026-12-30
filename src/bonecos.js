import * as THREE from 'three';
import { caixa, cilindro, bola, cor } from './casa.js';

const PELE = 0xf0b98d, OLHO = 0x1d2030;

function capsula(pai, r, a, pos, material) {
  const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, a, 6, 14), material);
  m.position.set(...pos);
  m.castShadow = true;
  pai.add(m);
  return m;
}
function membro(pai, x, y, r, a, material) {
  const g = new THREE.Group();
  g.position.set(x, y, 0);
  capsula(g, r, a, [0, -a / 2 - r / 2, 0], material);
  pai.add(g);
  return g;
}

// Todos os bonecos olham para +z.
export function criarJogador(cena) {
  const g = new THREE.Group(), corpo = new THREE.Group();
  g.add(corpo);
  cena.add(g);
  const pijama = cor(0xfbe5b3), listra = cor(0xe0703a), pele = cor(PELE), cabelo = cor(0x4a2c22);
  capsula(corpo, 0.25, 0.34, [0, 0.72, 0], pijama);
  for (const y of [0.6, 0.76, 0.92]) cilindro(corpo, [0.257, 0.257, 0.055], [0, y, 0], listra, 20);
  bola(corpo, 0.29, [0, 1.36, 0], pele);
  const c = bola(corpo, 0.31, [0, 1.44, -0.05], cabelo);
  c.scale.set(1, 0.8, 1);
  for (const [x, y, z] of [[-0.12, 1.7, 0], [0.05, 1.74, -0.02], [0.17, 1.66, -0.05]]) {
    const t = cilindro(corpo, [0, 0.08, 0.2], [x, y, z], cabelo, 6);
    t.rotation.z = -x * 3;
  }
  for (const x of [-0.1, 0.1]) {
    bola(corpo, 0.065, [x, 1.36, 0.25], cor(0xffffff));
    bola(corpo, 0.035, [x, 1.355, 0.3], cor(OLHO));
    caixa(corpo, [0.12, 0.025, 0.02], [x, 1.27, 0.275], cor(0xb0705a)); // olheiras
  }
  const pernas = [-0.12, 0.12].map((x) => {
    const p = membro(corpo, x, 0.42, 0.09, 0.2, listra);
    capsula(p, 0.1, 0.1, [0, -0.33, 0.05], cor(0x5a7fc0)).rotation.x = Math.PI / 2;
    return p;
  });
  const bracos = [-0.31, 0.31].map((x) => {
    const b = membro(corpo, x, 0.98, 0.075, 0.26, pijama);
    bola(b, 0.085, [0, -0.38, 0], pele);
    return b;
  });
  const lanterna = cilindro(bracos[1], [0.07, 0.045, 0.24], [0, -0.42, 0.1], cor(0x2c2f3a), 12);
  lanterna.rotation.x = Math.PI / 2;
  const luz = new THREE.SpotLight(0xffe7b0, 60, 8.5, 0.55, 0.6, 1.4);
  luz.position.set(0.3, 1.1, 0.3);
  luz.target.position.set(0, 0, 3.4);
  luz.castShadow = true;
  luz.shadow.mapSize.set(1024, 1024);
  luz.shadow.bias = -0.002;
  luz.shadow.camera.near = 0.3;
  g.add(luz, luz.target);
  const saco = new THREE.Group();
  bola(saco, 0.27, [0, 0, 0], cor(0x3c4356));
  cilindro(saco, [0.1, 0.04, 0.13], [0, 0.3, 0], cor(0xf2b75a), 8);
  saco.position.set(0, 0.95, -0.42);
  saco.visible = false;
  corpo.add(saco);

  let fase = 0;
  return {
    grupo: g, saco, luz,
    animar(dt, movimento, agindo) {
      const v = movimento === 'correndo' ? 15 : movimento === 'andando' ? 6.5 : 0;
      fase += dt * v;
      const amplitude = movimento === 'correndo' ? 0.95 : movimento === 'andando' ? 0.4 : 0;
      const passo = Math.sin(fase) * amplitude;
      pernas[0].rotation.x = passo;
      pernas[1].rotation.x = -passo;
      if (agindo) {
        const m = Math.sin(performance.now() / 70) * 0.35;
        bracos[0].rotation.x = -1.3 + m;
        bracos[1].rotation.x = -1.3 - m;
      } else {
        // Na ponta dos pés: braços levantados, como quem não quer fazer barulho
        bracos[0].rotation.x = movimento === 'andando' ? -0.9 : -passo;
        bracos[1].rotation.x = -0.6 + passo * 0.3;
      }
      corpo.rotation.x = movimento === 'correndo' ? 0.2 : agindo ? 0.12 : 0;
      corpo.position.y = v ? Math.abs(Math.sin(fase)) * 0.06 : Math.sin(performance.now() / 500) * 0.008;
    },
  };
}

export function criarBebe(berco) {
  const g = new THREE.Group();
  g.position.set(0, 0.68, -0.35);
  berco.add(g);
  const matRosto = new THREE.MeshLambertMaterial({ color: PELE });
  const cabeca = new THREE.Group();
  cabeca.position.set(0, 0.16, -0.18);
  g.add(cabeca);
  bola(cabeca, 0.27, [0, 0, 0], matRosto);
  const cacho = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.025, 8, 14), cor(0x8a5a2f));
  cacho.position.set(0, 0.27, 0.03);
  cabeca.add(cacho);
  const olhosFechados = [], olhosAbertos = [];
  for (const x of [-0.1, 0.1]) {
    olhosFechados.push(caixa(cabeca, [0.1, 0.022, 0.03], [x, 0.12, 0.23], cor(OLHO)));
    olhosAbertos.push(bola(cabeca, 0.05, [x, 0.12, 0.225], cor(OLHO)));
  }
  const boca = bola(cabeca, 0.1, [0, -0.04, 0.22], cor(0x8c2436));
  const chupeta = cilindro(cabeca, [0.09, 0.09, 0.04], [0, -0.02, 0.28], cor(0x7cc6d6), 14);
  chupeta.rotation.x = Math.PI / 2;
  const manta = capsula(g, 0.27, 0.65, [0, 0, 0.42], cor(0x7cc6d6));
  manta.rotation.x = Math.PI / 2;
  manta.scale.set(1.35, 1, 0.8);
  const corNormal = new THREE.Color(PELE), corBrava = new THREE.Color(0xf0523f);
  return {
    grupo: g,
    animar(t, barulho, acordado) {
      const agitado = Math.max(0, (barulho - 55) / 45);
      g.rotation.x = THREE.MathUtils.lerp(g.rotation.x, acordado ? -0.55 : -0.25, 0.12);
      // Acordado, senta: a cabeça sobe e a boca aparece por cima da manta.
      cabeca.position.y = THREE.MathUtils.lerp(cabeca.position.y, acordado ? 0.42 : 0.16, 0.12);
      cabeca.rotation.x = THREE.MathUtils.lerp(cabeca.rotation.x, acordado ? -0.25 : 0, 0.12);
      cabeca.rotation.z = Math.sin(t * (acordado ? 22 : 5)) * (acordado ? 0.16 : agitado * 0.2);
      manta.scale.z = 0.8 + Math.sin(t * 1.8) * 0.05;
      matRosto.color.lerpColors(corNormal, corBrava, acordado ? 1 : agitado * 0.5);
      olhosFechados.forEach((o) => { o.visible = !acordado; });
      olhosAbertos.forEach((o) => { o.visible = acordado; });
      boca.visible = acordado;
      boca.scale.setScalar(1 + Math.sin(t * 18) * 0.2);
      chupeta.visible = !acordado;
    },
  };
}

export function criarCachorro(cena) {
  const g = new THREE.Group();
  cena.add(g);
  const pelo = cor(0xc98a4b), escuro = cor(0x6b4025);
  const tronco = capsula(g, 0.19, 0.42, [0, 0.42, 0], pelo);
  tronco.rotation.x = Math.PI / 2;
  const cabeca = new THREE.Group();
  cabeca.position.set(0, 0.62, 0.42);
  g.add(cabeca);
  bola(cabeca, 0.2, [0, 0, 0], pelo);
  caixa(cabeca, [0.16, 0.13, 0.2], [0, -0.05, 0.2], cor(0xf6e3c0));
  bola(cabeca, 0.05, [0, 0.01, 0.31], cor(OLHO));
  for (const x of [-1, 1]) {
    const o = caixa(cabeca, [0.07, 0.26, 0.13], [x * 0.2, -0.02, -0.02], escuro);
    o.rotation.z = x * 0.25;
    bola(cabeca, 0.032, [x * 0.08, 0.06, 0.17], cor(OLHO));
  }
  const patas = [[-0.12, 0.22], [0.12, 0.22], [-0.12, -0.22], [0.12, -0.22]].map(([x, z]) => {
    const p = membro(g, x, 0.34, 0.06, 0.2, escuro);
    p.position.z = z;
    return p;
  });
  const rabo = membro(g, 0, 0.5, 0.045, 0.24, escuro);
  rabo.position.z = -0.38;
  rabo.rotation.x = 2.3;
  const CAMA = { x: 1.5, z: 5.1 };
  const pos = { ...CAMA }; // posição no chão; a altura é só enfeite e fica fora da conta
  let destino = null, latindo = 0, fase = 0, deitado = 1;
  g.position.set(pos.x, 0, pos.z);
  return {
    grupo: g,
    latir() { latindo = 0.35; },
    animar(dt, t, solto, jogador) {
      latindo = Math.max(0, latindo - dt);
      // Corre só pela sala, para não atravessar parede.
      if (!solto) destino = CAMA;
      else if (!destino || destino === CAMA || Math.hypot(destino.x - pos.x, destino.z - pos.z) < 0.3) {
        do destino = { x: -2.6 + Math.random() * 5, z: 1 + Math.random() * 3.2 };
        while (Math.hypot(destino.x - pos.x, destino.z - pos.z) < 1.5);
      }
      const dx = destino.x - pos.x, dz = destino.z - pos.z, dist = Math.hypot(dx, dz);
      const andando = dist > 0.03;
      let rumo = 0; // na cama, dorme virado para a câmera
      if (andando) {
        const passo = Math.min(dist, dt * (solto ? 4.6 : 2.4));
        pos.x += (dx / dist) * passo;
        pos.z += (dz / dist) * passo;
        rumo = Math.atan2(dx, dz);
        // Desvia do jogador em vez de passar por dentro dele.
        const jx = pos.x - jogador.x, jz = pos.z - jogador.z, jd = Math.hypot(jx, jz);
        if (solto && jd < 0.6 && jd > 0.001) {
          pos.x = jogador.x + (jx / jd) * 0.6 + (jz / jd) * passo;
          pos.z = jogador.z + (jz / jd) * 0.6 - (jx / jd) * passo;
        }
      }
      const giro = rumo - g.rotation.y;
      g.rotation.y += Math.atan2(Math.sin(giro), Math.cos(giro)) * Math.min(1, dt * 10);
      deitado += ((andando ? 0 : 1) - deitado) * Math.min(1, dt * 8);
      fase += dt * (solto ? 20 : 12);
      const pe = 1 - deitado;
      g.position.set(pos.x, pe * (0.05 + Math.sin(fase) * 0.05) - deitado * 0.05, pos.z);
      patas.forEach((p, n) => {
        const correndo = Math.sin(fase + (n % 3 ? 0 : Math.PI)) * 0.8;
        p.rotation.x = correndo * pe + (n < 2 ? -1.4 : 1.4) * deitado;
      });
      tronco.scale.x = tronco.scale.z = 1 + Math.sin(t * 2) * 0.04 * deitado; // respira
      cabeca.position.y = 0.62 - deitado * 0.22;
      cabeca.rotation.x = latindo > 0 ? -0.5 : 0;
      rabo.rotation.z = Math.sin(t * 16) * 0.7 * pe;
    },
  };
}

const CORES_BRINQUEDO = [0xffd23f, 0xff6b6b, 0x4fd1a5, 0x6fb1ff];
export function criarBrinquedo(cena, x, z, n) {
  const g = new THREE.Group();
  const m = cor(CORES_BRINQUEDO[n % 4], 0.25), m2 = cor(CORES_BRINQUEDO[(n + 1) % 4], 0.25);
  if (n % 3 === 0) { // patinho
    bola(g, 0.17, [0, 0.14, 0], cor(0xffd23f, 0.25)).scale.set(1, 0.8, 1.2);
    bola(g, 0.11, [0, 0.32, 0.1], cor(0xffd23f, 0.25));
    caixa(g, [0.1, 0.04, 0.1], [0, 0.31, 0.23], cor(0xff8a3c, 0.25));
  } else if (n % 3 === 1) { // cubos
    caixa(g, [0.22, 0.22, 0.22], [-0.1, 0.11, 0], m);
    caixa(g, [0.22, 0.22, 0.22], [0.14, 0.11, 0.05], m2).rotation.y = 0.5;
    caixa(g, [0.2, 0.2, 0.2], [0, 0.32, 0.02], cor(0xf6f0e0, 0.2)).rotation.y = 0.3;
  } else { // carrinho
    caixa(g, [0.24, 0.13, 0.42], [0, 0.14, 0], m);
    caixa(g, [0.2, 0.12, 0.2], [0, 0.26, -0.03], m2);
    for (const [a, b] of [[-0.13, 0.13], [0.13, 0.13], [-0.13, -0.13], [0.13, -0.13]]) {
      cilindro(g, [0.07, 0.07, 0.05], [a, 0.07, b], cor(OLHO), 12).rotation.z = Math.PI / 2;
    }
  }
  g.position.set(x, 0, z);
  g.rotation.y = Math.random() * 6;
  cena.add(g);
  return { grupo: g, x, z, espera: 0, queda: 0 };
}
