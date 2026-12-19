// blocked.html: shown in place of a blocked site during a Pomodoro focus session (js/background.js).
const $ = (s) => document.querySelector(s);
let until = 0;

function tick() {
  const secs = Math.max(0, Math.round((until - Date.now()) / 1000));
  $('.time').textContent = `${String(Math.floor(secs / 60)).padStart(2, '0')}:${String(secs % 60).padStart(2, '0')}`;
  document.title = secs ? `${$('.time').textContent} · Back to focus` : 'Focus done · Tabscape';
  if (!secs) {
    $('h1').textContent = 'Focus session done';
    $('.msg').textContent = 'Nice work. The site is open again: go back and reload it.';
  }
  return secs;
}

chrome.storage.local.get('focusBlock').then(({ focusBlock: fb }) => {
  until = fb?.until || 0;
  if (fb?.task) { $('.task').textContent = fb.task; $('.task').hidden = false; }
  if (tick()) { const t = setInterval(() => { if (!tick()) clearInterval(t); }, 1000); }
});
$('.back').addEventListener('click', () => (history.length > 1 ? history.back() : location.assign('newtab.html')));
