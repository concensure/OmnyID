import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'userdemo');
const files = ['index.html', 'demo.css', 'demo.js'].map((name) => resolve(root, name));
const [htmlPath, cssPath, jsPath] = files;
const [html, css, js] = files.map((file) => readFileSync(file, 'utf8'));
const failures = [];

for (const file of files) if (!existsSync(file)) failures.push(`missing public demo asset: ${file}`);
if (!html.includes('Read-only template preview') || !html.includes('Sample dates, figures and names are fictional.')) failures.push('demo must be visibly fictional and read-only');
if (!html.includes('src="../assets/logo/omnyid-logo.png"') || html.includes('brand-mark')) failures.push('demo must reuse the Wedding logo instead of a demo-only mark');
if (!html.includes('Notice of Intended Marriage (NOIM)') || !html.includes('Legal requirement · fictional example')) failures.push('Today must include a fictional NOIM legal-decision example');
if (!html.includes('<meta name="robots" content="noindex, nofollow">')) failures.push('demo must remain out of search indexes');
if (!html.includes('<link rel="canonical" href="https://omnyid.com/wedding/userdemo/">')) failures.push('demo canonical is missing');
if (!html.includes('href="/wedding/"')) failures.push('demo must offer a bounded Wedding-home exit');
if (!html.includes('data-demo-tab="today"') || !html.includes('data-demo-panel="memories"')) failures.push('demo needs its local Wedding section navigation');
if (!css.includes('@media (max-width: 760px)') || !css.includes('env(safe-area-inset-left)') || !css.includes('overflow-x: auto')) failures.push('demo is missing phone navigation or safe-area treatment');
if (!js.includes('panel.hidden = !active') || !js.includes('aria-pressed')) failures.push('demo navigation must manage visible panels and state accessibly');
if (/<form\b|<input\b|<textarea\b/i.test(html)) failures.push('read-only demo must not contain data-entry controls');
if (/\b(fetch|XMLHttpRequest|WebSocket|localStorage|sessionStorage)\b/.test(`${html}\n${css}\n${js}`)) failures.push('demo must not make requests or persist browser data');
if (/api\.omnyid\.com|photo-wall-demo|response_workspace|wedding_plan/i.test(`${html}\n${css}\n${js}`)) failures.push('demo must not reference protected account or workspace identifiers');
for (const reference of [...html.matchAll(/(?:href|src)="([^"]+)"/g)].map((match) => match[1])) {
  if (reference.startsWith('#')) continue;
  if (/^https?:\/\//.test(reference) || reference.startsWith('/')) continue;
  if (!existsSync(resolve(root, reference))) failures.push(`demo references a missing local asset: ${reference}`);
}

if (failures.length) {
  console.error(failures.map((failure) => `FAIL: ${failure}`).join('\n'));
  process.exit(1);
}

console.log(`PASS: Wedding public demo is self-contained (${htmlPath}, ${cssPath}, ${jsPath})`);
