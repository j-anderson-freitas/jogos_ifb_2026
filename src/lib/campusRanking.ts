import type { Campus, CollectiveTeam, IndividualPodium, Match, Modality } from '../types/database';

export type RankingViewMode = 'hybrid' | 'olympic' | 'points';

export interface CampusAchievement {
  id: string;
  modality_id: string;
  modality_name: string;
  modality_type: 'coletiva' | 'individual';
  position: 1 | 2 | 3;
  points: 10 | 7 | 5;
  participant_name: string;
  event_category?: string;
  score_time_detail?: string;
}

export interface CampusScoreSummary {
  campus: Campus;
  gold: number;
  silver: number;
  bronze: number;
  total_medals: number;
  total_points: number;
  achievements: CampusAchievement[];
}

const POINTS_BY_POSITION: Record<1 | 2 | 3, 10 | 7 | 5> = {
  1: 10,
  2: 7,
  3: 5,
};

function resolveMatchWinnerAndLoser(match: Match): {
  winnerId?: string;
  winnerName?: string;
  loserId?: string;
  loserName?: string;
} {
  if (match.score_a > match.score_b) {
    return {
      winnerId: match.team_a_id,
      winnerName: match.team_a_name,
      loserId: match.team_b_id,
      loserName: match.team_b_name,
    };
  }
  if (match.score_b > match.score_a) {
    return {
      winnerId: match.team_b_id,
      winnerName: match.team_b_name,
      loserId: match.team_a_id,
      loserName: match.team_a_name,
    };
  }

  const penA = match.score_penalties_a ?? -1;
  const penB = match.score_penalties_b ?? -1;
  if (penA > penB) {
    return {
      winnerId: match.team_a_id,
      winnerName: match.team_a_name,
      loserId: match.team_b_id,
      loserName: match.team_b_name,
    };
  }
  if (penB > penA) {
    return {
      winnerId: match.team_b_id,
      winnerName: match.team_b_name,
      loserId: match.team_a_id,
      loserName: match.team_a_name,
    };
  }

  return {};
}

function formatMatchScoreDetail(match: Match): string {
  const base = `${match.score_a} x ${match.score_b}`;
  if (
    match.score_penalties_a !== null &&
    match.score_penalties_a !== undefined &&
    match.score_penalties_b !== null &&
    match.score_penalties_b !== undefined
  ) {
    return `${base} (Pên: ${match.score_penalties_a} x ${match.score_penalties_b})`;
  }
  if (match.sets_detail) {
    return `${base} (${match.sets_detail})`;
  }
  return base;
}

function findTeamForMatchSide(
  teams: CollectiveTeam[],
  modalityId: string,
  teamId?: string,
  teamName?: string
): CollectiveTeam | undefined {
  if (teamId) {
    const byId = teams.find((t) => t.id === teamId);
    if (byId) return byId;
  }
  if (teamName) {
    return teams.find(
      (t) =>
        t.modality_id === modalityId &&
        t.name.trim().toLowerCase() === teamName.trim().toLowerCase()
    );
  }
  return undefined;
}

/**
 * Calcula a pontuação ponderada oficial (1º = 10 pts, 2º = 7 pts, 3º = 5 pts)
 * e consolida a lista detalhada de conquistas por Campus/Unidade.
 */
export function calculateCampusRankings(params: {
  campuses: Campus[];
  modalities: Modality[];
  teams: CollectiveTeam[];
  matches: Match[];
  podiums: IndividualPodium[];
  viewMode: RankingViewMode;
}): CampusScoreSummary[] {
  const { campuses, modalities, teams, matches, podiums, viewMode } = params;

  const scores: Record<string, CampusScoreSummary> = {};
  campuses.forEach((campus) => {
    scores[campus.id] = {
      campus,
      gold: 0,
      silver: 0,
      bronze: 0,
      total_medals: 0,
      total_points: 0,
      achievements: [],
    };
  });

  const getModalityMeta = (modalityId: string) => {
    const mod = modalities.find((m) => m.id === modalityId);
    return {
      name: mod ? `${mod.name} (${mod.category})` : modalityId,
      type: mod?.type || 'individual',
    };
  };

  const registerAchievement = (campusId: string | undefined, achievement: CampusAchievement) => {
    if (!campusId || !scores[campusId]) return;
    const sc = scores[campusId];

    if (achievement.position === 1) sc.gold += 1;
    else if (achievement.position === 2) sc.silver += 1;
    else if (achievement.position === 3) sc.bronze += 1;

    sc.total_medals += 1;
    sc.total_points += achievement.points;
    sc.achievements.push(achievement);
  };

  // 1. Medalhas registradas oficialmente na tabela de pódios (coletivas e individuais)
  podiums.forEach((podium) => {
    if (podium.position !== 1 && podium.position !== 2 && podium.position !== 3) return;
    const meta = getModalityMeta(podium.modality_id);
    const normalizedCategory = podium.event_category?.trim();

    registerAchievement(podium.campus_id, {
      id: `podium-${podium.id}`,
      modality_id: podium.modality_id,
      modality_name: meta.name,
      modality_type: meta.type,
      position: podium.position,
      points: POINTS_BY_POSITION[podium.position],
      participant_name: podium.participant_name,
      event_category:
        normalizedCategory && normalizedCategory.toLowerCase() !== 'geral'
          ? normalizedCategory
          : undefined,
      score_time_detail: podium.score_time_detail?.trim() || undefined,
    });
  });

  // 2. Modalidades coletivas com Final finalizada (quando ainda não lançadas como pódio manual)
  const finals = matches.filter((m) => m.phase === 'Final' && m.status === 'Finalizado');
  finals.forEach((match) => {
    if (podiums.some((p) => p.modality_id === match.modality_id)) return;

    const { winnerId, winnerName, loserId, loserName } = resolveMatchWinnerAndLoser(match);
    const winnerTeam = findTeamForMatchSide(teams, match.modality_id, winnerId, winnerName);
    const runnerTeam = findTeamForMatchSide(teams, match.modality_id, loserId, loserName);
    const meta = getModalityMeta(match.modality_id);
    const scoreDetail = formatMatchScoreDetail(match);

    if (winnerTeam?.campus_id) {
      registerAchievement(winnerTeam.campus_id, {
        id: `match-gold-${match.id}`,
        modality_id: match.modality_id,
        modality_name: meta.name,
        modality_type: 'coletiva',
        position: 1,
        points: 10,
        participant_name: winnerTeam.name,
        score_time_detail: `Final: ${scoreDetail}`,
      });
    }

    if (runnerTeam?.campus_id) {
      registerAchievement(runnerTeam.campus_id, {
        id: `match-silver-${match.id}`,
        modality_id: match.modality_id,
        modality_name: meta.name,
        modality_type: 'coletiva',
        position: 2,
        points: 7,
        participant_name: runnerTeam.name,
        score_time_detail: `Final: ${scoreDetail}`,
      });
    }
  });

  // 3. Modalidades coletivas com Disputa de 3º Lugar finalizada (quando ainda não lançadas como pódio manual)
  const thirdPlaces = matches.filter(
    (m) => m.phase === 'Disputa 3º Lugar' && m.status === 'Finalizado'
  );
  thirdPlaces.forEach((match) => {
    if (podiums.some((p) => p.modality_id === match.modality_id)) return;

    const { winnerId, winnerName } = resolveMatchWinnerAndLoser(match);
    const thirdTeam = findTeamForMatchSide(teams, match.modality_id, winnerId, winnerName);
    const meta = getModalityMeta(match.modality_id);
    const scoreDetail = formatMatchScoreDetail(match);

    if (thirdTeam?.campus_id) {
      registerAchievement(thirdTeam.campus_id, {
        id: `match-bronze-${match.id}`,
        modality_id: match.modality_id,
        modality_name: meta.name,
        modality_type: 'coletiva',
        position: 3,
        points: 5,
        participant_name: thirdTeam.name,
        score_time_detail: `3º Lugar: ${scoreDetail}`,
      });
    }
  });

  // 4. Ordenar conquistas de cada campus: Ouro -> Prata -> Bronze, depois A-Z pela modalidade
  Object.values(scores).forEach((sc) => {
    sc.achievements.sort((a, b) => {
      if (a.position !== b.position) return a.position - b.position;
      const modCmp = a.modality_name.localeCompare(b.modality_name, 'pt-BR');
      if (modCmp !== 0) return modCmp;
      return (a.event_category || '').localeCompare(b.event_category || '', 'pt-BR');
    });
  });

  // 5. Ordenar quadro geral conforme modo de visualização
  return Object.values(scores).sort((a, b) => {
    if (viewMode === 'olympic') {
      if (b.gold !== a.gold) return b.gold - a.gold;
      if (b.silver !== a.silver) return b.silver - a.silver;
      if (b.bronze !== a.bronze) return b.bronze - a.bronze;
      if (b.total_medals !== a.total_medals) return b.total_medals - a.total_medals;
      return a.campus.name.localeCompare(b.campus.name, 'pt-BR');
    }

    if (b.total_points !== a.total_points) return b.total_points - a.total_points;
    if (b.gold !== a.gold) return b.gold - a.gold;
    if (b.silver !== a.silver) return b.silver - a.silver;
    if (b.total_medals !== a.total_medals) return b.total_medals - a.total_medals;
    return a.campus.name.localeCompare(b.campus.name, 'pt-BR');
  });
}
