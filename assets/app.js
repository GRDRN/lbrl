/* LBRL league hub. Reads the league Google Sheet live (gviz CSV) and falls back to data/fallback.json. */
(function () {
  const L = window.LEAGUE, SER = window.SERIES, TM = window.TEAMS || {};
  const $app = document.getElementById('app');
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const sheetIdOf = s => { const m = String(s || '').match(/\/d\/([a-zA-Z0-9_-]{20,})/); return m ? m[1] : String(s || '').trim(); };
  const num = v => { const s = String(v ?? '').replace(/[,%]/g, '').trim(); return s === '' || isNaN(+s) ? null : +s; };
  const bool = v => /^(true|yes|1|x)$/i.test(String(v ?? '').trim());
  const ser = k => SER.find(s => s.key === k || s.slug === k) || null;
  const sc = k => (ser(k) || {}).color || '#888';
  const ordinal = n => n + (['th', 'st', 'nd', 'rd'][((n % 100) - 20) % 10] || ['th', 'st', 'nd', 'rd'][n % 100] || 'th');
  const slug = s => String(s || '').toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

  let D = null, SOURCE = 'live', ARTICLES = [], HISTORY = null, ARCH = null, LAST_SYNC = null, BIOS = null, CARS = {}, ROOKIES = null, S3 = null, DRAFT = null, NUMS = [], COTW = null, S3S = null, PAST = [];
  // Season switch (Home + Schedule). Season 3 is the default; the choice is remembered on this device.
  let SZN = (() => { try { return localStorage.getItem('lbrlSzn') || '3'; } catch (e) { return '3'; } })();
  window.lbrlSzn = v => { SZN = v; try { localStorage.setItem('lbrlSzn', v); } catch (e) {} route(true); };

  /* ---------- data ---------- */
  function parseCSV(txt) {
    const rows = []; let row = [], f = '', q = false;
    for (let i = 0; i < txt.length; i++) {
      const c = txt[i];
      if (q) { if (c === '"') { if (txt[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
      else if (c === '"') q = true;
      else if (c === ',') { row.push(f); f = ''; }
      else if (c === '\n' || c === '\r') { if (c === '\r' && txt[i + 1] === '\n') i++; row.push(f); rows.push(row); row = []; f = ''; }
      else f += c;
    }
    if (f || row.length) { row.push(f); rows.push(row); }
    return rows;
  }
  // rows (first row = headers) -> objects keyed by header text
  function objects(rows) {
    if (!rows.length) return [];
    const h = rows[0].map(x => String(x).trim());
    return rows.slice(1).map(r => { const o = {}; h.forEach((k, i) => { if (k) o[k] = String(r[i] ?? '').trim(); }); return o; });
  }
  const gv = (id, gid) => `https://docs.google.com/spreadsheets/d/${id}/gviz/tq?tqx=out:csv&headers=1&gid=${gid}&_=${Date.now()}`;
  async function fetchTab(id, gid) {
    const t = await fetch(gv(id, gid), { cache: 'no-store' }).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); });
    if (/<html/i.test(t.slice(0, 300))) throw new Error('sheet not shared');
    return parseCSV(t);
  }
  function shape(raw) {
    const R = objects(raw.rosters).filter(o => o.Driver && ser(o.Series)).map(o => ({
      series: ser(o.Series).key, driver: o.Driver, car: String(o['Car #'] || '').replace(/^#/, ''), make: o.Make, team: o.Team,
      starts: num(o.Starts) || 0, wins: num(o.Wins) || 0, top5: num(o['Top 5']) || 0, top10: num(o['Top 10']) || 0,
      poles: num(o.Poles) || 0, fl: num(o['Fastest Laps']) || 0, dnf: num(o.DNFs) || 0, avg: num(o['Avg Finish']),
      pts: num(o['Season Pts']) || 0, prank: num(o['Points Rank']), chase: bool(o['Chase Status']), seed: num(o['Chase Seed Used']),
      chasePts: num(o['Chase Pts']), pos: num(o.Pos), rating: num(o.Rating), stars: num(o.Stars), behind: num(o['Behind Leader']), stageWinsS: num(o['Stage Wins']), gainedS: num(o['Positions Gained']), bestS: num(o['Best Charge'])
    }));
    const RES = objects(raw.results).filter(o => o['Race ID'] && o.Driver).map(o => ({
      race: o['Race ID'], driver: o.Driver, finish: num(o.Finish), s1: num(o['Stage 1']), s2: num(o['Stage 2']),
      pole: bool(o.Pole), fl: bool(o['Fastest Lap']), dnf: bool(o.DNF), series: (ser(o.Series) || {}).key || o.Series,
      week: num(o.Week), phase: o.Phase, finPts: num(o['Finish Pts']) || 0, stgPts: num(o['Stage Pts']) || 0,
      bonus: num(o['Bonus Pts']) || 0, total: num(o['Total Pts']) || 0, notes: o.Notes || '',
      start: num(o.Start ?? o['Start Pos'] ?? o['Starting Position'] ?? o.Started),
      qual: num(o['Qual Lap']), hc: bool(o['Hard Charger']), hcCol: 'Hard Charger' in o
    }));
    const SCH = objects(raw.schedule).filter(o => o['Race ID'] && ser(o.Series)).map(o => ({
      race: o['Race ID'], series: ser(o.Series).key, week: num(o.Week), phase: o.Phase, track: o.Track, date: o.Date,
      done: /done/i.test(o.Status), notes: o.Notes, winner: o.Winner, pole: o.Pole, fl: o['Fastest Lap']
    })).sort((a, b) => a.week - b.week);
    const TMS = objects(raw.teams).filter(o => o.Team).map(o => ({
      team: o.Team, bySeries: Object.fromEntries(SER.map(s => [s.key, num(o[s.key]) || 0])), total: num(o.Total) || 0, rank: num(o.Rank), drivers: num(o.Drivers)
    })).sort((a, b) => (a.rank || 99) - (b.rank || 99) || b.total - a.total);
    R.forEach(r => {
      const mine = RES.filter(x => x.series === r.series && x.driver === r.driver);
      r.stageWins = r.stageWinsS != null ? r.stageWinsS : mine.reduce((a, x) => a + (x.s1 === 1) + (x.s2 === 1), 0);
      const g = mine.filter(x => x.start && x.finish);
      r.gained = r.gainedS != null ? r.gainedS : g.reduce((a, x) => a + (x.start - x.finish), 0);
      r.gainRaces = g.length;
      r.best = r.bestS != null ? r.bestS : (g.length ? Math.max(...g.map(x => x.start - x.finish)) : null);
      const st = mine.filter(x => x.start);
      r.qStarts = st.length; r.avgStart = st.length ? st.reduce((a, x) => a + x.start, 0) / st.length : null;
      r.front = st.filter(x => x.start <= 2).length; r.hcWins = mine.filter(x => x.hc).length;
      const q = mine.filter(x => x.qual); r.bestQual = q.length ? Math.min(...q.map(x => x.qual)) : null;
    });
    return { R, RES, SCH, TMS };
  }
  async function loadLive() {
    const id = sheetIdOf(L.sheet), t = L.tabs;
    const [rosters, results, schedule, teams] = await Promise.all([t.rosters, t.results, t.schedule, t.teams].map(g => fetchTab(id, g)));
    const d = shape({ rosters, results, schedule, teams });
    if (!d.R.length) throw new Error('empty');
    return d;
  }
  async function loadFallback() {
    const f = await fetch('data/fallback.json', { cache: 'no-store' }).then(r => r.json());
    SOURCE = 'backup (' + f.asOf + ')';
    return shape(f.tabs);
  }
  async function loadHistory() {
    const h = L.history || {};
    try {
      const rows = objects(await fetchTab(sheetIdOf(h.sheet || L.sheet), h.gid ?? 8));
      HISTORY = rows.map(o => {
        const g = k => { const key = Object.keys(o).find(x => x.toLowerCase() === k); return key ? o[key] : ''; };
        return { season: g('season'), series: g('series'), award: g('award'), driver: g('winner') || g('driver'), team: g('team'), notes: g('notes') };
      }).filter(x => x.award && x.driver);
    } catch (e) { HISTORY = HISTORY || []; }
    const A = L.archive;
    if (A && A.sheet) {
      const id = sheetIdOf(A.sheet);
      const [st, aw] = await Promise.all([fetchTab(id, A.standings).then(objects).catch(() => []), fetchTab(id, A.awards).then(objects).catch(() => [])]);
      ARCH = st.filter(o => o.Season && o.Series && o.Pos).map(o => ({ season: String(o.Season), series: o.Series, then: o['Series Name Then'] || o.Series, pos: num(o.Pos), shown: o['Name Shown'], driver: o.Driver || o['Name Shown'], check: o['Name Check'] || '', car: String(o['Car #'] || '').replace(/^#/, ''), make: o.Make, pts: num(o.Points), seed: num(o['Chase Seed']), wins: num(o.Wins) }));
      aw.forEach(o => { const g = k => { const key = Object.keys(o).find(x => x.toLowerCase() === k); return key ? o[key] : ''; }; if (g('award') && (g('winner') || g('driver'))) HISTORY.push({ season: g('season'), series: g('series'), award: g('award'), driver: g('winner') || g('driver'), team: g('team'), notes: g('notes') }); });
    } else ARCH = [];
  }
  async function loadDraft() {
    const g = (L.tabs || {}).draft; if (g == null) return null;
    try {
      const rows = objects(await fetchTab(sheetIdOf(L.sheet), g));
      const picks = rows.filter(o => num(o.Pick)).map(o => ({ pick: num(o.Pick), round: num(o.Round), team: o.Team, owner: o.Owner, driver: o.Driver || '', cut: /cut|released/i.test(o.Status || '') }));
      const pool = rows.map(o => o['Draft Pool']).filter(Boolean);
      return picks.length ? { picks, pool } : null;
    } catch (e) { return null; }
  }
  async function loadArticles() {
    try {
      const list = await fetch('data/articles.json?_=' + Date.now(), { cache: 'no-store' }).then(r => r.json());
      ARTICLES = (await Promise.all(list.map(async a => {
        const text = await fetch(a.file + '?v=' + (a.v || 1), { cache: 'no-store' }).then(r => r.text());
        const title = (text.match(/^# (.+)$/m) || [, a.id])[1];
        const blurb = (text.split('\n').find(l => l.trim() && !/^[#*!|-]/.test(l.trim())) || '').replace(/\*\*|__/g, '');
        return { ...a, text, title, blurb: blurb.length > 210 ? blurb.slice(0, 207).replace(/\s+\S*$/, '').replace(/[.,;:]+$/, '') + '…' : blurb };
      }))).sort((a, b) => String(b.date).localeCompare(String(a.date)) || (b.order || 0) - (a.order || 0));
    } catch (e) { ARTICLES = []; }
  }

  /* ---------- helpers ---------- */
  const teamInfo = t => TM[t] || null;
  const tlogo = (t, cls) => { const i = teamInfo(t); return i ? `<img class="tlogo ${cls || ''}" src="${i.logo}?v=1" alt="${esc(t)}" title="${esc(t)}" loading="lazy">` : `<span class="tlogo none ${cls || ''}"></span>`; };
  const chip = k => { const s = ser(k); return `<span class="chip" style="--sc:${sc(k)}">${esc(s ? s.short : k)}</span>`; };
  const stars = n => n ? `<span class="stars" title="${n} star driver">${'★'.repeat(n)}<i>${'★'.repeat(Math.max(0, 5 - n))}</i></span>` : '';
  // Driver number art (data/number-art.json): matched by driver + car number in that series, else team logo.
  const numArt = (driver, car) => { if (!driver) return null; const dn = String(driver).toLowerCase(), c = String(car ?? '').replace(/^#/, '');
    return NUMS.find(n => String(n.driver).toLowerCase() === dn && (n.any || !c || String(n.number) === c)) || null; };
  // Art for a driver's current number in any series they race (pages without a series).
  const artFor = d => { const dn = String(d || '').toLowerCase(); for (const r of D.R) if (String(r.driver).toLowerCase() === dn) { const n = numArt(d, r.car); if (n) return n; } return null; };
  const mini = d => (n => n ? `<img class="numart mini" src="${n.img}?v=${n.v || 1}" alt="#${esc(n.number)}" loading="lazy">` : '')(artFor(d));
  const badge = (row, cls) => { const n = row && numArt(row.driver, row.car); return n ? `<img class="tlogo numart ${cls || ''}" src="${n.img}?v=${n.v || 1}" alt="#${esc(n.number)}" title="#${esc(n.number)}${row.team ? ' · ' + esc(row.team) : ''}" loading="lazy">` : tlogo(row && row.team, cls); };
  const dlink = (name, sub, row) => `<a class="drv" href="#/driver/${encodeURIComponent(name)}">${row ? badge({ driver: name, ...row }) : ''}<div style="min-width:0"><div class="n">${esc(name)}</div>${sub ? `<div class="m">${sub}</div>` : ''}</div></a>`;
  const head = (eyebrow, title, sub) => `<div class=eyebrow>${eyebrow}</div><h1 class=pg>${title}</h1>${sub ? `<div class=sub>${sub}</div>` : ''}`;
  const rowsFor = k => D.R.filter(r => r.series === k).sort((a, b) => (a.pos || 999) - (b.pos || 999) || b.pts - a.pts);
  const gainOf = x => (x.start && x.finish) ? x.start - x.finish : null;
  // Hard chargers: the sheet's Hard Charger column (ties all count); fall back to computing it for older data.
  const hardChargers = id => {
    const rs = resultsOf(id);
    if (rs.some(x => x.hcCol)) return rs.filter(x => x.hc && gainOf(x) > 0);
    const g = rs.filter(x => gainOf(x) > 0), top = g.length ? Math.max(...g.map(gainOf)) : 0;
    return g.filter(x => gainOf(x) === top);
  };
  const hcText = id => hardChargers(id).map(x => `<b>${esc(x.driver)}</b> (${ordinal(x.start)} to ${ordinal(x.finish)}, ${pm(gainOf(x))})`).join(' & ');
  const fmtLap = v => v == null ? '' : v.toFixed(3);
  const fmtAvg = v => v == null ? '–' : (Math.round(v * 10) / 10).toFixed(1);
  const pm = n => n > 0 ? '+' + n : String(n);
  const shown = r => (ser(r.series).chase && r.chase && r.chasePts != null) ? r.chasePts : r.pts;
  const raceOf = id => D.SCH.find(s => s.race === id);
  const resultsOf = id => D.RES.filter(r => r.race === id);
  const fullResults = id => resultsOf(id).filter(r => r.finish != null).length >= 3;
  const lastDone = k => D.SCH.filter(s => s.series === k && s.done).slice(-1)[0];
  const nextUp = k => D.SCH.find(s => s.series === k && !s.done);
  const chaseOn = k => { const s = ser(k); const l = lastDone(k); return s.chase && l && /chase/i.test(l.phase || '') || (s.chase && D.R.some(r => r.series === k && r.chasePts != null && r.chase)); };
  const meta = r => [r.car ? '#' + r.car : '', r.make, r.team].filter(Boolean).map(esc).join(' · ');
  const allDrivers = () => [...new Set(D.R.map(r => r.driver))];

  function md(src) {
    const inline = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\*(.+?)\*/g, '<em>$1</em>')
      .replace(/\[(.+?)\]\((#\/[^)]+)\)/g, '<a href="$2" style="color:var(--blue2)">$1</a>');
    let out = '', list = false, tbl = null;
    const flushT = () => { if (!tbl) return; out += '<div class=tblwrap><table class=st>' + tbl.map((r, i) => '<tr>' + r.map((c, j) => i === 0 ? `<th${j ? '' : ' class=l'}>${inline(c)}</th>` : `<td${j ? '' : ' class=l'}>${inline(c)}</td>`).join('') + '</tr>').join('') + '</table></div>'; tbl = null; };
    src.split(/\n/).forEach(l => {
      if (/^\s*\|/.test(l)) { if (/^\s*\|[\s|:-]+\|\s*$/.test(l)) return; (tbl = tbl || []).push(l.trim().replace(/^\||\|$/g, '').split('|').map(x => x.trim())); return; }
      flushT();
      if (/^\s*[-*] /.test(l)) { if (!list) { out += '<ul>'; list = true; } out += '<li>' + inline(l.replace(/^\s*[-*] /, '')) + '</li>'; return; }
      if (list) { out += '</ul>'; list = false; }
      if (/^# /.test(l)) return; // title is rendered separately
      if (/^## /.test(l)) out += '<h2>' + inline(l.slice(3)) + '</h2>';
      else if (l.trim()) out += '<p>' + inline(l) + '</p>';
    });
    flushT();
    return out + (list ? '</ul>' : '');
  }
  const bgImg = a => `background-image:url('${esc(a.image)}')${a.imagePos ? ';background-position:' + esc(a.imagePos) : ''}`;
  const cover = (a, cls) => a && a.image
    ? `<div class="${cls}" style="${bgImg(a)}"></div>`
    : `<div class="flagcover" style="--fc:${a && a.series ? sc(a.series) + '88' : 'rgba(31,107,255,.45)'}"><img src="assets/img/lbrl-logo.png?v=1" alt=""></div>`;

  /* ---------- ticker ---------- */
  function ticker() {
    const el = document.getElementById('ticker');
    const items = [];
    SER.forEach(s => {
      const l = lastDone(s.key);
      if (l && l.winner) items.push(`<a class=tk href="#/race/${l.race}"><div class=h style="color:${s.color}">${esc(s.short)} · Wk ${l.week} winner</div><div class=v>🏁 ${esc(l.winner)}</div><div class=s>${esc(l.track)}</div></a>`);
    });
    SER.forEach(s => {
      const top = rowsFor(s.key)[0];
      if (top) items.push(`<a class=tk href="#/standings/${s.slug}"><div class=h style="color:${s.color}">${esc(s.short)} · ${chaseOn(s.key) ? 'Chase leader' : 'Points leader'}</div><div class=v>${esc(top.driver)}</div><div class=s>${shown(top)} pts</div></a>`);
    });
    el.innerHTML = items.join(''); el.hidden = !items.length;
  }

  /* Car of the Week: weekly winner of Discord #car-of-the-week (most people reacting, Mon-Sun ET), from data/cotw.json. */
  const cwDate = d => new Date(d + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  const cwName = w => w.driver ? dlink(w.driver, '') : `<b>${esc(w.discord)}</b>`;
  const cwPl = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  function cotwCard(withPast) {
    const C = COTW; if (!C) return '';
    const vote = `<a class=more href="${esc(C.channel)}" target=_blank rel=noopener><span>Post or vote in #car-of-the-week ›</span></a>`;
    const tw = C.thisWeek || {}, open = `<p class=cw-open>Voting now: week of ${cwDate(tw.week)} · ${cwPl(tw.cars || 0, 'car')} posted${tw.leader && tw.leader.length ? ' · leading: ' + tw.leader.map(l => esc(l.driver || l.discord)).join(', ') : ''}</p>`;
    const last = (C.winners || [])[0];
    if (!last) return `<div class=cotw><div class=cw-txt><p>Post your car in Discord. Most likes wins the week.</p>${open}${vote}</div></div>`;
    const w = last.winners;
    return `<div class=cotw>
      <div class=cw-imgs>${w.map(x => `<a href="${esc(x.link)}" target=_blank rel=noopener><img src="${esc(x.img)}?v=1" alt="Car of the Week" loading=lazy></a>`).join('')}</div>
      <div class=cw-txt><div class=eyebrow>Week of ${cwDate(last.week)} – ${cwDate(last.end)}${w.length > 1 ? ' · tie' : ''}</div>
        <div class=cw-win>⭐ ${w.map(cwName).join(' & ')}</div>
        <div class=cw-v>${cwPl(w[0].votes, 'like')} · ${cwPl(last.cars, 'car')} entered</div>
        ${open}${vote}
        ${withPast && C.winners.length > 1 ? `<div class=cw-past><b>Past winners</b>${C.winners.slice(1, 6).map(p => `<span>${cwDate(p.week)}: ${p.winners.map(x => esc(x.driver || x.discord)).join(' & ')} (${p.winners[0].votes})</span>`).join('')}<a href="#/cotw">All winners ›</a></div>` : ''}
      </div></div>`;
  }
  const cotwBlock = () => COTW ? `<h2 class=sec>Car of the Week <a href="#/cotw">All ›</a></h2>${cotwCard(true)}` : '';
  function cotwPage() {
    const C = COTW || { winners: [], thisWeek: {} }, tw = C.thisWeek || {}, ents = tw.entries || [];
    const tile = (x, cap) => `<a class="card cwt" href="${esc(x.link)}" target=_blank rel=noopener><img src="${esc(x.img)}?v=1" alt="" loading=lazy><div class=cwc><div class=cwn>${esc(x.driver || x.discord)}</div><div class=cwm>${cap}</div></div></a>`;
    return head('Fan vote', 'Car of the Week', 'Post your car in Discord #car-of-the-week. Everyone votes by reacting. The car with the most people reacting from Monday to Sunday wins the week and goes in the Trophy Room.') +
      cotwCard(false) +
      `<h2 class=sec>This week's cars <span class=cw-sm>week of ${cwDate(tw.week)}</span></h2>` +
      (ents.length ? `<div class=cwgrid>${ents.map(x => tile(x, cwPl(x.votes, 'like') + ' so far')).join('')}</div>` : `<p class=note>No cars posted yet this week. Be the first.</p>`) +
      `<h2 class=sec>Winners</h2>` +
      ((C.winners || []).length ? `<div class=cwgrid>${C.winners.flatMap(p => p.winners.map(x => tile(x, `⭐ Week of ${cwDate(p.week)} · ${cwPl(x.votes, 'like')}${p.winners.length > 1 ? ' · tie' : ''}`))).join('')}</div>` : '<p class=note>No winners yet.</p>') +
      `<p class=note>Each person counts once per car, whatever emoji they use; your own reaction on your own car doesn't count. A week with no votes has no winner. Updated every Monday${C.updated ? ' · last tally ' + esc(C.updated.slice(0, 10)) : ''}.</p>`;
  }

  /* ---------- pages ---------- */
  function home() {
    if (SZN === '3') return homeS3();
    const a = ARTICLES[0];
    const leaders = SER.map(s => {
      const r = rowsFor(s.key), top = r[0], two = r[1];
      if (!top) return '';
      const gap = two ? shown(top) - shown(two) : 0;
      return `<div class=lead>${badge(top, 'md')}<div style="min-width:0">${chip(s.key)}<div style="margin-top:5px">${dlink(top.driver, '')}</div></div><div class=r><div class=p>${shown(top)}</div><div class=g>${two ? (gap > 0 ? '+' + gap + ' on ' + esc(two.driver) : 'tied with ' + esc(two.driver)) : ''}</div></div></div>`;
    }).join('');
    const hero = `<section class=hero><div class=main>${cover(a, 'cover')}<div class=txt>
        <div class=eyebrow>${a ? esc(a.label || 'Feature') : 'Season 2'}</div>
        <h2>${a ? esc(a.title) : 'The Chase is on'}</h2><p>${a ? esc(a.blurb) : 'Four series. Fourteen weeks. One championship each.'}</p>
        ${a ? `<a class=more href="#/news/${a.id}"><span>Read the story ›</span></a>` : ''}</div></div>
      <div class=side><h3>Who's on top</h3>${leaders}</div></section>`;

    const wins = SER.map(s => {
      const l = lastDone(s.key); if (!l) return '';
      const wr = D.R.find(r => r.series === s.key && r.driver === l.winner);
      return `<a class=wcard style="--sc:${s.color}" href="#/race/${l.race}">${chip(s.key)} <span class=pill>${/chase/i.test(l.phase) ? 'Chase · ' : ''}Week ${l.week}</span>
        <div class=t>${esc(l.track)}</div><div class=wn><span class=tr>🏆</span>${esc(l.winner || 'Not recorded')}</div>
        <div class=ex><span>Pole <b>${esc(l.pole || '–')}</b></span><span>Fast lap <b>${esc(l.fl || '–')}</b></span></div>${hcText(l.race) ? `<div class=ex><span>🔥 Hard charger ${hcText(l.race)}</span></div>` : ''}
        ${wr && teamInfo(wr.team) ? `<img class=bg src="${teamInfo(wr.team).logo}?v=1" alt="">` : ''}</a>`;
    }).join('');

    const minis = SER.map(s => {
      const r = rowsFor(s.key).slice(0, 5), co = chaseOn(s.key);
      return `<div class=mini style="--sc:${s.color}"><div class=hd><b>${esc(s.short)}${co ? ' · Chase' : ''}</b><a href="#/standings/${s.slug}">Full ›</a></div>
        ${r.map(x => `<div class=row><span class=ps>${x.pos || ''}</span>${dlink(x.driver, meta(x), x)}<span class=pt>${shown(x)}<small>${x.behind ? '-' + x.behind : 'Leader'}</small></span></div>`).join('')}</div>`;
    }).join('');

    const max = Math.max(1, ...D.TMS.map(t => t.total));
    const battle = D.TMS.map((t, i) => {
      const inf = teamInfo(t.team) || {};
      return `<a class=bt href="#/team/${inf.slug || slug(t.team)}" style="--tc:${inf.color || '#888'}">${tlogo(t.team, 'md')}<div><div class=nm>${esc(t.team)}<span>${t.total.toLocaleString()} pts</span></div>
        <div class=bar><i style="width:${(100 * t.total / max).toFixed(1)}%"></i></div>
        <div class=segs>${SER.map(s => `<span>${esc(s.short)} <b>${t.bySeries[s.key]}</b></span>`).join('')}</div></div></a>`;
    }).join('');

    const next = SER.map(s => {
      const n = nextUp(s.key);
      if (!n) return `<div class=nx style="--sc:${s.color}">${chip(s.key)}<div class=tr>Season complete</div></div>`;
      return `<a class=nx style="--sc:${s.color}" href="#/schedule/${s.slug}">${chip(s.key)} <span class=pill${/chase/i.test(n.phase) ? ' in' : ''}>${/chase/i.test(n.phase) ? 'Chase · ' : ''}Week ${n.week}</span>
        <div class=tr>${esc(n.track)}</div><div class=w><b>${esc(n.date || s.night)}</b> · Qualifying ${esc(L.qualTime)} · Green flag <b>${esc(L.raceTime)}</b></div>${n.notes ? `<div class=w style="margin-top:4px">${esc(n.notes)}</div>` : ''}</a>`;
    }).join('');

    const more = ARTICLES.slice(1, 4);
    return seasonBar() + hero + cotwBlock() +
      `<h2 class=sec>Latest checkered flags <a href="#/schedule">Schedule ›</a></h2><div class=wins4>${wins}</div>
       <h2 class=sec>Standings <a href="#/standings">All ›</a></h2><div class=mini4>${minis}</div>
       <h2 class=sec>Team battle <a href="#/teams">Teams ›</a></h2><div class=battle>${battle}</div>
       <p class=note>Team points add up every driver's season points in all four series.</p>
       <h2 class=sec>Up next</h2><div class=next4>${next}</div>
       ${more.length ? `<h2 class=sec>More from the garage <a href="#/news">News ›</a></h2><div class=news3>${more.map(newsCard).join('')}</div>` : ''}`;
  }

  function seriesTabs(base, cur) {
    return `<div class=tabs>${SER.map(s => `<a href="#/${base}/${s.slug}" class="${s.key === cur ? 'on' : ''}" style="--sc:${s.color}">${esc(s.short)}</a>`).join('')}</div>`;
  }

  /* Rookie points: docs total (covers races up to the series' docsWeek) + points from every later race with full results. */
  function rookieTable(k) {
    const docs = (ROOKIES && ROOKIES.docs && ROOKIES.docs[k]) || [];
    if (!docs.length) return [];
    const RS = window.ROOKIE || { top: 10, drop: 1, min: 1, win: 10, top5: 5, top10: 2 };
    const names = docs.map(x => x[0]), dw = ser(k).docsWeek || 0;
    const tot = Object.fromEntries(docs.map(([d, p]) => [d, { driver: d, docs: p, added: 0, races: 0, best: null }]));
    D.SCH.filter(x => x.series === k && x.done && x.week > dw && fullResults(x.race)).forEach(x => {
      resultsOf(x.race).filter(r => r.finish && names.includes(r.driver)).sort((a, b) => a.finish - b.finish).forEach((r, i) => {
        const p = Math.max(RS.min, RS.top - RS.drop * i) + (r.finish === 1 ? RS.win : 0) + (r.finish <= 5 ? RS.top5 : 0) + (r.finish <= 10 ? RS.top10 : 0);
        const t = tot[r.driver]; t.added += p; t.races++;
      });
    });
    return Object.values(tot).map(t => ({ ...t, pts: t.docs + t.added })).sort((a, b) => b.pts - a.pts || b.docs - a.docs);
  }
  const isRookie = (k, d) => !!(ROOKIES && ROOKIES.docs && (ROOKIES.docs[k] || []).some(x => x[0] === d));
  function rookieBlock(k) {
    const list = rookieTable(k);
    if (!list.length) return '';
    const top = list[0].pts, RS = window.ROOKIE || {};
    const all = {};
    SER.forEach(s => rookieTable(s.key).forEach(t => { const a = all[t.driver] = all[t.driver] || { driver: t.driver, pts: 0, series: [] }; a.pts += t.pts; a.series.push(s.key); }));
    const league = Object.values(all).sort((a, b) => b.pts - a.pts), ltop = league[0].pts;
    const rk = (list, cols) => `<div class=tblwrap><table class=st><thead><tr><th>Pos</th><th class="l sticky">Rookie</th>${cols.h}</tr></thead><tbody>${list.map((t, i) => `<tr class="${i === 0 ? 'p1' : ''}"><td class=pos>${i + 1}</td>${cols.r(t, i)}</tr>`).join('')}</tbody></table></div>`;
    const anyRow = d => D.R.filter(r => r.driver === d).sort((a, b) => b.pts - a.pts)[0];
    return `<h2 class=sec>🔰 Rookie of the Year race</h2><div class=roty><div><h3 class=rh>${esc(ser(k).short)}</h3>${rk(list, { h: '<th>Rookie pts</th><th>Behind</th>', r: (t, i) => { const r = D.R.find(x => x.series === k && x.driver === t.driver); return `<td class="l sticky">${dlink(t.driver, r ? meta(r) : '', r)}</td><td class=pts>${t.pts}</td><td>${i ? top - t.pts : '–'}</td>`; } })}</div>
      <div><h3 class=rh>League (all series)</h3>${rk(league, { h: '<th>Rookie pts</th><th>Behind</th>', r: (t, i) => `<td class="l sticky">${dlink(t.driver, t.series.map(x => ser(x).short).join(' · '), anyRow(t.driver))}</td><td class=pts>${t.pts}</td><td>${i ? ltop - t.pts : '–'}</td>` })}</div></div>
      <p class=note>Each race the best-finishing rookie scores ${RS.top}, the next rookie ${RS.drop} less and so on (minimum ${RS.min}). Bonuses stack on the overall finish: +${RS.win} for a win, +${RS.top5} for a top 5, +${RS.top10} for a top 10. Races through Week ${ser(k).docsWeek} come from the league's rookie standings docs; every race after that is scored here automatically. League Rookie of the Year adds up a rookie's points from all four series.</p>`;
  }
  function standings(arg) {
    const s = ser(arg) || SER[SER.length - 1], rows = rowsFor(s.key), co = chaseOn(s.key);
    const lastIn = co ? rows.map(r => r.chase).lastIndexOf(true) : -1;
    const l = lastDone(s.key), n = nextUp(s.key), stg = s.key !== 'ARCA', hcOn = rows.some(r => r.gainRaces);
    const body = rows.map((r, i) => `<tr class="${i === 0 ? 'p1' : ''}${i === lastIn ? ' cut' : ''}${co && !r.chase ? ' out' : ''}">
        <td class="pos">${r.pos || ''}</td><td class="l sticky">${dlink(r.driver, meta(r), r)}</td>
        <td class=pts>${shown(r)}</td><td>${r.behind ? '-' + r.behind : '<span class="pill win">Leader</span>'}</td>
        ${co ? `<td>${r.chase ? `<span class="pill in">Seed ${r.seed || ''}</span>` : ''}</td><td>${r.pts}</td>` : ''}
        <td>${r.wins || ''}</td><td>${r.top5 || ''}</td><td>${r.top10 || ''}</td>${stg ? `<td>${r.stageWins || ''}</td>` : ''}<td>${r.poles || ''}</td><td>${r.fl || ''}</td><td>${r.starts || ''}</td><td>${fmtAvg(r.avg)}</td>${hcOn ? `<td>${r.gainRaces ? pm(r.gained) : ''}</td>` : ''}<td>${stars(r.stars)}</td></tr>`).join('');
    return head(`${esc(L.season)} · ${esc(s.name)}`, `${esc(s.short)} Standings`,
      `${co ? `<b>The Chase is on.</b> The top 15 were reset to 1,050 points (leader +4, then 2 apart) after Week 10. ` : s.chase ? 'Top 15 after Week 10 make the Chase. ' : '<b>No Chase in ARCA:</b> most points after 14 weeks takes the title. '}${l ? `Through Week ${l.week} (${esc(l.track)}).` : ''} ${n ? `Next: Week ${n.week} at ${esc(n.track)}, ${esc(s.night)} ${esc(L.raceTime)}.` : ''}`) +
      seriesTabs('standings', s.key) +
      `<div class=tblwrap><table class=st><thead><tr><th>Pos</th><th class="l sticky">Driver</th><th>${co ? 'Chase pts' : 'Points'}</th><th>Behind</th>${co ? '<th>Chase</th><th>Season pts</th>' : ''}<th>Wins</th><th>Top 5</th><th>Top 10</th>${stg ? '<th>Stage wins</th>' : ''}<th>Poles</th><th>Fast laps</th><th>Starts</th><th>Avg fin</th>${hcOn ? '<th title="Positions gained from start to finish">Pos +/-</th>' : ''}<th>Rating</th></tr></thead><tbody>${body}</tbody></table></div>
       <p class=note>Starts, average finish, top 5s, top 10s${stg ? ', stage wins' : ''} and positions gained count only races with full results in the league sheet. Most Season 2 races before the Chase only have the winner, pole and fastest lap recorded.</p>
       <div class=legend>${co ? '<span><span class=cutl></span>Chase cutoff</span>' : ''}<span>Points: 40 for a win down to 2 for 20th · +5 pole · +5 fastest lap · +2 hard charger (most spots gained)${s.key === 'ARCA' ? '' : ' · stage points 10 to 1 for the top 10 in each of 2 stages'}</span><span>Rating stars come from the sheet's LBRL Rating.</span></div>${rookieBlock(s.key)}`;
  }

  function raceRow(r) {
    const s = ser(r.series);
    return `<a class="rr${r.done ? '' : ' up'}${/chase/i.test(r.phase) ? ' chase' : ''}" href="#/race/${r.race}"><div class=wk><small>Week</small>${r.week}</div>
      <div><div class=tr>${esc(r.track)}</div><div class=who>${r.done ? `🏆 <b>${esc(r.winner || 'Winner not recorded')}</b> · Pole ${esc(r.pole || '–')} · Fast lap ${esc(r.fl || '–')}` : `${esc(r.date || s.night)} · ${esc(L.raceTime)}`}${r.notes ? ' · ' + esc(r.notes) : ''}</div></div>
      <div class=st8>${/chase/i.test(r.phase) ? '<span class="pill in">Chase</span> ' : ''}${r.done ? (fullResults(r.race) ? '<span class=pill>Full results</span>' : '<span class=pill>Final</span>') : '<span class=pill>Upcoming</span>'}</div></a>`;
  }
  /* ---------- Season 3 (schedules from Hunter, data/s3-schedule.json) ---------- */
  const s3Races = k => ((S3S && S3S.races) || []).filter(r => r.series === k).sort((a, b) => a.week - b.week);
  const dayStr = iso => new Date(iso + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  const todayIso = () => { const d = new Date(Date.now() - 5 * 3600e3); return d.toISOString().slice(0, 10); }; // US Eastern-ish: a race stays "next" through its night
  const s3Next = k => s3Races(k).find(r => r.date >= todayIso());
  const seasonBar = () => `<div class=szbar role=tablist aria-label="Season"><span class=szl>Season</span>${['2', '3'].map(v => `<button type=button class="${SZN === v ? 'on' : ''}" onclick="lbrlSzn('${v}')">Season ${v}</button>`).join('')}</div>`;
  function s3Row(r) {
    const s = ser(r.series), chase = s.chase && r.week >= 11;
    return `<div class="rr up${chase ? ' chase' : ''}"><div class=wk><small>Week</small>${r.week}</div>
      <div><div class=tr>${esc(r.track)}</div><div class=who>${r.name ? `<b>${esc(r.name)}</b> · ` : ''}${esc(dayStr(r.date))} · ${esc((S3S && S3S.time) || L.qualTime)}</div></div>
      <div class=st8>${chase ? '<span class="pill in">Chase</span> ' : ''}<span class=pill>Upcoming</span></div></div>`;
  }
  function scheduleS3(arg) {
    const s = ser(arg) || SER[0], list = s3Races(s.key);
    const night = list[0] ? new Date(list[0].date + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'long' }) : s.night;
    return seasonBar() + head(`Season 3 · ${esc(s.name)}`, 'Schedule', list.length ? `${esc(s.name)} races <b>${esc(night)} nights</b> at ${esc((S3S && S3S.time) || L.qualTime)}. Weeks 1-10 are the regular season${s.chase ? ', weeks 11-14 are the Chase' : ''}.${list.some(r => r.dateGuess) ? ' Dates are every ' + esc(night) + ' from week 1.' : ''}` : '') +
      seriesTabs('schedule', s.key) + (list.length ? `<div class=rlist>${list.map(s3Row).join('')}</div>` : `<div class=empty>The Season 3 ${esc(s.name)} schedule is coming soon.</div>`);
  }
  function homeS3() {
    const start = (S3S && S3S.start) || '2027-01-04', days = Math.round((Date.parse(start) - Date.parse(todayIso())) / 864e5);
    const live = days <= 0;
    const next = SER.map(s => {
      const n = s3Next(s.key);
      if (!n) return `<a class=nx style="--sc:${s.color}" href="#/schedule/${s.slug}">${chip(s.key)}<div class=tr>${s3Races(s.key).length ? 'Season complete' : 'Schedule coming soon'}</div></a>`;
      return `<a class=nx style="--sc:${s.color}" href="#/schedule/${s.slug}">${chip(s.key)} <span class=pill${s.chase && n.week >= 11 ? ' in' : ''}>${s.chase && n.week >= 11 ? 'Chase · ' : ''}Week ${n.week}</span>
        <div class=tr>${esc(n.track)}</div>${n.name ? `<div class=w><b>${esc(n.name)}</b></div>` : ''}<div class=w>${esc(dayStr(n.date))} · ${esc((S3S && S3S.time) || L.qualTime)}</div></a>`;
    }).join('');
    const firsts = SER.map(s => { const r = s3Races(s.key)[0]; return r ? `<div class=s3f>${chip(s.key)}<div><b>${esc(r.track)}</b><small>${esc(dayStr(r.date))}${r.name ? ' · ' + esc(r.name) : ''}</small></div></div>` : `<div class=s3f>${chip(s.key)}<div><b>Schedule coming soon</b></div></div>`; }).join('');
    const more = ARTICLES.slice(0, 3);
    return seasonBar() + `<section class="hero s3hero"><div class=main><div class=txt>
        <div class=eyebrow>Season 3</div><h2>${live ? 'Season 3 is on' : days === 1 ? 'Season 3 starts tomorrow' : `Season 3 starts in ${days} days`}</h2>
        <p>Six new teams, four series, fourteen weeks each. The green flag drops ${esc(dayStr(start))} with the Truck Series at ${esc((S3S && S3S.time) || L.qualTime)}.</p>
        <a class=more href="#/teams"><span>Meet the teams ›</span></a></div></div>
      <div class=side><h3>Week 1</h3>${firsts}</div></section>` +
      `<h2 class=sec>Up next <a href="#/schedule">Schedules ›</a></h2><div class=next4>${next}</div>
       <h2 class=sec>Season 3 teams <a href="#/power/s3-teams">Power rankings ›</a></h2>${hqCards()}
       ${more.length ? `<h2 class=sec>From the garage <a href="#/news">News ›</a></h2><div class=news3>${more.map(newsCard).join('')}</div>` : ''}
       <p class=note>Looking for Season 2 champions and final standings? Tap <b>Season 2</b> at the top.</p>`;
  }

  function schedule(arg) {
    if (SZN === '3') return scheduleS3(arg);
    const s = ser(arg) || SER[0];
    const list = D.SCH.filter(r => r.series === s.key);
    return seasonBar() + head(`${esc(L.season)} · ${esc(s.name)}`, 'Schedule & Results', `${esc(s.name)} races <b>${esc(s.night)} nights</b>. Qualifying ${esc(L.qualTime)}, green flag ${esc(L.raceTime)}. Weeks 1-10 are the regular season${s.chase ? ', weeks 11-14 are the Chase' : ''}. Tap a race for its results.`) +
      seriesTabs('schedule', s.key) + `<div class=rlist>${list.map(raceRow).join('')}</div>`;
  }

  function race(id) {
    const r = raceOf(id);
    if (!r) return head('Race', 'Not found', '<a href="#/schedule">Back to the schedule</a>');
    const s = ser(r.series), res = resultsOf(id);
    const finished = res.filter(x => x.finish != null).sort((a, b) => a.finish - b.finish);
    const rest = res.filter(x => x.finish == null);
    const row = x => D.R.find(y => y.series === r.series && y.driver === x.driver);
    const hcs = hardChargers(id);
    const badges = x => `${x.pole ? '<span class="pill pole">Pole</span> ' : ''}${x.fl ? '<span class="pill fl">Fast lap</span> ' : ''}${hcs.includes(x) ? '<span class="pill hc">🔥 Charger</span> ' : ''}`;
    let body = '';
    const hasStart = finished.some(x => x.start);
    const grid = res.filter(x => x.start).sort((a, b) => a.start - b.start);
    const poleLap = Math.min(...grid.filter(x => x.qual).map(x => x.qual));
    const hasQual = grid.some(x => x.qual);
    const qualSec = grid.length >= 3 ? `<h2 class=sec>Qualifying</h2>
      ${grid[0] ? `<div class=statrow><div class=stat><b>${esc((grid.find(x => x.pole) || grid[0]).driver)}</b><span>Pole${hasQual && isFinite(poleLap) ? ' · ' + fmtLap(poleLap) + 's' : ''}</span></div>${grid[1] ? `<div class=stat><b>${esc(grid[1].driver)}</b><span>Outside pole${grid[1].qual ? ' · ' + fmtLap(grid[1].qual) + 's' : ''}</span></div>` : ''}<div class=stat><b>${grid.length}</b><span>Cars qualified</span></div></div>` : ''}
      <div class=tblwrap><table class="st qual"><thead><tr><th>Start</th><th class="l sticky">Driver</th>${hasQual ? '<th>Lap time</th><th>Gap</th>' : ''}<th>Finish</th><th>+/-</th></tr></thead><tbody>
      ${grid.map(x => `<tr class="${x.pole ? 'p1' : ''}"><td class=pos>${x.start}</td><td class="l sticky">${dlink(x.driver, x.pole ? '<span class="pill pole">Pole</span>' : (row(x) ? meta(row(x)) : ''), row(x))}</td>${hasQual ? `<td class=pts>${x.qual ? fmtLap(x.qual) : '<span class=note>no time</span>'}</td><td>${x.qual && isFinite(poleLap) ? (x.qual === poleLap ? '–' : '+' + (x.qual - poleLap).toFixed(3)) : ''}</td>` : ''}<td>${x.finish ? ordinal(x.finish) : '–'}</td><td>${gainOf(x) != null ? pm(gainOf(x)) : ''}</td></tr>`).join('')}</tbody></table></div>
      <p class=note>Qualifying runs at ${esc(L.qualTime)}. Pole is worth +5 points.${hasQual ? ' Lap times are in seconds.' : ''}</p>` : '';
    if (finished.length >= 3) {
      body = `<div class=tblwrap><table class=st><thead><tr><th>Fin</th><th class="l sticky">Driver</th>${hasStart ? '<th>Start</th><th>+/-</th>' : ''}${s.key === 'ARCA' ? '' : '<th>Stage 1</th><th>Stage 2</th>'}<th class=l></th><th>Finish pts</th>${s.key === 'ARCA' ? '' : '<th>Stage pts</th>'}<th>Bonus</th><th>Total</th></tr></thead><tbody>
        ${finished.map((x, i) => `<tr class="${i === 0 ? 'p1' : ''}"><td class=pos>${x.finish}</td><td class="l sticky">${dlink(x.driver, row(x) ? meta(row(x)) : '', row(x))}</td>${hasStart ? `<td>${x.start || ''}</td><td>${gainOf(x) != null ? pm(gainOf(x)) : ''}</td>` : ''}
        ${s.key === 'ARCA' ? '' : `<td>${x.s1 ? ordinal(x.s1) : ''}</td><td>${x.s2 ? ordinal(x.s2) : ''}</td>`}<td class=l>${badges(x)}${x.dnf ? '<span class="pill dnf">DNF</span>' : ''}</td>
        <td>${x.finPts}</td>${s.key === 'ARCA' ? '' : `<td>${x.stgPts || ''}</td>`}<td>${x.bonus || ''}</td><td class=pts>${x.total}</td></tr>`).join('')}</tbody></table></div>
        ${hcText(id) ? `<p class=note>🔥 Hard charger (+2 pts): ${hcText(id)}</p>` : ''}
        ${rest.length ? `<p class=note><b>No finish recorded (0 pts):</b> ${rest.map(x => esc(x.driver) + (x.pole || x.fl ? ' (' + [x.pole ? 'pole' : '', x.fl ? 'fast lap' : ''].filter(Boolean).join(', ') + ')' : '')).join(', ')}.</p>` : ''}`;
    } else if (r.done) {
      body = `<div class=statrow><div class=stat><b>${esc(r.winner || '–')}</b><span>Winner</span></div><div class=stat><b>${esc(r.pole || '–')}</b><span>Pole</span></div><div class=stat><b>${esc(r.fl || '–')}</b><span>Fastest lap</span></div></div>
        <div class=empty>The full finishing order for this race hasn't been entered in the league sheet yet. Winner, pole and fastest lap come from the Season 2 docs.</div>`;
    } else {
      body = `<div class=empty>Green flag ${esc(r.date || s.night)} at ${esc(L.raceTime)} (qualifying ${esc(L.qualTime)}). Results show up here as soon as they're saved in the league sheet.</div>`;
    }
    return `<div class=racehd>${chip(s.key)}${/chase/i.test(r.phase) ? '<span class="pill in">Chase</span>' : ''}<span class=pill>Week ${r.week}</span></div>` +
      head(`${esc(s.name)} · ${r.done ? 'Final' : 'Upcoming'}`, esc(r.track), r.done && r.winner ? `🏆 <b>${esc(r.winner)}</b> takes the checkered flag.` : '') + (qualSec ? `<h2 class=sec>Results</h2>` : '') + body + qualSec +
      `<p class=note style="margin-top:18px"><a href="#/schedule/${s.slug}" style="color:var(--blue2)">‹ ${esc(s.short)} schedule</a></p>`;
  }

  function driverAgg() {
    return allDrivers().map(name => {
      const rows = D.R.filter(r => r.driver === name);
      const best = rows.slice().sort((a, b) => (b.rating || 0) - (a.rating || 0))[0];
      const teams = [...new Set(rows.map(r => r.team).filter(Boolean))];
      return { name, rows, best, teams, rating: best ? best.rating || 0 : 0, stars: best ? best.stars : 0,
        wins: rows.reduce((a, r) => a + r.wins, 0), poles: rows.reduce((a, r) => a + r.poles, 0), fl: rows.reduce((a, r) => a + r.fl, 0),
        pts: rows.reduce((a, r) => a + r.pts, 0), chases: rows.filter(r => r.chase && ser(r.series).chase).length };
    }).sort((a, b) => b.rating - a.rating || b.pts - a.pts);
  }
  function drivers() {
    const A = driverAgg();
    const pod = A.slice(0, 3).map((d, i) => `<a class=pod href="#/driver/${encodeURIComponent(d.name)}"><div class=rk>${i + 1}</div><div class=rt>${d.rating}</div>${stars(d.stars)}
      <div class=nm>${esc(d.name)}</div><div class=note style="margin:0">${chip(d.best.series)} best series · ${d.wins} win${d.wins === 1 ? '' : 's'} · ${d.poles} pole${d.poles === 1 ? '' : 's'}</div>
      <div style="margin-top:10px;display:flex;gap:6px">${d.teams.map(t => tlogo(t, 'md')).join('')}</div></a>`).join('');
    const body = A.map((d, i) => `<tr><td class=pos>${i + 1}</td><td class="l sticky">${dlink(d.name, d.teams.map(esc).join(' · ') || 'No team', { team: d.teams[0], car: (d.rows[0] || {}).car })}</td>
      <td class=pts>${d.rating}</td><td>${stars(d.stars)}</td><td class=l>${d.rows.map(r => chip(r.series)).join(' ')}</td><td>${d.wins || ''}</td><td>${d.poles || ''}</td><td>${d.fl || ''}</td><td>${d.chases || ''}</td></tr>`).join('');
    return head(`${esc(L.season)} · ${allDrivers().length} drivers`, 'Drivers', 'Ranked by <b>LBRL Rating</b> (40-99), each driver\'s best series. Tap a driver for their full profile.') +
      `<div class=podium>${pod}</div><div class=tblwrap><table class=st><thead><tr><th>#</th><th class="l sticky">Driver</th><th>Rating</th><th>Stars</th><th class=l>Series</th><th>Wins</th><th>Poles</th><th>Fast laps</th><th>Chases</th></tr></thead><tbody>${body}</tbody></table></div>
      <div class=card style="padding:16px 18px;margin-top:18px"><b style="font:800 italic 18px var(--H);text-transform:uppercase;color:#fff">How the LBRL Rating works</b>
      <p class=note>Every driver starts at 40. Up to 59 more points come from three things in each series: points scored compared with the series leader (60%), win rate (25%, full marks at a 50% win rate) and poles plus fastest laps (15%). Stars: 5★ 80-99, 4★ 70-79, 3★ 55-69, 2★ 40-54. The math lives in the league sheet, so the site always matches it.</p></div>`;
  }

  function driver(name) {
    const rows = D.R.filter(r => r.driver === name);
    if (!rows.length) return head('Driver', 'Not found', '<a href="#/drivers">Back to drivers</a>');
    const A = driverAgg(), me = A.find(d => d.name === name), rank = A.indexOf(me) + 1;
    const res = D.RES.filter(r => r.driver === name).map(r => ({ ...r, s: raceOf(r.race) })).filter(r => r.s).sort((a, b) => SER.findIndex(s => s.key === a.series) - SER.findIndex(s => s.key === b.series) || a.week - b.week);
    const cards = rows.filter(r => r.pts || r.starts || rows.length === 1).sort((a, b) => SER.findIndex(s => s.key === a.series) - SER.findIndex(s => s.key === b.series)).map(r => {
      const s = ser(r.series), co = chaseOn(r.series);
      return `<div class=scard style="--sc:${s.color}"><div class=top><div>${chip(r.series)} ${r.chase && s.chase ? `<span class="pill in">Chase seed ${r.seed || ''}</span>` : ''}${isRookie(r.series, r.driver) ? ' <span class="pill rk">🔰 Rookie</span>' : ''}<div class=note style="margin-top:6px">${meta(r) || 'No team'}</div></div>
        <div style="display:flex;align-items:center;gap:12px">${tlogo(r.team, 'md')}<div class=big>${r.pos ? ordinal(r.pos) : '–'}<small>${co && r.chase ? 'in the Chase' : 'in points'}</small></div></div></div>
        <div class=kv><span><b>${shown(r)}</b>${co && r.chase ? 'chase pts' : 'pts'}</span>${co && r.chase ? `<span><b>${r.pts}</b>season pts</span>` : ''}<span><b>${r.behind || 0}</b>behind</span><span><b>${r.wins}</b>wins</span><span><b>${r.top5}</b>top 5</span><span><b>${r.top10}</b>top 10</span>${r.series !== 'ARCA' ? `<span><b>${r.stageWins}</b>stage wins</span>` : ''}<span><b>${r.poles}</b>poles</span><span><b>${r.fl}</b>fast laps</span><span><b>${r.starts}</b>starts</span><span><b>${fmtAvg(r.avg)}</b>avg finish</span>${r.gainRaces ? `<span><b>${pm(r.gained)}</b>positions gained</span>${r.best != null ? `<span><b>${pm(r.best)}</b>best charge</span>` : ''}` : ''}${r.qStarts ? `<span><b>${fmtAvg(r.avgStart)}</b>avg start</span><span><b>${r.front}</b>front-row starts</span>` : ''}${r.bestQual ? `<span><b>${fmtLap(r.bestQual)}</b>best qual lap</span>` : ''}${r.hcWins ? `<span><b>${r.hcWins}</b>hard charger 🔥</span>` : ''}<span><b>${r.rating || '–'}</b>rating ${stars(r.stars)}</span></div></div>`;
    }).join('');
    const log = res.length ? `<div class=tblwrap><table class=st><thead><tr><th class=l>Race</th><th class=l>Track</th><th>Start</th><th>Finish</th><th class=l></th><th>Points</th></tr></thead><tbody>
      ${res.map(r => `<tr><td class=l>${chip(r.series)} <a href="#/race/${r.race}" style="color:#fff">Wk ${r.week}</a></td><td class=l>${esc(r.s.track)}</td><td>${r.start || '–'}</td><td class=pts>${r.finish ? ordinal(r.finish) : '–'}</td>
      <td class=l>${r.finish === 1 ? '<span class="pill win">Win</span> ' : ''}${r.pole ? '<span class="pill pole">Pole</span> ' : ''}${r.fl ? '<span class="pill fl">Fast lap</span> ' : ''}${r.s1 === 1 || r.s2 === 1 ? '<span class=pill>Stage win' + (r.s1 === 1 && r.s2 === 1 ? ' x2' : '') + '</span> ' : ''}${r.dnf && !r.finish ? '<span class="pill dnf">No finish</span>' : ''}</td><td>${r.total}</td></tr>`).join('')}</tbody></table></div>
      <p class=note>Only races entered in the league sheet show here. For most Season 2 races before the Chase, the docs only recorded the winner, pole and fastest lap, so the totals above also include points from those older races.</p>` : '<div class=empty>No race-by-race results entered yet.</div>';
    return `<div class=phead>${(n => n ? `<img class="tlogo numart lg" src="${n.img}?v=${n.v || 1}" alt="#${esc(n.number)}">` : '')(artFor(name))}${me.teams.map(t => tlogo(t, 'lg')).join('')}<div>` + head(`Driver · #${rank} by rating`, esc(name), '') + `</div></div>
      <div class=statrow><div class=stat><b>${me.rating}</b><span>Best rating ${stars(me.stars)}</span></div><div class=stat><b>${me.wins}</b><span>Wins</span></div><div class=stat><b>${me.poles}</b><span>Poles</span></div><div class=stat><b>${me.fl}</b><span>Fast laps</span></div><div class=stat><b>${me.pts.toLocaleString()}</b><span>Season pts (all series)</span></div></div>
      ${(t => t && (t.items.length || Object.keys(t.wins).length) ? `<h2 class=sec>Trophy case</h2><div class="card tcase">${trophyCase(t)}</div>` : '')(trophyData().find(t => t.name === name))}
      ${report(name, me, rows)}
      <h2 class=sec>By series</h2>${cards}${gallery(name)}<h2 class=sec>Race log</h2>${log}`;
  }

  function autoBio(name, me, rows) {
    const parts = rows.filter(r => r.pts > 0).map(r => { const s = ser(r.series), co = chaseOn(r.series);
      return `${r.pos ? ordinal(r.pos) : 'unranked'} in ${s.short}${co && r.chase ? ' (in the Chase)' : ''} with ${shown(r)} points`; });
    const p1 = parts.length ? `${name} is ${parts.join(', ')}.` : `${name} hasn't scored points yet this season.`;
    const p2 = me.wins ? `That's ${me.wins} win${me.wins > 1 ? 's' : ''}, ${me.poles} pole${me.poles === 1 ? '' : 's'} and ${me.fl} fastest lap${me.fl === 1 ? '' : 's'} so far.` : '';
    return [p1 + (p2 ? ' ' + p2 : '')];
  }
  function report(name, me, rows) {
    const b = BIOS && BIOS.drivers && BIOS.drivers[name];
    const paras = b && b.bio ? b.bio : autoBio(name, me, rows);
    return `<div class=cbio><div class=eyebrow>The League Report${BIOS && BIOS.updated && b ? ' · ' + esc(BIOS.updated) : ''}</div>${b && b.headline ? `<h2>${esc(b.headline)}</h2>` : ''}
      ${paras.map(x => `<p>${esc(x)}</p>`).join('')}${b && b.style ? `<div class=cstyle><b>Scouting report:</b> ${esc(b.style)}</div>` : ''}</div>`;
  }
  function gallery(name) {
    const list = CARS[name] || [];
    if (!list.length) return '';
    return `<h2 class=sec>The ride</h2><div class=cars>${list.map((c, i) => `<a href="${esc(c.file)}" target=_blank class="car${i === 0 ? ' big' : ''}"><img src="${esc(c.file)}" alt="${esc(name + ': ' + c.label)}" loading=lazy><span>${esc(c.label)}</span></a>`).join('')}</div>
      <p class=note>Car art from the LBRL Discord. Throwback Week schemes were one-off tributes.</p>`;
  }

  function teams() {
    const cards = D.TMS.map(t => { const inf = teamInfo(t.team) || {};
      return `<a class=tcard style="--tc:${inf.color || '#888'}" href="#/team/${inf.slug || slug(t.team)}"><div class=rk>${t.rank || ''}</div>${tlogo(t.team, 'lg')}
      <div class=tot>${t.total.toLocaleString()}</div><div class=lb>Team points</div>
      <div class=sp>${SER.map(s => `<div><small>${esc(s.short)}</small>${t.bySeries[s.key]}</div>`).join('')}</div></a>`; }).join('');
    const lead = D.TMS[0], two = D.TMS[1], T = (S3 && S3.teams) || [];
    const old = `<h2 class=sec>${esc(L.season)} team championship</h2><p class=note style="margin-top:-6px">${lead && two ? `<b>${esc(lead.team)}</b> leads <b>${esc(two.team)}</b> by ${(lead.total - two.total).toLocaleString()} points. ` : ''}Team points add up every team driver's season points in all four series.</p><div class=teams3>${cards}</div>`;
    if (!T.length) return head(`${esc(L.season)} · Team Championship`, 'Teams', '') + old;
    return head('Season 3 · Team HQ', 'Teams', `Six teams and their drafted drivers. Tap a team for its roster and report card. Team stats count only what drivers do for the team, starting with Season 3 on <b>${S3_START_TXT}</b>.`) +
      hqCards() + draftBoard(T) + old;
  }
  function draftBoard(T) {
    if (!DRAFT) return '';
    const P = DRAFT.picks, made = P.filter(p => p.driver), next = P.find(p => !p.driver);
    const logo = n => { const t = T.find(x => x.team === n); return t ? `<img class=dblogo src="${t.logo}?v=1" alt="">` : ''; };
    const dname = d => mini(d) + (allDrivers().includes(d) ? `<a href="#/driver/${encodeURIComponent(d)}">${esc(d)}</a>` : esc(d));
    const order = [...new Set(P.filter(p => p.round === 1).sort((a, b) => a.pick - b.pick).map(p => p.team))];
    const cols = order.map((tm, i) => `<div class=dbcol><div class=dbhd>${logo(tm)}<div><div class=dbn>${i + 1}. ${esc(tm)}</div><div class=s3m>${esc((P.find(p => p.team === tm) || {}).owner || '')}</div></div></div>
      ${P.filter(p => p.team === tm).map(p => `<div class="dbpk${p.driver ? '' : ' open'}${next && next.pick === p.pick ? ' now' : ''}"><span class=dbno>#${p.pick}</span>${p.driver ? (p.cut ? `<s>${dname(p.driver)}</s> <em class=dbcut>Cut</em>` : dname(p.driver)) : (next && next.pick === p.pick ? 'On the clock' : '—')}</div>`).join('')}</div>`).join('');
    const taken = new Set(made.filter(p => !p.cut).map(p => p.driver.toLowerCase()));
    const left = DRAFT.pool.filter(d => !taken.has(d.toLowerCase()));
    const status = next ? `<b>${made.length}</b> of ${P.length} picks made · On the clock: <b>Pick ${next.pick}, ${esc(next.team)}</b>` : `Draft complete! ${left.length ? 'Undrafted and cut drivers are Free Agents.' : ''}`;
    return `<h2 class=sec>Season 3 Draft Board</h2><p class=note style="margin-top:-6px">Snake draft, ${Math.max(...P.map(p => p.round))} rounds. ${status}</p>
      <div class=dbgrid>${cols}</div>${left.length ? `<h3 class=dbsub>${next ? 'Still available' : 'Free Agents'} (${left.length})</h3><div class=dbpool>${left.map(d => `<span>${dname(d)}</span>`).join('')}</div>` : ''}`;
  }
  function team(sl) {
    const name = Object.keys(TM).find(k => TM[k].slug === sl) || D.TMS.map(t => t.team).find(t => slug(t) === sl);
    const t = D.TMS.find(x => x.team === name);
    if (!t) return head('Team', 'Not found', '<a href="#/teams">Back to teams</a>');
    const inf = teamInfo(name) || {};
    const blocks = SER.map(s => {
      const rows = rowsFor(s.key).filter(r => r.team === name);
      if (!rows.length) return '';
      return `<div class=mini style="--sc:${s.color};margin-bottom:14px"><div class=hd><b>${esc(s.short)}</b><span class=note style="margin:0">${t.bySeries[s.key]} pts</span></div>
        ${rows.map(x => `<div class=row><span class=ps>${x.pos || ''}</span>${dlink(x.driver, meta(x))}<span class=pt>${x.pts}<small>${x.wins ? x.wins + ' win' + (x.wins > 1 ? 's' : '') : 'season pts'}</small></span></div>`).join('')}</div>`;
    }).join('');
    return `<div class=phead>${tlogo(name, 'lg')}<div>` + head(`Team · ${t.rank ? ordinal(t.rank) + ' place' : ''}`, esc(name), '') + `</div></div>
      <div class=statrow><div class=stat><b>${t.total.toLocaleString()}</b><span>Team points</span></div>${SER.map(s => `<div class=stat style="border-top:3px solid ${s.color}"><b>${t.bySeries[s.key]}</b><span>${esc(s.short)}</span></div>`).join('')}</div>
      <h2 class=sec>Roster</h2><div class=mini4>${blocks}</div>`;
  }

  function newsCard(a) {
    return `<a class=nc href="#/news/${a.id}"><div class=im ${a.image ? `style="${bgImg(a)}"` : ''}>${a.image ? '' : cover(a)}</div>
      <div class=bd>${a.series ? chip(a.series) : `<span class=chip style="--sc:var(--blue)">${esc(a.label || 'News')}</span>`}<h3>${esc(a.title)}</h3><p>${esc(a.blurb)}</p><div class=dt>${esc(a.dateLabel || a.date)}</div></div></a>`;
  }
  function news(id) {
    if (id) {
      const a = ARTICLES.find(x => x.id === id);
      if (!a) return head('News', 'Story not found', '<a href="#/news">All stories</a>');
      return `<article class=art><div class=eyebrow>${esc(a.label || 'News')}</div><h1>${esc(a.title)}</h1><div class=meta>${esc(a.dateLabel || a.date)} · LBRL Media</div>
        ${a.fullImage ? `<img class=cvfull src="${esc(a.fullImage)}" alt="">` : `<div class=cv ${a.image ? `style="${bgImg(a)}"` : ''}>${a.image ? '' : cover(a)}</div>`}${md(a.text)}
        <p class=note><a href="#/news" style="color:var(--blue2)">‹ All stories</a></p></article>`;
    }
    return head(esc(L.season), 'News', 'Race reports, Chase stories and everything else from the LBRL garage.') +
      (ARTICLES.length ? `<div class=news3>${ARTICLES.map(newsCard).join('')}</div>` : '<div class=empty>No stories yet.</div>');
  }

  /* Week-by-week standings. Totals for a week are known when every race up to it has full results,
     or the week is on/after the docs week (then we work back from today's totals). */
  function progression(k) {
    const s = ser(k), rows = D.R.filter(r => r.series === k);
    const res = D.RES.filter(x => x.series === k && x.week);
    const weeks = D.SCH.filter(x => x.series === k && x.done).map(x => x.week);
    // A week counts as fully recorded when its race has at least half the series' biggest recorded field.
    const nFin = id => resultsOf(id).filter(r => r.finish != null).length;
    const doneR = D.SCH.filter(x => x.series === k && x.done), maxF = Math.max(0, ...doneR.map(x => nFin(x.race)));
    const full = new Set(doneR.filter(x => nFin(x.race) >= Math.max(5, maxF / 2)).map(x => x.week));
    const docsWeek = s.docsWeek || 0;
    const chaseStart = Math.min(...D.SCH.filter(x => x.series === k && /chase/i.test(x.phase || '')).map(x => x.week));
    const known = weeks.filter(w => w >= docsWeek || weeks.filter(v => v <= w).every(v => full.has(v)));
    const sumR = (d, f) => res.filter(x => x.driver === d && f(x)).reduce((a, x) => a + x.total, 0);
    const cols = known.map(w => {
      const isChase = s.chase && w >= chaseStart;
      const vals = rows.map(r => {
        const season = w >= docsWeek ? r.pts - sumR(r.driver, x => x.week > w) : sumR(r.driver, x => x.week <= w);
        const inChase = isChase && r.chase && r.chasePts != null;
        const chase = inChase ? r.chasePts - sumR(r.driver, x => x.week > w && /chase/i.test(x.phase || '')) : null;
        return { r, pts: inChase ? chase : season, inChase, season };
      }).filter(v => v.pts > 0 || v.inChase);
      vals.sort((a, b) => (b.inChase - a.inChase) || b.pts - a.pts || (a.r.pos || 999) - (b.r.pos || 999));
      const pos = {}; vals.forEach((v, i) => { pos[v.r.driver] = { pos: i + 1, pts: v.pts, chase: v.inChase }; });
      return { w, isChase, pos };
    });
    return { cols, weeks, known, chaseStart };
  }
  function weekByWeek(k) {
    const s = ser(k), P = progression(k);
    if (!P.cols.length) return `<div class=empty>No ${esc(s.short)} weeks are in the books yet.</div>`;
    const last = P.cols[P.cols.length - 1];
    const drivers = Object.keys(last.pos).sort((a, b) => last.pos[a].pos - last.pos[b].pos);
    const row = d => D.R.find(r => r.series === k && r.driver === d);
    const skipped = P.weeks.filter(w => !P.known.includes(w));
    const cell = (c, i, d) => {
      const me = c.pos[d]; if (!me) return '<td class=wk>–</td>';
      const prev = i > 0 && P.cols[i - 1].pos[d], mv = prev && !(c.isChase && !P.cols[i - 1].isChase) ? prev.pos - me.pos : 0;
      return `<td class="wk${me.pos === 1 ? ' ldr' : ''}" title="${me.pts} ${me.chase ? 'chase ' : ''}pts"><b>${me.pos}</b>${mv ? `<i class="${mv > 0 ? 'up' : 'dn'}">${mv > 0 ? '▲' : '▼'}${Math.abs(mv)}</i>` : ''}<small>${me.pts}</small></td>`;
    };
    return `<div class=tblwrap><table class="st wbw"><thead><tr><th class="l sticky">Driver</th>${P.cols.map((c, i) => `<th class="${c.isChase ? 'ch' : ''}">${c.isChase && i === P.cols.findIndex(x => x.isChase) ? '<span class=chm>Chase</span>' : ''}Wk ${c.w}</th>`).join('')}</tr></thead><tbody>
      ${drivers.map(d => `<tr><td class="l sticky">${dlink(d, '', row(d))}</td>${P.cols.map((c, i) => cell(c, i, d)).join('')}</tr>`).join('')}</tbody></table></div>
      <p class=note>Each box is the driver's place in the standings after that week, with points underneath and ▲▼ for spots gained or lost.${s.chase ? ' From the first Chase week on, Chase drivers are ranked on Chase points (reset to 1050).' : ''}${skipped.length ? ` Week${skipped.length > 1 ? 's' : ''} ${skipped.join(', ')} ${skipped.length > 1 ? "aren't" : "isn't"} shown because those races don't have full finishing orders in the sheet yet, so the standings after them can't be worked out.` : ''}</p>`;
  }
  function history(arg) {
    const hs = SER.find(s => s.slug === arg) || SER[0];
    const pastSeasons = [...new Set((ARCH || []).map(x => x.season))].sort((a, b) => b.localeCompare(a, undefined, { numeric: true }));
    const pend = x => /pending/i.test(x.check) ? ' <span class=pill title="Still being confirmed">pending</span>' : '';
    const nm = x => (allDrivers().includes(x.driver) ? `<a href="#/driver/${encodeURIComponent(x.driver)}" style="color:#fff;font-weight:700">${esc(x.driver)}</a>` : `<b style="color:#fff">${esc(x.driver)}</b>`) + pend(x);
    const archive = pastSeasons.map(sn => {
      const rows = ARCH.filter(x => x.season === sn);
      const sers = SER.filter(s => rows.some(x => x.series === s.key));
      const champs = sers.map(s => { const p1 = rows.filter(x => x.series === s.key && x.pos === 1), c = p1.some(x => !/pending/i.test(x.check)) ? p1.filter(x => !/pending/i.test(x.check)) : p1; const t = rows.find(x => x.series === s.key);
        return `<div class=stat style="border-top:3px solid ${s.color}"><span>${esc(t.then)} champion</span><b>${c.length ? c.map(x => nm(x)).join(' / ') : '–'}</b>${c[0] && c[0].pts ? `<span>${c[0].pts.toLocaleString()} pts</span>` : ''}</div>`; }).join('');
      const tables = sers.map(s => { const list = rows.filter(x => x.series === s.key).sort((a, b) => a.pos - b.pos); const t = list[0]; const hasSeed = list.some(x => x.seed);
        return `<h3 class=rh style="margin-top:18px">${chip(s.key)} ${esc(t.then)}${list.length <= 3 ? ' · top ' + list.length : ' · final standings'}</h3><div class=tblwrap><table class=st><thead><tr><th>Pos</th><th class="l sticky">Driver</th><th>Car</th>${hasSeed ? '<th>Chase seed</th>' : ''}<th>Points</th></tr></thead><tbody>
          ${list.map(x => `<tr class="${x.pos === 1 ? 'p1' : ''}"><td class=pos>${x.pos}</td><td class="l sticky">${nm(x)}${x.shown && x.shown.replace(/^#\d+\s*/, '') !== x.driver ? `<div class=note style="margin:0">shown as ${esc(x.shown)}</div>` : ''}</td><td>${x.car ? '#' + esc(x.car) : ''}${x.make ? ' ' + esc(x.make) : ''}</td>${hasSeed ? `<td>${x.seed || ''}</td>` : ''}<td class=pts>${x.pts != null ? x.pts.toLocaleString() : '–'}</td></tr>`).join('')}</tbody></table></div>`; }).join('');
      return `<h2 class=sec>Season ${esc(sn)}</h2><div class=statrow>${champs}</div>${tables}`;
    }).join('');
    const done2 = pastSeasons.includes(seasonNo(L.season)) ? [] : SER.filter(s => seriesDone(s.key));
    const champs2 = done2.length ? `<h2 class=sec>${esc(L.season)} champions</h2><div class=statrow>${done2.map(s => { const r = rowsFor(s.key)[0]; return `<div class=stat style="border-top:3px solid ${s.color}"><span>${esc(s.short)} champion</span><b><a href="#/driver/${encodeURIComponent(r.driver)}" style="color:#fff">${esc(r.driver)}</a></b><span>${shown(r).toLocaleString()} pts</span></div>`; }).join('')}</div>` : '';
    const wbw = champs2 + `<h2 class=sec id=wbw>Season 2 week by week</h2>${seriesTabs('history', hs.key)}${weekByWeek(hs.key)}`;
    const H = HISTORY || [];
    const bySeason = {};
    H.forEach(x => (bySeason[x.season || 'Unknown season'] = bySeason[x.season || 'Unknown season'] || []).push(x));
    const seasons = Object.keys(bySeason).sort((a, b) => String(b).localeCompare(String(a), undefined, { numeric: true }));
    const blocks = seasons.map(sn => {
      const list = bySeason[sn];
      return `<h2 class=sec>${esc(/^\d+$/.test(sn) ? 'Season ' + sn : sn)}</h2><div class=tblwrap><table class=st><thead><tr><th class=l>Series</th><th class=l>Award</th><th class="l">Winner</th><th class=l>Team</th><th class=l>Notes</th></tr></thead><tbody>
        ${list.map(x => `<tr><td class=l>${x.series ? (ser(x.series) ? chip(x.series) : esc(x.series)) : 'League'}</td><td class=l><b style="color:#fff">${esc(x.award)}</b></td>
        <td class=l>${allDrivers().includes(x.driver) ? `<a href="#/driver/${encodeURIComponent(x.driver)}" style="color:#fff;font-weight:600">${esc(x.driver)}</a>` : esc(x.driver)}</td><td class=l>${x.team ? tlogo(x.team) + ' ' + esc(x.team) : ''}</td><td class=l style="white-space:normal;color:var(--mut)">${esc(x.notes)}</td></tr>`).join('')}</tbody></table></div>`;
    }).join('');
    return head('Hall of fame', 'History', 'Season 2 standings week by week, plus champions and Awards Night winners from every LBRL season. This page reads the league sheet, so new entries show up on their own. Looking for the best marks ever? See the <a href="#/records" style="color:var(--blue2)">Record Book</a>.') +
      wbw + archive + (blocks || archive ? blocks : `<div class=empty><b style="color:#fff">The record books are being written.</b><br>Season 1 champions and Awards Night winners will appear here as soon as they're added to the sheet. Season 2 is still racing: watch the Chase.</div>`) +
      `<h2 class=sec>Awards Night</h2><div class=awardart><img src="assets/img/awards-most-underrated.jpg?v=1" alt="LBRL Awards Night: Most Underrated Driver" loading=lazy><img src="assets/img/season3-team-alliance.jpg?v=1" alt="LBRL Season 3 Team Alliance" loading=lazy></div>`;
  }

  /* ---------- power rankings (Hunter's format, 23 Dec 2026) ---------- */
  // Uses every race this season that has a full finishing order. A missed race counts as finishing 2 spots behind
  // the last car, so a driver who skips races drops even with a good average. Weights are in PR_W.
  const PR_W = { recent: 0.35, finish: 0.20, consistency: 0.15, tops: 0.15, wins: 0.10, speed: 0.05 };
  function powerCalc(k, uptoIdx) {
    const races = D.SCH.filter(x => x.series === k && x.done && fullResults(x.race)).slice(0, uptoIdx);
    if (!races.length) return [];
    const by = races.map(x => { const rs = resultsOf(x.race).filter(r => r.finish != null); return { race: x, rs, field: rs.length, map: Object.fromEntries(rs.map(r => [r.driver, r])) }; });
    const names = [...new Set(by.flatMap(b => b.rs.map(r => r.driver)))];
    // Wins count from every finished race up to this point, also the ones where only the winner was recorded.
    const allDone = D.SCH.filter(x => x.series === k && x.done), cut = allDone.indexOf(races[races.length - 1]);
    const winRaces = allDone.slice(0, cut + 1), winsOf = d => winRaces.filter(x => resultsOf(x.race).some(r => r.driver === d && r.finish === 1)).length;
    const out = names.map(d => {
      const seq = by.map(b => { const r = b.map[d]; return r ? { f: r.finish, dnf: r.dnf, fl: r.fl, pole: r.pole, start: r.start, field: b.field, race: b.race } : { f: b.field + 2, dns: true, field: b.field, race: b.race }; });
      const ran = seq.filter(x => !x.dns), done = ran.filter(x => !x.dnf);
      const last5 = seq.slice(-5), last3 = seq.slice(-3);
      const avg = a => a.reduce((s, x) => s + x.f, 0) / a.length, rel = a => a.reduce((s, x) => s + (1 - (x.f - 1) / Math.max(1, x.field + 1)), 0) / a.length;
      const top5 = ran.filter(x => x.f <= 5).length, top10 = ran.filter(x => x.f <= 10).length, wins = winsOf(d);
      const starts = ran.length, held = seq.length, dnfs = ran.filter(x => x.dnf).length;
      const qs = ran.filter(x => x.start), q = qs.length ? qs.reduce((s, x) => s + (1 - (x.start - 1) / Math.max(1, x.field)), 0) / qs.length : 0;
      const sc = {
        recent: rel(last5), finish: rel(seq),
        consistency: (starts / held) * (1 - (starts ? dnfs / starts : 0) * 0.5),
        tops: (2 * top5 + top10) / (3 * held), wins: Math.min(1, (wins / Math.max(held, winRaces.length)) / 0.5),
        speed: Math.min(1, (ran.filter(x => x.fl).length + ran.filter(x => x.pole).length) / held + q * 0.5)
      };
      const score = Math.round(100 * Object.entries(PR_W).reduce((s, [key, w]) => s + w * sc[key], 0) * 10) / 10;
      return { driver: d, score, starts, held, done: done.length, dnfs, wins, top5, top10, avg: starts ? ran.reduce((s, x) => s + x.f, 0) / starts : null, last5, l3: last3.every(x => !x.dns) && last3.length === 3 ? avg(last3) : null, sc };
    }).filter(x => x.done >= 2).sort((a, b) => b.score - a.score || (a.avg || 99) - (b.avg || 99));
    out.forEach((x, i) => x.rank = i + 1);
    return out;
  }
  // Power page: a Season dropdown, then tabs for Teams and each series. Season 3 args are prefixed "s3-".
  const PR_SEASONS = [['s3-', 'Season 3'], ['', L.season]];
  const prSeason = (pre, view) => `<label class=prsel>Season <select onchange="location.hash=this.value">${PR_SEASONS.map(([p, t]) => `<option value="#/power/${p}${view}"${p === pre ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
  const prTabs = (pre, view) => `<div class=tabs><a href="#/power/${pre}teams" class="${view === 'teams' ? 'on' : ''}">Teams</a>${SER.map(s => `<a href="#/power/${pre}${s.slug}" class="${view === s.slug ? 'on' : ''}" style="--sc:${s.color}">${esc(s.short)}</a>`).join('')}</div>`;
  const prTop = (pre, view, kicker, title, sub) => head(kicker, title, sub) + prSeason(pre, view) + prTabs(pre, view);
  const prNow = k => powerCalc(k, D.SCH.filter(x => x.series === k && x.done && fullResults(x.race)).length);
  const prNorm = d => String(d || '').trim().toLowerCase();
  function teamCards(teams) {
    return teams.map((t, i) => {
      const lead = t.ds.filter(d => d.rating != null).sort((a, b) => b.rating - a.rating)[0], fresh = t.ds.filter(d => d.rating == null);
      const why = `${lead ? `Led by ${lead.name} (${lead.rating})` : 'No rated drivers yet'}. ${t.rated} of ${t.ds.length} ${t.unit || 'drivers'} rated${fresh.length ? `; not rated yet: ${fresh.map(d => d.name + (d.note ? ` (${d.note})` : '')).join(', ')}` : ''}.`;
      return `<div class="card prc${i < 3 ? ' top' : ''}"><div class=prk><b>${i + 1}</b></div><div class=prb>
        <div class=prt>${t.logo ? `<img src="${t.logo}?v=1" alt="" loading=lazy>` : ''}<div><div class=s3n>${esc(t.team)}</div>${t.owner ? `<div class=s3m>Owner: ${esc(t.owner)}</div>` : ''}</div></div>
        <div class=prs><span><b>${t.score}</b>team score</span><span><b>${t.rated}/${t.ds.length}</b>rated</span></div>
        <div class=prroster>${t.ds.map(d => `<span>${allDrivers().includes(d.name) ? `<a href="#/driver/${encodeURIComponent(d.name)}">${esc(d.name)}</a>` : esc(d.name)}${d.tag ? ` <em>${esc(d.tag)}</em>` : ''} <b>${d.rating != null ? d.rating : d.dash || '–'}</b></span>`).join('')}</div>
        <p>${esc(why)}</p></div></div>`;
    }).join('');
  }
  const avg1 = a => a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length * 10) / 10 : null;
  function s2TeamPower() {
    const sub = `Every team ranked by its drivers' power scores this season: the average score of each team driver in each series they're ranked in. Updates after every race night.`;
    const top = prTop('', 'teams', `${esc(L.season)} · Teams`, 'Team Power Rankings', sub);
    const sc = {}; SER.forEach(se => prNow(se.key).forEach(x => sc[se.key + '|' + x.driver] = x.score));
    const names = [...new Set(D.R.map(r => r.team).filter(t => t && !/^(free ?agent|none|-)$/i.test(t)))];
    const teams = names.map(tm => {
      const ds = D.R.filter(r => r.team === tm).map(r => ({ name: r.driver, tag: (ser(r.series) || {}).short, rating: sc[r.series + '|' + r.driver] ?? null, note: 'under 2 full-result races' }));
      const rated = ds.filter(d => d.rating != null);
      return { team: tm, logo: (teamInfo(tm) || {}).logo, ds, rated: rated.length, unit: 'series entries', score: avg1(rated.map(d => d.rating)) || 0 };
    }).filter(t => t.rated).sort((a, b) => b.score - a.score);
    if (!teams.length) return top + `<div class=empty>Team rankings start once drivers have 2 finished races.</div>`;
    return top + `<div class=prlist>${teamCards(teams)}</div><div class=card style="padding:14px 16px;margin-top:16px"><b style="font:800 italic 17px var(--H);text-transform:uppercase;color:#fff">How the team score works</b><p class=note>The average power score of every ranked team driver in every series (a driver in 3 series for the team counts 3 times). Drivers with fewer than 2 finished races with full results aren't rated yet.</p></div>`;
  }
  function teamPower() {
    const T = (S3 && S3.teams) || [], P = (DRAFT && DRAFT.picks) || [];
    const sub = 'Preseason team rankings for Season 3, built from each driver\'s Season 2 power score. They switch to live Season 3 form once the races start.';
    const top = prTop('s3-', 'teams', 'Season 3 · Teams', 'Team Power Rankings', sub);
    if (!T.length || !P.some(p => p.driver)) return top + `<div class=empty>Team rankings show once the Season 3 draft is in.</div>`;
    const scores = {}; SER.forEach(se => prNow(se.key).forEach(x => (scores[prNorm(x.driver)] = scores[prNorm(x.driver)] || []).push(x.score)));
    const known = allDrivers(), shown = d => known.find(k => prNorm(k) === prNorm(d)) || String(d).trim();
    const teams = T.map(t => {
      const names = [t.owner, ...P.filter(p => p.team === t.team && p.driver && !p.cut).sort((a, b) => a.pick - b.pick).map(p => p.driver)];
      const ds = names.map(d => { const nm = shown(d); return { name: nm, tag: d === t.owner ? 'owner' : '', rating: avg1(scores[prNorm(d)] || []), dash: known.includes(nm) ? '–' : 'new', note: known.includes(nm) ? 'under 2 full-result races' : 'new to LBRL' }; });
      const rated = ds.filter(d => d.rating != null);
      return { ...t, ds, rated: rated.length, score: avg1(rated.map(d => d.rating)) || 0 };
    }).sort((a, b) => b.score - a.score);
    return top + `<div class=prlist>${teamCards(teams)}</div>
      <div class=card style="padding:14px 16px;margin-top:16px"><b style="font:800 italic 17px var(--H);text-transform:uppercase;color:#fff">How the team score works</b><p class=note>Each driver's rating is their Season 2 power score out of 100, averaged over every series they were ranked in. The team score is the average of the owner and the 4 drafted drivers who have a rating. Drivers new to the league, or with fewer than 2 Season 2 races that have a full finishing order, aren't rated yet. Once Season 3 starts, this switches to live Season 3 form.</p></div>`;
  }
  function power(arg) {
    const a = String(arg || ''), pre = /^s3(-|$)/.test(a) ? 's3-' : '', view = a.replace(/^s3-?/, '') || (pre ? 'teams' : '');
    if (pre && view === 'teams') return teamPower();
    if (view === 'teams') return s2TeamPower();
    if (pre) { const s3s = ser(view) || SER[0]; return prTop('s3-', s3s.slug, `Season 3 · ${esc(s3s.name)}`, 'Power Rankings', 'Season 3 driver rankings, one per series.') + `<div class=empty>Season 3 rankings start once drivers have 2 finished races. Until then, check the Teams tab for the preseason team rankings.</div>`; }
    const s = ser(view) || SER[0];
    const n = D.SCH.filter(x => x.series === s.key && x.done && fullResults(x.race)).length;
    const cur = powerCalc(s.key, n), prev = n > 1 ? powerCalc(s.key, n - 1) : [];
    const pr = Object.fromEntries(prev.map(x => [x.driver, x.rank]));
    cur.forEach(x => { x.prev = pr[x.driver] || null; x.move = x.prev ? x.prev - x.rank : null; });
    const lastRace = D.SCH.filter(x => x.series === s.key && x.done && fullResults(x.race)).slice(-1)[0];
    const sub = `Updated after every race night. Based on recent form, not season points: last 5 races, finishing spots, showing up, top 5s and 10s, wins and speed. Drivers need 2 finished races. Missed races count against you.`;
    if (cur.length < 3) return prTop('', s.slug, `${esc(L.season)} · ${esc(s.name)}`, 'Power Rankings', sub) + `<div class=empty>Rankings start once drivers have 2 finished races with full results.</div>`;
    const res = x => x.last5.map(r => `<span class="pr5${r.dns ? ' dns' : r.f === 1 ? ' w' : r.f <= 5 ? ' t5' : ''}" title="${esc(r.race.track || '')}">${r.dns ? 'DNS' : (r.dnf ? 'DNF ' : '') + r.f}</span>`).join('');
    const why = x => {
      const bits = [], l5 = x.last5.filter(r => !r.dns), miss = x.held - x.starts;
      if (l5.length) bits.push(`averaging ${fmtAvg(l5.reduce((a, r) => a + r.f, 0) / l5.length)} ${l5.length < x.last5.length ? `in the ${l5.length} races run of the last ${x.last5.length}` : `over the last ${x.last5.length}`}`);
      if (x.wins) bits.push(`${x.wins} win${x.wins > 1 ? 's' : ''}`);
      if (x.top5) bits.push(`${x.top5} top 5${x.top5 > 1 ? 's' : ''}`);
      if (miss) bits.push(`missed ${miss} race${miss > 1 ? 's' : ''}, which costs spots`);
      if (x.dnfs) bits.push(`${x.dnfs} DNF${x.dnfs > 1 ? 's' : ''}`);
      if (x.move > 0) bits.push(`up ${x.move} from last week`); else if (x.move < 0) bits.push(`down ${-x.move} from last week`);
      const t = bits.join(', ');
      return t.charAt(0).toUpperCase() + t.slice(1) + '.';
    };
    const ptsRank = Object.fromEntries(rowsFor(s.key).map(r => [r.driver, r.pos]));
    const pick = (arr, f) => arr.length ? arr.reduce((a, b) => f(b) > f(a) ? b : a) : null;
    const moved = cur.filter(x => x.move != null);
    const awards = [
      ['Biggest Mover', pick(moved.filter(x => x.move > 0), x => x.move), x => `up ${x.move} to #${x.rank}`],
      ['Falling Driver', pick(moved.filter(x => x.move < 0), x => -x.move), x => `down ${-x.move} to #${x.rank}`],
      ['Hot Streak', pick(cur.filter(x => x.l3 != null), x => -x.l3), x => `averaging ${fmtAvg(x.l3)} over the last 3`],
      ['Dark Horse', pick(cur.filter(x => ptsRank[x.driver] && ptsRank[x.driver] - x.rank >= 3), x => ptsRank[x.driver] - x.rank), x => `#${x.rank} here, ${ordinal(ptsRank[x.driver])} in points`],
      ['On the Bubble', cur.find(x => x.rank === 10), x => 'holding the last top-10 spot'],
      ['Driver to Watch', pick(cur.filter(x => x.rank > 10 && x.last5.length && !x.last5[x.last5.length - 1].dns), x => -x.last5[x.last5.length - 1].f), x => `${ordinal(x.last5[x.last5.length - 1].f)} last time out`]
    ].filter(a => a[1]);
    const cards = cur.map(x => { const r = D.R.find(y => y.series === s.key && y.driver === x.driver) || {};
      const mv = x.move == null ? '<i class=nw>NEW</i>' : x.move > 0 ? `<i class=up>▲${x.move}</i>` : x.move < 0 ? `<i class=dn>▼${-x.move}</i>` : '<i class=eq>–</i>';
      return `<div class="card prc${x.rank <= 3 ? ' top' : ''}"><div class=prk><b>${x.rank}</b>${mv}<small>${x.prev ? 'was ' + x.prev : ''}</small></div>
        <div class=prb>${dlink(x.driver, meta(r), r)}<div class=prs><span><b>${x.score}</b>score</span><span><b>${fmtAvg(x.avg)}</b>avg finish</span><span><b>${x.wins}</b>wins</span><span><b>${x.top5}</b>top 5</span><span><b>${x.top10}</b>top 10</span><span><b>${x.starts}/${x.held}</b>starts</span></div>
        <div class=pr5s><em>Last ${x.last5.length}</em>${res(x)}</div><p>${esc(why(x))}</p></div></div>`; }).join('');
    return prTop('', s.slug, `${esc(L.season)} · ${esc(s.name)}`, 'Power Rankings', sub) +
      (lastRace ? `<p class=note>After ${esc(s.short)} Week ${lastRace.week}${lastRace.track ? ' · ' + esc(lastRace.track) : ''} (${n} race${n > 1 ? 's' : ''} with full results).</p>` : '') +
      `<div class=prlist>${cards}</div>
      <div class=prawards style="margin-top:16px">${awards.map(([t, x, f]) => `<div class=stat><span>${t}</span><b style="font-size:20px">${esc(x.driver)}</b><span style="text-transform:none;letter-spacing:0;font-family:var(--B,inherit)">${esc(f(x))}</span></div>`).join('')}</div>
      <div class=card style="padding:14px 16px;margin-top:16px"><b style="font:800 italic 17px var(--H);text-transform:uppercase;color:#fff">How the score works</b><p class=note>Out of 100: recent form, last 5 races (35%), finishing spot all season (20%), consistency, meaning starts out of races held minus DNFs (15%), top 5s and top 10s (15%), wins (10%), and speed from poles, fastest laps and starting spot (5%). A missed race counts as finishing 2 spots behind the last car. Rankings reset every season.</p></div>`;
  }

  /* ---------- Team HQ (Season 3 teams, shown on the Teams tab): roster from the S3 Draft tab; team stats count only Season 3 races ---------- */
  const S3_START = Date.parse('2027-01-04T00:00:00-05:00'), S3_START_TXT = 'Monday, January 4, 2027', S3_COTW_FROM = '2027-01-04';
  // Team stats are live once the site reads the Season 3 tracker (and the season has started). Until then every team is at 0.
  const S3LIVE = () => /\b3\b/.test(L.season) && Date.now() >= S3_START;
  const hqSlug = t => slug(t.team);
  function hqTeams() {
    const T = (S3 && S3.teams) || [], P = (DRAFT && DRAFT.picks) || [], known = allDrivers(), live = S3LIVE();
    const shownName = d => known.find(k => prNorm(k) === prNorm(d)) || String(d).trim();
    const pw = {}; if (live) SER.forEach(se => prNow(se.key).forEach(x => (pw[prNorm(x.driver)] = pw[prNorm(x.driver)] || []).push(x.score)));
    const tro = live ? Object.fromEntries(trophyData().map(t => [prNorm(t.name), t])) : {};
    const cw = {}; ((COTW && COTW.winners) || []).filter(w => w.week >= S3_COTW_FROM).forEach(w => (w.winners || []).forEach(x => { const k = prNorm(x.driver); cw[k] = (cw[k] || 0) + 1; }));
    return T.map(t => {
      const names = [t.owner, ...P.filter(p => p.team === t.team && p.driver && !p.cut).sort((a, b) => a.pick - b.pick).map(p => p.driver)].map(shownName);
      const ds = names.map((n, i) => {
        const all = D.R.filter(r => prNorm(r.driver) === prNorm(n)), rows = live ? all : [], tr = tro[prNorm(n)];
        const s3 = x => String(x.season) === '3', titles = tr ? tr.items.filter(x => x.kind === 'title' && s3(x)).length : 0, pods = tr ? tr.items.filter(x => (x.kind === 'p2' || x.kind === 'p3') && s3(x)).length : 0;
        return { name: n, owner: i === 0, pick: i ? P.find(p => p.team === t.team && shownName(p.driver) === n) : null, rows, known: all.length > 0,
          rating: Math.max(0, ...all.map(r => r.rating || 0)) || null, power: live ? avg1(pw[prNorm(n)] || []) : null, starts: rows.reduce((a, r) => a + (r.starts || 0), 0), wins: rows.reduce((a, r) => a + (r.wins || 0), 0),
          top5: rows.reduce((a, r) => a + (r.top5 || 0), 0), pts: rows.reduce((a, r) => a + (r.pts || 0), 0), titles, pods, cotw: cw[prNorm(n)] || 0 };
      });
      const rated = ds.filter(d => d.rating), pr = ds.filter(d => d.power != null), sum = k => ds.reduce((a, d) => a + (d[k] || 0), 0);
      return { ...t, slug: hqSlug(t), ds, live, rating: rated.length ? Math.round(rated.reduce((a, d) => a + d.rating, 0) / rated.length) : 0, power: avg1(pr.map(d => d.power)) || 0,
        starts: sum('starts'), wins: sum('wins'), top5: sum('top5'), pts: sum('pts'), titles: sum('titles'), pods: sum('pods'), cotw: sum('cotw'), card: live ? reportCard(ds) : { week: 0, weekly: null, season: null } };
    });
  }
  // Report card: how the roster's drivers did in the latest race week (and season to date). 0-100 -> letter grade.
  const GRADES = [[85, 'A+'], [78, 'A'], [72, 'A-'], [67, 'B+'], [62, 'B'], [57, 'B-'], [52, 'C+'], [47, 'C'], [42, 'C-'], [35, 'D'], [0, 'F']];
  const letter = v => (GRADES.find(g => v >= g[0]) || GRADES[GRADES.length - 1])[1];
  function gradeRaces(ds, races) {
    let exp = 0, ran = 0, fin = [], prod = [];
    races.forEach(rc => {
      const res = resultsOf(rc.race).filter(r => r.finish != null); if (res.length < 3) return;
      const field = res.length, top = Math.max(1, ...res.map(r => r.total || 0));
      ds.forEach(d => {
        if (!d.rows.some(r => r.series === rc.series)) return; // not entered in this series
        exp++; const me = res.find(r => prNorm(r.driver) === prNorm(d.name)); if (!me) return;
        ran++; fin.push((field - me.finish) / Math.max(1, field - 1)); prod.push((me.total || 0) / top);
      });
    });
    if (!exp) return null;
    const pr = ds.filter(d => d.power != null), perf = pr.length ? Math.min(1, pr.reduce((a, d) => a + d.power, 0) / pr.length / 70) : 0; // a 70 power score counts as full marks
    const att = ran / exp, resv = fin.length ? fin.reduce((a, b) => a + b, 0) / fin.length : 0, pro = prod.length ? prod.reduce((a, b) => a + b, 0) / prod.length : 0;
    const score = Math.round(100 * (0.3 * perf + 0.25 * att + 0.25 * resv + 0.2 * pro));
    return { score, grade: letter(score), parts: { perf: Math.round(perf * 100), att: Math.round(att * 100), res: Math.round(resv * 100), prod: Math.round(pro * 100) }, ran, exp };
  }
  function reportCard(ds) {
    const done = D.SCH.filter(x => x.done && fullResults(x.race)), wk = Math.max(0, ...done.map(x => x.week));
    return { week: wk, weekly: gradeRaces(ds, done.filter(x => x.week === wk)), season: gradeRaces(ds, done) };
  }
  const gradeBox = (g, lbl) => g ? `<div class=hqg><b class="g-${g.grade[0]}">${g.grade}</b><span>${lbl}</span><small>${g.score}/100</small></div>` : `<div class=hqg><b>–</b><span>${lbl}</span></div>`;
  const cardParts = g => g ? `<div class=hqparts>${[['Driver performance', g.parts.perf, '30%'], ['Attendance', g.parts.att, '25%'], ['Race results', g.parts.res, '25%'], ['Production (points)', g.parts.prod, '20%']].map(([n, v, w]) => `<div><span>${n} <em>${w}</em></span><i><u style="width:${v}%"></u></i><b>${v}</b></div>`).join('')}</div>` : '';
  const hqRank = (a, b) => ((b.card.weekly || {}).score || 0) - ((a.card.weekly || {}).score || 0) || ((b.card.season || {}).score || 0) - ((a.card.season || {}).score || 0) || b.pts - a.pts || a.team.localeCompare(b.team);
  const preNote = () => `<p class=note>Team stats start at 0 and only count races run for the team, beginning ${S3_START_TXT}. Report card grades show up after the first race week.</p>`;
  function hqCards() {
    const list = hqTeams().sort(hqRank), graded = list.some(t => t.card.weekly);
    return `<div class=hqlist>${list.map((t, i) => `<a class="card hqc${graded ? '' : ' nork'}" href="#/hq/${t.slug}">${graded ? `<div class=hqrk>${i + 1}</div>` : ''}<img src="${t.logo}?v=1" alt="" loading=lazy><div class=hqb><div class=hqn>${esc(t.team)}</div><div class=s3m>Owner ${esc(t.owner)} · ${esc(t.make || '')}${t.home ? ' · ' + esc(t.home) : ''}</div>
      <div class=hqst><span><b>${t.pts}</b>pts</span><span><b>${t.wins}</b>wins</span><span><b>${t.top5}</b>top 5</span><span><b>${t.titles}</b>titles</span></div></div>${gradeBox(t.card.weekly, t.card.weekly ? 'Week ' + t.card.week : 'Grade')}</a>`).join('')}</div>${graded ? '<p class=note>Ranked by the latest weekly report card.</p>' : preNote()}`;
  }
  function hqTeam(sl) {
    const t = hqTeams().find(x => x.slug === sl); if (!t) return head('Teams', 'Team not found', '<a href="#/teams">All teams</a>');
    const c = t.card, rows = t.ds.map(d => `<tr><td class=l>${mini(d.name)}${d.known ? `<a href="#/driver/${encodeURIComponent(d.name)}">${esc(d.name)}</a>` : esc(d.name)}${d.owner ? ' <em class=hqown>Owner</em>' : d.pick ? ` <small>Pick ${d.pick.pick}</small>` : ''}</td><td>${d.rating || '–'}</td><td>${d.starts}</td><td>${d.wins}</td><td>${d.top5}</td><td>${d.pts}</td><td>${d.cotw}</td></tr>`).join('');
    return `<div class=phead><img class="tlogo lg" src="${t.logo}?v=1" alt=""><div>` + head(`Season 3 · ${esc(t.make || '')}`, esc(t.team), `Owner <b>${esc(t.owner)}</b>${t.home ? ` · 📍 ${esc(t.home)}` : ''}`) + `</div></div>
      <div class=statrow><div class=stat><b>${t.pts}</b><span>Team points</span></div><div class=stat><b>${t.wins}</b><span>Wins</span></div><div class=stat><b>${t.top5}</b><span>Top 5s</span></div><div class=stat><b>${t.titles}</b><span>Titles</span></div><div class=stat><b>${t.cotw}</b><span>Cars of the Week</span></div></div>
      <h2 class=sec>Report card</h2><div class="card hqrc"><div class=hqgs>${gradeBox(c.weekly, c.weekly ? 'Week ' + c.week : 'This week')}${gradeBox(c.season, 'Season to date')}</div>${cardParts(c.weekly)}
        <p class=note>${c.weekly ? `${c.weekly.ran} of ${c.weekly.exp} race entries run in week ${c.week}. ` : 'No grade yet: the first report card comes after Season 3 week 1. '}Graded on driver performance (power scores, where 70+ is full marks, 30%), attendance (races run out of races entered, 25%), race results (where they finished in the field, 25%) and production (points compared with the race's top scorer, 20%).</p></div>
      <h2 class=sec>Roster</h2><div class="card tblwrap"><table class=st><thead><tr><th class=l>Driver</th><th>Rating</th><th>Starts</th><th>Wins</th><th>Top 5</th><th>Pts</th><th>⭐ COTW</th></tr></thead><tbody>${rows}</tbody></table></div>
      <p class=note>Rating is the driver's LBRL Rating (40-99). Everything else counts only Season 3 races for this team.</p>${t.live ? '' : preNote()}<p class=note><a href="#/teams" style="color:var(--blue2)">‹ All teams</a></p>`;
  }
  function hq(arg) {
    if (!arg || arg === 'vs' || /^by-/.test(arg)) { location.replace('#/teams'); return ''; }
    return hqTeam(arg);
  }

  /* ---------- trophy room ---------- */
  // A series' season is over once every race on its schedule is marked Done.
  const seriesDone = k => { const s = D.SCH.filter(x => x.series === k); return s.length >= 10 && s.every(x => x.done); };
  const TCOL = { title: '#f2c14e', p2: '#c9d1dc', p3: '#cd8a4f', award: '#5aa0ff', cotw: '#ff8a3d' };
  const cupSvg = c => `<svg class=cup viewBox="0 0 24 24" aria-hidden=true><path fill="${c}" d="M7 2h10v2h4v3a5 5 0 0 1-4.6 5 5 5 0 0 1-3.4 3.9V18h3v2H8v-2h3v-2.1A5 5 0 0 1 7.6 12 5 5 0 0 1 3 7V4h4V2Zm-2 4v1a3 3 0 0 0 2 2.8V6H5Zm12 0v3.8A3 3 0 0 0 19 7V6h-2Z"/><rect x="6" y="20.5" width="12" height="2" rx=".5" fill="${c}"/></svg>`;
  function trophyData() {
    const T = {}, get = d => (T[d] = T[d] || { name: d, items: [], wins: {} });
    const podium = (sn, key, then, rows) => {
      const p1 = rows.filter(x => x.pos === 1), ok = p1.filter(x => !/pending/i.test(x.check || ''));
      ok.forEach(x => get(x.driver).items.push({ kind: 'title', season: sn, series: key, label: then + ' Champion', note: x.pts ? x.pts.toLocaleString() + ' pts' : '' }));
      if (p1.some(x => /pending/i.test(x.check || ''))) return; // champion still being confirmed: don't hand out the other podium spots yet
      [[2, 'p2', 'Runner-up'], [3, 'p3', '3rd place']].forEach(([p, kind, word]) => rows.filter(x => x.pos === p && !/pending/i.test(x.check || '')).forEach(x => get(x.driver).items.push({ kind, season: sn, series: key, label: then + ' ' + word, note: x.pts ? x.pts.toLocaleString() + ' pts' : '' })));
    };
    [...new Set((ARCH || []).map(x => x.season))].forEach(sn => SER.forEach(s => { const rows = ARCH.filter(x => x.season === sn && x.series === s.key); if (rows.length) podium(sn, s.key, rows[0].then, rows); }));
    const cur = (String(L.season).match(/\d+/) || [''])[0];
    if (!(ARCH || []).some(x => x.season === cur)) SER.filter(s => seriesDone(s.key)).forEach(s => podium(cur, s.key, s.name, rowsFor(s.key).filter(r => r.pos && r.pos <= 3).map(r => ({ driver: r.driver, pos: r.pos, pts: s.chase && r.chase ? r.chasePts : r.pts }))));
    (HISTORY || []).filter(x => !TM[x.driver]).forEach(x => get(x.driver).items.push({ kind: 'award', season: x.season, series: ser(x.series) ? ser(x.series).key : '', label: x.award, note: x.notes || '' }));
    const sNum = (String(L.season).match(/\d+/) || [''])[0];
    ((COTW && COTW.winners) || []).forEach(p => p.winners.forEach(x => get(x.driver || x.discord).items.push({ kind: 'cotw', season: sNum, series: '', label: 'Car of the Week', note: 'Week of ' + cwDate(p.week) + ' · ' + cwPl(x.votes, 'like') })));
    D.RES.filter(r => r.finish === 1).forEach(r => { const w = get(r.driver).wins; w[r.series] = (w[r.series] || 0) + 1; });
    const n = (t, k) => t.items.filter(x => x.kind === k).length, wins = t => Object.values(t.wins).reduce((a, b) => a + b, 0);
    return Object.values(T).sort((a, b) => n(b, 'title') - n(a, 'title') || n(b, 'p2') - n(a, 'p2') || n(b, 'p3') - n(a, 'p3') || n(b, 'award') - n(a, 'award') || wins(b) - wins(a) || n(b, 'cotw') - n(a, 'cotw') || a.name.localeCompare(b.name));
  }
  function trophyCase(t) {
    const ord = { title: 0, p2: 1, p3: 2, award: 3, cotw: 4 };
    const items = t.items.slice().sort((a, b) => ord[a.kind] - ord[b.kind] || String(b.season).localeCompare(String(a.season), undefined, { numeric: true }));
    const plq = items.map(x => `<div class="plq ${x.kind}" style="--sc:${x.series ? sc(x.series) : 'var(--blue2)'}">${cupSvg(TCOL[x.kind])}<div><b>${esc(x.label)}</b><span>Season ${esc(x.season)}${x.series ? ' · ' + esc(ser(x.series).short) : ''}${x.note ? ' · ' + esc(x.note) : ''}</span></div></div>`).join('');
    const w = SER.filter(s => t.wins[s.key]).map(s => `<em>${chip(s.key)} <b>${t.wins[s.key]}</b></em>`).join('');
    return (plq ? `<div class=plqs>${plq}</div>` : '') + (w ? `<div class=twins><span>${esc(L.season)} race wins</span>${w}</div>` : '');
  }
  function trophies() {
    const list = trophyData(), all = list.flatMap(t => t.items), c = k => all.filter(x => x.kind === k).length;
    const wins = t => Object.values(t.wins).reduce((a, b) => a + b, 0), pl = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
    const cards = list.map(t => {
      const r = D.R.find(x => x.driver === t.name), ti = t.items.filter(x => x.kind === 'title').length, po = t.items.filter(x => x.kind === 'p2' || x.kind === 'p3').length, aw = t.items.filter(x => x.kind === 'award').length, cw = t.items.filter(x => x.kind === 'cotw').length;
      const sub = [ti ? pl(ti, 'title') : '', po ? pl(po, 'podium') : '', aw ? pl(aw, 'award') : '', wins(t) ? pl(wins(t), 'win') : '', cw ? pl(cw, 'Car of the Week') : ''].filter(Boolean).join(' · ');
      const who = r ? dlink(t.name, sub, { team: r.team, car: r.car }) : `<div class=drv><div style="min-width:0"><div class=n>${esc(t.name)}</div><div class=m>${sub}</div></div></div>`;
      return `<div class="card tcase${ti ? ' champ' : ''}"><div class=tch>${who}${ti ? `<span class=tcn>${cupSvg(TCOL.title)}${ti > 1 ? '×' + ti : ''}</span>` : ''}</div>${trophyCase(t)}</div>`;
    }).join('');
    return head('Hall of fame', 'Trophy Room', 'Every championship, podium, award, race win and Car of the Week, driver by driver. It reads the league sheets, so new trophies show up on their own.') +
      `<div class=statrow><div class=stat><b>${c('title')}</b><span>Championships</span></div><div class=stat><b>${c('p2') + c('p3')}</b><span>Podium finishes</span></div><div class=stat><b>${c('award')}</b><span>Awards</span></div><div class=stat><b>${list.reduce((a, t) => a + wins(t), 0)}</b><span>${esc(L.season)} wins</span></div><div class=stat><b>${c('cotw')}</b><span>Cars of the Week</span></div></div>` +
      `<div class=tgrid>${cards}</div><p class=note>Championships and podiums come from final standings: the Season 1 archive, plus each ${esc(L.season)} series once its last race is in. Season 1 race-by-race results weren't saved, so race wins count ${esc(L.season)} only. Awards Night winners show up once they're added to the sheet.</p>`;
  }

  /* ---------- record book ---------- */
  // Everything is worked out from saved results, so records update themselves after each race.
  // Finished seasons listed in config.js pastSeasons (same file format as data/fallback.json) stay in the book.
  const seasonNo = s => (String(s).match(/\d+/) || [''])[0];
  const recSets = () => [{ n: seasonNo(L.season), ...D }, ...PAST];
  // Best first, ties share a rank. Keeps about five rows and never cuts a tie in half.
  function recTop(list, low) {
    const a = list.filter(x => x.v != null && (low || x.v > 0)).sort((x, y) => (low ? x.v - y.v : y.v - x.v) || x.driver.localeCompare(y.driver));
    a.forEach((x, i) => { x.rank = i && a[i - 1].v === x.v ? a[i - 1].rank : i + 1; });
    let cut = a.filter(x => x.rank <= 5);
    if (cut.length > 6) { const last = cut[cut.length - 1].rank; if (last > 1) cut = cut.filter(x => x.rank < last); }
    return cut;
  }
  function recordData() {
    const sets = recSets(), rows = [], races = [];
    sets.forEach(S => {
      S.R.forEach(r => rows.push({ ...r, n: S.n }));
      S.SCH.filter(x => x.done).forEach(x => races.push({ ...x, n: S.n, res: S.RES.filter(r => r.race === x.race) }));
    });
    const wonBy = x => (x.res.find(r => r.finish === 1) || {}).driver || '', poleBy = x => (x.res.find(r => r.pole) || {}).driver || '';
    // One driver's whole season, all series added together
    const S = {};
    rows.forEach(r => { const k = r.n + '|' + r.driver, t = S[k] = S[k] || { driver: r.driver, n: r.n, wins: 0, poles: 0, fl: 0, stageWins: 0, top5: 0, top10: 0, starts: 0, pts: 0, hc: 0, fin: 0 };
      ['wins', 'poles', 'fl', 'stageWins', 'top5', 'top10', 'starts', 'pts'].forEach(f => t[f] += r[f] || 0); t.hc += r.hcWins || 0; });
    races.forEach(x => x.res.forEach(r => { const t = S[x.n + '|' + r.driver]; if (t && r.finish != null) { t.fin += r.finish; t.fins = (t.fins || 0) + 1; } }));
    const seasons = Object.values(S);
    const streaks = who => { const out = []; sets.forEach(st => SER.forEach(s => { let run = null;
      races.filter(x => x.n === st.n && x.series === s.key).sort((a, b) => a.week - b.week).forEach(x => { const d = who(x);
        if (run && d && run.driver === d) { run.v++; run.to = x.week; } else { run = d ? { driver: d, v: 1, from: x.week, to: x.week, series: s.key, n: st.n } : null; if (run) out.push(run); } }); })); return out; };
    return { sets, rows, races, seasons, wonBy, poleBy, streaks };
  }
  function records() {
    const Q = recordData(), many = Q.sets.length > 1, sn = n => many ? `S${n}` : '';
    const join = a => a.filter(Boolean).join(' · ');
    const nm = d => allDrivers().includes(d) ? `<a href="#/driver/${encodeURIComponent(d)}">${esc(d)}</a>` : esc(d);
    const anyRow = d => D.R.filter(r => r.driver === d).sort((a, b) => b.pts - a.pts)[0];
    const pick = (f, low, ok) => recTop(Q.seasons.filter(ok || (() => true)).map(t => ({ driver: t.driver, n: t.n, v: typeof f === 'function' ? f(t) : t[f] })), low);
    const board = (title, list, fmt, note) => { if (!list.length) return ''; const F = fmt || (v => v.toLocaleString());
      return `<div class="card rec"><h3>${title}</h3>${list.map(x => `<div class="rrow${x.rank === 1 ? ' top' : ''}"><i>${x.rank}</i>${dlink(x.driver, sn(x.n), anyRow(x.driver))}<b>${F(x.v)}</b></div>`).join('')}${note ? `<p class=note>${note}</p>` : ''}</div>`; };
    const avg2 = v => v.toFixed(2);
    const B = { wins: pick('wins'), poles: pick('poles'), fl: pick('fl'), stage: pick('stageWins'), pts: pick('pts') };
    const lead = (list, label) => { if (!list.length) return ''; const t = list.filter(x => x.rank === 1); return `<div class=stat><b>${t[0].v.toLocaleString()}</b><span>${label}</span><em>${[...new Set(t.map(x => x.driver))].map(nm).join(' & ')}</em></div>`; };

    // Championships, all seasons
    const T = trophyData().map(t => { const c = k => t.items.filter(x => x.kind === k); return { driver: t.name, title: c('title'), p2: c('p2').length, p3: c('p3').length }; }).filter(t => t.title.length || t.p2 || t.p3);
    const titles = `<div class=tblwrap><table class=st><thead><tr><th class="l sticky">Driver</th><th>Titles</th><th>2nd</th><th>3rd</th><th class=l>Championships</th></tr></thead><tbody>${T.map((t, i) => `<tr class="${i === 0 ? 'p1' : ''}"><td class="l sticky">${dlink(t.driver, '', anyRow(t.driver))}</td><td class=pts>${t.title.length || ''}</td><td>${t.p2 || ''}</td><td>${t.p3 || ''}</td><td class=l>${t.title.map(x => `${chip(x.series)} S${esc(x.season)}`).join(' &nbsp; ')}</td></tr>`).join('')}</tbody></table></div>`;
    const fights = [];
    [...new Set((ARCH || []).map(x => x.season))].forEach(s => SER.forEach(k => { const g = p => ARCH.find(x => x.season === s && x.series === k.key && x.pos === p && !/pending/i.test(x.check)), a = g(1), b = g(2); if (a && b && a.pts && b.pts) fights.push({ n: s, series: k.key, a: a.driver, b: b.driver, v: a.pts - b.pts }); }));
    const cur = seasonNo(L.season);
    if (!(ARCH || []).some(x => x.season === cur)) SER.filter(s => seriesDone(s.key)).forEach(s => { const r = rowsFor(s.key); if (r[1]) fights.push({ n: cur, series: s.key, a: r[0].driver, b: r[1].driver, v: shown(r[0]) - shown(r[1]) }); });
    fights.sort((x, y) => x.v - y.v);

    // One night, one race
    const rl = x => `<a href="#/${x.n === cur ? 'race/' + x.race : 'history'}">${esc(x.track)}</a> ${chip(x.series)} ${many ? 'S' + x.n + ' ' : ''}Wk ${x.week}`;
    const each = f => Q.races.flatMap(x => x.res.map(r => ({ x, r, v: f(r, x) }))).filter(o => o.v != null && o.v > 0);
    const best = a => { const m = Math.max(...a.map(o => o.v)); return a.filter(o => o.v === m); };
    const one = [];
    const add = (label, a, val, where) => { if (a.length) best(a).forEach((o, i) => one.push(`<tr><td class=l>${i ? '' : `<b>${label}</b>`}</td><td class=pts>${val(o)}</td><td class=l>${nm(o.driver || o.r.driver)}</td><td class=l>${where(o)}</td></tr>`)); };
    add('Biggest charge', each(gainOf), o => pm(o.v), o => `${ordinal(o.r.start)} to ${ordinal(o.r.finish)} · ${rl(o.x)}`);
    add('Win from farthest back', each(r => r.finish === 1 ? r.start : null), o => ordinal(o.v), o => `Started ${ordinal(o.v)} · ${rl(o.x)}`);
    add('Most points, normal race', each((r, x) => x.week === 5 ? null : r.total), o => o.v, o => rl(o.x));
    add('Most points, double-points week', each((r, x) => x.week === 5 ? r.total : null), o => o.v, o => rl(o.x));
    const span = o => `${chip(o.series)} ${many ? 'S' + o.n + ' ' : ''}Weeks ${o.from} to ${o.to}`;
    add('Longest win streak, one series', Q.streaks(Q.wonBy), o => o.v, span);
    add('Longest pole streak, one series', Q.streaks(Q.poleBy), o => o.v, span);
    if (fights.length) { const c = fights[0], w = fights[fights.length - 1], row = (l, o) => `<tr><td class=l><b>${l}</b></td><td class=pts>${o.v}</td><td class=l>${nm(o.a)}</td><td class=l>over ${nm(o.b)} · ${chip(o.series)} S${o.n}</td></tr>`; one.push(row('Closest title win (points)', c)); if (w !== c) one.push(row('Biggest title win (points)', w)); }
    const sweep = {}; Q.races.forEach(x => { const r = x.res.find(y => y.finish === 1); if (r && r.pole && r.fl) sweep[r.driver] = (sweep[r.driver] || 0) + 1; });

    // Best season inside each series
    const bySer = SER.map(s => {
      const rs = Q.rows.filter(r => r.series === s.key);
      const line = (label, f, low, fmt) => { const a = rs.map(r => ({ r, v: f(r) })).filter(o => o.v != null && (low || o.v > 0)); if (!a.length) return ''; const m = (low ? Math.min : Math.max)(...a.map(o => o.v)), h = a.filter(o => o.v === m);
        return `<div class=rl><span>${label}</span><em>${h.length > 3 ? h.length + ' drivers tied' : h.map(o => nm(o.r.driver) + (many ? ' S' + o.r.n : '')).join(', ')}</em><b>${fmt ? fmt(m) : m.toLocaleString()}</b></div>`; };
      const W = new Set(Q.races.filter(x => x.series === s.key).map(Q.wonBy).filter(Boolean));
      return `<div class="card rec" style="border-top:3px solid ${s.color}"><h3>${esc(s.name)}</h3>${line('Wins', r => r.wins)}${line('Poles', r => r.poles)}${line('Fast laps', r => r.fl)}${s.key === 'ARCA' ? '' : line('Stage wins', r => r.stageWins)}${line('Top 5s', r => r.top5)}${line('Season pts', r => r.pts)}${s.chase ? line('Chase pts', r => r.chase ? r.chasePts : null) : ''}${line('Avg finish', r => r.starts >= 5 ? r.avg : null, true, v => v.toFixed(1))}<div class=rl><span>Winners</span><em>different drivers</em><b>${W.size}</b></div></div>`;
    }).join('');

    // Tracks
    const tr = {}; Q.races.forEach(x => (tr[x.track] = tr[x.track] || []).push(x));
    const tracks = Object.keys(tr).sort().map(t => { const xs = tr[t].sort((a, b) => a.n - b.n || a.week - b.week);
      const laps = SER.map(s => { const q = xs.filter(x => x.series === s.key).flatMap(x => x.res).filter(r => r.qual).sort((a, b) => a.qual - b.qual)[0]; return q ? `<div>${chip(s.key)} <b>${fmtLap(q.qual)}</b> ${nm(q.driver)}</div>` : ''; }).join('');
      return `<tr><td class="l sticky trk"><b>${esc(t)}</b></td><td class=l>${xs.map(x => `<div>${chip(x.series)} ${Q.wonBy(x) ? nm(Q.wonBy(x)) : '<span class=note>Not recorded</span>'}</div>`).join('')}</td><td class=l>${laps || '<span class=note>–</span>'}</td></tr>`; }).join('');

    const nR = Q.races.length, nF = Q.races.filter(x => x.res.filter(r => r.finish != null).length >= 3).length;
    return head('Hall of fame', 'Record Book', `The best marks in LBRL history, worked out from every race result in the league sheet. Break one and it shows up here on its own.`) +
      `<div class="statrow recs">${lead(B.wins, 'Most wins, season')}${lead(B.poles, 'Most poles, season')}${lead(B.fl, 'Most fast laps, season')}${lead(B.stage, 'Most stage wins, season')}${lead(B.pts, 'Most points, season')}</div>
      <h2 class=sec>All-time championships</h2>${titles}
      <h2 class=sec>Season records, all series combined</h2><div class=tgrid>
        ${board('Wins', B.wins)}${board('Poles', B.poles)}${board('Fastest laps', B.fl)}${board('Stage wins', B.stage)}${board('Season points', B.pts, null, 'Before the Chase reset.')}
        ${board('Average finish', pick(t => t.fins >= 10 ? Math.round(t.fin / t.fins * 100) / 100 : null, true), avg2, 'At least 10 recorded starts.')}${board('Top 5s', pick('top5'))}${board('Top 10s', pick('top10'))}
        ${board('Hard chargers', pick('hc'))}${board('Pole, win and fast lap in one race', recTop(Object.entries(sweep).map(([driver, v]) => ({ driver, v }))))}</div>
      <h2 class=sec>Single race and streak records</h2><div class=tblwrap><table class="st recone"><thead><tr><th class=l>Record</th><th>Mark</th><th class=l>Driver</th><th class=l>Where</th></tr></thead><tbody>${one.join('')}</tbody></table></div>
      <h2 class=sec>Season records by series</h2><div class=tgrid>${bySer}</div>
      <h2 class=sec>Track records</h2><div class=tblwrap><table class="st rectrk"><thead><tr><th class="l sticky">Track</th><th class=l>Race winners</th><th class=l>Best qualifying lap (seconds)</th></tr></thead><tbody>${tracks}</tbody></table></div>
      <p class=note>Season 1 race results weren't saved, so its champions and podiums count here but its wins, poles and laps can't. ${nF} of the ${nR} races on file have a full finishing order; the rest have only the winner, pole and fastest lap. Starting spots, qualifying laps and stage finishes weren't saved for most races before the Chase, so stage wins, charges and lap records cover only the races that have them.</p>`;
  }

  /* ---------- router ---------- */
  const parseHash = () => { const segs = (location.hash || '#/').replace(/^#\/?/, '').split('/').map(decodeURIComponent); return { page: segs[0] || '', arg: segs[1] }; };
  async function route(keepScroll) {
    const { page, arg } = parseHash();
    if (page === 'games') return location.replace('/Games/'); // the games have their own site now
    if ((page === 'history' || page === 'trophies' || page === 'records') && !HISTORY) { $app.innerHTML = '<div class=loading><span class=spin></span>Opening the record books</div>'; await loadHistory(); }
    document.querySelectorAll('nav a').forEach(a => a.classList.toggle('on', a.dataset.p === page || (a.dataset.p === 'schedule' && page === 'race') || (a.dataset.p === 'drivers' && page === 'driver') || (a.dataset.p === 'teams' && (page === 'team' || page === 'hq'))));
    const views = { '': home, standings: () => standings(arg), schedule: () => schedule(arg), race: () => race(arg), drivers, driver: () => driver(arg), teams, team: () => team(arg), news: () => news(arg), history: () => history(arg), trophies, records, power: () => power(arg), cotw: cotwPage, hq: () => hq(arg) };
    const warn = SOURCE === 'live' ? '' : `<div class=warn>Showing the backup copy of the league data (${esc(SOURCE.replace(/.*\(|\)/g, ''))}). The live sheet couldn't be reached.</div>`;
    try { $app.innerHTML = warn + (views[page] || home)(); } catch (e) { console.error(e); $app.innerHTML = warn + '<div class=empty>Something went wrong drawing this page.</div>'; }
    if (keepScroll !== true) { const t = page === 'history' && arg && document.getElementById('wbw'); t ? t.scrollIntoView() : window.scrollTo(0, 0); }
    const sel = document.querySelector('nav a.on'); if (sel && sel.scrollIntoView && window.innerWidth < 860) sel.scrollIntoView({ inline: 'center', block: 'nearest' });
  }
  function status() {
    const st = document.getElementById('status');
    st.textContent = SOURCE === 'live' ? 'Live' + (LAST_SYNC ? ' · updated ' + LAST_SYNC.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : '') : 'Backup data';
    st.classList.toggle('live', SOURCE === 'live');
  }
  async function load() {
    try { const d = await loadLive(); SOURCE = 'live'; LAST_SYNC = new Date(); return d; }
    catch (e) { console.warn('Live sheet unavailable, using backup', e); return await loadFallback(); }
  }
  async function init() {
    const getJ = f => fetch(f + '?_=' + Date.now(), { cache: 'no-store' }).then(r => r.json()).catch(() => null);
    const [d, , bios, cars, rk, s3, nums, cotw, s3s] = await Promise.all([load(), loadArticles(), getJ('data/driver-bios.json'), getJ('data/driver-cars.json'), getJ('data/rookies.json'), getJ('data/season3-teams.json'), getJ('data/number-art.json'), getJ('data/cotw.json'), getJ('data/s3-schedule.json')]);
    BIOS = bios; CARS = cars || {}; ROOKIES = rk; S3 = s3; NUMS = Array.isArray(nums) ? nums : []; COTW = cotw; S3S = s3s; DRAFT = await loadDraft();
    PAST = (await Promise.all((L.pastSeasons || []).map(p => getJ(p.file).then(f => f && { n: seasonNo(p.season), ...shape(f.tabs) })))).filter(Boolean);
    D = d; status(); ticker();
    window.addEventListener('hashchange', () => route());
    await route();
    if (!HISTORY) loadHistory().then(() => { if (/^#\/driver\//.test(location.hash)) route(true); }).catch(() => {});
    // Live refresh: re-read the sheet every minute and redraw if anything changed
    let busy = false;
    const refresh = async () => {
      if (busy || document.hidden || SOURCE !== 'live') return;
      busy = true;
      try {
        const fresh = await loadLive(); LAST_SYNC = new Date();
        const fd = await loadDraft(); const dc = JSON.stringify(fd) !== JSON.stringify(DRAFT); if (fd) DRAFT = fd;
        if (JSON.stringify(fresh) !== JSON.stringify(D)) { D = fresh; ticker(); await route(true); } else if (dc) await route(true);
        status();
      } catch (e) { console.warn('refresh failed', e); } finally { busy = false; }
    };
    setInterval(refresh, 60000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
  }
  init();
})();
