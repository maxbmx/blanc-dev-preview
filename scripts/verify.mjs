// Lokalny odpowiednik CI: lint -> build -> testy. Kończy się kodem != 0 przy pierwszej porażce.
import { spawnSync } from 'node:child_process';

const steps = [
  ['lint', ['run', 'lint']],
  ['build', ['run', 'build']],
  ['test', ['run', 'test']],
];

const results = [];
for (const [name, args] of steps) {
  console.log(`\n=== verify: ${name} (npm ${args.join(' ')}) ===`);
  const started = Date.now();
  const r = spawnSync('npm', args, { stdio: 'inherit', shell: process.platform === 'win32' });
  const ok = r.status === 0;
  results.push({ name, ok, status: r.status, seconds: ((Date.now() - started) / 1000).toFixed(1) });
  if (!ok) break;
}

console.log('\n=== verify summary ===');
for (const r of results) console.log(`${r.ok ? 'PASS' : 'FAIL'}  ${r.name}  (exit ${r.status}, ${r.seconds}s)`);
const allRun = results.length === steps.length && results.every(r => r.ok);
console.log(`VERIFY: ${allRun ? 'PASS' : 'FAIL'}`);
process.exit(allRun ? 0 : 1);
