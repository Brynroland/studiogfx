import assert from 'node:assert/strict';
import { DEFAULT_GRAPHIC_PRESETS } from '../src/engine/presets.ts';
import { BroadcastAnimationPipeline } from '../src/engine/animationPipeline.ts';
import {
  buildFootballLBarTickerStories,
  buildFootballLBarFeedData,
  FOOTBALL_FIXTURES_LBAR_ID,
  FOOTBALL_FIXTURES_LBAR_ROW_COUNT,
} from '../src/utils/footballFixturesLBar.ts';
import { getLowerThirdStoryLayers } from '../src/utils/lowerThirdStories.ts';
import type { EuropeanFootballFixture } from '../src/utils/footballTickerFeed.ts';

const graphic = DEFAULT_GRAPHIC_PRESETS.find((preset) => preset.id === FOOTBALL_FIXTURES_LBAR_ID);
assert.ok(graphic, 'the live football fixtures L-bar is registered as a built-in preset');
assert.equal(graphic.layers.find((layer) => layer.id === 'fixtures_lbar_sidebar')?.x, 1460);
assert.equal(graphic.layers.find((layer) => layer.id === 'fixtures_lbar_sidebar')?.height, 840);
assert.equal(
  graphic.layers.find((layer) => layer.id === 'fixtures_lbar_sidebar')?.y! +
    graphic.layers.find((layer) => layer.id === 'fixtures_lbar_sidebar')?.height!,
  graphic.layers.find((layer) => layer.id === 'fixtures_lbar_bottom')?.y,
  'the blue sidebar reaches the lower-third edge'
);
assert.equal(graphic.layers.find((layer) => layer.id === 'layer_dreamtv_logo')?.x, 1468);
assert.equal(graphic.layers.find((layer) => layer.id === 'layer_dreamtv_logo')?.y, 42);
assert.ok(
  graphic.layers.filter((layer) => layer.id.startsWith('layer_dreamtv_')).every(
    (layer) => layer.x >= 1460 && layer.x + layer.width <= 1920 && layer.y + layer.height <= 127
  ),
  'the TV bug layers fit in the blue space above the competition header'
);
assert.equal(graphic.layers.find((layer) => layer.id === 'fixtures_lbar_bottom')?.y, 840);
assert.equal(graphic.layers.find((layer) => layer.id === 'fixtures_lbar_bottom')?.height, 150);
assert.equal(graphic.layers.find((layer) => layer.id === 'fixtures_lbar_bottom')?.x, 0);
assert.equal(graphic.layers.find((layer) => layer.id === 'fixtures_lbar_bottom')?.width, 1920);
assert.equal(graphic.layers.filter((layer) => layer.id.startsWith('fixtures_lbar_row_')).length, FOOTBALL_FIXTURES_LBAR_ROW_COUNT);
assert.equal(FOOTBALL_FIXTURES_LBAR_ROW_COUNT, 9);
assert.equal(graphic.layers.find((layer) => layer.id === 'fixtures_lbar_home_1')?.fontSize, 40);
assert.equal(graphic.layers.find((layer) => layer.id === 'fixtures_lbar_score_1')?.fontSize, 25);
assert.equal(graphic.layers.find((layer) => layer.id === 'fixtures_lbar_home_1')?.fontFamily, "'Plus Jakarta Sans', 'Inter', 'Segoe UI', sans-serif");
assert.equal(graphic.layers.find((layer) => layer.id === 'fixtures_lbar_score_1')?.fontFamily, "'Plus Jakarta Sans', 'Inter', 'Segoe UI', sans-serif");
assert.equal(graphic.layers.find((layer) => layer.id === 'fixtures_lbar_away_1')?.fontFamily, "'Plus Jakarta Sans', 'Inter', 'Segoe UI', sans-serif");
assert.equal(graphic.layers.find((layer) => layer.id === 'fixtures_lbar_header_title')?.fontFamily, "'Plus Jakarta Sans', 'Inter', 'Segoe UI', sans-serif");
assert.equal(graphic.layers.find((layer) => layer.id === 'fixtures_lbar_header_title')?.dataFieldKey, 'lbarTitle');
assert.equal(graphic.layers.find((layer) => layer.id === 'fixtures_lbar_bug_space'), undefined);
assert.equal(graphic.layers.find((layer) => layer.id === 'fixtures_lbar_header')?.gradient?.from, '#1b78ec');
assert.equal(graphic.layers.find((layer) => layer.id === 'fixtures_lbar_header_count'), undefined);
assert.equal(graphic.layers.find((layer) => layer.id === 'fixtures_lbar_score_bg_1')?.gradient?.from, '#1675e8');
assert.equal(graphic.layers.find((layer) => layer.id === 'fixtures_lbar_row_1')?.borderRadius, 11);
assert.equal(graphic.layers.find((layer) => layer.id === 'fixtures_lbar_header')?.y, 152);
assert.equal(graphic.layers.find((layer) => layer.id === 'fixtures_lbar_row_1')?.y, 212);
assert.equal(graphic.layers.find((layer) => layer.id === 'fixtures_lbar_row_10'), undefined);
assert.equal(graphic.layers.find((layer) => layer.id === 'fixtures_lbar_sidebar')?.gradient?.from, '#1265d8');
assert.equal(graphic.layers.find((layer) => layer.id === 'fixtures_lbar_bottom')?.y, 840);
assert.equal(
  (graphic.layers.find((layer) => layer.id === 'fixtures_lbar_bottom')?.y || 0) +
    (graphic.layers.find((layer) => layer.id === 'fixtures_lbar_bottom')?.height || 0),
  990,
  'the lower-third panel ends exactly where the ticker begins'
);
assert.equal(graphic.layers.find((layer) => layer.id === 'fixtures_lbar_bottom')?.backgroundColor, '#f8fafc');
assert.equal(graphic.layers.find((layer) => layer.id === 'fixtures_lbar_bottom_label_bg')?.width, 420);
assert.equal(graphic.layers.find((layer) => layer.id === 'fixtures_lbar_bottom_label')?.dataFieldKey, 'nlHead1');
assert.equal(graphic.layers.find((layer) => layer.id === 'fixtures_lbar_sports_headline')?.dataFieldKey, 'nlInfo1');
assert.equal(graphic.layers.find((layer) => layer.id === 'fixtures_lbar_fact_1'), undefined);
assert.equal(graphic.layers.find((layer) => layer.id === 'fixtures_lbar_bottom_strip')?.gradient?.from, '#191d27');
assert.equal(
  (graphic.layers.find((layer) => layer.id === 'fixtures_lbar_bottom_strip')?.y || 0) +
    (graphic.layers.find((layer) => layer.id === 'fixtures_lbar_bottom_strip')?.height || 0),
  1080,
  'the expanded ticker reaches the bottom edge'
);
assert.equal(graphic.layers.find((layer) => layer.id === 'fixtures_lbar_bottom_strip')?.x, 0);
assert.equal(graphic.layers.find((layer) => layer.id === 'fixtures_lbar_bottom_strip')?.width, 1920);
assert.equal(graphic.layers.find((layer) => layer.id === 'fixtures_lbar_sports_tab')?.y, 770);
assert.equal(graphic.layers.find((layer) => layer.id === 'fixtures_lbar_sports_tab')?.width, 170);
assert.ok(
  (graphic.layers.find((layer) => layer.id === 'fixtures_lbar_sports_tab')?.y || 0) +
    (graphic.layers.find((layer) => layer.id === 'fixtures_lbar_sports_tab')?.height || 0) <
    (graphic.layers.find((layer) => layer.id === 'fixtures_lbar_bottom')?.y || 0),
  'the small blue SPORTS NEWS badge sits detached above the lower third'
);
assert.equal(graphic.layers.find((layer) => layer.id === 'fixtures_lbar_sports_news_flipper')?.height, 74);
assert.equal(graphic.layers.find((layer) => layer.id === 'fixtures_lbar_sports_news_flipper')?.type, 'ticker_text');
assert.equal(graphic.layers.find((layer) => layer.id === 'fixtures_lbar_sports_news_flipper')?.dataFieldKey, 'sportsNewsTicker');
assert.equal(graphic.layers.find((layer) => layer.id === 'fixtures_lbar_sports_news_flipper')?.textAlign, 'center');
assert.equal(graphic.layers.find((layer) => layer.id === 'fixtures_lbar_sports_news_flipper')?.speed, undefined);
assert.match(graphic.layers.find((layer) => layer.id === 'fixtures_lbar_sports_news_flipper')?.id || '', /flipper/);
assert.equal(graphic.layers.find((layer) => layer.id === 'fixtures_lbar_sports_tab')?.text, 'SPORTS NEWS');
assert.equal(graphic.layers.find((layer) => layer.id === 'fixtures_lbar_sports_tab')?.dataFieldKey, 'sportsNewsTabText');
assert.equal(graphic.dataBindings.tickerMode, 'flipper');
assert.equal(graphic.dataBindings.nlHead1, 'SPORTS NEWS');
assert.equal(graphic.dataBindings.nlInfo1, 'LATEST SPORTS NEWS');
assert.equal(graphic.dataBindings.sportsNewsTicker, 'LATEST FOOTBALL NEWS');
assert.equal(graphic.dataBindings.sportsNewsTabText, 'SPORTS NEWS');
assert.equal(graphic.dataBindings.sportsNewsTabVisible, 'true');
assert.equal(graphic.dataBindings.selectedCity, 'KAMPALA');
assert.equal(graphic.dataBindings.autoRotateCities, 'true');
assert.equal(graphic.layers.find((layer) => layer.id === 'fixtures_lbar_header_title')?.textAlign, 'center');
const storyLayers = getLowerThirdStoryLayers(graphic);
assert.equal(storyLayers[0]?.id, 'fixtures_lbar_bottom_label', 'the competition title is not mistaken for the news headline');
assert.equal(storyLayers[1]?.id, 'fixtures_lbar_sports_headline', 'the news description remains bound to its own layer');
assert.equal(graphic.layers.find((layer) => layer.id === 'fixtures_lbar_home_1')?.textAlign, 'center');
assert.equal(graphic.layers.find((layer) => layer.id === 'fixtures_lbar_away_1')?.textAlign, 'center');
assert.ok(
  (graphic.layers.find((layer) => layer.id === 'fixtures_lbar_row_9')?.y || 0) +
    (graphic.layers.find((layer) => layer.id === 'fixtures_lbar_row_9')?.height || 0) <= 810,
  'all 9 shifted fixture boxes fit in the right rail'
);
assert.equal(graphic.animation.dataChangeAnimation, 'none');

const animationPipeline = new BroadcastAnimationPipeline();
const railTransform = { x: 0, y: 0, scale: 1, opacity: 1, rotation: 0 };
animationPipeline.flyLayersInFromRight(FOOTBALL_FIXTURES_LBAR_ID, [
  { id: 'fixtures_lbar_sidebar', target: railTransform },
]);
assert.equal(railTransform.x, 460, 'the right rail starts offscreen to the right');
assert.equal(
  animationPipeline.isAnimating(`${FOOTBALL_FIXTURES_LBAR_ID}_fixtures_lbar_sidebar`),
  true,
  'the renderer recognizes the right rail fly-in as an active layer animation'
);
animationPipeline.kill(`${FOOTBALL_FIXTURES_LBAR_ID}_fixtures_lbar_sidebar`);
animationPipeline.flyLayersOutThenInFromRight(FOOTBALL_FIXTURES_LBAR_ID, [
  { id: 'fixtures_lbar_row_1', target: railTransform },
], () => undefined);
assert.equal(
  animationPipeline.isAnimating(`${FOOTBALL_FIXTURES_LBAR_ID}_fixtures_lbar_row_1`),
  true,
  'fixture cards stay marked as animating throughout their out-and-in transition'
);
animationPipeline.kill(`${FOOTBALL_FIXTURES_LBAR_ID}_fixtures_lbar_row_1`);

const fixture = (
  id: string,
  status: EuropeanFootballFixture['status'],
  leagueName: string,
  home: string,
  away: string,
  homeScore: number,
  awayScore: number,
  clock: string,
  kickoffTime?: string
): EuropeanFootballFixture => ({
  id,
  leagueId: `${leagueName}-id`,
  leagueName,
  country: 'England',
  status,
  statusText: clock,
  clock,
  kickoffTime,
  homeTeam: { name: home, shortName: home, score: homeScore },
  awayTeam: { name: away, shortName: away, score: awayScore },
});

const fixtures = [
  fixture('live-1', 'LIVE', 'Premier League', 'Arsenal', 'Chelsea', 2, 1, '67'),
  fixture('final', 'FT', 'Premier League', 'Liverpool', 'Everton', 4, 0, 'Full Time'),
  fixture('upcoming', 'UPCOMING', 'Premier League', 'Spurs', 'Brighton', 0, 0, 'Upcoming', '7:30 PM'),
  fixture('live-2', 'LIVE', 'Championship', 'Leeds', 'Norwich', 1, 1, 'HT'),
];
const tickerStories = buildFootballLBarTickerStories([
  '[BBC SPORT FOOTBALL] Team news ahead of tonight’s match',
]);
assert.match(tickerStories, /BBC SPORT FOOTBALL/);
assert.doesNotMatch(tickerStories, /\[LIVE\] ENGLISH CHAMPIONSHIP/);

const matchday = buildFootballLBarFeedData(fixtures);
assert.equal(matchday.liveCount, 1);
assert.equal(matchday.liveGoalCount, 2);
assert.equal(matchday.resultCount, 0);
assert.equal(matchday.upcomingCount, 0);
assert.equal(matchday.competitionCount, 2);
assert.equal(matchday.pageCount, 2);
assert.equal(matchday.pageIndex, 0);
assert.equal(matchday.updates.lbarTitle, 'ENGLISH CHAMPIONSHIP');
assert.equal(matchday.updates.lbarFixture1Home, 'Leeds', 'the competition title and fixture rows are taken from the same page');
assert.equal(matchday.updates.lbarFactsLabel, 'ENGLISH CHAMPIONSHIP  ·  MATCHDAY SNAPSHOT');
assert.match(matchday.updates.lbarLiveCount, /1 LIVE  ·  0 RESULTS  ·  0 UPCOMING  ·  COMPETITION 1\/2/);
assert.match(matchday.updates.lbarFixture1Status, /LIVE  ·  HALF TIME/);
assert.equal(matchday.updates.lbarFixture1Score, '1 – 1');
assert.equal(matchday.updates.lbarFixture2Home, '', 'a page only contains fixtures from one competition');

const premierLeaguePage = buildFootballLBarFeedData(fixtures, 1);
assert.equal(premierLeaguePage.pageIndex, 1);
assert.equal(premierLeaguePage.updates.lbarTitle, 'ENGLISH PREMIER LEAGUE');
assert.equal(premierLeaguePage.updates.lbarFixture1Home, 'Arsenal', 'the title changes with the competition fixtures');
assert.equal(premierLeaguePage.updates.lbarFactsLabel, 'ENGLISH PREMIER LEAGUE  ·  MATCHDAY SNAPSHOT');
assert.match(premierLeaguePage.updates.lbarLiveCount, /1 LIVE  ·  1 RESULTS  ·  1 UPCOMING  ·  COMPETITION 2\/2/);
assert.match(premierLeaguePage.updates.lbarFixture1Status, /LIVE  ·  67'/);
assert.equal(premierLeaguePage.updates.lbarFixture2Status, '', 'completed results do not show a FULL TIME label');
assert.equal(premierLeaguePage.updates.lbarFixture2Score, '4 – 0');
assert.match(premierLeaguePage.updates.lbarFixture3Status, /UPCOMING  ·  KICK-OFF 7:30 PM/);
assert.equal(premierLeaguePage.updates.lbarFixture3Score, 'VS');
assert.match(premierLeaguePage.updates.lbarFact1, /LIVE NOW: 1 MATCH/);
assert.match(premierLeaguePage.updates.lbarFact2, /RESULTS: 1 COMPLETED/);
assert.match(premierLeaguePage.updates.lbarFact3, /UP NEXT: 1 FIXTURE/);
assert.equal(premierLeaguePage.updates.lbarFixture1Home, 'Arsenal', 'show the full team name, not its feed abbreviation');
assert.equal(premierLeaguePage.updates.lbarFixture1Away, 'Chelsea');
const longNamePage = buildFootballLBarFeedData([
  {
    ...fixture('long-name', 'LIVE', 'Premier League', 'Atletico Madrid', 'Manchester United', 1, 0, '25'),
    homeTeam: { name: 'Atletico Madrid', shortName: 'Atletico Madrid', score: 1 },
    awayTeam: { name: 'Manchester United', shortName: 'Manchester United', score: 0 },
  },
]);
assert.equal(longNamePage.updates.lbarFixture1Home, 'A. Madrid');
assert.equal(longNamePage.updates.lbarFixture1Away, 'M. United');

const longCompetitionTitle = buildFootballLBarFeedData([
  fixture('long-competition', 'LIVE', 'Europa Conference League International', 'Home', 'Away', 1, 0, '25'),
]);
assert.ok(longCompetitionTitle.updates.lbarTitle.length <= 26);
assert.match(longCompetitionTitle.updates.lbarTitle, /CONF\./);

const noLiveFixtures = buildFootballLBarFeedData([
  fixture('final', 'FT', 'Premier League', 'Liverpool', 'Everton', 4, 0, 'Full Time'),
]);
assert.equal(noLiveFixtures.liveCount, 0);
assert.equal(noLiveFixtures.liveGoalCount, 0);
assert.equal(noLiveFixtures.updates.lbarFact1, 'LIVE NOW: 0 MATCHES  ·  0 GOALS');
assert.equal(noLiveFixtures.updates.lbarFixture1Status, '');

const paginatedCompetitionFixtures = Array.from({ length: 7 }, (_, index) =>
  fixture(`league-a-${index}`, 'FT', 'League A', `Home ${index}`, `Away ${index}`, index, 0, 'Full Time')
);
const longCompetitionFixtures = [
  ...paginatedCompetitionFixtures,
  ...Array.from({ length: 6 }, (_, index) =>
    fixture(`league-a-extra-${index}`, 'FT', 'League A', `Extra Home ${index}`, `Extra Away ${index}`, index, 0, 'Full Time')
  ),
  fixture('league-b', 'LIVE', 'League B', 'Home B', 'Away B', 1, 0, '12'),
];
const firstLongCompetitionPage = buildFootballLBarFeedData(longCompetitionFixtures);
assert.equal(firstLongCompetitionPage.pageCount, 3);
assert.match(firstLongCompetitionPage.updates.lbarTitle, /LEAGUE A/);
assert.match(firstLongCompetitionPage.updates.lbarLiveCount, /PAGE 1\/2/);
assert.notEqual(firstLongCompetitionPage.updates.lbarFixture9Home, '');
const secondLongCompetitionPage = buildFootballLBarFeedData(longCompetitionFixtures, 1);
assert.match(secondLongCompetitionPage.updates.lbarTitle, /LEAGUE A/);
assert.match(secondLongCompetitionPage.updates.lbarLiveCount, /PAGE 2\/2/);
assert.notEqual(secondLongCompetitionPage.updates.lbarFixture1Home, '');
assert.equal(secondLongCompetitionPage.updates.lbarFixture5Home, '');
const nextCompetitionPage = buildFootballLBarFeedData(longCompetitionFixtures, 2);
assert.match(nextCompetitionPage.updates.lbarTitle, /LEAGUE B/);
assert.match(nextCompetitionPage.updates.lbarLiveCount, /COMPETITION 2\/2/);
assert.match(nextCompetitionPage.updates.lbarFixture1Status, /LIVE  ·  12'/);

console.log('Football L-bar competition pages, status groups, rotation data, and layout checks passed.');
