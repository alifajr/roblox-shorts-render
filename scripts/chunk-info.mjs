// Prints a JSON array of frame ranges for parallel rendering.
// Usage: node scripts/chunk-info.mjs <CompositionId> <chunkCount>
// Reads the composition's duration from its scene's cues JSON
// (every story scene sets DURATION = cuesData.durationInFrames).
import {readFileSync, readdirSync} from 'node:fs';
import {join} from 'node:path';

const [compId, chunkCountRaw] = process.argv.slice(2);
const chunkCount = Math.max(1, parseInt(chunkCountRaw || '3', 10));
if (!compId) {
  console.error('usage: chunk-info.mjs <CompositionId> <chunkCount>');
  process.exit(1);
}

const root = readFileSync('src/Root.tsx', 'utf8');
const compMatch = root.match(
  new RegExp(`id="${compId}"\\s*\\n?\\s*component=\\{(\\w+)\\}`),
);
if (!compMatch) {
  console.error(`composition ${compId} not found in Root.tsx`);
  process.exit(1);
}
const componentName = compMatch[1];
const importMatch = root.match(
  new RegExp(`import\\s*\\{[^}]*\\b${componentName}\\b[^}]*\\}\\s*from\\s*'([^']+)'`),
);
if (!importMatch) {
  console.error(`import for ${componentName} not found`);
  process.exit(1);
}
const scenePath = join('src', importMatch[1].replace(/^\.\//, '') + '.tsx');
const scene = readFileSync(scenePath, 'utf8');
const cuesMatch = scene.match(/from\s*'\.\.\/data\/([^']+)'/);
if (!cuesMatch) {
  console.error(`no cues import in ${scenePath}`);
  process.exit(1);
}
const cues = JSON.parse(readFileSync(join('src', 'data', cuesMatch[1]), 'utf8'));
const total = cues.durationInFrames;
if (!total) {
  console.error('durationInFrames missing in cues json');
  process.exit(1);
}

const size = Math.ceil(total / chunkCount);
const ranges = [];
for (let start = 0, i = 0; start < total; start += size, i++) {
  ranges.push({index: i, start, end: Math.min(start + size, total) - 1});
}
console.log(JSON.stringify({total, chunks: ranges}));
