// Tabscape homepage: every section is a channel. The scene behind them (wallpaper, clock,
// cut-out) changes as you flip, and the clock rises back in between the layers like it does
// on a real Tabscape tab.
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const root = document.documentElement.style;
const body = document.body;

// Clock spot (% of the picture's height) and fade, as the extension ships them.
const WALLS = {
  dusk: { top: 20, fade: 0.3 },
  glen: { top: 13.5, fade: 0.2 },
  mist: { top: 10, fade: 0.2 },
  mountains: { top: 14, fade: 0 },
};

const sections = $$('.ch');
const navLinks = $$('.guide a');
// The features share one channel: they scroll like the others, but count as one number and one link.
const channelOf = (sec) => sec.closest('.features') || sec;
const channels = [...new Set(sections.map(channelOf))];
const features = $$('.features .ch');
const time = $('#time');
let current = null;      // active section
let wall = null;         // wallpaper on screen
let overrideTop = null;  // the 3D Engine's slider
let clock24 = false;
let mode = 'chill';
let splitShown = false, splitTimer = 0;

/* ---------- clock placement: measured from the picture, not the window ---------- */
function placeClock() {
  if (!wall) return;
  const img = $(`.layer-bg .wall[data-wall="${wall}"]`);
  const iw = img.naturalWidth, ih = img.naturalHeight, W = innerWidth, H = innerHeight;
  // Each channel has its own clock spot, size and sideways shift, so only the cut-out ever covers it.
  // data-m-at: a wide panel can need the small-screen spot sooner.
  const mobile = innerWidth <= (+current?.dataset.mAt || 720);
  const spot = (current?.dataset[mobile ? 'clockM' : 'clock'] || '').split(',').map(Number);
  const [sTop, sX, sScale] = mobile ? [spot[0], 0, spot[1]] : spot;
  const top = overrideTop ?? (sTop || WALLS[wall].top);
  root.setProperty('--clock-x', (sX || 0) + 'vw');
  root.setProperty('--clock-scale', Number.isFinite(sScale) ? sScale : 1);
  body.classList.toggle('light-wall', wall === 'mist');
  body.classList.toggle('clock-off', sScale === 0);
  root.setProperty('--fade', WALLS[wall].fade);
  if (!iw || !ih) { root.setProperty('--clock-top', top + 'vh'); return; }
  const dh = ih * Math.max(W / iw, H / ih); // picture height on screen (object-fit: cover)
  const y = (H - dh) * 0.42;                // object-position: 50% 42%
  root.setProperty('--clock-top', y + (top / 100) * dh + 'px');
  root.setProperty('--wall-h', dh + 'px');
}
addEventListener('resize', placeClock);
$$('.layer-bg .wall').forEach((img) => img.addEventListener('load', () => img.dataset.wall === wall && placeClock()));

/* ---------- the time ---------- */
function tick() {
  const now = new Date();
  let h = now.getHours();
  const m = String(now.getMinutes()).padStart(2, '0');
  if (!clock24) h = h % 12 || 12;
  $('#clock').textContent = `${clock24 ? String(h).padStart(2, '0') : h}:${m}`;
  $('#date').textContent = now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
  for (const b of $$('#worldList b')) {
    b.textContent = now.toLocaleTimeString('en-GB', { timeZone: b.dataset.tz, hour: '2-digit', minute: '2-digit' });
  }
}
tick();
setInterval(tick, 1000);

/* ---------- scene changes ---------- */
function rise() {
  if (reduced.matches || !window.gsap) return;
  gsap.fromTo(time, { y: '9vh', opacity: 0 }, { y: 0, opacity: 1, duration: 1.4, ease: 'expo.out', delay: 0.2, overwrite: true });
}
function setScene(next) {
  if (next === wall) return;
  wall = next;
  for (const img of $$('.scene .wall')) img.classList.toggle('on', img.dataset.wall === next);
  if (!reduced.matches && window.gsap) gsap.set(time, { opacity: 0 });
  placeClock();
  rise();
}

/* ---------- channels ---------- */
function activate(sec) {
  if (sec === current) return;
  const prev = current;
  current = sec;
  const i = sections.indexOf(sec);
  overrideTop = sec.id === 'engine' ? +$('#clockHeight').value : null;
  clock24 = sec.id === 'modes' && mode === 'work';
  setScene(sec.dataset.wall);
  placeClock();
  tick();
  body.classList.toggle('is-night', !!sec.dataset.night);
  body.classList.toggle('on-home', i === 0);
  body.classList.toggle('on-last', i === sections.length - 1);
  for (const a of navLinks) a.setAttribute('aria-current', a.hash === '#' + channelOf(sec).id ? 'true' : 'false');
  $('#chNum').textContent = 'CH ' + (channels.indexOf(channelOf(sec)) + 1);
  const f = features.indexOf(sec);
  $('#chName').textContent = f < 0 ? sec.dataset.label : `${sec.dataset.name}, ${f + 1} of ${features.length}`;
  $('#prevCh').disabled = i === 0;
  $('#nextCh').disabled = i === sections.length - 1;
  if (prev?.id === 'depth') setSplit(false);
  if (sec.id === 'depth' && !splitShown && !reduced.matches) autoSplit();
}

const io = new IntersectionObserver((entries) => {
  for (const e of entries) if (e.isIntersecting) activate(e.target);
}, { rootMargin: '-48% 0px -48% 0px' });
sections.forEach((s) => io.observe(s));
activate(sections[0]);

function go(step) {
  const i = sections.indexOf(current) + step;
  if (sections[i]) sections[i].scrollIntoView({ behavior: reduced.matches ? 'auto' : 'smooth' });
}
$('#prevCh').addEventListener('click', () => go(-1));
$('#nextCh').addEventListener('click', () => go(1));

const typing = (el) => el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));
addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey || typing(document.activeElement)) return;
  if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
  else if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
  // On the search channel, like on a real tab: start typing anywhere.
  else if (current?.id === 'search' && e.key.length === 1 && e.key !== ' ') $('#q').focus();
});

/* ---------- CH 2: pull the layers apart ---------- */
const splitBtn = $('#splitBtn');
function setSplit(on) {
  clearTimeout(splitTimer);
  body.classList.toggle('split', on);
  splitBtn.setAttribute('aria-pressed', on);
  splitBtn.querySelector('span').textContent = on ? 'Put them back together' : 'Pull the layers apart';
}
function autoSplit() {
  splitShown = true;
  splitTimer = setTimeout(() => {
    setSplit(true);
    splitTimer = setTimeout(() => setSplit(false), 3400);
  }, 700);
}
splitBtn.addEventListener('click', () => { splitShown = true; setSplit(!body.classList.contains('split')); });

/* ---------- Features: modes ---------- */
const MODES = {
  chill: {
    wall: 'dusk',
    title: '11 pm on a Sunday',
    text: 'Chill mode keeps the evening apps close: something to watch, something to listen to, your notes. Dusk on the wall and the clock in 12-hour time.',
    apps: ['Netflix', 'Spotify', 'YouTube', 'Notes'],
  },
  work: {
    wall: 'mist',
    title: '10 am on a Monday',
    text: 'Work mode swaps in the tools for the day: your mail, your repos, your tickets. Mist on the wall and the clock in 24-hour time.',
    apps: ['Gmail', 'GitHub', 'Jira', 'Calendar', 'Docs'],
  },
};
const modesSec = $('#modes');
for (const b of $$('#modes .seg button')) b.addEventListener('click', () => {
  mode = b.dataset.mode;
  const m = MODES[mode];
  for (const x of $$('#modes .seg button')) x.setAttribute('aria-pressed', x === b);
  modesSec.dataset.wall = m.wall;
  $('#modeTitle').textContent = m.title;
  $('#modeText').textContent = m.text;
  $('#modeDock').replaceChildren(...m.apps.map((n) => Object.assign(document.createElement('li'), { textContent: n })));
  if (current === modesSec) { current = null; activate(modesSec); }
});

/* ---------- Features: a wallpaper for each part of the day (hours and set from js/daypart.js) ---------- */
const PARTS = {
  morning: { from: 5, wall: 'mist', clock: '10,15,1', clockM: '8,.75' },
  day: { from: 11, wall: 'glen', clock: '13.5,8,1', clockM: '9,.8' },
  evening: { from: 17, wall: 'dusk', clock: '20,14,1', clockM: '8,.75' },
  night: { from: 20, wall: 'mountains', clock: '14,14,1', clockM: '8,.75' },
};
const daySec = $('#day');
function partNow() {
  const h = new Date().getHours();
  return Object.keys(PARTS).filter((k) => h >= PARTS[k].from).pop() || 'night'; // before 5 am it's still night
}
function showPart(id) {
  const p = PARTS[id], from = `${p.from % 12 || 12} ${p.from < 12 ? 'am' : 'pm'}`;
  for (const b of $$('[data-part]', daySec)) b.setAttribute('aria-pressed', b.dataset.part === id);
  Object.assign(daySec.dataset, { wall: p.wall, clock: p.clock, clockM: p.clockM });
  $('#dayText').textContent = `${p.wall[0].toUpperCase() + p.wall.slice(1)}, from ${from}.${id === partNow() ? " That's now." : ''}`;
  if (current === daySec) { current = null; activate(daySec); }
}
showPart(partNow());
for (const b of $$('[data-part]', daySec)) b.addEventListener('click', () => showPart(b.dataset.part));

/* ---------- Features: search shortcuts (the same list the extension ships) ---------- */
const enc = encodeURIComponent;
const BANGS = {
  so: { name: 'Stack Overflow', url: (q) => `https://stackoverflow.com/search?q=${enc(q)}` },
  mdn: { name: 'MDN', url: (q) => `https://developer.mozilla.org/en-US/search?q=${enc(q)}` },
  gh: { name: 'GitHub', url: (q) => `https://github.com/search?q=${enc(q)}&type=repositories` },
  cf: { name: 'Codeforces', url: (q) => { const m = q.match(/^(\d+)\s*([a-z]\d?)$/i); return m ? `https://codeforces.com/problemset/problem/${m[1]}/${m[2].toUpperCase()}` : `https://www.google.com/search?q=${enc('site:codeforces.com ' + q)}`; } },
  lc: { name: 'LeetCode', url: (q) => (/^[a-z\d]+(-[a-z\d]+)+$/.test(q) ? `https://leetcode.com/problems/${q}/` : `https://leetcode.com/problemset/?search=${enc(q)}`) },
  gfg: { name: 'GeeksforGeeks', url: (q) => `https://www.geeksforgeeks.org/search/?gq=${enc(q)}` },
  cpp: { name: 'cppreference', url: (q) => `https://en.cppreference.com/mwiki/index.php?search=${enc(q)}` },
  py: { name: 'Python docs', url: (q) => `https://docs.python.org/3/search.html?q=${enc(q)}` },
  java: { name: 'Java docs', url: (q) => `https://www.google.com/search?q=${enc('site:docs.oracle.com/en/java ' + q)}` },
  npm: { name: 'npm', url: (q) => `https://www.npmjs.com/search?q=${enc(q)}` },
  yt: { name: 'YouTube', url: (q) => `https://www.youtube.com/results?search_query=${enc(q)}` },
  w: { name: 'Wikipedia', url: (q) => `https://en.wikipedia.org/w/index.php?search=${enc(q)}` },
};
/* Instant answers, worked out on this page by the extension's own code: website/from-app/ holds
   copies of answers.js, places.js, reminders.js and timefmt.js from js/. Copy them again when those change. */
const EXAMPLES = ['15% of 240', '5 km in miles', 'time in tokyo'];
// Names people type that the browser's own list of time zones doesn't have.
const NICKNAMES = {
  'Asia/Kolkata': 'Delhi, New Delhi, Mumbai, Kolkata, Bengaluru, Bangalore, Chennai, Hyderabad, Pune',
  'Asia/Kathmandu': 'Kathmandu', 'Asia/Dubai': 'UAE, Abu Dhabi', 'Asia/Shanghai': 'Beijing', 'Europe/London': 'UK, England',
  'America/New_York': 'NYC, Boston, Miami', 'America/Los_Angeles': 'LA, SF, San Francisco, Seattle',
};
let answerFor = () => null; // until the files arrive, the box simply searches
Promise.all([import('./from-app/answers.js'), import('./from-app/places.js')]).then(([{ answer }, { plainName, regionZone }]) => {
  let zones = [];
  try { zones = Intl.supportedValuesOf('timeZone').filter((tz) => tz.includes('/')); } catch { /* older browser */ }
  const cities = new Map(zones.map((tz) => { const name = tz.split('/').pop().replace(/_/g, ' '); return [plainName(name), { name, tz }]; }));
  for (const [tz, names] of Object.entries(NICKNAMES)) for (const name of names.split(', ')) cities.set(plainName(name), { name, tz });
  // The extension looks smaller towns up online. This page asks nobody, so those go to the search.
  const zone = (text) => cities.get(plainName(text)) || regionZone(text);
  answerFor = (text) => answer(text, { zone });
  if (q.value) q.dispatchEvent(new Event('input'));
}).catch(() => { /* no answers here; searching still works */ });

const q = $('#q'), hint = $('#hint');
const clean = (s) => s.replace(/[<>&]/g, '');
const DEFAULT_HINT = hint.innerHTML;
function resolve(text) {
  const t = text.trim();
  if (!t) return null;
  const m = t.match(/^!(\w+)(?:\s+(.*))?$/);
  if (m) {
    const bang = BANGS[m[1].toLowerCase()];
    if (!bang) return { msg: `<b>!${m[1]}</b> isn't a shortcut yet. Enter searches Google for it.`, url: `https://www.google.com/search?q=${enc(t)}` };
    if (!m[2]?.trim()) return { msg: `<b>${bang.name}</b>. Now type what you're looking for.` };
    return { msg: `Enter opens <b>${bang.name}</b> for “${m[2].trim().replace(/[<>&]/g, '')}” in a new tab.`, url: bang.url(m[2].trim()) };
  }
  const a = answerFor(t);
  if (a) return { msg: (a.kind === 'time' ? `<b class="answer">${clean(a.value)}</b> ${clean(a.detail)}.` : `${clean(a.detail)} <b class="answer">${clean(a.value)}</b>`) + ' Enter copies it.', copy: a.copy, url: `https://www.google.com/search?q=${enc(t)}` };
  return { msg: `Enter searches <b>Google</b> in a new tab. Add a shortcut like <b>!so</b> to go straight to a site.`, url: `https://www.google.com/search?q=${enc(t)}` };
}
q.addEventListener('input', () => { hint.innerHTML = resolve(q.value)?.msg ?? DEFAULT_HINT; });
let shift = false; // Shift+Enter searches even when there's an answer, like in the extension
q.addEventListener('keydown', (e) => { shift = e.shiftKey; });
$('#searchForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const r = resolve(q.value);
  if (r?.copy && !shift) {
    try { await navigator.clipboard.writeText(r.copy); } catch { return; } // no clipboard: the answer is still on screen
    hint.innerHTML = `Copied <b class="answer">${clean(r.copy)}</b>`;
    return;
  }
  if (r?.url) open(r.url, '_blank', 'noopener');
});
$('#bangs').append(...EXAMPLES.map((text) => {
  const b = Object.assign(document.createElement('button'), { type: 'button', textContent: text });
  b.addEventListener('click', () => { q.value = text; q.focus(); q.dispatchEvent(new Event('input')); });
  return b;
}), ...Object.entries(BANGS).map(([k, v]) => {
  const b = Object.assign(document.createElement('button'), { type: 'button', textContent: '!' + k, title: v.name });
  b.addEventListener('click', () => { q.value = `!${k} `; q.focus(); q.dispatchEvent(new Event('input')); });
  return b;
}));

/* ---------- Features: notes and reminders, read by the extension's own code. Nothing here is saved. ---------- */
const jotForm = $('#jotForm'), jotIn = $('#jot'), jotHint = $('#jotHint'), jotList = $('#jotList'), dueBox = $('#due');
const BELL = '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15zM10 20.5a2 2 0 0 0 4 0"/></svg>';
const make = (tag, props, ...kids) => { const el = Object.assign(document.createElement(tag), props); el.append(...kids); return el; };
import('./from-app/reminders.js').then(({ parseWhen, fmtWhen, due, pending }) => {
  const START_HINT = jotHint.innerHTML;
  let list = [
    { text: 'Stretch your legs', at: Date.now(), done: false },
    { text: 'Take the bins out', at: +parseWhen('at 6pm').at, done: false },
  ];

  function draw() {
    const now = Date.now(), ready = due(list, now).slice(0, 3);
    // Cards: keep the ones already there, so only a new one slides in.
    for (const el of [...dueBox.children]) if (!ready.includes(el.item)) el.remove();
    for (const r of ready) {
      if ([...dueBox.children].some((el) => el.item === r)) continue;
      const button = (textContent, act) => { const b = make('button', { type: 'button', className: 'pill-btn', textContent }); b.addEventListener('click', () => { act(); draw(); }); return b; };
      const card = make('article', { className: 'w due-card', item: r },
        make('h3', { innerHTML: BELL }, 'Reminder', make('span', { textContent: fmtWhen(r.at).replace(/^today /, '') })),
        make('p', { textContent: r.text }),
        make('div', {}, button('Snooze 10 min', () => { r.at = Date.now() + 10 * 6e4; }), button('Done', () => { r.done = true; })));
      dueBox.append(card);
      if (!reduced.matches) card.animate([{ opacity: 0, transform: 'translateY(-8px)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.2,.8,.2,1)' });
    }
    const next = pending(list).filter((r) => !ready.includes(r));
    jotList.replaceChildren(...next.slice(0, 3).map((r) => {
      const tick = make('input', { type: 'checkbox' });
      tick.addEventListener('change', () => { r.done = true; setTimeout(draw, 500); }); // long enough to see the tick
      return make('li', {}, make('label', {}, tick, make('span', { textContent: r.text })), make('span', { className: 'when', textContent: fmtWhen(r.at) }));
    }));
    if (next.length > 3) jotList.append(make('li', { className: 'when', textContent: `${next.length - 3} more` }));
  }
  function drawForm() {
    const text = jotIn.value.trim(), { at } = parseWhen(text);
    jotForm.querySelector('.jot-save').disabled = !text;
    jotHint.innerHTML = !text ? START_HINT : at ? `Reminds you <b>${fmtWhen(at)}</b>` : 'Saves to <b>Notes</b>';
  }
  jotIn.addEventListener('input', drawForm);
  jotForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const { text, at } = parseWhen(jotIn.value);
    if (!jotIn.value.trim()) return;
    if (at) list.push({ text: text || 'Reminder', at: +at, done: false });
    jotIn.value = '';
    drawForm();
    jotHint.innerHTML = at ? `Reminder set for <b>${fmtWhen(at)}</b>` : 'Saved to <b>Notes</b>';
    draw();
  });
  $('#jotExamples').append(...['call the bank at 4pm', 'rent on friday', 'idea: a blue scarf'].map((text) => {
    const b = make('button', { type: 'button', textContent: text });
    b.addEventListener('click', () => { jotIn.value = text; jotIn.focus(); drawForm(); });
    return b;
  }));
  draw();
  setInterval(() => { if (due(list).length > dueBox.children.length && dueBox.children.length < 3) draw(); }, 1000);
}).catch(() => { $('#jotDemo').hidden = true; }); // the words still explain it

/* ---------- Features: a pomodoro that actually counts ---------- */
const pomoBtn = $('#pomoBtn'), pomoTime = $('#pomoTime');
let left = 25 * 60, pomoTimer = 0;
const showPomo = () => { pomoTime.textContent = `${String(Math.floor(left / 60)).padStart(2, '0')}:${String(left % 60).padStart(2, '0')}`; };
pomoBtn.addEventListener('click', () => {
  if (pomoTimer) { clearInterval(pomoTimer); pomoTimer = 0; pomoBtn.textContent = 'Resume'; return; }
  pomoBtn.textContent = 'Pause';
  pomoTimer = setInterval(() => {
    left = left > 0 ? left - 1 : 25 * 60;
    showPomo();
  }, 1000);
});

/* ---------- Features: clock height, live on the picture ---------- */
$('#clockHeight').addEventListener('input', (e) => {
  if (current?.id !== 'engine') return;
  overrideTop = +e.target.value;
  placeClock();
});

/* ---------- CH 4: the app bar moves, and the glass and icons change, like in the extension ---------- */
const look = $('#look'), lookBar = $('#lookBar'), lookPanel = $('#lookPanel');
const SHAPES = { rounded: '26.5%', circle: '50%', square: '14%' };
// The clock keeps clear of the bar. On a phone only the bottom bar leaves room for it (0,0 hides it).
const CLOCK_SPOTS = {
  bottom: { clock: look.dataset.clock, clockM: look.dataset.clockM },
  top: { clock: '27,14,.82', clockM: '0,0' },
  left: { clock: '20,18,.95', clockM: '0,0' },
  right: { clock: '20,13,.95', clockM: '0,0' },
};
const glides = new Map();
// Slide an element from where it was to where it has just been placed.
function glide(el, from) {
  glides.get(el)?.cancel(); // moved again halfway: measure where it really lands
  if (reduced.matches) return;
  const to = el.getBoundingClientRect();
  const dx = from.left + from.width / 2 - to.left - to.width / 2, dy = from.top + from.height / 2 - to.top - to.height / 2;
  if (Math.hypot(dx, dy) < 1) return;
  glides.set(el, el.animate([{ translate: `${dx}px ${dy}px` }, { translate: '0 0' }], { duration: 420, easing: 'cubic-bezier(.2,.8,.2,1)' }));
}
function placeBar(pos) {
  const bar = lookBar.getBoundingClientRect(), panel = lookPanel.getBoundingClientRect();
  lookBar.style.translate = '';
  look.dataset.bar = pos;
  for (const b of $$('[data-bar]', lookPanel)) b.setAttribute('aria-pressed', b.dataset.bar === pos);
  glide(lookBar, bar);
  glide(lookPanel, panel); // makes room when the bar stands on its side
  Object.assign(look.dataset, CLOCK_SPOTS[pos]);
  if (current === look) placeClock();
}
for (const b of $$('[data-bar]', lookPanel)) b.addEventListener('click', () => placeBar(b.dataset.bar));
for (const b of $$('[data-shape]', lookPanel)) b.addEventListener('click', () => {
  look.style.setProperty('--tile-round', SHAPES[b.dataset.shape]);
  for (const x of $$('[data-shape]', lookPanel)) x.setAttribute('aria-pressed', x === b);
});
$('#glass').addEventListener('input', (e) => {
  const v = +e.target.value; // the extension's own scale: 50 is the usual glass
  look.style.setProperty('--glass-k', v <= 50 ? 0.55 + (v / 50) * 0.45 : 1 + ((v - 50) / 50) * 0.35);
});

// Drag the bar and let go near any side.
function nearestSide(x, y) {
  const r = look.getBoundingClientRect();
  const fx = (x - r.left) / r.width, fy = (y - r.top) / r.height;
  const d = { bottom: 1 - fy, left: fx, right: 1 - fx, top: fy };
  return Object.keys(d).reduce((best, k) => (d[k] < d[best] ? k : best));
}
let drag = null;
lookBar.addEventListener('pointerdown', (e) => {
  // A finger on the icons scrolls the page as usual; the grip is what moves the bar.
  if (e.button !== 0 || (e.pointerType === 'touch' && !e.target.closest('.grip'))) return;
  drag = { x: e.clientX, y: e.clientY, id: e.pointerId, on: false };
  lookBar.setPointerCapture(e.pointerId);
  e.preventDefault();
});
lookBar.addEventListener('pointermove', (e) => {
  if (e.pointerId !== drag?.id) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  if (!drag.on && Math.hypot(dx, dy) < 6) return;
  drag.on = true;
  look.classList.add('moving');
  look.dataset.near = nearestSide(e.clientX, e.clientY);
  lookBar.style.translate = `${dx}px ${dy}px`;
});
function drop(e) {
  if (e.pointerId !== drag?.id) return;
  const moved = drag.on;
  drag = null;
  look.classList.remove('moving');
  if (moved) placeBar(e.type === 'pointerup' ? nearestSide(e.clientX, e.clientY) : look.dataset.bar);
}
lookBar.addEventListener('pointerup', drop);
lookBar.addEventListener('pointercancel', drop);

/* ---------- arrival ---------- */
placeClock();
if (!reduced.matches && window.gsap) {
  gsap.fromTo(time, { y: '9vh', opacity: 0 }, { y: 0, opacity: 1, duration: 1.4, ease: 'expo.out' });
  gsap.from(['.hook', '.lede', '.dock'], { y: 18, opacity: 0, duration: 1, ease: 'expo.out', stagger: 0.12, delay: 0.5 });
}
