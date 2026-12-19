// Tabscape's background service worker.
//
// Gmail accounts (js/google-widget.js) asks Gmail's inbox feed which email is signed in at
// /u/0, /u/1, … until a number isn't signed in. For that last number Gmail answers with an
// old-style "sign in required" (HTTP Basic auth), and when a page makes the request the browser
// pops up a Username / Password box over the new tab. Requests made here, in the background,
// never show that box: the answer just comes back as "not signed in".

// Second safeguard: take the "sign in required" header off Gmail's feed replies to these requests,
// so there's nothing a browser could show a sign-in box for. Re-added each time this worker starts
// (session rules last until the browser closes). If a browser refuses it, nothing else changes.
const NO_SIGNIN_BOX = {
  id: 1,
  priority: 1,
  action: { type: 'modifyHeaders', responseHeaders: [{ header: 'www-authenticate', operation: 'remove' }] },
  condition: { urlFilter: '|https://mail.google.com/mail/u/*/feed/atom', resourceTypes: ['xmlhttprequest', 'other'] },
};
try {
  chrome.declarativeNetRequest?.updateSessionRules({ removeRuleIds: [1], addRules: [NO_SIGNIN_BOX] }).catch(() => {});
} catch { /* not supported: the background request alone already avoids the box */ }

const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/;

async function readGmailSlot(u) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 8000);
  try {
    // Don't follow a redirect to Google's sign-in page; a signed-in inbox answers on its own.
    const r = await fetch(`https://mail.google.com/mail/u/${u}/feed/atom`, { credentials: 'include', redirect: 'manual', cache: 'no-store', signal: ctrl.signal });
    if (r.type === 'opaqueredirect' || !r.ok) return null;
    const xml = await r.text();
    // <title>Gmail - Inbox for name@gmail.com</title>
    const email = ((xml.match(/<title>([^<]*)<\/title>/) || [])[1]?.match(EMAIL) || xml.match(EMAIL) || [])[0];
    return email ? { index: u, email } : null;
  } catch {
    return { error: true }; // offline, or took too long: not the same as "nobody signed in here"
  } finally {
    clearTimeout(t);
  }
}

chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  // Only Tabscape's own pages ask (content scripts on websites never send this).
  if (msg?.type !== 'gmail-slot' || sender.id !== chrome.runtime.id || sender.tab?.url?.startsWith('http')) return false;
  readGmailSlot(Number(msg.u) | 0).then(reply);
  return true; // reply comes later
});

// Focus blocking (js/widgets-more.js, Pomodoro): while a focus session runs, the widget saves
// { until, sites } as "focusBlock". Those sites' pages open blocked.html instead, until the
// session ends. An alarm lifts the block on time even when no new tab is open.
const FOCUS_RULE = 2;
async function syncFocusBlock() {
  const { focusBlock: fb } = await chrome.storage.local.get('focusBlock');
  const on = fb && fb.until > Date.now() && Array.isArray(fb.sites) && fb.sites.length;
  await chrome.declarativeNetRequest.updateSessionRules({
    removeRuleIds: [FOCUS_RULE],
    addRules: on ? [{
      id: FOCUS_RULE,
      priority: 1,
      action: { type: 'redirect', redirect: { extensionPath: '/blocked.html' } },
      condition: { requestDomains: fb.sites, resourceTypes: ['main_frame'] },
    }] : [],
  });
  await chrome.alarms.clear('focus-end');
  if (on) chrome.alarms.create('focus-end', { when: fb.until });
}
const syncFocusSafe = () => syncFocusBlock().catch(() => {});
chrome.storage.onChanged.addListener((changes, area) => { if (area === 'local' && changes.focusBlock) syncFocusSafe(); });
chrome.alarms.onAlarm.addListener((a) => { if (a.name === 'focus-end') syncFocusSafe(); });
syncFocusSafe(); // each time the worker starts (session rules end when the browser closes)
chrome.runtime.onStartup.addListener(syncFocusSafe);
