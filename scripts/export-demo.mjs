import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { ALLOWED_HOSTS } from '../src/public-catalog.mjs';
import { summarize } from '../web/summary.mjs';

const out = resolve(process.argv[2] ?? 'public-demo');
const raw = await readFile(resolve('data/public-findings.json'), 'utf8');
const findings = JSON.parse(raw);
if (findings.schemaVersion !== '1.0.0') throw new Error('public findings schema is not 1.0.0');
if (!Array.isArray(findings.pages) || findings.pages.length === 0) {
  throw new Error('public findings have no pages');
}
for (const page of findings.pages) {
  const host = new URL(page.url).hostname;
  if (!ALLOWED_HOSTS.has(host)) throw new Error(`Findings include a host outside the allowlist: ${host}`);
  if (page.httpStatus !== 200) throw new Error(`${page.id} was not HTTP 200`);
  if (!Array.isArray(page.stops) || page.stops.length === 0) throw new Error(`${page.id} has no tab stops`);
}
const summary = summarize(findings);
if (!summary.sentence || !summary.rowCount) throw new Error('Could not summarise the public findings');

await mkdir(out, { recursive: true });
for (const name of ['index.html', 'replay.mjs', 'summary.mjs', 'style.css']) {
  await copyFile(resolve('web', name), resolve(out, name));
}
await writeFile(resolve(out, 'findings.json'), raw.endsWith('\n') ? raw : `${raw}\n`);
await writeFile(resolve(out, '.nojekyll'), '');
console.log(`Published ${summary.pageCount} pages and ${summary.rowCount} rows to ${out}`);
