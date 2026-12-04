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

export interface ModalityPodiumEntry {
  id: string;
  position: 1 | 2 | 3;
  points: 10 | 7 | 5;
  participant_name: string;
  campus_id: string;
  campus_name: string;
  team_id?: string;
  team_avatar_key?: string;
  score_time_detail?: string;
}

export interface ModalityCategoryPodium {
  category_label: string;
  is_default_category: boolean;
  entries: ModalityPodiumEntry[];
}

export interface ModalityPodiumSummary {
  modality: Modality;
  display_name: string;
  has_podium: boolean;
  total_medals: number;
  categories: ModalityCategoryPodium[];
}

interface UnifiedAwardRecord {
  id: string;
  modality_id: string;
  modality_name: string;
  modality_type: 'coletiva' | 'individual';
  position: 1 | 2 | 3;
  points: 10 | 7 | 5;
  participant_name: string;
  campus_id: string;
  event_category?: string;
  score_time_detail?: string;
  team_id?: string;
  team_avatar_key?: string;
}

const POINTS_BY_POSITION: Record<1 | 2 | 3, 10 | 7 | 5> = {
  1: 10,
  2: 7,
  3: 5,
};

function formatModalityDisplayName(modality?: Modality, fallbackId?: string): string {
  return modality ? `${modality.name} (${modality.category})` : fallbackId || '';
}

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
  teamName?: string,
  campusId?: string
): CollectiveTeam | undefined {
  if (teamId) {
    const byId = teams.find((t) => t.id === teamId);
    if (byId) return byId;
  }
  if (teamName) {
    const normalized = teamName.trim().toLowerCase();
    const candidates = teams.filter(
      (t) => t.modality_id === modalityId && t.name.trim().toLowerCase() === normalized
    );
    if (campusId) {
      const exactCampus = candidates.find((t) => t.campus_id === campusId);
      if (exactCampus) return exactCampus;
    }
    return candidates[0];
  }
  return undefined;
}

/**
 * Fonte única consolidada de medalhas/pódios (pódios oficiais lançados +
 * finais e disputas de 3º lugar coletivas encerradas sem pódio manual).
 * Garante 100% de consistência entre o Ranking por Campus e a Premiação por Modalidade.
 */
function collectUnifiedAwards(params: {
  modalities: Modality[];
  teams: CollectiveTeam[];
  matches: Match[];
  podiums: IndividualPodium[];
}): UnifiedAwardRecord[] {
  const { modalities, teams, matches, podiums } = params;
  const awards: UnifiedAwardRecord[] = [];

  const getModalityMeta = (modalityId: string) => {
    const mod = modalities.find((m) => m.id === modalityId);
    return {
      name: formatModalityDisplayName(mod, modalityId),
      type: mod?.type || 'individual',
    };
  };

  // 1. Medalhas registradas oficialmente na tabela de pódios (coletivas e individuais)
  podiums.forEach((podium) => {
    if (podium.position !== 1 && podium.position !== 2 && podium.position !== 3) return;
    const meta = getModalityMeta(podium.modality_id);
    const normalizedCategory = podium.event_category?.trim();
    const matchedTeam =
      meta.type === 'coletiva'
        ? findTeamForMatchSide(teams, podium.modality_id, undefined, podium.participant_name, podium.campus_id)
        : undefined;

    awards.push({
      id: `podium-${podium.id}`,
      modality_id: podium.modality_id,
      modality_name: meta.name,
      modality_type: meta.type,
      position: podium.position,
      points: POINTS_BY_POSITION[podium.position],
      participant_name: podium.participant_name,
      campus_id: podium.campus_id,
      event_category:
        normalizedCategory && normalizedCategory.toLowerCase() !== 'geral'
          ? normalizedCategory
          : undefined,
      score_time_detail: podium.score_time_detail?.trim() || undefined,
      team_id: matchedTeam?.id,
      team_avatar_key: matchedTeam?.avatar_key,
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
      awards.push({
        id: `match-gold-${match.id}`,
        modality_id: match.modality_id,
        modality_name: meta.name,
        modality_type: 'coletiva',
        position: 1,
        points: 10,
        participant_name: winnerTeam.name,
        campus_id: winnerTeam.campus_id,
        score_time_detail: `Final: ${scoreDetail}`,
        team_id: winnerTeam.id,
        team_avatar_key: winnerTeam.avatar_key,
      });
    }

    if (runnerTeam?.campus_id) {
      awards.push({
        id: `match-silver-${match.id}`,
        modality_id: match.modality_id,
        modality_name: meta.name,
        modality_type: 'coletiva',
        position: 2,
        points: 7,
        participant_name: runnerTeam.name,
        campus_id: runnerTeam.campus_id,
        score_time_detail: `Final: ${scoreDetail}`,
        team_id: runnerTeam.id,
        team_avatar_key: runnerTeam.avatar_key,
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
      awards.push({
        id: `match-bronze-${match.id}`,
        modality_id: match.modality_id,
        modality_name: meta.name,
        modality_type: 'coletiva',
        position: 3,
        points: 5,
        participant_name: thirdTeam.name,
        campus_id: thirdTeam.campus_id,
        score_time_detail: `3º Lugar: ${scoreDetail}`,
        team_id: thirdTeam.id,
        team_avatar_key: thirdTeam.avatar_key,
      });
    }
  });

  return awards;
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

  const unifiedAwards = collectUnifiedAwards({ modalities, teams, matches, podiums });

  unifiedAwards.forEach((award) => {
    const sc = scores[award.campus_id];
    if (!sc) return;

    if (award.position === 1) sc.gold += 1;
    else if (award.position === 2) sc.silver += 1;
    else if (award.position === 3) sc.bronze += 1;

    sc.total_medals += 1;
    sc.total_points += award.points;
    sc.achievements.push({
      id: award.id,
      modality_id: award.modality_id,
      modality_name: award.modality_name,
      modality_type: award.modality_type,
      position: award.position,
      points: award.points,
      participant_name: award.participant_name,
      event_category: award.event_category,
      score_time_detail: award.score_time_detail,
    });
  });

  // Ordenar conquistas de cada campus: Ouro -> Prata -> Bronze, depois A-Z pela modalidade
  Object.values(scores).forEach((sc) => {
    sc.achievements.sort((a, b) => {
      if (a.position !== b.position) return a.position - b.position;
      const modCmp = a.modality_name.localeCompare(b.modality_name, 'pt-BR');
      if (modCmp !== 0) return modCmp;
      return (a.event_category || '').localeCompare(b.event_category || '', 'pt-BR');
    });
  });

  // Ordenar quadro geral conforme modo de visualização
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

/**
 * Consolida a premiação agrupada por Modalidade (e por Prova/Categoria quando houver múltiplas),
 * ordenando modalidades já premiadas primeiro (A-Z) e em seguida as em disputa (A-Z).
 */
export function calculateModalityPodiums(params: {
  campuses: Campus[];
  modalities: Modality[];
  teams: CollectiveTeam[];
  matches: Match[];
  podiums: IndividualPodium[];
}): ModalityPodiumSummary[] {
  const { campuses, modalities, teams, matches, podiums } = params;
  const campusNameById = new Map<string, string>(campuses.map((c) => [c.id, c.name]));

  const unifiedAwards = collectUnifiedAwards({ modalities, teams, matches, podiums });

  const awardsByModality = new Map<string, UnifiedAwardRecord[]>();
  unifiedAwards.forEach((award) => {
    const list = awardsByModality.get(award.modality_id) || [];
    list.push(award);
    awardsByModality.set(award.modality_id, list);
  });

  const summaries: ModalityPodiumSummary[] = modalities.map((modality) => {
    const displayName = formatModalityDisplayName(modality, modality.id);
    const modAwards = awardsByModality.get(modality.id) || [];

    // Agrupar por Prova / Categoria
    const groupedByCategory = new Map<string, ModalityPodiumEntry[]>();
    modAwards.forEach((award) => {
      const catKey = award.event_category || 'Geral';
      const list = groupedByCategory.get(catKey) || [];
      list.push({
        id: award.id,
        position: award.position,
        points: award.points,
        participant_name: award.participant_name,
        campus_id: award.campus_id,
        campus_name: campusNameById.get(award.campus_id) || award.campus_id,
        team_id: award.team_id,
        team_avatar_key: award.team_avatar_key,
        score_time_detail: award.score_time_detail,
      });
      groupedByCategory.set(catKey, list);
    });

    const categoryKeys = Array.from(groupedByCategory.keys()).sort((a, b) => {
      if (a === 'Geral' && b !== 'Geral') return -1;
      if (b === 'Geral' && a !== 'Geral') return 1;
      return a.localeCompare(b, 'pt-BR');
    });

    const categories: ModalityCategoryPodium[] = categoryKeys.map((catKey) => {
      const entries = (groupedByCategory.get(catKey) || []).sort((a, b) => {
        if (a.position !== b.position) return a.position - b.position;
        return a.participant_name.localeCompare(b.participant_name, 'pt-BR');
      });

      return {
        category_label: catKey,
        is_default_category: categoryKeys.length === 1 && catKey === 'Geral',
        entries,
      };
    });

    return {
      modality,
      display_name: displayName,
      has_podium: modAwards.length > 0,
      total_medals: modAwards.length,
      categories,
    };
  });

  // Premiação definida primeiro (A-Z), depois em disputa (A-Z)
  return summaries.sort((a, b) => {
    if (a.has_podium !== b.has_podium) return a.has_podium ? -1 : 1;
    return a.display_name.localeCompare(b.display_name, 'pt-BR');
  });
}
