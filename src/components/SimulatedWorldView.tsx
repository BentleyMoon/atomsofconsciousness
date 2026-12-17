import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Cpu,
  FlaskConical,
  FastForward,
  GitBranch,
  Pause,
  Play,
  RotateCcw,
  SkipForward,
  Sliders,
  Sparkles,
  Zap,
} from 'lucide-react';
import { deriveCognitiveDynamics, NEURO_PRESETS } from '../engine/neurochemistry';
import {
  initSolverSession,
  stepSolverSession,
  type SolverInternalContext,
} from '../engine/neuromorphicSolver';
import type {
  NeurochemistryState,
  ProblemDomainId,
  SolverRunState,
  WorldProblem,
} from '../engine/types';
import { DOMAIN_META, getProblemById, WORLD_PROBLEMS } from '../engine/worldProblems';

interface SimulatedWorldViewProps {
  neuro: NeurochemistryState;
  initialProblemId: string;
  onUpdateNeuro: (patch: Partial<NeurochemistryState>) => void;
  onApplyPreset: (presetState: Partial<NeurochemistryState>) => void;
  onSolverFeedback: (
    rpe: number,
    stimulus: Record<string, number>,
    label: string,
    solvedChunk?: { label: string; domain: string; columnId: string },
  ) => void;
}

export function SimulatedWorldView({
  neuro,
  initialProblemId,
  onUpdateNeuro,
  onApplyPreset,
  onSolverFeedback,
}: SimulatedWorldViewProps) {
  const [selectedProblemId, setSelectedProblemId] = useState<string>(initialProblemId);
  const problem: WorldProblem = useMemo(() => getProblemById(selectedProblemId), [selectedProblemId]);

  const [sessionSeed, setSessionSeed] = useState(104729);
  const initialBundle = useMemo(
    () => initSolverSession(problem, sessionSeed),
    [problem, sessionSeed],
  );
  const [runState, setRunState] = useState<SolverRunState>(initialBundle.state);
  const ctxRef = useRef<SolverInternalContext>(initialBundle.ctx);
  const [isAutoRunning, setIsAutoRunning] = useState(false);
  const [speedMultiplier, setSpeedMultiplier] = useState<1 | 3>(1);
  const consolidatedRef = useRef<boolean>(false);

  // Sync when parent requests jump from Eval Ledger
  useEffect(() => {
    setSelectedProblemId(initialProblemId);
  }, [initialProblemId]);

  // Reset session when problem or seed changes
  useEffect(() => {
    const fresh = initSolverSession(problem, sessionSeed);
    ctxRef.current = fresh.ctx;
    setRunState(fresh.state);
    setIsAutoRunning(false);
    consolidatedRef.current = false;
  }, [problem, sessionSeed]);

  const runStateRef = useRef<SolverRunState>(initialBundle.state);
  runStateRef.current = runState;
  const neuroRef = useRef(neuro);
  neuroRef.current = neuro;

  const advanceStep = (count = 1) => {
    const prev = runStateRef.current;
    let curr = prev;
    let lastRpe = 0;
    let lastStim: Record<string, number> = {};

    for (let i = 0; i < count; i++) {
      if (curr.status === 'solved' || curr.step >= curr.maxSteps) {
        break;
      }
      const res = stepSolverSession(curr, ctxRef.current, neuroRef.current);
      curr = res.nextState;
      lastRpe = res.rpe;
      lastStim = res.corticalStimulus;
    }

    if (curr.status === 'solved' || curr.step >= curr.maxSteps) {
      setIsAutoRunning(false);
    }

    if (curr.step !== prev.step) {
      runStateRef.current = curr;
      setRunState(curr);

      let solvedChunk: { label: string; domain: string; columnId: string } | undefined;
      if (curr.verified && !consolidatedRef.current) {
        consolidatedRef.current = true;
        const snippet =
          curr.discoveredOutput.length > 44
            ? `${curr.discoveredOutput.slice(0, 44).trimEnd()}…`
            : curr.discoveredOutput;
        solvedChunk = {
          label: `${problem.title} — ${snippet}`,
          domain: DOMAIN_META[problem.domain].shortName,
          columnId:
            problem.domain === 'symbolic-physics'
              ? 't3-ode'
              : problem.domain === 'math-proof'
                ? 't3-lemma'
                : problem.domain === 'causal-world'
                  ? 't3-worldmodel'
                  : 't3-optim',
        };
      }
      onSolverFeedback(
        lastRpe,
        lastStim,
        `Solving [${DOMAIN_META[problem.domain].shortName}] ${problem.title}`,
        solvedChunk,
      );
    }
  };

  useEffect(() => {
    if (!isAutoRunning) return;
    const id = window.setInterval(() => {
      advanceStep(speedMultiplier);
    }, 180);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAutoRunning, speedMultiplier, problem]);

  const dyn = useMemo(() => deriveCognitiveDynamics(neuro), [neuro]);
  const domainMeta = DOMAIN_META[problem.domain];

  const handleInstantSolve = () => {
    setIsAutoRunning(false);
    advanceStep(problem.maxSteps);
  };

  const handleReset = () => {
    setIsAutoRunning(false);
    setSessionSeed((s) => s + 7919);
  };

  // Error trace SVG sparkline
  const errorSparkPath = useMemo(() => {
    const vals = runState.errorTrace;
    if (vals.length < 2) return '';
    return vals
      .map((v, i) => {
        const x = (i / Math.max(1, vals.length - 1)) * 260;
        const y = 56 - Math.max(0, Math.min(1.2, v)) * 42;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  }, [runState.errorTrace]);

  const domains: ProblemDomainId[] = [
    'symbolic-physics',
    'math-proof',
    'causal-world',
    'combinatorial-opt',
  ];

  return (
    <div className="space-y-4">
      {/* Domain & Benchmark Problem Picker Bar */}
      <div className="neuro-panel rounded-2xl p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800/80">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-100">
              Simulated Research & Mathematics World
            </h2>
            <p className="text-xs text-slate-400">
              Watch the distributed neuromorphic mind perceive, hypothesize, run counterfactual rollouts, and verify solutions in real time.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {domains.map((d) => {
              const meta = DOMAIN_META[d];
              const active = problem.domain === d;
              const firstInDomain = WORLD_PROBLEMS.find((p) => p.domain === d)!;
              return (
                <button
                  key={d}
                  onClick={() => setSelectedProblemId(firstInDomain.id)}
                  className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition cursor-pointer ${
                    active
                      ? 'border-sky-400/50 bg-sky-500/20 text-white'
                      : 'border-slate-800 bg-slate-950/70 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <span
                    className="mr-1.5 inline-block h-2 w-2 rounded-full"
                    style={{ backgroundColor: meta.color }}
                  />
                  {meta.shortName}
                </button>
              );
            })}
          </div>
        </div>

        {/* 3 Task Cards for the Active Domain */}
        <div className="mt-3 grid grid-cols-1 gap-2.5 md:grid-cols-3">
          {WORLD_PROBLEMS.filter((p) => p.domain === problem.domain).map((p) => {
            const active = p.id === problem.id;
            return (
              <button
                key={p.id}
                onClick={() => setSelectedProblemId(p.id)}
                className={`rounded-xl border p-3 text-left transition cursor-pointer ${
                  active
                    ? 'border-sky-400/60 bg-sky-500/12 shadow-[0_0_20px_rgba(56,189,248,0.12)]'
                    : 'border-slate-800/90 bg-slate-950/60 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-100">{p.title}</span>
                  <span className="rounded bg-slate-800/90 px-1.5 py-0.5 font-mono-tech text-[9px] text-slate-300">
                    {p.difficulty}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-slate-400">{p.subtitle}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Arena: Domain Live Visualizer + Mind-World Coupling Panel */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        {/* Left: Interactive World Stage */}
        <div className="neuro-panel flex flex-col justify-between rounded-2xl p-4 xl:col-span-8">
          <div>
            {/* Problem Brief & Run Controls */}
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800/80 pb-3">
              <div className="max-w-2xl">
                <div className="flex items-center gap-2">
                  <span
                    className="rounded px-2 py-0.5 font-mono-tech text-[10px] font-semibold"
                    style={{ backgroundColor: `${domainMeta.color}22`, color: domainMeta.color }}
                  >
                    {domainMeta.shortName}
                  </span>
                  <span className="font-mono-tech text-[11px] text-slate-400">
                    Cycle {runState.step} / {runState.maxSteps}
                  </span>
                  {runState.verified && (
                    <span className="flex items-center gap-1 rounded bg-emerald-500/20 px-2 py-0.5 font-mono-tech text-[10px] font-semibold text-emerald-300">
                      <CheckCircle2 className="h-3 w-3" /> TASK CHECK PASSED
                    </span>
                  )}
                </div>
                <h3 className="mt-1.5 font-display text-lg font-semibold text-white">
                  {problem.title}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-300">{problem.description}</p>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  onClick={() => setIsAutoRunning((v) => !v)}
                  className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
                    isAutoRunning
                      ? 'bg-amber-500/25 text-amber-200 ring-1 ring-amber-400/40'
                      : 'bg-sky-500 text-slate-950 hover:bg-sky-400 shadow-[0_0_20px_rgba(56,189,248,0.3)]'
                  }`}
                >
                  {isAutoRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                  {isAutoRunning ? 'Pause' : runState.step > 0 ? 'Resume' : 'Run Mind'}
                </button>
                <button
                  onClick={() => advanceStep(1)}
                  title="Step 1 Reasoning Cycle"
                  className="rounded-xl border border-slate-700 bg-slate-900 p-2 text-slate-200 hover:bg-slate-800 cursor-pointer"
                >
                  <SkipForward className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() => setSpeedMultiplier((s) => (s === 1 ? 3 : 1))}
                  className={`rounded-xl border px-2.5 py-2 font-mono-tech text-[11px] font-semibold cursor-pointer ${
                    speedMultiplier === 3
                      ? 'border-sky-400/50 bg-sky-500/20 text-sky-200'
                      : 'border-slate-700 bg-slate-900 text-slate-300'
                  }`}
                >
                  {speedMultiplier}×
                </button>
                <button
                  onClick={handleInstantSolve}
                  title="Run to Completion"
                  className="flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-900 px-2.5 py-2 text-xs text-slate-200 hover:bg-slate-800 cursor-pointer"
                >
                  <FastForward className="h-3.5 w-3.5" />
                  Finish
                </button>
                <button
                  onClick={handleReset}
                  title="Reset Problem Trial"
                  className="rounded-xl border border-slate-700 bg-slate-900 p-2 text-slate-300 hover:bg-slate-800 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Domain-Specific Live Visualization Stage */}
            <div className="mt-4">
              {runState.physics && <PhysicsWorldVisualizer snapshot={runState.physics} />}
              {runState.proof && <ProofWorldVisualizer proof={runState.proof} />}
              {runState.causal && <CausalFieldVisualizer causal={runState.causal} />}
              {runState.lattice && <CombinatorialVisualizer lattice={runState.lattice} />}
            </div>
          </div>

          {/* Discovered Output & Ground Truth Comparison Bar */}
          <div className="mt-4 grid grid-cols-1 gap-2.5 rounded-xl border border-slate-800/90 bg-slate-950/75 p-3 sm:grid-cols-2 font-mono-tech">
            <div>
              <div className="text-[10px] uppercase tracking-wider text-slate-500">
                Mind’s Synthesized Output
              </div>
              <div className="mt-1 text-xs font-semibold text-sky-300 break-words">
                {runState.discoveredOutput}
              </div>
            </div>
            <div className="sm:border-l sm:border-slate-800 sm:pl-3">
              <div className="text-[10px] uppercase tracking-wider text-slate-500">
                Verifiable Ground Truth Target
              </div>
              <div className="mt-1 text-xs text-emerald-300 break-words">
                {problem.groundTruthFormula}
              </div>
            </div>
          </div>
        </div>

        {/* Right: Mind-World Coupling, Mid-Run Neuro Perturbation & Cognitive Trace */}
        <div className="space-y-4 xl:col-span-4">
          {/* Live Telemetry Scorecard */}
          <div className="neuro-panel rounded-2xl p-4">
            <div className="grid grid-cols-2 gap-2.5 font-mono-tech">
              <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-2.5">
                <div className="text-[10px] text-slate-400">Verification Score</div>
                <div className="mt-0.5 text-lg font-bold text-sky-300">
                  {(runState.accuracy * 100).toFixed(1)}%
                </div>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-2.5">
                <div className="text-[10px] text-slate-400">Modeled energy</div>
                <div className="mt-0.5 text-lg font-bold text-lime-300">
                  {runState.energyMicroJoules.toFixed(3)} µJ
                </div>
                <div className="text-[9px] text-slate-500">
                  {runState.synapticEvents.toLocaleString()} events
                </div>
              </div>
            </div>

            {/* Variational Error Curve */}
            <div className="mt-3 rounded-xl border border-slate-800/90 bg-[#060b16] p-2.5">
              <div className="mb-1 flex items-center justify-between font-mono-tech text-[10px]">
                <span className="text-slate-400">Residual / Free Energy Decay</span>
                <span className="text-emerald-300">F = {runState.freeEnergy.toFixed(2)}</span>
              </div>
              <svg viewBox="0 0 260 62" className="h-[60px] w-full">
                <line x1="0" y1="56" x2="260" y2="56" stroke="#334155" strokeDasharray="2 2" />
                {errorSparkPath && (
                  <polyline fill="none" stroke="#38bdf8" strokeWidth="2" points={errorSparkPath} />
                )}
              </svg>
            </div>
          </div>

          {/* Live Mid-Solve Neurochemical Perturbation Controls */}
          <div className="neuro-panel rounded-2xl p-4">
            <div className="mb-2.5 flex items-center justify-between">
              <span className="flex items-center gap-1.5 font-display text-xs font-semibold uppercase tracking-wider text-slate-200">
                <Sliders className="h-3.5 w-3.5 text-amber-400" />
                Mid-Run Neurochemical Perturbation
              </span>
              <span className="font-mono-tech text-[10px] text-sky-300">
                σ = {dyn.branchingSigma.toFixed(2)}
              </span>
            </div>

            <div className="space-y-2">
              {(
                [
                  { k: 'dopamine', label: 'Dopamine (DA · RPE)', color: '#fbbf24' },
                  { k: 'gaba', label: 'GABA (Inhibition / Sparsity)', color: '#a78bfa' },
                  { k: 'norepinephrine', label: 'Norepinephrine (NE · Explore)', color: '#fb7185' },
                  { k: 'serotonin', label: 'Serotonin (5-HT · Horizon)', color: '#2dd4bf' },
                  { k: 'topDownFeedbackGain', label: 'Kurzweil Top-Down Feedback', color: '#38bdf8' },
                ] as const
              ).map((item) => (
                <div key={item.k}>
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-300">{item.label}</span>
                    <span className="font-mono-tech" style={{ color: item.color }}>
                      {(neuro[item.k] * 100).toFixed(0)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.02}
                    value={neuro[item.k]}
                    onChange={(e) =>
                      onUpdateNeuro({
                        [item.k]: parseFloat(e.target.value),
                        homeostasisEnabled: item.k === 'gaba' ? false : neuro.homeostasisEnabled,
                      })
                    }
                    className="neuro-slider w-full"
                    style={{ color: item.color }}
                  />
                </div>
              ))}
            </div>

            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {NEURO_PRESETS.slice(0, 5).map((p) => (
                <button
                  key={p.id}
                  onClick={() => onApplyPreset(p.state)}
                  className="rounded-md border border-slate-800 bg-slate-950/80 px-2 py-0.5 text-[10px] text-slate-300 hover:border-slate-600 hover:text-white cursor-pointer"
                >
                  {p.name.split(' ')[0]} {p.name.split(' ')[1]}
                </button>
              ))}
            </div>
          </div>

          {/* Cortical Cognitive Reasoning Trace */}
          <div className="neuro-panel rounded-2xl p-4">
            <div className="mb-2 flex items-center gap-1.5">
              <Cpu className="h-3.5 w-3.5 text-emerald-400" />
              <h4 className="font-display text-xs font-semibold uppercase tracking-wider text-slate-200">
                Cortical Hypothesis & Trace Stream
              </h4>
            </div>
            <div className="max-h-[190px] space-y-1.5 overflow-y-auto pr-1 font-mono-tech text-[10.5px]">
              {[...runState.cognitiveLog].reverse().map((entry, idx) => (
                <div
                  key={`${entry.step}-${idx}`}
                  className="rounded-lg border border-slate-800/80 bg-slate-950/70 px-2.5 py-1.5"
                >
                  <div className="flex items-center justify-between text-[9.5px]">
                    <span className="text-sky-300">
                      #{entry.step} · {entry.tier}
                    </span>
                    <span className="rounded bg-amber-500/15 px-1 text-amber-300">
                      {entry.neuroTag}
                    </span>
                  </div>
                  <div className="mt-0.5 text-slate-300">{entry.message}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ======================================================
// Sub-Visualizer 1: Symbolic Physics Trajectory & Basis
// ======================================================
function PhysicsWorldVisualizer({ snapshot }: { snapshot: NonNullable<SolverRunState['physics']> }) {
  const { samples, coefficients, rSquared, mse } = snapshot;
  const minY = Math.min(...samples.map((s) => Math.min(s.yTrue, s.yPred)), -2);
  const maxY = Math.max(...samples.map((s) => Math.max(s.yTrue, s.yPred)), 2);
  const rangeY = Math.max(0.5, maxY - minY);

  const mapPt = (i: number, y: number) => {
    const px = 28 + (i / Math.max(1, samples.length - 1)) * 390;
    const py = 185 - ((y - minY) / rangeY) * 160;
    return `${px.toFixed(1)},${py.toFixed(1)}`;
  };

  const truePath = samples.map((s, i) => mapPt(i, s.yTrue)).join(' ');
  const predPath = samples.map((s, i) => mapPt(i, s.yPred)).join(' ');
  const coeffEntries = Object.entries(coefficients);

  return (
    <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
      <div className="rounded-xl border border-slate-800/90 bg-[#060b16] p-3 lg:col-span-7">
        <div className="mb-1.5 flex items-center justify-between font-mono-tech text-[10.5px]">
          <span className="text-slate-300">World Dynamical Response vs. Mind Prediction</span>
          <span className="text-emerald-300">
            R² = {rSquared.toFixed(4)} · MSE = {mse.toFixed(3)}
          </span>
        </div>
        <svg viewBox="0 0 435 205" className="h-[220px] w-full">
          <line x1="28" y1="185" x2="420" y2="185" stroke="#334155" />
          <line x1="28" y1="20" x2="28" y2="185" stroke="#334155" />
          {/* Ground truth trajectory */}
          <polyline fill="none" stroke="#34d399" strokeWidth="2.4" points={truePath} />
          {/* Predicted trajectory */}
          <polyline
            fill="none"
            stroke="#38bdf8"
            strokeWidth="2.2"
            strokeDasharray="5 3"
            points={predPath}
          />
          {samples.map((s, i) => {
            const [cx, cy] = mapPt(i, s.yTrue).split(',');
            return <circle key={i} cx={cx} cy={cy} r="2.5" fill="#34d399" opacity="0.7" />;
          })}
          <text x="35" y="16" fill="#34d399" fontSize="9.5" fontFamily="JetBrains Mono">
            ● True World Law
          </text>
          <text x="155" y="16" fill="#38bdf8" fontSize="9.5" fontFamily="JetBrains Mono">
            --- PRTM Synthesized Law
          </text>
        </svg>
      </div>

      {/* Cortical Basis Column Sparsity Readout */}
      <div className="rounded-xl border border-slate-800/90 bg-[#060b16] p-3 lg:col-span-5">
        <div className="mb-2 flex items-center justify-between font-mono-tech text-[10.5px]">
          <span className="text-slate-300">Cortical Operator Weights (GABA Sparsity)</span>
          <FlaskConical className="h-3.5 w-3.5 text-sky-400" />
        </div>
        <div className="space-y-2.5">
          {coeffEntries.map(([name, val]) => {
            const mag = Math.min(100, (Math.abs(val) / 5.0) * 100);
            const active = Math.abs(val) >= 0.12;
            return (
              <div key={name} className="font-mono-tech text-[11px]">
                <div className="flex justify-between">
                  <span className={active ? 'font-semibold text-sky-200' : 'text-slate-500'}>
                    φ({name})
                  </span>
                  <span className={active ? (val >= 0 ? 'text-emerald-300' : 'text-amber-300') : 'text-slate-600'}>
                    {val >= 0 ? '+' : ''}
                    {val.toFixed(3)}
                  </span>
                </div>
                <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-800/90">
                  <div
                    className="h-full rounded-full transition-all duration-150"
                    style={{
                      width: `${mag}%`,
                      backgroundColor: active ? (val >= 0 ? '#34d399' : '#fbbf24') : '#475569',
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ======================================================
// Sub-Visualizer 2: Formal Mathematical Proof DAG
// ======================================================
function ProofWorldVisualizer({ proof }: { proof: NonNullable<SolverRunState['proof']> }) {
  return (
    <div className="rounded-xl border border-slate-800/90 bg-[#060b16] p-3.5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <GitBranch className="h-4 w-4 text-amber-400" />
          <span className="font-mono-tech text-xs font-semibold text-amber-200">
            Goal Theorem: {proof.goalStatement}
          </span>
        </div>
        <span className="font-mono-tech text-[10px] text-emerald-300">
          Hippocampal Cached Lemmas: {proof.lemmasCached.length}
        </span>
      </div>

      <div className="space-y-2 max-h-[260px] overflow-y-auto pr-1">
        {proof.nodes.map((node) => (
          <div
            key={node.id}
            style={{ marginLeft: `${Math.min(4, node.depth) * 14}px` }}
            className={`rounded-xl border p-2.5 transition ${
              node.onSolutionPath
                ? node.depth >= 5
                  ? 'border-emerald-400/60 bg-emerald-500/15'
                  : 'border-sky-500/35 bg-sky-500/8'
                : 'border-rose-500/30 border-dashed bg-rose-500/6 opacity-80'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 font-mono-tech text-[10px]">
              <span
                className={
                  node.onSolutionPath ? 'font-semibold text-sky-300' : 'text-rose-300'
                }
              >
                Depth {node.depth} · {node.rule}
              </span>
              <span
                className={`rounded px-1.5 py-0.5 text-[9px] font-bold ${
                  node.onSolutionPath
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'bg-rose-500/20 text-rose-300'
                }`}
              >
                {node.onSolutionPath ? 'VERIFIED' : 'PRUNED OFF-PATH'}
              </span>
            </div>
            <div className="mt-1 font-mono-tech text-xs text-slate-100">{node.statement}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ======================================================
// Sub-Visualizer 3: Causal Wave Interference Field Canvas
// ======================================================
function CausalFieldVisualizer({ causal }: { causal: NonNullable<SolverRunState['causal']> }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = 280;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.save();
    ctx.scale(dpr, dpr);

    const n = causal.gridSize;
    const cell = size / n;

    // Render 2D wave intensity heatmap
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        const val = causal.field[y * n + x];
        if (val < 0) {
          // Physical barrier
          ctx.fillStyle = '#334155';
          ctx.fillRect(x * cell, y * cell, cell, cell);
          ctx.strokeStyle = '#64748b';
          ctx.strokeRect(x * cell + 0.5, y * cell + 0.5, cell - 1, cell - 1);
        } else {
          const r = Math.round(10 + val * 42);
          const g = Math.round(24 + val * 185);
          const b = Math.round(52 + val * 200);
          ctx.fillStyle = `rgb(${r},${g},${b})`;
          ctx.fillRect(x * cell, y * cell, cell, cell);
        }
      }
    }

    // Draw prefrontal counterfactual mental rollout ghosts
    for (const g of causal.ghostProbes) {
      ctx.beginPath();
      ctx.arc((g.x + 0.5) * cell, (g.y + 0.5) * cell, cell * 0.35, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.45)';
      ctx.setLineDash([2, 2]);
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Draw target sensors (peak = emerald, anti-node null = rose)
    for (const t of causal.targetMask) {
      const cx = (t.x + 0.5) * cell;
      const cy = (t.y + 0.5) * cell;
      const col = t.targetVal >= 0.5 ? '#34d399' : '#fb7185';
      ctx.beginPath();
      ctx.arc(cx, cy, cell * 0.48, 0, Math.PI * 2);
      ctx.strokeStyle = col;
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 9px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(t.targetVal >= 0.5 ? '★' : 'Ø', cx, cy);
    }

    // Draw active wave emitters
    causal.probes.forEach((p, idx) => {
      const cx = (p.x + 0.5) * cell;
      const cy = (p.y + 0.5) * cell;
      ctx.beginPath();
      ctx.arc(cx, cy, cell * 0.44, 0, Math.PI * 2);
      ctx.fillStyle = '#fbbf24';
      ctx.fill();
      ctx.strokeStyle = '#05080f';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#05080f';
      ctx.font = 'bold 9px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`E${idx + 1}`, cx, cy);
    });

    ctx.restore();
  }, [causal]);

  return (
    <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-800/90 bg-[#060b16] p-3.5 md:grid-cols-12 items-center">
      <div className="flex justify-center md:col-span-6">
        <canvas
          ref={canvasRef}
          className="h-[260px] w-[260px] rounded-xl border border-slate-700/80 shadow-lg"
        />
      </div>
      <div className="space-y-3 md:col-span-6 text-xs">
        <div>
          <div className="font-mono-tech text-[10px] uppercase tracking-wider text-slate-400">
            Active Wave Field Coherence
          </div>
          <div className="mt-1 font-mono-tech text-2xl font-bold text-emerald-300">
            {(causal.coherenceScore * 100).toFixed(1)}%
          </div>
        </div>
        <div className="space-y-1.5 text-[11px] text-slate-300">
          <div className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-full bg-amber-400" />
            Active Coherent Wave Emitters (E1..E{causal.probes.length})
          </div>
          <div className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-full border border-dashed border-amber-400" />
            Prefrontal Counterfactual Mental Rollouts (Ghost Probes)
          </div>
          <div className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-full border-2 border-emerald-400" />
            Constructive Focal Cavity Target (★)
          </div>
          <div className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-full border-2 border-rose-400" />
            Destructive Anti-Node Shield Target (Ø)
          </div>
        </div>
      </div>
    </div>
  );
}

// ======================================================
// Sub-Visualizer 4: HP Protein Folding & 3-SAT Matrix
// ======================================================
function CombinatorialVisualizer({ lattice }: { lattice: NonNullable<SolverRunState['lattice']> }) {
  // 3-SAT Visualization
  if (lattice.totalClauses !== undefined && lattice.satAssignment) {
    const sat = lattice.clausesSatisfied ?? 0;
    const total = lattice.totalClauses;
    return (
      <div className="rounded-xl border border-slate-800/90 bg-[#060b16] p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Zap className="h-4 w-4 text-rose-400" />
            <span className="font-mono-tech text-xs font-semibold text-slate-100">
              Spiking 3-SAT Constraint Satisfaction State
            </span>
          </div>
          <span className="font-mono-tech text-sm font-bold text-emerald-300">
            {sat} / {total} Clauses Satisfied
          </span>
        </div>

        {/* Variable Polarity Spiking Cells */}
        <div>
          <div className="mb-1.5 font-mono-tech text-[10px] text-slate-400">
            BOOLEAN VARIABLE CORTICAL COLUMNS (x₁ .. x₁₀)
          </div>
          <div className="grid grid-cols-5 gap-2 sm:grid-cols-10">
            {lattice.satAssignment.map((val, i) => (
              <div
                key={i}
                className={`rounded-lg border py-2 text-center font-mono-tech text-xs font-bold transition ${
                  val
                    ? 'border-sky-400/60 bg-sky-500/20 text-sky-200'
                    : 'border-violet-400/40 bg-violet-500/15 text-violet-200'
                }`}
              >
                <div className="text-[9px] text-slate-400">x{i + 1}</div>
                {val ? '1' : '0'}
              </div>
            ))}
          </div>
        </div>

        {/* Clause Satisfaction Progress Bar */}
        <div>
          <div className="mb-1 flex justify-between font-mono-tech text-[10px] text-slate-400">
            <span>Conflict Energy Collapse (NE Temp T={lattice.temperature.toFixed(2)})</span>
            <span>{total - sat} Conflicts Remaining</span>
          </div>
          <div className="h-3 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-rose-500 via-amber-400 to-emerald-400 transition-all"
              style={{ width: `${(sat / Math.max(1, total)) * 100}%` }}
            />
          </div>
        </div>
      </div>
    );
  }

  // 2D HP Protein Lattice Folding SVG
  const coords = lattice.coords;
  const xs = coords.map((c) => c.x);
  const ys = coords.map((c) => c.y);
  const minX = Math.min(...xs) - 1;
  const maxX = Math.max(...xs) + 1;
  const minY = Math.min(...ys) - 1;
  const maxY = Math.max(...ys) + 1;
  const span = Math.max(maxX - minX, maxY - minY, 4);

  const project = (x: number, y: number) => ({
    px: 45 + ((x - minX) / span) * 290,
    py: 22 + ((y - minY) / span) * 195,
  });

  return (
    <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-800/90 bg-[#060b16] p-3.5 md:grid-cols-12 items-center">
      <div className="md:col-span-8">
        <svg viewBox="0 0 380 240" className="h-[235px] w-full">
          {/* Hydrophobic-Hydrophobic (H-H) non-bonded stabilizing contacts */}
          {lattice.contacts.map(([i, j], idx) => {
            const p1 = project(coords[i].x, coords[i].y);
            const p2 = project(coords[j].x, coords[j].y);
            return (
              <line
                key={idx}
                x1={p1.px}
                y1={p1.py}
                x2={p2.px}
                y2={p2.py}
                stroke="#fbbf24"
                strokeWidth="2.5"
                strokeDasharray="4 3"
              />
            );
          })}

          {/* Polymer backbone */}
          <polyline
            fill="none"
            stroke="#94a3b8"
            strokeWidth="2.4"
            points={coords
              .map((c) => {
                const p = project(c.x, c.y);
                return `${p.px.toFixed(1)},${p.py.toFixed(1)}`;
              })
              .join(' ')}
          />

          {/* Residue beads */}
          {coords.map((c, idx) => {
            const p = project(c.x, c.y);
            const isH = lattice.sequence[idx] === 'H';
            return (
              <g key={idx}>
                <circle
                  cx={p.px}
                  cy={p.py}
                  r={isH ? 9.5 : 7.5}
                  fill={isH ? '#fb7185' : '#38bdf8'}
                  stroke="#05080f"
                  strokeWidth="1.5"
                />
                <text
                  x={p.px}
                  y={p.py + 3}
                  textAnchor="middle"
                  fill="#05080f"
                  fontSize="8.5"
                  fontWeight="700"
                  fontFamily="JetBrains Mono"
                >
                  {lattice.sequence[idx]}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="space-y-3 md:col-span-4 font-mono-tech text-xs">
        <div>
          <div className="text-[10px] text-slate-400">FOLDED ENERGY</div>
          <div className="text-2xl font-bold text-rose-300">
            E = {lattice.energy}{' '}
            <span className="text-xs font-normal text-slate-400">/ opt {lattice.optimalEnergy}</span>
          </div>
        </div>
        <div className="rounded-lg border border-amber-400/25 bg-amber-500/10 p-2.5 text-[11px] text-amber-200">
          <Sparkles className="mb-1 h-3.5 w-3.5 text-amber-400" />
          {lattice.contacts.length} Stabilizing H–H Core Contacts · LC Explore Temp T ={' '}
          {lattice.temperature.toFixed(2)}
        </div>
        <div className="text-[10px] text-slate-400 space-y-1">
          <div>● Rose (H): Hydrophobic core residue</div>
          <div>● Cyan (P): Polar solvent-facing residue</div>
          <div>--- Gold: Non-bonded H–H energy contact</div>
        </div>
      </div>
    </div>
  );
}
