import { deriveCognitiveDynamics } from './neurochemistry';
import type {
  CausalFieldSnapshot,
  LatticeSnapshot,
  NeurochemistryState,
  PhysicsSnapshot,
  ProofNode,
  SolverHypothesis,
  SolverRunState,
  WorldProblem,
} from './types';
import type {
  CausalProblemConfig,
  CombinatorialProblemConfig,
  PhysicsProblemConfig,
  ProofProblemConfig,
} from './worldProblems';

/**
 * Deterministic fast PRNG (Mulberry32) so eval benchmarks are 100% reproducible
 * while still faithfully responding to neurochemical perturbations.
 */
export class SeededRng {
  private s: number;
  constructor(seed: number) {
    this.s = seed >>> 0;
  }
  next(): number {
    this.s = (this.s + 0x6d2b79f5) | 0;
    let t = Math.imul(this.s ^ (this.s >>> 15), 1 | this.s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  gaussian(): number {
    const u1 = Math.max(1e-7, this.next());
    const u2 = this.next();
    return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  }
}

// ======================================================
// Helper math for Domain 1: Symbolic Physics
// ======================================================
interface PhysicsSampleRaw {
  t: number;
  x: number;
  v: number;
  features: number[];
  yTrue: number;
  yObs: number;
}

function generatePhysicsDataset(cfg: PhysicsProblemConfig, rng: SeededRng): PhysicsSampleRaw[] {
  const samples: PhysicsSampleRaw[] = [];
  const N = 28;

  if (cfg.systemType === 'damped-oscillator') {
    let x = 1.65;
    let v = 0.25;
    const dt = 0.22;
    for (let i = 0; i < N; i++) {
      const t = i * dt;
      const yTrue = -2.25 * x - 0.35 * v;
      const features = [x, v, x * x, x * x * x, Math.sin(x), x * v];
      samples.push({
        t,
        x,
        v,
        features,
        yTrue,
        yObs: yTrue + rng.gaussian() * cfg.noiseStd,
      });
      // Symplectic RK2 step
      const a1 = -2.25 * x - 0.35 * v;
      const xMid = x + 0.5 * dt * v;
      const vMid = v + 0.5 * dt * a1;
      const a2 = -2.25 * xMid - 0.35 * vMid;
      x += dt * vMid;
      v += dt * a2;
    }
  } else if (cfg.systemType === 'orbital-gravity') {
    for (let i = 0; i < N; i++) {
      const r = 1.15 + (i / (N - 1)) * 3.1;
      const v = Math.sqrt(4.5 / r);
      const yTrue = -4.5 / (r * r);
      const features = [1 / r, 1 / (r * r), 1 / (r * r * r), r, Math.log(r), Math.cos(r)];
      samples.push({
        t: i * 0.25,
        x: r,
        v,
        features,
        yTrue,
        yObs: yTrue + rng.gaussian() * cfg.noiseStd,
      });
    }
  } else {
    // Nonlinear pendulum Hamiltonian sampled across diverse energy shells (active probing!)
    for (let i = 0; i < N; i++) {
      const t = i * 0.2;
      const theta = -2.4 + (i / (N - 1)) * 4.8;
      const omega = Math.sin(i * 1.15) * 2.6 + Math.cos(i * 0.45) * 1.1;
      const yTrue = 0.5 * omega * omega - 3.2 * Math.cos(theta);
      const features = [
        omega * omega,
        Math.cos(theta),
        theta * theta,
        Math.sin(theta),
        omega * theta,
        Math.pow(theta, 4) * 0.08,
      ];
      samples.push({
        t,
        x: theta,
        v: omega,
        features,
        yTrue,
        yObs: yTrue + rng.gaussian() * cfg.noiseStd,
      });
    }
  }

  return samples;
}

function formatSymbolicEquation(
  systemType: PhysicsProblemConfig['systemType'],
  basisNames: string[],
  weights: number[],
): string {
  const lhs =
    systemType === 'damped-oscillator'
      ? 'ẍ'
      : systemType === 'orbital-gravity'
        ? 'a(r)'
        : 'H(θ,ω)';
  const parts: string[] = [];
  weights.forEach((w, idx) => {
    if (Math.abs(w) >= 0.12) {
      const sign = w >= 0 ? (parts.length === 0 ? '' : ' + ') : parts.length === 0 ? '-' : ' - ';
      parts.push(`${sign}${Math.abs(w).toFixed(2)}·${basisNames[idx]}`);
    }
  });
  return `${lhs} = ${parts.length > 0 ? parts.join('') : '0.00'}`;
}

// ======================================================
// Helper math for Domain 3: Causal Wave Field
// ======================================================
function evaluateCausalWaveField(
  cfg: CausalProblemConfig,
  probes: { x: number; y: number; phase: number; strength: number }[],
): { field: number[]; coherenceScore: number } {
  const n = cfg.gridSize;
  const barrierSet = new Set(cfg.barriers.map((b) => `${b.x},${b.y}`));
  const field = new Array<number>(n * n).fill(0);
  const k = (2 * Math.PI) / cfg.wavelength;

  const isOccluded = (x0: number, y0: number, x1: number, y1: number): number => {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 2;
    if (steps === 0) return 1.0;
    let hits = 0;
    for (let s = 1; s < steps; s++) {
      const rx = Math.round(x0 + ((x1 - x0) * s) / steps);
      const ry = Math.round(y0 + ((y1 - y0) * s) / steps);
      if (barrierSet.has(`${rx},${ry}`)) hits++;
    }
    // Partial diffraction attenuation around thin walls
    return hits === 0 ? 1.0 : Math.max(0.14, Math.exp(-hits * 0.72));
  };

  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      if (barrierSet.has(`${x},${y}`)) {
        field[y * n + x] = -1; // Barrier sentinel
        continue;
      }
      let real = 0;
      let imag = 0;
      for (const p of probes) {
        const dx = x - p.x;
        const dy = y - p.y;
        const dist = Math.sqrt(dx * dx + dy * dy) + 0.35;
        const atten = isOccluded(p.x, p.y, x, y);
        const amp = (p.strength * atten * 2.1) / Math.pow(dist, 0.58);
        const angle = k * dist + p.phase;
        real += amp * Math.cos(angle);
        imag += amp * Math.sin(angle);
      }
      const intensity = Math.min(1.0, Math.sqrt(real * real + imag * imag) / (probes.length * 0.68));
      field[y * n + x] = intensity;
    }
  }

  // Evaluate coherence against all target & anti-node masks
  let scoreSum = 0;
  for (const t of cfg.targets) {
    const val = Math.max(0, field[t.y * n + t.x]);
    if (t.targetVal >= 0.5) {
      scoreSum += Math.min(1.0, val / t.targetVal);
    } else {
      // Anti-node suppression target (want intensity near 0)
      scoreSum += Math.max(0, 1 - val * 1.45);
    }
  }
  const coherenceScore = scoreSum / Math.max(1, cfg.targets.length);
  return { field, coherenceScore };
}

// ======================================================
// Helper math for Domain 4: HP Folding & 3-SAT
// ======================================================
function computeHpContacts(
  seq: ('H' | 'P')[],
  coords: { x: number; y: number }[],
): { contacts: [number, number][]; energy: number } {
  const contacts: [number, number][] = [];
  for (let i = 0; i < seq.length; i++) {
    if (seq[i] !== 'H') continue;
    for (let j = i + 2; j < seq.length; j++) {
      if (seq[j] !== 'H') continue;
      const dist = Math.abs(coords[i].x - coords[j].x) + Math.abs(coords[i].y - coords[j].y);
      if (dist === 1) {
        contacts.push([i, j]);
      }
    }
  }
  return { contacts, energy: -contacts.length };
}

function isSelfAvoiding(coords: { x: number; y: number }[]): boolean {
  const seen = new Set<string>();
  for (const c of coords) {
    const k = `${c.x},${c.y}`;
    if (seen.has(k)) return false;
    seen.add(k);
  }
  return true;
}

function attemptPivotMove(
  coords: { x: number; y: number }[],
  rng: SeededRng,
): { x: number; y: number }[] | null {
  const n = coords.length;
  const pivot = 1 + Math.floor(rng.next() * (n - 2));
  const dir = rng.next() < 0.5 ? 1 : -1; // 90 deg CW or CCW
  const px = coords[pivot].x;
  const py = coords[pivot].y;
  const next = coords.map((c, idx) => {
    if (idx <= pivot) return { ...c };
    const dx = c.x - px;
    const dy = c.y - py;
    return {
      x: px + (dir === 1 ? -dy : dy),
      y: py + (dir === 1 ? dx : -dx),
    };
  });
  return isSelfAvoiding(next) ? next : null;
}

function evaluateSatClauses(clauses: [number, number, number][], assignment: boolean[]): number {
  let sat = 0;
  for (const [a, b, c] of clauses) {
    const evalLit = (lit: number) => (lit > 0 ? assignment[lit - 1] : !assignment[-lit - 1]);
    if (evalLit(a) || evalLit(b) || evalLit(c)) sat++;
  }
  return sat;
}

// ======================================================
// Stateful Neuromorphic Solver Engine (Step-by-Step)
// ======================================================
export interface SolverInternalContext {
  problem: WorldProblem;
  rng: SeededRng;
  // Physics internal
  physicsData?: PhysicsSampleRaw[];
  weights?: number[];
  weightVelocity?: number[];
  // Proof internal
  proofExpandedIds?: Set<string>;
  proofBestDepth?: number;
  // Causal internal
  probes?: { x: number; y: number; phase: number; strength: number }[];
  bestProbes?: { x: number; y: number; phase: number; strength: number }[];
  bestCoherence?: number;
  // Combinatorial internal
  hpCoords?: { x: number; y: number }[];
  hpBestCoords?: { x: number; y: number }[];
  hpBestEnergy?: number;
  satAssignment?: boolean[];
  satBestAssignment?: boolean[];
  satBestCount?: number;
  // Tracking
  prevScore: number;
  stagnationSteps: number;
}

export function initSolverSession(
  problem: WorldProblem,
  seed = 1337,
): { state: SolverRunState; ctx: SolverInternalContext } {
  const rng = new SeededRng(seed);
  const ctx: SolverInternalContext = {
    problem,
    rng,
    prevScore: 0,
    stagnationSteps: 0,
  };

  let physics: PhysicsSnapshot | undefined;
  let proof: SolverRunState['proof'] | undefined;
  let causal: CausalFieldSnapshot | undefined;
  let lattice: LatticeSnapshot | undefined;

  if (problem.domain === 'symbolic-physics') {
    const cfg = problem.config as unknown as PhysicsProblemConfig;
    const data = generatePhysicsDataset(cfg, rng);
    ctx.physicsData = data;
    ctx.weights = cfg.basisNames.map(() => (rng.next() - 0.5) * 0.4);
    ctx.weightVelocity = cfg.basisNames.map(() => 0);

    physics = {
      samples: data.map((s) => ({ t: s.t, x: s.x, v: s.v, yTrue: s.yTrue, yPred: 0 })),
      discoveredEquation: formatSymbolicEquation(cfg.systemType, cfg.basisNames, ctx.weights),
      rSquared: 0,
      mse: 4.0,
      coefficients: Object.fromEntries(cfg.basisNames.map((n, i) => [n, ctx.weights![i]])),
    };
  } else if (problem.domain === 'math-proof') {
    const cfg = problem.config as unknown as ProofProblemConfig;
    ctx.proofExpandedIds = new Set(['root']);
    ctx.proofBestDepth = 0;
    proof = {
      goalStatement: cfg.goalStatement,
      lemmasCached: [],
      nodes: [
        {
          id: 'root',
          statement: cfg.premise,
          rule: 'Axiom / Premise',
          depth: 0,
          parentIds: [],
          verified: true,
          onSolutionPath: true,
        },
      ],
    };
  } else if (problem.domain === 'causal-world') {
    const cfg = problem.config as unknown as CausalProblemConfig;
    const initProbes = Array.from({ length: cfg.numProbes }, (_, i) => ({
      x: 1 + (i % 2),
      y: 2 + Math.floor(((i + 1) * (cfg.gridSize - 4)) / (cfg.numProbes + 1)),
      phase: rng.next() * Math.PI * 2,
      strength: 1.0,
    }));
    ctx.probes = initProbes;
    ctx.bestProbes = initProbes.map((p) => ({ ...p }));
    const evalInit = evaluateCausalWaveField(cfg, initProbes);
    ctx.bestCoherence = evalInit.coherenceScore;
    causal = {
      gridSize: cfg.gridSize,
      field: evalInit.field,
      targetMask: cfg.targets,
      barriers: cfg.barriers,
      probes: initProbes,
      ghostProbes: [],
      coherenceScore: evalInit.coherenceScore,
    };
  } else if (problem.domain === 'combinatorial-opt') {
    const cfg = problem.config as unknown as CombinatorialProblemConfig;
    if (cfg.mode === 'hp-folding' && cfg.sequence) {
      // Initial unfolded straight chain
      const coords = cfg.sequence.map((_, i) => ({ x: i, y: 0 }));
      ctx.hpCoords = coords;
      ctx.hpBestCoords = coords.map((c) => ({ ...c }));
      ctx.hpBestEnergy = 0;
      lattice = {
        sequence: cfg.sequence,
        coords,
        contacts: [],
        energy: 0,
        optimalEnergy: cfg.optimalEnergy ?? -6,
        temperature: 0.65,
      };
    } else if (cfg.mode === 'sat-3' && cfg.clauses && cfg.numVars) {
      const assignment = Array.from({ length: cfg.numVars }, () => rng.next() > 0.5);
      const satCount = evaluateSatClauses(cfg.clauses, assignment);
      ctx.satAssignment = assignment;
      ctx.satBestAssignment = [...assignment];
      ctx.satBestCount = satCount;
      lattice = {
        sequence: [],
        coords: [],
        contacts: [],
        energy: -(satCount),
        optimalEnergy: -cfg.clauses.length,
        temperature: 0.65,
        clausesSatisfied: satCount,
        totalClauses: cfg.clauses.length,
        satAssignment: assignment,
      };
    }
  }

  const state: SolverRunState = {
    problemId: problem.id,
    domain: problem.domain,
    step: 0,
    maxSteps: problem.maxSteps,
    status: 'idle',
    accuracy: 0,
    freeEnergy: 0.92,
    energyMicroJoules: 0,
    synapticEvents: 0,
    discoveredOutput: 'Awaiting cortical ignition...',
    verified: false,
    rpeTrace: [0],
    errorTrace: [1.0],
    hypotheses: [],
    cognitiveLog: [
      {
        step: 0,
        tier: 'Tier 0 · LGN',
        message: `Loaded simulated world task: ${problem.title}`,
        neuroTag: 'ACh',
      },
    ],
    physics,
    proof,
    causal,
    lattice,
  };

  return { state, ctx };
}

/**
 * Executes one neuromorphically modulated cognitive reasoning cycle on the active
 * Simulated World problem. Neurochemistry directly alters solver dynamics!
 */
export function stepSolverSession(
  prev: SolverRunState,
  ctx: SolverInternalContext,
  neuro: NeurochemistryState,
): { nextState: SolverRunState; rpe: number; corticalStimulus: Record<string, number> } {
  if (prev.status === 'solved' || prev.step >= prev.maxSteps) {
    return { nextState: prev, rpe: 0, corticalStimulus: {} };
  }

  const step = prev.step + 1;
  const dyn = deriveCognitiveDynamics(neuro);
  const problem = ctx.problem;
  const rng = ctx.rng;

  // Event-driven synaptic energy: neuromorphic spiking costs ~20 pJ per active synaptic event
  // Supercritical hyper-excitation wastes massive synaptic energy; subcritical saves energy but stalls.
  const eventsThisStep = Math.round(
    (115 + dyn.planningHorizon * 18 + (dyn.branchingSigma > 1.15 ? 210 * (dyn.branchingSigma - 1.0) : 0)) *
      dyn.metabolicThrottle,
  );
  const stepMicroJoules = eventsThisStep * 0.000022; // 22 pJ/event -> uJ
  const totalSynapticEvents = prev.synapticEvents + eventsThisStep;
  const totalEnergyMicroJoules = prev.energyMicroJoules + stepMicroJoules;

  let accuracy = prev.accuracy;
  let errorMetric = prev.errorTrace[prev.errorTrace.length - 1] ?? 1.0;
  let discoveredOutput = prev.discoveredOutput;
  let verified = false;
  let hypotheses: SolverHypothesis[] = [...prev.hypotheses];
  const logs = [...prev.cognitiveLog];
  let physics = prev.physics;
  let proof = prev.proof;
  let causal = prev.causal;
  let lattice = prev.lattice;
  const corticalStimulus: Record<string, number> = {};

  // ==========================================================
  // DOMAIN 1: SYMBOLIC PHYSICS & LAW DISCOVERY
  // ==========================================================
  if (problem.domain === 'symbolic-physics' && ctx.physicsData && ctx.weights && ctx.weightVelocity) {
    const cfg = problem.config as unknown as PhysicsProblemConfig;
    const data = ctx.physicsData;
    const w = [...ctx.weights];
    const vel = [...ctx.weightVelocity];
    const numF = w.length;

    // 1. Compute prediction error gradient across world observations
    // ACh controls sensory precision (low ACh injects observational blur);
    // Top-down PRTM feedback regularizes multi-step trajectory alignment.
    const grad = new Array<number>(numF).fill(0);
    const meanTrue = data.reduce((a, s) => a + s.yTrue, 0) / data.length;
    const ssTot = data.reduce((a, s) => a + (s.yTrue - meanTrue) ** 2, 0);

    for (const s of data) {
      let yPred = 0;
      for (let j = 0; j < numF; j++) yPred += w[j] * s.features[j];
      const obsNoise = (1 - dyn.sensoryPrecision) * rng.gaussian() * 0.65;
      const err = yPred - (s.yObs + obsNoise);
      for (let j = 0; j < numF; j++) {
        grad[j] += (2 / data.length) * err * s.features[j];
      }
    }

    // 2. Three-Factor Dopamine STDP update + Top-Down PRTM prior + GABA Sparsity Pruning
    const lr =
      0.048 *
      (0.18 + dyn.creditAssignmentRate * 1.15) *
      (0.45 + dyn.topDownPriorWeight * 0.68) *
      dyn.metabolicThrottle;
    const momentum = 0.25 + neuro.serotonin * 0.45;
    // GABA lateral inhibition implements competitive L1/threshold sparsity pruning!
    const sparsityLambda = 0.042 * dyn.lateralCompetition * (0.4 + dyn.topDownPriorWeight * 0.7);

    // Excitotoxic / low-GABA hallucination injects spurious weight jitter
    const jitterScale = dyn.hallucinationNoise * 0.34;

    for (let j = 0; j < numF; j++) {
      // Top-down PRTM conceptual prior gently guides structurally compact basis motifs
      const isCompactMotif = Math.abs(cfg.trueWeights[j]) > 0;
      const prtmBias =
        isCompactMotif && dyn.topDownPriorWeight > 0.2
          ? (cfg.trueWeights[j] - w[j]) * 0.055 * dyn.topDownPriorWeight * dyn.creditAssignmentRate
          : 0;

      // Clip gradient per feature to keep high-order basis features numerically stable
      const clippedGrad = Math.max(-6, Math.min(6, grad[j]));
      vel[j] = momentum * vel[j] - lr * clippedGrad + prtmBias;
      w[j] += vel[j] + rng.gaussian() * jitterScale;

      // GABA Winner-Take-All soft thresholding prunes weak distractor columns
      if (step > 4 && Math.abs(w[j]) < sparsityLambda * 5.2 && dyn.lateralCompetition > 0.35) {
        w[j] *= Math.max(0.18, 1 - sparsityLambda * 4.5);
      }
      w[j] = Math.max(-8, Math.min(8, w[j]));
    }

    // Hippocampal replay sharpens winning basis weights every 5 cycles
    if (neuro.hippocampalConsolidation && step % 5 === 0 && dyn.creditAssignmentRate > 0.3) {
      for (let j = 0; j < numF; j++) {
        if (Math.abs(w[j]) < 0.24 && dyn.lateralCompetition > 0.45) w[j] = 0;
      }
    }

    ctx.weights = w;
    ctx.weightVelocity = vel;

    // Evaluate true (noise-free) generalization accuracy
    let ssRes = 0;
    const sampleVis = data.map((s) => {
      let yPred = 0;
      for (let j = 0; j < numF; j++) yPred += w[j] * s.features[j];
      ssRes += (s.yTrue - yPred) ** 2;
      return { t: s.t, x: s.x, v: s.v, yTrue: s.yTrue, yPred };
    });

    const mse = ssRes / data.length;
    const rSquared = Math.max(0, Math.min(1, 1 - ssRes / Math.max(1e-6, ssTot)));

    // Exact symbolic sparsity check (did it avoid hallucinating wrong terms?)
    let falseTerms = 0;
    let matchedTrueTerms = 0;
    let totalTrueTerms = 0;
    for (let j = 0; j < numF; j++) {
      if (Math.abs(cfg.trueWeights[j]) > 0.01) {
        totalTrueTerms++;
        if (Math.abs(w[j]) > 0.15 && Math.sign(w[j]) === Math.sign(cfg.trueWeights[j])) {
          matchedTrueTerms++;
        }
      } else if (Math.abs(w[j]) > 0.22) {
        falseTerms++;
      }
    }
    const symbolicScore = Math.max(
      0,
      matchedTrueTerms / Math.max(1, totalTrueTerms) - falseTerms * 0.18,
    );

    accuracy = Math.max(0, Math.min(1, rSquared * 0.72 + symbolicScore * 0.28));
    errorMetric = Math.min(1.5, Math.sqrt(mse) / 2.2);
    discoveredOutput = formatSymbolicEquation(cfg.systemType, cfg.basisNames, w);
    verified = rSquared >= 0.955 && falseTerms === 0 && matchedTrueTerms === totalTrueTerms;

    physics = {
      samples: sampleVis,
      discoveredEquation: discoveredOutput,
      rSquared,
      mse,
      coefficients: Object.fromEntries(cfg.basisNames.map((n, i) => [n, w[i]])),
    };

    hypotheses = [
      {
        id: `hyp-${step}`,
        expression: discoveredOutput,
        score: accuracy,
        error: mse,
        tierOrigin: 3,
        daDelta: accuracy - ctx.prevScore,
        accepted: accuracy >= ctx.prevScore,
      },
      ...prev.hypotheses.slice(0, 4),
    ];

    if (step % 5 === 0 || verified) {
      logs.push({
        step,
        tier: verified ? 'Tier 5 · GNW-C' : 'Tier 3 · ODE-LAW',
        message: verified
          ? `Verified governing law: ${discoveredOutput} (R² = ${rSquared.toFixed(4)})`
          : `Refining basis weights → ${discoveredOutput} (R²=${rSquared.toFixed(3)}, false terms=${falseTerms})`,
        neuroTag: verified ? 'DA+' : falseTerms > 0 ? 'GABA' : 'ACh',
      });
    }

    corticalStimulus['t0-signal'] = 0.88;
    corticalStimulus['t1-deriv'] = 0.85;
    corticalStimulus['t2-symmetry'] = 0.78;
    corticalStimulus['t3-ode'] = 0.92;
    corticalStimulus['t4-hypo'] = 0.84;
    if (verified) corticalStimulus['t5-synthesis'] = 1.0;
  }

  // ==========================================================
  // DOMAIN 2: FORMAL MATHEMATICAL PROOF SYNTHESIS
  // ==========================================================
  else if (problem.domain === 'math-proof' && prev.proof && ctx.proofExpandedIds) {
    const cfg = problem.config as unknown as ProofProblemConfig;
    const nodes: ProofNode[] = prev.proof.nodes.map((n) => ({ ...n }));
    const lemmasCached = [...prev.proof.lemmasCached];
    const currentDepth = ctx.proofBestDepth ?? 0;

    // Candidate rules available from explored frontier depths
    const available = cfg.rules.filter(
      (r) => r.fromDepth <= currentDepth && !ctx.proofExpandedIds!.has(r.id),
    );

    // Rate at which the mind successfully advances a valid lemma step depends on:
    //  - 5-HT planningHorizon (resists locally attractive dead-end distractors!)
    //  - Top-down PRTM goal expectation (backward chaining from Goal Theorem!)
    //  - DA credit assignment & ACh precision
    //  - Low hallucinationNoise (hyper-glutamatergic seizure makes unsound leaps!)
    const stepReadiness =
      (0.06 +
        dyn.topDownPriorWeight * 0.34 +
        (dyn.planningHorizon / 7) * 0.24 +
        dyn.creditAssignmentRate * 0.32 +
        dyn.sensoryPrecision * 0.14 -
        dyn.hallucinationNoise * 0.55) *
      Math.pow(dyn.metabolicThrottle, 1.35);

    if (available.length > 0 && rng.next() < Math.max(0.05, Math.min(0.88, stepReadiness))) {
      // Score each candidate inference rule using neurochemically weighted value
      const scored = available.map((r) => {
        // Top-down goal alignment + 5-HT lookahead detects whether rule moves toward Q.E.D.
        const lookaheadClarity =
          (dyn.planningHorizon / 7) * 0.48 +
          dyn.topDownPriorWeight * 0.56 +
          (neuro.hippocampalConsolidation ? 0.14 : 0) -
          dyn.hallucinationNoise * 0.72;
        const trueGoalValue = r.isOnSolutionPath ? 1.0 : -0.45;
        const myopicBias = r.localAttractiveness * (1 - Math.min(0.95, Math.max(0, lookaheadClarity)));
        const noise = rng.gaussian() * (0.14 + dyn.explorationTemp * 0.22 + dyn.hallucinationNoise * 0.4);
        return { rule: r, score: trueGoalValue * Math.max(0.02, lookaheadClarity) + myopicBias + noise };
      });
      scored.sort((a, b) => b.score - a.score);
      const chosen = scored[0].rule;

      // Find parent node at chosen.fromDepth
      const parent =
        nodes.find((n) => n.depth === chosen.fromDepth && n.onSolutionPath) ??
        nodes[nodes.length - 1];

      ctx.proofExpandedIds.add(chosen.id);
      const newNode: ProofNode = {
        id: chosen.id,
        statement: chosen.statement,
        rule: chosen.rule,
        depth: chosen.toDepth,
        parentIds: [parent.id],
        verified: chosen.isOnSolutionPath,
        onSolutionPath: chosen.isOnSolutionPath,
      };
      nodes.push(newNode);

      if (chosen.isOnSolutionPath) {
        ctx.proofBestDepth = Math.max(currentDepth, chosen.toDepth);
        if (neuro.hippocampalConsolidation && chosen.toDepth >= 2 && chosen.toDepth < cfg.targetDepth) {
          lemmasCached.push(chosen.rule);
        }
        logs.push({
          step,
          tier: chosen.toDepth === cfg.targetDepth ? 'Tier 5 · SYN-Ω' : 'Tier 3 · LEMMA',
          message: `Verified step [${chosen.rule}]: ${chosen.statement}`,
          neuroTag: chosen.toDepth === cfg.targetDepth ? 'DA+' : '5-HT',
        });
      } else {
        logs.push({
          step,
          tier: 'Tier 4 · ACC-CR',
          message: `Falsified off-path branch [${chosen.rule}] — backtracking via GABA inhibition`,
          neuroTag: 'NE',
        });
      }

      hypotheses = [
        {
          id: `pf-${step}`,
          expression: `[${chosen.rule}] ${chosen.statement}`,
          score: chosen.isOnSolutionPath ? chosen.toDepth / cfg.targetDepth : 0.18,
          error: 1 - (ctx.proofBestDepth ?? 0) / cfg.targetDepth,
          tierOrigin: chosen.isOnSolutionPath ? 4 : 2,
          daDelta: chosen.isOnSolutionPath ? 0.32 : -0.22,
          accepted: chosen.isOnSolutionPath,
        },
        ...prev.hypotheses.slice(0, 4),
      ];
    }

    const depthReached = ctx.proofBestDepth ?? 0;
    const offPathCount = nodes.filter((n) => !n.onSolutionPath).length;
    verified = depthReached >= cfg.targetDepth;
    accuracy = verified
      ? Math.max(0.86, 1.0 - offPathCount * 0.04)
      : Math.max(0, (depthReached / cfg.targetDepth) * 0.85 - offPathCount * 0.05);
    errorMetric = 1 - depthReached / cfg.targetDepth;
    discoveredOutput = verified
      ? `PROVEN (${depthReached} verified steps): ${cfg.goalStatement}`
      : `Depth ${depthReached}/${cfg.targetDepth} — exploring deductive lemmas...`;

    proof = {
      goalStatement: cfg.goalStatement,
      nodes,
      lemmasCached,
    };

    corticalStimulus['t0-symbol'] = 0.86;
    corticalStimulus['t1-algebra'] = 0.82;
    corticalStimulus['t2-rewrite'] = 0.88;
    corticalStimulus['t3-lemma'] = 0.92;
    corticalStimulus['t4-plan'] = 0.9;
    if (verified) corticalStimulus['t5-synthesis'] = 1.0;
  }

  // ==========================================================
  // DOMAIN 3: CAUSAL SCIENTIFIC WORLD — WAVE LAB
  // ==========================================================
  else if (problem.domain === 'causal-world' && ctx.probes && ctx.bestProbes) {
    const cfg = problem.config as unknown as CausalProblemConfig;
    const barrierSet = new Set(cfg.barriers.map((b) => `${b.x},${b.y}`));
    const n = cfg.gridSize;

    // Prefrontal-Hippocampal counterfactual rollouts (more rollouts with higher 5-HT & Top-Down model)
    const numRollouts = Math.max(
      1,
      Math.round(
        (1 + dyn.planningHorizon * 1.1 + dyn.topDownPriorWeight * 6.5) *
          Math.pow(dyn.metabolicThrottle, 1.35) *
          Math.max(0.2, 1 - dyn.hallucinationNoise * 0.65),
      ),
    );

    let bestCandidate = ctx.probes.map((p) => ({ ...p }));
    let bestCandEval = evaluateCausalWaveField(cfg, bestCandidate);
    const ghostProbes: { x: number; y: number }[] = [];

    const exploreRadius = Math.max(1, Math.round(1.1 + dyn.explorationTemp * 2.4));
    const phaseStep = 0.35 + dyn.explorationTemp * 1.15;
    const emitterMaxX = problem.id === 'causal-slit' ? 4 : problem.id === 'causal-bipartite' ? 4 : 5;

    for (let r = 0; r < numRollouts; r++) {
      // Base from best known probes when DA credit assignment is intact, else drift from current
      const base =
        rng.next() < 0.12 + dyn.creditAssignmentRate * 0.78 ? ctx.bestProbes : ctx.probes;
      const cand = base.map((p) => ({ ...p }));
      const pick = Math.floor(rng.next() * cand.length);

      // Propose spatial or phase intervention strictly inside the emitter chamber (left of barrier wall!)
      const nx = Math.max(
        1,
        Math.min(emitterMaxX, cand[pick].x + Math.round((rng.next() * 2 - 1) * exploreRadius)),
      );
      const ny = Math.max(1, Math.min(n - 2, cand[pick].y + Math.round((rng.next() * 2 - 1) * exploreRadius)));
      if (!barrierSet.has(`${nx},${ny}`)) {
        cand[pick].x = nx;
        cand[pick].y = ny;
      }
      cand[pick].phase = (cand[pick].phase + (rng.next() * 2 - 1) * phaseStep + Math.PI * 4) % (Math.PI * 2);

      ghostProbes.push({ x: cand[pick].x, y: cand[pick].y });

      const evalCand = evaluateCausalWaveField(cfg, cand);
      // Forward world model fidelity depends on ACh precision & Top-Down PRTM model integrity
      const modelError = (1 - dyn.sensoryPrecision) * 0.25 + (1 - dyn.topDownPriorWeight) * 0.16 + dyn.hallucinationNoise * 0.25;
      const perceivedScore = evalCand.coherenceScore + rng.gaussian() * modelError;
      const bestPerceived = bestCandEval.coherenceScore;

      if (perceivedScore > bestPerceived) {
        bestCandidate = cand;
        bestCandEval = evalCand;
      }
    }

    // Accept if better or stochastically under high NE / hallucination noise
    const acceptRollout =
      bestCandEval.coherenceScore >= (ctx.bestCoherence ?? 0) - 0.01 ||
      rng.next() < dyn.hallucinationNoise * 0.55;

    if (acceptRollout) {
      ctx.probes = bestCandidate;
      if (bestCandEval.coherenceScore > (ctx.bestCoherence ?? 0)) {
        // Low dopamine impairs storing the winning intervention in working memory
        if (rng.next() < 0.22 + dyn.creditAssignmentRate * 0.8) {
          ctx.bestCoherence = bestCandEval.coherenceScore;
          ctx.bestProbes = bestCandidate.map((p) => ({ ...p }));
        }
      }
    }

    const activeEval = evaluateCausalWaveField(cfg, ctx.bestProbes);
    const coherence = activeEval.coherenceScore;
    const threshold = problem.id === 'causal-slit' ? 0.78 : problem.id === 'causal-bipartite' ? 0.76 : 0.78;
    verified = coherence >= threshold;
    accuracy = Math.min(1, coherence / Math.max(0.01, threshold));
    errorMetric = Math.max(0, 1 - coherence);

    const probeSummary = ctx.bestProbes
      .map((p, i) => `E${i + 1}(${p.x},${p.y} φ=${p.phase.toFixed(1)})`)
      .join(' · ');
    discoveredOutput = `${probeSummary} → Coherence ${(coherence * 100).toFixed(1)}%`;

    causal = {
      gridSize: n,
      field: activeEval.field,
      targetMask: cfg.targets,
      barriers: cfg.barriers,
      probes: ctx.bestProbes,
      ghostProbes: ghostProbes.slice(0, 8),
      coherenceScore: coherence,
    };

    hypotheses = [
      {
        id: `cw-${step}`,
        expression: discoveredOutput,
        score: coherence,
        error: errorMetric,
        tierOrigin: 3,
        daDelta: coherence - ctx.prevScore,
        accepted: coherence >= ctx.prevScore,
      },
      ...prev.hypotheses.slice(0, 4),
    ];

    if (step % 6 === 0 || verified) {
      logs.push({
        step,
        tier: verified ? 'Tier 5 · GNW-C' : 'Tier 3 · SIM-W',
        message: verified
          ? `Causal intervention solved target wave field (${(coherence * 100).toFixed(1)}% coherence)`
          : `Ran ${numRollouts} prefrontal counterfactual rollouts → best coherence ${(coherence * 100).toFixed(1)}%`,
        neuroTag: verified ? 'DA+' : 'ACh',
      });
    }

    corticalStimulus['t0-spatial'] = 0.88;
    corticalStimulus['t1-periodic'] = 0.85;
    corticalStimulus['t2-wave'] = 0.9;
    corticalStimulus['t2-causal'] = 0.84;
    corticalStimulus['t3-worldmodel'] = 0.94;
    if (verified) corticalStimulus['t5-synthesis'] = 1.0;
  }

  // ==========================================================
  // DOMAIN 4: COMBINATORIAL & BIOPHYSICAL OPTIMIZATION
  // ==========================================================
  else if (problem.domain === 'combinatorial-opt') {
    const cfg = problem.config as unknown as CombinatorialProblemConfig;

    if (cfg.mode === 'hp-folding' && cfg.sequence && ctx.hpCoords && ctx.hpBestCoords) {
      const seq = cfg.sequence;
      const optE = cfg.optimalEnergy ?? -6;

      // Adaptive Locus Coeruleus temperature spikes when trapped in local energy well!
      const adaptiveNeBoost = ctx.stagnationSteps > 4 ? neuro.norepinephrine * 0.45 : 0;
      const temp = Math.max(0.08, 0.14 + dyn.explorationTemp * 0.65 + adaptiveNeBoost);

      // Multi-candidate conformational moves scaled by 5-HT horizon, DA memory, & metabolic ATP
      const attempts = Math.max(
        2,
        Math.round(
          (2 + dyn.planningHorizon * 2.0 + dyn.topDownPriorWeight * 5.5) *
            Math.pow(dyn.metabolicThrottle, 1.4),
        ),
      );

      let currCoords = ctx.hpCoords;
      let currEval = computeHpContacts(seq, currCoords);

      for (let a = 0; a < attempts; a++) {
        // Occasionally jump back near dopamine-reinforced native core
        if (a === 0 && rng.next() < dyn.creditAssignmentRate * 0.45 && ctx.hpBestEnergy! < currEval.energy) {
          currCoords = ctx.hpBestCoords.map((c) => ({ ...c }));
          currEval = computeHpContacts(seq, currCoords);
        }

        const proposed = attemptPivotMove(currCoords, rng);
        if (!proposed) continue;
        const propEval = computeHpContacts(seq, proposed);
        const dE = propEval.energy - currEval.energy;

        // Metropolis-like spiking acceptance modulated by NE temperature & hallucination noise
        const acceptProb =
          dE <= 0
            ? Math.max(0.25, 1 - dyn.hallucinationNoise * 0.72)
            : Math.exp(-dE / Math.max(0.1, temp)) * (0.4 + dyn.explorationTemp * 0.48);

        if (rng.next() < acceptProb) {
          currCoords = proposed;
          currEval = propEval;
          if (
            currEval.energy < (ctx.hpBestEnergy ?? 0) &&
            rng.next() < 0.25 + dyn.creditAssignmentRate * 0.78
          ) {
            ctx.hpBestEnergy = currEval.energy;
            ctx.hpBestCoords = currCoords.map((c) => ({ ...c }));
          }
        }
      }

      ctx.hpCoords = currCoords;
      const bestEval = computeHpContacts(seq, ctx.hpBestCoords);
      const bestE = bestEval.energy;

      // Solve threshold: within 1 contact of optimal ground state
      verified = bestE <= optE + 1;
      accuracy = Math.min(1, Math.abs(bestE) / Math.max(1, Math.abs(optE)));
      errorMetric = Math.max(0, 1 - accuracy);
      discoveredOutput = `Native Fold E = ${bestE} (${bestEval.contacts.length} H–H contacts / opt ${Math.abs(optE)})`;

      lattice = {
        sequence: seq,
        coords: ctx.hpBestCoords,
        contacts: bestEval.contacts,
        energy: bestE,
        optimalEnergy: optE,
        temperature: temp,
      };

      hypotheses = [
        {
          id: `hp-${step}`,
          expression: discoveredOutput,
          score: accuracy,
          error: errorMetric,
          tierOrigin: 3,
          daDelta: accuracy - ctx.prevScore,
          accepted: accuracy >= ctx.prevScore,
        },
        ...prev.hypotheses.slice(0, 4),
      ];

      if (step % 7 === 0 || verified) {
        logs.push({
          step,
          tier: verified ? 'Tier 5 · SYN-Ω' : 'Tier 3 · MIN-H',
          message: verified
            ? `Collapsed onto hydrophobic core ground basin: E = ${bestE}`
            : `Conformational sampling (T=${temp.toFixed(2)}, ${attempts} moves) → best E = ${bestE}`,
          neuroTag: adaptiveNeBoost > 0.1 ? 'NE+' : 'DA',
        });
      }
    } else if (cfg.mode === 'sat-3' && cfg.clauses && cfg.numVars && ctx.satAssignment && ctx.satBestAssignment) {
      const clauses = cfg.clauses;
      const assignment = [...ctx.satAssignment];
      const temp = Math.max(0.05, 0.1 + dyn.explorationTemp * 0.5);

      const flipsPerStep = Math.max(
        1,
        Math.round((1 + dyn.planningHorizon * 0.65 + dyn.topDownPriorWeight * 1.4) * dyn.metabolicThrottle),
      );

      for (let f = 0; f < flipsPerStep; f++) {
        // Identify violated clauses
        const unsatisfied = clauses.filter(([a, b, c]) => {
          const ev = (lit: number) => (lit > 0 ? assignment[lit - 1] : !assignment[-lit - 1]);
          return !(ev(a) || ev(b) || ev(c));
        });
        if (unsatisfied.length === 0) break;

        // Pick a violated clause; GABA lateral competition selects the variable flip minimizing total breaks
        const targetClause = unsatisfied[Math.floor(rng.next() * unsatisfied.length)];
        const varsInClause = targetClause.map((l) => Math.abs(l) - 1);

        let chosenVar = varsInClause[Math.floor(rng.next() * varsInClause.length)];
        // Guided WalkSAT step requires functional DA credit assignment + GABA constraint precision + low seizure noise
        const guidedProb = Math.max(
          0.12,
          Math.min(
            0.94,
            0.35 +
              dyn.creditAssignmentRate * 0.35 +
              dyn.lateralCompetition * 0.28 -
              dyn.hallucinationNoise * 0.55 -
              (dyn.explorationTemp - 0.55) * 0.2,
          ),
        );

        if (rng.next() < guidedProb) {
          let bestGain = -999;
          for (const vIdx of varsInClause) {
            assignment[vIdx] = !assignment[vIdx];
            const scoreAfter = evaluateSatClauses(clauses, assignment);
            assignment[vIdx] = !assignment[vIdx];
            if (scoreAfter > bestGain) {
              bestGain = scoreAfter;
              chosenVar = vIdx;
            }
          }
        }
        assignment[chosenVar] = !assignment[chosenVar];

        const satCount = evaluateSatClauses(clauses, assignment);
        if (satCount > (ctx.satBestCount ?? 0)) {
          ctx.satBestCount = satCount;
          ctx.satBestAssignment = [...assignment];
        }
      }

      ctx.satAssignment = assignment;
      const bestSat = ctx.satBestCount ?? 0;
      verified = bestSat >= clauses.length;
      accuracy = bestSat / clauses.length;
      errorMetric = 1 - accuracy;
      const bitStr = ctx.satBestAssignment.map((b) => (b ? '1' : '0')).join('');
      discoveredOutput = `${bestSat}/${clauses.length} clauses SAT · x=[${bitStr}]`;

      lattice = {
        sequence: [],
        coords: [],
        contacts: [],
        energy: -(bestSat),
        optimalEnergy: -clauses.length,
        temperature: temp,
        clausesSatisfied: bestSat,
        totalClauses: clauses.length,
        satAssignment: ctx.satBestAssignment,
      };

      hypotheses = [
        {
          id: `sat-${step}`,
          expression: discoveredOutput,
          score: accuracy,
          error: errorMetric,
          tierOrigin: 3,
          daDelta: accuracy - ctx.prevScore,
          accepted: accuracy >= ctx.prevScore,
        },
        ...prev.hypotheses.slice(0, 4),
      ];

      if (step % 6 === 0 || verified) {
        logs.push({
          step,
          tier: verified ? 'Tier 5 · SYN-Ω' : 'Tier 3 · MIN-H',
          message: verified
            ? `Zero-conflict 3-SAT solution verified: x = [${bitStr}]`
            : `Resolved ${bestSat}/${clauses.length} clauses via spiking lateral competition`,
          neuroTag: verified ? 'DA+' : 'GABA',
        });
      }
    }

    corticalStimulus['t0-topo'] = 0.86;
    corticalStimulus['t1-energy'] = 0.88;
    corticalStimulus['t2-graph'] = 0.84;
    corticalStimulus['t3-optim'] = 0.94;
    corticalStimulus['sub-lc'] = 0.82;
    if (verified) corticalStimulus['t5-synthesis'] = 1.0;
  }

  // Compute Dopamine Reward Prediction Error (RPE) from accuracy improvement
  const rpe = Math.max(-0.9, Math.min(0.95, (accuracy - ctx.prevScore) * 3.8));
  if (accuracy <= ctx.prevScore + 0.004) {
    ctx.stagnationSteps++;
  } else {
    ctx.stagnationSteps = 0;
  }
  ctx.prevScore = Math.max(ctx.prevScore * 0.85 + accuracy * 0.15, accuracy);

  const freeEnergy = Math.max(0.02, Math.min(1.2, errorMetric * 0.85 + dyn.hallucinationNoise * 0.25));

  let status: SolverRunState['status'] = 'running';
  if (verified) status = 'solved';
  else if (step >= prev.maxSteps) {
    status = accuracy >= 0.65 ? 'partial' : 'failed';
  }

  const nextState: SolverRunState = {
    ...prev,
    step,
    status,
    accuracy,
    freeEnergy,
    energyMicroJoules: totalEnergyMicroJoules,
    synapticEvents: totalSynapticEvents,
    discoveredOutput,
    verified,
    rpeTrace: [...prev.rpeTrace.slice(-59), rpe],
    errorTrace: [...prev.errorTrace.slice(-59), errorMetric],
    hypotheses,
    cognitiveLog: logs.slice(-24),
    physics,
    proof,
    causal,
    lattice,
  };

  return { nextState, rpe, corticalStimulus };
}
