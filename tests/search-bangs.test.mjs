// js/search.js shortcuts: "!cf 1520A" and "!lc two-sum" open the problem itself; the rest search.
import test from 'node:test';
import assert from 'node:assert/strict';

const { parseBang, bangHints, BANGS, ENGINES } = await import('../js/search.js');
const url = (t) => { const b = parseBang(t); return b && b.bang.url(b.q); };

test('problem shortcuts open the problem', () => {
  assert.equal(url('!cf 1520a'), 'https://codeforces.com/problemset/problem/1520/A');
  assert.equal(url('!lc two-sum'), 'https://leetcode.com/problems/two-sum/');
  assert.equal(url('!lc two sum'), 'https://leetcode.com/problemset/?search=two%20sum');
  assert.equal(url('!SO react hooks'), 'https://stackoverflow.com/search?q=react%20hooks');
});

test('web searches never link to a search engine (Chrome Web Store policy: use chrome.search)', () => {
  assert.equal(ENGINES[0].id, 'web');
  assert.equal(ENGINES[0].url, undefined);
  assert.equal(url('!cf segment tree'), null);
  assert.equal(BANGS.cf.web('segment tree'), 'site:codeforces.com segment tree');
  assert.equal(BANGS.java.web('list'), 'site:docs.oracle.com/en/java list');
  const urls = [...ENGINES, ...Object.values(BANGS)].map((e) => e.url?.('x')).filter(Boolean);
  for (const u of urls) assert.doesNotMatch(u, /google\.[a-z.]+\/search|bing\.com|duckduckgo|search\.(yahoo|brave)|perplexity/);
});

test('anything that is not a shortcut is a normal search', () => {
  assert.equal(parseBang('!nope x'), null);
  assert.equal(parseBang('!so'), null);
  assert.equal(parseBang('hello !so x'), null);
});

test('typing "!" lists the shortcuts it could be', () => {
  assert.deepEqual(bangHints('!c').map(([k]) => k), ['cf', 'cpp']);
  assert.equal(bangHints('!mdn').length, 1);
  assert.equal(bangHints('!').length, Object.keys(BANGS).length);
  assert.equal(bangHints('!so x'), null);
  assert.equal(bangHints('hello'), null);
});
