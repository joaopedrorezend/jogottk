// Números do jogo. Para mudar a dificuldade, comece por aqui.

export const AJUSTES = {
  tempoNoite: 300,        // segundos na noite 1
  tempoMenosPorNoite: 20,
  tempoMinimo: 180,
  barulhoMaisPorNoite: 0.12, // +12% de barulho a cada noite
  velocidadeAndando: 2.1,
  velocidadeCorrendo: 4.4,
  barulhoCorrendo: 8,     // por segundo
  quedaParado: 6,         // quanto a barra desce por segundo
  quedaAndando: 2.5,
  fatorQuartoBebe: 1.35,  // o mesmo barulho perto do berço vale mais
  brinquedoCorrendo: 14,
  brinquedoAndando: 7,
  portaCorrendo: 7,
  portaAndando: 2,
  segundosParaSalvar: 5,  // barra cheia: tempo que o chat tem para salvar
  nivelSalvo: 88,         // precisa baixar até aqui para o bebê voltar a dormir
  brinquedosNoite1: 5,
  maximoBrinquedos: 24,
  intervaloPresentes: 0.5,
};

// modo: unico (um lugar), procura (está em um dos lugares), sequencia (em ordem)
export const TAREFAS = [
  { id: 'louca', nome: 'Lavar a louça', modo: 'unico', duracao: 10, barulho: 9, som: 'louca',
    locais: [{ x: 6, z: -4.75, acao: 'Lavar a louça' }] },
  { id: 'controle', nome: 'Achar o controle da TV', modo: 'procura', duracao: 2.5, barulho: 5, som: 'revirar',
    locais: [
      { x: -3.35, z: 3, acao: 'Procurar no sofá' },
      { x: 2.9, z: 5, acao: 'Procurar na estante' },
      { x: -6, z: 5, acao: 'Procurar na poltrona' },
    ] },
  { id: 'janela', nome: 'Fechar a janela do bebê', modo: 'unico', duracao: 5, barulho: 6, som: 'ranger',
    locais: [{ x: -4.5, z: -5.3, acao: 'Fechar a janela' }] },
  { id: 'lixo', nome: 'Levar o lixo para fora', modo: 'sequencia', duracao: 2.5, barulho: 6, som: 'revirar',
    locais: [
      { x: 2.75, z: -4.7, acao: 'Pegar o lixo' },
      { x: -1, z: 5.3, acao: 'Pôr o lixo para fora' },
    ] },
  { id: 'roupa', nome: 'Pendurar a roupa', modo: 'unico', duracao: 8, barulho: 5, som: 'revirar',
    locais: [{ x: 6.3, z: 4.4, acao: 'Pendurar a roupa' }] },
  { id: 'torneira', nome: 'Consertar a torneira', modo: 'unico', duracao: 5, barulho: 7, som: 'ferramenta',
    locais: [{ x: 0, z: -4.8, acao: 'Consertar a torneira' }] },
];

// Os cinco presentes. As moedas são só ilustrativas nesta versão.
export const PRESENTES = [
  { id: 'rosa', icone: '🌹', nome: 'Rosa', moedas: 1, lado: 'atrapalha', barulho: 4,
    efeito: 'Joga um brinquedo no chão', aviso: 'jogou um brinquedo no caminho' },
  { id: 'coracao', icone: '🫶', nome: 'Coração', moedas: 5, lado: 'ajuda', alivio: 15,
    efeito: 'Dá a chupeta', aviso: 'deu a chupeta' },
  { id: 'rosquinha', icone: '🍩', nome: 'Rosquinha', moedas: 30, lado: 'atrapalha', barulho: 8,
    efeito: 'Solta o cachorro', aviso: 'soltou o cachorro' },
  { id: 'bone', icone: '🧢', nome: 'Boné', moedas: 99, lado: 'ajuda', alivio: 30,
    efeito: 'Toca a canção de ninar', aviso: 'tocou a canção de ninar' },
  { id: 'galaxia', icone: '🌌', nome: 'Galáxia', moedas: 1000, lado: 'atrapalha', barulho: 24,
    efeito: 'Faz a casa tremer', aviso: 'fez a casa tremer' },
];
