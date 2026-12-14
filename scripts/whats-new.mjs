// Adds a section to docs/guide/whats-new.md for every php-vio release that is newer than
// the newest one listed there. The text comes from the release notes; rewrite it for
// readers afterwards. Usage: node scripts/whats-new.mjs [--check]
import { readFileSync, writeFileSync } from 'node:fs';

const PAGE = 'docs/guide/whats-new.md';
const REPO = 'phpolygon/php-vio';
const checkOnly = process.argv.includes('--check');

const headers = { 'User-Agent': 'php-vio-docs', Accept: 'application/vnd.github+json' };
if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;

async function releases() {
  const all = [];
  for (let page = 1; page <= 3; page++) {
    const res = await fetch(`https://api.github.com/repos/${REPO}/releases?per_page=100&page=${page}`, { headers });
    if (!res.ok) throw new Error(`GitHub API ${res.status} ${res.statusText}`);
    const batch = await res.json();
    all.push(...batch);
    if (batch.length < 100) break;
  }
  return all.filter((r) => !r.draft && !r.prerelease);
}

const parse = (v) => v.replace(/^v/, '').split('.').map(Number);
const compare = (a, b) => {
  const [x, y] = [parse(a), parse(b)];
  return x[0] - y[0] || x[1] - y[1] || x[2] - y[2];
};

/** Bullet points of the Features and Bug Fixes parts of semantic-release notes. */
function bullets(body) {
  const out = [];
  let wanted = false;
  for (const line of (body || '').split(/\r?\n/)) {
    if (/^#{1,4}\s/.test(line)) wanted = /Features|Bug Fixes|Performance|BREAKING/i.test(line);
    else if (wanted && /^\*\s/.test(line)) {
      const text = line
        .replace(/^\*\s+/, '')
        .replace(/,? closes .*$/, '')
        .replace(/\s*\(\[[0-9a-f]{7,}\]\([^)]*\)\)/g, '')
        .replace(/\*\*(stub|tests?|ci):\*\*.*/, '')
        .trim();
      // Release notes are plain text: keep Vue from reading them as markup.
      if (text) out.push(`- ${text.replace(/</g, '&lt;').replace(/\{\{/g, '&#123;&#123;')}`);
    }
  }
  return out;
}

const page = readFileSync(PAGE, 'utf8').replace(/\r\n/g, '\n');
const listed = [...page.matchAll(/^## .*$/gm)].flatMap((m) => m[0].match(/\d+\.\d+\.\d+/g) || []);
if (!listed.length) throw new Error(`no version heading in ${PAGE}`);
const newest = listed.sort(compare).at(-1);

const missing = (await releases()).filter((r) => compare(r.tag_name, newest) > 0).sort((a, b) => compare(b.tag_name, a.tag_name));
if (!missing.length) {
  console.log(`What's New is up to date (${newest}).`);
  process.exit(0);
}
console.log(`Missing: ${missing.map((r) => r.tag_name).join(', ')} (page ends at ${newest}).`);
if (checkOnly) process.exit(1);

const sections = missing.map((r) => {
  const items = bullets(r.body);
  const text = items.length ? items.join('\n') : '- Maintenance release.';
  return `## ${r.tag_name.replace(/^v/, '')}\n\n${text}\n`;
});

const latest = missing[0];
const at = page.search(/^## \d+\.\d+\.\d+/m);
let updated = page.slice(0, at) + sections.join('\n') + '\n' + page.slice(at);
updated = updated.replace(
  /describes \*\*php-vio v[\d.]+\*\* \([\d-]+\)/,
  `describes **php-vio ${latest.tag_name}** (${latest.published_at.slice(0, 10)})`,
);
writeFileSync(PAGE, updated);
console.log(`Added ${missing.length} section(s) to ${PAGE}.`);
