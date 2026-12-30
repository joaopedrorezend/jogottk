import test from 'node:test';
import assert from 'node:assert/strict';
import { Noite } from '../src/regras.js';
import { AJUSTES } from '../src/dados.js';

const parado = { movimento: 'parado', noQuarto: false, alvo: null };
const correr = { ...parado, movimento: 'correndo' };
function passar(n, segundos, jogador = parado) {
  for (let t = 0; t < segundos; t += 0.05) n.atualizar(0.05, jogador);
}
function fazer(n, id, indice = 0) {
  const tarefa = n.tarefas.find((t) => t.id === id);
  n.trabalhar({ tarefa, local: tarefa.locais[indice] }, 99);
}

test('correr aumenta o barulho e parar diminui', () => {
  const n = new Noite();
  passar(n, 3, correr);
  const alto = n.barulho;
  assert.ok(alto > 15);
  passar(n, 2);
  assert.ok(n.barulho < alto);
});

test('barra cheia dá tempo de salvar; sem ajuda o bebê acorda', () => {
  const n = new Noite();
  n.somar(100);
  assert.equal(n.estado, 'acordando');
  passar(n, AJUSTES.segundosParaSalvar - 1);
  assert.equal(n.estado, 'acordando', 'ficar parado não pode salvar');
  passar(n, 2);
  assert.equal(n.estado, 'perdeu');
  assert.equal(n.motivo, 'bebe');
});

test('uma chupeta salva', () => {
  const n = new Noite();
  n.somar(100);
  n.receber({ presente: 'coracao', usuario: '@ana' });
  passar(n, 0.2);
  assert.equal(n.estado, 'jogando');
});

test('o culpado é quem mandou o presente que encheu a barra', () => {
  const n = new Noite();
  n.somar(90);
  n.receber({ presente: 'galaxia', usuario: '@maria' });
  passar(n, 0.2);
  assert.equal(n.culpado, '@maria');
});

test('seis tarefas feitas ganham a noite', () => {
  const n = new Noite({ sorteio: () => 0 });
  for (const id of ['louca', 'controle', 'janela', 'lixo', 'roupa', 'torneira']) fazer(n, id);
  assert.equal(n.feitas, 5, 'o lixo ainda precisa sair');
  assert.ok(n.carregandoLixo);
  fazer(n, 'lixo', 1);
  assert.equal(n.estado, 'ganhou');
});

test('procurar no lugar errado não acha o controle', () => {
  const n = new Noite({ sorteio: () => 0.99 });
  fazer(n, 'controle', 0);
  assert.equal(n.feitas, 0);
  fazer(n, 'controle', 2);
  assert.equal(n.feitas, 1);
});

test('tempo esgotado perde', () => {
  const n = new Noite();
  passar(n, AJUSTES.tempoNoite + 1);
  assert.equal(n.motivo, 'tempo');
});

test('presente repetido entra na fila e soma no placar; desconhecido é recusado', () => {
  const n = new Noite();
  n.receber({ presente: 'rosa', usuario: '@leo', quantidade: 5 });
  assert.equal(n.receber({ presente: 'xyz', usuario: '@leo' }), false);
  passar(n, 4);
  assert.equal(n.maior('atrapalha').atrapalha, 5);
  assert.equal(n.maior('ajuda'), null);
});

test('noites seguintes são mais difíceis, com piso de tempo', () => {
  assert.ok(new Noite({ noite: 3 }).tempo < new Noite().tempo);
  assert.equal(new Noite({ noite: 50 }).tempo, AJUSTES.tempoMinimo);
});
