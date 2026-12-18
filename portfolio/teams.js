// Live records for the Sports cards. ESPN's standings and rankings feeds allow other sites; its team pages stopped (Dec 2026).
const ESPN = 'https://site.api.espn.com/apis';
const STANDINGS = {
  mavericks: ['6', `${ESPN}/v2/sports/basketball/nba/standings`],
  'duke-football': ['150', `${ESPN}/v2/sports/football/college-football/standings`],
  'duke-basketball': ['150', `${ESPN}/v2/sports/basketball/mens-college-basketball/standings`]
};
const RANKINGS = {
  'duke-football': `${ESPN}/site/v2/sports/football/college-football/rankings`,
  'duke-basketball': `${ESPN}/site/v2/sports/basketball/mens-college-basketball/rankings`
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

function ordinal(value) {
  const remainder = value % 100;
  if (remainder >= 11 && remainder <= 13) return `${value}th`;
  return `${value}${['th', 'st', 'nd', 'rd'][Math.min(value % 10, 4)] || 'th'}`;
}

const entries = (group) => [...(group.standings?.entries ?? []), ...(group.children ?? []).flatMap(entries)];

async function refreshRecord(name, [id, url]) {
  const stats = entries(await fetchJson(url)).find((entry) => entry.team?.id === id)?.stats ?? [];
  const record = stats.find((stat) => stat.name === 'overall')?.displayValue;
  if (!/^\d+-\d+(?:-\d+)?$/.test(record ?? '')) throw new Error('Overall record unavailable');
  updateText(`[data-record="${name}"]`, record.replaceAll('-', '–'));
  const seed = stats.find((stat) => stat.name === 'playoffSeed')?.value;
  if (Number.isInteger(seed) && seed >= 1 && seed <= 15) updateText(`[data-seed="${name}"]`, `${ordinal(seed)} in West`);
}

async function refreshApRank(name, url) {
  const data = await fetchJson(url);
  const ranks = data.rankings?.find((ranking) => ranking.name === 'AP Top 25')?.ranks;
  if (!Array.isArray(ranks) || ranks.length < 25 ||
      !ranks.every((row) => row.team?.id && Number.isInteger(row.current) && row.current > 0)) {
    throw new Error('Complete AP poll unavailable');
  }
  const rank = ranks.find((row) => String(row.team.id) === '150' && row.current <= 25)?.current;
  updateText(`[data-ap-rank="${name}"]`, rank ? `AP No. ${rank}` : 'AP NR');
}

// On any failure the saved text in the page stays.
Object.entries(STANDINGS).forEach(([name, source]) => refreshRecord(name, source).catch(() => {}));
Object.entries(RANKINGS).forEach(([name, url]) => refreshApRank(name, url).catch(() => {}));
