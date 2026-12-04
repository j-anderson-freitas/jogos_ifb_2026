import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Campus,
  CollectiveTeam,
  IndividualParticipant,
  IndividualPodium,
  Match,
  Modality,
} from '../../types/database';
import {
  calculateCampusRankings,
  CampusAchievement,
  RankingViewMode,
} from '../../lib/campusRanking';
import { M3Card } from '../m3/M3Card';
import { ModalityPodiumsView } from './ModalityPodiumsView';
import {
  Trophy,
  Medal,
  Building2,
  ChevronDown,
  Users,
  User,
  Award,
  Info,
} from 'lucide-react';

export interface HybridMedalsTableProps {
  campuses: Campus[];
  modalities: Modality[];
  matches: Match[];
  teams: CollectiveTeam[];
  podiums: IndividualPodium[];
  participants: IndividualParticipant[];
}

const MEDAL_STYLES: Record<
  1 | 2 | 3,
  {
    emoji: string;
    label: string;
    borderClass: string;
    badgeClass: string;
  }
> = {
  1: {
    emoji: '🥇',
    label: '1º Lugar • Ouro',
    borderClass: 'border-l-amber-400',
    badgeClass: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
  },
  2: {
    emoji: '🥈',
    label: '2º Lugar • Prata',
    borderClass: 'border-l-slate-400',
    badgeClass: 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-200',
  },
  3: {
    emoji: '🥉',
    label: '3º Lugar • Bronze',
    borderClass: 'border-l-amber-700',
    badgeClass: 'bg-orange-100 text-amber-900 dark:bg-amber-950/50 dark:text-amber-400',
  },
};

const AchievementCard: React.FC<{ achievement: CampusAchievement }> = ({ achievement }) => {
  const style = MEDAL_STYLES[achievement.position];
  const isCollective = achievement.modality_type === 'coletiva';

  return (
    <div
      className={`rounded-m3-md bg-m3-surface dark:bg-m3-surface-dark border border-m3-outline-variant/30 border-l-4 ${style.borderClass} p-3.5 shadow-sm flex flex-col justify-between gap-2`}
    >
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <span
          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-m3-full text-[11px] font-bold ${style.badgeClass}`}
        >
          <span>{style.emoji}</span>
          <span>{style.label}</span>
          <span>• +{achievement.points} pts</span>
        </span>
        <span
          className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-m3-full ${
            isCollective
              ? 'bg-m3-primary/10 text-m3-primary dark:text-m3-primary-dark'
              : 'bg-sky-500/10 text-sky-700 dark:text-sky-300'
          }`}
        >
          {isCollective ? 'Coletiva' : 'Individual'}
        </span>
      </div>

      <div>
        <h4 className="font-bold text-sm text-slate-900 dark:text-white leading-snug">
          {achievement.modality_name}
        </h4>

        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600 dark:text-slate-300">
          <span className="inline-flex items-center gap-1 font-semibold text-slate-800 dark:text-slate-200">
            {isCollective ? (
              <Users size={13} className="text-m3-primary dark:text-m3-primary-dark flex-shrink-0" />
            ) : (
              <User size={13} className="text-sky-600 dark:text-sky-400 flex-shrink-0" />
            )}
            <span>{achievement.participant_name}</span>
          </span>

          {achievement.event_category && (
            <span className="inline-flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
              <Award size={12} className="flex-shrink-0" />
              <span>{achievement.event_category}</span>
            </span>
          )}
        </div>

        {achievement.score_time_detail && (
          <p className="mt-1 text-[11px] font-mono text-slate-500 dark:text-slate-400">
            {achievement.score_time_detail}
          </p>
        )}
      </div>
    </div>
  );
};

export const HybridMedalsTable: React.FC<HybridMedalsTableProps> = ({
  campuses,
  modalities,
  matches,
  teams,
  podiums,
}) => {
  const [sectionView, setSectionView] = useState<'campus' | 'modality'>('campus');
  const [viewMode, setViewMode] = useState<RankingViewMode>('hybrid');
  const [expandedCampusId, setExpandedCampusId] = useState<string | null>(null);

  const sortedList = useMemo(
    () =>
      calculateCampusRankings({
        campuses,
        modalities,
        teams,
        matches,
        podiums,
        viewMode,
      }),
    [campuses, modalities, teams, matches, podiums, viewMode]
  );

  const maxPoints = sortedList[0]?.total_points || 1;
  const tableColSpan = viewMode === 'olympic' ? 6 : 7;

  const toggleCampus = (campusId: string) => {
    setExpandedCampusId((prev) => (prev === campusId ? null : campusId));
  };

  const handleSelectTopCampus = (campusId: string) => {
    setExpandedCampusId(campusId);
    // Aguarda a atualização do DOM para rolar suavemente até a linha expandida
    requestAnimationFrame(() => {
      const rowEl = document.getElementById(`campus-row-${campusId}`);
      if (rowEl) {
        rowEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    });
  };

  const handleKeyDownAction = (e: React.KeyboardEvent, action: () => void) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      action();
    }
  };

  return (
    <div className="space-y-6">
      {/* Cabeçalho da Seção e Sub-abas Principais (Por Campus vs Por Modalidade) */}
      <div className="bg-m3-surface-container dark:bg-m3-surface-container-dark p-4 sm:p-5 rounded-m3-lg border border-m3-outline-variant/30 space-y-4">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg sm:text-xl font-bold font-['Outfit'] text-slate-900 dark:text-white flex items-center gap-2">
              <Trophy className="text-amber-500 w-6 h-6" />
              Pontuação Geral dos Jogos • JIS-IFB 2026
            </h2>
            {sectionView === 'campus' ? (
              <>
                <p className="text-xs text-slate-500 mt-1">
                  {viewMode === 'hybrid' &&
                    'Modelo Ponderado Oficial: 1º Lugar (Ouro) = 10 pts, 2º Lugar (Prata) = 7 pts, 3º Lugar (Bronze) = 5 pts'}
                  {viewMode === 'olympic' &&
                    'Quadro Olímpico: Ordenação prioritária por Ouro > Prata > Bronze'}
                  {viewMode === 'points' &&
                    'Apenas Pontuação: Comparativo da pontuação ponderada oficial por Campus'}
                </p>
                <p className="text-[11px] font-medium text-m3-primary dark:text-m3-primary-dark mt-1">
                  Clique em qualquer unidade ou nos cards do Top 3 para visualizar as modalidades conquistadas.
                </p>
              </>
            ) : (
              <p className="text-xs text-slate-500 mt-1">
                Consulte os pódios oficiais (1º Ouro, 2º Prata e 3º Bronze) organizados por modalidade esportiva e prova.
              </p>
            )}
          </div>

          {/* 2 Sub-abas Principais: Ranking por Campus vs Premiação por Modalidade */}
          <div
            role="tablist"
            aria-label="Modo de consulta da Pontuação Geral"
            className="inline-flex rounded-m3-full p-1 bg-m3-surface-container-high dark:bg-m3-surface-container-high-dark border border-m3-outline-variant/40 self-stretch sm:self-auto"
          >
            <button
              type="button"
              role="tab"
              aria-selected={sectionView === 'campus'}
              onClick={() => setSectionView('campus')}
              className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-m3-full text-xs font-bold transition-all ${
                sectionView === 'campus'
                  ? 'bg-m3-primary text-white shadow-sm dark:bg-m3-primary-dark dark:text-black font-extrabold'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Building2 size={14} />
              <span>Ranking por Campus</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={sectionView === 'modality'}
              onClick={() => setSectionView('modality')}
              className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-m3-full text-xs font-bold transition-all ${
                sectionView === 'modality'
                  ? 'bg-m3-primary text-white shadow-sm dark:bg-m3-primary-dark dark:text-black font-extrabold'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Medal size={14} />
              <span>Premiação por Modalidade</span>
            </button>
          </div>
        </div>

        {/* Seletor de Critério de Exibição (visível apenas em Ranking por Campus) */}
        {sectionView === 'campus' && (
          <div className="pt-3 border-t border-m3-outline-variant/25 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Critério de visualização do quadro:
            </span>
            <div className="inline-flex rounded-m3-full p-1 bg-m3-surface-container-high dark:bg-m3-surface-container-high-dark border border-m3-outline-variant/40 self-stretch sm:self-auto justify-center">
              <button
                type="button"
                onClick={() => setViewMode('hybrid')}
                className={`px-3.5 py-1.5 rounded-m3-full text-xs font-bold transition-all ${
                  viewMode === 'hybrid'
                    ? 'bg-m3-primary text-white shadow-sm dark:bg-m3-primary-dark dark:text-black font-extrabold'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Modelo Híbrido
              </button>
              <button
                type="button"
                onClick={() => setViewMode('olympic')}
                className={`px-3.5 py-1.5 rounded-m3-full text-xs font-bold transition-all ${
                  viewMode === 'olympic'
                    ? 'bg-m3-primary text-white shadow-sm dark:bg-m3-primary-dark dark:text-black font-extrabold'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Quadro Olímpico
              </button>
              <button
                type="button"
                onClick={() => setViewMode('points')}
                className={`px-3.5 py-1.5 rounded-m3-full text-xs font-bold transition-all ${
                  viewMode === 'points'
                    ? 'bg-m3-primary text-white shadow-sm dark:bg-m3-primary-dark dark:text-black font-extrabold'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Apenas Pontos
              </button>
            </div>
          </div>
        )}
      </div>

      {sectionView === 'modality' ? (
        <ModalityPodiumsView
          campuses={campuses}
          modalities={modalities}
          teams={teams}
          matches={matches}
          podiums={podiums}
        />
      ) : (
        <>
          {/* Destaque do Top 3 (Pódio Geral da Competição — Clicável) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {sortedList.slice(0, 3).map((item, index) => {
          const podiumStyles = [
            'from-amber-400 via-yellow-500 to-amber-600 text-black',
            'from-slate-300 via-slate-400 to-slate-500 text-slate-900',
            'from-amber-700 via-amber-800 to-amber-900 text-white',
          ];

          const medalNames = ['1º Lugar • Ouro', '2º Lugar • Prata', '3º Lugar • Bronze'];
          const isSelected = expandedCampusId === item.campus.id;

          return (
            <M3Card
              key={item.campus.id}
              variant="elevated"
              role="button"
              tabIndex={0}
              aria-expanded={isSelected}
              aria-controls={`campus-details-${item.campus.id}`}
              onClick={() => handleSelectTopCampus(item.campus.id)}
              onKeyDown={(e) => handleKeyDownAction(e, () => handleSelectTopCampus(item.campus.id))}
              className={`relative flex flex-col justify-between overflow-hidden p-5 cursor-pointer transition-all hover:-translate-y-0.5 focus:outline-none focus:ring-2 focus:ring-m3-primary ${
                isSelected
                  ? 'border-2 border-m3-primary dark:border-m3-primary-dark shadow-m3-2'
                  : 'border border-m3-outline-variant/30 hover:border-m3-primary/50'
              }`}
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {medalNames[index]}
                </span>
                <span
                  className={`px-2.5 py-1 rounded-m3-full text-xs font-black shadow-sm bg-gradient-to-r ${podiumStyles[index]}`}
                >
                  {index + 1}º Campus
                </span>
              </div>

              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white mb-0.5">
                  {item.campus.name}
                </h3>
                <p className="text-xs text-slate-500">{item.campus.city}</p>
              </div>

              <div className="mt-4 pt-3 border-t border-m3-outline-variant/30 flex items-center justify-between">
                <div className="flex items-center gap-3 text-xs">
                  <span className="font-bold text-amber-500">🥇 {item.gold}</span>
                  <span className="font-bold text-slate-400">🥈 {item.silver}</span>
                  <span className="font-bold text-amber-700">🥉 {item.bronze}</span>
                </div>
                <div className="font-black text-sm text-m3-primary dark:text-m3-primary-dark">
                  {item.total_points} pts
                </div>
              </div>

              <div className="mt-2.5 flex items-center justify-end gap-1 text-[11px] font-semibold text-m3-primary dark:text-m3-primary-dark">
                <span>{isSelected ? 'Conquistas abertas abaixo' : 'Ver modalidades conquistadas'}</span>
                <ChevronDown
                  size={13}
                  className={`transition-transform duration-200 ${isSelected ? 'rotate-180' : ''}`}
                />
              </div>
            </M3Card>
          );
        })}
      </div>

      {/* Tabela de Classificação Reconfigurável Dinâmica com Accordion por Campus */}
      <M3Card variant="elevated" className="overflow-hidden border border-m3-outline-variant/30">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="bg-slate-100/70 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 font-semibold border-b border-m3-outline-variant/30">
                <th className="py-3 pl-4 sm:pl-6 pr-2 w-12 text-center">Pos</th>
                <th className="py-3 px-3">Campus / Unidade IFB</th>

                {/* Colunas no Modo Olímpico */}
                {viewMode === 'olympic' && (
                  <>
                    <th className="py-3 px-3 text-center text-amber-600 font-bold bg-amber-50/40 dark:bg-amber-950/20">
                      🥇 Ouro
                    </th>
                    <th className="py-3 px-3 text-center text-slate-500 font-bold bg-slate-100/40 dark:bg-slate-800/20">
                      🥈 Prata
                    </th>
                    <th className="py-3 px-3 text-center text-amber-800 font-bold bg-amber-950/10">
                      🥉 Bronze
                    </th>
                    <th className="py-3 pr-4 sm:pr-6 pl-3 text-center font-black text-m3-primary dark:text-m3-primary-dark">
                      Total Medalhas
                    </th>
                  </>
                )}

                {/* Colunas no Modo Híbrido Oficial */}
                {viewMode === 'hybrid' && (
                  <>
                    <th className="py-3 px-3 text-center text-amber-600 font-bold">🥇 Ouro (10 pts)</th>
                    <th className="py-3 px-3 text-center text-slate-500 font-bold">🥈 Prata (7 pts)</th>
                    <th className="py-3 px-3 text-center text-amber-800 font-bold">🥉 Bronze (5 pts)</th>
                    <th className="py-3 px-3 text-center text-slate-500 hidden md:table-cell">
                      Total Medalhas
                    </th>
                    <th className="py-3 pr-4 sm:pr-6 pl-3 text-center font-black text-m3-primary dark:text-m3-primary-dark bg-emerald-50/50 dark:bg-emerald-950/20">
                      Pontos Totais
                    </th>
                  </>
                )}

                {/* Colunas no Modo Apenas Pontos */}
                {viewMode === 'points' && (
                  <>
                    <th className="py-3 px-3 text-center text-amber-600 font-bold">Ouros (10 pts)</th>
                    <th className="py-3 px-3 text-center text-slate-500 font-bold">Pratas (7 pts)</th>
                    <th className="py-3 px-3 text-center text-amber-800 font-bold">Bronzes (5 pts)</th>
                    <th className="py-3 px-4 text-center font-black text-m3-primary dark:text-m3-primary-dark bg-emerald-50/50 dark:bg-emerald-950/20">
                      Total de Pontos
                    </th>
                    <th className="py-3 pr-4 sm:pr-6 pl-3 text-left w-48 hidden lg:table-cell">
                      Desempenho Relativo
                    </th>
                  </>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-m3-outline-variant/20">
              {sortedList.map((row, idx) => {
                const isLeader = idx === 0;
                const isExpanded = expandedCampusId === row.campus.id;
                const pct = maxPoints > 0 ? Math.max(5, (row.total_points / maxPoints) * 100) : 0;

                return (
                  <React.Fragment key={row.campus.id}>
                    <tr
                      id={`campus-row-${row.campus.id}`}
                      tabIndex={0}
                      role="button"
                      aria-expanded={isExpanded}
                      aria-controls={`campus-details-${row.campus.id}`}
                      onClick={() => toggleCampus(row.campus.id)}
                      onKeyDown={(e) => handleKeyDownAction(e, () => toggleCampus(row.campus.id))}
                      className={`cursor-pointer select-none transition-colors focus:outline-none focus:ring-2 focus:ring-inset focus:ring-m3-primary ${
                        isExpanded
                          ? 'bg-m3-primary/5 dark:bg-m3-primary-dark/10'
                          : isLeader && row.total_points > 0
                          ? 'bg-amber-50/30 dark:bg-amber-950/15 hover:bg-amber-50/60 dark:hover:bg-amber-950/25'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                      }`}
                    >
                      <td className="py-3.5 pl-4 sm:pl-6 pr-2 font-bold text-center">
                        <span
                          className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-xs ${
                            idx === 0 && row.total_points > 0
                              ? 'bg-amber-400 text-black font-black shadow-sm'
                              : idx === 1 && row.total_points > 0
                              ? 'bg-slate-300 text-slate-900 font-bold'
                              : idx === 2 && row.total_points > 0
                              ? 'bg-amber-700 text-white font-bold'
                              : 'text-slate-500'
                          }`}
                        >
                          {idx + 1}º
                        </span>
                      </td>
                      <td className="py-3.5 px-3">
                        <div className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                          <ChevronDown
                            size={16}
                            className={`flex-shrink-0 transition-transform duration-200 ${
                              isExpanded
                                ? 'rotate-180 text-m3-primary dark:text-m3-primary-dark'
                                : 'text-slate-400'
                            }`}
                          />
                          <Building2 size={16} className="text-slate-400 flex-shrink-0 hidden sm:inline" />
                          <span>{row.campus.name}</span>
                        </div>
                      </td>

                      {/* Dados Modo Olímpico */}
                      {viewMode === 'olympic' && (
                        <>
                          <td className="py-3.5 px-3 text-center font-bold text-amber-600 bg-amber-50/20 dark:bg-amber-950/10">
                            {row.gold}
                          </td>
                          <td className="py-3.5 px-3 text-center font-bold text-slate-500 bg-slate-100/20 dark:bg-slate-800/10">
                            {row.silver}
                          </td>
                          <td className="py-3.5 px-3 text-center font-bold text-amber-800 bg-amber-950/5">
                            {row.bronze}
                          </td>
                          <td className="py-3.5 pr-4 sm:pr-6 pl-3 text-center font-black text-base text-slate-900 dark:text-white">
                            {row.total_medals}
                          </td>
                        </>
                      )}

                      {/* Dados Modo Híbrido Oficial */}
                      {viewMode === 'hybrid' && (
                        <>
                          <td className="py-3.5 px-3 text-center font-bold text-amber-600">{row.gold}</td>
                          <td className="py-3.5 px-3 text-center font-bold text-slate-500">{row.silver}</td>
                          <td className="py-3.5 px-3 text-center font-bold text-amber-800">{row.bronze}</td>
                          <td className="py-3.5 px-3 text-center text-slate-500 hidden md:table-cell">
                            {row.total_medals}
                          </td>
                          <td className="py-3.5 pr-4 sm:pr-6 pl-3 text-center font-black text-base sm:text-lg text-m3-primary dark:text-m3-primary-dark bg-emerald-50/40 dark:bg-emerald-950/20">
                            {row.total_points} pts
                          </td>
                        </>
                      )}

                      {/* Dados Modo Apenas Pontos */}
                      {viewMode === 'points' && (
                        <>
                          <td className="py-3.5 px-3 text-center font-bold text-amber-600">
                            {row.gold} ({row.gold * 10} pts)
                          </td>
                          <td className="py-3.5 px-3 text-center font-bold text-slate-500">
                            {row.silver} ({row.silver * 7} pts)
                          </td>
                          <td className="py-3.5 px-3 text-center font-bold text-amber-800">
                            {row.bronze} ({row.bronze * 5} pts)
                          </td>
                          <td className="py-3.5 px-4 text-center font-black text-base sm:text-lg text-m3-primary dark:text-m3-primary-dark bg-emerald-50/40 dark:bg-emerald-950/20">
                            {row.total_points} pts
                          </td>
                          <td className="py-3.5 pr-4 sm:pr-6 pl-3 hidden lg:table-cell">
                            <div className="w-full bg-slate-100 dark:bg-slate-800 h-2.5 rounded-full overflow-hidden">
                              <div
                                className="bg-m3-primary dark:bg-m3-primary-dark h-full rounded-full transition-all duration-500"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </td>
                        </>
                      )}
                    </tr>

                    {/* Linha Expansível (Accordion) com Modalidades Conquistadas */}
                    <AnimatePresence initial={false}>
                      {isExpanded && (
                        <tr
                          id={`campus-details-${row.campus.id}`}
                          className="bg-m3-surface-container-low dark:bg-m3-surface-container-low-dark"
                        >
                          <td colSpan={tableColSpan} className="p-0">
                            <motion.div
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: 'auto' }}
                              exit={{ opacity: 0, height: 0 }}
                              transition={{ duration: 0.22, ease: 'easeOut' }}
                              className="overflow-hidden"
                            >
                              <div className="px-4 sm:px-6 py-4 border-t border-m3-outline-variant/20 space-y-3">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div className="flex items-center gap-2">
                                    <Trophy
                                      size={15}
                                      className="text-m3-primary dark:text-m3-primary-dark"
                                    />
                                    <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                                      Modalidades Conquistadas • {row.campus.name}
                                    </span>
                                  </div>
                                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                                    {row.total_medals}{' '}
                                    {row.total_medals === 1 ? 'medalha' : 'medalhas'} •{' '}
                                    <strong className="text-m3-primary dark:text-m3-primary-dark">
                                      {row.total_points} pts
                                    </strong>
                                  </span>
                                </div>

                                {row.achievements.length === 0 ? (
                                  <div className="flex items-center gap-2.5 p-4 rounded-m3-md bg-m3-surface dark:bg-m3-surface-dark border border-dashed border-m3-outline-variant/50 text-xs text-slate-500 dark:text-slate-400">
                                    <Info size={16} className="text-slate-400 flex-shrink-0" />
                                    <span>
                                      Nenhuma medalha registrada para esta unidade até o momento.
                                    </span>
                                  </div>
                                ) : (
                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                    {row.achievements.map((achievement) => (
                                      <AchievementCard
                                        key={achievement.id}
                                        achievement={achievement}
                                      />
                                    ))}
                                  </div>
                                )}
                              </div>
                            </motion.div>
                          </td>
                        </tr>
                      )}
                    </AnimatePresence>
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </M3Card>
        </>
      )}
    </div>
  );
};
