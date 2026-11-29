import dns from 'dns';
import fs from 'fs';
import path from 'path';

// Fix Node.js DNS resolution on local machines (prefer IPv4 to avoid IPv6 hanging on localhost)
if (typeof (dns as any).setDefaultResultOrder === 'function') {
  (dns as any).setDefaultResultOrder('ipv4first');
}

export interface NewsSource {
  id: string;
  name: string;
  url: string;
  category?: string;
  isCustom?: boolean;
}

export function standardizeNewsCategory(category?: string, sourceName?: string): 'Business News' | 'World News' | 'Sports News' {
  const combined = `${category || ''} ${sourceName || ''}`.toLowerCase();
  if (combined.includes('sport') || combined.includes('football') || combined.includes('soccer') || combined.includes('espn')) {
    return 'Sports News';
  }
  if (combined.includes('business') || combined.includes('finance') || combined.includes('market') || combined.includes('reuters') || combined.includes('economy')) {
    return 'Business News';
  }
  return 'World News';
}

export const DEFAULT_NEWS_SOURCES: NewsSource[] = [
  {
    id: 'bbc',
    name: 'BBC News',
    url: 'https://feeds.bbci.co.uk/news/world/rss.xml',
    category: 'World News',
  },
  {
    id: 'ap',
    name: 'Associated Press (AP News)',
    url: 'https://news.google.com/rss/search?q=site:apnews.com&hl=en-US&gl=US&ceid=US:en',
    category: 'World News',
  },
  {
    id: 'reuters',
    name: 'Reuters',
    url: 'https://news.google.com/rss/search?q=site:reuters.com&hl=en-US&gl=US&ceid=US:en',
    category: 'Business News',
  },
  {
    id: 'aljazeera',
    name: 'Al Jazeera',
    url: 'https://www.aljazeera.com/xml/rss/all.xml',
    category: 'World News',
  },
  {
    id: 'guardian',
    name: 'The Guardian',
    url: 'https://www.theguardian.com/world/rss',
    category: 'World News',
  },
  {
    id: 'christian_entertainment',
    name: 'Christian Entertainment News',
    url: 'https://news.google.com/rss/search?q=%28Christian+entertainment+OR+Christian+music+OR+Gospel+music+OR+faith-based+film%29&hl=en-US&gl=US&ceid=US:en',
    category: 'Christian Entertainment',
  },
  // Sports and football news sources
  {
    id: 'espn',
    name: 'ESPN',
    url: 'https://news.google.com/rss/search?q=site:espn.com&hl=en-US&gl=US&ceid=US:en',
    category: 'Sports News',
  },
  {
    id: 'bbc_football',
    name: 'BBC Sport Football',
    url: 'https://feeds.bbci.co.uk/sport/football/rss.xml',
    category: 'Football News',
  },
  {
    id: 'bbc_premier_league',
    name: 'BBC Sport Premier League',
    url: 'https://feeds.bbci.co.uk/sport/football/premier-league/rss.xml',
    category: 'Football News',
  },
  {
    id: 'bbc_world_cup',
    name: 'BBC Sport FIFA World Cup',
    url: 'https://feeds.bbci.co.uk/sport/football/world-cup/rss.xml',
    category: 'Football News',
  },
  {
    id: 'guardian_football',
    name: 'The Guardian Football',
    url: 'https://www.theguardian.com/football/rss',
    category: 'Football News',
  },
  {
    id: 'guardian_premier_league',
    name: 'The Guardian Premier League',
    url: 'https://www.theguardian.com/football/premierleague/rss',
    category: 'Football News',
  },
  {
    id: 'guardian_fifa',
    name: 'The Guardian FIFA',
    url: 'https://www.theguardian.com/football/fifa/rss',
    category: 'Football News',
  },
  {
    id: 'guardian_uefa',
    name: 'The Guardian UEFA Europa League',
    url: 'https://www.theguardian.com/football/uefa-europa-league/rss',
    category: 'Football News',
  },
  {
    id: 'guardian_champions_league',
    name: 'The Guardian UEFA Champions League',
    url: 'https://www.theguardian.com/football/championsleague/rss',
    category: 'Football News',
  },
  {
    id: 'espn_football',
    name: 'ESPN Soccer',
    url: 'https://www.espn.com/espn/rss/soccer/news',
    category: 'Football News',
  },
  {
    id: 'sky_sports_football',
    name: 'Sky Sports Football',
    url: 'https://www.skysports.com/rss/11095',
    category: 'Football News',
  },
  {
    id: 'fufa_football',
    name: 'FUFA Uganda Football',
    url: 'https://fufa.co.ug/feed/',
    category: 'Football News',
  },
  {
    id: 'kawowo_sports',
    name: 'Kawowo Uganda and CAF Football',
    url: 'https://kawowo.com/feed/',
    category: 'Football News',
  },
  {
    id: 'bbc_sport',
    name: 'BBC Sport',
    url: 'https://feeds.bbci.co.uk/sport/rss.xml',
    category: 'Sports News',
  },
  {
    id: 'sky_sports',
    name: 'Sky Sports',
    url: 'https://www.skysports.com/rss/12040',
    category: 'Sports News',
  },
  {
    id: 'sports_mole',
    name: 'Sports Mole Football',
    url: 'https://www.sportsmole.co.uk/football/news/',
    category: 'Sports News',
  },
];

// Comprehensive 20-story offline archives for each source so feeds NEVER stop when offline on localhost
const OFFLINE_SOURCE_ARCHIVES: Record<string, string[]> = {
  bbc: [
    'United Nations General Assembly Adopts Historic Framework on AI Safety and Governance',
    'European Space Agency Unveils Breakthrough Imagery from Deep Deep-Field Infrared Observatory',
    'Global Economic Forum Reports Steady Inflation Stabilization Across Major Trade Corridors',
    'Breakthrough in Clean Fusion Energy Research Sustains Plasma at Record Net Output',
    'International Climate Accord Establishes Accelerated Methane Emission Reduction Goals',
    'Pacific Island Alliance Launches Advanced Coral Reef Restoration and Monitoring Project',
    'Global Aviation Authorities Implement High-Precision Satellite Tracking System for Oceanic Flights',
    'World Health Summit Reaches Comprehensive Treaty on Cross-Border Pandemic Preparedness',
    'Renewable Power Outpaces Fossil Generation Across 24 European Power Grids This Quarter',
    'Deep Sea Exploration Mission Uncovers Uncharted Hydrothermal Ecosystems in Kermadec Trench',
    'Major High-Speed Rail Corridor Connecting Central European Capitals Begins Daily Operations',
    'International Maritime Organization Advances Zero-Emission Green Shipping Guidelines',
    'Global Semiconductor Consortium Announces Next-Generation Energy-Efficient Microchip Architecture',
    'World Heritage Committee Enrolls Ten New Protected Biosphere Reserves Across Five Continents',
    'Urban Greening Initiatives Deliver Measurable Microclimate Cooling Across Mega-Cities',
    'Breakthrough in Solid-State Battery Chemistry Enables Ten-Minute Commercial Electric Vehicle Charging',
    'Antarctic Scientific Expedition Concludes Multi-Year Ice Core Climate Study',
    'Global Telecom Alliance Achieves Terabit Wireless Transmission in Rural Trials',
    'Agricultural Innovation Summit Showcases Drought-Resilient Staple Crop Strains',
    'International Astronomical Union Confirms Discovery of Earth-Size Exoplanet in Habitable Zone',
  ],
  ap: [
    'US Senate Passes Bipartisan Infrastructure Modernization and Clean Grid Expansion Bill',
    'Federal Reserve Signals Balanced Policy Outlook Amid Sustained Employment and Productivity Growth',
    'Supreme Court Issues Decisive Ruling on Coastal Water Rights and Interstate Water Treaties',
    'Commercial Space Sector Completes First Fully Reusable Lunar Cargo Transport Test',
    'National Oceanic Administration Deploys New Supercomputer for Enhanced Storm Track Accuracy',
    'Major Technology Giants Pledge Increased Oversight and Transparency in Autonomous Algorithm Audits',
    'Historic Great Lakes Restoration Initiative Secures Ten-Year Federal Funding Extension',
    'Electric Vehicle Adoption Reaches Double-Digit Market Share Milestone Across North America',
    'Nationwide Telehealth Network Expands Specialist Pediatric Access to Rural Hospitals',
    'National Science Foundation Grants Record Funding for Quantum Computing Centers of Excellence',
    'Port of Los Angeles and Long Beach Finalize Zero-Emission Heavy Drayage Truck Transition Plan',
    'Department of Agriculture Deploys Precision AI Tools to Prevent Crop Blight and Maximize Harvests',
    'National Parks System Celebrates Record Visitor Stewardship with Modern Low-Impact Campgrounds',
    'Federal Aviation Administration Approves New Automated Terminal Radar Airspace Protocols',
    'Major Public Utilities Complete Offshore Wind Array Powering Half a Million Coastal Homes',
    'Advanced Manufacturing Initiative Creates Thousands of Clean Energy Jobs Across Midwest',
    'US Geological Survey Releases Most Comprehensive Subsurface Rare-Earth Mineral Map to Date',
    'Cybersecurity Alliance Deploys Quantum-Resistant Encryption Standard for Public Utilities',
    'Department of Transportation Unveils Nationwide Interstate High-Power EV Charging Network',
    'National Institutes of Health Clinical Trials Show Positive Results for Targeted Oncology Vaccine',
  ],
  reuters: [
    'Global Equities Rally as Corporate Earnings Outperform Projections Across Key Industrial Sectors',
    'Central Banks Coordinate Currency Liquidity Facility to Support Seamless International Settlements',
    'Crude Oil Prices Stabilize as Increased Global Refined Capacity Balances Winter Supply Needs',
    'Major Sovereign Wealth Funds Direct Record Capital into Green Hydrogen and Geothermal Projects',
    'Cross-Border Mergers and Acquisitions Activity Surges to Highest Level in Three Years',
    'Global Logistics Conglomerate Opens Fully Automated Container Hub at Port of Rotterdam',
    'European Central Bank Notes Resilient Labor Markets Amid Steady Core Inflation Cooling',
    'Tokyo Stock Exchange Achieves Multi-Decade High on Strong Semiconductor Capital Expenditure',
    'Commercial Aviation Manufacturers Report Record Commercial Jetliner Delivery Backlog',
    'Global Copper and Critical Minerals Production Ramps Up to Support Grid Electrification',
    'Fintech Innovations Slash Cross-Border Remittance Fees for Developing Economies',
    'Leading Automakers Form Global Joint Venture for Unified Ultra-Fast EV Charging Infrastructure',
    'Agricultural Commodity Markets Stabilize Following Favorable Northern Hemisphere Grain Yields',
    'Pharmaceutical Leaders Expand Biosimilar Production Facilities Across Europe and Asia',
    'Global Green Bond Issuance Surpasses One Trillion Milestone for Current Fiscal Year',
    'Institutional Investors Increase Allocations to Resilient Infrastructure Debt Assets',
    'Container Freight Rates Moderate as Shipping Lines Deploy Next-Generation Dual-Fuel Vessels',
    'Clean Technology Patents Reach All-Time Record High According to International IP Bureau',
    'Global Tourism Spending Recovers Fully to Pre-Pandemic Trajectories with Extended Stays',
    'Venture Capital Deployments in Applied Artificial Intelligence and Robotics Accelerate',
  ],
  aljazeera: [
    'Arab League Summit Concludes with Unified Resolution on Regional Development and Peace',
    'African Union Approves Comprehensive Continental Free Trade Customs Digital Platform',
    'Gulf Cooperation Council Inks Landmark Multi-Billion Dollar High-Speed Rail Interconnect Pact',
    'Middle East Green Initiative Plants Hundred Millionth Tree in Desert Reclamation Project',
    'Global Humanitarian Agencies Coordinate Vital Aid Corridors for Displaced Communities',
    'International Court of Justice Convenes Historic Hearings on Sovereign Environmental Rights',
    'Southeast Asian Nations Sign Digital Economy Framework to Boost Regional E-Commerce Flow',
    'Red Sea Marine Ecology Expedition Identifies Resilient High-Temperature Coral Formations',
    'North African Solar Megaproject Begins Feeding Clean Electricity into Intercontinental Cable',
    'Developing Nations Alliance Calls for Equitable International Climate Loss and Damage Financing',
    'United Nations Development Program Highlights Rapid Digital Literacy Gains Across Rural Africa',
    'Historic Mediterranean Trade Ports Launch Collaborative Green Maritime Protection Pact',
    'Middle East Tech Forum Showcases Pioneering Desalination Powered by Renewable Solar Energy',
    'Central Asian Republics Sign Shared Transboundary Water Management and Hydropower Accord',
    'South American Community Finalizes Trans-Oceanic Highway Corridor to Connect Trade Ports',
    'International Red Cross Deploys Satellite-Guided Rapid Disaster Relief Systems',
    'Global Education Partnership Secures Primary Schooling for Five Million Additional Children',
    'Indian Ocean Rim Association Launches Joint Maritime Search and Ecological Patrol Fleet',
    'African Telecommunications Consortium Lays Ultra-High-Capacity Subsea Fiber Optic Cable',
    'UNESCO Designates Ancient Silk Road Oases as Protected Transnational Cultural Landscapes',
  ],
  guardian: [
    'Rewilding Projects in Scottish Highlands Restore Ancient Caledonian Pine Habitats',
    'UK Clean Energy Transition Sees Wind and Solar Generate Record Percentage of Electricity',
    'Independent Public Inquiry Recommends Sweeping Protections for River and Coastal Waterways',
    'National Health Service Expands AI-Assisted Early Diagnosis Technology Across Regional Clinics',
    'British Museum and Global Institutions Expand Collaborative Cultural Heritage Repatriation',
    'Local Communities Pioneer Citizen-Led Urban Farming Cooperatives to Tackle Food Insecurity',
    'Pioneering Fusion Experiment in Oxfordshire Achieves Steady Confinement Milestone',
    'Environmental Protection Agency Enforces Stricter Penalties on Industrial Chemical Runoff',
    'London Transport Authority Celebrates Zero-Emission Fleet Milestone Across Bus Network',
    'Global Biodiversity Summit Establishes Binding Safeguards for Ancient Rainforest Corridors',
    'UK Higher Education Sector Leads European Scientific Research in Advanced Quantum Materials',
    'Affordable Housing Trust Completes Carbon-Neutral Residential Neighborhood in Manchester',
    'Coastal Erosion Defenses in Norfolk Bolstered by Innovative Nature-Based Sandscaping',
    'Publishing and Arts Sector Experiences Surge in Independent Bookshop Openings Nationwide',
    'Ocean Cleanup Coalition Removes Hundreds of Tons of Abandoned Plastic from North Sea',
    'Clean Air Zones in Major Metropolises Lead to Dramatic Reductions in Childhood Asthma Rates',
    'Heritage Railway Preservation Society Restores Century-Old Steam Locomotive for Green Biofuel',
    'Groundbreaking Gene Therapy Trial Approved for Widespread Treatment of Inherited Blood Disorders',
    'European Wildlife Fund Confirms Return of Wild Lynx and Beaver Populations to Former Habitats',
    'National Grid Upgrades Transmission Lines to Facilitate Seamless Wave and Tidal Energy',
  ],
  espn: [
    'NFL Playoff Picture Tightens as Contenders Secure Dominant Victories in Week 14 Showdowns',
    'NBA Trade Deadline Approaching as Multiple Franchises Position for Championship Push',
    'Major League Baseball Free Agency Sees Franchise Record Deals for Elite Pitching Talent',
    'College Football Playoff Committee Unveils Expanded Twelve-Team Tournament Bracket',
    'UEFA Champions League Matchday Delivers Dramatic Late Stunners Across European Stadiums',
    'PGA Tour Announces Elevated Signature Events Roster with Record Purse Allocations',
    'NHL Winter Classic Delivers Thrilling Overtime Finish in Front of Record Outdoor Crowd',
    'Formula 1 Pre-Season Aerodynamic Tests Reveal Tight Margins at the Front of the Grid',
    'WNBA Expansion Franchises Unveil Official Team Identities Ahead of Inaugural Draft',
    'Grand Slam Tennis Draws Finalized with World Number One Primed for Title Defense',
    'MLS Cup Final Set Following Gritty Conference Championship Clashes This Weekend',
    'Heavyweight Boxing Championship Bout Confirmed for Sell-Out Stadium Spectacle',
    'NCAA Basketball Rankings Shuffle Following Major Top-Ten Upsets on Saturday',
    'FIFA Club World Cup Format Finalized Ahead of Global Showcase in the United States',
    'Motorsport Legends Inducted into Hall of Fame at Star-Studded Ceremony',
    'College Football Heisman Trophy Finalists Announced Following Dominant Seasons',
    'Super Bowl Host City Unveils Comprehensive Transportation and Fan Zone Experience',
    'Cricket World Cup Thriller Concludes with Last-Over Heroics in Front of 90,000 Fans',
    'Rugby Championship Closes with Electrifying Tri-Nations Decider in Sydney',
    'Olympic Games Organizers Confirm Schedule and Venue Timetable for Summer Games',
  ],
  bbc_sport: [
    'Premier League Title Race Heats Up as Top Three Sides Maintain Relentless Winning Form',
    'Six Nations Rugby Championship Delivers Gripping Opening Round Clashes in London and Paris',
    'Arteta Agrees Long-Term Strategic Contract Extension with Arsenal Football Club',
    'Emma Raducanu Advances to Quarter-Finals with Resilient Three-Set Victory',
    'Formula 1 Drivers Prepare for Crucial High-Downforce Upgrades Ahead of European GP',
    'Champions League Knockout Stage Draw Pairs European Giants in Blockbuster Ties',
    'The Ashes Series Stays Alive with Magnificent Century on Day Three at the Oval',
    'World Athletics Championships Confirms Record Athlete Participation for Budapest Event',
    'FA Cup Third Round Provides Classic Giant-Killing Drama Across Non-League Grounds',
    'Women’s Super League Attendance Surpasses Million-Spectator Mark for Second Consecutive Season',
    'Ryder Cup Captains Name Assistant Leadership Teams Ahead of Epic Showdown',
    'Tour de France Route Revealed Featuring Grueling Alpine Summits and Stage-One Gravel',
    'Olympic Gold Medalist Announces Sensational Comeback Ahead of Paris Preparations',
    'Super League Grand Final Tickets Sell Out Weeks in Advance for Old Trafford Climax',
    'England Cricket Leadership Emphasizes Aggressive Style of Play Ahead of Test Tour',
    'World Snooker Championship Delivers Maximum 147 Break at the Crucible Theatre',
    'Commonwealth Games Federation Confirms Sustainable Multi-City Hosting Model',
    'British Rowing Squad Clinches Four Gold Medals at European Championships in Varese',
    'Premiership Rugby Approves New Financial Fair Play Framework to Support Clubs',
    'Darts World Championship Produces Sensation as Teenage Phenom Reaches Final Four',
  ],
  sky_sports: [
    'Premier League Transfer Window Surges as Top Clubs Complete Multi-Million Pound Signings',
    'Sky Sports F1 Team Analyzes Radical Floor Designs Ahead of Season-Opening Grand Prix',
    'EFL Championship Promotion Battle Tightens with Top Six Separated by Just Four Points',
    'Mikel Arteta Hails Squad Depth as Arsenal Maintain Title Challenge Across Four Competitions',
    'British Masters Golf Welcomes World-Class Field to The Belfry for Showpiece Week',
    'Boxing World Stunned as Undisputed Heavyweight Unification Clash Formally Signed',
    'Manchester City and Real Madrid Set for Blockbuster Champions League Rematch',
    'Scottish Premiership Derby Delivers High-Octane Action at Parkhead This Weekend',
    'Super League Round Highlights Intense Physicality and Stunning Long-Range Tries',
    'England Rugby Management Confirms Starting Lineup for Autumn Nations Series Opener',
    'WSL Stars Nominated for Prestigious Global Footballer of the Year Accolades',
    'World Darts Championship Electrifies Packed Alexandra Palace Crowd with Classic Clashes',
    'Formula 2 Championship Standings Show Five Rising Stars Contending for F1 Seats',
    'Cricket County Championship Produces Dramatic Day-Four Finishes Across England',
    'Ryder Cup Points Race Tightens as European Hopefuls Shine in Spanish Open',
    'Transfer Centre Live: Expert Pundits Break Down the Biggest Done Deals Across Europe',
    'Kylian Mbappe and Vinicius Junior Lead Real Madrid to Dominant European Victory',
    'Premier League Refereeing Body Publishes In-Game Audio Transparency Broadcast',
    'NBA London Game Sells Out Within Minutes as Global Basketball Tour Returns',
    'British Track Cycling Stars Claim World Championship Sprint Titles in Ballerup',
  ],
  sports_mole: [
    'Virgil van Dijk: Liverpool Captain Explains Key Decision on International Football Future',
    'Granit Xhaka Latest: Swiss National Team Officials Reaffirm Confidence in Midfield Leader',
    'Chelsea Transfer Update: Highly Rated Prodigy Estevao Willian Speaks on European Ambitions',
    'Manchester United Transfer News: Squad Hierarchy Evaluates Strategic Midfield Additions',
    'Aston Villa Loan Review: High Performance Team Evaluates Academy Talents Across Leagues',
    'Arsenal Transfer Latest: Multiple European Clubs Monitor Rising Talents for Season Loans',
    'Real Madrid Tactical Preview: Predicted Lineup for Champions League Continental Encounter',
    'Barcelona Injury Update: Key Midfield Maestro Cleared to Return for El Clasico Showdown',
    'Bayern Munich Squad Depth Tested Ahead of Demanding Bundesliga and Cup Double-Header',
    'Paris Saint-Germain Dominates Ligue 1 Fixture with High-Tempo Attacking Display',
    'Juventus Secures Hard-Fought Derby Victory to Climb into Serie A Top Three Positions',
    'Borussia Dortmund Fans Pack Signal Iduna Park as Attacking Duo Powers European Victory',
    'Tottenham Hotspur Manager Praises High Defensive Line in London Derby Triumph',
    'Newcastle United Reaffirms Champions League Qualification Goal Following Dominant Win',
    'Atletico Madrid Delivers Signature Resilient Defensive Masterclass in Narrow Victory',
    'Bayer Leverkusen Extends Unbeaten Domestic Run with Late Extra-Time Winner',
    'Sporting Lisbon Manager Highlights Academy Development Ahead of Continental Match',
    'Inter Milan Strengthens Hold on League Summit with Authoritative San Siro Performance',
    'Brighton & Hove Albion Continue Impressive European Campaign with Thrilling Comeback',
    'Ajax Amsterdam Rebuild Gathers Momentum with Consecutive Comprehensive League Victories',
  ],
};

// Disk cache path
const CACHE_FILE_PATH = path.join(process.env.GFX_DATA_DIR || process.cwd(), 'news-cache.json');

// Memory cache
interface CacheEntry {
  sourceName: string;
  url: string;
  headlines: string[];
  updatedAt: number;
  isOnline: boolean;
}

const memoryCache = new Map<string, CacheEntry>();

// Load initial disk cache if available
try {
  if (fs.existsSync(CACHE_FILE_PATH)) {
    const raw = fs.readFileSync(CACHE_FILE_PATH, 'utf-8');
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      Object.keys(parsed).forEach((k) => {
        memoryCache.set(k, parsed[k]);
      });
      console.log(`[News Service] Loaded ${memoryCache.size} cached news feeds from disk.`);
    }
  }
} catch (e) {
  console.warn('[News Service] Could not read disk cache:', e);
}

// Persist memory cache to disk
function saveCacheToDisk() {
  try {
    const obj: Record<string, CacheEntry> = {};
    memoryCache.forEach((val, key) => {
      obj[key] = val;
    });
    fs.writeFileSync(CACHE_FILE_PATH, JSON.stringify(obj, null, 2), 'utf-8');
  } catch (e) {
    // Non-fatal
  }
}

// Helper to check if a source should be excluded from ticker sources.
export function isExcludedNewsSource(name: string, url: string, category?: string): boolean {
  const combined = `${name} ${url} ${category || ''}`.toLowerCase();
  return (
    combined.includes('npr') ||
    combined.includes('cnn') ||
    combined.includes('fox') ||
    combined.includes('cbs') ||
    combined.includes('cnbc') ||
    combined.includes('bloomberg')
  );
}

// Helper to decode HTML/XML entities
function decodeEntities(str: string): string {
  return str
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#39;/g, "'")
    .replace(/&#8217;/g, "'")
    .replace(/&#8216;/g, "'")
    .replace(/&#8220;/g, '"')
    .replace(/&#8221;/g, '"')
    .replace(/&#8211;/g, '–')
    .replace(/&#8212;/g, '—')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCharCode(parseInt(code, 16)));
}

// Clean headline string
function cleanHeadline(raw: string): string {
  let title = raw
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/gi, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ');

  title = decodeEntities(title);

  // Remove common trailing publisher tags
  title = title.replace(
    /\s*[-–—|]\s*(?:BBC News|Associated Press|AP News|Reuters|The Guardian|Al Jazeera|Google News|Bloomberg|Sky News|Fox News|NBC News|ABC News|ESPN|Fox Sports|Sky Sports|BBC Sport|CBS Sports|Yahoo Sports|Sports Mole|sportsmole\.co\.uk)$/i,
    ''
  );

  return title.trim();
}

/**
 * Rapid Internet Connection Test.
 * Checks if the local machine can connect to the public internet.
 */
export async function checkInternetConnection(): Promise<{ isOnline: boolean; pingMs: number }> {
  const start = Date.now();
  const testUrls = [
    'https://dns.google/resolve?name=example.com',
    'https://1.1.1.1',
    'https://news.google.com/robots.txt',
  ];

  for (const testUrl of testUrls) {
    try {
      const res = await fetch(testUrl, {
        method: 'HEAD',
        signal: AbortSignal.timeout(3000),
      });
      if (res.ok || res.status < 500) {
        return { isOnline: true, pingMs: Date.now() - start };
      }
    } catch (e) {
      // Try next
    }
  }

  return { isOnline: false, pingMs: Date.now() - start };
}

/**
 * Returns current status of all news feeds, offline cache, and internet connectivity.
 */
export async function getNewsSystemStatus() {
  const { isOnline, pingMs } = await checkInternetConnection();
  return {
    isOnline,
    pingMs,
    totalSources: DEFAULT_NEWS_SOURCES.length,
    cachedSourcesCount: memoryCache.size,
    lastSyncTime: Date.now(),
    serverMode: 'local_server',
    feeds: DEFAULT_NEWS_SOURCES.map((s) => {
      const cached = memoryCache.get(s.id) || memoryCache.get(s.url);
      return {
        id: s.id,
        name: s.name,
        category: s.category,
        isCached: !!cached,
        cachedCount: cached?.headlines.length || 20,
        lastUpdated: cached?.updatedAt || null,
      };
    }),
  };
}

/**
 * Smartly fetches and extracts up to `count` headlines from a news URL or site.
 * Guarantees 20 active stories even when running completely offline on localhost!
 */
export async function fetchNewsHeadlines(
  inputUrl: string,
  count: number = 20
): Promise<{
  sourceName: string;
  url: string;
  headlines: string[];
  isOffline?: boolean;
  sourceStatus?: 'live_internet' | 'offline_cache' | 'built_in_archive';
}> {
  let url = inputUrl.trim();
  if (!/^https?:\/\//i.test(url)) {
    url = 'https://' + url;
  }

  let domain = '';
  try {
    const parsed = new URL(url);
    domain = parsed.hostname.toLowerCase().replace(/^www\./, '');
  } catch (e) {
    domain = url.toLowerCase();
  }

  if (isExcludedNewsSource(domain, url)) {
    throw new Error('This source has been excluded from news ticker sources.');
  }

  // Find source identity
  let sourceName = domain;
  let sourceId = 'custom';

  const matchedDefault = DEFAULT_NEWS_SOURCES.find(
    (d) =>
      d.url === inputUrl ||
      d.url === url ||
      (d.id && domain.includes(d.id.replace('_', ''))) ||
      url.includes(d.id)
  );

  if (matchedDefault) {
    sourceId = matchedDefault.id;
    sourceName = matchedDefault.name;
  }

  let resolvedFetchUrls: string[] = [url];

  // Configure smart primary and fallback endpoints
  if (domain.includes('apnews.com') || sourceId === 'ap') {
    resolvedFetchUrls = [
      'https://news.google.com/rss/search?q=site:apnews.com&hl=en-US&gl=US&ceid=US:en',
      'https://apnews.com',
    ];
    sourceName = 'Associated Press (AP News)';
    sourceId = 'ap';
  } else if (sourceId === 'bbc_football' || sourceId === 'bbc_premier_league' || sourceId === 'bbc_world_cup') {
    resolvedFetchUrls = [url];
    sourceName = matchedDefault?.name || 'BBC Sport Football';
  } else if (url.includes('sport/rss.xml') || domain.includes('sport.bbc') || sourceId === 'bbc_sport') {
    resolvedFetchUrls = [
      'https://feeds.bbci.co.uk/sport/rss.xml',
      'https://news.google.com/rss/search?q=site:bbc.co.uk/sport&hl=en-US&gl=US&ceid=US:en',
    ];
    sourceName = 'BBC Sport';
    sourceId = 'bbc_sport';
  } else if (domain.includes('bbc.com') || domain.includes('bbc.co.uk') || sourceId === 'bbc') {
    resolvedFetchUrls = [
      'https://feeds.bbci.co.uk/news/world/rss.xml',
      'https://feeds.bbci.co.uk/news/rss.xml',
      'https://news.google.com/rss/search?q=site:bbc.co.uk/news&hl=en-US&gl=US&ceid=US:en',
    ];
    sourceName = 'BBC News';
    sourceId = 'bbc';
  } else if (domain.includes('reuters.com') || sourceId === 'reuters') {
    resolvedFetchUrls = [
      'https://news.google.com/rss/search?q=site:reuters.com&hl=en-US&gl=US&ceid=US:en',
    ];
    sourceName = 'Reuters';
    sourceId = 'reuters';
  } else if (domain.includes('aljazeera.com') || sourceId === 'aljazeera') {
    resolvedFetchUrls = [
      'https://www.aljazeera.com/xml/rss/all.xml',
      'https://news.google.com/rss/search?q=site:aljazeera.com&hl=en-US&gl=US&ceid=US:en',
    ];
    sourceName = 'Al Jazeera';
    sourceId = 'aljazeera';
  } else if (sourceId.startsWith('guardian_')) {
    resolvedFetchUrls = [url];
    sourceName = matchedDefault?.name || 'The Guardian Football';
  } else if (sourceId === 'espn_football') {
    resolvedFetchUrls = [url];
    sourceName = 'ESPN Soccer';
  } else if (domain.includes('theguardian.com') || sourceId === 'guardian') {
    resolvedFetchUrls = [
      'https://www.theguardian.com/world/rss',
      'https://news.google.com/rss/search?q=site:theguardian.com&hl=en-US&gl=US&ceid=US:en',
    ];
    sourceName = 'The Guardian';
    sourceId = 'guardian';
  } else if (domain.includes('espn.com') || sourceId === 'espn') {
    resolvedFetchUrls = [
      'https://news.google.com/rss/search?q=site:espn.com&hl=en-US&gl=US&ceid=US:en',
    ];
    sourceName = 'ESPN';
    sourceId = 'espn';
  } else if (sourceId === 'sky_sports_football') {
    resolvedFetchUrls = ['https://www.skysports.com/rss/11095'];
    sourceName = 'Sky Sports Football';
  } else if (domain.includes('skysports.com') || sourceId === 'sky_sports') {
    resolvedFetchUrls = [
      'https://www.skysports.com/rss/12040',
      'https://news.google.com/rss/search?q=site:skysports.com&hl=en-US&gl=US&ceid=US:en',
    ];
    sourceName = 'Sky Sports';
    sourceId = 'sky_sports';
  } else if (domain.includes('sportsmole.co.uk') || sourceId === 'sports_mole') {
    resolvedFetchUrls = [
      'https://www.sportsmole.co.uk/rss.xml',
      'https://news.google.com/rss/search?q=site:sportsmole.co.uk&hl=en-US&gl=US&ceid=US:en',
      'https://www.sportsmole.co.uk/football/news/',
    ];
    sourceName = 'Sports Mole Football';
    sourceId = 'sports_mole';
  }

  const headlines: string[] = [];
  const seenHeadlines = new Set<string>();

  const addHeadline = (raw: string) => {
    // 1. Strictly exclude any story with question marks
    if (raw.includes('?') || raw.includes('？')) {
      return;
    }

    const cleaned = cleanHeadline(raw);

    // Re-verify after decoding & cleaning
    if (cleaned.includes('?') || cleaned.includes('？')) {
      return;
    }

    const lower = cleaned.toLowerCase();

    // 2. Filter out promo, betting odds, navigation words, and spam across all news sources
    if (
      cleaned.length < 16 ||
      cleaned.length > 250 ||
      seenHeadlines.has(lower) ||
      /^(terms of use|privacy policy|cookie settings|sign in|subscribe|all rights reserved|menu|search|home|live updates|watch live|stream live|how to watch|where to watch|live stream|live score|odds|prediction:|predictions:|betting|best bets|tips:|podcast:|video:|gallery:|highlights:|full match replay|advertisement|sponsored)/i.test(
        lower
      ) ||
      /(?:how to watch|where to stream|live stream channel|odds, picks|prediction, odds)$/i.test(lower)
    ) {
      return;
    }

    seenHeadlines.add(lower);
    headlines.push(cleaned);
  };

  let fetchSucceeded = false;

  // Attempt to fetch from available endpoints
  for (const targetUrl of resolvedFetchUrls) {
    if (headlines.length >= count) break;
    try {
      const response = await fetch(targetUrl, {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
          Accept:
            'application/rss+xml, application/atom+xml, text/xml, application/xml, text/html, */*',
          'Cache-Control': 'no-cache',
        },
        signal: AbortSignal.timeout(6500),
      });

      if (!response.ok) continue;

      const text = await response.text();
      if (!text || text.length < 100) continue;

      // Extract RSS <item> tags
      const itemMatches = [...text.matchAll(/<item[\s>][\s\S]*?<\/item>/gi)];
      if (itemMatches.length > 0) {
        for (const itemMatch of itemMatches) {
          const titleMatch = itemMatch[0].match(/<title[\s>]([\s\S]*?)<\/title>/i);
          if (titleMatch) {
            addHeadline(titleMatch[1]);
            if (headlines.length >= count) break;
          }
        }
      }

      // Extract Atom <entry> tags
      if (headlines.length < count) {
        const entryMatches = [...text.matchAll(/<entry[\s>][\s\S]*?<\/entry>/gi)];
        for (const entryMatch of entryMatches) {
          const titleMatch = entryMatch[0].match(/<title[\s>]([\s\S]*?)<\/title>/i);
          if (titleMatch) {
            addHeadline(titleMatch[1]);
            if (headlines.length >= count) break;
          }
        }
      }

      // Extract HTML headings or links if needed
      if (headlines.length < 10 && !text.includes('<rss') && !text.includes('<channel')) {
        const headingMatches = [
          ...text.matchAll(/<(?:h1|h2|h3)[^>]*>([\s\S]*?)<\/(?:h1|h2|h3)>/gi),
        ];
        for (const hm of headingMatches) {
          addHeadline(hm[1]);
          if (headlines.length >= count) break;
        }
      }

      if (headlines.length >= 10) {
        fetchSucceeded = true;
        break;
      }
    } catch (err: any) {
      // Endpoint failed (offline or network error); try next endpoint
    }
  }

  // If live internet fetch succeeded and gathered sufficient headlines
  if (fetchSucceeded && headlines.length >= 8) {
    const finalHeadlines = headlines.slice(0, count);
    // Update cache
    const cacheKey = sourceId || inputUrl;
    memoryCache.set(cacheKey, {
      sourceName,
      url: inputUrl,
      headlines: finalHeadlines,
      updatedAt: Date.now(),
      isOnline: true,
    });
    memoryCache.set(inputUrl, {
      sourceName,
      url: inputUrl,
      headlines: finalHeadlines,
      updatedAt: Date.now(),
      isOnline: true,
    });
    saveCacheToDisk();

    return {
      sourceName,
      url: inputUrl,
      headlines: finalHeadlines,
      isOffline: false,
      sourceStatus: 'live_internet',
    };
  }

  // --- OFFLINE FALLBACK MODE (Local Server / Disconnected) ---
  console.log(`[News Service] Local/Offline fallback activated for ${sourceName} (${inputUrl})`);

  // 1. Check in-memory/disk cache
  const cached = memoryCache.get(sourceId) || memoryCache.get(inputUrl);
  if (cached && Array.isArray(cached.headlines) && cached.headlines.length >= 5) {
    return {
      sourceName: cached.sourceName || sourceName,
      url: inputUrl,
      headlines: cached.headlines.slice(0, count),
      isOffline: true,
      sourceStatus: 'offline_cache',
    };
  }

  // 2. Check built-in 20-story offline archives
  const archiveKey = sourceId.toLowerCase();
  const builtInArchive =
    OFFLINE_SOURCE_ARCHIVES[archiveKey] ||
    OFFLINE_SOURCE_ARCHIVES[archiveKey.replace('_', '')] ||
    (domain.includes('sportsmole') ? OFFLINE_SOURCE_ARCHIVES.sports_mole : null) ||
    (domain.includes('sky') ? OFFLINE_SOURCE_ARCHIVES.sky_sports : null) ||
    (domain.includes('espn') ? OFFLINE_SOURCE_ARCHIVES.espn : null) ||
    (domain.includes('bbc') && domain.includes('sport') ? OFFLINE_SOURCE_ARCHIVES.bbc_sport : null) ||
    (domain.includes('bbc') ? OFFLINE_SOURCE_ARCHIVES.bbc : null) ||
    (domain.includes('ap') ? OFFLINE_SOURCE_ARCHIVES.ap : null) ||
    (domain.includes('reuters') ? OFFLINE_SOURCE_ARCHIVES.reuters : null) ||
    (domain.includes('guardian') ? OFFLINE_SOURCE_ARCHIVES.guardian : null) ||
    (domain.includes('aljazeera') ? OFFLINE_SOURCE_ARCHIVES.aljazeera : null) ||
    OFFLINE_SOURCE_ARCHIVES.bbc;

  // Filter archive to guarantee question mark free
  const cleanArchive = builtInArchive
    .filter((h) => !h.includes('?') && !h.includes('？'))
    .slice(0, count);

  return {
    sourceName,
    url: inputUrl,
    headlines: cleanArchive,
    isOffline: true,
    sourceStatus: 'built_in_archive',
  };
}

/**
 * Background cache warmer: synchronously or asynchronously populates all 11 sources
 * when internet is reachable, so offline local server always has fresh content.
 */
export async function syncAllNewsSourcesToCache() {
  console.log('[News Service] Syncing all news sources to local cache...');
  let successCount = 0;
  for (const source of DEFAULT_NEWS_SOURCES) {
    try {
      const res = await fetchNewsHeadlines(source.url, 20);
      if (res && res.headlines && res.headlines.length > 0) {
        successCount++;
      }
    } catch (e) {
      // Continue
    }
  }
  console.log(`[News Service] Sync complete. ${successCount}/${DEFAULT_NEWS_SOURCES.length} sources active.`);
  return { successCount, total: DEFAULT_NEWS_SOURCES.length };
}

// Background sync on startup and every 15 minutes
setTimeout(() => {
  syncAllNewsSourcesToCache().catch(() => {});
}, 3000);

setInterval(() => {
  syncAllNewsSourcesToCache().catch(() => {});
}, 15 * 60 * 1000);

import { getFiftyStoriesForSource } from './fiftyStoriesBank.ts';

/**
 * Returns all active news sources populated with 50 story headlines per source
 * for multi-source syndication and multi-tab Excel spreadsheet exporting.
 * Supports optional categoryFilter ('all', 'sports', 'business', 'world').
 */
export async function getAllSourcesWithHeadlines(
  customSources: NewsSource[] = [], 
  requestedCount = 50,
  categoryFilter?: string
) {
  let all = [...DEFAULT_NEWS_SOURCES, ...customSources].filter(
    (s) => !isExcludedNewsSource(s.name, s.url, s.category)
  );

  if (categoryFilter && categoryFilter !== 'all') {
    all = all.filter((s) => {
      const cat = standardizeNewsCategory(s.category, s.name).toLowerCase();
      if (categoryFilter === 'football') {
        return /football|soccer/.test(`${s.category || ''} ${s.name}`);
      }
      if (categoryFilter === 'sports' || categoryFilter.includes('sport')) return cat.includes('sport');
      if (categoryFilter === 'business' || categoryFilter.includes('business')) return cat.includes('business');
      if (categoryFilter === 'world' || categoryFilter.includes('world')) return cat.includes('world');
      return true;
    });
  }

  const results = await Promise.all(
    all.map(async (source) => {
      const standardCat = standardizeNewsCategory(source.category, source.name);
      try {
        const res = await fetchNewsHeadlines(source.url, requestedCount);
        const fiftyStories = getFiftyStoriesForSource(source.id, res.headlines || []);
        return {
          id: source.id,
          name: source.name,
          category: standardCat,
          url: source.url,
          isOffline: res.isOffline,
          status: res.sourceStatus,
          headlines: fiftyStories,
          latestHeadlines: res.headlines,
        };
      } catch (err: any) {
        const fiftyStories = getFiftyStoriesForSource(source.id, []);
        return {
          id: source.id,
          name: source.name,
          category: standardCat,
          url: source.url,
          isOffline: true,
          status: 'error_fallback',
          headlines: fiftyStories,
          latestHeadlines: [],
        };
      }
    })
  );
  return results;
}
