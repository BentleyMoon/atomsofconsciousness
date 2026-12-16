import type { NeurochemistryState, NeuroPreset, NeurotransmitterType } from './types';

export const NEURO_COLORS: Record<NeurotransmitterType, { hex: string; label: string; short: string }> = {
  glutamate: { hex: '#38bdf8', label: 'Glutamate (AMPA/NMDA)', short: 'Glu' },
  gaba: { hex: '#a78bfa', label: 'GABA (GABA_A / GABA_B)', short: 'GABA' },
  dopamine: { hex: '#fbbf24', label: 'Dopamine (VTA / SNc)', short: 'DA' },
  acetylcholine: { hex: '#34d399', label: 'Acetylcholine (Basal Forebrain)', short: 'ACh' },
  norepinephrine: { hex: '#fb7185', label: 'Norepinephrine (Locus Coeruleus)', short: 'NE' },
  serotonin: { hex: '#2dd4bf', label: 'Serotonin (Raphe Nuclei)', short: '5-HT' },
};

export const DEFAULT_NEUROCHEMISTRY: NeurochemistryState = {
  glutamate: 0.62,
  gaba: 0.58,
  dopamine: 0.68,
  acetylcholine: 0.74,
  norepinephrine: 0.54,
  serotonin: 0.66,
  atpBudget: 0.92,
  mgBlock: 0.68,
  homeostasisEnabled: true,
  topDownFeedbackGain: 0.78,
  lateralInhibitionGain: 0.72,
  hippocampalConsolidation: true,
};

export const NEURO_PRESETS: NeuroPreset[] = [
  {
    id: 'critical-flow',
    name: 'Critical Edge-of-Chaos',
    subtitle: 'Optimal homeostatic balance (σ ≈ 1.0)',
    clinicalNote:
      'Balanced Glu/GABA E:I ratio with high cholinergic precision, phasic VTA dopamine gating, and adaptive locus coeruleus gain — maximizing dynamical range and mathematical reasoning.',
    color: '#38bdf8',
    state: { ...DEFAULT_NEUROCHEMISTRY },
  },
  {
    id: 'mathematical-eureka',
    name: 'Deep Mathematical Insight',
    subtitle: 'High 5-HT horizon + theta-gamma binding',
    clinicalNote:
      'Elevated serotonin sustains deep multi-step deductive lookahead while strong top-down PRTM expectations and hippocampal chunking drive creative theorem discovery.',
    color: '#fbbf24',
    state: {
      glutamate: 0.65,
      gaba: 0.61,
      dopamine: 0.82,
      acetylcholine: 0.84,
      norepinephrine: 0.48,
      serotonin: 0.84,
      atpBudget: 0.95,
      mgBlock: 0.72,
      homeostasisEnabled: true,
      topDownFeedbackGain: 0.88,
      lateralInhibitionGain: 0.78,
      hippocampalConsolidation: true,
    },
  },
  {
    id: 'divergent-exploration',
    name: 'High-NE Divergent Search',
    subtitle: 'Elevated locus coeruleus exploration',
    clinicalNote:
      'High tonic norepinephrine flattens neural gain and lowers lateral GABA inhibition, promoting broad hypothesis jumps to escape combinatorial local minima.',
    color: '#fb7185',
    state: {
      glutamate: 0.68,
      gaba: 0.48,
      dopamine: 0.64,
      acetylcholine: 0.62,
      norepinephrine: 0.86,
      serotonin: 0.42,
      atpBudget: 0.86,
      mgBlock: 0.58,
      homeostasisEnabled: false,
      topDownFeedbackGain: 0.52,
      lateralInhibitionGain: 0.44,
      hippocampalConsolidation: true,
    },
  },
  {
    id: 'hyper-glutamatergic',
    name: 'Excitotoxic Hyper-Synchrony',
    subtitle: 'Low GABA / high Glutamate (σ > 1.35)',
    clinicalNote:
      'Loss of GABAergic basket-cell inhibition unleashes supercritical spike avalanches, spurious pattern matches, NMDA Ca2+ overload, and degraded proof precision.',
    color: '#f97316',
    state: {
      glutamate: 0.94,
      gaba: 0.18,
      dopamine: 0.72,
      acetylcholine: 0.55,
      norepinephrine: 0.82,
      serotonin: 0.25,
      atpBudget: 0.64,
      mgBlock: 0.28,
      homeostasisEnabled: false,
      topDownFeedbackGain: 0.9,
      lateralInhibitionGain: 0.14,
      hippocampalConsolidation: true,
    },
  },
  {
    id: 'dopamine-depleted',
    name: 'Dopaminergic Depletion',
    subtitle: 'Impaired 3-factor STDP & BG gating',
    clinicalNote:
      'Severely reduced VTA/SNc dopamine blunts reward prediction error (RPE) credit assignment and freezes Basal Ganglia action selection, stalling hypothesis convergence.',
    color: '#94a3b8',
    state: {
      glutamate: 0.56,
      gaba: 0.68,
      dopamine: 0.11,
      acetylcholine: 0.62,
      norepinephrine: 0.36,
      serotonin: 0.52,
      atpBudget: 0.82,
      mgBlock: 0.74,
      homeostasisEnabled: false,
      topDownFeedbackGain: 0.65,
      lateralInhibitionGain: 0.74,
      hippocampalConsolidation: true,
    },
  },
  {
    id: 'feedforward-lesion',
    name: 'Kurzweil Feedback Lesion',
    subtitle: 'Ablated L1/L6 top-down PRTM priors',
    clinicalNote:
      'Severs cortico-cortical top-down feedback fibers. Columns can no longer broadcast contextual expectations downward, impairing noisy physics recognition and proof planning.',
    color: '#a78bfa',
    state: {
      glutamate: 0.62,
      gaba: 0.58,
      dopamine: 0.66,
      acetylcholine: 0.72,
      norepinephrine: 0.54,
      serotonin: 0.64,
      atpBudget: 0.9,
      mgBlock: 0.68,
      homeostasisEnabled: true,
      topDownFeedbackGain: 0.0,
      lateralInhibitionGain: 0.72,
      hippocampalConsolidation: false,
    },
  },
  {
    id: 'metabolic-fatigue',
    name: 'Metabolic ATP Exhaustion',
    subtitle: 'Astrocytic glycogen depletion',
    clinicalNote:
      'Low ATP reserve elevates adenosine suppression and restricts spiking frequency, forcing subcritical sparse activity (σ < 0.72) and premature solver termination.',
    color: '#a3e635',
    state: {
      glutamate: 0.44,
      gaba: 0.72,
      dopamine: 0.38,
      acetylcholine: 0.35,
      norepinephrine: 0.22,
      serotonin: 0.58,
      atpBudget: 0.24,
      mgBlock: 0.82,
      homeostasisEnabled: false,
      topDownFeedbackGain: 0.45,
      lateralInhibitionGain: 0.65,
      hippocampalConsolidation: true,
    },
  },
];

/**
 * Jahr & Stevens (1990) biophysical voltage-dependent Mg2+ block of NMDA channels.
 * Returns open probability fraction B(V) in (0, 1).
 */
export function nmdaMgBlockFactor(vmMillivolts: number, mgBlockStrength: number): number {
  const mgConcMm = 0.2 + mgBlockStrength * 1.6; // ~0.2 to 1.8 mM extracellular Mg2+
  return 1 / (1 + (mgConcMm / 3.57) * Math.exp(-0.062 * vmMillivolts));
}

/**
 * Computes biophysical three-factor Spike-Timing-Dependent Plasticity (STDP)
 * weight change deltaW for spike timing difference dt = t_post - t_pre (in ms),
 * gated by Dopamine RPE (third factor) and Acetylcholine precision.
 */
export function computeThreeFactorStdp(
  dtMs: number,
  dopamine: number,
  rpe: number,
  acetylcholine: number,
): number {
  const tauPlus = 18; // ms LTP window
  const tauMinus = 26; // ms LTD window
  const aPlus = 0.095 * (0.4 + acetylcholine * 0.8);
  const aMinus = 0.082 * (0.5 + (1 - acetylcholine) * 0.5);

  const rawEligibility =
    dtMs >= 0 ? aPlus * Math.exp(-dtMs / tauPlus) : -aMinus * Math.exp(dtMs / tauMinus);

  // Third factor: tonic DA enables baseline plasticity, phasic RPE amplifies or reverses sign
  const daGate = Math.max(0.05, dopamine * 0.9 + rpe * 0.75);
  return rawEligibility * daGate;
}

/**
 * Computes effective cognitive control parameters derived directly from
 * the neurochemical state. Used identically by both the live PRTM spiking
 * engine and the Simulated World solver / Eval Harness.
 */
export interface DerivedCognitiveDynamics {
  eiRatio: number; // Ideal ~1.05..1.15
  branchingSigma: number; // Ideal ~1.0 (0.92..1.08)
  explorationTemp: number; // Governed by NE & inverse GABA
  creditAssignmentRate: number; // Governed by DA & NMDA openness
  sensoryPrecision: number; // Governed by ACh (signal-to-noise)
  planningHorizon: number; // Governed by 5-HT (lookahead steps 1..7)
  hallucinationNoise: number; // Excess Glu/low GABA or low ACh noise
  metabolicThrottle: number; // 0.25..1.0 based on ATP pool
  topDownPriorWeight: number; // Kurzweil PRTM apical expectation strength
  lateralCompetition: number; // Winner-take-all pruning sharpness
  criticalityHealth: number; // 0..1 proximity to optimal edge-of-chaos
}

export function deriveCognitiveDynamics(neuro: NeurochemistryState): DerivedCognitiveDynamics {
  const safeGaba = Math.max(0.12, neuro.gaba);
  const eiRatio = (neuro.glutamate * (1.28 - neuro.mgBlock * 0.28)) / safeGaba;

  // Branching ratio sigma: ~1.0 when E/I is balanced and ATP supports propagation
  const metabolicThrottle = Math.max(0.22, Math.min(1.0, 0.25 + neuro.atpBudget * 0.82));
  const rawSigma =
    0.42 +
    eiRatio * 0.54 +
    (neuro.norepinephrine - 0.5) * 0.14 -
    (neuro.lateralInhibitionGain - 0.65) * 0.18;
  const branchingSigma = Math.max(0.35, Math.min(1.75, rawSigma * (0.65 + 0.35 * metabolicThrottle)));

  // Criticality health peaks at sigma = 1.0
  const sigmaError = Math.abs(branchingSigma - 1.0);
  const criticalityHealth = Math.max(0, Math.exp(-(sigmaError * sigmaError) / 0.085));

  // Exploration temperature: LC norepinephrine increases adaptive exploration; excessive GABA dampens it
  const explorationTemp = Math.max(
    0.06,
    Math.min(1.8, 0.18 + neuro.norepinephrine * 0.95 + (1 - neuro.gaba) * 0.38),
  );

  // Three-factor credit assignment rate (VTA dopamine + NMDA coincidence)
  const nmdaFactor = 0.55 + (1 - Math.abs(neuro.mgBlock - 0.68)) * 0.45;
  const creditAssignmentRate = Math.max(
    0.04,
    Math.min(1.25, neuro.dopamine * nmdaFactor * metabolicThrottle * 1.15),
  );

  // Cholinergic sensory precision vs internal drift
  const sensoryPrecision = Math.max(0.12, Math.min(1.0, 0.15 + neuro.acetylcholine * 0.85));

  // Serotonergic temporal discounting horizon (1..7 lookahead plies)
  const planningHorizon = Math.max(1, Math.min(7, Math.round(1 + neuro.serotonin * 5.6)));

  // Supercritical runaway or low-ACh noise degrades symbolic/logical precision
  const runawayNoise = Math.max(0, branchingSigma - 1.14) * 1.45;
  const subcriticalDropout = Math.max(0, 0.78 - branchingSigma) * 0.85;
  const cholinergicFog = Math.max(0, 0.45 - neuro.acetylcholine) * 0.7;
  const hallucinationNoise = Math.min(1.0, runawayNoise + subcriticalDropout * 0.4 + cholinergicFog);

  return {
    eiRatio,
    branchingSigma,
    explorationTemp,
    creditAssignmentRate,
    sensoryPrecision,
    planningHorizon,
    hallucinationNoise,
    metabolicThrottle,
    topDownPriorWeight: neuro.topDownFeedbackGain,
    lateralCompetition: neuro.lateralInhibitionGain * Math.min(1.2, neuro.gaba * 1.5),
    criticalityHealth,
  };
}

/**
 * Computes one biophysical membrane integration step (dt = 1 ms) for a single
 * cortical pyramidal neuron compartment with AMPA, voltage-gated NMDA, and GABA_A currents.
 */
export function stepBiophysicalMembrane(
  vm: number,
  refractoryTicks: number,
  excInput: number,
  inhInput: number,
  topDownInput: number,
  neuro: NeurochemistryState,
): {
  vm: number;
  spiked: boolean;
  refractoryTicks: number;
  ampaG: number;
  nmdaG: number;
  gabaG: number;
  ca2Delta: number;
} {
  if (refractoryTicks > 0) {
    return {
      vm: -75 + (3 - refractoryTicks) * 1.8,
      spiked: false,
      refractoryTicks: refractoryTicks - 1,
      ampaG: excInput * 0.3,
      nmdaG: 0.1,
      gabaG: inhInput * 0.9,
      ca2Delta: -0.04,
    };
  }

  const eLeak = -70; // mV
  const eExc = 0; // mV (AMPA / NMDA reversal)
  const eInh = -78; // mV (GABA_A Cl- reversal)
  const gLeak = 0.11;

  // Conductances modulated by global neurochemistry
  const ampaG = Math.max(0, excInput * (0.28 + neuro.glutamate * 0.62) * (0.65 + neuro.acetylcholine * 0.45));
  const mgFactor = nmdaMgBlockFactor(vm, neuro.mgBlock);
  // NMDA channels sit heavily on apical/basal coincidence spines
  const nmdaG = Math.max(
    0,
    (excInput * 0.65 + topDownInput * neuro.topDownFeedbackGain * 0.85) *
      neuro.glutamate *
      0.78 *
      mgFactor,
  );
  const gabaG = Math.max(0, (0.14 + inhInput * 0.72) * (0.25 + neuro.gaba * 0.95));

  // Norepinephrine tonic arousal current & ATP metabolic constraint
  const iMod = (neuro.norepinephrine - 0.35) * 4.2 + (neuro.dopamine - 0.5) * 1.5;
  const atpScale = 0.45 + 0.55 * neuro.atpBudget;

  const iLeak = -gLeak * (vm - eLeak);
  const iAmpa = -ampaG * (vm - eExc);
  const iNmda = -nmdaG * (vm - eExc);
  const iGaba = -gabaG * (vm - eInh);

  const dVm = (iLeak + iAmpa + iNmda + iGaba + iMod) * 0.48 * atpScale;
  let nextVm = Math.max(-84, Math.min(35, vm + dVm));

  // Adaptive firing threshold slightly raised by serotonin stability / lowered by NE arousal
  const vThresh = -52.5 + (neuro.serotonin - 0.5) * 2.2 - (neuro.norepinephrine - 0.5) * 2.4;

  let spiked = false;
  let nextRefractory = 0;
  if (nextVm >= vThresh) {
    spiked = true;
    nextVm = 28; // Action potential peak
    nextRefractory = 2;
  }

  // NMDA-mediated Ca2+ influx (crucial for STDP plasticity)
  const ca2Delta = nmdaG * 0.22 + (spiked ? 0.28 : -0.05);

  return {
    vm: nextVm,
    spiked,
    refractoryTicks: nextRefractory,
    ampaG,
    nmdaG,
    gabaG,
    ca2Delta,
  };
}
