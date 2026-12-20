// "Feedback" button (bottom right): opens the GitHub issue picker (bug report or feature idea)
// in a new tab. Tabscape sends nothing itself.
import { REPO } from './updates.js';

const CSS = `
.fb-btn {
  position: fixed; right: 16px; bottom: 16px; z-index: 30;
  display: flex; align-items: center; gap: 6px; padding: 7px 12px; border-radius: 999px;
  border: 1px solid rgba(255,255,255,.12); background: rgba(8,12,14,.45); color: rgba(255,255,255,.8);
  backdrop-filter: blur(18px); -webkit-backdrop-filter: blur(18px);
  font: 600 12px Inter, system-ui, sans-serif; text-decoration: none; transition: background .15s, color .15s;
}
.fb-btn:hover, .fb-btn:focus-visible { background: rgba(8,12,14,.7); color: #fff; outline: none; }
`;

const BUG_ICON = '<svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M4 4h16v12H8l-4 4z"/></svg>';

export function initFeedback() {
  const s = document.createElement('style');
  s.textContent = CSS;
  document.head.append(s);
  const a = document.createElement('a');
  a.className = 'fb-btn';
  a.href = `https://github.com/${REPO}/issues/new/choose`;
  a.target = '_blank';
  a.rel = 'noopener';
  a.innerHTML = `${BUG_ICON}<span>Feedback</span>`;
  a.title = 'Report a problem or ask for a feature on GitHub';
  document.body.append(a);
}
