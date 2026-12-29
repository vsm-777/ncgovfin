// Shared facts and wording. A year's record: [year, people, revenue, spending, fund balance $, savings share, cash, debt, tax rate, tax collected, audit code or date, size group].
const $ = i => document.getElementById(i), esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt() + ';');
const LISTS = [['Oct 2022', '2021'], ['Oct 2024', '2023'], ['Oct 2025', '2024'], ['Sept 2026', '2025']];
const nf = new Intl.NumberFormat('en-US');
const usd = v => v == null ? '–' : (v < 0 ? '-' : '') + (a => a >= 1e9 ? '$' + (a / 1e9).toFixed(2) + ' billion' : a >= 1e6 ? '$' + (a / 1e6).toFixed(1) + ' million' : '$' + nf.format(a))(Math.abs(v));
const short = v => (v < 0 ? '-' : '') + (a => a >= 1e9 ? '$' + (a / 1e9).toFixed(1) + 'B' : a >= 1e6 ? '$' + (a / 1e6).toFixed(a < 1e7 ? 1 : 0) + 'M' : a >= 1e3 ? '$' + Math.round(a / 1e3) + 'K' : '$' + a)(Math.abs(v));
// at most four digits, for narrow bars
const tiny = v => (v < 0 ? '-' : '') + (a => { const [n, z] = a >= 1e9 ? [a / 1e9, 'B'] : a >= 1e6 ? [a / 1e6, 'M'] : a >= 1e4 ? [a / 1e3, 'K'] : [a, '']; return z ? n.toFixed(n < 10 ? 2 : n < 100 ? 1 : 0) + z : nf.format(n); })(Math.abs(v));
const full = v => v == null ? '–' : (v < 0 ? '-$' : '$') + nf.format(Math.abs(v)), pct = v => v == null ? '–' : (Math.abs(v) >= 1 ? nf.format(Math.round(v * 100)) : (v * 100).toFixed(1)) + '%', cents = v => v == null ? '–' : '$' + v.toFixed(4).replace(/0{1,2}$/, ''), int = v => v == null ? '–' : nf.format(v);
// i: position in the record. f: in text, s: on the chart, tab: in the table. peer: compare with places of similar size.
const M = [
  { t: 'Savings', i: 5, f: pct, s: pct, tab: pct, peer: 1, d: 'Fund balance available at June 30, as a share of a year of General Fund spending. It is the state’s measure of money that was left over and not legally tied up, though some may already be set aside for next year or for projects. 100% is about one year of spending.' },
  { t: 'Revenue', i: 2, f: usd, s: short, tab: full, d: 'General Fund revenue: money coming in for everyday services.' },
  { t: 'Spending', i: 3, f: usd, s: short, tab: full, d: 'General Fund spending on everyday services.' },
  { t: 'Cash', i: 6, f: usd, s: short, tab: full, d: 'Cash and investments at June 30. Some of it may already be set aside.' },
  { t: 'Debt', i: 7, f: usd, s: short, tab: full, d: 'The debt listed in the state’s viewer: bonds backed by taxes, bonds paid from fees, leases and installment purchases. For 2018, 2023 and 2024 the viewer leaves many places blank instead of showing zero.' },
  { t: 'Tax rate', i: 8, f: cents, s: cents, c: v => (Math.round(v * 1000 + 1e-6) / 10).toFixed(1) + '¢', tab: cents, peer: 1, d: 'Property tax per $100 of assessed value.' },
  { t: 'Tax collected', i: 9, f: pct, s: pct, tab: pct, peer: 1, d: 'Share of the property tax that was collected.' },
  { t: 'Population', i: 1, f: int, s: int, c: tiny, tab: int, d: 'Population as listed by the state.' }];
const YEARS = Array.from({ length: 14 }, (_, k) => 2012 + k);
let D = [];
const med = a => { a = a.filter(x => x != null).sort((x, y) => x - y); const n = a.length; return n < 5 ? null : n % 2 ? a[n >> 1] : (a[n / 2 - 1] + a[n / 2]) / 2; };
const rec = (u, f) => u.y.find(z => z[0] === f), last = (u, i) => [...u.y].reverse().find(y => y[i] != null), byId = id => D.find(u => u.id === id);
const peerIn = (u, i, y) => med(D.filter(x => x.k === u.k).map(x => { const r = rec(x, y[0]); return r && r[11] === y[11] ? r[i] : null; }));
const group = (k, G) => { const g = G.replace(/^(No )?Electric /, '').replace(' and Below', ' people or fewer').replace(/ (and|or) Above/, ' people or more').replace(/^Below (.*)/, 'fewer than $1 people'); return (k === 'c' ? 'counties' : 'towns') + ' with ' + g + (/people/.test(g) ? '' : ' people') + (k === 'c' ? '' : /^No/.test(G) ? ' and no city electric system' : ' and a city electric system'); };
const day = s => new Date(s + 'T12:00').toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
const low = y => y[3] > 0 && y[5] != null && y[4] / y[3] > 1.5 * y[5] && y[4] / y[3] - y[5] > .1, odd = y => y[3] > 0 && y[5] != null && y[5] > 1.5 * y[4] / y[3] && y[5] - y[4] / y[3] > .25;

function notes(u, m) {                        // the small print under a chart
  const f = [], n = u.y.length, G = new Set(u.y.map(q => q[11])), Y = u.y.map(q => q[m.i]);
  if (m.peer && u.y.some(y => peerIn(u, m.i, y) != null)) f.push(`Lines across the bars: the middle value among ${group(u.k, u.y[n - 1][11])}${G.size > 1 ? ' (the state moved it between size groups, and each year uses that year’s group)' : ''}.`);
  if (Y.includes(null) || n < 14) f.push('A dash means the state’s viewer has no number.');
  const o = m.i === 5 ? u.y.filter(odd).map(q => q[0]) : [], z = m.i === 5 ? u.y.filter(low).map(q => q[0]) : [];
  if (o.length) f.push(`${o.join(', ')}: the state divides by net spending, which leaves out some borrowed money, so this percentage is much higher than fund balance divided by spending.`);
  if (z.length) f.push(`${z.join(', ')}: the state divides by net spending, which adds money moved to other funds, so this percentage is much lower than fund balance divided by spending.`);
  if (m.i === 9 && Y.some(v => v != null && (v > 1.01 || v < .6))) f.push('A value this unusual may be a reporting error. It is shown as the state’s viewer has it.');
  return f.join(' ');
}
// Due dates: Oct 31, except Jan 31, 2021 for 2020 (COVID extension) and Dec 31 from 2025 on.
const due = f => f === 2020 ? '2021-01-31' : f >= 2025 ? f + '-12-31' : f + '-10-31';
const SEEN = { 2019: 'June 1, 2020', 2020: 'Oct 1, 2021', 2021: 'Sept 15, 2022' };
function audit(y) {                           // {date?, late, t: first line, m: second line}
  const f = y[0], a = y[10];
  if (a === 'W' || a === 'V') return { t: 'No audit required' };
  if (a === 'U') return { t: 'Received', m: 'The date isn’t clear.' };
  if (a === 'D') return { t: 'No audit', m: 'The town’s charter was dissolved June 30, 2022.' };
  if (a === 'G') return { t: 'No date as of Sept 15, 2022', m: 'An earlier copy of the state’s page showed one that was later removed.' };
  if (a === 'N' || !a) return { t: 'Not received', m: 'As of ' + (SEEN[f] || 'Dec 15, 2026') };
  const d = a.slice(0, 10), after = Math.round((Date.parse(d) - Date.parse(due(f))) / 864e5), mo = Math.floor(after / 30.44), yr = Math.floor(after / 365.25);
  if (a.endsWith('r')) return { date: d, t: day(d), m: 'Re-issued, so this may not be the date the state first got it.' };
  if (after <= 0) return { date: d, t: day(d), m: 'By the due date' };
  if (f === 2025 && d <= '2026-02-12') return { date: d, t: day(d), m: 'After Dec 31. It may have been on time, since places that needed a Single Audit could get until Feb 12.' };
  if (after <= 31) return { date: d, t: day(d), m: 'Within a month after it was due' };
  return { date: d, late: 1, t: day(d), m: `More than ${yr ? yr + (yr > 1 ? ' years' : ' year') : mo < 2 ? 'a month' : mo + ' months'} after it was due` };
}
function why(u) {
  const area = { g: 'general fund', w: 'water and sewer', i: 'internal controls' }, w = u.w;
  return !w ? '' : w === 'N' ? 'State’s reason: 2025 audit not submitted by June 30, 2026.' : w[0] === 'C' ? 'State’s reason: audit review found concerns (' + [...w.slice(1)].map(c => area[c]).join(', ') + ').' : w === '?' ? 'See the state’s list for the reason.' : 'State’s reason: ' + w[0].toLowerCase() + w.slice(1) + '.';
}
const norm = s => s.toLowerCase().replace(/-/g, ' ').replace(/[^a-z0-9 ]/g, '').replace(/\bst /g, 'saint ').replace(/\bmt /g, 'mount ');
function search(text) {
  const q = norm(text.trim().replace(/[,\s]+(nc|n\.c\.|north carolina)$/i, '')), q2 = q.replace(/^(the )?(town|city|village) of /, '').replace(/ village$/, '');
  return !q ? [] : D.filter(u => norm(u.n).includes(q) || norm(u.n).includes(q2)).sort((a, b) => norm(b.n).startsWith(q) - norm(a.n).startsWith(q) || a.n.localeCompare(b.n)).slice(0, 8);
}
// Downloads
const cell = v => v == null ? '' : /[",\n]/.test(v) ? '"' + String(v).replace(/"/g, '""') + '"' : v, csv = r => r.map(x => x.map(cell).join(',')).join('\n') + '\n';
const HEAD = ['name', 'type', 'fiscal_year', 'population', 'gf_revenues', 'gf_expenditures', 'fund_balance_available', 'fund_balance_share_of_net_spending', 'cash_investments', 'total_debt', 'tax_rate_per_100', 'tax_share_collected', 'audit_received', 'audit_status', 'audit_status_as_of'];
const ASOF = { 2019: '2020-06-01', 2020: '2021-10-01', 2021: '2022-09-15' }, ST = { W: 'not required', V: 'not required', G: 'no date (an earlier one was removed)', D: 'charter dissolved', U: 'received, date unknown', N: 'not received' }, kind = u => u.k === 'c' ? 'county' : 'municipality';
const rows = u => u.y.map(y => { const a = y[10], d = a && a.length > 1; return [u.n, kind(u), ...y.slice(0, 10), d ? a.slice(0, 10) : null, y[0] < 2019 ? null : d ? (a.endsWith('r') ? 'received (re-issued)' : 'received') : ST[a || 'N'], y[0] < 2019 ? null : a === 'V' ? '2022-10-31' : ASOF[y[0]] || '2026-12-15']; });
const FILES = {
  one: u => [u.id + '-finances.csv', csv([HEAD, ...rows(u)])],
  all: () => ['nc-local-finances-2012-2025.csv', csv([HEAD, ...D.flatMap(rows)])],
  list: () => ['nc-unit-assistance-list-history.csv', csv([['name', 'type', ...LISTS.map(l => 'on_list_based_on_fy' + l[1])], ...D.filter(u => u.l.some(x => x)).map(u => [u.n, kind(u), ...u.l])])]
};
