export type ActiveView = 'atlas' | 'neurochemistry' | 'prtm' | 'world' | 'evals';

export type NeurotransmitterType =
  | 'glutamate'
  | 'gaba'
  | 'dopamine'
  | 'acetylcholine'
  | 'norepinephrine'
  | 'serotonin';

export interface NeurochemistryState {
  glutamate: number; // 0..1 AMPA/NMDA excitatory drive
  gaba: number; // 0..1 GABA_A/GABA_B inhibitory homeostasis
  dopamine: number; // 0..1 VTA/SNc reward prediction error & STDP 3rd factor
  acetylcholine: number; // 0..1 Basal forebrain sensory precision & attention SNR
  norepinephrine: number; // 0..1 Locus Coeruleus arousal, adaptive gain & exploration
  serotonin: number; // 0..1 Raphe Nuclei temporal horizon & patience
  atpBudget: number; // 0..1 Astrocytic lactate/ATP metabolic pool
  mgBlock: number; // 0..1 Extracellular Mg2+ NMDA voltage gate strength
  homeostasisEnabled: boolean; // Auto-regulates E/I toward criticality sigma ≈ 1.0
  topDownFeedbackGain: number; // 0..1 Kurzweil PRTM L1/L6 cortico-cortical feedback gain
  lateralInhibitionGain: number; // 0..1 GABAergic basket-cell winner-take-all competition
  hippocampalConsolidation: boolean; // Episodic buffer & conceptual chunk promotion
}

export interface NeuroPreset {
  id: string;
  name: string;
  subtitle: string;
  clinicalNote: string;
  color: string;
  state: Partial<NeurochemistryState>;
}

export type CorticalTier = 0 | 1 | 2 | 3 | 4 | 5;

export interface LaminarActivity {
  l1: number; // Molecular layer — top-down apical contextual priors
  l23: number; // Supragranular — superficial pyramidal prediction error broadcast
  l4: number; // Internal granular — bottom-up thalamic / lower-tier input
  l5: number; // Internal pyramidal — thick-tufted BAC coincidence detectors
  l6: number; // Multiform — corticothalamic feedback & predictive gain
}

export interface CorticalColumn {
  id: string;
  name: string;
  shortLabel: string;
  tier: CorticalTier;
  isSubcortical: boolean;
  subcorticalType?: 'vta' | 'bf' | 'lc' | 'raphe' | 'hipp' | 'bg';
  neurotransmitter?: NeurotransmitterType;
  anatomyRegion: string;
  role: string;
  x: number; // Normalized 0..1 canvas x
  y: number; // Normalized 0..1 canvas y
  vm: number; // Membrane potential (mV): rest -70, thresh -52, peak +30
  firingRate: number; // Hz
  spiked: boolean;
  refractoryTicks: number;
  activation: number; // 0..1 Kurzweil PRTM pattern match probability
  bottomUpInput: number; // 0..1
  topDownExpectation: number; // 0..1
  predictionError: number; // -1..1
  bacCoincidence: number; // 0..1 Larkum BAC apical-basal coincidence
  invarianceScale: number; // 0..1 Kurzweil size/transform invariance parameter
  threshold: number; // 0..1 PRTM match threshold
  ca2Plus: number; // 0..1 Dendritic calcium driving STDP
  ampaConductance: number; // nS
  nmdaConductance: number; // nS
  gabaConductance: number; // nS
  atpLocal: number; // 0..1
  laminar: LaminarActivity;
  consolidatedChunks: number;
}

export type PathwayType =
  | 'feedforward'
  | 'feedback'
  | 'lateral-inhib'
  | 'modulatory'
  | 'hippocampal'
  | 'gating';

export interface SynapticPathway {
  id: string;
  from: string;
  to: string;
  type: PathwayType;
  neurotransmitter: NeurotransmitterType;
  weight: number; // 0.05..1.6
  baseWeight: number;
  eligibilityTrace: number; // -1..1 STDP trace awaiting DA third-factor gating
  pulses: number[]; // Progress values 0..1 for animated action potentials
}

export interface ConsolidatedChunk {
  id: string;
  label: string;
  domain: string;
  tier: CorticalTier;
  columnId: string;
  timestampTick: number;
  compressionRatio: number;
  confidence: number;
}

export interface RasterSpike {
  tick: number;
  columnIndex: number;
  tier: number;
  isSubcortical: boolean;
  neurotransmitter: NeurotransmitterType;
}

export interface MembraneSample {
  t: number;
  vm: number;
  ampa: number;
  nmda: number;
  gaba: number;
  ca2: number;
}

export interface BandPowers {
  delta: number; // 1-4 Hz
  theta: number; // 4-8 Hz
  alpha: number; // 8-12 Hz
  beta: number; // 13-30 Hz
  gamma: number; // 30-80 Hz
}

export interface MindTelemetry {
  tick: number;
  simTimeMs: number;
  meanFiringRateHz: number;
  branchingRatioSigma: number; // ~1.0 = edge-of-chaos criticality
  eiRatio: number; // Excitatory / Inhibitory conductance ratio
  freeEnergy: number; // Variational prediction error surprise
  powerMicroWatts: number; // Neuromorphic power draw (pJ/event -> uW)
  synapticEventsTotal: number;
  dopamineRpe: number; // Current phasic reward prediction error (-1..1)
  thetaGammaCoupling: number; // Phase-amplitude binding index (0..1)
  lfpHistory: number[];
  bandPowers: BandPowers;
  rasterHistory: RasterSpike[];
  membraneTrace: MembraneSample[];
  criticalityHistory: { tick: number; sigma: number; freeEnergy: number; power: number }[];
}

export interface MindState {
  neuro: NeurochemistryState;
  columns: CorticalColumn[];
  pathways: SynapticPathway[];
  chunks: ConsolidatedChunk[];
  telemetry: MindTelemetry;
  selectedColumnId: string;
  activeStimulusLabel: string;
  externalDrive: Record<string, number>;
}

// ==========================================
// Simulated Research World & Evals Types
// ==========================================

export type ProblemDomainId =
  | 'symbolic-physics'
  | 'math-proof'
  | 'causal-world'
  | 'combinatorial-opt';

export type DifficultyLevel = 'Graduate' | 'Frontier' | 'Grand Challenge';

export interface WorldProblem {
  id: string;
  domain: ProblemDomainId;
  title: string;
  subtitle: string;
  difficulty: DifficultyLevel;
  description: string;
  targetObjective: string;
  groundTruthFormula: string;
  maxSteps: number;
  config: Record<string, unknown>;
}

export interface SolverHypothesis {
  id: string;
  expression: string;
  score: number; // 0..1 fitness/verification
  error: number;
  tierOrigin: CorticalTier;
  daDelta: number;
  accepted: boolean;
}

export interface ProofNode {
  id: string;
  statement: string;
  rule: string;
  depth: number;
  parentIds: string[];
  verified: boolean;
  onSolutionPath: boolean;
}

export interface CausalFieldSnapshot {
  gridSize: number;
  field: number[]; // Current wave/energy intensity per cell
  targetMask: { x: number; y: number; targetVal: number }[];
  barriers: { x: number; y: number }[];
  probes: { x: number; y: number; phase: number; strength: number }[];
  ghostProbes: { x: number; y: number }[]; // Prefrontal counterfactual mental rollouts
  coherenceScore: number;
}

export interface LatticeSnapshot {
  sequence: ('H' | 'P')[];
  coords: { x: number; y: number }[];
  contacts: [number, number][]; // H-H topological contacts
  energy: number;
  optimalEnergy: number;
  temperature: number;
  clausesSatisfied?: number;
  totalClauses?: number;
  satAssignment?: boolean[];
}

export interface PhysicsSnapshot {
  samples: { t: number; x: number; v: number; yTrue: number; yPred: number }[];
  discoveredEquation: string;
  rSquared: number;
  mse: number;
  coefficients: Record<string, number>;
}

export interface SolverRunState {
  problemId: string;
  domain: ProblemDomainId;
  step: number;
  maxSteps: number;
  status: 'idle' | 'running' | 'solved' | 'partial' | 'failed';
  accuracy: number; // 0..1
  freeEnergy: number;
  energyMicroJoules: number;
  synapticEvents: number;
  discoveredOutput: string;
  verified: boolean;
  rpeTrace: number[];
  errorTrace: number[];
  hypotheses: SolverHypothesis[];
  cognitiveLog: { step: number; tier: string; message: string; neuroTag: string }[];
  physics?: PhysicsSnapshot;
  proof?: {
    nodes: ProofNode[];
    goalStatement: string;
    lemmasCached: string[];
  };
  causal?: CausalFieldSnapshot;
  lattice?: LatticeSnapshot;
}

export interface EvalProfile {
  id: string;
  name: string;
  shortName: string;
  description: string;
  color: string;
  neuro: NeurochemistryState;
}

export interface EvalTaskResult {
  taskId: string;
  taskTitle: string;
  domain: ProblemDomainId;
  profileId: string;
  status: 'PASS' | 'PARTIAL' | 'FAIL';
  accuracy: number; // 0..1
  convergenceSteps: number;
  maxSteps: number;
  energyMicroJoules: number;
  denseGpuEquivalentMicroJoules: number;
  meanSigma: number;
  finalFreeEnergy: number;
  discoveredOutput: string;
  groundTruth: string;
}

export interface EvalProfileSummary {
  profile: EvalProfile;
  overallScore: number; // 0..100
  solveRate: number; // 0..1
  meanAccuracy: number; // 0..1
  meanConvergenceSteps: number;
  totalEnergyMicroJoules: number;
  energyEfficiencyGainX: number; // vs dense ANN baseline
  meanSigma: number;
  criticalityStability: number; // 0..1 closeness to sigma=1.0
  domainScores: Record<ProblemDomainId, number>; // 0..100 each
  results: EvalTaskResult[];
}
