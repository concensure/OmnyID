import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const page = readFileSync(resolve(root, 'wedding', 'engagement', 'index.html'), 'utf8');
const script = readFileSync(resolve(root, 'wedding', 'assets', 'js', 'proposal-plan.js'), 'utf8');
const failures = [];

for (const field of ['ring-budget', 'proposal-window', 'location-1', 'photographer-plan', 'backup-plan', 'tell-1']) {
  if (!page.includes(`name="${field}"`)) failures.push(`missing ${field} plan field`);
}
if (!/They said yes/.test(page)) failures.push('missing They said yes action');
if (!/does not contact anyone|will not contact your partner/.test(page)) failures.push('privacy boundary is not visible');
if (!/localStorage\.setItem\(storageKey/.test(script)) failures.push('plan is not saved locally');
if (!/localStorage\.setItem\(handoffKey/.test(script)) failures.push('yes handoff is not prepared');
if (!/omits the ring\/proposal budget, names, notes and contact list/.test(script)) failures.push('yes handoff redaction is not documented in code');
if (!/source=proposal_yes/.test(page)) failures.push('yes flow does not use a distinct onboarding source');
if (!/auth=register&amp;source=proposal_yes/.test(page) || !/auth=signin&amp;source=proposal_yes/.test(page)) failures.push('yes handoff is not available to both account creation and sign in');
if (/proposal (?:tools?|plan) (?:cost|price)|paywall/i.test(page)) failures.push('proposal page presents a charge or paywall');

if (failures.length) {
  console.error('Proposal Plan smoke failed:');
  failures.forEach((failure) => console.error(`- ${failure}`));
  process.exit(1);
}
console.log('Proposal Plan smoke passed.');
