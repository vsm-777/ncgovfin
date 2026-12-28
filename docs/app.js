{
gsap.registerPlugin(ScrollTrigger);
const STILL = matchMedia('(prefers-reduced-motion:reduce)').matches, OUT = 'expo.out', DEMO = 'leland';
let U = null, mi = 0, relief, dl = null, lenis = null, homeReady = false, redraw = () => {}, parked = [], mine = [];
const dur = s => STILL ? 0 : s;

// ---------- bar chart. Always fourteen slots, so changing the measure moves the same bars.
const ruler = document.createElement('canvas').getContext('2d');
const wide = (t, px = 13) => { ruler.font = `600 ${px}px "NC Sans","Hanken Grotesk",sans-serif`; return ruler.measureText(t).width; };
// Every bar gets its number: written in full if that fits its slot, then shortened, then turned on its side.
function labels(m, Y, w) {
  for (const f of [m.s, m.c].filter(Boolean)) { const T = Y.map(v => v == null ? '–' : f(v)), W = Math.max(...T.map(t => wide(t))); if (W + 7 <= w) return { T, up: false, room: 26 }; }
  const T = Y.map(v => v == null ? '–' : (m.c || m.s)(v)); return { T, up: true, room: Math.max(...T.map(t => wide(t, 12))) + 14 };
}
function bars(svg, u, m, o = {}) {
  const W = svg.clientWidth, H = svg.clientHeight; if (!W) return;
  const Y = YEARS.map(f => rec(u, f)?.[m.i] ?? null), P = YEARS.map(f => { const r = rec(u, f); return m.peer && r ? peerIn(u, m.i, r) : null; }), vals = [...Y, ...P].filter(v => v != null);
  const w = W / 14, { T: text, up, room } = labels(m, Y, w), hi = Math.max(...vals, 0) || 1, lo = Math.min(...vals, 0), t = room, b = 30, y = v => t + (hi - v) / (hi - lo) * (H - t - b), bw = Math.min(w * .74, 62), end = Y.findLastIndex(v => v != null), four = w >= 37;
  if (!svg.firstChild) svg.innerHTML = YEARS.map(() => '<rect/>').join('') + YEARS.map(() => '<line class="peer"/>').join('') + '<line class="base"/>' + YEARS.map(() => '<text class="v"></text>').join('') + YEARS.map(() => '<text text-anchor="middle"></text>').join('');
  const R = [...svg.querySelectorAll('rect')], L = [...svg.querySelectorAll('.peer')], T = [...svg.querySelectorAll('text')], z = y(0), first = !svg.dataset.on, d = dur(o.now ? 0 : first ? 1 : .6);
  gsap.killTweensOf([...R, ...L, ...T]);
  gsap.set(svg.querySelector('.base'), { attr: { x1: 0, x2: W, y1: z, y2: z } });
  YEARS.forEach((f, k) => {
    const x = k * w + w / 2, v = Y[k], top = v == null ? z : Math.min(y(v), z), h = v == null ? 0 : Math.max(Math.abs(y(v) - z), 1.5), delay = first && !STILL && !o.now ? Math.pow(k / 13, .8) * .45 : 0;
    R[k].setAttribute('class', k === end ? 'now' : ''); R[k].innerHTML = v == null ? '' : `<title>${f}: ${esc(m.f(v))}</title>`;
    if (first) gsap.set(R[k], { attr: { x: x - bw / 2, width: bw, y: z, height: 0 } });
    gsap.to(R[k], { attr: { x: x - bw / 2, width: bw, y: top, height: h }, duration: d, delay, ease: OUT });
    const p = P[k], l = L[k]; if (p == null) gsap.to(l, { opacity: 0, duration: dur(.15) });
    else { const shown = +gsap.getProperty(l, 'opacity') && l.hasAttribute('x1') && l.dataset.p; if (!shown) gsap.set(l, { attr: { x1: x - w * .46, x2: x - w * .46, y1: y(p), y2: y(p) } }); l.dataset.p = 1;
      gsap.to(l, { opacity: 1, attr: { x1: x - w * .46, x2: x + w * .46, y1: y(p), y2: y(p) }, duration: dur(o.now ? 0 : .55), delay: shown || o.now || STILL ? 0 : .25 + k * .028, ease: OUT }); }
    if (p == null) delete l.dataset.p;
    // the number always sits on its own bar; a halo keeps it readable where a comparison line passes behind it
    const a = T[k], c = T[14 + k], side = up && v != null, ax = side ? x + 4 : x, ay = top - 7; a.textContent = text[k];
    a.setAttribute('x', ax); a.setAttribute('y', ay); a.setAttribute('text-anchor', side ? 'start' : 'middle'); a.style.fontSize = side ? '12px' : '13px'; side ? a.setAttribute('transform', `rotate(-90 ${ax} ${ay})`) : a.removeAttribute('transform');
    gsap.set(a, { opacity: 0 }); gsap.to(a, { opacity: 1, duration: dur(o.now ? 0 : .3), delay: STILL || o.now ? 0 : delay + (first ? .4 : .22) });
    c.textContent = four ? f : '’' + String(f).slice(2); c.setAttribute('x', x); c.setAttribute('y', H - 8);
  });
  svg.dataset.on = 1; const N = last(u, m.i); svg.setAttribute('aria-label', N ? `${m.t} for ${u.n}, by year. Latest: ${m.f(N[m.i])} in ${N[0]}.` : `${m.t} for ${u.n}: nothing reported.`);
}

// ---------- audit arrival lines: a year-long axis from June 30, when the budget year ends
const off = (f, d) => (Date.parse(d) - Date.parse(f + '-06-30')) / (Date.parse(f + 1 + '-06-30') - Date.parse(f + '-06-30'));
function tracks(el, u) {
  const Y = u.y.filter(y => y[0] >= 2019).reverse(), ticks = [['June 30', 0], ['Sept 30', 25.2], ['Dec 31', 50.4], ['Mar 31', 75.1], ['June 30', 100]];
  el.className = 'box'; el.innerHTML = !Y.length ? '<p>No years from 2019 on.</p>' : '<div class="keys mini"><span class="kdot">Audit arrived</span><span class="kdue">Due date</span></div><div class="scale" aria-hidden="true"><div>' + ticks.map(([t, x], i) => `<span class="${i % 2 ? 'odd' : ''}" style="left:${x}%">${t}</span>`).join('') + '</div></div><div class="tracks">' + Y.map(y => {
    const a = audit(y), f = y[0], n = a.date ? off(f, a.date) : null, x = n == null ? 0 : Math.min(Math.max(n, 0), 1) * 100, c = a.late ? 'l' : '';
    return `<div><b>${f}</b><div class="tr" aria-hidden="true"><u style="left:${off(f, due(f)) * 100}%"></u>${n == null ? '' : `<i class="${c}" style="width:${x}%"></i>` + (n > 1 ? '<em>later</em>' : `<s class="${c}" style="left:${x}%"></s>`)}</div><span>${esc(a.t)}${a.m ? `<small class="${a.late ? 'late' : ''}">${esc(a.m)}</small>` : ''}</span></div>`; }).join('') + '</div>';
}
function drawTracks(el) {
  if (STILL) return; const I = el.querySelectorAll('.tr i'), S = el.querySelectorAll('.tr s,.tr em'); gsap.killTweensOf([...I, ...S]);
  gsap.fromTo(I, { scaleX: 0 }, { scaleX: 1, duration: .8, ease: 'power3.out', stagger: { amount: .3, ease: 'power1.out' } }); gsap.fromTo(S, { opacity: 0, scale: .3 }, { opacity: 1, scale: 1, duration: .3, ease: 'power3.out', stagger: { amount: .3, ease: 'power1.out' }, delay: .5 });
}

// ---------- search boxes
document.querySelectorAll('[data-find]').forEach(box => {
  const n = box.dataset.find;
  box.innerHTML = `<form role="search"><label class="lbl" for="q-${n}">Town or county</label><input id="q-${n}" type="text" autocomplete="off" spellcheck="false" placeholder="${n === 'bar' ? 'Another town or county' : 'Type a town or county'}" role="combobox" aria-expanded="false" aria-controls="hits-${n}" aria-autocomplete="list"><button type="submit">Look up</button></form><ul id="hits-${n}" role="listbox" aria-label="Matches" data-lenis-prevent hidden></ul>`;
  const q = box.querySelector('input'), ul = box.querySelector('ul'); let hits = [], at = 0;
  const list = open => { ul.hidden = !open; q.setAttribute('aria-expanded', !!open); q.setAttribute('aria-activedescendant', open && hits.length ? `${n}-${at}` : ''); ul.innerHTML = hits.length ? hits.map((u, k) => `<li role="option" id="${n}-${k}" data-u="${u.id}" aria-selected="${k === at}">${esc(u.n)}<span>${u.k === 'c' ? 'County' : 'Town or city'}</span></li>`).join('') : '<li role="option" aria-selected="false">No town or county by that name</li>'; };
  const go = u => { q.value = ''; hits = []; list(false); q.blur(); open(u); };
  q.addEventListener('input', () => { hits = search(q.value); at = 0; list(q.value.trim()); });
  q.addEventListener('keydown', e => { if (e.key === 'Escape') return list(false); if (!hits.length) return; if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); at = (at + (e.key === 'ArrowDown' ? 1 : hits.length - 1)) % hits.length; list(true); } });
  box.querySelector('form').addEventListener('submit', e => { e.preventDefault(); if (ul.hidden && q.value.trim()) { hits = search(q.value); at = 0; return list(true); } if (hits.length) go(hits[at]); else if (q.value.trim()) list(true); else q.focus(); });
  ul.addEventListener('click', e => { const l = e.target.closest('[data-u]'); if (l) go(byId(l.dataset.u)); });
  document.addEventListener('pointerdown', e => { if (!box.contains(e.target)) list(false); });
});

// ---------- moving between the landing page and a place
const SECTIONS = ['what-this-is', 'state-list', 'how-it-was-checked'];
const open = u => { if (location.hash.slice(1) === u.id) route(); else location.hash = u.id; };
const top = () => lenis ? lenis.scrollTo(0, { immediate: true, force: true }) : scrollTo(0, 0);
// straight to a section: again once the fonts are in, since they change the heights above it
function land(h) { const go = () => { if (location.hash.slice(1) !== h) return; $(h).scrollIntoView(); lenis?.resize(); lenis?.scrollTo(scrollY, { immediate: true, force: true }); }; go(); requestAnimationFrame(go); if (document.fonts.status !== 'loaded') document.fonts.ready.then(() => { ScrollTrigger.refresh(); go(); }); }
// the browser's Back button returns to the spot that was being read; links start at the top
let spot = 0, linked = false; addEventListener('scroll', () => { if (document.body.dataset.view === 'home' && homeReady) spot = scrollY; }, { passive: true });
const again = y => () => { home(); const go = () => lenis ? (lenis.resize(), lenis.scrollTo(y, { immediate: true, force: true })) : scrollTo(0, y); go(); requestAnimationFrame(go); };
function route(e, first) {
  const h = location.hash.slice(1), u = byId(h), want = u ? 'place' : 'home', was = document.body.dataset.view, back = !linked && was !== 'home' && homeReady; linked = false;
  if (back && !u && h !== 'download') return swap(again(spot));
  if (!u && SECTIONS.includes(h)) { if (was === 'home' && homeReady && !first) { lenis?.resize(); return lenis ? lenis.scrollTo($(h)) : $(h).scrollIntoView(); } return swap(() => { home(); land(h); }); }
  if (u) swap(() => { document.body.dataset.view = want; place(u); top(); $('name').focus({ preventScroll: true }); });
  else if (h === 'download') { if (was !== 'get') swap(() => { hush(); document.body.dataset.view = 'get'; document.title = 'Download the data'; picker(); top(); }); }
  else if (was !== 'home') swap(() => { home(); top(); }); else if (h === 'home' || !h) lenis ? lenis.scrollTo(0) : scrollTo({ top: 0, behavior: STILL ? 'auto' : 'smooth' });
}
document.addEventListener('click', e => { const l = e.target.closest('a[href^="#"]'); linked = !!l; if (l && l.getAttribute('href') === location.hash) { e.preventDefault(); route(); } });
function swap(f) { if (STILL || !document.startViewTransition) f(); else { const t = document.startViewTransition(f); t.ready.catch(() => {}); t.finished.catch(() => {}); } }
function home() { document.body.dataset.view = 'home'; mine.forEach(t => t.kill()); mine = []; parked.forEach(t => t.enable(false)); parked = []; document.title = 'NC town and county finances'; if (!homeReady) landing(); relief?.size(); relief?.draw(); redraw(); ScrollTrigger.refresh(); nudge(); }

// the landing page's scroll triggers rest while it is hidden, or they would fire unseen
function hush() { mine.forEach(t => t.kill()); mine = []; if (!parked.length) { parked = ScrollTrigger.getAll(); parked.forEach(t => t.disable(false)); } }

// ---------- one place
function place(u) {
  hush();
  const y1 = u.y[u.y.length - 1][0], p = last(u, 1), s = last(u, 5); U = u; document.title = u.n + ' finances';
  $('name').textContent = u.n;
  const mid = s && peerIn(u, 5, s);
  $('say').textContent = s ? (s[5] < 0 ? `At the end of June ${s[0]}, ${u.n}’s available fund balance was below zero (${pct(s[5])} of a year’s spending).` : `At the end of June ${s[0]}, ${u.n} had ${pct(s[5])} of a year’s spending saved.`) + (mid == null ? '' : ` The middle value for ${u.k === 'c' ? 'counties' : 'towns'} in its size group was ${pct(mid)}.`) : 'The state’s viewer has no savings figure for this place.';
  $('sub').textContent = (u.k === 'c' ? 'County' : 'Town or city') + (p ? `, ${int(p[1])} people in ${p[0]}` : '') + (y1 < 2025 ? `. The state’s viewer has nothing after ${y1}.` : '');
  const sp = $('spot'); sp.toggleAttribute('hidden', u.k !== 'c'); if (u.k === 'c') { sp.setAttribute('aria-label', `Where ${u.n} is in North Carolina`); sp.querySelectorAll('path').forEach(q => q.classList.toggle('me', q.dataset.u === u.id)); sp.append(sp.querySelector('.me')); }
  menu(); chart(true); tracks($('audits'), u);
  $('road').innerHTML = LISTS.flatMap(([d, f], k) => [[d.slice(-4), u.l[k] ? 'on' : '', u.l[k] ? 'On the list' : 'Not on the list', `${d}, based on ${f} audits`, k === 3 ? why(u) : ''], ...(k ? [] : [['2023', 'un', 'List not found', 'Based on 2022 audits', '']])]).map(r => `<div class="${r[1]}"><i></i><b>${r[0]}</b><span>${r[2]}</span><span>${r[3]}</span>${r[4] ? `<span>${esc(r[4])}</span>` : ''}</div>`).join('');
  $('years').innerHTML = '<thead><tr><th>Year</th>' + M.map(m => `<th>${m.t}</th>`).join('') + '<th>Fund balance</th></tr></thead><tbody>' + [...u.y].reverse().map(y => `<tr><td>${y[0]}</td>` + M.map(m => `<td>${esc(m.tab(y[m.i]))}</td>`).join('') + `<td>${full(y[4])}</td></tr>`).join('') + '</tbody>';
  if (!STILL) { const r = gsap.fromTo('#road i', { scale: 0 }, { scale: 1, duration: .5, ease: OUT, stagger: .06, paused: true }); mine.push(ScrollTrigger.create({ trigger: '#road', start: 'top 85%', once: true, onEnter: () => r.play() })); mine.push(ScrollTrigger.create({ trigger: '#audits', start: 'top 78%', once: true, onEnter: () => drawTracks($('audits')) })); requestAnimationFrame(() => ScrollTrigger.refresh()); }
}
function menu() {
  $('menu').innerHTML = M.map((m, k) => { const a = last(U, m.i), q = a && rec(U, a[0] - 1), v = q && q[m.i]; return `<button data-k="${k}" aria-pressed="${k === mi}"><b>${m.t}</b><strong>${a ? esc(m.f(a[m.i])) : '–'}</strong><small>${a ? `${a[0]}. ` + (v == null ? `No number for ${a[0] - 1}` : `${esc(m.f(v))} in ${a[0] - 1}`) : 'Not reported'}</small></button>`; }).join('');
}
function chart(fresh) { const m = M[mi], s = $('chart'); if (fresh) { gsap.killTweensOf(s.querySelectorAll('*')); s.innerHTML = ''; delete s.dataset.on; } $('cap').textContent = m.d; $('ctitle').textContent = m.t + (m.i === 5 ? ', as a share of a year’s spending' : m.i === 8 ? ', per $100 of assessed value' : m.i === 9 ? ', share of the bill' : ''); $('foot').textContent = notes(U, m); bars(s, U, m); }
$('menu').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; mi = +b.dataset.k; for (const x of $('menu').children) x.setAttribute('aria-pressed', x === b); chart(); });

// ---------- landing page
// anything on screen that is still waiting for its cue starts once scrolling stops, so nothing rests empty
const waiting = []; let calm; const settle2 = () => { if (document.body.dataset.view === 'home') waiting.forEach(f => f()); };
const nudge = () => { clearTimeout(calm); calm = setTimeout(settle2, 170); }; addEventListener('scroll', nudge, { passive: true }); addEventListener('resize', nudge);
const seen = (el, part = .12) => { const r = el.getBoundingClientRect(); return Math.min(r.bottom, innerHeight) - Math.max(r.top, 0) > r.height * part; };
function landing() {
  homeReady = true;
  // the map
  const V = {}, C = D.filter(u => u.k === 'c'); for (const u of C) V[u.id] = YEARS.map(f => rec(u, f)?.[5] ?? null);
  const mids = YEARS.map((_, k) => med(C.map(u => V[u.id][k]))), name = id => byId(id).n, tip = $('tip'), at = $('year');
  relief = new Relief($('map'), SHAPES, V);
  const s = { y: 13, lift: 1, tilt: 1 }; let tl, held = null;
  const say = k => { $('yr').textContent = YEARS[k]; at.setAttribute('aria-valuetext', String(YEARS[k])); $('mapsay').innerHTML = `Each block is a county. Taller means more savings. In <b>${YEARS[k]}</b> the middle county had <b>${pct(mids[k])}</b> of a year’s spending put away${k ? `, compared with ${pct(mids[0])} in 2012` : ''}.${C.some(u => V[u.id][k] == null) ? ' Gray means no number.' : ''}`; };
  const label = id => { const v = id && relief.value(id); relief.hover = id; if (!id) { tip.style.opacity = 0; return; } const p = relief.peak(id), w = relief.W; tip.innerHTML = `<b>${esc(name(id))}</b> ${v == null ? 'no number' : pct(v)}`; const half = tip.offsetWidth / 2 + 6; tip.style.left = Math.min(Math.max(p[0], half), w - half) + 'px'; tip.style.top = Math.max(p[1], 44) + 'px'; tip.style.opacity = 1; };
  const paint = () => { relief.year = s.y; relief.lift = s.lift; relief.tilt = s.tilt; at.value = 2012 + s.y; if (held) label(held); relief.draw(); };
  const clear = () => { held = null; label(null); relief.draw(); };
  const icon = on => { $('play').innerHTML = on ? '<svg width="14" height="16" aria-hidden="true"><path d="M2 1h3v14H2zM9 1h3v14H9z" fill="currentColor"/></svg>' : '<svg width="14" height="16" aria-hidden="true"><path d="M2 1l12 7-12 7z" fill="currentColor"/></svg>'; $('play').setAttribute('aria-label', on ? 'Pause' : 'Play the years'); };
  const run = from => { gsap.killTweensOf(s); tl?.kill(); clear(); s.y = from; icon(true); tl = gsap.to(s, { y: 13, duration: Math.max((13 - from) * .5, .3), ease: 'none', onUpdate: () => { say(Math.round(s.y)); paint(); }, onComplete: () => { icon(false); tl = null; } }); };
  const stop = () => { if (tl) { tl.kill(); tl = null; } s.lift = s.tilt = 1; icon(false); };
  // the handle glides: it follows the drag exactly, then settles on the nearest year
  const settle = k => { stop(); gsap.killTweensOf(s); k = Math.min(Math.max(k, 0), 13); say(k); gsap.to(s, { y: k, duration: dur(.4), ease: 'power3.out', onUpdate: paint }); };
  $('play').addEventListener('click', () => tl ? settle(Math.round(s.y)) : run(s.y > 12.9 ? 0 : s.y));
  at.addEventListener('input', () => { stop(); gsap.killTweensOf(s); held = null; label(null); s.y = at.value - 2012; say(Math.round(s.y)); paint(); });
  at.addEventListener('change', () => settle(Math.round(s.y)));
  at.addEventListener('keydown', e => { const g = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -5, PageUp: 5, Home: -13, End: 13 }[e.key]; if (g) { e.preventDefault(); settle(+$('yr').textContent - 2012 + g); } });
  const c = $('map'), where = e => { const r = c.getBoundingClientRect(); return relief.pick(e.clientX - r.left, e.clientY - r.top); };
  c.addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; const id = where(e); c.style.cursor = id ? 'pointer' : 'default'; if (id !== held && !tl) { held = id; label(id); relief.draw(); } });
  c.addEventListener('pointerleave', () => { if (!tl) clear(); });
  c.addEventListener('click', e => { const id = where(e); if (!id) return clear(); if (e.pointerType === 'touch' && held !== id) { stop(); held = id; label(id); relief.draw(); } else open(byId(id)); });
  new ResizeObserver(() => { if (held) label(held); }).observe(c);
  if (STILL) { say(13); icon(false); paint(); }
  else {                                      // opening: a flat map leans back, the counties rise, then the years play
    s.y = 0; s.lift = 0; s.tilt = 0; say(0); icon(true); paint();
    tl = gsap.timeline({ onUpdate: paint }).to(s, { tilt: 1, duration: 1.5, ease: 'power3.inOut' }, .25).to(s, { lift: 1, duration: 1.9, ease: 'power1.inOut' }, .8).to(s, { y: 13, duration: 6.2, ease: 'none', onUpdate: () => say(Math.round(s.y)) }, 2.7).add(() => { icon(false); tl = null; });
  }

  // what the site is, shown with one town
  const u = byId(DEMO), a = u.y[0], z = u.y[u.y.length - 1], svg = document.querySelector('#fig0 svg'), mid = peerIn(u, 5, z);
  const S = [['Fourteen years on one screen', `${u.n}’s revenue for everyday services went from ${usd(a[2])} in ${a[0]} to ${usd(z[2])} in ${z[0]}. Its population went from ${int(a[1])} to ${int(z[1])}.`, 'Revenue'],
    ['Next to places its size', `The black lines are the middle value for towns of a similar size. In ${z[0]}, ${u.n} had ${pct(z[5])} of a year’s spending saved, and the middle was ${pct(mid)}.`, 'Savings, as a share of a year’s spending'],
    ['When each audit arrived', 'Every line starts at the end of the budget year and stops on the day the audit reached the state. The upright mark is the due date.', 'Audits, June 30 to arrival']];
  $('steps').innerHTML = S.map((q, k) => `<div data-s="${k}"><h2 style="font-size:clamp(30px,3.3vw,46px)">${q[0]}</h2><p class="num">${esc(k === 1 && matchMedia('(prefers-color-scheme:dark)').matches && document.documentElement.dataset.theme !== 'light' || k === 1 && document.documentElement.dataset.theme === 'dark' ? q[1].replace('black', 'white') : q[1])}</p></div>`).join('');
  tracks($('demotracks'), u); let step = -1;
  // the audit figure switches to dates only when the full rows don't fit the space
  const fit = () => { const b = $('demotracks'), room = $('fig1').clientHeight; b.classList.remove('tight'); if (b.offsetHeight <= room) return; b.classList.add('tight'); b.style.setProperty('--row', Math.max(20, Math.floor((room - b.querySelector('.tracks').offsetTop - 2) / b.querySelectorAll('.tracks>div').length)) + 'px'); };
  const scene = k => { if (k === step || document.body.dataset.view !== 'home') return; step = k; $('stagecap').textContent = `${u.n}. ${S[k][2]}`; $('fig0').setAttribute('aria-hidden', k === 2); $('fig1').setAttribute('aria-hidden', k !== 2); if (k < 2) bars(svg, u, M[k ? 0 : 1]); else { fit(); drawTracks($('demotracks')); } };
  const parts = [...document.querySelectorAll('#steps>div')], now = rested => {
    // with the figure stacked on top, it changes as the next text comes into view below it
    const b = document.querySelector('.stage').getBoundingClientRect().bottom, line = getComputedStyle(document.querySelector('.demo')).display === 'flex' ? b + (innerHeight - b) * .85 : innerHeight * .55;
    const k = Math.max(parts.findLastIndex(el => el.getBoundingClientRect().top + parseFloat(getComputedStyle(el).paddingTop) < line), 0);
    // nothing plays until the figure itself is about half in view, or it would finish unseen
    if (step < 0) { $('stagecap').textContent = `${u.n}. ${S[k][2]}`; const f = $('fig0').getBoundingClientRect(); if (!(STILL || rested === true) && (f.top + f.height * .5 > innerHeight || f.bottom - f.height * .4 < 0)) return; }
    scene(k); };
  waiting.push(() => { if (step < 0 && seen($('fig0'), .05)) now(true); });
  const rest = () => { if (document.body.dataset.view !== 'home') return; step = -1; gsap.killTweensOf(svg.querySelectorAll('*')); svg.innerHTML = ''; delete svg.dataset.on; };
  redraw = () => { fit(); if (step >= 0 && step < 2) bars(svg, u, M[step ? 0 : 1], { now: 1 }); const r = document.querySelector('.demo').getBoundingClientRect(); if (r.top < innerHeight && r.bottom > 0) now(); };
  ScrollTrigger.create({ trigger: '.demo', start: 'top bottom', end: 'bottom top', onUpdate: () => now(), onEnter: () => now(), onEnterBack: () => now(), onLeave: rest, onLeaveBack: rest });

  // the state's list: one square per place
  const on = LISTS.map((_, k) => D.filter(q => q.l[k])), all4 = q => q.l.every(x => x), joined = D.filter(q => q.l[3] && !q.l[2]).length, left = D.filter(q => q.l[2] && !q.l[3]).length;
  $('k1').textContent = `On all four lists (${D.filter(all4).length} places)`; $('k2').textContent = `On the 2026 list but not the 2025 one (${joined} places; ${left} came off)`;
  $('cols').innerHTML = LISTS.map((l, k) => { const o = [...on[k].filter(all4), ...on[k].filter(q => !all4(q) && !(k === 3 && !q.l[2])), ...on[k].filter(q => k === 3 && !q.l[2])], c = on[k].filter(q => q.k === 'c').length; return `<div><strong data-n="${on[k].length}">${on[k].length}</strong><h3>${l[0]}</h3><p class="small">${c} counties, ${on[k].length - c} towns</p><div class="sq" aria-hidden="true">${o.map((q, i) => `<i class="${all4(q) ? 'a' : k === 3 && !q.l[2] ? 'n' : ''}" data-u="${q.id}" style="--d:${k * 160 + i * 6}"></i>`).join('')}</div></div>`; }).join('');
  const cols = $('cols'); if (STILL) cols.classList.add('still');
  else { const N = [...cols.querySelectorAll('strong')]; N.forEach(n => n.textContent = '0');
    // each column counts up once its own number is on screen, and starts over after it has left the bottom
    N.forEach((n, k) => { const box = n.parentElement, o = { v: 0 }, set = () => n.textContent = Math.round(o.v); let tw;
      const go = () => { if (tw) return; box.classList.add('in'); tw = gsap.to(o, { v: +n.dataset.n, duration: 1.6, delay: innerWidth > 760 ? k * .16 : 0, ease: 'power2.out', onUpdate: set, onComplete: () => gsap.delayedCall(.8, () => tw && box.classList.add('done')) }); };
      ScrollTrigger.create({ trigger: n, start: 'bottom 94%', onEnter: go, onEnterBack: go }); waiting.push(() => { if (seen(n, .2)) go(); });
      ScrollTrigger.create({ trigger: n, start: 'top bottom', onLeaveBack: () => { tw?.kill(); tw = null; o.v = 0; set(); box.classList.remove('in', 'done'); } }); }); }
  const who = $('who'), idle = who.textContent; let lit = null;
  const follow = id => { if (id === lit) return; lit = id; cols.querySelectorAll('.me').forEach(i => i.classList.remove('me')); cols.classList.toggle('dimmed', !!id); if (!id) { who.textContent = idle; return; } cols.querySelectorAll(`[data-u="${id}"]`).forEach(i => i.classList.add('me')); const q = byId(id), L = LISTS.filter((_, k) => q.l[k]).map(l => l[0]); who.textContent = `${q.n}: on ${L.length === 4 ? 'all four lists' : L.length === 1 ? 'one list, ' + L[0] : L.length + ' lists, ' + L.join(', ').replace(/, ([^,]*)$/, ' and $1')}.`; };
  cols.addEventListener('pointerover', e => { if (e.pointerType !== 'touch') follow(e.target.dataset?.u || null); }); cols.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch') follow(null); });
  cols.addEventListener('click', e => { const id = e.target.dataset?.u; if (!id) return follow(null); if (e.pointerType === 'touch' && lit !== id) follow(id); else open(byId(id)); });

  // the hand check: 100 records, three questions
  $('trio').innerHTML = [[100, 'copied correctly', 'Yearly records from 2021 to 2025, picked at random and compared with the state’s files.'], [97, 'agreed with the audit on spending', 'The same 100 records, compared with each place’s audit report.'], [82, 'agreed with the audit on fund balance', 'Most of the other 18 come from the state counting fund balance its own way, mainly for counties.']].map(([n, t, d]) => `<div><div class="hund" aria-hidden="true">${Array.from({ length: 100 }, (_, i) => `<i class="${i < n ? 'y' : ''}" style="--d:${i}"></i>`).join('')}</div><h3>${n} of 100 ${t}</h3><p>${d}</p></div>`).join('');
  if (STILL) $('trio').classList.add('still'); else { const fill = () => $('trio').classList.add('in'); ScrollTrigger.create({ trigger: '#trio', start: 'top 80%', once: true, onEnter: fill }); waiting.push(() => { if (seen(document.querySelector('.hund'), .2)) fill(); }); }
  hist();
}
function hist() {
  const v = $('pick').querySelector('[aria-pressed=true]').dataset.v, q = $('narrow').value.trim().toLowerCase(), r = D.filter(u => (v === 'all4' ? u.l.every(x => x) : v === 'new' ? u.l[3] && !u.l[2] : v === 'off' ? u.l[2] && !u.l[3] : u.l.some(x => x)) && u.n.toLowerCase().includes(q));
  $('count').textContent = `${r.length} ${r.length === 1 ? 'place' : 'places'}`;
  $('hist').innerHTML = '<thead><tr><th>Town or county</th>' + LISTS.map(l => `<th>${l[0]}</th>`).join('') + '</tr></thead><tbody>' + r.map(u => `<tr><td><a href="#${u.id}">${esc(u.n)}</a></td>` + u.l.map(x => x ? '<td class="y">Yes</td>' : '<td class="o">No</td>').join('') + '</tr>').join('') + '</tbody>'; ScrollTrigger.refresh();
}
$('pick').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; for (const x of $('pick').querySelectorAll('button')) x.setAttribute('aria-pressed', x === b); hist(); });
$('narrow').addEventListener('input', hist); $('names').addEventListener('toggle', () => ScrollTrigger.refresh());

// ---------- download page: tick places once, across any number of filters
const chosen = new Set(); let shown = [], ready = false, kindOf = 'all';
const PARTS = [['Savings and fund balance', [4, 5]], ['Revenue and spending', [2, 3]], ['Cash', [6]], ['Debt', [7]], ['Property tax', [8, 9]], ['Population', [1]], ['Audit dates', [10]]];
function picker() {
  if (ready) return pickerSay(); ready = true;
  $('from').innerHTML = $('to').innerHTML = YEARS.map(y => `<option>${y}</option>`).join(''); $('to').value = 2025;
  $('parts').innerHTML = PARTS.map(([t], k) => `<label><input type="checkbox" data-p="${k}" checked>${t}</label>`).join('');
  const list = () => {
    const q = norm($('only').value.trim()); shown = D.filter(u => (kindOf === 'all' || kindOf === 'on' && chosen.has(u.id) || u.k === kindOf) && norm(u.n).includes(q));
    $('places').innerHTML = shown.map(u => `<label><input type="checkbox" data-id="${u.id}"${chosen.has(u.id) ? ' checked' : ''}>${esc(u.n)}</label>`).join('') || '<p class="small">Nothing here. Change the filter to see more places.</p>'; pickerSay();
  };
  const tick = (ids, on) => { ids.forEach(i => on ? chosen.add(i) : chosen.delete(i)); list(); };
  $('quick').addEventListener('click', e => { const g = e.target.closest('button')?.dataset.g; if (!g) return; chosen.clear(); if (g !== 'none') D.filter(u => g === 'all' || u.k === g).forEach(u => chosen.add(u.id)); list(); });
  $('show').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; kindOf = b.dataset.k; for (const x of $('show').children) x.setAttribute('aria-pressed', x === b); list(); });
  $('only').addEventListener('input', list); $('shown').addEventListener('change', e => tick(shown.map(u => u.id), e.target.checked));
  $('places').addEventListener('change', e => { const i = e.target.dataset.id; e.target.checked ? chosen.add(i) : chosen.delete(i); pickerSay(); });
  $('paste').addEventListener('click', () => {
    const lost = [], got = []; $('names2').value.split(/[\n,;\t]+/).map(t => t.trim()).filter(t => t && !/^(nc|north carolina)$/i.test(t)).forEach(t => { const q = norm(t.replace(/\s+(nc|north carolina)$/i, '')), bare = q.replace(/^(the )?(town|city|village) of /, '').replace(/^county of (.*)/, '$1 county'), u = D.find(x => norm(x.n) === q) || D.find(x => norm(x.n) === bare) || D.find(x => norm(x.n) === bare + ' county'); u ? got.push(u.id) : lost.push(t); });
    tick(got, true); $('pasted').textContent = `${new Set(got).size} ticked.` + (lost.length ? ` Not found: ${lost.join(', ')}.` : '');
  });
  for (const i of ['from', 'to']) $(i).addEventListener('change', () => { if (+$('from').value > +$('to').value) $(i === 'from' ? 'to' : 'from').value = $(i).value; pickerSay(); });
  $('parts').addEventListener('change', pickerSay); list();
}
function pickerSay() {
  const n = chosen.size, a = +$('from').value, b = +$('to').value, r = D.filter(u => chosen.has(u.id)).reduce((s, u) => s + u.y.filter(y => y[0] >= a && y[0] <= b).length, 0), p = $('parts').querySelectorAll(':checked').length, on = shown.filter(u => chosen.has(u.id)).length;
  $('sum').textContent = !n ? 'Pick at least one place.' : !p ? 'Pick at least one kind of number.' : `${nf.format(n)} ${n === 1 ? 'place' : 'places'}, ${a === b ? a : a + ' to ' + b}, ${nf.format(r)} rows`;
  $('shown').checked = shown.length > 0 && on === shown.length; $('shown').indeterminate = on > 0 && on < shown.length; $('shownsay').textContent = `Tick all ${nf.format(shown.length)} shown`; $('onsay').textContent = `Ticked (${n})`;
  document.querySelectorAll('[data-take]').forEach(x => x.disabled = !n || !p || !r);
}
function picked() {
  const a = +$('from').value, b = +$('to').value, cols = [0, 1, 2, ...[...$('parts').querySelectorAll(':checked')].flatMap(x => PARTS[x.dataset.p][1]).flatMap(i => i === 10 ? [12, 13, 14] : [i + 2]).sort((x, y) => x - y)];
  const U2 = D.filter(u => chosen.has(u.id)), t = U2.length === 1 ? U2[0].id : U2.length === D.length ? 'all-places' : U2.length === 100 && U2.every(u => u.k === 'c') ? 'counties' : U2.length === D.length - 100 && U2.every(u => u.k !== 'c') ? 'towns' : U2.length + '-places';
  return [`nc-${t}-${a === b ? a : a + '-' + b}.csv`, csv([HEAD, ...U2.flatMap(u => rows(u).filter(r => r[2] >= a && r[2] <= b))].map(r => cols.map(i => r[i])))];
}
FILES.pick = picked;
const flash = (b, t) => { const was = b.dataset.t ??= b.textContent; b.textContent = t; clearTimeout(b.wait); b.wait = setTimeout(() => b.textContent = was, 2500); };
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-file]'); if (!b) return; const [filename, data] = FILES[b.dataset.file](U);
  if (b.dataset.copy != null) { try { await navigator.clipboard.writeText(data); flash(b, 'Copied'); } catch { flash(b, 'Couldn’t copy'); } return; }
  if (!dl) return; try { await dl.save({ filename, data }); $('msg').textContent = 'Saved ' + filename; flash(b, 'Saved'); } catch { flash(b, 'The file wasn’t saved'); }
});
const canSave = d => { if (!d) return; dl = d; document.querySelectorAll('.save').forEach(b => b.hidden = false); $('nodl').hidden = true; };
if (window.claude?.use) window.claude.use('downloads').then(canSave).catch(() => {});
else canSave({ save: async ({ filename, data }) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type: 'text/csv;charset=utf-8' })); a.download = filename; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1e4); } });

// ---------- start
let SHAPES, wait;
Promise.all(['units.json', 'map.json'].map(f => fetch(f).then(r => { if (!r.ok) throw Error(f + ' ' + r.status); return r.json(); }))).then(([d, s]) => {
  D = d; SHAPES = s;
  $('spot').innerHTML = s.map(([id, R]) => `<path data-u="${id}" d="${R.map(r => { let p = 'M'; for (let i = 0; i < r.length; i += 2) p += (i ? 'L' : '') + r[i] + ' ' + r[i + 1]; return p + 'Z'; }).join('')}"/>`).join('');
  if (!STILL && matchMedia('(pointer:fine)').matches && window.Lenis) { lenis = new Lenis({ autoRaf: true, lerp: .14 }); lenis.on('scroll', ScrollTrigger.update); }
  ScrollTrigger.clearScrollMemory('manual'); addEventListener('hashchange', route); if (byId(location.hash.slice(1)) || location.hash === '#download') route(); else { home(); if (SECTIONS.includes(location.hash.slice(1))) land(location.hash.slice(1)); }
  addEventListener('resize', () => { clearTimeout(wait); wait = setTimeout(() => { if (document.body.dataset.view === 'place' && U) bars($('chart'), U, M[mi], { now: 1 }); else if (document.body.dataset.view === 'home') redraw(); }, 120); });
}).catch(e => { console.error(e); $('mapsay').textContent = 'The numbers didn’t load. Reload the page to try again.'; });
}
