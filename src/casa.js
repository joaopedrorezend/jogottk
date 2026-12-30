// A casa em 3D, aberta por cima. Medidas em metros; x cresce para a direita,
// z cresce na direção da câmera.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const cache = new Map();
export function cor(hex, brilho = 0) {
  const chave = hex + '|' + brilho;
  if (!cache.has(chave)) {
    cache.set(chave, new THREE.MeshLambertMaterial({
      color: hex, emissive: brilho ? hex : 0x000000, emissiveIntensity: brilho,
    }));
  }
  return cache.get(chave);
}

export function caixa(pai, [l, a, p], [x, y, z], material) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(l, a, p), material);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  pai.add(m);
  return m;
}
export function cilindro(pai, [r1, r2, a], [x, y, z], material, lados = 16) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, a, lados), material);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  pai.add(m);
  return m;
}
export function bola(pai, r, [x, y, z], material) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 14), material);
  m.position.set(x, y, z);
  m.castShadow = true;
  pai.add(m);
  return m;
}

function piso(tipo, l, p) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  if (tipo === 'madeira') {
    const tons = ['#a9713f', '#b57b47', '#9f6839', '#ad7543'];
    for (let i = 0; i < 8; i++) {
      g.fillStyle = tons[(i * 3) % 4];
      g.fillRect(0, i * 32, 256, 32);
      g.fillStyle = '#7c4d29';
      g.fillRect(0, i * 32, 256, 2);
      g.fillRect((i * 97) % 256, i * 32, 2, 32);
    }
  } else {
    const [a, b] = tipo === 'cozinha' ? ['#e9dcc0', '#c96f4a'] : ['#d5e6e6', '#8fb9bd'];
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      g.fillStyle = (i + j) % 2 ? a : b;
      g.fillRect(i * 64, j * 64, 64, 64);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(l / 2.4, p / 2.4);
  t.anisotropy = 4;
  return new THREE.MeshLambertMaterial({ map: t });
}

export const COMODOS = [
  { id: 'bebe', x1: -8, x2: -2, z1: -6, z2: 0, piso: 'madeira' },
  { id: 'banheiro', x1: -2, x2: 2, z1: -6, z2: 0, piso: 'banheiro' },
  { id: 'cozinha', x1: 2, x2: 8, z1: -6, z2: 0, piso: 'cozinha' },
  { id: 'sala', x1: -8, x2: 4, z1: 0, z2: 6, piso: 'madeira' },
  { id: 'lavanderia', x1: 4, x2: 8, z1: 0, z2: 6, piso: 'banheiro' },
];
export const comodoEm = (x, z) =>
  COMODOS.find((c) => x >= c.x1 && x <= c.x2 && z >= c.z1 && z <= c.z2)?.id ?? null;

// Portas: dentro/fora são os pontos dos dois lados.
export const PORTAS = [
  { id: 'bebe', x: -5, z: 0, eixo: 'z' },
  { id: 'banheiro', x: 0, z: 0, eixo: 'z' },
  { id: 'cozinha', x: 3, z: 0, eixo: 'z' },
  { id: 'lavanderia', x: 4, z: 3, eixo: 'x' },
];
const VAO = 1.5;

export function criarCasa(cena) {
  const casa = new THREE.Group();
  cena.add(casa);
  const solidos = [];
  const solido = (x, z, l, p) => solidos.push({ x1: x - l / 2, x2: x + l / 2, z1: z - p / 2, z2: z + p / 2 });

  // Terreno e pisos
  const grama = new THREE.Mesh(new THREE.CircleGeometry(40, 40), cor(0x23404a));
  grama.rotation.x = -Math.PI / 2;
  grama.position.y = -0.12;
  grama.receiveShadow = true;
  casa.add(grama);
  caixa(casa, [16.6, 0.1, 12.6], [0, -0.06, 0], cor(0x4a4560));
  for (const c of COMODOS) {
    const l = c.x2 - c.x1, p = c.z2 - c.z1;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(l, p), piso(c.piso, l, p));
    m.rotation.x = -Math.PI / 2;
    m.position.set((c.x1 + c.x2) / 2, 0.002, (c.z1 + c.z2) / 2);
    m.receiveShadow = true;
    casa.add(m);
  }

  // Paredes
  const corParede = { alta: cor(0x7fa7a8), interna: cor(0xd9c3a3), topo: cor(0xfff0d4) };
  function parede(x1, z1, x2, z2, altura, material) {
    const l = Math.abs(x2 - x1) + 0.2, p = Math.abs(z2 - z1) + 0.2;
    const x = (x1 + x2) / 2, z = (z1 + z2) / 2;
    caixa(casa, [l, altura, p], [x, altura / 2, z], material);
    caixa(casa, [l + 0.02, 0.06, p + 0.02], [x, altura + 0.03, z], corParede.topo);
    solido(x, z, l, p);
  }
  parede(-8, -6, 8, -6, 2, corParede.alta);
  parede(-8, -6, -8, 6, 1.3, corParede.alta);
  parede(8, -6, 8, 6, 1.3, corParede.alta);
  parede(-8, 6, -1.75, 6, 0.45, corParede.alta);
  parede(-0.25, 6, 8, 6, 0.45, corParede.alta);
  solido(-1, 6.1, 1.6, 0.2);
  let inicio = -8;
  for (const p of PORTAS.filter((q) => q.eixo === 'z')) {
    parede(inicio, 0, p.x - VAO / 2 - 0.1, 0, 1, corParede.interna);
    inicio = p.x + VAO / 2 + 0.1;
  }
  parede(inicio, 0, 8, 0, 1, corParede.interna);
  parede(-2, -6, -2, 0, 1.1, corParede.interna);
  parede(2, -6, 2, 0, 1.1, corParede.interna);
  parede(4, 0, 4, 3 - VAO / 2 - 0.1, 1, corParede.interna);
  parede(4, 3 + VAO / 2 + 0.1, 4, 6, 1, corParede.interna);

  // Folhas das portas, que balançam quando alguém passa
  const portas = PORTAS.map((p) => {
    const eixo = new THREE.Group();
    const v = VAO / 2;
    eixo.position.set(p.eixo === 'z' ? p.x - v : p.x, 0, p.eixo === 'z' ? p.z : p.z - v);
    const base = p.eixo === 'z' ? 1.75 : 0.2;
    eixo.rotation.y = base;
    const folha = caixa(eixo, [VAO - 0.15, 1.25, 0.08], [(VAO - 0.15) / 2, 0.63, 0], cor(0xe0703a));
    bola(folha, 0.06, [0.5, 0, 0.07], cor(0xffd35c, 0.3));
    casa.add(eixo);
    return { ...p, eixo3d: eixo, base, balanco: 0 };
  });
  const frente = caixa(casa, [1.5, 0.45, 0.12], [-1, 0.22, 6], cor(0xe0703a));
  frente.castShadow = false;
  caixa(casa, [1.6, 0.04, 0.8], [-1, 0.02, 5.4], cor(0x4f8a5b));

  // Quarto do bebê
  const madeiraClara = cor(0xf6e3c0), azul = cor(0x5a7fc0), rosa = cor(0xf29aa6);
  const tapete = cilindro(casa, [1.5, 1.5, 0.03], [-5, 0.02, -2.6], cor(0xf2b75a), 32);
  tapete.castShadow = false;
  cilindro(casa, [1, 1, 0.035], [-5, 0.022, -2.6], cor(0xfbe5b3), 32).castShadow = false;
  caixa(casa, [1.2, 1, 0.6], [-2.6, 0.5, -4.8], madeiraClara).rotation.y = Math.PI / 2;
  solido(-2.5, -4.8, 0.7, 1.3);
  const abajur = bola(casa, 0.2, [-2.6, 1.25, -4.8], cor(0xffc86b, 1));
  abajur.castShadow = false;
  const berco = new THREE.Group();
  berco.position.set(-6.8, 0, -4.4);
  casa.add(berco);
  caixa(berco, [1.3, 0.16, 2], [0, 0.42, 0], madeiraClara);
  caixa(berco, [1.15, 0.14, 1.85], [0, 0.56, 0], cor(0xffffff));
  for (const x of [-0.65, 0.65]) {
    caixa(berco, [0.07, 0.07, 2], [x, 1.02, 0], madeiraClara);
    for (let i = 0; i <= 8; i++) caixa(berco, [0.05, 0.7, 0.05], [x, 0.68, -0.96 + i * 0.24], madeiraClara);
  }
  for (const z of [-1, 1]) {
    caixa(berco, [1.36, z < 0 ? 1.2 : 0.75, 0.08], [0, z < 0 ? 0.6 : 0.38, z], rosa);
  }
  solido(-6.8, -4.4, 1.45, 2.1);
  // Janela do bebê: a folha desliza quando a tarefa termina
  caixa(casa, [1.9, 1.3, 0.1], [-4.5, 1.2, -5.88], cor(0xfff0d4));
  caixa(casa, [1.7, 1.1, 0.12], [-4.5, 1.2, -5.86], cor(0x8fc4ff, 0.7)).castShadow = false;
  const folhaJanela = caixa(casa, [0.85, 1.1, 0.08], [-4.92, 1.2, -5.77], cor(0xf6e3c0));
  const cortinas = [-1.05, 1.05].map((d) => caixa(casa, [0.4, 1.5, 0.1], [-4.5 + d, 1.15, -5.72], azul));

  // Banheiro
  const louca = cor(0xf7fbfb);
  caixa(casa, [0.9, 0.6, 1.9], [1.4, 0.3, -4.6], louca);
  caixa(casa, [0.66, 0.05, 1.6], [1.4, 0.6, -4.6], cor(0x7cc6d6));
  solido(1.4, -4.6, 0.95, 1.95);
  caixa(casa, [0.55, 0.42, 0.6], [-1.4, 0.21, -5], louca);
  caixa(casa, [0.6, 0.8, 0.25], [-1.4, 0.5, -5.6], louca);
  solido(-1.4, -5.3, 0.65, 1);
  caixa(casa, [0.9, 0.85, 0.55], [0, 0.42, -5.6], azul);
  caixa(casa, [0.95, 0.08, 0.6], [0, 0.88, -5.6], louca);
  caixa(casa, [0.08, 0.3, 0.08], [0, 1.05, -5.75], cor(0xb8c4cc));
  solido(0, -5.6, 1, 0.65);
  const gota = bola(casa, 0.06, [0, 1.05, -5.55], cor(0x8fe3ff, 0.8));

  // Cozinha
  const armario = cor(0x2f8f83), tampo = cor(0xf3ead8);
  caixa(casa, [4.2, 0.85, 0.7], [5.85, 0.43, -5.55], armario);
  caixa(casa, [4.25, 0.08, 0.76], [5.85, 0.89, -5.55], tampo);
  solido(5.85, -5.55, 4.3, 0.8);
  caixa(casa, [0.9, 0.04, 0.5], [6, 0.94, -5.55], cor(0x8c98a4));
  caixa(casa, [0.08, 0.4, 0.08], [6, 1.1, -5.8], cor(0xc9d2da));
  const pratos = [];
  for (let i = 0; i < 6; i++) {
    pratos.push(cilindro(casa, [0.2, 0.15, 0.05], [5.95 + (i % 2) * 0.06, 0.98 + i * 0.06, -5.5], i % 2 ? rosa : louca));
  }
  caixa(casa, [0.8, 0.03, 0.55], [4.4, 0.94, -5.55], cor(0x2c2f3a));
  const panela = cilindro(casa, [0.19, 0.17, 0.2], [4.4, 1.05, -5.55], cor(0xe04f4f));
  caixa(casa, [0.85, 1.75, 0.8], [7.45, 0.88, -3.9], cor(0xdfe7ea));
  caixa(casa, [0.04, 0.5, 0.05], [7, 1.1, -3.65], cor(0x7d8a94));
  solido(7.45, -3.9, 0.9, 0.85);
  cilindro(casa, [0.75, 0.75, 0.07], [6.3, 0.78, -1.7], tampo, 28);
  cilindro(casa, [0.08, 0.25, 0.76], [6.3, 0.38, -1.7], armario);
  solido(6.3, -1.7, 1.2, 1.2);
  const lixo = new THREE.Group();
  lixo.position.set(2.6, 0, -5.45);
  bola(lixo, 0.33, [0, 0.32, 0], cor(0x3c4356)).scale.set(1, 0.95, 1);
  cilindro(lixo, [0.12, 0.05, 0.16], [0, 0.68, 0], cor(0xf2b75a), 8);
  casa.add(lixo);
  solido(2.6, -5.45, 0.7, 0.6);

  // Sala
  const sofa = cor(0xd9574a), sofaClaro = cor(0xee7a68);
  caixa(casa, [2.8, 0.03, 3], [-5.6, 0.02, 3], cor(0x3f6f8f)).castShadow = false;
  caixa(casa, [0.95, 0.42, 2.3], [-4.2, 0.21, 3], sofa);
  caixa(casa, [0.28, 0.9, 2.3], [-3.86, 0.45, 3], sofa);
  for (const z of [-1.05, 1.05]) caixa(casa, [0.95, 0.62, 0.25], [-4.2, 0.31, 3 + z], sofa);
  for (const z of [-0.48, 0.48]) caixa(casa, [0.62, 0.16, 0.9], [-4.35, 0.48, 3 + z], sofaClaro);
  solido(-4.2, 3, 1, 2.35);
  caixa(casa, [0.5, 0.5, 2], [-7.6, 0.25, 3], cor(0x7a4f35));
  caixa(casa, [0.1, 0.85, 1.5], [-7.65, 0.98, 3], cor(0x1d2030));
  const tela = caixa(casa, [0.02, 0.72, 1.36], [-7.58, 0.98, 3], cor(0x6f9cff, 0.9));
  tela.castShadow = false;
  solido(-7.6, 3, 0.6, 2.1);
  caixa(casa, [1, 0.42, 0.95], [-7, 0.21, 5.2], cor(0xf2b75a));
  caixa(casa, [0.25, 0.9, 0.95], [-7.4, 0.45, 5.2], cor(0xf2b75a));
  solido(-7, 5.2, 1.05, 1);
  caixa(casa, [0.5, 1.1, 1.5], [3.6, 0.55, 5.05], cor(0x7a4f35));
  const livros = [0xd9574a, 0x2f8f83, 0xf2b75a, 0x5a7fc0, 0xf29aa6];
  for (let i = 0; i < 9; i++) {
    caixa(casa, [0.06, 0.28 + (i % 3) * 0.04, 0.12], [3.36, 0.75, 4.5 + i * 0.135], cor(livros[i % 5]));
  }
  solido(3.6, 5.05, 0.6, 1.6);
  cilindro(casa, [0.3, 0.22, 0.35], [-2.5, 0.18, 0.5], cor(0xe0703a));
  for (let i = 0; i < 6; i++) {
    const f = bola(casa, 0.2, [-2.5 + Math.cos(i) * 0.2, 0.6 + (i % 3) * 0.14, 0.5 + Math.sin(i) * 0.12], cor(0x4f9a5b));
    f.scale.set(0.8, 1.5, 0.8);
  }
  solido(-2.5, 0.42, 0.55, 0.55);
  const cama = cilindro(casa, [0.62, 0.68, 0.16], [1.5, 0.08, 5.1], cor(0x5a7fc0), 24);
  cilindro(casa, [0.48, 0.48, 0.02], [1.5, 0.17, 5.1], cor(0xfbe5b3), 24);

  // Lavanderia
  for (const [z, c] of [[0.75, 0xf7fbfb], [1.75, 0xdfe7ea]]) {
    caixa(casa, [0.85, 0.95, 0.85], [7.45, 0.48, z], cor(c));
    const porta = cilindro(casa, [0.27, 0.27, 0.06], [7, 0.5, z], cor(0x7cc6d6), 22);
    porta.rotation.z = Math.PI / 2;
  }
  solido(7.45, 1.25, 0.95, 1.95);
  const roupas = [];
  for (const z of [3.2, 5.6]) cilindro(casa, [0.05, 0.05, 1.5], [7.2, 0.75, z], cor(0xb8c4cc), 8);
  caixa(casa, [0.03, 0.03, 2.4], [7.2, 1.45, 4.4], cor(0xffffff));
  livros.forEach((c, i) => {
    const r = caixa(casa, [0.05, 0.55, 0.36], [7.2, 1.15, 3.5 + i * 0.45], cor(c));
    r.visible = false;
    roupas.push(r);
  });
  solido(7.2, 4.4, 0.4, 2.6);
  const cesto = cilindro(casa, [0.32, 0.26, 0.4], [5.4, 0.2, 5.4], cor(0xf2b75a));
  solido(5.4, 5.4, 0.6, 0.6);

  juntarParadas(casa, [folhaJanela, ...cortinas, gota, ...pratos, panela, lixo, ...roupas, ...portas.map((p) => p.eixo3d)]);

  // Luzes
  const ambiente = new THREE.HemisphereLight(0x9db8ff, 0x4a3b52, 1.25);
  const lua = new THREE.DirectionalLight(0xa9c4ff, 1.5);
  lua.position.set(-8, 14, 5);
  lua.castShadow = true;
  lua.shadow.mapSize.set(2048, 2048);
  Object.assign(lua.shadow.camera, { left: -11, right: 11, top: 10, bottom: -10, near: 1, far: 34 });
  lua.shadow.bias = -0.0008;
  lua.shadow.normalBias = 0.03;
  const luzAbajur = new THREE.PointLight(0xffb45c, 14, 7, 1.8);
  luzAbajur.position.set(-3, 1.6, -4.4);
  const luzTv = new THREE.PointLight(0x6f9cff, 9, 6, 1.8);
  luzTv.position.set(-6.7, 1.1, 3);
  const luzCozinha = new THREE.PointLight(0xffc98a, 9, 6.5, 1.8);
  luzCozinha.position.set(5, 1.9, -4.4);
  casa.add(ambiente, lua, luzAbajur, luzTv, luzCozinha);

  return {
    solidos, portas,
    pecas: { berco, folhaJanela, cortinas, gota, pratos, panela, lixo, roupas, cama, cesto },
    luzes: { ambiente, lua, luzAbajur, luzTv, luzCozinha },
  };
}

// Junta tudo o que nunca se mexe em poucas peças, uma por material: a placa de
// vídeo desenha dezenas de vezes menos objetos.
function juntarParadas(casa, moveis) {
  casa.updateMatrixWorld(true);
  const grupos = new Map(), paradas = [];
  (function visitar(o) {
    if (moveis.includes(o)) return;
    if (o.isMesh) {
      const chave = o.material.uuid + o.castShadow;
      if (!grupos.has(chave)) grupos.set(chave, { material: o.material, sombra: o.castShadow, geometrias: [] });
      grupos.get(chave).geometrias.push(o.geometry.clone().applyMatrix4(o.matrixWorld));
      paradas.push(o);
    }
    o.children.forEach(visitar);
  })(casa);
  for (const o of paradas) { o.removeFromParent(); o.geometry.dispose(); }
  for (const { material, sombra, geometrias } of grupos.values()) {
    const m = new THREE.Mesh(mergeGeometries(geometrias), material);
    m.castShadow = sombra;
    m.receiveShadow = true;
    casa.add(m);
    geometrias.forEach((g) => g.dispose());
  }
}

// Empurra um círculo para fora dos móveis e paredes.
export function resolverColisao(pos, raio, solidos) {
  for (let volta = 0; volta < 2; volta++) {
    for (const s of solidos) {
      const px = Math.max(s.x1, Math.min(pos.x, s.x2));
      const pz = Math.max(s.z1, Math.min(pos.z, s.z2));
      const dx = pos.x - px, dz = pos.z - pz;
      const d2 = dx * dx + dz * dz;
      if (d2 >= raio * raio) continue;
      if (d2 > 1e-8) {
        const d = Math.sqrt(d2);
        pos.x = px + (dx / d) * raio;
        pos.z = pz + (dz / d) * raio;
      } else {
        const saidas = [[pos.x - s.x1, 'x', s.x1 - raio], [s.x2 - pos.x, 'x', s.x2 + raio],
          [pos.z - s.z1, 'z', s.z1 - raio], [s.z2 - pos.z, 'z', s.z2 + raio]];
        saidas.sort((a, b) => a[0] - b[0]);
        pos[saidas[0][1]] = saidas[0][2];
      }
    }
  }
}
export const livre = (x, z, folga, solidos) =>
  Math.abs(x) < 7.6 && Math.abs(z) < 5.6 &&
  !solidos.some((s) => x > s.x1 - folga && x < s.x2 + folga && z > s.z1 - folga && z < s.z2 + folga);
