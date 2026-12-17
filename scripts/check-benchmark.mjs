// Compare the simulation with the saved run. This checks reproducibility, not biological validity.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer } from 'vite';

const read = name => readFileSync(new URL('../data/' + name, import.meta.url), 'utf8');
const archive = JSON.parse(read('eval-benchmark-results.json'));
const report = read('eval-benchmark-report.md');
const server = await createServer({
  configFile: false,
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
});

let drift = 0;
function compare(actual, stored, path) {
  if (typeof stored === 'number') {
    const error = Math.abs(actual - stored);
    assert(Number.isFinite(actual) && error <= (Number.isInteger(stored) ? 0 : 1e-10), path);
    drift = Math.max(drift, error);
  } else if (stored && typeof stored === 'object') {
    assert.deepEqual(Object.keys(actual).sort(), Object.keys(stored).sort(), path);
    for (const key of Object.keys(stored)) compare(actual[key], stored[key], path + '.' + key);
  } else {
    assert.equal(actual, stored, path);
  }
}

try {
  const runner = await server.ssrLoadModule('/src/engine/evalHarness.ts');
  const { WORLD_PROBLEMS: tasks } = await server.ssrLoadModule('/src/engine/worldProblems.ts');
  assert.equal(archive.benchmarkSuiteSize, 12);
  assert.equal(tasks.length, archive.benchmarkSuiteSize);
  assert.equal(new Set(tasks.map(t => t.id)).size, tasks.length);
  assert.deepEqual(archive.seedsPerTask, [104729, 224737, 350377]);
  assert.equal(archive.profilesEvaluated, 6);
  const lab = archive.summaries.find(s => s.profile.id === 'custom-lab');
  const profiles = runner.buildEvalProfiles(lab.profile.neuro);
  assert.equal(profiles.length, archive.profilesEvaluated);
  const summaries = runner.runFullEvaluationSync(profiles);
  compare(summaries, archive.summaries, 'summaries');
  for (const summary of summaries) {
    const rows = summary.results;
    assert.equal(rows.length, tasks.length);
    const count = rows.filter(r => r.status === 'PASS').length;
    assert.equal(summary.solveRate, count / tasks.length);
    const assumed = rows.reduce((sum,r) => sum + r.maxSteps * 0.42, 0);
    compare(assumed / Math.max(0.0001, summary.totalEnergyMicroJoules), summary.energyEfficiencyGainX, 'energy ratio');
    console.log(summary.profile.id, count + '/' + tasks.length, 'score', summary.overallScore);
  }
  const normalize = text => text.slice(text.indexOf('# Between')).trim().replace(/\r/g,'').replace(/^Generated: .*$/m,'');
  const fresh = runner.generateEvalMarkdownReport(summaries);
  assert.match(fresh, /simulated events/i);
  assert.equal(normalize(fresh), normalize(report));
  console.log('Checked 72 task summaries across 216 seeded simulations. Maximum absolute difference:',drift);
} finally {
  await server.close();
}
