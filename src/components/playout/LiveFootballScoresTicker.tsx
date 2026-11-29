import React, { useState } from 'react';
import { AlertCircle, Check, Clock3, Radio, RefreshCw, Search } from 'lucide-react';
import { formatFootballCompetitionName } from '../../utils/footballTickerFeed';

interface LiveFootballScoresTickerProps {
  itemId: string;
  autoRefreshEnabled: boolean;
  showControls: boolean;
  isOnAir: boolean;
  feedSource?: string;
  feedUpdatedAt?: string;
  feedError?: string;
  liveCount?: number;
  resultCount?: number;
  upcomingCount?: number;
  leagueSources?: Array<{ leagueId: string; leagueName: string; country?: string; source: string; aliasLeagueIds?: string[] }>;
  selectedCompetitionIds?: string[];
  onAutoRefreshChange: (itemId: string, enabled: boolean) => void;
  onCompetitionSelectionChange: (itemId: string, competitionIds: string[]) => void;
  onPullScores: (itemId: string) => Promise<void> | void;
}

const sourceLabel = (source?: string) => {
  if (source === 'livescore') return 'LIVESCORE.COM DATA';
  if (source === 'online') return 'LIVE DATA';
  if (source === 'cached') return 'CACHED LIVE DATA';
  if (source === 'mixed') return 'MIXED LIVE / CACHED';
  return 'NO LIVE SOURCE';
};

type CompetitionFilter = 'all' | 'selected' | 'europe' | 'africa' | 'other';

const EUROPEAN_COUNTRIES = new Set([
  'albania', 'austria', 'belgium', 'croatia', 'cyprus', 'czechia', 'denmark', 'england',
  'europe', 'finland', 'france', 'germany', 'greece', 'ireland', 'italy', 'netherlands',
  'northern ireland', 'norway', 'poland', 'portugal', 'romania', 'scotland', 'serbia',
  'spain', 'sweden', 'switzerland', 'turkey', 'ukraine', 'wales',
]);

function getCompetitionRegion(country?: string): Exclude<CompetitionFilter, 'all' | 'selected'> {
  const normalized = (country || '').trim().toLowerCase();
  if (normalized === 'africa' || normalized === 'uganda') return 'africa';
  if (EUROPEAN_COUNTRIES.has(normalized)) return 'europe';
  return 'other';
}

export const LiveFootballScoresTicker: React.FC<LiveFootballScoresTickerProps> = ({
  itemId,
  autoRefreshEnabled,
  showControls,
  isOnAir,
  feedSource,
  feedUpdatedAt,
  feedError,
  liveCount = 0,
  resultCount = 0,
  upcomingCount = 0,
  leagueSources = [],
  selectedCompetitionIds,
  onAutoRefreshChange,
  onCompetitionSelectionChange,
  onPullScores,
}) => {
  const [isLoading, setIsLoading] = useState(false);
  const [competitionSearch, setCompetitionSearch] = useState('');
  const [competitionFilter, setCompetitionFilter] = useState<CompetitionFilter>('all');
  const pullScores = async () => {
    setIsLoading(true);
    try {
      await onPullScores(itemId);
    } finally {
      setIsLoading(false);
    }
  };
  const updateCompetitionSelection = async (competitionIds: string[]) => {
    setIsLoading(true);
    try {
      await onCompetitionSelectionChange(itemId, competitionIds);
    } finally {
      setIsLoading(false);
    }
  };
  const availableCompetitionIds = leagueSources.map((league) => league.leagueId);
  const selectedIds = selectedCompetitionIds === undefined
    ? availableCompetitionIds
    : [...new Set(selectedCompetitionIds.map((id) =>
        leagueSources.find((league) => league.aliasLeagueIds?.includes(id))?.leagueId || id
      ).filter((id) => availableCompetitionIds.includes(id)))];
  const visibleCompetitions = leagueSources.filter((league) => {
    const displayName = formatFootballCompetitionName(league.leagueName, league.country);
    const matchesSearch = `${displayName} ${league.leagueName} ${league.country || ''}`
      .toLowerCase()
      .includes(competitionSearch.trim().toLowerCase());
    const matchesFilter = competitionFilter === 'all' ||
      (competitionFilter === 'selected' && selectedIds.includes(league.leagueId)) ||
      getCompetitionRegion(league.country) === competitionFilter;
    return matchesSearch && matchesFilter;
  });
  const competitionFilters: Array<{ id: CompetitionFilter; label: string; count: number }> = [
    { id: 'all', label: 'All', count: leagueSources.length },
    { id: 'selected', label: 'Selected', count: selectedIds.length },
    { id: 'europe', label: 'Europe', count: leagueSources.filter((league) => getCompetitionRegion(league.country) === 'europe').length },
    { id: 'africa', label: 'Africa', count: leagueSources.filter((league) => getCompetitionRegion(league.country) === 'africa').length },
    { id: 'other', label: 'Other', count: leagueSources.filter((league) => getCompetitionRegion(league.country) === 'other').length },
  ];

  if (!showControls) return null;

  return (
    <section className="md:col-span-2 rounded-lg border border-emerald-800/60 bg-[#0d1719] p-3" aria-label="Live European football scores feed">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Radio className={`h-3.5 w-3.5 ${isOnAir ? 'text-rose-400' : 'text-emerald-400'}`} />
            <h3 className="text-xs font-bold uppercase tracking-wide text-white">Global Football Competitions</h3>
            {isOnAir && <span className="rounded bg-rose-950 px-1.5 py-0.5 text-[9px] font-bold text-rose-300">ON AIR</span>}
            <span className="text-[10px] font-mono text-emerald-300">{sourceLabel(feedSource)}</span>
          </div>
          <p className="mt-1 text-[10px] text-slate-400">
            European leagues · UEFA · CAF · Uganda Premier League · FIFA · English WSL
            {feedUpdatedAt ? ` · Updated ${new Date(Number(feedUpdatedAt)).toLocaleTimeString()}` : ''}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-1.5 text-[10px] text-slate-300">
            <input
              type="checkbox"
              checked={autoRefreshEnabled}
              onChange={(event) => onAutoRefreshChange(itemId, event.target.checked)}
              className="h-3.5 w-3.5 accent-emerald-500"
            />
            Auto-refresh · {liveCount > 0 ? '1s live' : '60s'}
          </label>
          <button
            type="button"
            onClick={() => void pullScores()}
            disabled={isLoading}
            className="flex items-center gap-1.5 rounded bg-emerald-700 px-2.5 py-1.5 text-[10px] font-bold text-white hover:bg-emerald-600 disabled:cursor-wait disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            {isLoading ? 'Pulling Scores' : 'Pull Scores'}
          </button>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-[#263538] pt-2 text-[10px] text-slate-300">
        <span className="flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-rose-500" />{liveCount} Live</span>
        <span>{resultCount} Results</span>
        <span>{upcomingCount} Fixtures</span>
        <span>{selectedIds.length}/{availableCompetitionIds.length} Competitions Selected</span>
      </div>

      <details className="mt-3 border-t border-[#263538] pt-2">
        <summary className="cursor-pointer text-[10px] font-bold uppercase tracking-wide text-slate-300">
          Choose Competitions ({selectedIds.length}/{availableCompetitionIds.length})
        </summary>
        <div className="mt-2">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <label className="relative min-w-48 flex-1">
              <Search className="pointer-events-none absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
              <input
                type="search"
                value={competitionSearch}
                onChange={(event) => setCompetitionSearch(event.target.value)}
                placeholder="Search competitions"
                aria-label="Search competitions"
                className="w-full rounded border border-[#34474a] bg-[#091113] py-1.5 pl-7 pr-2 text-[11px] text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
              />
            </label>
            <div className="flex gap-2">
            <button
              type="button"
              onClick={() => void updateCompetitionSelection(availableCompetitionIds)}
              disabled={isLoading}
              className="rounded bg-[#263538] px-2 py-1 text-[10px] text-white hover:bg-[#34474a] disabled:cursor-wait disabled:opacity-50"
            >
              Select All
            </button>
            <button
              type="button"
              onClick={() => void updateCompetitionSelection([])}
              disabled={isLoading}
              className="rounded bg-[#263538] px-2 py-1 text-[10px] text-white hover:bg-[#34474a] disabled:cursor-wait disabled:opacity-50"
            >
              Clear
            </button>
            </div>
          </div>
          <div className="mb-2 flex flex-wrap items-center gap-1">
            {competitionFilters.map((filter) => (
              <button
                key={filter.id}
                type="button"
                aria-pressed={competitionFilter === filter.id}
                onClick={() => setCompetitionFilter(filter.id)}
                className={`rounded px-2 py-0.5 text-[10px] font-bold transition ${
                  competitionFilter === filter.id
                    ? 'bg-cyan-600 text-white'
                    : 'bg-slate-900/80 text-slate-400 hover:text-slate-200'
                }`}
              >
                {filter.label} ({filter.count})
              </button>
            ))}
          </div>
          <div className="flex max-h-40 flex-wrap content-start gap-1.5 overflow-y-auto">
            {visibleCompetitions.map((league) => (
              <button
                key={league.leagueId}
                type="button"
                aria-pressed={selectedIds.includes(league.leagueId)}
                disabled={isLoading}
                onClick={() => {
                  const next = new Set(selectedIds);
                  if (next.has(league.leagueId)) next.delete(league.leagueId);
                  else next.add(league.leagueId);
                  void updateCompetitionSelection([...next]);
                }}
                title={formatFootballCompetitionName(league.leagueName, league.country)}
                className={`flex max-w-full items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-medium transition disabled:cursor-wait disabled:opacity-60 ${
                  selectedIds.includes(league.leagueId)
                    ? 'border-cyan-500/80 bg-cyan-950/90 text-cyan-200'
                    : 'border-slate-800 bg-[#0f172a] text-slate-300 hover:border-slate-700 hover:text-white'
                }`}
              >
                <span className="truncate">{formatFootballCompetitionName(league.leagueName, league.country)}</span>
                {selectedIds.includes(league.leagueId) && <Check className="h-3 w-3 shrink-0 text-cyan-400" />}
              </button>
            ))}
            {visibleCompetitions.length === 0 && (
              <p className="col-span-full py-2 text-[10px] text-slate-500">No competitions match this search.</p>
            )}
          </div>
        </div>
      </details>

      {isLoading && (
        <p className="mt-2 text-[10px] text-emerald-300" role="status" aria-live="polite">
          Updating ticker with selected competitions...
        </p>
      )}

      {feedError && (
        <div className="mt-2 flex items-start gap-1.5 text-[10px] text-amber-300" role="status">
          <AlertCircle className="mt-px h-3 w-3 shrink-0" />
          <span>{feedError}</span>
        </div>
      )}
      {!feedUpdatedAt && !feedError && (
        <div className="mt-2 flex items-center gap-1.5 text-[10px] text-slate-500">
          <Clock3 className="h-3 w-3" /> Waiting for the first score pull.
        </div>
      )}
    </section>
  );
};