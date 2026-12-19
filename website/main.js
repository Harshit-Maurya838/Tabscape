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
const time = $('#time');
let current = null;      // active section
let wall = null;         // wallpaper on screen
let overrideTop = null;  // CH 6 slider
let clock24 = false;
let mode = 'chill';
let splitShown = false, splitTimer = 0;

/* ---------- clock placement: measured from the picture, not the window ---------- */
function placeClock() {
  if (!wall) return;
  const img = $(`.layer-bg .wall[data-wall="${wall}"]`);
  const iw = img.naturalWidth, ih = img.naturalHeight, W = innerWidth, H = innerHeight;
  // Each channel has its own clock spot, size and sideways shift, so only the cut-out ever covers it.
  const mobile = innerWidth <= 720;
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
  for (const a of navLinks) a.setAttribute('aria-current', a.hash === '#' + sec.id ? 'true' : 'false');
  $('#chNum').textContent = 'CH ' + (i + 1);
  $('#chName').textContent = sec.dataset.label;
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

/* ---------- CH 3: modes ---------- */
const MODES = {
  chill: {
    wall: 'dusk', label: 'Chill',
    title: '11 pm on a Sunday',
    text: 'Chill mode keeps the evening apps close: something to watch, something to listen to, your notes. Dusk on the wall and the clock in 12-hour time.',
    apps: ['Netflix', 'Spotify', 'YouTube', 'Notes'],
  },
  work: {
    wall: 'mist', label: 'Work',
    title: '10 am on a Monday',
    text: 'Work mode swaps in the tools for the day: your mail, your repos, your tickets. Mist on the wall and the clock in 24-hour time.',
    apps: ['Gmail', 'GitHub', 'Jira', 'Calendar', 'Docs'],
  },
};
const modesSec = $('#modes');
for (const b of $$('.seg button')) b.addEventListener('click', () => {
  mode = b.dataset.mode;
  const m = MODES[mode];
  for (const x of $$('.seg button')) x.setAttribute('aria-pressed', x === b);
  modesSec.dataset.wall = m.wall;
  modesSec.dataset.label = m.label;
  $('#modeTitle').textContent = m.title;
  $('#modeText').textContent = m.text;
  $('#modeDock').replaceChildren(...m.apps.map((n) => Object.assign(document.createElement('li'), { textContent: n })));
  if (current === modesSec) { current = null; activate(modesSec); }
});

/* ---------- CH 4: search shortcuts (the same list the extension ships) ---------- */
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
const q = $('#q'), hint = $('#hint');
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
  return { msg: `Enter searches <b>Google</b> in a new tab. Add a shortcut like <b>!so</b> to go straight to a site.`, url: `https://www.google.com/search?q=${enc(t)}` };
}
q.addEventListener('input', () => { hint.innerHTML = resolve(q.value)?.msg ?? DEFAULT_HINT; });
$('#searchForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const r = resolve(q.value);
  if (r?.url) open(r.url, '_blank', 'noopener');
});
$('#bangs').append(...Object.entries(BANGS).map(([k, v]) => {
  const b = Object.assign(document.createElement('button'), { type: 'button', textContent: '!' + k, title: v.name });
  b.addEventListener('click', () => { q.value = `!${k} `; q.focus(); q.dispatchEvent(new Event('input')); });
  return b;
}));

/* ---------- CH 5: a pomodoro that actually counts ---------- */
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

/* ---------- CH 6: clock height, live on the picture ---------- */
$('#clockHeight').addEventListener('input', (e) => {
  if (current?.id !== 'engine') return;
  overrideTop = +e.target.value;
  placeClock();
});

/* ---------- arrival ---------- */
placeClock();
if (!reduced.matches && window.gsap) {
  gsap.fromTo(time, { y: '9vh', opacity: 0 }, { y: 0, opacity: 1, duration: 1.4, ease: 'expo.out' });
  gsap.from(['.hook', '.lede', '.dock'], { y: 18, opacity: 0, duration: 1, ease: 'expo.out', stagger: 0.12, delay: 0.5 });
}
