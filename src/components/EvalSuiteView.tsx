import { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Award,
  BarChart3,
  Check,
  Copy,
  Download,
  Play,
  RefreshCw,
  ShieldAlert,
  Zap,
} from 'lucide-react';
import {
  buildEvalProfiles,
  evaluateSingleTask,
  generateEvalMarkdownReport,
  summarizeProfileEvaluation,
} from '../engine/evalHarness';
import type {
  EvalProfileSummary,
  NeurochemistryState,
  ProblemDomainId,
} from '../engine/types';
import { DOMAIN_META, WORLD_PROBLEMS } from '../engine/worldProblems';

interface EvalSuiteViewProps {
  currentLabNeuro: NeurochemistryState;
  onJumpToWorldProblem: (problemId: string, neuro?: NeurochemistryState) => void;
}

export function EvalSuiteView({
  currentLabNeuro,
  onJumpToWorldProblem,
}: EvalSuiteViewProps) {
  const allProfiles = useMemo(() => buildEvalProfiles(currentLabNeuro), [currentLabNeuro]);

  const [selectedProfileIds, setSelectedProfileIds] = useState<string[]>([
    'balanced-mind',
    'feedforward-only',
    'dopamine-depleted',
    'hyper-excitatory',
    'metabolic-fatigue',
    'custom-lab',
  ]);
  const [summaries, setSummaries] = useState<EvalProfileSummary[]>([]);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [progressPct, setProgressPct] = useState(0);
  const [activeLedgerProfileId, setActiveLedgerProfileId] = useState<string>('balanced-mind');
  const [domainFilter, setDomainFilter] = useState<ProblemDomainId | 'all'>('all');
  const [copiedMd, setCopiedMd] = useState(false);

  const runBenchmarks = async (profileIdsToRun: string[]) => {
    const profiles = allProfiles.filter((p) => profileIdsToRun.includes(p.id));
    if (profiles.length === 0) return;

    setIsEvaluating(true);
    setProgressPct(4);
    const totalJobs = profiles.length * WORLD_PROBLEMS.length;
    let completed = 0;
    const nextSummaries: EvalProfileSummary[] = [];

    for (const profile of profiles) {
      const results = [];
      for (const problem of WORLD_PROBLEMS) {
        results.push(evaluateSingleTask(profile, problem));
        completed++;
        setProgressPct(Math.round((completed / totalJobs) * 100));
        // Yield briefly to keep UI animations crisp during suite execution
        if (completed % 6 === 0) {
          await new Promise((r) => setTimeout(r, 12));
        }
      }
      nextSummaries.push(summarizeProfileEvaluation(profile, results));
    }

    setSummaries(nextSummaries);
    if (!nextSummaries.some((s) => s.profile.id === activeLedgerProfileId) && nextSummaries[0]) {
      setActiveLedgerProfileId(nextSummaries[0].profile.id);
    }
    setIsEvaluating(false);
  };

  // Run initial baseline benchmark once on mount so real eval metrics populate immediately
  useEffect(() => {
    if (summaries.length === 0 && !isEvaluating) {
      void runBenchmarks(selectedProfileIds);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggleProfile = (id: string) => {
    setSelectedProfileIds((prev) =>
      prev.includes(id) ? (prev.length > 1 ? prev.filter((x) => x !== id) : prev) : [...prev, id],
    );
  };

  const leader = useMemo(() => {
    if (summaries.length === 0) return null;
    return [...summaries].sort((a, b) => b.overallScore - a.overallScore)[0];
  }, [summaries]);

  const activeLedgerSummary =
    summaries.find((s) => s.profile.id === activeLedgerProfileId) ?? summaries[0];

  const filteredLedgerTasks = useMemo(() => {
    if (!activeLedgerSummary) return [];
    return activeLedgerSummary.results.filter(
      (r) => domainFilter === 'all' || r.domain === domainFilter,
    );
  }, [activeLedgerSummary, domainFilter]);

  const handleDownload = (format: 'md' | 'json') => {
    if (summaries.length === 0) return;
    const content =
      format === 'md'
        ? generateEvalMarkdownReport(summaries)
        : JSON.stringify(summaries, null, 2);
    const blob = new Blob([content], {
      type: format === 'md' ? 'text/markdown' : 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `between-atoms-eval-report.${format}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyMarkdown = async () => {
    if (summaries.length === 0) return;
    try {
      await navigator.clipboard.writeText(generateEvalMarkdownReport(summaries));
      setCopiedMd(true);
      setTimeout(() => setCopiedMd(false), 1800);
    } catch {
      // Clipboard fallback ignored cleanly
    }
  };

  return (
    <div className="space-y-4">
      {/* Header & Benchmark Suite Runner */}
      <div className="neuro-panel rounded-2xl p-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-3xl">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-sky-400" />
              <h2 className="font-display text-lg font-semibold text-white">
                Capstone Neuromorphic Research & Mathematics Eval Suite
              </h2>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-300">
              Evaluates the distributed machine mind across <strong className="text-sky-200">12 verifiable complex tasks</strong>{' '}
              (3-seed averages) spanning Symbolic Physics Law Discovery, Formal Mathematical Proofs, Causal Wave Field
              Modeling, and NP-Hard Biophysical Folding / 3-SAT — quantifying how Kurzweil’s top-down PRTM feedback,
              neuromodulators, and E/I criticality drive cognitive performance and neuromorphic energy efficiency.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => void runBenchmarks(selectedProfileIds)}
              disabled={isEvaluating}
              className="flex items-center gap-1.5 rounded-xl bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950 shadow-[0_0_24px_rgba(56,189,248,0.3)] transition hover:bg-sky-400 disabled:opacity-60 cursor-pointer"
            >
              {isEvaluating ? (
                <RefreshCw className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Play className="h-3.5 w-3.5" />
              )}
              {isEvaluating ? `Running Suite (${progressPct}%)` : 'Run Benchmark Suite'}
            </button>
            <button
              onClick={() => handleDownload('md')}
              disabled={summaries.length === 0}
              className="flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-200 hover:bg-slate-800 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              .MD
            </button>
            <button
              onClick={() => handleDownload('json')}
              disabled={summaries.length === 0}
              className="flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-200 hover:bg-slate-800 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              .JSON
            </button>
            <button
              onClick={() => void handleCopyMarkdown()}
              disabled={summaries.length === 0}
              className="flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-200 hover:bg-slate-800 cursor-pointer"
            >
              {copiedMd ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedMd ? 'Copied' : 'Copy'}
            </button>
          </div>
        </div>

        {/* Profile Selector Pills */}
        <div className="mt-3.5 flex flex-wrap items-center gap-2 border-t border-slate-800/80 pt-3">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            Profiles & Ablations:
          </span>
          {allProfiles.map((p) => {
            const active = selectedProfileIds.includes(p.id);
            return (
              <button
                key={p.id}
                onClick={() => toggleProfile(p.id)}
                className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition cursor-pointer ${
                  active
                    ? 'border-slate-500 bg-slate-800/90 text-white'
                    : 'border-slate-800 bg-slate-950/60 text-slate-500 hover:text-slate-300'
                }`}
              >
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: p.color }} />
                {p.shortName}
              </button>
            );
          })}
        </div>

        {isEvaluating && (
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full bg-gradient-to-r from-sky-400 to-emerald-400 transition-all duration-150"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        )}
      </div>

      {/* Top Executive KPI Cards */}
      {leader && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="neuro-panel rounded-2xl p-4">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Top Cognitive Score</span>
              <Award className="h-4 w-4 text-sky-400" />
            </div>
            <div className="mt-1 font-mono-tech text-2xl font-bold text-white">
              {leader.overallScore}
              <span className="text-sm font-normal text-slate-400"> / 100</span>
            </div>
            <div className="mt-0.5 text-[11px] text-sky-300">{leader.profile.shortName}</div>
          </div>

          <div className="neuro-panel rounded-2xl p-4">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Verified Pass Rate</span>
              <Check className="h-4 w-4 text-emerald-400" />
            </div>
            <div className="mt-1 font-mono-tech text-2xl font-bold text-emerald-300">
              {(leader.solveRate * 100).toFixed(0)}%
            </div>
            <div className="mt-0.5 text-[11px] text-slate-400">
              Mean accuracy {(leader.meanAccuracy * 100).toFixed(1)}% across 12 tasks
            </div>
          </div>

          <div className="neuro-panel rounded-2xl p-4">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Neuromorphic Energy Gain</span>
              <Zap className="h-4 w-4 text-lime-400" />
            </div>
            <div className="mt-1 font-mono-tech text-2xl font-bold text-lime-300">
              {leader.energyEfficiencyGainX.toFixed(0)}×
            </div>
            <div className="mt-0.5 text-[11px] text-slate-400">
              {leader.totalEnergyMicroJoules.toFixed(2)} µJ total (event-driven 22 pJ/syn)
            </div>
          </div>

          <div className="neuro-panel rounded-2xl p-4">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Criticality Optimum</span>
              <ShieldAlert className="h-4 w-4 text-amber-400" />
            </div>
            <div className="mt-1 font-mono-tech text-2xl font-bold text-amber-300">
              σ = {leader.meanSigma.toFixed(2)}
            </div>
            <div className="mt-0.5 text-[11px] text-slate-400">
              Avg convergence: {leader.meanConvergenceSteps.toFixed(1)} cortical cycles
            </div>
          </div>
        </div>
      )}

      {/* Charts Row: Multi-Profile Radar Chart + Ablation Comparison & Criticality Scatter */}
      {summaries.length > 0 && (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
          {/* Multi-Axis Capability Radar Chart */}
          <div className="neuro-panel rounded-2xl p-4 xl:col-span-5">
            <h3 className="font-display text-sm font-semibold text-slate-100">
              Multi-Domain Cognitive Capability Radar
            </h3>
            <p className="mt-0.5 text-[11px] text-slate-400">
              Comparing full neuromorphic architecture against neurochemical & Kurzweil feedback ablations.
            </p>
            <div className="mt-2 flex justify-center">
              <CognitiveRadarChart summaries={summaries} />
            </div>
            <div className="mt-2 flex flex-wrap justify-center gap-3 text-[10px]">
              {summaries.map((s) => (
                <span key={s.profile.id} className="flex items-center gap-1.5 text-slate-300">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: s.profile.color }}
                  />
                  {s.profile.shortName} ({s.overallScore})
                </span>
              ))}
            </div>
          </div>

          {/* Ablation Bar Matrix + Criticality vs Score Scatter */}
          <div className="space-y-4 xl:col-span-7">
            {/* Comparative Profile Bars */}
            <div className="neuro-panel rounded-2xl p-4">
              <h3 className="mb-3 font-display text-sm font-semibold text-slate-100">
                Architectural & Neurochemical Ablation Impact
              </h3>
              <div className="space-y-3">
                {[...summaries]
                  .sort((a, b) => b.overallScore - a.overallScore)
                  .map((s) => (
                    <div key={s.profile.id} className="space-y-1">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2">
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: s.profile.color }}
                          />
                          <span className="font-semibold text-slate-100">{s.profile.name}</span>
                        </div>
                        <div className="flex items-center gap-3 font-mono-tech text-[11px]">
                          <span className="text-slate-400">σ={s.meanSigma.toFixed(2)}</span>
                          <span className="text-emerald-300">
                            Pass {(s.solveRate * 100).toFixed(0)}%
                          </span>
                          <span className="font-bold text-white">{s.overallScore}/100</span>
                        </div>
                      </div>
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-800/90">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${s.overallScore}%`,
                            backgroundColor: s.profile.color,
                          }}
                        />
                      </div>
                      <div className="grid grid-cols-4 gap-2 pt-0.5 font-mono-tech text-[10px] text-slate-400">
                        <span>Physics: {s.domainScores['symbolic-physics']}</span>
                        <span>Proofs: {s.domainScores['math-proof']}</span>
                        <span>Causal: {s.domainScores['causal-world']}</span>
                        <span>CombOpt: {s.domainScores['combinatorial-opt']}</span>
                      </div>
                    </div>
                  ))}
              </div>
            </div>

            {/* Criticality (Sigma) vs Cognitive Score Empirical Plot */}
            <div className="neuro-panel rounded-2xl p-4">
              <div className="mb-2 flex items-center justify-between">
                <h3 className="font-display text-sm font-semibold text-slate-100">
                  Empirical Phase Curve: Branching Ratio (σ) vs. Research Score
                </h3>
                <span className="font-mono-tech text-[10px] text-emerald-300">
                  Peak Performance at σ ≈ 1.0
                </span>
              </div>
              <CriticalityScatterPlot summaries={summaries} />
            </div>
          </div>
        </div>
      )}

      {/* Per-Task Verifiable Evaluation Ledger */}
      {activeLedgerSummary && (
        <div className="neuro-panel rounded-2xl p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-sm font-semibold text-slate-100">
                Verifiable Per-Task Evaluation Ledger (12 Complex Benchmarks)
              </h3>
              <p className="text-[11px] text-slate-400">
                Inspect exact discovered formulas, formal proofs, wave coherence, and ground-state folds — or jump straight into the live Simulated World.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={activeLedgerSummary.profile.id}
                onChange={(e) => setActiveLedgerProfileId(e.target.value)}
                className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100"
              >
                {summaries.map((s) => (
                  <option key={s.profile.id} value={s.profile.id}>
                    {s.profile.name} ({s.overallScore}/100)
                  </option>
                ))}
              </select>

              <select
                value={domainFilter}
                onChange={(e) => setDomainFilter(e.target.value as ProblemDomainId | 'all')}
                className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100"
              >
                <option value="all">All 4 Domains</option>
                <option value="symbolic-physics">Symbolic Physics</option>
                <option value="math-proof">Formal Proofs</option>
                <option value="causal-world">Causal World</option>
                <option value="combinatorial-opt">Combinatorial Opt</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 font-mono-tech text-[10px] uppercase text-slate-400">
                  <th className="py-2 pr-3">Task / Domain</th>
                  <th className="py-2 px-2">Status</th>
                  <th className="py-2 px-2 text-right">Accuracy</th>
                  <th className="py-2 px-2 text-right">Cycles</th>
                  <th className="py-2 px-2 text-right">Energy</th>
                  <th className="py-2 px-3">Discovered Solution</th>
                  <th className="py-2 pl-2 text-right">World</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {filteredLedgerTasks.map((r) => {
                  const dMeta = DOMAIN_META[r.domain];
                  const statusCls =
                    r.status === 'PASS'
                      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                      : r.status === 'PARTIAL'
                        ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                        : 'bg-rose-500/15 text-rose-300 border-rose-500/30';
                  return (
                    <tr key={r.taskId} className="hover:bg-slate-900/50">
                      <td className="py-2.5 pr-3">
                        <div className="font-medium text-slate-100">{r.taskTitle}</div>
                        <div className="text-[10px]" style={{ color: dMeta.color }}>
                          {dMeta.shortName}
                        </div>
                      </td>
                      <td className="py-2.5 px-2">
                        <span
                          className={`rounded border px-1.5 py-0.5 font-mono-tech text-[10px] font-bold ${statusCls}`}
                        >
                          {r.status}
                        </span>
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono-tech text-slate-200">
                        {(r.accuracy * 100).toFixed(1)}%
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono-tech text-slate-400">
                        {r.convergenceSteps}/{r.maxSteps}
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono-tech text-lime-300">
                        {r.energyMicroJoules.toFixed(3)} µJ
                      </td>
                      <td className="py-2.5 px-3 font-mono-tech text-[11px] text-sky-200 max-w-[300px] truncate">
                        {r.discoveredOutput}
                      </td>
                      <td className="py-2.5 pl-2 text-right">
                        <button
                          onClick={() =>
                            onJumpToWorldProblem(r.taskId, activeLedgerSummary.profile.neuro)
                          }
                          className="inline-flex items-center gap-1 rounded-lg border border-sky-500/30 bg-sky-500/10 px-2 py-1 text-[11px] font-medium text-sky-200 hover:bg-sky-500/20 cursor-pointer"
                        >
                          Replay
                          <ArrowUpRight className="h-3 w-3" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

// ======================================================
// Custom Crisp SVG Radar Chart (6 Cognitive Dimensions)
// ======================================================
function CognitiveRadarChart({ summaries }: { summaries: EvalProfileSummary[] }) {
  const axes = [
    { key: 'physics', label: 'Physics ODEs', anchor: 'middle' as const },
    { key: 'proofs', label: 'Formal Proofs', anchor: 'start' as const },
    { key: 'causal', label: 'Causal World', anchor: 'start' as const },
    { key: 'opt', label: 'Comb. Opt', anchor: 'middle' as const },
    { key: 'crit', label: 'Criticality', anchor: 'end' as const },
    { key: 'eff', label: 'Efficiency', anchor: 'end' as const },
  ];
  const cx = 195;
  const cy = 152;
  const maxR = 96;

  const pt = (idx: number, val01: number) => {
    const angle = (Math.PI * 2 * idx) / axes.length - Math.PI / 2;
    const r = maxR * Math.max(0.06, Math.min(1.4, val01));
    return { x: cx + Math.cos(angle) * r, y: cy + Math.sin(angle) * r };
  };

  return (
    <svg viewBox="0 0 390 305" className="h-[275px] w-full max-w-[390px]">
      {/* Concentric web rings */}
      {[0.25, 0.5, 0.75, 1.0].map((ring) => (
        <polygon
          key={ring}
          fill="none"
          stroke="rgba(148,163,184,0.16)"
          points={axes
            .map((_, i) => {
              const p = pt(i, ring);
              return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
            })
            .join(' ')}
        />
      ))}

      {/* Axis spokes & well-spaced outer labels */}
      {axes.map((ax, i) => {
        const edge = pt(i, 1.0);
        const lbl = pt(i, i === 0 || i === 3 ? 1.18 : 1.14);
        return (
          <g key={ax.key}>
            <line x1={cx} y1={cy} x2={edge.x} y2={edge.y} stroke="rgba(148,163,184,0.18)" />
            <text
              x={lbl.x}
              y={lbl.y + (i === 0 ? -2 : i === 3 ? 8 : 3)}
              textAnchor={ax.anchor}
              fill="#cbd5e1"
              fontSize="10.5"
              fontFamily="Inter"
            >
              {ax.label}
            </text>
          </g>
        );
      })}

      {/* Profile Polygons */}
      {summaries.map((s) => {
        const vals = [
          s.domainScores['symbolic-physics'] / 100,
          s.domainScores['math-proof'] / 100,
          s.domainScores['causal-world'] / 100,
          s.domainScores['combinatorial-opt'] / 100,
          s.criticalityStability,
          Math.min(1, s.energyEfficiencyGainX / 220),
        ];
        const poly = vals
          .map((v, i) => {
            const p = pt(i, v);
            return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
          })
          .join(' ');
        return (
          <polygon
            key={s.profile.id}
            points={poly}
            fill={`${s.profile.color}22`}
            stroke={s.profile.color}
            strokeWidth="2"
          />
        );
      })}
    </svg>
  );
}

// ======================================================
// Custom SVG Scatter Plot: Branching Ratio σ vs Score
// ======================================================
function CriticalityScatterPlot({ summaries }: { summaries: EvalProfileSummary[] }) {
  const w = 560;
  const h = 195;
  const mapX = (sigma: number) => 42 + ((Math.max(0.45, Math.min(1.8, sigma)) - 0.45) / 1.35) * (w - 86);
  const mapY = (score: number) => h - 28 - (Math.max(0, Math.min(100, score)) / 100) * (h - 56);

  const optLeft = mapX(0.92);
  const optRight = mapX(1.08);

  // Greedy collision-avoidance placement checking both label boxes and scatter dot positions
  const allDots = summaries.map((s) => ({ cx: mapX(s.meanSigma), cy: mapY(s.overallScore) }));
  const placedLabels: { x: number; y: number; w: number; h: number }[] = [];
  const pointsWithLabels = [...summaries]
    .sort((a, b) => a.meanSigma - b.meanSigma)
    .map((s) => {
      const cx = mapX(s.meanSigma);
      const cy = mapY(s.overallScore);
      const text = `${s.profile.shortName} (${s.overallScore})`;
      const estW = text.length * 6.0 + 10;
      const estH = 14;

      const candidateOffsets = [
        { dx: 0, dy: -14, anchor: 'middle' as const },
        { dx: -14, dy: 4, anchor: 'end' as const },
        { dx: 14, dy: 4, anchor: 'start' as const },
        { dx: 0, dy: 22, anchor: 'middle' as const },
        { dx: 16, dy: -18, anchor: 'start' as const },
        { dx: -16, dy: -18, anchor: 'end' as const },
        { dx: 16, dy: 20, anchor: 'start' as const },
        { dx: -16, dy: 20, anchor: 'end' as const },
        { dx: 26, dy: -30, anchor: 'start' as const },
        { dx: -26, dy: -30, anchor: 'end' as const },
        { dx: 26, dy: 30, anchor: 'start' as const },
        { dx: -26, dy: 30, anchor: 'end' as const },
      ];

      let chosen = { lx: cx + 16, ly: cy + 20, anchor: 'start' as 'start' | 'middle' | 'end' };
      let placed = false;
      for (const off of candidateOffsets) {
        const lx = cx + off.dx;
        const ly = cy + off.dy;
        const left = off.anchor === 'start' ? lx : off.anchor === 'end' ? lx - estW : lx - estW / 2;
        const right = left + estW;
        if (left < 44 || right > w - 12 || ly < 14 || ly > h - 30) continue;

        const collidesLabel = placedLabels.some(
          (b) => !(right + 4 < b.x || left - 4 > b.x + b.w || ly - estH - 3 > b.y || ly + 3 < b.y - b.h),
        );
        const collidesDot = allDots.some(
          (d) => d.cx + 10 >= left && d.cx - 10 <= right && d.cy + 10 >= ly - estH && d.cy - 10 <= ly,
        );
        if (!collidesLabel && !collidesDot) {
          chosen = { lx, ly, anchor: off.anchor };
          placedLabels.push({ x: left, y: ly, w: estW, h: estH });
          placed = true;
          break;
        }
      }
      if (!placed) {
        const fallbackLeft = chosen.lx;
        placedLabels.push({ x: fallbackLeft, y: chosen.ly, w: estW, h: estH });
      }

      return { s, cx, cy, text, ...chosen };
    });

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-[195px] w-full">
      {/* Optimal Criticality Window Band */}
      <rect
        x={optLeft}
        y="12"
        width={optRight - optLeft}
        height={h - 40}
        fill="rgba(52, 211, 153, 0.12)"
        stroke="rgba(52, 211, 153, 0.35)"
        strokeDasharray="3 3"
      />
      <text
        x={(optLeft + optRight) / 2}
        y={h - 36}
        textAnchor="middle"
        fill="#34d399"
        fontSize="8.5"
        fontFamily="JetBrains Mono"
      >
        σ ≈ 1.0
      </text>

      {/* Axes */}
      <line x1="42" y1={h - 28} x2={w - 16} y2={h - 28} stroke="#475569" />
      <line x1="42" y1="12" x2="42" y2={h - 28} stroke="#475569" />
      {[0.6, 0.8, 1.0, 1.2, 1.4, 1.6, 1.8].map((sig) => (
        <text
          key={sig}
          x={mapX(sig)}
          y={h - 10}
          textAnchor="middle"
          fill="#94a3b8"
          fontSize="9"
          fontFamily="JetBrains Mono"
        >
          σ={sig.toFixed(1)}
        </text>
      ))}
      <text x="14" y="26" fill="#94a3b8" fontSize="9" fontFamily="JetBrains Mono">
        100
      </text>
      <text x="18" y={(h - 28 + 20) / 2} fill="#94a3b8" fontSize="9" fontFamily="JetBrains Mono">
        50
      </text>
      <text x="22" y={h - 28} fill="#94a3b8" fontSize="9" fontFamily="JetBrains Mono">
        0
      </text>

      {/* Profile points + collision-free leader labels */}
      {pointsWithLabels.map(({ s, cx, cy, text, lx, ly, anchor }) => (
        <g key={s.profile.id}>
          <line
            x1={cx}
            y1={cy}
            x2={lx}
            y2={ly - 3}
            stroke={s.profile.color}
            strokeOpacity="0.45"
            strokeWidth="1"
          />
          <circle cx={cx} cy={cy} r="5.5" fill={s.profile.color} stroke="#05080f" strokeWidth="1.5" />
          <text
            x={lx}
            y={ly}
            textAnchor={anchor}
            fill={s.profile.color}
            fontSize="9.5"
            fontWeight="600"
            fontFamily="JetBrains Mono"
          >
            {text}
          </text>
        </g>
      ))}
    </svg>
  );
}
