import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  BookOpen,
  Cpu,
  Database,
  Layers,
  Scissors,
  Sparkles,
} from 'lucide-react';
import { TIER_METADATA } from '../engine/prtmEngine';
import type { CorticalTier, MindState, NeurochemistryState } from '../engine/types';

interface PrtmStudioViewProps {
  mind: MindState;
  onSelectColumn: (id: string) => void;
  onUpdateNeuro: (patch: Partial<NeurochemistryState>) => void;
}

export function PrtmStudioView({ mind, onSelectColumn, onUpdateNeuro }: PrtmStudioViewProps) {
  const { neuro, columns, chunks, telemetry } = mind;
  const tiers: CorticalTier[] = [5, 4, 3, 2, 1, 0];
  const selected = columns.find((c) => c.id === mind.selectedColumnId && !c.isSubcortical) ?? columns[18];

  const isFeedbackLesioned = neuro.topDownFeedbackGain < 0.08;
  const isLateralLesioned = neuro.lateralInhibitionGain < 0.1;

  return (
    <div className="space-y-4">
      {/* Header Banner: Kurzweil PRTM Formalism + Architectural Lesion Controls */}
      <div className="neuro-panel grid grid-cols-1 gap-4 rounded-2xl p-4 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <div className="flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-amber-400" />
            <h2 className="font-display text-base font-semibold text-slate-100">
              Ray Kurzweil’s Pattern Recognition Theory of Mind (PRTM)
            </h2>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
            In <em>How to Create a Mind</em>, the neocortex is modeled as ~300 million uniform hierarchical pattern recognizers
            arranged in laminar cortical columns. Recognition is strictly <strong className="text-sky-300">bidirectional</strong>:
            lower tiers transmit bottom-up sensory evidence via <span className="font-mono-tech text-sky-300">L4 → L2/3</span>,
            while higher conceptual tiers continuously broadcast <strong className="text-amber-300">top-down expectations</strong> via{' '}
            <span className="font-mono-tech text-amber-300">L6 → L1 apical tufts</span>. When expectations meet evidence at{' '}
            <span className="font-mono-tech text-emerald-300">L5 BAC pyramids</span>, invariant conceptual recognition ignites.
          </p>
        </div>

        {/* Live Architectural Ablation / Lesion Console */}
        <div className="flex flex-col justify-between gap-2.5 rounded-xl border border-slate-800/90 bg-slate-950/70 p-3 lg:col-span-5">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-200">
              <Scissors className="h-3.5 w-3.5 text-rose-400" />
              Live Architectural Lesion Controls
            </span>
            <span className="font-mono-tech text-[11px] text-rose-300">
              Free Energy F = {telemetry.freeEnergy.toFixed(2)}
            </span>
          </div>

          <div className="space-y-2">
            <div>
              <div className="flex justify-between text-[11px]">
                <span className="text-amber-200">Top-Down L1/L6 Feedback Gain</span>
                <span className="font-mono-tech text-amber-300">
                  {(neuro.topDownFeedbackGain * 100).toFixed(0)}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={neuro.topDownFeedbackGain}
                onChange={(e) => onUpdateNeuro({ topDownFeedbackGain: parseFloat(e.target.value) })}
                className="neuro-slider w-full text-amber-400"
              />
            </div>

            <div>
              <div className="flex justify-between text-[11px]">
                <span className="text-violet-200">Lateral GABA Competition (WTA)</span>
                <span className="font-mono-tech text-violet-300">
                  {(neuro.lateralInhibitionGain * 100).toFixed(0)}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={neuro.lateralInhibitionGain}
                onChange={(e) => onUpdateNeuro({ lateralInhibitionGain: parseFloat(e.target.value) })}
                className="neuro-slider w-full text-violet-400"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            <button
              onClick={() =>
                onUpdateNeuro({ topDownFeedbackGain: isFeedbackLesioned ? 0.82 : 0.0 })
              }
              className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition cursor-pointer ${
                isFeedbackLesioned
                  ? 'border-rose-500/50 bg-rose-500/20 text-rose-200'
                  : 'border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800'
              }`}
            >
              {isFeedbackLesioned ? 'Restore Top-Down Fibers' : 'Lesion Top-Down Feedback'}
            </button>
            <button
              onClick={() =>
                onUpdateNeuro({ lateralInhibitionGain: isLateralLesioned ? 0.72 : 0.0 })
              }
              className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition cursor-pointer ${
                isLateralLesioned
                  ? 'border-rose-500/50 bg-rose-500/20 text-rose-200'
                  : 'border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800'
              }`}
            >
              {isLateralLesioned ? 'Restore GABA WTA' : 'Knockout Lateral Inhibition'}
            </button>
            <button
              onClick={() =>
                onUpdateNeuro({ hippocampalConsolidation: !neuro.hippocampalConsolidation })
              }
              className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition cursor-pointer ${
                neuro.hippocampalConsolidation
                  ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200'
                  : 'border-slate-700 bg-slate-900 text-slate-400'
              }`}
            >
              Hippocampal Replay: {neuro.hippocampalConsolidation ? 'ON' : 'OFF'}
            </button>
          </div>
        </div>
      </div>

      {/* Main Split: 6-Tier Bidirectional Cascade + Recognizer Anatomy & Chunk Consolidation */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        {/* 6-Tier Live PRTM Stack */}
        <div className="neuro-panel space-y-2.5 rounded-2xl p-4 xl:col-span-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-sky-400" />
              <h3 className="font-display text-sm font-semibold text-slate-100">
                Live 6-Tier Bidirectional Pattern Recognition Cascade
              </h3>
            </div>
            <div className="flex items-center gap-3 font-mono-tech text-[10px] text-slate-400">
              <span className="flex items-center gap-1 text-sky-300">
                <ArrowUp className="h-3 w-3" /> Bottom-Up Evidence
              </span>
              <span className="flex items-center gap-1 text-amber-300">
                <ArrowDown className="h-3 w-3" /> Top-Down Expectation
              </span>
            </div>
          </div>

          {isFeedbackLesioned && (
            <div className="flex items-center gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
              <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400" />
              Top-down cortico-cortical feedback is severed (Gain = 0%). Columns operate purely feedforward — prediction error rises and ambiguous mathematical/physical motifs fail to disambiguate.
            </div>
          )}

          <div className="space-y-2.5">
            {tiers.map((tier) => {
              const meta = TIER_METADATA[tier];
              const tierCols = columns.filter((c) => !c.isSubcortical && c.tier === tier);
              const avgMatch = tierCols.reduce((a, c) => a + c.activation, 0) / Math.max(1, tierCols.length);
              const avgErr =
                tierCols.reduce((a, c) => a + Math.abs(c.predictionError), 0) / Math.max(1, tierCols.length);

              return (
                <div
                  key={tier}
                  className="rounded-xl border border-slate-800/85 bg-slate-950/60 p-3"
                >
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className="rounded px-1.5 py-0.5 font-mono-tech text-[10px] font-bold"
                        style={{ backgroundColor: `${meta.color}24`, color: meta.color }}
                      >
                        TIER {tier}
                      </span>
                      <span className="text-xs font-semibold text-slate-100">{meta.kurzweilLabel}</span>
                      <span className="hidden sm:inline text-[11px] text-slate-500">· {meta.anatomy}</span>
                    </div>
                    <div className="flex items-center gap-3 font-mono-tech text-[10px]">
                      <span className="text-sky-300">Match {(avgMatch * 100).toFixed(0)}%</span>
                      <span className={avgErr > 0.35 ? 'text-rose-300' : 'text-emerald-300'}>
                        |ε| {avgErr.toFixed(2)}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
                    {tierCols.map((col) => {
                      const isSel = col.id === selected.id;
                      return (
                        <button
                          key={col.id}
                          onClick={() => onSelectColumn(col.id)}
                          className={`rounded-lg border p-2 text-left transition cursor-pointer ${
                            isSel
                              ? 'border-sky-400/70 bg-sky-500/15 shadow-[0_0_16px_rgba(56,189,248,0.18)]'
                              : 'border-slate-800/90 bg-slate-900/65 hover:border-slate-600'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-mono-tech text-[10px] font-bold text-slate-100">
                              {col.shortLabel}
                            </span>
                            <span
                              className={`h-2 w-2 rounded-full ${
                                col.spiked ? 'bg-white shadow-[0_0_8px_#fff]' : 'bg-slate-600'
                              }`}
                            />
                          </div>
                          <div className="mt-1 truncate text-[10px] text-slate-400">{col.name}</div>
                          {/* Dual BU / TD bars */}
                          <div className="mt-1.5 space-y-1">
                            <div className="h-1 w-full overflow-hidden rounded-full bg-slate-800">
                              <div
                                className="h-full bg-sky-400 transition-all"
                                style={{ width: `${Math.round(col.bottomUpInput * 100)}%` }}
                              />
                            </div>
                            <div className="h-1 w-full overflow-hidden rounded-full bg-slate-800">
                              <div
                                className="h-full bg-amber-400 transition-all"
                                style={{ width: `${Math.round(col.topDownExpectation * 100)}%` }}
                              />
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Side: Single PRTM Recognizer Formal Anatomy + Hippocampal Chunk Consolidation */}
        <div className="space-y-4 xl:col-span-4">
          {/* Kurzweil Recognizer Micro-Anatomy */}
          <div className="neuro-panel rounded-2xl p-4">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Cpu className="h-4 w-4 text-sky-400" />
                <h3 className="font-display text-sm font-semibold text-slate-100">
                  Pattern Recognizer Unit: {selected.shortLabel}
                </h3>
              </div>
              <span className="font-mono-tech text-[10px] text-amber-300">Tier {selected.tier}</span>
            </div>

            <div className="space-y-2.5 rounded-xl border border-slate-800/80 bg-slate-950/70 p-3 text-xs">
              <div>
                <div className="text-[10px] uppercase tracking-wider text-slate-500">1. Dendritic Input Array (L4)</div>
                <div className="mt-0.5 flex justify-between font-mono-tech">
                  <span className="text-slate-300">Bottom-Up Evidence Signal</span>
                  <span className="text-sky-300">{(selected.bottomUpInput * 100).toFixed(1)}%</span>
                </div>
              </div>
              <div className="h-px bg-slate-800" />
              <div>
                <div className="text-[10px] uppercase tracking-wider text-slate-500">
                  2. Size & Transform Invariance (Kurzweil Parameter)
                </div>
                <div className="mt-0.5 flex justify-between font-mono-tech">
                  <span className="text-slate-300">Scale / Abstraction Invariance</span>
                  <span className="text-indigo-300">σ_inv = {selected.invarianceScale.toFixed(2)}</span>
                </div>
              </div>
              <div className="h-px bg-slate-800" />
              <div>
                <div className="text-[10px] uppercase tracking-wider text-slate-500">
                  3. Top-Down Expectation Bias (L1 Apical Tuft)
                </div>
                <div className="mt-0.5 flex justify-between font-mono-tech">
                  <span className="text-slate-300">Contextual Threshold Lowering</span>
                  <span className="text-amber-300">
                    -{(selected.topDownExpectation * neuro.topDownFeedbackGain * 28).toFixed(1)}%
                  </span>
                </div>
              </div>
              <div className="h-px bg-slate-800" />
              <div>
                <div className="text-[10px] uppercase tracking-wider text-slate-500">
                  4. Larkum L5 BAC Coincidence & Output Broadcast
                </div>
                <div className="mt-0.5 flex justify-between font-mono-tech">
                  <span className="text-slate-300">Match P(pattern) / Threshold</span>
                  <span className="text-emerald-300">
                    {(selected.activation * 100).toFixed(0)}% / {(selected.threshold * 100).toFixed(0)}%
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Hippocampal Episodic Replay & Conceptual Chunk Consolidation */}
          <div className="neuro-panel rounded-2xl p-4">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Database className="h-4 w-4 text-emerald-400" />
                <h3 className="font-display text-sm font-semibold text-slate-100">
                  Hippocampal Chunk Consolidation
                </h3>
              </div>
              <span className="rounded bg-emerald-500/15 px-2 py-0.5 font-mono-tech text-[10px] text-emerald-300">
                {chunks.length} Chunks
              </span>
            </div>
            <p className="mb-3 text-[11px] leading-relaxed text-slate-400">
              When the distributed mind verifies a multi-step proof or physical law in the Simulated World, sharp-wave
              ripples compress the winning sequence into a reusable high-tier PRTM recognizer.
            </p>

            <div className="max-h-[300px] space-y-2 overflow-y-auto pr-1">
              {chunks.map((chk) => (
                <div
                  key={chk.id}
                  className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1 text-xs font-semibold text-emerald-200">
                      <Sparkles className="h-3 w-3 text-emerald-400" />
                      {chk.label}
                    </span>
                    <span className="font-mono-tech text-[10px] text-amber-300">
                      {chk.compressionRatio.toFixed(1)}×
                    </span>
                  </div>
                  <div className="mt-1 flex items-center justify-between font-mono-tech text-[10px] text-slate-400">
                    <span>{chk.domain} · Tier {chk.tier}</span>
                    <span>Conf {(chk.confidence * 100).toFixed(0)}%</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
