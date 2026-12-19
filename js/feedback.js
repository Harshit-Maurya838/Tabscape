// "Report a problem" button (bottom right): a short form that emails the developer.
// No GitHub account needed. Sent through Web3Forms, which forwards it as an email.
// (FormSubmit refuses pages that aren't on a website, like this extension page.)
import { ensureStyle } from './ui-dialog.js';
import { currentVersion } from './updates.js';

const TO = 'harshitworksdev@gmail.com';
// Web3Forms key for TO (free, from web3forms.com). It only lets people send to that inbox, so it's fine in the source.
const ACCESS_KEY = '09f3f25c-4d96-4894-91b2-bab65fcff8b5';

const CSS = `
.fb-btn {
  position: fixed; right: 16px; bottom: 16px; z-index: 30;
  display: flex; align-items: center; gap: 6px; padding: 7px 12px; border-radius: 999px;
  border: 1px solid rgba(255,255,255,.12); background: rgba(8,12,14,.45); color: rgba(255,255,255,.8);
  backdrop-filter: blur(18px); -webkit-backdrop-filter: blur(18px);
  font: 600 12px Inter, system-ui, sans-serif; cursor: pointer; transition: background .15s, color .15s;
}
.fb-btn:hover, .fb-btn:focus-visible { background: rgba(8,12,14,.7); color: #fff; outline: none; }
.ui-pop.fb { width: min(420px, calc(100vw - 40px)); }
.fb-kind { display: flex; gap: 6px; margin: 14px 0 10px; }
.fb-kind label { flex: 1; }
.fb-kind input { position: absolute; opacity: 0; }
.fb-kind span { display: block; text-align: center; padding: 8px; border-radius: 10px; background: rgba(255,255,255,.07); cursor: pointer; font-size: 13px; }
.fb-kind input:checked + span { background: #fff; color: #0d1214; }
.fb-kind input:focus-visible + span { outline: 2px solid rgba(255,255,255,.8); outline-offset: 2px; }
.fb textarea, .fb input[type=email] {
  width: 100%; box-sizing: border-box; margin-top: 8px; padding: 10px 12px; border-radius: 11px;
  border: 1px solid rgba(255,255,255,.12); background: rgba(255,255,255,.06); color: #fff;
  font: 500 13.5px/1.45 Inter, system-ui, sans-serif; resize: vertical;
}
.fb textarea { min-height: 110px; }
.fb textarea:focus, .fb input[type=email]:focus { outline: none; border-color: rgba(255,255,255,.4); }
.fb .fb-status { margin-top: 10px; min-height: 1.2em; font-size: 12.5px; color: rgba(255,255,255,.66); }
.fb .fb-status.bad { color: #ff8379; }
`;

const BUG_ICON = '<svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M4 4h16v12H8l-4 4z"/></svg>';

export function initFeedback() {
  ensureStyle();
  const s = document.createElement('style');
  s.textContent = CSS;
  document.head.append(s);
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'fb-btn';
  btn.innerHTML = `${BUG_ICON}<span>Feedback</span>`;
  btn.title = 'Report a problem or ask for a feature';
  btn.addEventListener('click', openForm);
  document.body.append(btn);
}

function openForm() {
  const d = document.createElement('dialog');
  d.className = 'ui-pop fb';
  d.setAttribute('aria-label', 'Send feedback');
  d.innerHTML = `<form method="dialog">
    <h3>Send feedback</h3>
    <p>Tell us what went wrong or what you’d like. It goes straight to the developer.</p>
    <div class="fb-kind" role="radiogroup" aria-label="Type">
      <label><input type="radio" name="kind" value="Problem" checked><span>Problem</span></label>
      <label><input type="radio" name="kind" value="Feature request"><span>Feature idea</span></label>
    </div>
    <textarea name="message" required maxlength="5000" aria-label="Message" placeholder="What happened? What did you expect?"></textarea>
    <input type="email" name="email" maxlength="200" aria-label="Your email (optional)" placeholder="Your email, if you'd like a reply (optional)">
    <div class="fb-status" role="status"></div>
    <div class="ui-actions"><button type="button" class="ui-cancel">Cancel</button><button type="submit" class="ui-ok">Send</button></div>
  </form>`;
  const form = d.querySelector('form');
  const status = d.querySelector('.fb-status');
  const send = d.querySelector('.ui-ok');
  const kindInputs = form.querySelectorAll('[name=kind]');
  const ta = form.message;
  for (const r of kindInputs) r.addEventListener('change', () => {
    ta.placeholder = r.value === 'Problem' ? 'What happened? What did you expect?' : 'What would you like Tabscape to do?';
  });
  d.querySelector('.ui-cancel').addEventListener('click', () => d.close());
  d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
  d.addEventListener('close', () => d.remove());
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const message = ta.value.trim();
    if (!message) { ta.focus(); return; }
    const kind = form.kind.value;
    send.disabled = true;
    status.className = 'fb-status';
    status.textContent = 'Sending…';
    const version = await currentVersion().catch(() => '');
    const body = {
      access_key: ACCESS_KEY,
      subject: `Tabscape ${kind.toLowerCase()}`,
      from_name: 'Tabscape feedback',
      type: kind,
      message,
      ...(form.email.value.trim() && { email: form.email.value.trim() }), // Web3Forms makes it the reply-to
      version: version || 'unknown',
      browser: navigator.userAgent,
    };
    try {
      const r = await fetch('https://api.web3forms.com/submit', {
        method: 'POST', credentials: 'omit',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(body),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.success) throw new Error(j.message || r.status);
      status.textContent = 'Sent. Thank you!';
      setTimeout(() => d.open && d.close(), 1400);
    } catch {
      // Fallback: their own mail app, with the message filled in.
      status.className = 'fb-status bad';
      status.innerHTML = 'Couldn’t send it. <a href="" target="_blank" rel="noreferrer" style="color:inherit">Send it by email instead</a>.';
      status.querySelector('a').href = `mailto:${TO}?subject=${encodeURIComponent(body.subject)}&body=${encodeURIComponent(`${message}\n\nVersion: ${body.version}`)}`;
      send.disabled = false;
    }
  });
  document.body.append(d);
  d.showModal();
  ta.focus();
}
