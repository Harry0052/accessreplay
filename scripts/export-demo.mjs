import { mkdir, readFile, writeFile, copyFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { runDemo, DEMO_CASES } from '../src/demo.mjs';

const out = resolve(process.argv[2] ?? 'public-demo');
const reports = resolve(out, 'reports');
await mkdir(reports, { recursive: true });
const summary = process.env.ACCESSREPLAY_REUSE_CI_REPORTS === '1'
  ? JSON.parse(await readFile(resolve(reports, 'summary.json'), 'utf8'))
  : (await runDemo({ outDir: reports })).summary;
if (!summary.ok) throw new Error('Chromium observations disagree with the hand oracle. Refusing to publish.');

const builds = await Promise.all(DEMO_CASES.map(async ({ buildId }) => {
  const source = JSON.parse(await readFile(resolve(reports, buildId + '.json'), 'utf8'));
  return {
    buildId, status: source.status, category: source.category, firstFailingStep: source.firstFailingStep,
    checkpoints: source.checkpoints.map(({ stepId, expected, observed, result, category }) =>
      ({ stepId, expected, observed, result, category })),
  };
}));
await writeFile(resolve(out, 'evidence.json'), JSON.stringify({ builds, keyboard: summary.keyboard }, null, 2) + '\n');

for (const name of ['index.html', 'replay.mjs', 'style.css']) await copyFile(resolve('web', name), resolve(out, name));
const fixtureRoot = resolve(out, 'fixture');
await mkdir(fixtureRoot, { recursive: true });
for (const name of ['shop.css', 'shop.js']) await copyFile(resolve('fixtures/shop', name), resolve(fixtureRoot, name));
for (const { buildId } of builds.filter(({ status }) => status === 'pass' || status === 'fail')) {
  const html = await readFile(resolve('fixtures/shop', buildId, 'index.html'), 'utf8');
  await mkdir(resolve(fixtureRoot, buildId), { recursive: true });
  await writeFile(resolve(fixtureRoot, buildId, 'index.html'), html
    .replace('href="/shop.css"', 'href="../shop.css"').replace('src="/shop.js"', 'src="../shop.js"'));
}
await writeFile(resolve(out, '.nojekyll'), '');
console.log('Published evidence for ' + builds.length + ' Chromium fixture runs.');
