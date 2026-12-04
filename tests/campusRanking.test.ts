import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateCampusRankings, calculateModalityPodiums } from '../src/lib/campusRanking.ts';
import type { Campus, CollectiveTeam, IndividualPodium, Match, Modality } from '../src/types/database.ts';

const CAMPUSES: Campus[] = [
  { id: 'campus-brasilia', name: 'Campus Brasília', short_name: 'Brasília', city: 'Brasília - DF' },
  { id: 'campus-taguatinga', name: 'Campus Taguatinga', short_name: 'Taguatinga', city: 'Taguatinga - DF' },
  { id: 'campus-gama', name: 'Campus Gama', short_name: 'Gama', city: 'Gama - DF' },
];

const MODALITIES: Modality[] = [
  {
    id: 'futsal-masc',
    name: 'Futsal',
    category: 'Masculino',
    type: 'coletiva',
    stage: 'Geral',
    format: 'grupos_3',
    icon: 'Flame',
    rules_summary: '',
    order_index: 1,
  },
  {
    id: 'volei-misto',
    name: 'Vôlei de Quadra',
    category: 'Misto',
    type: 'coletiva',
    stage: 'Geral',
    format: 'grupos_4',
    icon: 'Activity',
    rules_summary: '',
    order_index: 2,
  },
  {
    id: 'xadrez-aberto',
    name: 'Xadrez',
    category: 'Aberto',
    type: 'individual',
    stage: 'Geral',
    format: 'suico',
    icon: 'Crown',
    rules_summary: '',
    order_index: 3,
  },
  {
    id: 'natacao',
    name: 'Natação',
    category: 'Geral',
    type: 'individual',
    stage: 'Geral',
    format: 'eliminatoria_simples',
    icon: 'Waves',
    rules_summary: '',
    order_index: 4,
  },
];

const TEAMS: CollectiveTeam[] = [
  { id: 't-fut-bsb', name: 'Águias BSB', modality_id: 'futsal-masc', campus_id: 'campus-brasilia', avatar_key: 'a' },
  { id: 't-fut-tag', name: 'Fúria Taguá', modality_id: 'futsal-masc', campus_id: 'campus-taguatinga', avatar_key: 'b' },
  { id: 't-vol-bsb', name: 'Vôlei BSB', modality_id: 'volei-misto', campus_id: 'campus-brasilia', avatar_key: 'c' },
  { id: 't-vol-tag', name: 'Vôlei Taguá', modality_id: 'volei-misto', campus_id: 'campus-taguatinga', avatar_key: 'd' },
];

test('Consolida conquistas por campus com ordenação Ouro -> Prata -> Bronze e ordem alfabética (A-Z)', () => {
  const podiums: IndividualPodium[] = [
    {
      id: 'p-1',
      modality_id: 'xadrez-aberto',
      event_category: 'Geral',
      position: 1,
      participant_name: 'Prof. Alexandre',
      campus_id: 'campus-brasilia',
      score_time_detail: '5/5 vitórias',
    },
    {
      id: 'p-2',
      modality_id: 'natacao',
      event_category: '50m Livre Masc',
      position: 1,
      participant_name: 'Lucas Silva',
      campus_id: 'campus-brasilia',
      score_time_detail: '28.4s',
    },
    {
      id: 'p-3',
      modality_id: 'xadrez-aberto',
      event_category: 'Geral',
      position: 3,
      participant_name: 'Maria Clara',
      campus_id: 'campus-brasilia',
    },
  ];

  const matches: Match[] = [
    {
      id: 'm-final-futsal',
      modality_id: 'futsal-masc',
      phase: 'Final',
      team_a_id: 't-fut-bsb',
      team_b_id: 't-fut-tag',
      team_a_name: 'Águias BSB',
      team_b_name: 'Fúria Taguá',
      status: 'Finalizado',
      score_a: 2,
      score_b: 2,
      score_penalties_a: 3,
      score_penalties_b: 4,
      match_date: '14/11/2026',
      match_time: '16:00',
      venue: 'Campus Brasília',
      round: 5,
    },
  ];

  const rankings = calculateCampusRankings({
    campuses: CAMPUSES,
    modalities: MODALITIES,
    teams: TEAMS,
    matches,
    podiums,
    viewMode: 'hybrid',
  });

  // Campus Brasília: 2 Ouros (Natação + Xadrez = 20) + 1 Prata (Futsal pênaltis = 7) + 1 Bronze (Xadrez = 5) = 32 pts
  const brasilia = rankings.find((r) => r.campus.id === 'campus-brasilia')!;
  assert.equal(brasilia.total_points, 32);
  assert.equal(brasilia.total_medals, 4);
  assert.deepEqual(
    brasilia.achievements.map((a) => `${a.position}:${a.modality_name}`),
    [
      '1:Natação (Geral)',
      '1:Xadrez (Aberto)',
      '2:Futsal (Masculino)',
      '3:Xadrez (Aberto)',
    ]
  );
  // event_category "Geral" não deve poluir o badge; "50m Livre Masc" deve ser preservada
  assert.equal(brasilia.achievements[0].event_category, '50m Livre Masc');
  assert.equal(brasilia.achievements[1].event_category, undefined);

  // Campus Taguatinga venceu nos pênaltis na Final de Futsal -> 1 Ouro (10 pts)
  const taguatinga = rankings.find((r) => r.campus.id === 'campus-taguatinga')!;
  assert.equal(taguatinga.total_points, 10);
  assert.equal(taguatinga.gold, 1);
  assert.equal(taguatinga.achievements[0].participant_name, 'Fúria Taguá');
  assert.equal(taguatinga.achievements[0].score_time_detail, 'Final: 2 x 2 (Pên: 3 x 4)');

  // Campus Gama sem medalhas -> lista vazia
  const gama = rankings.find((r) => r.campus.id === 'campus-gama')!;
  assert.equal(gama.total_points, 0);
  assert.equal(gama.achievements.length, 0);
});

test('Não duplica medalhas coletivas quando o pódio já foi lançado manualmente', () => {
  const podiums: IndividualPodium[] = [
    {
      id: 'p-vol-1',
      modality_id: 'volei-misto',
      event_category: 'Geral',
      position: 1,
      participant_name: 'Vôlei BSB',
      campus_id: 'campus-brasilia',
    },
  ];

  const matches: Match[] = [
    {
      id: 'm-final-vol',
      modality_id: 'volei-misto',
      phase: 'Final',
      team_a_id: 't-vol-bsb',
      team_b_id: 't-vol-tag',
      team_a_name: 'Vôlei BSB',
      team_b_name: 'Vôlei Taguá',
      status: 'Finalizado',
      score_a: 2,
      score_b: 0,
      match_date: '14/11/2026',
      match_time: '15:00',
      venue: 'Campus Brasília',
      round: 5,
    },
  ];

  const rankings = calculateCampusRankings({
    campuses: CAMPUSES,
    modalities: MODALITIES,
    teams: TEAMS,
    matches,
    podiums,
    viewMode: 'hybrid',
  });

  const brasilia = rankings.find((r) => r.campus.id === 'campus-brasilia')!;
  assert.equal(brasilia.gold, 1);
  assert.equal(brasilia.total_points, 10);
  assert.equal(brasilia.achievements.length, 1);
});

test('Agrupa premiação por modalidade (premiadas primeiro A-Z, depois em disputa A-Z) e separa subcategorias/provas', () => {
  const podiums: IndividualPodium[] = [
    {
      id: 'p-nat-1',
      modality_id: 'natacao',
      event_category: '50m Livre Masc',
      position: 1,
      participant_name: 'Lucas Silva',
      campus_id: 'campus-brasilia',
      score_time_detail: '28.4s',
    },
    {
      id: 'p-nat-2',
      modality_id: 'natacao',
      event_category: '25m Livre Fem',
      position: 1,
      participant_name: 'Ana Paula',
      campus_id: 'campus-taguatinga',
      score_time_detail: '15.1s',
    },
    {
      id: 'p-nat-3',
      modality_id: 'natacao',
      event_category: '50m Livre Masc',
      position: 2,
      participant_name: 'Carlos Eduardo',
      campus_id: 'campus-gama',
      score_time_detail: '29.0s',
    },
    {
      id: 'p-xad-1',
      modality_id: 'xadrez-aberto',
      event_category: 'Geral',
      position: 1,
      participant_name: 'Prof. Alexandre',
      campus_id: 'campus-brasilia',
    },
  ];

  const matches: Match[] = [
    {
      id: 'm-final-fut',
      modality_id: 'futsal-masc',
      phase: 'Final',
      team_a_id: 't-fut-bsb',
      team_b_id: 't-fut-tag',
      team_a_name: 'Águias BSB',
      team_b_name: 'Fúria Taguá',
      status: 'Finalizado',
      score_a: 3,
      score_b: 1,
      match_date: '14/11/2026',
      match_time: '16:00',
      venue: 'Campus Brasília',
      round: 5,
    },
  ];

  const modPodiums = calculateModalityPodiums({
    campuses: CAMPUSES,
    modalities: MODALITIES,
    teams: TEAMS,
    matches,
    podiums,
  });

  // Premiadas primeiro em ordem A-Z: Futsal -> Natação -> Xadrez; Em disputa por último: Vôlei de Quadra
  assert.deepEqual(
    modPodiums.map((m) => `${m.has_podium ? 'P' : 'E'}:${m.display_name}`),
    [
      'P:Futsal (Masculino)',
      'P:Natação (Geral)',
      'P:Xadrez (Aberto)',
      'E:Vôlei de Quadra (Misto)',
    ]
  );

  // Natação deve separar 25m Livre Fem e 50m Livre Masc em ordem alfabética
  const natacao = modPodiums.find((m) => m.modality.id === 'natacao')!;
  assert.equal(natacao.categories.length, 2);
  assert.equal(natacao.categories[0].category_label, '25m Livre Fem');
  assert.equal(natacao.categories[0].is_default_category, false);
  assert.equal(natacao.categories[1].category_label, '50m Livre Masc');
  assert.deepEqual(
    natacao.categories[1].entries.map((e) => `${e.position}:${e.participant_name}`),
    ['1:Lucas Silva', '2:Carlos Eduardo']
  );

  // Xadrez só tem "Geral" -> is_default_category = true
  const xadrez = modPodiums.find((m) => m.modality.id === 'xadrez-aberto')!;
  assert.equal(xadrez.categories.length, 1);
  assert.equal(xadrez.categories[0].is_default_category, true);

  // Futsal coletivo deve resolver avatar da equipe e placar da final
  const futsal = modPodiums.find((m) => m.modality.id === 'futsal-masc')!;
  assert.equal(futsal.categories[0].entries[0].team_avatar_key, 'a');
  assert.equal(futsal.categories[0].entries[0].campus_name, 'Campus Brasília');
  assert.equal(futsal.categories[0].entries[0].score_time_detail, 'Final: 3 x 1');

  // Consistência 100% com o Ranking por Campus
  const campusRankings = calculateCampusRankings({
    campuses: CAMPUSES,
    modalities: MODALITIES,
    teams: TEAMS,
    matches,
    podiums,
    viewMode: 'hybrid',
  });
  const totalMedalsByModality = modPodiums.reduce((acc, m) => acc + m.total_medals, 0);
  const totalMedalsByCampus = campusRankings.reduce((acc, c) => acc + c.total_medals, 0);
  assert.equal(totalMedalsByModality, totalMedalsByCampus);
});
