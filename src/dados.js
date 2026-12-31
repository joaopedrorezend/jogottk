// Números do jogo. Para mudar a dificuldade, comece por aqui.

export const AJUSTES = {
  tempoNoite: 210,        // segundos na noite 1 (3:30)
  tempoMenosPorNoite: 15,
  tempoMinimo: 150,
  barulhoMaisPorNoite: 0.12, // +12% de barulho a cada noite
  velocidadeAndando: 2.1,
  velocidadeCorrendo: 4.4,
  barulhoCorrendo: 8,     // por segundo
  quedaParado: 4,         // quanto a barra desce por segundo
  quedaAndando: 1.5,
  fatorQuartoBebe: 1.35,  // o mesmo barulho perto do berço vale mais
  brinquedoCorrendo: 18,
  brinquedoAndando: 10,
  portaCorrendo: 7,
  portaAndando: 3,
  segundosParaSalvar: 5,  // barra cheia: tempo que o chat tem para salvar
  nivelSalvo: 88,         // precisa baixar até aqui para o bebê voltar a dormir
  brinquedosNoite1: 5,
  maximoBrinquedos: 16,
  intervaloPresentes: 0.5,
  // efeitos que duram alguns segundos
  cachorroSegundos: 10,   // Rosquinha: o cachorro late a cada 2 s
  latido: 5,
  ninarSegundos: 8,       // Boné: a canção baixa a barra e corta pela metade o que atrapalha
  ninarQueda: 3,          // por segundo
};

// modo: unico (um lugar), procura (está em um dos lugares), sequencia (em ordem)
export const TAREFAS = [
  { id: 'louca', nome: 'Lavar a louça', modo: 'unico', duracao: 10, barulho: 11, som: 'louca',
    locais: [{ x: 6, z: -4.75, acao: 'Lavar a louça' }] },
  { id: 'controle', nome: 'Achar o controle da TV', modo: 'procura', duracao: 2.5, barulho: 6, som: 'revirar',
    locais: [
      { x: -3.35, z: 3, acao: 'Procurar no sofá' },
      { x: 2.9, z: 5, acao: 'Procurar na estante' },
      { x: -6, z: 5, acao: 'Procurar na poltrona' },
    ] },
  { id: 'janela', nome: 'Fechar a janela do bebê', modo: 'unico', duracao: 5, barulho: 7, som: 'ranger',
    locais: [{ x: -4.5, z: -5.3, acao: 'Fechar a janela' }] },
  { id: 'lixo', nome: 'Levar o lixo para fora', modo: 'sequencia', duracao: 2.5, barulho: 7, som: 'revirar',
    locais: [
      { x: 2.75, z: -4.7, acao: 'Pegar o lixo' },
      { x: -1, z: 5.3, acao: 'Pôr o lixo para fora' },
    ] },
  { id: 'roupa', nome: 'Pendurar a roupa', modo: 'unico', duracao: 8, barulho: 6, som: 'revirar',
    locais: [{ x: 6.3, z: 4.4, acao: 'Pendurar a roupa' }] },
  { id: 'torneira', nome: 'Consertar a torneira', modo: 'unico', duracao: 5, barulho: 9, som: 'ferramenta',
    locais: [{ x: 0, z: -4.8, acao: 'Consertar a torneira' }] },
];

// Os cinco presentes. As moedas são só ilustrativas nesta versão.
// Quanto mais caro, mais forte. A chupeta precisa tirar pelo menos 12 (100 -> 88) para salvar o bebê.
export const PRESENTES = [
  { id: 'rosa', icone: '🌹', nome: 'Rosa', moedas: 1, lado: 'atrapalha', barulho: 6,
    efeito: 'Joga um brinquedo no chão', aviso: 'jogou um brinquedo no caminho' },
  { id: 'coracao', icone: '🫶', nome: 'Coração', moedas: 5, lado: 'ajuda', alivio: 12,
    efeito: 'Dá a chupeta', aviso: 'deu a chupeta' },
  { id: 'rosquinha', icone: '🍩', nome: 'Rosquinha', moedas: 30, lado: 'atrapalha', barulho: 10,
    efeito: 'Solta o cachorro', aviso: 'soltou o cachorro' },
  { id: 'bone', icone: '🧢', nome: 'Boné', moedas: 99, lado: 'ajuda', alivio: 20,
    efeito: 'Toca a canção de ninar', aviso: 'tocou a canção de ninar' },
  { id: 'galaxia', icone: '🌌', nome: 'Galáxia', moedas: 1000, lado: 'atrapalha', barulho: 35,
    efeito: 'Faz a casa tremer', aviso: 'fez a casa tremer' },
];
