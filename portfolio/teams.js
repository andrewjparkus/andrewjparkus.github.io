const RECORD_ENDPOINTS = {
  mavericks: 'https://site.api.espn.com/apis/site/v2/sports/basketball/nba/teams/6/schedule',
  'duke-football': 'https://site.api.espn.com/apis/site/v2/sports/football/college-football/teams/150/schedule',
  'duke-basketball': 'https://site.api.espn.com/apis/site/v2/sports/basketball/mens-college-basketball/teams/150/schedule'
};

function totalRecord(data) {
  return data.team?.recordSummary;
}

async function refreshRecords() {
  const records = await Promise.all(Object.entries(RECORD_ENDPOINTS).map(async ([name, url]) => {
    const response = await fetch(url);
    if (!response.ok) throw new Error('Record unavailable');
    const record = totalRecord(await response.json());
    if (!record || !/^\d+-\d+(?:-\d+)?$/.test(record)) throw new Error('Missing overall record');
    return [name, record.replaceAll('-', '–')];
  }));

  // The single date beneath the three records applies to the whole set.
  for (const [name, record] of records) {
    document.querySelector(`[data-record="${name}"]`).textContent = record;
  }
  const checked = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium' }).format(new Date());
  document.getElementById('records-note').textContent = `Overall records · ESPN · Checked ${checked}`;
}

refreshRecords().catch(() => {});
