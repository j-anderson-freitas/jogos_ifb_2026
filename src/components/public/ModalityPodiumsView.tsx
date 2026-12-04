import React, { useMemo, useState } from 'react';
import {
  Campus,
  CollectiveTeam,
  IndividualPodium,
  Match,
  Modality,
} from '../../types/database';
import {
  calculateModalityPodiums,
  ModalityPodiumEntry,
  ModalityPodiumSummary,
} from '../../lib/campusRanking';
import { TeamAvatar } from '../avatars/TeamAvatar';
import { M3Card } from '../m3/M3Card';
import {
  Trophy,
  Building2,
  Filter,
  Award,
  Clock,
  Footprints,
  User,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';

export interface ModalityPodiumsViewProps {
  campuses: Campus[];
  modalities: Modality[];
  teams: CollectiveTeam[];
  matches: Match[];
  podiums: IndividualPodium[];
}

const POSITION_STYLES: Record<
  1 | 2 | 3,
  {
    emoji: string;
    label: string;
    rowBg: string;
    borderAccent: string;
    pointsBadge: string;
  }
> = {
  1: {
    emoji: '🥇',
    label: '1º Lugar',
    rowBg: 'bg-amber-50/70 dark:bg-amber-950/20',
    borderAccent: 'border-l-amber-400',
    pointsBadge: 'bg-amber-100 text-amber-900 dark:bg-amber-950/70 dark:text-amber-300',
  },
  2: {
    emoji: '🥈',
    label: '2º Lugar',
    rowBg: 'bg-slate-100/70 dark:bg-slate-800/40',
    borderAccent: 'border-l-slate-400',
    pointsBadge: 'bg-slate-200 text-slate-800 dark:bg-slate-700 dark:text-slate-200',
  },
  3: {
    emoji: '🥉',
    label: '3º Lugar',
    rowBg: 'bg-orange-50/60 dark:bg-amber-950/15',
    borderAccent: 'border-l-amber-700',
    pointsBadge: 'bg-orange-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-400',
  },
};

const PodiumEntryRow: React.FC<{
  entry: ModalityPodiumEntry;
  isCollective: boolean;
}> = ({ entry, isCollective }) => {
  const style = POSITION_STYLES[entry.position];

  return (
    <div
      className={`rounded-m3-md border border-m3-outline-variant/25 border-l-4 ${style.borderAccent} ${style.rowBg} px-3 py-2.5 flex items-center justify-between gap-3`}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        {/* Posição */}
        <div className="flex flex-col items-center justify-center w-9 flex-shrink-0">
          <span className="text-lg leading-none" aria-hidden="true">
            {style.emoji}
          </span>
          <span className="text-[10px] font-extrabold text-slate-600 dark:text-slate-300 mt-0.5">
            {entry.position}º
          </span>
        </div>

        {/* Avatar da Equipe (Coletiva) ou Ícone de Servidor (Individual) */}
        {isCollective ? (
          <TeamAvatar
            avatarKey={entry.team_avatar_key || ''}
            name={entry.participant_name}
            size="sm"
            className="flex-shrink-0"
          />
        ) : (
          <div className="w-7 h-7 rounded-full bg-sky-500/15 text-sky-700 dark:text-sky-300 flex items-center justify-center flex-shrink-0">
            <User size={14} />
          </div>
        )}

        {/* Nome do Premiado + Campus + Marca/Placar */}
        <div className="min-w-0">
          <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
            {entry.participant_name}
          </p>
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1 font-medium text-slate-600 dark:text-slate-300 truncate">
              <Building2 size={11} className="flex-shrink-0 text-slate-400" />
              <span className="truncate">{entry.campus_name}</span>
            </span>
            {entry.score_time_detail && (
              <span className="font-mono text-[10px] px-1.5 py-0.2 rounded bg-black/5 dark:bg-white/10 text-slate-600 dark:text-slate-300">
                {entry.score_time_detail}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Pontuação Ponderada */}
      <span
        className={`text-[11px] font-black px-2 py-0.5 rounded-m3-full whitespace-nowrap flex-shrink-0 ${style.pointsBadge}`}
      >
        +{entry.points} pts
      </span>
    </div>
  );
};

const AwardedModalityCard: React.FC<{ summary: ModalityPodiumSummary }> = ({ summary }) => {
  const isCollective = summary.modality.type === 'coletiva';

  return (
    <M3Card
      variant="elevated"
      className="flex flex-col gap-3.5 border border-m3-outline-variant/30 h-full"
    >
      {/* Cabeçalho da Modalidade */}
      <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-m3-outline-variant/25">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 flex-wrap mb-1">
            <span
              className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-m3-full ${
                isCollective
                  ? 'bg-m3-primary/10 text-m3-primary dark:text-m3-primary-dark'
                  : 'bg-sky-500/10 text-sky-700 dark:text-sky-300'
              }`}
            >
              {isCollective ? 'Coletiva' : 'Individual'}
            </span>
            <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-m3-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
              <CheckCircle2 size={11} />
              Pódio definido
            </span>
          </div>
          <h3 className="text-sm sm:text-base font-bold font-['Outfit'] text-slate-900 dark:text-white leading-snug">
            {summary.display_name}
          </h3>
        </div>
        <Trophy className="w-5 h-5 text-amber-500 flex-shrink-0 mt-0.5" />
      </div>

      {/* Pódios (agrupados por Prova / Categoria quando houver múltiplas) */}
      <div className="space-y-4 flex-1">
        {summary.categories.map((category) => (
          <div key={category.category_label} className="space-y-2">
            {!category.is_default_category && (
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-700 dark:text-slate-200 bg-m3-surface-container-high dark:bg-m3-surface-container-high-dark px-2.5 py-1 rounded-m3-full">
                <Award size={12} className="text-m3-primary dark:text-m3-primary-dark" />
                <span>Prova / Categoria: {category.category_label}</span>
              </div>
            )}

            <div className="space-y-2">
              {category.entries.map((entry) => (
                <PodiumEntryRow
                  key={entry.id}
                  entry={entry}
                  isCollective={isCollective}
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    </M3Card>
  );
};

const PendingModalityCard: React.FC<{ summary: ModalityPodiumSummary }> = ({ summary }) => {
  const isCollective = summary.modality.type === 'coletiva';
  const isParticipativa = summary.modality.format === 'participativa';

  return (
    <M3Card
      variant="outlined"
      className="flex items-center justify-between gap-3 py-3.5 px-4 border-dashed border-m3-outline-variant/60 bg-m3-surface-container-lowest dark:bg-m3-surface-container-lowest-dark"
    >
      <div className="min-w-0">
        <div className="flex items-center gap-1.5 flex-wrap mb-1">
          <span
            className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-m3-full ${
              isCollective
                ? 'bg-m3-primary/10 text-m3-primary dark:text-m3-primary-dark'
                : 'bg-sky-500/10 text-sky-700 dark:text-sky-300'
            }`}
          >
            {isCollective ? 'Coletiva' : 'Individual'}
          </span>
          <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-m3-full bg-slate-200/80 text-slate-600 dark:bg-slate-800 dark:text-slate-400">
            {isParticipativa ? <Footprints size={11} /> : <Clock size={11} />}
            {isParticipativa ? 'Participativa' : 'Em disputa'}
          </span>
        </div>
        <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200 truncate">
          {summary.display_name}
        </h3>
        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
          {isParticipativa
            ? 'Modalidade participativa com ranking por quilometragem acumulada.'
            : 'Pódio ainda não definido — será exibido assim que encerrada.'}
        </p>
      </div>
    </M3Card>
  );
};

export const ModalityPodiumsView: React.FC<ModalityPodiumsViewProps> = ({
  campuses,
  modalities,
  teams,
  matches,
  podiums,
}) => {
  const [selectedModalityId, setSelectedModalityId] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | 'coletiva' | 'individual'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'awarded'>('all');

  const allSummaries = useMemo(
    () =>
      calculateModalityPodiums({
        campuses,
        modalities,
        teams,
        matches,
        podiums,
      }),
    [campuses, modalities, teams, matches, podiums]
  );

  // Opções do seletor de modalidade sempre em ordem alfabética estrita (A-Z)
  const modalitySelectOptions = useMemo(() => {
    return [...allSummaries].sort((a, b) =>
      a.display_name.localeCompare(b.display_name, 'pt-BR')
    );
  }, [allSummaries]);

  const awardedCount = useMemo(
    () => allSummaries.filter((s) => s.has_podium).length,
    [allSummaries]
  );

  const totalModalities = allSummaries.length;
  const progressPct =
    totalModalities > 0 ? Math.round((awardedCount / totalModalities) * 100) : 0;

  const filteredSummaries = useMemo(() => {
    return allSummaries.filter((summary) => {
      if (selectedModalityId !== 'all' && summary.modality.id !== selectedModalityId) {
        return false;
      }
      if (typeFilter !== 'all' && summary.modality.type !== typeFilter) {
        return false;
      }
      if (statusFilter === 'awarded' && !summary.has_podium) {
        return false;
      }
      return true;
    });
  }, [allSummaries, selectedModalityId, typeFilter, statusFilter]);

  const awardedList = filteredSummaries.filter((s) => s.has_podium);
  const pendingList = filteredSummaries.filter((s) => !s.has_podium);

  const hasActiveFilters =
    selectedModalityId !== 'all' || typeFilter !== 'all' || statusFilter !== 'all';

  const clearFilters = () => {
    setSelectedModalityId('all');
    setTypeFilter('all');
    setStatusFilter('all');
  };

  return (
    <div className="space-y-5">
      {/* Barra de Progresso & Filtros Compactos */}
      <div className="bg-m3-surface-container-low dark:bg-m3-surface-container-low-dark p-4 rounded-m3-lg border border-m3-outline-variant/30 space-y-4">
        {/* Indicador de Progresso de Premiações */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Filter size={15} className="text-m3-primary dark:text-m3-primary-dark" />
            <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
              Premiação por Modalidade
            </span>
            <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-m3-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
              {awardedCount} de {totalModalities} com pódio definido
            </span>
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="text-xs font-bold text-rose-500 hover:text-rose-600 hover:underline self-start sm:self-auto"
            >
              Limpar filtros
            </button>
          )}
        </div>

        {/* Barra visual de progresso */}
        <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
          <div
            className="h-full bg-m3-primary dark:bg-m3-primary-dark rounded-full transition-all duration-500"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* Controles de Filtro */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {/* 1. Modalidade (A-Z) */}
          <div>
            <label
              htmlFor="podium-filter-modality"
              className="block text-[11px] font-semibold text-slate-500 mb-1"
            >
              Modalidade:
            </label>
            <select
              id="podium-filter-modality"
              value={selectedModalityId}
              onChange={(e) => setSelectedModalityId(e.target.value)}
              className="w-full text-xs font-semibold rounded-m3-md bg-m3-surface dark:bg-m3-surface-dark border border-m3-outline-variant px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-m3-primary text-slate-800 dark:text-slate-200"
            >
              <option value="all">Todas as Modalidades ({totalModalities})</option>
              {modalitySelectOptions.map((s) => (
                <option key={s.modality.id} value={s.modality.id}>
                  {s.display_name} {s.has_podium ? '★' : ''}
                </option>
              ))}
            </select>
          </div>

          {/* 2. Tipo */}
          <div>
            <label
              htmlFor="podium-filter-type"
              className="block text-[11px] font-semibold text-slate-500 mb-1"
            >
              Tipo de Modalidade:
            </label>
            <select
              id="podium-filter-type"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as 'all' | 'coletiva' | 'individual')}
              className="w-full text-xs font-semibold rounded-m3-md bg-m3-surface dark:bg-m3-surface-dark border border-m3-outline-variant px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-m3-primary text-slate-800 dark:text-slate-200"
            >
              <option value="all">Todas (Coletivas e Individuais)</option>
              <option value="coletiva">Apenas Coletivas</option>
              <option value="individual">Apenas Individuais</option>
            </select>
          </div>

          {/* 3. Status do Pódio */}
          <div>
            <label
              htmlFor="podium-filter-status"
              className="block text-[11px] font-semibold text-slate-500 mb-1"
            >
              Situação da Premiação:
            </label>
            <select
              id="podium-filter-status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | 'awarded')}
              className="w-full text-xs font-semibold rounded-m3-md bg-m3-surface dark:bg-m3-surface-dark border border-m3-outline-variant px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-m3-primary text-slate-800 dark:text-slate-200"
            >
              <option value="all">Todas (Premiadas e Em Disputa)</option>
              <option value="awarded">Apenas com Pódio Definido ({awardedCount})</option>
            </select>
          </div>
        </div>
      </div>

      {/* Estado Vazio dos Filtros */}
      {filteredSummaries.length === 0 ? (
        <div className="text-center py-12 bg-m3-surface-container-lowest dark:bg-m3-surface-container-lowest-dark rounded-m3-lg border border-dashed border-m3-outline-variant p-8">
          <AlertCircle className="w-10 h-10 text-slate-400 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-700 dark:text-slate-300">
            Nenhuma modalidade encontrada para os filtros selecionados
          </h3>
          <p className="text-xs sm:text-sm text-slate-500 mt-1 mb-4">
            {statusFilter === 'awarded' && awardedCount === 0
              ? 'Ainda não há pódios registrados nos jogos até o momento.'
              : 'Altere ou limpe os filtros acima para visualizar as demais modalidades.'}
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="px-4 py-1.5 rounded-m3-full bg-m3-primary text-white dark:bg-m3-primary-dark dark:text-black text-xs font-bold hover:opacity-90 transition-opacity"
            >
              Mostrar todas as modalidades
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          {/* 1. Modalidades com Pódio Definido (A-Z) */}
          {awardedList.length > 0 && (
            <section aria-label="Modalidades com Pódio Definido" className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                  <Trophy size={14} className="text-amber-500" />
                  Pódios Definidos ({awardedList.length})
                </h3>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {awardedList.map((summary) => (
                  <AwardedModalityCard key={summary.modality.id} summary={summary} />
                ))}
              </div>
            </section>
          )}

          {/* 2. Modalidades Ainda em Disputa (A-Z) */}
          {pendingList.length > 0 && (
            <section aria-label="Modalidades em Disputa" className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                  <Clock size={14} className="text-slate-400" />
                  Em Disputa / Aguardando Premiação ({pendingList.length})
                </h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {pendingList.map((summary) => (
                  <PendingModalityCard key={summary.modality.id} summary={summary} />
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
};
