// Regras de uma noite. Não conhece 3D, tela nem som: só recebe o que o
// jogador fez e avisa o que aconteceu por `aoEvento`.
import { AJUSTES as A, TAREFAS, PRESENTES } from './dados.js';

export class Noite {
  constructor({ noite = 1, aoEvento = () => {}, sorteio = Math.random } = {}) {
    this.noite = noite;
    this.aoEvento = aoEvento;
    this.sorteio = sorteio;
    this.tempo = Math.max(A.tempoMinimo, A.tempoNoite - A.tempoMenosPorNoite * (noite - 1));
    this.fator = 1 + A.barulhoMaisPorNoite * (noite - 1);
    this.barulho = 0;
    this.estado = 'jogando'; // jogando | acordando | ganhou | perdeu
    this.motivo = null;      // bebe | tempo
    this.culpado = null;     // null = o próprio jogador
    this.contagem = 0;
    this.cachorro = 0;
    this.proximoLatido = 0;
    this.ninar = 0;
    this.escuro = 0;
    this.fila = [];
    this.esperaPresente = 0;
    this.placar = new Map();
    this.tarefas = TAREFAS.map((t) => ({
      ...t,
      feita: false,
      etapa: 0,
      certo: Math.floor(sorteio() * t.locais.length),
      locais: t.locais.map((l) => ({ ...l, progresso: 0, visto: false })),
    }));
  }

  get acabou() { return this.estado === 'ganhou' || this.estado === 'perdeu'; }
  get feitas() { return this.tarefas.filter((t) => t.feita).length; }
  get carregandoLixo() {
    const t = this.tarefas.find((x) => x.id === 'lixo');
    return t.etapa === 1 && !t.feita;
  }

  // Lugares onde dá para agir agora.
  locaisAtivos() {
    const saida = [];
    for (const tarefa of this.tarefas) {
      if (tarefa.feita) continue;
      tarefa.locais.forEach((local, i) => {
        if (local.visto) return;
        if (tarefa.modo === 'sequencia' && i !== tarefa.etapa) return;
        saida.push({ tarefa, local });
      });
    }
    return saida;
  }

  // jogador: { movimento: parado|andando|correndo, noQuarto, alvo: item de locaisAtivos ou null }
  atualizar(dt, jogador) {
    if (this.acabou) return;
    this.tempo -= dt;
    this.processarPresentes(dt);
    this.atualizarEfeitos(dt);

    if (this.estado === 'acordando') {
      this.contagem -= dt;
      if (this.contagem <= 0) return this.terminar('perdeu', 'bebe');
    } else if (!this.acabou) {
      this.atualizarBarulho(dt, jogador);
    }
    // A última tarefa pode ter acabado agora; ela vale mesmo com o tempo no fim.
    if (!this.acabou && this.tempo <= 0) {
      this.tempo = 0;
      this.terminar('perdeu', 'tempo');
    }
  }

  atualizarBarulho(dt, { movimento, noQuarto, alvo }) {
    const lugar = noQuarto ? A.fatorQuartoBebe : 1;
    if (alvo) {
      this.somar(alvo.tarefa.barulho * this.fator * lugar * dt);
      this.trabalhar(alvo, dt);
    } else if (movimento === 'correndo') {
      this.somar(A.barulhoCorrendo * this.fator * lugar * dt);
    } else {
      this.baixar((movimento === 'parado' ? A.quedaParado : A.quedaAndando) * dt);
    }
    if (this.ninar > 0) this.baixar(A.ninarQueda * dt);
  }

  trabalhar({ tarefa, local }, dt) {
    if (tarefa.feita || local.visto || this.acabou) return;
    local.progresso = Math.min(1, local.progresso + dt / tarefa.duracao);
    if (local.progresso < 1) return;
    local.visto = true;
    const i = tarefa.locais.indexOf(local);
    if (tarefa.modo === 'procura' && i !== tarefa.certo) {
      return this.aoEvento('nao-achou', { tarefa });
    }
    if (tarefa.modo === 'sequencia' && i < tarefa.locais.length - 1) {
      tarefa.etapa++;
      return this.aoEvento('etapa', { tarefa });
    }
    tarefa.feita = true;
    this.aoEvento('tarefa', { tarefa });
    if (this.tarefas.every((t) => t.feita)) this.terminar('ganhou', null);
  }

  // Barulho de uma vez só: pisar em brinquedo, passar pela porta.
  susto(valor, noQuarto = false) {
    if (this.estado !== 'jogando') return;
    this.somar(valor * this.fator * (noQuarto ? A.fatorQuartoBebe : 1));
  }

  somar(valor, usuario = null) {
    if (this.acabou) return;
    this.barulho = Math.min(100, this.barulho + valor);
    if (this.barulho >= 100 && this.estado === 'jogando') {
      this.estado = 'acordando';
      this.contagem = A.segundosParaSalvar;
      this.culpado = usuario;
      this.aoEvento('acordando', { usuario });
    }
  }

  baixar(valor, usuario = null) {
    this.barulho = Math.max(0, this.barulho - valor);
    if (this.estado === 'acordando' && this.barulho <= A.nivelSalvo) {
      this.estado = 'jogando';
      this.culpado = null;
      this.aoEvento('salvo', { usuario });
    }
  }

  // Única entrada de presentes. Hoje quem chama são os botões; depois, a live.
  receber({ presente, usuario, quantidade = 1 }) {
    const dados = PRESENTES.find((p) => p.id === presente);
    if (!dados) return false;
    const vezes = Math.max(1, Math.min(30, Math.floor(quantidade) || 1));
    for (let i = 0; i < vezes && this.fila.length < 200; i++) {
      this.fila.push({ dados, usuario: String(usuario || 'alguém').slice(0, 24) });
    }
    return true;
  }

  processarPresentes(dt) {
    this.esperaPresente -= dt;
    if (this.esperaPresente > 0 || !this.fila.length) return;
    this.esperaPresente = A.intervaloPresentes;
    const { dados, usuario } = this.fila.shift();
    const linha = this.placar.get(usuario) || { usuario, atrapalha: 0, ajuda: 0 };
    linha[dados.lado] += dados.moedas;
    this.placar.set(usuario, linha);
    this.aoEvento('presente', { dados, usuario });

    if (dados.id === 'rosquinha') {
      this.cachorro = A.cachorroSegundos;
      this.proximoLatido = 2;
      this.donoCachorro = usuario;
    }
    if (dados.id === 'galaxia') this.escuro = 6;
    if (dados.lado === 'atrapalha') {
      this.somar(dados.barulho * (this.ninar > 0 ? 0.5 : 1), usuario);
    } else {
      if (dados.id === 'bone') this.ninar = A.ninarSegundos;
      this.baixar(dados.alivio, usuario);
    }
  }

  atualizarEfeitos(dt) {
    this.ninar = Math.max(0, this.ninar - dt);
    this.escuro = Math.max(0, this.escuro - dt);
    if (this.cachorro > 0) {
      this.cachorro = Math.max(0, this.cachorro - dt);
      this.proximoLatido -= dt;
      if (this.proximoLatido <= 0 && this.cachorro > 0) {
        this.proximoLatido = 2;
        this.aoEvento('latido', {});
        this.somar(A.latido * (this.ninar > 0 ? 0.5 : 1), this.donoCachorro);
      }
    }
  }

  maior(lado) {
    let melhor = null;
    for (const l of this.placar.values()) {
      if (l[lado] > 0 && (!melhor || l[lado] > melhor[lado])) melhor = l;
    }
    return melhor;
  }

  terminar(estado, motivo) {
    this.estado = estado;
    this.motivo = motivo;
    this.aoEvento('fim', { estado, motivo });
  }
}
