import { DEFAULT_NEUROCHEMISTRY, deriveCognitiveDynamics, NEURO_PRESETS } from './neurochemistry';
import { initSolverSession, stepSolverSession } from './neuromorphicSolver';
import type {
  EvalProfile,
  EvalProfileSummary,
  EvalTaskResult,
  NeurochemistryState,
  ProblemDomainId,
  WorldProblem,
} from './types';
import { WORLD_PROBLEMS } from './worldProblems';

export function buildEvalProfiles(currentLabNeuro: NeurochemistryState): EvalProfile[] {
  const findPreset = (id: string): NeurochemistryState => {
    const p = NEURO_PRESETS.find((x) => x.id === id);
    return { ...DEFAULT_NEUROCHEMISTRY, ...(p?.state ?? {}) };
  };

  return [
    {
      id: 'balanced-mind',
      name: 'Balanced Neuromorphic Mind (Full PRTM)',
      shortName: 'Balanced Mind',
      description: 'Homeostatic criticality (σ ≈ 1.0), full Kurzweil top-down feedback, 3-factor DA STDP, ACh precision, 5-HT horizon.',
      color: '#38bdf8',
      neuro: findPreset('mathematical-eureka'),
    },
    {
      id: 'feedforward-only',
      name: 'Ablation · No Top-Down PRTM Feedback',
      shortName: 'No Top-Down',
      description: 'Lesions L1/L6 cortico-cortical expectations & hippocampal consolidation (pure feedforward hierarchy).',
      color: '#a78bfa',
      neuro: findPreset('feedforward-lesion'),
    },
    {
      id: 'dopamine-depleted',
      name: 'Ablation · Dopamine Depletion (Low DA)',
      shortName: 'Low Dopamine',
      description: 'Blunts VTA/SNc reward prediction error gating and freezes 3-factor STDP credit assignment.',
      color: '#fbbf24',
      neuro: findPreset('dopamine-depleted'),
    },
    {
      id: 'hyper-excitatory',
      name: 'Ablation · Low GABA Excitotoxicity',
      shortName: 'Hyper-Glu',
      description: 'Supercritical avalanche regime (σ > 1.35) causing hallucinated terms and constraint instability.',
      color: '#fb7185',
      neuro: findPreset('hyper-glutamatergic'),
    },
    {
      id: 'metabolic-fatigue',
      name: 'Ablation · ATP Metabolic Exhaustion',
      shortName: 'Low ATP',
      description: 'Astrocytic energy exhaustion throttling synaptic firing and subcritical collapse (σ < 0.72).',
      color: '#a3e635',
      neuro: findPreset('metabolic-fatigue'),
    },
    {
      id: 'custom-lab',
      name: 'Custom Active Lab Configuration',
      shortName: 'Current Lab',
      description: 'Evaluates your exact live neurochemical sliders and architectural toggles from the Lab.',
      color: '#34d399',
      neuro: { ...currentLabNeuro },
    },
  ];
}

/**
 * Evaluates a single (profile, problem) pair across deterministic seeds and averages results
 * for comparison within this simulation.
 */
export function evaluateSingleTask(
  profile: EvalProfile,
  problem: WorldProblem,
  seeds: number[] = [104729, 224737, 350377],
): EvalTaskResult {
  const dyn = deriveCognitiveDynamics(profile.neuro);

  let accSum = 0;
  let stepsSum = 0;
  let energySum = 0;
  let freeEnergySum = 0;
  let passCount = 0;
  let bestOutput = '';
  let bestAcc = -1;

  for (const seed of seeds) {
    const taskSeed = seed ^ (problem.id.split('').reduce((a, ch) => a * 31 + ch.charCodeAt(0), 7) >>> 0);
    const { state: initState, ctx } = initSolverSession(problem, taskSeed);
    let curr = initState;

    for (let s = 0; s < problem.maxSteps; s++) {
      const { nextState } = stepSolverSession(curr, ctx, profile.neuro);
      curr = nextState;
      if (curr.status === 'solved') break;
    }

    accSum += curr.accuracy;
    stepsSum += curr.step;
    energySum += curr.energyMicroJoules;
    freeEnergySum += curr.freeEnergy;
    if (curr.verified) passCount++;
    if (curr.accuracy > bestAcc) {
      bestAcc = curr.accuracy;
      bestOutput = curr.discoveredOutput;
    }
  }

  const n = seeds.length;
  const meanAcc = accSum / n;
  const meanSteps = Math.round(stepsSum / n);
  const meanEnergy = energySum / n;
  const meanFreeEnergy = freeEnergySum / n;

  // Assumed comparison budget. The simulator has no hardware power measurements.
  const denseGpuEquivalentMicroJoules = problem.maxSteps * 0.42;

  const status: EvalTaskResult['status'] =
    passCount >= Math.ceil(n * 0.66) || meanAcc >= 0.88
      ? 'PASS'
      : meanAcc >= 0.56
        ? 'PARTIAL'
        : 'FAIL';

  return {
    taskId: problem.id,
    taskTitle: problem.title,
    domain: problem.domain,
    profileId: profile.id,
    status,
    accuracy: meanAcc,
    convergenceSteps: meanSteps,
    maxSteps: problem.maxSteps,
    energyMicroJoules: meanEnergy,
    denseGpuEquivalentMicroJoules,
    meanSigma: dyn.branchingSigma,
    finalFreeEnergy: meanFreeEnergy,
    discoveredOutput: bestOutput,
    groundTruth: problem.groundTruthFormula,
  };
}

export function summarizeProfileEvaluation(
  profile: EvalProfile,
  results: EvalTaskResult[],
): EvalProfileSummary {
  const dyn = deriveCognitiveDynamics(profile.neuro);
  const n = Math.max(1, results.length);
  const passCount = results.filter((r) => r.status === 'PASS').length;
  const solveRate = passCount / n;
  const meanAccuracy = results.reduce((a, r) => a + r.accuracy, 0) / n;
  const meanConvergenceSteps = results.reduce((a, r) => a + r.convergenceSteps, 0) / n;
  const totalEnergyMicroJoules = results.reduce((a, r) => a + r.energyMicroJoules, 0);
  const totalDenseEquivalent = results.reduce((a, r) => a + r.denseGpuEquivalentMicroJoules, 0);
  const energyEfficiencyGainX = totalDenseEquivalent / Math.max(0.0001, totalEnergyMicroJoules);

  const domains: ProblemDomainId[] = [
    'symbolic-physics',
    'math-proof',
    'causal-world',
    'combinatorial-opt',
  ];
  const domainScores = {} as Record<ProblemDomainId, number>;
  for (const d of domains) {
    const dr = results.filter((r) => r.domain === d);
    domainScores[d] =
      dr.length > 0
        ? Math.round((dr.reduce((a, r) => a + r.accuracy, 0) / dr.length) * 100)
        : 0;
  }

  const speedBonus = Math.max(0, 1 - meanConvergenceSteps / 52) * 12;
  const criticalityBonus = dyn.criticalityHealth * 10;
  const overallScore = Math.min(
    100,
    Math.round(meanAccuracy * 68 + solveRate * 22 + speedBonus * 0.5 + criticalityBonus * 0.5),
  );

  return {
    profile,
    overallScore,
    solveRate,
    meanAccuracy,
    meanConvergenceSteps,
    totalEnergyMicroJoules,
    energyEfficiencyGainX,
    meanSigma: dyn.branchingSigma,
    criticalityStability: dyn.criticalityHealth,
    domainScores,
    results,
  };
}

export function runFullEvaluationSync(
  profiles: EvalProfile[],
  problems: WorldProblem[] = WORLD_PROBLEMS,
): EvalProfileSummary[] {
  return profiles.map((profile) => {
    const results = problems.map((problem) => evaluateSingleTask(profile, problem));
    return summarizeProfileEvaluation(profile, results);
  });
}

export function generateEvalMarkdownReport(summaries: EvalProfileSummary[]): string {
  const timestamp = new Date().toISOString();
  const lines: string[] = [
    '# Between the Atoms of Consciousness — Simulation results',
    '',
    `Generated: ${timestamp}`,
    `Benchmark Suite: 12 simulated tasks in four domains`,
    '',
    'Each task passes if two of three seeds meet the verification rule or mean accuracy reaches 0.88. The example output comes from the best seed. Proof tasks use supplied steps.',
    '',
    'Energy uses simulated events at 22 pJ each. The comparison assumes 0.42 µJ per allowed step. The ratio compares the assumed budget with modeled usage. No hardware power was measured.',
    '',
    '## Results by profile',
    '',
    '| Profile | Overall Score | Task pass rate | Mean Accuracy | Avg Cycles | Branching σ | Modeled energy (µJ) | Assumed budget / model |',
    '|---|---:|---:|---:|---:|---:|---:|---:|',
  ];

  for (const s of summaries) {
    lines.push(
      `| ${s.profile.name} | **${s.overallScore}/100** | ${(s.solveRate * 100).toFixed(0)}% | ${(s.meanAccuracy * 100).toFixed(1)}% | ${s.meanConvergenceSteps.toFixed(1)} | ${s.meanSigma.toFixed(2)} | ${s.totalEnergyMicroJoules.toFixed(3)} µJ | ${s.energyEfficiencyGainX.toFixed(0)}× |`,
    );
  }

  lines.push('', '## Domain Breakdown (Score / 100)', '');
  lines.push('| Profile | Symbolic Physics | Proof steps | Causal World | Combinatorial Opt |');
  lines.push('|---|---:|---:|---:|---:|');
  for (const s of summaries) {
    lines.push(
      `| ${s.profile.shortName} | ${s.domainScores['symbolic-physics']} | ${s.domainScores['math-proof']} | ${s.domainScores['causal-world']} | ${s.domainScores['combinatorial-opt']} |`,
    );
  }

  const primary = summaries[0];
  if (primary) {
    lines.push('', `## Detailed Task Ledger (${primary.profile.name})`, '');
    lines.push('| Domain | Task | Status | Accuracy | Cycles | Best example | Target |');
    lines.push('|---|---|---|---:|---:|---|---|');
    for (const r of primary.results) {
      lines.push(
        `| ${r.domain} | ${r.taskTitle} | **${r.status}** | ${(r.accuracy * 100).toFixed(1)}% | ${r.convergenceSteps}/${r.maxSteps} | \`${r.discoveredOutput}\` | \`${r.groundTruth}\` |`,
      );
    }
  }

  return lines.join('\n');
}
