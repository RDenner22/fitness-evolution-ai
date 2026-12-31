/* Treino completo, 4 vezes na semana (A, B, C, D).
   Nada foi acrescentado: rest = null significa "intervalo não informado". */
window.FE = window.FE || {};
(() => {
  const s = (lo, hi, n = 1, x = {}) => Array.from({ length: n }, () => ({ lo, hi, ...x }));
  const MAX = (n) => Array.from({ length: n }, () => ({ max: true }));
  const ex = (exId, name) => ({ exId, name });
  const b = (id, exercises, sets, rest, technique = '') => ({ id, exercises, sets, rest, technique });
  const PROG4 = [...s(15, 20), ...s(10, 15), ...s(8, 12)];
  const PROG3 = [...s(10, 15), ...s(8, 12)];

  FE.DEFAULT_PLANS = [
    { id: 'plan-a', type: 'plan', name: 'Treino A', letter: 'A', order: 1, blocks: [
      b('a1', [ex('supino-inclinado-smith', 'Supino inclinado smith ou máquina')], [...PROG4, ...s(6, 10, 1, { tech: 'Strip set com mudança de velocidade de contração' })], [120, 180], 'Progressão de carga e strip set com mudança de velocidade de contração'),
      b('a2', [ex('supino-reto-halteres', 'Supino reto halteres')], [...PROG3, ...s(6, 10, 1, { tech: '2 drops' })], [60, 120], 'Progressão de carga e drop'),
      b('a3', [ex('supino-inclinado-halteres-bi', 'Supino inclinado com halteres'), ex('crucifixo-inclinado-bi', 'Crucifixo inclinado com halteres')], s(8, 12, 3), [60, 60], 'Bi-set'),
      b('a4', [ex('supino-declinado', 'Supino declinado')], s(8, 12, 3), [45, 45]),
      b('a5', [ex('voador', 'Voador')], s(8, 12, 3), [45, 45], 'Pico de contração de 2 segundos'),
      b('a6', [ex('rosca-direta-barra', 'Rosca direta barra em pé')], [...PROG3, ...s(6, 10, 1, { tech: '2 drops' })], [60, 120], 'Progressão de carga e drop'),
      b('a7', [ex('rosca-scott', 'Rosca scott na máquina ou no cross')], s(8, 12, 4), [60, 60], 'Pico de contração de 2 segundos'),
      b('a8', [ex('rosca-direta-barra-bi', 'Rosca direta barra'), ex('rosca-direta-corda-bi', 'Rosca direta corda')], s(8, 12, 4), [60, 60], 'Bi-set'),
    ] },
    { id: 'plan-b', type: 'plan', name: 'Treino B', letter: 'B', order: 2, blocks: [
      b('b1', [ex('agachamento-livre', 'Agachamento livre')], [...PROG4, ...s(6, 10)], [120, 180], 'Progressão de carga'),
      b('b2', [ex('leg-45-bi', 'Leg 45º'), ex('agachamento-frontal-halteres-bi', 'Agachamento frontal com halteres')], s(8, 12, 4), [90, 90], 'Bi-set'),
      b('b3', [ex('cadeira-extensora', 'Cadeira extensora')], [...s(15, 20, 2, { rest: [30, 30] }), ...s(8, 12, 2, { rest: [90, 90] }), ...s(6, 10, 1, { tech: '3 drops' })], null, 'Pico de contração de 2 segundos'),
      b('b4', [ex('flexor-deitado', 'Flexor deitado')], [...PROG4, ...s(6, 10, 2, { tech: '2 rest-pause' })], [60, 120], 'Progressão de carga e rest-pause'),
      b('b5', [ex('stiff', 'Stiff')], s(10, 15, 5), [30, 30]),
      b('b6', [ex('elevacao-quadril', 'Elevação de quadril')], s(10, 15, 5), [60, 60], 'Pico de contração de 2 segundos'),
      b('b7', [ex('adutor-bi', 'Adutor'), ex('abdutor-bi', 'Abdutor')], s(10, 15, 5), [45, 45], 'Bi-set e pico de contração de 2 segundos'),
    ] },
    { id: 'plan-c', type: 'plan', name: 'Treino C', letter: 'C', order: 3, blocks: [
      b('c1', [ex('desenvolvimento-halteres', 'Desenvolvimento sentado com halteres')], [...PROG4, ...s(6, 10, 1, { tech: '2 drops' })], [120, 180], 'Progressão de carga e drop'),
      b('c2', [ex('elevacao-frontal-corda', 'Elevação frontal corda')], [...PROG3, ...s(6, 10, 1, { tech: '2 drops' })], [60, 60], 'Progressão de carga e drop'),
      b('c3', [ex('elevacao-lateral', 'Elevação lateral')], s(8, 12, 3), [45, 45], 'Repetições parciais após a falha'),
      b('c4', [ex('elevacao-lateral-bi', 'Elevação lateral'), ex('remada-alta-barra-bi', 'Remada alta com barra')], s(8, 12, 3), [60, 60], 'Bi-set'),
      b('c5', [ex('elevacao-lateral-cabo', 'Elevação lateral unilateral no cabo')], s(8, 12, 3), [45, 45], 'Pico de contração de 2 segundos'),
      b('c6', [ex('triceps-testa-corda', 'Tríceps testa com corda no banco 45')], [...PROG3, ...s(6, 10, 1, { tech: '2 drops' })], [60, 120], 'Progressão de carga e drop'),
      b('c7', [ex('triceps-corda', 'Tríceps corda')], s(8, 12, 4), [60, 60], 'Pico de contração de 2 segundos'),
      b('c8', [ex('triceps-frances-bi', 'Tríceps francês sentado com halter'), ex('triceps-coice-bi', 'Coice com halteres')], s(8, 12, 4), [60, 60], 'Bi-set'),
      b('c9', [ex('panturrilha-em-pe', 'Panturrilha em pé na máquina ou smith com step')], [...PROG4, ...s(6, 10, 1, { tech: '2 drops' })], [60, 60], 'Progressão de carga e drop'),
    ] },
    { id: 'plan-d', type: 'plan', name: 'Treino D', letter: 'D', order: 4, blocks: [
      b('d1', [ex('remada-curvada', 'Remada curvada pronada')], [...PROG4, ...s(6, 10)], [120, 180], 'Progressão de carga'),
      b('d2', [ex('remada-baixa-aberta', 'Remada baixa pegada aberta')], [...PROG3, ...s(6, 10)], [120, 180], 'Progressão de carga e pico de contração de 2 segundos'),
      b('d3', [ex('serrote', 'Serrote')], s(8, 12, 3), null, 'Pico de contração de 2 segundos'),
      b('d4', [ex('pulley-aberto', 'Pulley frente aberto')], [...PROG3, ...s(6, 10, 1, { tech: '2 drops' })], [90, 90], 'Progressão de carga, pico de contração de 2 segundos e drop'),
      b('d5', [ex('pulley-supinado', 'Pulley frente supinado')], s(8, 12, 3), [45, 45], 'Pico de contração de 2 segundos'),
      b('d6', [ex('meio-terra', 'Meio terra')], [...PROG3, ...s(6, 10)], [120, 180], 'Progressão de carga'),
      b('d7', [ex('lombar-romano', 'Lombar no banco romano')], s(8, 12, 3), [45, 45]),
      b('d8', [ex('abdominal-supra', 'Abdominal supra na prancha')], MAX(3), [45, 45], 'Máximo de repetições possíveis'),
      b('d9', [ex('abdominal-infra', 'Abdominal infra na torre')], MAX(3), [45, 45], 'Máximo de repetições possíveis'),
    ] },
  ];

  /* Resumo, em outras palavras, das recomendações gerais. */
  FE.PLAN_TIPS = [
    ['Aquecimento', 'De 5 a 10 minutos em esteira, bicicleta, escada ou elíptico. Depois, de 2 a 5 séries leves e progressivas no primeiro aparelho do treino.'],
    ['Progressão de carga', 'Suba a carga a cada série. As duas primeiras não vão até a falha; as duas últimas vão, dentro da faixa de repetições.'],
    ['Intervalos curtos', 'Quando o descanso é de 30 a 45 segundos, a ideia é não se recuperar por completo entre as séries.'],
    ['Técnicas de intensificação', 'O material sugere que quem está no nível intermediário não use técnicas, ou pelo menos não todas logo no início.'],
  ];

  FE.DEFAULT_HABITS = [
    { id: 'habit-doce', type: 'habit', name: 'Sem açúcar', order: 1, target: null },
    { id: 'habit-refri', type: 'habit', name: 'Sem refrigerante', order: 2, target: null },
  ];
})();
