import {
  DEFAULT_NEUROCHEMISTRY,
  deriveCognitiveDynamics,
  stepBiophysicalMembrane,
} from './neurochemistry';
import type {
  ConsolidatedChunk,
  CorticalColumn,
  CorticalTier,
  MindState,
  NeurochemistryState,
  NeurotransmitterType,
  SynapticPathway,
} from './types';

interface ColumnBlueprint {
  id: string;
  name: string;
  shortLabel: string;
  tier: CorticalTier;
  isSubcortical?: boolean;
  subcorticalType?: 'vta' | 'bf' | 'lc' | 'raphe' | 'hipp' | 'bg';
  neurotransmitter?: NeurotransmitterType;
  anatomyRegion: string;
  role: string;
  x: number;
  y: number;
  invarianceScale: number;
  threshold: number;
}

export const TIER_METADATA: Record<
  CorticalTier,
  { name: string; kurzweilLabel: string; anatomy: string; color: string; yNorm: number }
> = {
  0: {
    name: 'Tier 0 · Thalamic Relay',
    kurzweilLabel: 'Sensory & Symbolic Transducers',
    anatomy: 'LGN / Thalamic Reticular Nucleus',
    color: '#38bdf8',
    yNorm: 0.74,
  },
  1: {
    name: 'Tier 1 · Primary Features',
    kurzweilLabel: 'Atomic Pattern Recognizers',
    anatomy: 'Primary Sensory / V1 / Symbolic Lexicon',
    color: '#60a5fa',
    yNorm: 0.61,
  },
  2: {
    name: 'Tier 2 · Structural Motifs',
    kurzweilLabel: 'Invariant Relations & Symmetries',
    anatomy: 'Secondary Association Cortex (V4 / IT)',
    color: '#818cf8',
    yNorm: 0.48,
  },
  3: {
    name: 'Tier 3 · Operators & Laws',
    kurzweilLabel: 'Conceptual & Algebraic Recognizers',
    anatomy: 'Posterior Parietal / IPS / Temporal',
    color: '#a78bfa',
    yNorm: 0.35,
  },
  4: {
    name: 'Tier 4 · Executive Reasoning',
    kurzweilLabel: 'Meta-Hypothesis & Proof Planning',
    anatomy: 'Dorsolateral Prefrontal Cortex (dlPFC)',
    color: '#fbbf24',
    yNorm: 0.22,
  },
  5: {
    name: 'Tier 5 · Global Workspace',
    kurzweilLabel: 'Conscious Broadcast & World Synthesis',
    anatomy: 'Frontoparietal Network / Claustrum',
    color: '#34d399',
    yNorm: 0.1,
  },
};

const COLUMN_BLUEPRINTS: ColumnBlueprint[] = [
  // Tier 0: Thalamic Sensory & Symbolic Relay (6 columns)
  {
    id: 't0-signal',
    name: 'Thalamic Time-Series Relay',
    shortLabel: 'LGN-T',
    tier: 0,
    anatomyRegion: 'Lateral Geniculate / Pulvinar',
    role: 'Transduces noisy dynamical trajectories & physical measurements into spike trains',
    x: 0.14,
    y: 0.74,
    invarianceScale: 0.22,
    threshold: 0.42,
  },
  {
    id: 't0-spatial',
    name: 'Spatial Field Transducer',
    shortLabel: 'TRN-XY',
    tier: 0,
    anatomyRegion: 'Thalamic Reticular Nucleus',
    role: 'Encodes 2D spatial fields, barriers, wave amplitudes & local gradients',
    x: 0.28,
    y: 0.74,
    invarianceScale: 0.24,
    threshold: 0.44,
  },
  {
    id: 't0-symbol',
    name: 'Symbolic Lexicon Relay',
    shortLabel: 'SYM-IN',
    tier: 0,
    anatomyRegion: 'Ventral Anterior Thalamus',
    role: 'Ingests mathematical tokens, quantifiers, clauses & graph incidences',
    x: 0.43,
    y: 0.74,
    invarianceScale: 0.25,
    threshold: 0.42,
  },
  {
    id: 't0-topo',
    name: 'Lattice & Topology Sensor',
    shortLabel: 'TOP-IN',
    tier: 0,
    anatomyRegion: 'Mediodorsal Thalamus',
    role: 'Samples polymer residues, lattice contacts & graph adjacency matrices',
    x: 0.58,
    y: 0.74,
    invarianceScale: 0.28,
    threshold: 0.45,
  },
  {
    id: 't0-error',
    name: 'Interoceptive Error Bus',
    shortLabel: 'ERR-TH',
    tier: 0,
    anatomyRegion: 'Intralaminar Thalamus',
    role: 'Broadcasts world residual mismatch & metabolic energy feedback',
    x: 0.73,
    y: 0.74,
    invarianceScale: 0.3,
    threshold: 0.4,
  },
  {
    id: 't0-clock',
    name: 'Oscillatory Pacemaker',
    shortLabel: 'PAC-θ',
    tier: 0,
    anatomyRegion: 'Medial Septum / Thalamus',
    role: 'Coordinates theta-gamma phase synchronization across distributed columns',
    x: 0.86,
    y: 0.74,
    invarianceScale: 0.35,
    threshold: 0.38,
  },

  // Tier 1: Primary Feature Recognizers (6 columns)
  {
    id: 't1-deriv',
    name: 'Derivative & Slope Column',
    shortLabel: 'dx/dt',
    tier: 1,
    anatomyRegion: 'Primary Cortex · Column C1',
    role: 'Recognizes 1st/2nd temporal derivatives, curvature & damping envelopes',
    x: 0.14,
    y: 0.61,
    invarianceScale: 0.38,
    threshold: 0.48,
  },
  {
    id: 't1-periodic',
    name: 'Harmonic & Phase Column',
    shortLabel: 'sin/ω',
    tier: 1,
    anatomyRegion: 'Primary Cortex · Column C2',
    role: 'Detects periodic oscillations, phase shifts & constructive interference',
    x: 0.28,
    y: 0.61,
    invarianceScale: 0.42,
    threshold: 0.47,
  },
  {
    id: 't1-algebra',
    name: 'Algebraic Term Recognizer',
    shortLabel: 'POLY',
    tier: 1,
    anatomyRegion: 'Primary Symbolic · Column C3',
    role: 'Identifies monomials, factorizations, modular residues & inequalities',
    x: 0.43,
    y: 0.61,
    invarianceScale: 0.44,
    threshold: 0.48,
  },
  {
    id: 't1-logic',
    name: 'Clause & Predicate Column',
    shortLabel: 'LOGIC',
    tier: 1,
    anatomyRegion: 'Primary Symbolic · Column C4',
    role: 'Detects logical premises, quantifier scopes & violated SAT literals',
    x: 0.58,
    y: 0.61,
    invarianceScale: 0.4,
    threshold: 0.46,
  },
  {
    id: 't1-energy',
    name: 'Contact & Potential Column',
    shortLabel: 'E-POT',
    tier: 1,
    anatomyRegion: 'Somatosensory Assoc · C5',
    role: 'Recognizes hydrophobic contacts, steric collisions & local energy wells',
    x: 0.73,
    y: 0.61,
    invarianceScale: 0.45,
    threshold: 0.48,
  },
  {
    id: 't1-novelty',
    name: 'Salience & Surprise Detector',
    shortLabel: 'SAL-1',
    tier: 1,
    anatomyRegion: 'Anterior Insula Input · C6',
    role: 'Flags unexpected prediction errors to recruit locus coeruleus exploration',
    x: 0.86,
    y: 0.61,
    invarianceScale: 0.48,
    threshold: 0.44,
  },

  // Tier 2: Structural & Invariant Motifs (5 columns)
  {
    id: 't2-symmetry',
    name: 'Conservation & Symmetry',
    shortLabel: 'INV-Σ',
    tier: 2,
    anatomyRegion: 'Association Cortex · Area 7a',
    role: 'Extracts scale-invariant conservation laws, Hamiltonians & radial symmetries',
    x: 0.19,
    y: 0.48,
    invarianceScale: 0.62,
    threshold: 0.52,
  },
  {
    id: 't2-wave',
    name: 'Field Propagation Motif',
    shortLabel: 'WAVE',
    tier: 2,
    anatomyRegion: 'Parieto-Occipital · Area V6A',
    role: 'Models wave diffraction, phase superposition & barrier reflections',
    x: 0.35,
    y: 0.48,
    invarianceScale: 0.6,
    threshold: 0.51,
  },
  {
    id: 't2-rewrite',
    name: 'Deduction Rewrite Motif',
    shortLabel: 'RW-⊢',
    tier: 2,
    anatomyRegion: 'Left Angular Gyrus · BA39',
    role: 'Matches algebraic identities, inductive steps & modular equivalence patterns',
    x: 0.51,
    y: 0.48,
    invarianceScale: 0.64,
    threshold: 0.52,
  },
  {
    id: 't2-graph',
    name: 'Topological Invariant Motif',
    shortLabel: 'TOPO',
    tier: 2,
    anatomyRegion: 'Intraparietal Sulcus · IPS',
    role: 'Recognizes planar faces, Euler invariants, cliques & folding cores',
    x: 0.67,
    y: 0.48,
    invarianceScale: 0.65,
    threshold: 0.53,
  },
  {
    id: 't2-causal',
    name: 'Causal Intervention Motif',
    shortLabel: 'DO(x)',
    tier: 2,
    anatomyRegion: 'Superior Temporal Sulcus',
    role: 'Distinguishes correlation from causal intervention outcomes in the world',
    x: 0.82,
    y: 0.48,
    invarianceScale: 0.59,
    threshold: 0.5,
  },

  // Tier 3: Conceptual & Operator Columns (5 columns)
  {
    id: 't3-ode',
    name: 'Differential Law Composer',
    shortLabel: 'ODE-LAW',
    tier: 3,
    anatomyRegion: 'Parietal-Temporal · BA40',
    role: 'Assembles symbolic differential equations & physical force laws',
    x: 0.19,
    y: 0.35,
    invarianceScale: 0.74,
    threshold: 0.55,
  },
  {
    id: 't3-lemma',
    name: 'Theorem & Lemma Synthesizer',
    shortLabel: 'LEMMA',
    tier: 3,
    anatomyRegion: 'Inferior Frontal · BA44/45',
    role: 'Chains formal proof lemmas & verifies symbolic equivalence trees',
    x: 0.36,
    y: 0.35,
    invarianceScale: 0.76,
    threshold: 0.56,
  },
  {
    id: 't3-worldmodel',
    name: 'Forward World Simulator',
    shortLabel: 'SIM-W',
    tier: 3,
    anatomyRegion: 'Precuneus / Retrosplenial',
    role: 'Predicts counterfactual spatial field evolution before physical action',
    x: 0.52,
    y: 0.35,
    invarianceScale: 0.73,
    threshold: 0.54,
  },
  {
    id: 't3-optim',
    name: 'Energy Landscape Navigator',
    shortLabel: 'MIN-H',
    tier: 3,
    anatomyRegion: 'Anterior Cingulate · dACC',
    role: 'Tracks constraint energy basins & triggers stochastic tunneling via NE',
    x: 0.68,
    y: 0.35,
    invarianceScale: 0.72,
    threshold: 0.55,
  },
  {
    id: 't3-abstraction',
    name: 'Cross-Domain Analogy Hub',
    shortLabel: 'ANALOG',
    tier: 3,
    anatomyRegion: 'Rostrolateral PFC · BA10',
    role: 'Maps structural isomorphisms between math proofs, physics & graphs',
    x: 0.83,
    y: 0.35,
    invarianceScale: 0.8,
    threshold: 0.57,
  },

  // Tier 4: Executive & Meta-Reasoning Columns (4 columns)
  {
    id: 't4-hypo',
    name: 'Hypothesis Arbitration Hub',
    shortLabel: 'dlPFC-H',
    tier: 4,
    anatomyRegion: 'Dorsolateral PFC · BA9/46',
    role: 'Maintains competing scientific hypotheses in persistent NMDA working memory',
    x: 0.24,
    y: 0.22,
    invarianceScale: 0.86,
    threshold: 0.58,
  },
  {
    id: 't4-plan',
    name: 'Multi-Step Proof Planner',
    shortLabel: 'dlPFC-P',
    tier: 4,
    anatomyRegion: 'Frontopolar Cortex · BA10',
    role: 'Executes 5-HT-modulated long-horizon planning & subgoal decomposition',
    x: 0.43,
    y: 0.22,
    invarianceScale: 0.88,
    threshold: 0.59,
  },
  {
    id: 't4-critic',
    name: 'Epistemic Uncertainty Critic',
    shortLabel: 'ACC-CR',
    tier: 4,
    anatomyRegion: 'Anterior Cingulate / Insula',
    role: 'Computes variational free energy, falsifies flawed models & requests probes',
    x: 0.61,
    y: 0.22,
    invarianceScale: 0.85,
    threshold: 0.57,
  },
  {
    id: 't4-meta',
    name: 'Metacognitive Precision Gate',
    shortLabel: 'META-G',
    tier: 4,
    anatomyRegion: 'Orbitofrontal Cortex · OFC',
    role: 'Calibrates confidence, top-down prior gain & reward value expectations',
    x: 0.78,
    y: 0.22,
    invarianceScale: 0.89,
    threshold: 0.58,
  },

  // Tier 5: Global Conscious Workspace (2 columns)
  {
    id: 't5-workspace',
    name: 'Global Neuronal Workspace',
    shortLabel: 'GNW-C',
    tier: 5,
    anatomyRegion: 'Frontoparietal / Claustrum',
    role: 'Integrates distributed cortical winners into unified conscious broadcast',
    x: 0.39,
    y: 0.1,
    invarianceScale: 0.96,
    threshold: 0.6,
  },
  {
    id: 't5-synthesis',
    name: 'Unified Discovery Synthesizer',
    shortLabel: 'SYN-Ω',
    tier: 5,
    anatomyRegion: 'Prefrontal-Claustral Ignition',
    role: 'Commits verified laws, formal proofs & optimal policies to world output',
    x: 0.62,
    y: 0.1,
    invarianceScale: 0.96,
    threshold: 0.61,
  },

  // Subcortical Neuromodulatory & Memory-Gating Nuclei (6 nodes)
  {
    id: 'sub-vta',
    name: 'Ventral Tegmental Area (VTA)',
    shortLabel: 'VTA · DA',
    tier: 0,
    isSubcortical: true,
    subcorticalType: 'vta',
    neurotransmitter: 'dopamine',
    anatomyRegion: 'Midbrain VTA / Substantia Nigra',
    role: 'Broadcasts phasic Dopamine RPE (δ) to gate three-factor STDP & basal ganglia',
    x: 0.15,
    y: 0.9,
    invarianceScale: 0.5,
    threshold: 0.4,
  },
  {
    id: 'sub-bf',
    name: 'Basal Forebrain (NBM)',
    shortLabel: 'BF · ACh',
    tier: 0,
    isSubcortical: true,
    subcorticalType: 'bf',
    neurotransmitter: 'acetylcholine',
    anatomyRegion: 'Nucleus Basalis of Meynert',
    role: 'Releases Acetylcholine to sharpen L4 sensory precision & attentional SNR',
    x: 0.3,
    y: 0.9,
    invarianceScale: 0.5,
    threshold: 0.4,
  },
  {
    id: 'sub-lc',
    name: 'Locus Coeruleus (LC)',
    shortLabel: 'LC · NE',
    tier: 0,
    isSubcortical: true,
    subcorticalType: 'lc',
    neurotransmitter: 'norepinephrine',
    anatomyRegion: 'Dorsal Pons · Locus Coeruleus',
    role: 'Projects Norepinephrine globally to modulate exploration gain & network reset',
    x: 0.45,
    y: 0.9,
    invarianceScale: 0.5,
    threshold: 0.4,
  },
  {
    id: 'sub-raphe',
    name: 'Dorsal Raphe Nuclei',
    shortLabel: 'DRN · 5HT',
    tier: 0,
    isSubcortical: true,
    subcorticalType: 'raphe',
    neurotransmitter: 'serotonin',
    anatomyRegion: 'Brainstem Dorsal Raphe',
    role: 'Modulates Serotonin temporal horizon, patience & impulse inhibition',
    x: 0.6,
    y: 0.9,
    invarianceScale: 0.5,
    threshold: 0.4,
  },
  {
    id: 'sub-hipp',
    name: 'Hippocampus (CA1 / CA3)',
    shortLabel: 'HIPP · MEM',
    tier: 0,
    isSubcortical: true,
    subcorticalType: 'hipp',
    neurotransmitter: 'glutamate',
    anatomyRegion: 'Medial Temporal Lobe · CA1/CA3',
    role: 'Rapid episodic buffer & sharp-wave ripple replay for PRTM chunk consolidation',
    x: 0.74,
    y: 0.9,
    invarianceScale: 0.85,
    threshold: 0.45,
  },
  {
    id: 'sub-bg',
    name: 'Basal Ganglia (Striatum/GPi)',
    shortLabel: 'BG · GATE',
    tier: 0,
    isSubcortical: true,
    subcorticalType: 'bg',
    neurotransmitter: 'gaba',
    anatomyRegion: 'Dorsal Striatum / Globus Pallidus',
    role: 'Disinhibitory action & deduction step gating modulated by D1/D2 receptors',
    x: 0.87,
    y: 0.9,
    invarianceScale: 0.7,
    threshold: 0.46,
  },
];

function buildInitialPathways(columns: CorticalColumn[]): SynapticPathway[] {
  const pathways: SynapticPathway[] = [];
  let idx = 0;

  const add = (
    from: string,
    to: string,
    type: SynapticPathway['type'],
    neurotransmitter: NeurotransmitterType,
    weight: number,
  ) => {
    pathways.push({
      id: `syn-${idx++}`,
      from,
      to,
      type,
      neurotransmitter,
      weight,
      baseWeight: weight,
      eligibilityTrace: 0,
      pulses: [],
    });
  };

  const corticalByTier = (tier: CorticalTier) =>
    columns.filter((c) => !c.isSubcortical && c.tier === tier);

  // Bidirectional Kurzweil PRTM Feedforward (Glutamate AMPA/NMDA) & Feedback (Apical L1/L6)
  for (let t = 0; t < 5; t++) {
    const lower = corticalByTier(t as CorticalTier);
    const upper = corticalByTier((t + 1) as CorticalTier);

    for (const src of lower) {
      // Connect to the 2-3 nearest upper-tier columns spatially (topographic cortical maps)
      const sorted = [...upper].sort((a, b) => Math.abs(a.x - src.x) - Math.abs(b.x - src.x));
      const targets = sorted.slice(0, t >= 3 ? 2 : 3);
      for (const dst of targets) {
        const dist = Math.abs(dst.x - src.x);
        const w = Math.max(0.42, 0.88 - dist * 0.9);
        add(src.id, dst.id, 'feedforward', 'glutamate', w);
        add(dst.id, src.id, 'feedback', 'glutamate', w * 0.76);
      }
    }

    // Intra-tier GABAergic lateral inhibition (Winner-Take-All competition)
    for (let i = 0; i < lower.length - 1; i++) {
      add(lower[i].id, lower[i + 1].id, 'lateral-inhib', 'gaba', 0.55);
      add(lower[i + 1].id, lower[i].id, 'lateral-inhib', 'gaba', 0.55);
    }
  }

  // Tier 5 mutual synchronization
  add('t5-workspace', 't5-synthesis', 'feedforward', 'glutamate', 0.92);
  add('t5-synthesis', 't5-workspace', 'feedback', 'glutamate', 0.85);

  // Subcortical neuromodulatory volume projections
  const modTargets: Record<string, string[]> = {
    'sub-vta': ['t4-hypo', 't4-meta', 't3-optim', 'sub-bg', 't5-synthesis'],
    'sub-bf': ['t0-signal', 't0-symbol', 't1-deriv', 't1-algebra', 't2-rewrite'],
    'sub-lc': ['t1-novelty', 't3-optim', 't4-critic', 't5-workspace'],
    'sub-raphe': ['t4-plan', 't4-critic', 't3-lemma', 't2-symmetry'],
    'sub-hipp': ['t2-rewrite', 't3-lemma', 't3-worldmodel', 't4-hypo', 't5-workspace'],
    'sub-bg': ['t4-plan', 't4-hypo', 't5-synthesis', 't3-ode'],
  };

  for (const [srcId, targets] of Object.entries(modTargets)) {
    const srcCol = columns.find((c) => c.id === srcId);
    if (!srcCol) continue;
    const nt: NeurotransmitterType = srcCol.neurotransmitter ?? 'glutamate';
    const type: SynapticPathway['type'] =
      srcId === 'sub-hipp' ? 'hippocampal' : srcId === 'sub-bg' ? 'gating' : 'modulatory';
    for (const dstId of targets) {
      add(srcId, dstId, type, nt, 0.72);
    }
  }

  return pathways;
}

export function createInitialMindState(
  initialNeuro: NeurochemistryState = DEFAULT_NEUROCHEMISTRY,
): MindState {
  const columns: CorticalColumn[] = COLUMN_BLUEPRINTS.map((bp, i) => ({
    id: bp.id,
    name: bp.name,
    shortLabel: bp.shortLabel,
    tier: bp.tier,
    isSubcortical: Boolean(bp.isSubcortical),
    subcorticalType: bp.subcorticalType,
    neurotransmitter: bp.neurotransmitter,
    anatomyRegion: bp.anatomyRegion,
    role: bp.role,
    x: bp.x,
    y: bp.y,
    vm: -69 + Math.sin(i * 1.7) * 3.5,
    firingRate: 12 + (i % 5) * 3,
    spiked: false,
    refractoryTicks: 0,
    activation: 0.25 + (i % 4) * 0.08,
    bottomUpInput: 0.28,
    topDownExpectation: 0.25,
    predictionError: 0.03,
    bacCoincidence: 0.22,
    invarianceScale: bp.invarianceScale,
    threshold: bp.threshold,
    ca2Plus: 0.18,
    ampaConductance: 0.22,
    nmdaConductance: 0.14,
    gabaConductance: 0.26,
    atpLocal: initialNeuro.atpBudget,
    laminar: { l1: 0.28, l23: 0.22, l4: 0.3, l5: 0.26, l6: 0.25 },
    consolidatedChunks: bp.tier >= 3 ? 1 : 0,
  }));

  const pathways = buildInitialPathways(columns);

  const seedChunks: ConsolidatedChunk[] = [
    {
      id: 'chk-0',
      label: 'Harmonic Curvature Motif (ẍ ∝ -x)',
      domain: 'Symbolic Physics',
      tier: 3,
      columnId: 't3-ode',
      timestampTick: 0,
      compressionRatio: 4.2,
      confidence: 0.91,
    },
    {
      id: 'chk-1',
      label: 'Inductive Invariant Reduction (ΔV - ΔE + ΔF = 0)',
      domain: 'Formal Proof',
      tier: 3,
      columnId: 't3-lemma',
      timestampTick: 0,
      compressionRatio: 5.8,
      confidence: 0.89,
    },
  ];

  const lfpHistory = Array.from({ length: 120 }, (_, i) =>
    Math.sin(i * 0.22) * 0.45 + Math.sin(i * 0.95) * 0.18,
  );

  const membraneTrace = Array.from({ length: 80 }, (_, i) => ({
    t: i,
    vm: -68 + Math.sin(i * 0.25) * 4,
    ampa: 0.24,
    nmda: 0.15,
    gaba: 0.28,
    ca2: 0.2,
  }));

  return {
    neuro: { ...initialNeuro },
    columns,
    pathways,
    chunks: seedChunks,
    selectedColumnId: 't4-hypo',
    activeStimulusLabel: 'Autonomous Resting-State Default Mode + Epistemic Scanning',
    externalDrive: {},
    telemetry: {
      tick: 0,
      simTimeMs: 0,
      meanFiringRateHz: 18.4,
      branchingRatioSigma: 1.01,
      eiRatio: 1.07,
      freeEnergy: 0.29,
      powerMicroWatts: 42.5,
      synapticEventsTotal: 0,
      dopamineRpe: 0.04,
      thetaGammaCoupling: 0.72,
      lfpHistory,
      bandPowers: { delta: 0.22, theta: 0.64, alpha: 0.48, beta: 0.52, gamma: 0.71 },
      rasterHistory: [],
      membraneTrace,
      criticalityHistory: [{ tick: 0, sigma: 1.01, freeEnergy: 0.29, power: 42.5 }],
    },
  };
}

/**
 * Advances the entire distributed neuromorphic mind by one biophysical cortical step (~5ms simulated).
 * Integrates:
 *  - Kurzweil PRTM bottom-up + top-down predictive coding message passing
 *  - Larkum L5 BAC apical-basal coincidence detection
 *  - Voltage-gated NMDA Mg2+ channels, AMPA, and GABA_A conductances
 *  - Three-factor Dopamine-gated STDP eligibility traces
 *  - Homeostatic E/I criticality regulation & metabolic ATP dynamics
 */
export function stepMindSimulation(
  prev: MindState,
  externalRpe?: number,
  worldStimulus?: Record<string, number>,
  stimulusLabel?: string,
): MindState {
  const nextTick = prev.telemetry.tick + 1;
  const simTimeMs = nextTick * 5;
  const neuro: NeurochemistryState = { ...prev.neuro };
  const dynamics = deriveCognitiveDynamics(neuro);

  // Subtle homeostatic regulation toward edge-of-chaos criticality (sigma ≈ 1.0)
  if (neuro.homeostasisEnabled) {
    const sigmaDiff = prev.telemetry.branchingRatioSigma - 1.0;
    neuro.gaba = Math.max(0.25, Math.min(0.85, neuro.gaba + sigmaDiff * 0.008));
    neuro.atpBudget = Math.min(0.98, Math.max(0.4, neuro.atpBudget + (0.9 - neuro.atpBudget) * 0.006));
  }

  const colMap = new Map<string, CorticalColumn>();
  for (const c of prev.columns) colMap.set(c.id, c);

  // Accumulate synaptic inputs per column from active pathways
  const bottomUpAcc = new Map<string, number>();
  const topDownAcc = new Map<string, number>();
  const lateralInhAcc = new Map<string, number>();
  const modBoostAcc = new Map<string, number>();

  let synapticEventsThisTick = 0;

  for (const p of prev.pathways) {
    const src = colMap.get(p.from);
    if (!src) continue;
    const signal = src.spiked ? 1.0 : src.activation * 0.42;
    if (signal <= 0.05) continue;

    if (src.spiked) synapticEventsThisTick++;

    if (p.type === 'feedforward' || p.type === 'hippocampal') {
      bottomUpAcc.set(p.to, (bottomUpAcc.get(p.to) ?? 0) + signal * p.weight * 0.46);
    } else if (p.type === 'feedback') {
      topDownAcc.set(p.to, (topDownAcc.get(p.to) ?? 0) + signal * p.weight * 0.5 * neuro.topDownFeedbackGain);
    } else if (p.type === 'lateral-inhib') {
      lateralInhAcc.set(
        p.to,
        (lateralInhAcc.get(p.to) ?? 0) + signal * p.weight * 0.42 * neuro.lateralInhibitionGain,
      );
    } else if (p.type === 'modulatory' || p.type === 'gating') {
      modBoostAcc.set(p.to, (modBoostAcc.get(p.to) ?? 0) + signal * p.weight * 0.25);
    }
  }

  // Theta (6Hz) and Gamma (42Hz) background oscillatory phase
  const thetaPhase = (simTimeMs / 1000) * 2 * Math.PI * 6.0;
  const gammaPhase = (simTimeMs / 1000) * 2 * Math.PI * 42.0;
  const thetaCarrier = 0.5 + 0.5 * Math.sin(thetaPhase);
  const gammaCarrier = 0.5 + 0.5 * Math.sin(gammaPhase);

  const mergedDrive = worldStimulus ?? prev.externalDrive;
  let totalFiringRate = 0;
  let totalAbsPredError = 0;
  let spikeCount = 0;
  let totalExcG = 0;
  let totalInhG = 0;

  const newRasterSpikes = [...prev.telemetry.rasterHistory];

  const nextColumns: CorticalColumn[] = prev.columns.map((col, idx) => {
    const drive = mergedDrive[col.id] ?? 0;

    // Autonomous rhythmic pacemaker + sensory background noise scaled by NE & ACh
    const oscDrive =
      col.tier === 0 && !col.isSubcortical
        ? 0.26 + 0.16 * Math.sin(thetaPhase + idx * 0.7) + drive * 0.85
        : drive * 0.72;

    // Subcortical nuclei track their own neurochemical concentrations
    let subDrive = 0;
    if (col.isSubcortical) {
      if (col.subcorticalType === 'vta') subDrive = neuro.dopamine * 0.85 + Math.max(0, externalRpe ?? 0) * 0.6;
      else if (col.subcorticalType === 'bf') subDrive = neuro.acetylcholine * 0.9;
      else if (col.subcorticalType === 'lc') subDrive = neuro.norepinephrine * 0.92;
      else if (col.subcorticalType === 'raphe') subDrive = neuro.serotonin * 0.85;
      else if (col.subcorticalType === 'hipp')
        subDrive = (neuro.hippocampalConsolidation ? 0.62 : 0.18) + 0.25 * thetaCarrier;
      else if (col.subcorticalType === 'bg') subDrive = 0.35 + neuro.dopamine * 0.55;
    }

    const noise = (Math.sin(nextTick * 1.37 + idx * 9.13) * 0.5 + 0.5) * (0.08 + dynamics.hallucinationNoise * 0.35);

    const rawBottomUp = Math.min(
      1.2,
      (bottomUpAcc.get(col.id) ?? 0) * (0.65 + 0.45 * neuro.acetylcholine) + oscDrive + subDrive + noise,
    );
    const rawTopDown = Math.min(
      1.1,
      (topDownAcc.get(col.id) ?? 0) + (col.tier === 5 ? 0.35 * thetaCarrier : 0),
    );
    const rawInh = Math.min(1.2, (lateralInhAcc.get(col.id) ?? 0) + 0.18 * neuro.gaba);
    const modBonus = modBoostAcc.get(col.id) ?? 0;

    // Predictive coding error (L2/3): mismatch between bottom-up evidence and top-down expectation
    const predErr = Math.max(-1, Math.min(1, rawBottomUp - rawTopDown * neuro.topDownFeedbackGain));

    // Larkum L5 BAC firing coincidence: supra-linear amplification when bottom-up & top-down agree!
    const coincidence = Math.min(
      1,
      Math.sqrt(Math.max(0, rawBottomUp) * Math.max(0, rawTopDown)) * 1.45 +
        (neuro.topDownFeedbackGain < 0.1 ? 0 : 0.08 * gammaCarrier),
    );

    const excCombined = rawBottomUp * 0.72 + coincidence * 0.48 + modBonus * 0.4;
    const stepMem = stepBiophysicalMembrane(
      col.vm,
      col.refractoryTicks,
      excCombined,
      rawInh,
      rawTopDown,
      neuro,
    );

    if (stepMem.spiked) {
      spikeCount++;
      newRasterSpikes.push({
        tick: nextTick,
        columnIndex: idx,
        tier: col.tier,
        isSubcortical: col.isSubcortical,
        neurotransmitter: col.neurotransmitter ?? 'glutamate',
      });
    }

    // Kurzweil PRTM pattern match score integrates L4 input, L1 top-down bias & L5 coincidence
    const prtmMatchRaw =
      col.activation * 0.72 +
      (Math.min(1, rawBottomUp * 0.58 + rawTopDown * 0.32 * neuro.topDownFeedbackGain + coincidence * 0.25) -
        rawInh * 0.22) *
        0.34;
    const activation = Math.max(0.04, Math.min(1.0, prtmMatchRaw));

    const instantHz = stepMem.spiked ? 88 : Math.max(2, activation * 42 * dynamics.metabolicThrottle);
    const firingRate = col.firingRate * 0.84 + instantHz * 0.16;

    const ca2Plus = Math.max(0.05, Math.min(1.0, col.ca2Plus * 0.88 + stepMem.ca2Delta));
    const atpDrain = stepMem.spiked ? 0.014 : 0.002;
    const atpRecover = 0.008 * (0.4 + neuro.atpBudget * 0.8);
    const atpLocal = Math.max(0.15, Math.min(1.0, col.atpLocal - atpDrain + atpRecover));

    totalFiringRate += firingRate;
    if (!col.isSubcortical) {
      totalAbsPredError += Math.abs(predErr);
    }
    totalExcG += stepMem.ampaG + stepMem.nmdaG;
    totalInhG += stepMem.gabaG;

    return {
      ...col,
      vm: stepMem.vm,
      spiked: stepMem.spiked,
      refractoryTicks: stepMem.refractoryTicks,
      firingRate,
      activation,
      bottomUpInput: Math.min(1, rawBottomUp),
      topDownExpectation: Math.min(1, rawTopDown),
      predictionError: predErr,
      bacCoincidence: coincidence,
      ca2Plus,
      ampaConductance: stepMem.ampaG,
      nmdaConductance: stepMem.nmdaG,
      gabaConductance: stepMem.gabaG,
      atpLocal,
      laminar: {
        l1: Math.min(1, rawTopDown * 0.95),
        l23: Math.min(1, Math.abs(predErr) * 0.88 + activation * 0.25),
        l4: Math.min(1, rawBottomUp * 0.92),
        l5: Math.min(1, coincidence * 0.85 + (stepMem.spiked ? 0.35 : 0)),
        l6: Math.min(1, activation * 0.78 * neuro.topDownFeedbackGain + 0.1),
      },
    };
  });

  // Trim raster buffer to last 140 ticks
  const trimmedRaster = newRasterSpikes.filter((s) => s.tick > nextTick - 140).slice(-520);

  const nextColMap = new Map<string, CorticalColumn>();
  for (const c of nextColumns) nextColMap.set(c.id, c);

  // Phasic Dopamine RPE: reduction in variational free energy rewards active traces
  const corticalCount = nextColumns.filter((c) => !c.isSubcortical).length;
  const freeEnergy = Math.max(
    0.04,
    Math.min(
      1.2,
      (totalAbsPredError / Math.max(1, corticalCount)) * (1.05 - neuro.topDownFeedbackGain * 0.25) +
        dynamics.hallucinationNoise * 0.32,
    ),
  );
  const dopamineRpe =
    externalRpe !== undefined
      ? externalRpe
      : Math.max(-0.8, Math.min(0.8, (prev.telemetry.freeEnergy - freeEnergy) * 2.4));

  // Update pathway pulses & three-factor STDP synaptic weights
  const nextPathways: SynapticPathway[] = prev.pathways.map((p) => {
    const src = nextColMap.get(p.from);
    const dst = nextColMap.get(p.to);
    const advancedPulses = p.pulses.map((prog) => prog + 0.14).filter((prog) => prog <= 1.0);

    if (src?.spiked && advancedPulses.length < 3) {
      if (p.type !== 'feedback' || neuro.topDownFeedbackGain > 0.08) {
        advancedPulses.push(0.02);
      }
    }

    // Eligibility trace updates when pre/post fire coincidentally
    let elig = p.eligibilityTrace * 0.92;
    if (src?.spiked && dst && dst.activation > 0.45) elig = Math.min(1, elig + 0.32);
    else if (dst?.spiked && src && !src.spiked) elig = Math.max(-1, elig - 0.14);

    // Three-factor Dopamine + ACh STDP plasticity
    let weight = p.weight;
    if (p.type === 'feedforward' || p.type === 'feedback') {
      const dw = elig * dopamineRpe * dynamics.creditAssignmentRate * 0.025;
      // Gentle homeostatic decay toward baseWeight prevents saturation
      weight = Math.max(0.18, Math.min(1.45, weight + dw + (p.baseWeight - weight) * 0.002));
    }

    return {
      ...p,
      pulses: advancedPulses,
      eligibilityTrace: elig,
      weight,
    };
  });

  // Compute global LFP waveform & band powers
  const meanFiringRateHz = totalFiringRate / nextColumns.length;
  const observedEi = totalExcG / Math.max(0.05, totalInhG);
  const branchingRatioSigma = Math.max(
    0.35,
    Math.min(1.75, dynamics.branchingSigma * 0.72 + (spikeCount / Math.max(1, nextColumns.length * 0.16)) * 0.28),
  );

  const lfpSample =
    Math.sin(thetaPhase) * (0.42 + neuro.acetylcholine * 0.22) +
    Math.sin(gammaPhase) * (0.18 + (meanFiringRateHz / 65) * 0.36) * (0.5 + 0.5 * thetaCarrier) +
    Math.sin(thetaPhase * 1.9) * (0.12 + neuro.serotonin * 0.14) +
    (branchingRatioSigma > 1.25 ? Math.sin(gammaPhase * 1.7) * 0.45 : 0);

  const lfpHistory = [...prev.telemetry.lfpHistory.slice(1), lfpSample];

  const bandPowers = {
    delta: Math.min(1, Math.max(0.08, 0.2 + (1 - neuro.atpBudget) * 0.65)),
    theta: Math.min(1, Math.max(0.1, 0.34 + neuro.acetylcholine * 0.35 + (neuro.hippocampalConsolidation ? 0.2 : 0))),
    alpha: Math.min(1, Math.max(0.1, 0.22 + neuro.gaba * 0.48 + neuro.serotonin * 0.18)),
    beta: Math.min(1, Math.max(0.1, 0.24 + neuro.topDownFeedbackGain * 0.48 + neuro.dopamine * 0.18)),
    gamma: Math.min(
      1,
      Math.max(0.1, 0.2 + (meanFiringRateHz / 55) * 0.46 + dynamics.criticalityHealth * 0.28),
    ),
  };

  const thetaGammaCoupling = Math.min(
    0.99,
    Math.max(0.12, bandPowers.theta * 0.45 + bandPowers.gamma * 0.4 + dynamics.criticalityHealth * 0.2),
  );

  // Neuromorphic power: ~20 pJ per synaptic event + 18 uW static subthreshold leakage (Loihi-2 scale)
  const powerMicroWatts = 18.0 + synapticEventsThisTick * 0.42 + spikeCount * 1.15;

  // Track selected column's membrane trace for oscilloscope
  const trackedCol = nextColMap.get(prev.selectedColumnId) ?? nextColumns[0];
  const membraneTrace = [
    ...prev.telemetry.membraneTrace.slice(1),
    {
      t: nextTick,
      vm: trackedCol.vm,
      ampa: trackedCol.ampaConductance,
      nmda: trackedCol.nmdaConductance,
      gaba: trackedCol.gabaConductance,
      ca2: trackedCol.ca2Plus,
    },
  ];

  const criticalityHistory =
    nextTick % 4 === 0
      ? [
          ...prev.telemetry.criticalityHistory.slice(-59),
          { tick: nextTick, sigma: branchingRatioSigma, freeEnergy, power: powerMicroWatts },
        ]
      : prev.telemetry.criticalityHistory;

  return {
    ...prev,
    neuro,
    columns: nextColumns,
    pathways: nextPathways,
    activeStimulusLabel: stimulusLabel ?? prev.activeStimulusLabel,
    externalDrive: mergedDrive,
    telemetry: {
      tick: nextTick,
      simTimeMs,
      meanFiringRateHz,
      branchingRatioSigma,
      eiRatio: observedEi,
      freeEnergy,
      powerMicroWatts,
      synapticEventsTotal: prev.telemetry.synapticEventsTotal + synapticEventsThisTick,
      dopamineRpe,
      thetaGammaCoupling,
      lfpHistory,
      bandPowers,
      rasterHistory: trimmedRaster,
      membraneTrace,
      criticalityHistory,
    },
  };
}
