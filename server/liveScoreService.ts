import { ALL_LEAGUES_AND_TOURNAMENTS } from './fixturesService.ts';

export interface LiveScoreFixture {
  id: string;
  leagueId: string;
  leagueName: string;
  country?: string;
  status: 'LIVE' | 'FT' | 'UPCOMING';
  statusText: string;
  clock: string;
  kickoffTime?: string;
  kickoffAt?: string;
  homeTeam: { name: string; shortName: string; score: number };
  awayTeam: { name: string; shortName: string; score: number };
}

interface LiveScoreEvent {
  Eid?: string;
  Esid?: number;
  Eps?: string;
  Est?: number;
  Tr1?: string | number;
  Tr2?: string | number;
  T1?: Array<{ Nm?: string; Abr?: string }>;
  T2?: Array<{ Nm?: string; Abr?: string }>;
}

interface LiveScoreSection {
  Id?: string;
  Ts?: {
    Sid?: string | number;
    Snm?: string;
    Cnm?: string;
    CompId?: string | number;
    Evs?: LiveScoreEvent[];
  };
}

interface LiveScoreResponse {
  Sctns?: LiveScoreSection[];
}

interface LiveScoreCompetitionOption {
  leagueId: string;
  leagueName: string;
  country: string;
  source: 'livescore';
  aliasLeagueIds?: string[];
}

const LIVE_SCORE_API = 'https://prod-cdn-mev-api.lsmedia1.com/api/v2';
const LIVE_SCORE_HEADERS = {
  Accept: 'application/json',
  Origin: 'https://www.livescore.com',
  Referer: 'https://www.livescore.com/en/football/live/',
  'User-Agent': 'Mozilla/5.0 StudioGFX/1.0',
};

const GLOBAL_COMPETITION_IDS = new Set([
  'europe_ucl', 'europe_uel', 'europe_uecl', 'europe_euro',
  'uganda', 'caf_cl', 'caf_cc', 'caf_afcon',
]);

const GLOBAL_COMPETITION_NAMES: Record<string, string> = {
  uganda: 'Uganda Premier League',
  caf_cl: 'CAF Champions League',
  caf_afcon: 'CAF Africa Cup of Nations',
};

const GLOBAL_COMPETITIONS = ALL_LEAGUES_AND_TOURNAMENTS
  .filter((league) => GLOBAL_COMPETITION_IDS.has(league.id))
  .map((league) => ({
    id: league.id,
    leagueName: GLOBAL_COMPETITION_NAMES[league.id] || league.leagueName,
    country: league.country,
  }));

function matchesGlobalCompetition(fixture: LiveScoreFixture, competitionId: string): boolean {
  const name = fixture.leagueName.toLowerCase();
  const country = (fixture.country || '').toLowerCase();
  switch (competitionId) {
    case 'europe_ucl': return name.includes('champions league') && !name.includes('caf');
    case 'europe_uel': return name.includes('europa league');
    case 'europe_uecl': return name.includes('conference league');
    case 'europe_euro': return name.includes('european championship') || name === 'euro';
    case 'uganda': return country.includes('uganda') || name.includes('uganda premier league') || name.includes('uganda super league');
    case 'caf_cl': return name.includes('caf champions league');
    case 'caf_cc': return name.includes('caf confederation cup') || name.includes('caf confed cup');
    case 'caf_afcon': return name.includes('africa cup of nations') || name.includes('afcon');
    default: return false;
  }
}

function getFixtureStatus(statusId?: number): LiveScoreFixture['status'] | undefined {
  if (statusId === 2 || statusId === 3 || statusId === 10) return 'LIVE';
  if (statusId === 6) return 'FT';
  if (statusId === 1) return 'UPCOMING';
  return undefined;
}

function parseScore(value: string | number | undefined): number | undefined {
  if (value === undefined || !/^\d+$/.test(String(value).trim())) return undefined;
  const score = Number(value);
  return Number.isSafeInteger(score) ? score : undefined;
}

function normalizeFixture(event: LiveScoreEvent, section: LiveScoreSection): LiveScoreFixture | undefined {
  const status = getFixtureStatus(event.Esid);
  const sectionInfo = section.Ts;
  const homeTeam = event.T1?.[0];
  const awayTeam = event.T2?.[0];
  const homeScore = parseScore(event.Tr1);
  const awayScore = parseScore(event.Tr2);
  const kickoff = event.Est ? new Date(event.Est * 1000) : undefined;
  if (!status || !event.Eid || !homeTeam?.Nm || !awayTeam?.Nm || !sectionInfo) return undefined;
  if (status !== 'UPCOMING' && (homeScore === undefined || awayScore === undefined)) return undefined;

  const clock = event.Eps || '';
  return {
    id: event.Eid,
    leagueId: String(sectionInfo.CompId || sectionInfo.Sid || section.Id || ''),
    leagueName: sectionInfo.Snm || 'Football',
    country: sectionInfo.Cnm,
    status,
    statusText: status === 'LIVE' ? (clock || 'In Play') : status === 'FT' ? 'Full Time' : 'Upcoming',
    clock,
    kickoffAt: kickoff?.toISOString(),
    kickoffTime: kickoff?.toLocaleTimeString('en', { hour: '2-digit', minute: '2-digit' }),
    homeTeam: {
      name: homeTeam.Nm,
      shortName: homeTeam.Abr || homeTeam.Nm,
      score: homeScore ?? 0,
    },
    awayTeam: {
      name: awayTeam.Nm,
      shortName: awayTeam.Abr || awayTeam.Nm,
      score: awayScore ?? 0,
    },
  };
}

async function fetchScoreboard(path: string): Promise<LiveScoreResponse> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12_000);
  try {
    const response = await fetch(`${LIVE_SCORE_API}${path}`, {
      headers: LIVE_SCORE_HEADERS,
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`LiveScore returned HTTP ${response.status}.`);
    return await response.json() as LiveScoreResponse;
  } finally {
    clearTimeout(timeout);
  }
}

export async function fetchLiveScoreFeed(selectedCompetitionIds?: string[]) {
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setUTCDate(yesterday.getUTCDate() - 1);
  const getDateKey = (date: Date) => date.toISOString().slice(0, 10).replace(/-/g, '');
  const [yesterdayResponse, todayResponse] = await Promise.all([
    fetchScoreboard(`/date/soccer/${getDateKey(yesterday)}/0?direction=down&locale=en`),
    fetchScoreboard(`/date/soccer/${getDateKey(today)}/0?direction=down&locale=en`),
  ]);

  const fixturesById = new Map<string, LiveScoreFixture>();
  for (const section of yesterdayResponse.Sctns || []) {
    for (const event of section.Ts?.Evs || []) {
      const fixture = normalizeFixture(event, section);
      if (fixture?.status === 'FT') fixturesById.set(fixture.id, fixture);
    }
  }
  for (const section of todayResponse.Sctns || []) {
    for (const event of section.Ts?.Evs || []) {
      const fixture = normalizeFixture(event, section);
      if (fixture) fixturesById.set(fixture.id, fixture);
    }
  }

  const statusOrder = { LIVE: 0, FT: 1, UPCOMING: 2 };
  const allFixtures = [...fixturesById.values()].sort((left, right) =>
    statusOrder[left.status] - statusOrder[right.status] ||
    (left.kickoffAt || '').localeCompare(right.kickoffAt || '')
  );
  const catalogOptions: LiveScoreCompetitionOption[] = GLOBAL_COMPETITIONS.map((competition) => ({
    leagueId: `catalog:${competition.id}`,
    leagueName: competition.leagueName,
    country: competition.country,
    source: 'livescore',
    aliasLeagueIds: allFixtures
      .filter((fixture) => matchesGlobalCompetition(fixture, competition.id))
      .map((fixture) => fixture.leagueId),
  }));
  const catalogLeagueIds = new Set(catalogOptions.flatMap((option) => option.aliasLeagueIds || []));
  const liveCompetitionOptions: LiveScoreCompetitionOption[] = [...catalogOptions];
  const addedLeagueIds = new Set<string>();
  for (const fixture of allFixtures) {
    if (catalogLeagueIds.has(fixture.leagueId) || addedLeagueIds.has(fixture.leagueId)) continue;
    addedLeagueIds.add(fixture.leagueId);
    liveCompetitionOptions.push({
      leagueId: fixture.leagueId,
      leagueName: fixture.leagueName,
      country: fixture.country || '',
      source: 'livescore',
    });
  }
  const selectedIds = selectedCompetitionIds === undefined ? undefined : new Set(selectedCompetitionIds);
  const fixtures = selectedIds === undefined
    ? allFixtures
    : allFixtures.filter((fixture) =>
        selectedIds.has(fixture.leagueId) ||
        GLOBAL_COMPETITIONS.some((competition) =>
          selectedIds.has(`catalog:${competition.id}`) && matchesGlobalCompetition(fixture, competition.id)
        )
      );

  return {
    success: true,
    source: 'livescore' as const,
    updatedAt: Date.now(),
    leagues: liveCompetitionOptions,
    fixtures,
  };
}