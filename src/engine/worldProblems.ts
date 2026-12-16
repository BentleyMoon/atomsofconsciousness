import type { ProblemDomainId, WorldProblem } from './types';

export const DOMAIN_META: Record<
  ProblemDomainId,
  {
    name: string;
    shortName: string;
    color: string;
    description: string;
    corticalFocus: string[];
  }
> = {
  'symbolic-physics': {
    name: 'Symbolic Physics & Law Discovery',
    shortName: 'Symbolic Physics',
    color: '#38bdf8',
    description:
      'Extract sparse governing differential equations and conservation laws from noisy dynamical world trajectories.',
    corticalFocus: ['t0-signal', 't1-deriv', 't1-periodic', 't2-symmetry', 't3-ode', 't4-hypo'],
  },
  'math-proof': {
    name: 'Formal Mathematical Proof Synthesis',
    shortName: 'Formal Proofs',
    color: '#fbbf24',
    description:
      'Construct verified multi-step deductive proof trees using bidirectional PRTM goal biasing and hippocampal lemma chunking.',
    corticalFocus: ['t0-symbol', 't1-algebra', 't1-logic', 't2-rewrite', 't3-lemma', 't4-plan'],
  },
  'causal-world': {
    name: 'Causal Wave & Field World Lab',
    shortName: 'Causal World',
    color: '#34d399',
    description:
      'Build an internal thalamocortical forward model of wave interference & diffraction barriers to execute counterfactual experiments.',
    corticalFocus: ['t0-spatial', 't1-periodic', 't2-wave', 't2-causal', 't3-worldmodel', 't4-critic'],
  },
  'combinatorial-opt': {
    name: 'Biophysical Folding & NP-Hard SAT',
    shortName: 'Combinatorial Opt',
    color: '#fb7185',
    description:
      'Navigate rugged combinatorial energy landscapes via locus coeruleus stochastic tunneling and GABA constraint competition.',
    corticalFocus: ['t0-topo', 't1-energy', 't2-graph', 't3-optim', 't4-meta', 'sub-lc'],
  },
};

export interface PhysicsProblemConfig {
  systemType: 'damped-oscillator' | 'orbital-gravity' | 'pendulum-hamiltonian';
  basisNames: string[];
  trueWeights: number[];
  noiseStd: number;
}

export interface ProofRuleSpec {
  id: string;
  fromDepth: number;
  toDepth: number;
  statement: string;
  rule: string;
  isOnSolutionPath: boolean;
  localAttractiveness: number; // Distractors can look superficially attractive to low-5HT greedy agents!
}

export interface ProofProblemConfig {
  premise: string;
  goalStatement: string;
  targetDepth: number;
  rules: ProofRuleSpec[];
}

export interface CausalProblemConfig {
  gridSize: number;
  barriers: { x: number; y: number }[];
  targets: { x: number; y: number; targetVal: number }[];
  numProbes: number;
  wavelength: number;
}

export interface CombinatorialProblemConfig {
  mode: 'hp-folding' | 'sat-3';
  sequence?: ('H' | 'P')[];
  optimalEnergy?: number;
  numVars?: number;
  clauses?: [number, number, number][]; // Signed 1-indexed literals
  plantedSolution?: boolean[];
}

export const WORLD_PROBLEMS: WorldProblem[] = [
  // =============================================
  // DOMAIN 1: SYMBOLIC PHYSICS & LAW DISCOVERY
  // =============================================
  {
    id: 'phys-damped-osc',
    domain: 'symbolic-physics',
    title: 'Damped Harmonic Oscillator ODE',
    subtitle: 'Second-order dissipative linear dynamics',
    difficulty: 'Graduate',
    description:
      'The simulated world runs a noisy damped mechanical oscillator. Discover the exact sparse differential law governing acceleration ẍ(t) from state observations.',
    targetObjective: 'Identify exact basis terms {x, v} and recover coefficients within R² ≥ 0.96',
    groundTruthFormula: 'ẍ = -2.25·x - 0.35·v',
    maxSteps: 44,
    config: {
      systemType: 'damped-oscillator',
      basisNames: ['x', 'v', 'x²', 'x³', 'sin(x)', 'x·v'],
      trueWeights: [-2.25, -0.35, 0, 0, 0, 0],
      noiseStd: 0.045,
    } satisfies PhysicsProblemConfig,
  },
  {
    id: 'phys-orbital',
    domain: 'symbolic-physics',
    title: 'Inverse-Square Orbital Gravity',
    subtitle: 'Central-force radial law discovery',
    difficulty: 'Frontier',
    description:
      'Observe radial accelerations of test probes orbiting an unknown dark mass across eccentric trajectories. Isolate the true inverse-square force law amid rational distractors.',
    targetObjective: 'Isolate 1/r² motif with GABA sparsity pruning and achieve R² ≥ 0.95',
    groundTruthFormula: 'a(r) = -4.50·r⁻²',
    maxSteps: 48,
    config: {
      systemType: 'orbital-gravity',
      basisNames: ['1/r', '1/r²', '1/r³', 'r', 'ln(r)', 'cos(r)'],
      trueWeights: [0, -4.5, 0, 0, 0, 0],
      noiseStd: 0.055,
    } satisfies PhysicsProblemConfig,
  },
  {
    id: 'phys-hamiltonian',
    domain: 'symbolic-physics',
    title: 'Nonlinear Pendulum Hamiltonian',
    subtitle: 'Conserved energy invariant discovery',
    difficulty: 'Grand Challenge',
    description:
      'From large-amplitude chaotic-boundary pendulum swings, synthesize the exact conserved total mechanical energy functional H(θ, ω).',
    targetObjective: 'Recover kinetic + cosine potential terms {ω², cos(θ)} with R² ≥ 0.95',
    groundTruthFormula: 'H(θ,ω) = 0.50·ω² - 3.20·cos(θ)',
    maxSteps: 52,
    config: {
      systemType: 'pendulum-hamiltonian',
      basisNames: ['ω²', 'cos(θ)', 'θ²', 'sin(θ)', 'ω·θ', 'θ⁴'],
      trueWeights: [0.5, -3.2, 0, 0, 0, 0],
      noiseStd: 0.06,
    } satisfies PhysicsProblemConfig,
  },

  // =============================================
  // DOMAIN 2: FORMAL MATHEMATICAL PROOF SYNTHESIS
  // =============================================
  {
    id: 'proof-euler',
    domain: 'math-proof',
    title: 'Euler Planar Graph Invariant',
    subtitle: 'Topological induction: V − E + F = 2',
    difficulty: 'Graduate',
    description:
      'Derive Euler’s polyhedral invariant for any connected planar graph by chaining spanning-tree base invariants with cycle-edge face splits while pruning dead-end graph rewrites.',
    targetObjective: 'Synthesize verified 5-step formal proof tree to V − E + F = 2 (Q.E.D.)',
    groundTruthFormula: '∀ connected planar G: V − E + F = 2',
    maxSteps: 16,
    config: {
      premise: 'Given connected planar graph G = (V, E) embedded in ℝ² with F faces',
      goalStatement: 'V − E + F = 2  (Q.E.D.)',
      targetDepth: 5,
      rules: [
        {
          id: 'eu-1',
          fromDepth: 0,
          toDepth: 1,
          statement: 'Decompose G into spanning tree T (V vertices, V−1 edges) + k cycle chords',
          rule: 'Spanning Tree Extraction',
          isOnSolutionPath: true,
          localAttractiveness: 0.65,
        },
        {
          id: 'eu-d1',
          fromDepth: 0,
          toDepth: 1,
          statement: 'Bound sum of degrees Σ deg(v) = 2E via handshaking lemma',
          rule: 'Handshaking Lemma (Dead-End)',
          isOnSolutionPath: false,
          localAttractiveness: 0.84,
        },
        {
          id: 'eu-2',
          fromDepth: 1,
          toDepth: 2,
          statement: 'Base tree T has no cycles ⇒ F(T) = 1 exterior face, E(T) = V − 1',
          rule: 'Acyclic Face Lemma',
          isOnSolutionPath: true,
          localAttractiveness: 0.72,
        },
        {
          id: 'eu-d2',
          fromDepth: 1,
          toDepth: 2,
          statement: 'Compute chromatic polynomial χ(T, λ) = λ(λ−1)^(V−1)',
          rule: 'Chromatic Expansion (Off-Path)',
          isOnSolutionPath: false,
          localAttractiveness: 0.78,
        },
        {
          id: 'eu-3',
          fromDepth: 2,
          toDepth: 3,
          statement: 'Verify base invariant on T: V − (V − 1) + 1 = 2',
          rule: 'Algebraic Base Verification',
          isOnSolutionPath: true,
          localAttractiveness: 0.8,
        },
        {
          id: 'eu-4',
          fromDepth: 3,
          toDepth: 4,
          statement: 'Adding each planar chord eᵢ connects 2 vertices on same face ⇒ ΔE=+1, ΔF=+1',
          rule: 'Jordan Curve Face-Split',
          isOnSolutionPath: true,
          localAttractiveness: 0.74,
        },
        {
          id: 'eu-d4',
          fromDepth: 3,
          toDepth: 4,
          statement: 'Apply dual graph G* vertex-face swap without cardinality closure',
          rule: 'Unclosed Dual Transform (Off-Path)',
          isOnSolutionPath: false,
          localAttractiveness: 0.82,
        },
        {
          id: 'eu-5',
          fromDepth: 4,
          toDepth: 5,
          statement: 'Δ(V − E + F) = 0 − 1 + 1 = 0 across all k chords ⇒ V − E + F = 2 (Q.E.D.)',
          rule: 'Inductive Invariant Closure',
          isOnSolutionPath: true,
          localAttractiveness: 0.92,
        },
      ],
    } satisfies ProofProblemConfig,
  },
  {
    id: 'proof-modular',
    domain: 'math-proof',
    title: 'Cubic Modular Congruence Theorem',
    subtitle: 'Number theory: ∀n ∈ ℤ, 6 ∣ (n³ − n)',
    difficulty: 'Frontier',
    description:
      'Prove that n³ − n is divisible by 6 for every integer n by combining algebraic factorization, consecutive-residue pigeonhole lemmas, and coprime multiplicative closure.',
    targetObjective: 'Complete verified 5-step deductive chain proving n³ − n ≡ 0 (mod 6)',
    groundTruthFormula: '∀n ∈ ℤ: n³ − n ≡ 0 (mod 6)',
    maxSteps: 17,
    config: {
      premise: 'Let n ∈ ℤ be an arbitrary integer; evaluate P(n) = n³ − n',
      goalStatement: '6 ∣ (n³ − n), i.e., n³ − n ≡ 0 (mod 6)  (Q.E.D.)',
      targetDepth: 5,
      rules: [
        {
          id: 'mod-1',
          fromDepth: 0,
          toDepth: 1,
          statement: 'Factor polynomial: n³ − n = n(n² − 1) = (n − 1)·n·(n + 1)',
          rule: 'Difference-of-Squares Factorization',
          isOnSolutionPath: true,
          localAttractiveness: 0.7,
        },
        {
          id: 'mod-d1',
          fromDepth: 0,
          toDepth: 1,
          statement: 'Expand binomial (n+1)³ − n³ = 3n² + 3n + 1',
          rule: 'Forward Difference (Distractor)',
          isOnSolutionPath: false,
          localAttractiveness: 0.86,
        },
        {
          id: 'mod-2',
          fromDepth: 1,
          toDepth: 2,
          statement: 'Among consecutive integers {n−1, n}, one is even ⇒ 2 ∣ (n−1)n(n+1)',
          rule: 'Parity Residue Lemma (mod 2)',
          isOnSolutionPath: true,
          localAttractiveness: 0.76,
        },
        {
          id: 'mod-3',
          fromDepth: 2,
          toDepth: 3,
          statement: 'Three consecutive integers cover {0,1,2} mod 3 ⇒ 3 ∣ (n−1)n(n+1)',
          rule: 'Complete Residue System (mod 3)',
          isOnSolutionPath: true,
          localAttractiveness: 0.75,
        },
        {
          id: 'mod-d3',
          fromDepth: 2,
          toDepth: 3,
          statement: 'Check Fermat Little Theorem n⁵ ≡ n (mod 5) (irrelevant modulus)',
          rule: 'Wrong Prime Modulus (Dead-End)',
          isOnSolutionPath: false,
          localAttractiveness: 0.81,
        },
        {
          id: 'mod-4',
          fromDepth: 3,
          toDepth: 4,
          statement: 'Since gcd(2, 3) = 1, apply coprime divisibility: (2·3) ∣ P(n)',
          rule: 'Euclid Coprime Product Lemma',
          isOnSolutionPath: true,
          localAttractiveness: 0.82,
        },
        {
          id: 'mod-5',
          fromDepth: 4,
          toDepth: 5,
          statement: 'Therefore 6 ∣ (n³ − n) ⇒ n³ − n ≡ 0 (mod 6) ∀n ∈ ℤ (Q.E.D.)',
          rule: 'Universal Congruence Q.E.D.',
          isOnSolutionPath: true,
          localAttractiveness: 0.94,
        },
      ],
    } satisfies ProofProblemConfig,
  },
  {
    id: 'proof-cauchy',
    domain: 'math-proof',
    title: 'Cauchy-Schwarz Inner Product Bound',
    subtitle: 'Hilbert space geometry: |⟨u,v⟩| ≤ ‖u‖·‖v‖',
    difficulty: 'Grand Challenge',
    description:
      'Construct the canonical quadratic-form discriminant proof of the Cauchy-Schwarz inequality over real inner-product spaces without circular norm assumptions.',
    targetObjective: 'Derive |⟨u, v⟩| ≤ ‖u‖·‖v‖ via positive-definite quadratic discriminant',
    groundTruthFormula: '|⟨u, v⟩| ≤ ‖u‖·‖v‖',
    maxSteps: 18,
    config: {
      premise: 'Let u, v ∈ V be vectors in real inner-product space (V, ⟨·,·⟩) with v ≠ 0',
      goalStatement: '|⟨u, v⟩| ≤ ‖u‖·‖v‖  (Q.E.D.)',
      targetDepth: 5,
      rules: [
        {
          id: 'cs-1',
          fromDepth: 0,
          toDepth: 1,
          statement: 'Define parametric vector norm q(t) = ⟨u − t·v, u − t·v⟩ ≥ 0 ∀t ∈ ℝ',
          rule: 'Positive-Definiteness Axiom',
          isOnSolutionPath: true,
          localAttractiveness: 0.64,
        },
        {
          id: 'cs-d1',
          fromDepth: 0,
          toDepth: 1,
          statement: 'Apply triangle inequality ‖u+v‖ ≤ ‖u‖ + ‖v‖ (circular dependence!)',
          rule: 'Circular Triangle Bound (Invalid)',
          isOnSolutionPath: false,
          localAttractiveness: 0.88,
        },
        {
          id: 'cs-2',
          fromDepth: 1,
          toDepth: 2,
          statement: 'Expand by bilinearity: q(t) = ‖v‖²·t² − 2⟨u,v⟩·t + ‖u‖² ≥ 0',
          rule: 'Bilinear Symmetric Expansion',
          isOnSolutionPath: true,
          localAttractiveness: 0.74,
        },
        {
          id: 'cs-3',
          fromDepth: 2,
          toDepth: 3,
          statement: 'Evaluate at critical point t* = ⟨u,v⟩ / ‖v‖² (or require discriminant Δ ≤ 0)',
          rule: 'Quadratic Discriminant Condition',
          isOnSolutionPath: true,
          localAttractiveness: 0.72,
        },
        {
          id: 'cs-d3',
          fromDepth: 2,
          toDepth: 3,
          statement: 'Substitute t = 1 ⇒ ‖v‖² − 2⟨u,v⟩ + ‖u‖² ≥ 0 (weak AM-GM only)',
          rule: 'Suboptimal Specialization (Dead-End)',
          isOnSolutionPath: false,
          localAttractiveness: 0.83,
        },
        {
          id: 'cs-4',
          fromDepth: 3,
          toDepth: 4,
          statement: 'Δ = 4⟨u,v⟩² − 4‖u‖²‖v‖² ≤ 0 ⇒ ⟨u,v⟩² ≤ ‖u‖²·‖v‖²',
          rule: 'Algebraic Cancellation (4 > 0)',
          isOnSolutionPath: true,
          localAttractiveness: 0.85,
        },
        {
          id: 'cs-5',
          fromDepth: 4,
          toDepth: 5,
          statement: 'Take principal square roots ⇒ |⟨u, v⟩| ≤ ‖u‖·‖v‖ (Q.E.D.)',
          rule: 'Monotonic Square Root Closure',
          isOnSolutionPath: true,
          localAttractiveness: 0.94,
        },
      ],
    } satisfies ProofProblemConfig,
  },

  // =============================================
  // DOMAIN 3: CAUSAL SCIENTIFIC WORLD — WAVE LAB
  // =============================================
  {
    id: 'causal-slit',
    domain: 'causal-world',
    title: 'Dual-Slit Constructive Wave Focus',
    subtitle: 'Phase-coherent beamforming across barriers',
    difficulty: 'Graduate',
    description:
      'In a 14×14 physical wave world split by an absorbing baffle wall, position and phase-align 2 coherent emitters via counterfactual world-model rollouts to maximize energy at focal cavity (11, 7).',
    targetObjective: 'Reach ≥ 80% target focal coherence through barrier slits',
    groundTruthFormula: 'Phase-matched emitters routed through y∈{3,4,9,10} slits → I(11,7) ≥ 0.80',
    maxSteps: 36,
    config: {
      gridSize: 14,
      barriers: [
        { x: 6, y: 0 },
        { x: 6, y: 1 },
        { x: 6, y: 2 },
        { x: 6, y: 5 },
        { x: 6, y: 6 },
        { x: 6, y: 7 },
        { x: 6, y: 8 },
        { x: 6, y: 11 },
        { x: 6, y: 12 },
        { x: 6, y: 13 },
      ],
      targets: [{ x: 11, y: 7, targetVal: 1.0 }],
      numProbes: 2,
      wavelength: 3.4,
    } satisfies CausalProblemConfig,
  },
  {
    id: 'causal-bipartite',
    domain: 'causal-world',
    title: 'Bipartite Resonant Cavity Coupling',
    subtitle: 'Simultaneous dual-target interference synthesis',
    difficulty: 'Frontier',
    description:
      'Coordinate 3 wave emitters around staggered refractive pillars to simultaneously excite two spatially separated resonant cavities at (11, 3) and (11, 10).',
    targetObjective: 'Achieve ≥ 82% combined dual-cavity coherence',
    groundTruthFormula: '3-emitter phase lattice coupling (11,3) & (11,10)',
    maxSteps: 48,
    config: {
      gridSize: 14,
      barriers: [
        { x: 5, y: 4 },
        { x: 5, y: 5 },
        { x: 5, y: 6 },
        { x: 5, y: 7 },
        { x: 5, y: 8 },
        { x: 5, y: 9 },
        { x: 8, y: 1 },
        { x: 8, y: 2 },
        { x: 8, y: 6 },
        { x: 8, y: 7 },
        { x: 8, y: 11 },
        { x: 8, y: 12 },
      ],
      targets: [
        { x: 11, y: 3, targetVal: 1.0 },
        { x: 11, y: 10, targetVal: 1.0 },
      ],
      numProbes: 3,
      wavelength: 3.2,
    } satisfies CausalProblemConfig,
  },
  {
    id: 'causal-antinode',
    domain: 'causal-world',
    title: 'Destructive Anti-Node Shielding',
    subtitle: 'Simultaneous constructive peak + null cancellation',
    difficulty: 'Grand Challenge',
    description:
      'Engineer an interference pattern that concentrates high wave intensity at sensor (10, 9) while creating a destructive phase-cancellation null at sensitive detector (10, 4).',
    targetObjective: 'Maximize contrast I(10,9) → 1.0 while suppressing I(10,4) → 0.0',
    groundTruthFormula: 'Constructive Δφ=0 at (10,9) ∧ Destructive Δφ=π at (10,4)',
    maxSteps: 52,
    config: {
      gridSize: 14,
      barriers: [
        { x: 6, y: 5 },
        { x: 6, y: 6 },
        { x: 6, y: 7 },
        { x: 6, y: 8 },
      ],
      targets: [
        { x: 10, y: 9, targetVal: 1.0 },
        { x: 10, y: 4, targetVal: 0.0 },
      ],
      numProbes: 3,
      wavelength: 3.6,
    } satisfies CausalProblemConfig,
  },

  // =============================================
  // DOMAIN 4: COMBINATORIAL & BIOPHYSICAL OPT
  // =============================================
  {
    id: 'opt-hp-14',
    domain: 'combinatorial-opt',
    title: '2D HP Protein Lattice Folding (14-mer)',
    subtitle: 'NP-hard hydrophobic core energy minimization',
    difficulty: 'Graduate',
    description:
      'Fold a 14-residue Hydrophobic-Polar (HP) heteropolymer on a 2D square lattice into a self-avoiding conformation maximizing non-bonded H–H contacts via NE-driven conformational tunneling.',
    targetObjective: 'Reach folded hydrophobic core energy E ≤ −5 (optimal E* = −6)',
    groundTruthFormula: 'Min-Energy Self-Avoiding Fold E* = −6 H–H contacts',
    maxSteps: 50,
    config: {
      mode: 'hp-folding',
      sequence: ['H', 'H', 'P', 'H', 'P', 'H', 'H', 'P', 'H', 'H', 'P', 'H', 'P', 'H'],
      optimalEnergy: -6,
    } satisfies CombinatorialProblemConfig,
  },
  {
    id: 'opt-hp-16',
    domain: 'combinatorial-opt',
    title: 'Rugged HP Protein Core (16-mer)',
    subtitle: 'Kinetic trap escape in biophysical folding',
    difficulty: 'Frontier',
    description:
      'Navigate a deeper 16-mer HP energy landscape riddled with local hydrophobic traps. Tests adaptive Locus Coeruleus exploration bursts paired with 5-HT native-core stabilization.',
    targetObjective: 'Discover compact self-avoiding fold with E ≤ −6 (optimal E* = −7)',
    groundTruthFormula: 'Compact Hydrophobic Core E* = −7 H–H contacts',
    maxSteps: 56,
    config: {
      mode: 'hp-folding',
      sequence: ['H', 'H', 'P', 'H', 'H', 'P', 'H', 'P', 'H', 'H', 'P', 'H', 'P', 'H', 'H', 'H'],
      optimalEnergy: -7,
    } satisfies CombinatorialProblemConfig,
  },
  {
    id: 'opt-3sat',
    domain: 'combinatorial-opt',
    title: 'Phase-Transition 3-SAT Solver',
    subtitle: 'Critical constraint satisfaction (10 vars · 44 clauses, α=4.4)',
    difficulty: 'Grand Challenge',
    description:
      'Solve a tightly constrained 3-SAT instance right at the algorithmic phase transition (α = 4.4) using spiking lateral-inhibition conflict clauses and dopamine-reinforced variable flips.',
    targetObjective: 'Satisfy 44 / 44 Boolean clauses (100% zero-conflict ground state)',
    groundTruthFormula: '44/44 clauses SAT · E(assignment) = 0 conflicts',
    maxSteps: 46,
    config: {
      mode: 'sat-3',
      numVars: 10,
      plantedSolution: [true, false, true, true, false, true, false, false, true, true],
      clauses: [
        [1, 2, -3],
        [-1, -2, -4],
        [-2, 3, -6],
        [2, 5, 4],
        [-3, 5, -6],
        [1, -4, -6],
        [2, 7, 8],
        [-4, 7, -9],
        [5, -8, -10],
        [-1, 5, 10],
        [-3, 7, -8],
        [-6, 7, 10],
        [-1, -2, 5],
        [-1, -4, 6],
        [2, -3, 9],
        [-4, -7, -10],
        [5, -6, -8],
        [-5, 7, 8],
        [-1, -6, 9],
        [-2, -4, 8],
        [-3, 5, 10],
        [2, -6, -9],
        [-4, 5, 9],
        [-3, -6, 10],
        [-1, 7, -8],
        [2, 5, 10],
        [-3, 4, 7],
        [-6, -9, 10],
        [-1, 3, 8],
        [-4, 6, -9],
        [2, -7, -10],
        [3, 5, 8],
        [-1, 4, 5],
        [7, 8, 9],
        [-1, 2, 4],
        [-3, -4, -5],
        [5, 6, 7],
        [-6, 8, 9],
        [-7, -9, 10],
        [1, -5, -10],
        [2, -4, 6],
        [-2, -3, -8],
        [3, -4, 9],
        [-5, -6, -7],
      ],
    } satisfies CombinatorialProblemConfig,
  },
];

export function getProblemById(id: string): WorldProblem {
  return WORLD_PROBLEMS.find((p) => p.id === id) ?? WORLD_PROBLEMS[0];
}
