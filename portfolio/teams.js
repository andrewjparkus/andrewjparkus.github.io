const TEAM_ENDPOINTS = {
  mavericks: 'https://site.api.espn.com/apis/site/v2/sports/basketball/nba/teams/dal',
  'duke-football': 'https://site.api.espn.com/apis/site/v2/sports/football/college-football/teams/150',
  'duke-basketball': 'https://site.api.espn.com/apis/site/v2/sports/basketball/mens-college-basketball/teams/150'
};

const RANKING_ENDPOINTS = {
  mavericks: 'https://site.api.espn.com/apis/v2/sports/basketball/nba/standings?region=us&lang=en&contentorigin=espn',
  'duke-football': 'https://site.api.espn.com/apis/site/v2/sports/football/college-football/rankings',
  'duke-basketball': 'https://site.api.espn.com/apis/site/v2/sports/basketball/mens-college-basketball/rankings'
};

async function fetchJson(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`ESPN returned ${response.status}`);
  return response.json();
}

function updateText(selector, value) {
  const element = document.querySelector(selector);
  if (element && value) element.textContent = value;
}

function totalRecord(data) {
  return data.team?.record?.items?.find((item) => item.type === 'total')?.summary;
}

async function refreshRecord(name, url) {
  const data = await fetchJson(url);
  const record = totalRecord(data);
  if (typeof record !== 'string' || !/^\d+-\d+(?:-\d+)?$/.test(record)) throw new Error('Overall record unavailable');
  updateText(`[data-record="${name}"]`, record.replaceAll('-', '–'));
}

function ordinal(value) {
  const remainder = value % 100;
  if (remainder >= 11 && remainder <= 13) return `${value}th`;
  return `${value}${['th', 'st', 'nd', 'rd'][Math.min(value % 10, 4)] || 'th'}`;
}

async function refreshMavericksSeed() {
  const data = await fetchJson(RANKING_ENDPOINTS.mavericks);
  const west = data.children?.find((conference) => conference.name === 'Western Conference');
  const entry = west?.standings?.entries?.find((item) => item.team?.abbreviation === 'DAL');
  const seed = entry?.stats?.find((stat) => stat.name === 'playoffSeed')?.value;
  if (!Number.isInteger(seed) || seed < 1 || seed > west.standings.entries.length) throw new Error('Western Conference seed unavailable');
  updateText('[data-seed="mavericks"]', `${ordinal(seed)} in West`);
}

async function refreshApRank(name) {
  const data = await fetchJson(RANKING_ENDPOINTS[name]);
  const poll = data.rankings?.find((ranking) => ranking.name === 'AP Top 25');
  const ranks = poll?.ranks;
  if (!Array.isArray(ranks) || ranks.length < 25 ||
      !ranks.every((row) => row.team?.id && Number.isInteger(row.current) && row.current > 0)) {
    throw new Error('Complete AP poll unavailable');
  }
  const rank = ranks.find((row) => String(row.team.id) === '150' && row.current <= 25)?.current;
  updateText(`[data-ap-rank="${name}"]`, Number.isInteger(rank) ? `AP No. ${rank}` : 'AP NR');
}

Object.entries(TEAM_ENDPOINTS).forEach(([name, url]) => {
  refreshRecord(name, url).catch(() => {});
});

refreshMavericksSeed().catch(() => {});
refreshApRank('duke-football').catch(() => {});
refreshApRank('duke-basketball').catch(() => {});
