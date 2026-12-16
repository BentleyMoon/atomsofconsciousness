import { useMemo } from 'react';
import {
  Activity,
  BatteryCharging,
  BrainCircuit,
  Flame,
  Gauge,
  ShieldCheck,
  Sliders,
} from 'lucide-react';
import {
  computeThreeFactorStdp,
  deriveCognitiveDynamics,
  NEURO_PRESETS,
  nmdaMgBlockFactor,
} from '../engine/neurochemistry';
import type { MindState, NeurochemistryState } from '../engine/types';

interface NeurochemistryViewProps {
  mind: MindState;
  onUpdateNeuro: (patch: Partial<NeurochemistryState>) => void;
  onApplyPreset: (presetState: Partial<NeurochemistryState>) => void;
}

interface SliderSpec {
  key: keyof Pick<
    NeurochemistryState,
    | 'glutamate'
    | 'gaba'
    | 'dopamine'
    | 'acetylcholine'
    | 'norepinephrine'
    | 'serotonin'
    | 'mgBlock'
    | 'atpBudget'
  >;
  label: string;
  nucleus: string;
  effect: string;
  color: string;
}

const NEURO_SLIDERS: SliderSpec[] = [
  {
    key: 'glutamate',
    label: 'Glutamate (AMPA / NMDA)',
    nucleus: 'Cortical Pyramidal Projections',
    effect: 'Primary fast excitation & NMDA Ca²⁺ coincidence plasticity',
    color: '#38bdf8',
  },
  {
    key: 'gaba',
    label: 'GABA (GABA_A / GABA_B)',
    nucleus: 'Parvalbumin & Somatostatin Interneurons',
    effect: 'E/I homeostasis, gamma rhythm pacing & sparsity pruning',
    color: '#a78bfa',
  },
  {
    key: 'dopamine',
    label: 'Dopamine (DA · D1/D2)',
    nucleus: 'Ventral Tegmental Area (VTA) / SNc',
    effect: 'Three-factor STDP credit assignment & Basal Ganglia gating',
    color: '#fbbf24',
  },
  {
    key: 'acetylcholine',
    label: 'Acetylcholine (ACh)',
    nucleus: 'Basal Forebrain · Nucleus Basalis',
    effect: 'L4 sensory signal-to-noise precision vs. internal drift',
    color: '#34d399',
  },
  {
    key: 'norepinephrine',
    label: 'Norepinephrine (NE)',
    nucleus: 'Locus Coeruleus (Dorsal Pons)',
    effect: 'Adaptive gain, exploration temperature & local-minima escape',
    color: '#fb7185',
  },
  {
    key: 'serotonin',
    label: 'Serotonin (5-HT)',
    nucleus: 'Dorsal Raphe Nuclei',
    effect: 'Temporal discounting horizon, multi-step proof patience',
    color: '#2dd4bf',
  },
  {
    key: 'mgBlock',
    label: 'Extracellular Mg²⁺ NMDA Gate',
    nucleus: 'Synaptic Cleft Ion Milieu',
    effect: 'Voltage-dependent coincidence gate B(V) blocking unaligned Ca²⁺',
    color: '#60a5fa',
  },
  {
    key: 'atpBudget',
    label: 'Astrocytic ATP / Lactate Pool',
    nucleus: 'Perisynaptic Glial Metabolism',
    effect: 'Metabolic spiking throttle & glutamate EAAT2 clearance capacity',
    color: '#a3e635',
  },
];

export function NeurochemistryView({
  mind,
  onUpdateNeuro,
  onApplyPreset,
}: NeurochemistryViewProps) {
  const { neuro, telemetry } = mind;
  const dyn = useMemo(() => deriveCognitiveDynamics(neuro), [neuro]);

  const trackedCol =
    mind.columns.find((c) => c.id === mind.selectedColumnId) ?? mind.columns[0];
  const nmdaOpenProb = nmdaMgBlockFactor(trackedCol.vm, neuro.mgBlock);

  // Build Three-Factor STDP SVG polyline across dt in [-60ms, +60ms]
  const stdpPath = useMemo(() => {
    const pts: string[] = [];
    const w = 320;
    const h = 140;
    for (let i = 0; i <= 60; i++) {
      const dt = -60 + i * 2;
      if (dt === 0) continue;
      const dw = computeThreeFactorStdp(dt, neuro.dopamine, telemetry.dopamineRpe, neuro.acetylcholine);
      const x = ((dt + 60) / 120) * w;
      const y = h * 0.5 - Math.max(-0.18, Math.min(0.18, dw)) * (h * 2.5);
      pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
    }
    return pts.join(' ');
  }, [neuro.dopamine, telemetry.dopamineRpe, neuro.acetylcholine]);

  // Build Membrane Potential SVG polyline
  const vmTracePath = useMemo(() => {
    const trace = telemetry.membraneTrace;
    if (trace.length < 2) return '';
    return trace
      .map((s, i) => {
        const x = (i / (trace.length - 1)) * 340;
        const norm = (s.vm - -85) / (35 - -85);
        const y = 115 - Math.max(0, Math.min(1, norm)) * 102;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  }, [telemetry.membraneTrace]);

  const caTracePath = useMemo(() => {
    const trace = telemetry.membraneTrace;
    if (trace.length < 2) return '';
    return trace
      .map((s, i) => {
        const x = (i / (trace.length - 1)) * 340;
        const y = 115 - Math.max(0, Math.min(1, s.ca2)) * 96;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  }, [telemetry.membraneTrace]);

  // Animated synaptic vesicles positions derived cleanly from tick
  const vesiclePhase = (telemetry.tick % 20) / 20;

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
      {/* Left Control Deck: Presets + Biophysical Sliders */}
      <div className="space-y-4 xl:col-span-5">
        {/* Physiological Presets */}
        <div className="neuro-panel rounded-2xl p-4">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Flame className="h-4 w-4 text-amber-400" />
              <h2 className="font-display text-sm font-semibold text-slate-100">
                Neurophysiological State Presets
              </h2>
            </div>
            <label className="flex items-center gap-1.5 text-[11px] text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={neuro.homeostasisEnabled}
                onChange={(e) => onUpdateNeuro({ homeostasisEnabled: e.target.checked })}
                className="accent-sky-400"
              />
              E/I Homeostasis
            </label>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {NEURO_PRESETS.map((preset) => (
              <button
                key={preset.id}
                onClick={() => onApplyPreset(preset.state)}
                className="group rounded-xl border border-slate-800/90 bg-slate-950/65 p-2.5 text-left transition hover:border-slate-600 hover:bg-slate-900/90 cursor-pointer"
              >
                <div className="flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: preset.color, boxShadow: `0 0 8px ${preset.color}` }}
                  />
                  <span className="text-xs font-semibold text-slate-100 group-hover:text-white">
                    {preset.name}
                  </span>
                </div>
                <div className="mt-0.5 text-[10px] font-medium text-slate-400">{preset.subtitle}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Precision Neurochemical Sliders */}
        <div className="neuro-panel rounded-2xl p-4">
          <div className="mb-3 flex items-center gap-2">
            <Sliders className="h-4 w-4 text-sky-400" />
            <h2 className="font-display text-sm font-semibold text-slate-100">
              Synaptic Neurochemistry & Neuromodulators
            </h2>
          </div>

          <div className="space-y-3.5">
            {NEURO_SLIDERS.map((s) => {
              const val = neuro[s.key];
              return (
                <div key={s.key} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <div>
                      <span className="font-semibold text-slate-100">{s.label}</span>
                      <span className="ml-2 text-[10px] text-slate-500">{s.nucleus}</span>
                    </div>
                    <span className="font-mono-tech font-semibold" style={{ color: s.color }}>
                      {(val * 100).toFixed(0)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.05}
                    max={1.0}
                    step={0.01}
                    value={val}
                    onChange={(e) =>
                      onUpdateNeuro({
                        [s.key]: parseFloat(e.target.value),
                        homeostasisEnabled: s.key === 'gaba' || s.key === 'glutamate' ? false : neuro.homeostasisEnabled,
                      })
                    }
                    className="neuro-slider w-full"
                    style={{ color: s.color }}
                  />
                  <p className="text-[10px] text-slate-400">{s.effect}</p>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Right Scientific Instruments */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:col-span-7">
        {/* Instrument 1: Animated Tripartite Synapse Visualizer */}
        <div className="neuro-panel flex flex-col justify-between rounded-2xl p-4 lg:col-span-2">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BrainCircuit className="h-4 w-4 text-sky-400" />
              <h3 className="font-display text-sm font-semibold text-slate-100">
                Tripartite Cortical Synapse · Ion Channels & Astrocytic Clearance
              </h3>
            </div>
            <div className="flex items-center gap-2 font-mono-tech text-[11px]">
              <span className="rounded bg-sky-500/15 px-2 py-0.5 text-sky-300">
                NMDA Open B(V): {(nmdaOpenProb * 100).toFixed(0)}%
              </span>
              <span className="rounded bg-lime-500/15 px-2 py-0.5 text-lime-300">
                EAAT2 Clearance: {(neuro.atpBudget * 100).toFixed(0)}%
              </span>
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-slate-800/90 bg-[#060b16] p-2">
            <svg viewBox="0 0 700 220" className="h-[205px] w-full">
              <defs>
                <radialGradient id="preGrad" cx="50%" cy="20%" r="75%">
                  <stop offset="0%" stopColor="#1e3a5f" stopOpacity="0.9" />
                  <stop offset="100%" stopColor="#0c162b" stopOpacity="0.95" />
                </radialGradient>
                <radialGradient id="postGrad" cx="50%" cy="80%" r="75%">
                  <stop offset="0%" stopColor="#1a2644" stopOpacity="0.95" />
                  <stop offset="100%" stopColor="#0b1222" stopOpacity="0.95" />
                </radialGradient>
                <radialGradient id="astroGrad" cx="50%" cy="50%" r="60%">
                  <stop offset="0%" stopColor="#365314" stopOpacity="0.6" />
                  <stop offset="100%" stopColor="#1a2e05" stopOpacity="0.25" />
                </radialGradient>
              </defs>

              {/* Presynaptic Axon Bouton (Top) */}
              <path
                d="M 190 0 L 190 42 C 190 88, 250 96, 345 96 C 440 96, 500 88, 500 42 L 500 0 Z"
                fill="url(#preGrad)"
                stroke="#38bdf8"
                strokeOpacity="0.45"
                strokeWidth="1.5"
              />
              <text x="345" y="24" textAnchor="middle" fill="#bae6fd" fontSize="11" fontFamily="Space Grotesk">
                Presynaptic Axon Terminal (Glutamate / GABA Vesicles)
              </text>

              {/* Synaptic Vesicles inside Presynaptic Terminal */}
              {[0, 1, 2, 3, 4].map((i) => {
                const vx = 255 + i * 45;
                const vy = 56 + Math.sin(telemetry.tick * 0.25 + i) * 4;
                const isGaba = i === 4;
                return (
                  <g key={i}>
                    <circle
                      cx={vx}
                      cy={vy}
                      r="11"
                      fill={isGaba ? 'rgba(167,139,250,0.2)' : 'rgba(56,189,248,0.2)'}
                      stroke={isGaba ? '#a78bfa' : '#38bdf8'}
                      strokeWidth="1.2"
                    />
                    <circle cx={vx - 3} cy={vy - 2} r="2" fill={isGaba ? '#c4b5fd' : '#7dd3fc'} />
                    <circle cx={vx + 3} cy={vy + 2} r="2" fill={isGaba ? '#c4b5fd' : '#7dd3fc'} />
                  </g>
                );
              })}

              {/* Synaptic Cleft Diffusing Neurotransmitter Molecules */}
              {Array.from({ length: Math.round(4 + neuro.glutamate * 10) }).map((_, i) => {
                const prog = (vesiclePhase + i * 0.17) % 1;
                const cx = 235 + ((i * 39) % 190);
                const cy = 98 + prog * 36;
                return (
                  <circle
                    key={`glu-${i}`}
                    cx={cx}
                    cy={cy}
                    r="2.4"
                    fill="#38bdf8"
                    opacity={1 - Math.abs(prog - 0.5) * 1.4}
                  />
                );
              })}
              {Array.from({ length: Math.round(2 + neuro.gaba * 6) }).map((_, i) => {
                const prog = (vesiclePhase + i * 0.23) % 1;
                const cx = 430 + ((i * 19) % 55);
                const cy = 98 + prog * 36;
                return (
                  <circle
                    key={`gaba-${i}`}
                    cx={cx}
                    cy={cy}
                    r="2.4"
                    fill="#a78bfa"
                    opacity={1 - Math.abs(prog - 0.5) * 1.4}
                  />
                );
              })}

              {/* Volume-transmitted Neuromodulator Cloud (DA / ACh / NE / 5-HT) */}
              {[
                { x: 96, y: 105, c: '#fbbf24', label: `DA ${(neuro.dopamine * 100).toFixed(0)}%` },
                { x: 96, y: 132, c: '#34d399', label: `ACh ${(neuro.acetylcholine * 100).toFixed(0)}%` },
                { x: 96, y: 159, c: '#fb7185', label: `NE ${(neuro.norepinephrine * 100).toFixed(0)}%` },
                { x: 96, y: 186, c: '#2dd4bf', label: `5-HT ${(neuro.serotonin * 100).toFixed(0)}%` },
              ].map((m) => (
                <g key={m.label}>
                  <rect
                    x={m.x - 56}
                    y={m.y - 10}
                    width="112"
                    height="20"
                    rx="6"
                    fill={`${m.c}18`}
                    stroke={`${m.c}66`}
                  />
                  <text
                    x={m.x}
                    y={m.y + 3.5}
                    textAnchor="middle"
                    fill={m.c}
                    fontSize="10"
                    fontFamily="JetBrains Mono"
                  >
                    {m.label}
                  </text>
                </g>
              ))}
              <text x="96" y="78" textAnchor="middle" fill="#94a3b8" fontSize="9.5" fontFamily="Inter">
                Volume Neuromodulation
              </text>

              {/* Postsynaptic Dendritic Spine (Bottom) */}
              <path
                d="M 185 220 L 185 162 C 185 138, 250 134, 345 134 C 440 134, 505 138, 505 162 L 505 220 Z"
                fill="url(#postGrad)"
                stroke="#60a5fa"
                strokeOpacity="0.45"
                strokeWidth="1.5"
              />

              {/* AMPA Receptor Channel (Na+ influx) */}
              <g transform="translate(245, 126)">
                <rect x="-16" y="0" width="12" height="24" rx="4" fill="#0284c7" stroke="#38bdf8" />
                <rect x="4" y="0" width="12" height="24" rx="4" fill="#0284c7" stroke="#38bdf8" />
                <text x="0" y="38" textAnchor="middle" fill="#7dd3fc" fontSize="10" fontFamily="JetBrains Mono">
                  AMPA (Na⁺)
                </text>
              </g>

              {/* NMDA Receptor Channel (Ca2+ + Mg2+ Voltage Plug!) */}
              <g transform="translate(345, 124)">
                <rect x="-20" y="0" width="13" height="28" rx="4" fill="#0369a1" stroke="#38bdf8" />
                <rect x="7" y="0" width="13" height="28" rx="4" fill="#0369a1" stroke="#38bdf8" />
                {/* Mg2+ Ion Plug moves out as NMDA opens! */}
                <circle
                  cx="0"
                  cy={14 - nmdaOpenProb * 20}
                  r="6"
                  fill="#fbbf24"
                  stroke="#fef3c7"
                  opacity={Math.max(0.25, neuro.mgBlock)}
                />
                <text
                  x="0"
                  y={17 - nmdaOpenProb * 20}
                  textAnchor="middle"
                  fill="#05080f"
                  fontSize="7"
                  fontWeight="700"
                >
                  Mg
                </text>
                <text x="0" y="42" textAnchor="middle" fill="#fbbf24" fontSize="10" fontFamily="JetBrains Mono">
                  NMDA (Ca²⁺ · Mg²⁺)
                </text>
              </g>

              {/* GABA_A Channel (Cl- inhibition) */}
              <g transform="translate(450, 126)">
                <rect x="-15" y="0" width="11" height="24" rx="4" fill="#6d28d9" stroke="#a78bfa" />
                <rect x="4" y="0" width="11" height="24" rx="4" fill="#6d28d9" stroke="#a78bfa" />
                <text x="0" y="38" textAnchor="middle" fill="#c4b5fd" fontSize="10" fontFamily="JetBrains Mono">
                  GABA_A (Cl⁻)
                </text>
              </g>

              <text x="345" y="205" textAnchor="middle" fill="#94a3b8" fontSize="10.5" fontFamily="JetBrains Mono">
                Postsynaptic Dendritic Spine · Vm={trackedCol.vm.toFixed(1)}mV · [Ca²⁺]={Math.round(trackedCol.ca2Plus * 100)}% → STDP
              </text>

              {/* Flanking Perisynaptic Astrocyte (Right) */}
              <path
                d="M 548 56 C 585 45, 650 62, 668 112 C 680 156, 635 202, 566 192 C 532 186, 526 142, 540 116 C 522 92, 528 62, 548 56 Z"
                fill="url(#astroGrad)"
                stroke="#a3e635"
                strokeOpacity="0.55"
                strokeWidth="1.5"
              />
              <text x="602" y="106" textAnchor="middle" fill="#d9f99d" fontSize="11" fontWeight="600">
                Astrocyte
              </text>
              <text x="602" y="124" textAnchor="middle" fill="#bef264" fontSize="9.5" fontFamily="JetBrains Mono">
                EAAT2 Reuptake
              </text>
              <text x="602" y="140" textAnchor="middle" fill="#a3e635" fontSize="9.5" fontFamily="JetBrains Mono">
                ATP: {(neuro.atpBudget * 100).toFixed(0)}%
              </text>
              <text x="602" y="156" textAnchor="middle" fill="#94a3b8" fontSize="8.5">
                Lactate Shuttle
              </text>
            </svg>
          </div>
        </div>

        {/* Instrument 2: Membrane Potential & Ca2+ Oscilloscope */}
        <div className="neuro-panel rounded-2xl p-4">
          <div className="mb-2 flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <Activity className="h-4 w-4 text-sky-400" />
              <h3 className="font-display text-xs font-semibold uppercase tracking-wider text-slate-200">
                Biophysical Membrane ODE ({trackedCol.shortLabel})
              </h3>
            </div>
            <span className="font-mono-tech text-[11px] text-sky-300">{trackedCol.vm.toFixed(1)} mV</span>
          </div>

          <div className="rounded-xl border border-slate-800/90 bg-[#060b16] p-2">
            <svg viewBox="0 0 340 125" className="h-[130px] w-full">
              {/* Threshold line -52mV */}
              <line x1="0" y1="86" x2="340" y2="86" stroke="#fb7185" strokeDasharray="3 3" strokeOpacity="0.45" />
              <rect x="246" y="72" width="90" height="12" rx="3" fill="#060b16" fillOpacity="0.88" />
              <text x="333" y="81" textAnchor="end" fill="#fb7185" fontSize="8" fontFamily="JetBrains Mono">
                V_thresh (-52mV)
              </text>
              {/* Resting line -70mV */}
              <line x1="0" y1="102" x2="340" y2="102" stroke="#64748b" strokeOpacity="0.35" />
              {/* Ca2+ trace */}
              <polyline fill="none" stroke="#fbbf24" strokeWidth="1.5" strokeOpacity="0.7" points={caTracePath} />
              {/* Vm spike trace */}
              <polyline fill="none" stroke="#38bdf8" strokeWidth="1.8" points={vmTracePath} />
            </svg>
          </div>

          <div className="mt-2 rounded-lg border border-slate-800/80 bg-slate-950/60 px-2.5 py-1.5 font-mono-tech text-[10px] text-slate-400">
            C·dV/dt = −g_L(V−E_L) − g_AMPA·V − g_NMDA·B(V)·V − g_GABA(V−E_Cl) + I_NE
          </div>
        </div>

        {/* Instrument 3: Three-Factor STDP Plasticity Curve */}
        <div className="neuro-panel rounded-2xl p-4">
          <div className="mb-2 flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-amber-400" />
              <h3 className="font-display text-xs font-semibold uppercase tracking-wider text-slate-200">
                Three-Factor STDP Kernel (DA × ACh)
              </h3>
            </div>
            <span className="font-mono-tech text-[11px] text-amber-300">
              RPE δ: {telemetry.dopamineRpe >= 0 ? '+' : ''}
              {telemetry.dopamineRpe.toFixed(2)}
            </span>
          </div>

          <div className="rounded-xl border border-slate-800/90 bg-[#060b16] p-2">
            <svg viewBox="0 0 320 140" className="h-[130px] w-full">
              <line x1="0" y1="70" x2="320" y2="70" stroke="#475569" strokeOpacity="0.5" />
              <line x1="160" y1="8" x2="160" y2="132" stroke="#475569" strokeOpacity="0.5" />
              <text x="230" y="22" fill="#34d399" fontSize="9" fontFamily="JetBrains Mono">
                LTP (Δt &gt; 0)
              </text>
              <text x="18" y="128" fill="#fb7185" fontSize="9" fontFamily="JetBrains Mono">
                LTD (Δt &lt; 0)
              </text>
              <polyline fill="none" stroke="#fbbf24" strokeWidth="2.2" points={stdpPath} />
            </svg>
          </div>
          <p className="mt-2 text-[11px] text-slate-400">
            Synaptic eligibility traces only commit to long-term weights when gated by VTA Dopamine RPE and Basal Forebrain ACh precision.
          </p>
        </div>

        {/* Instrument 4: Criticality & Derived Cognitive Control Metrics */}
        <div className="neuro-panel rounded-2xl p-4 lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Gauge className="h-4 w-4 text-emerald-400" />
              <h3 className="font-display text-sm font-semibold text-slate-100">
                Emergent Criticality & Cognitive Solver Control Parameters
              </h3>
            </div>
            <span className="flex items-center gap-1 font-mono-tech text-xs text-lime-300">
              <BatteryCharging className="h-3.5 w-3.5" />
              Throttle: {(dyn.metabolicThrottle * 100).toFixed(0)}%
            </span>
          </div>

          {/* Branching Ratio Criticality Gauge */}
          <div className="mb-3 rounded-xl border border-slate-800/80 bg-slate-950/60 p-3">
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <span className="text-slate-300">Network Branching Ratio (σ) — Edge-of-Chaos Window</span>
              <span className="font-mono-tech font-semibold text-sky-300">
                σ = {dyn.branchingSigma.toFixed(2)} · Health {(dyn.criticalityHealth * 100).toFixed(0)}%
              </span>
            </div>
            <div className="relative h-3 w-full overflow-hidden rounded-full bg-gradient-to-r from-amber-500/40 via-emerald-500/50 to-rose-500/55">
              {/* Optimal band indicator */}
              <div
                className="absolute top-0 bottom-0 border-x border-emerald-300/80 bg-emerald-400/20"
                style={{ left: '40%', width: '16%' }}
              />
              <div
                className="absolute top-0 bottom-0 w-1.5 rounded-full bg-white shadow-[0_0_10px_#fff] transition-all"
                style={{
                  left: `${Math.max(2, Math.min(98, ((dyn.branchingSigma - 0.4) / 1.25) * 100))}%`,
                }}
              />
            </div>
            <div className="mt-1 flex justify-between font-mono-tech text-[10px] text-slate-500">
              <span>0.40 · Subcritical Silence</span>
              <span className="text-emerald-400">1.00 · Critical Dynamics</span>
              <span>1.65 · Epileptic Avalanche</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5 font-mono-tech">
            <div className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-2.5">
              <div className="text-[10px] text-slate-400">E/I Ratio</div>
              <div className="mt-1 text-sm font-semibold text-sky-300">{dyn.eiRatio.toFixed(2)}</div>
            </div>
            <div className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-2.5">
              <div className="text-[10px] text-slate-400">DA Credit Rate</div>
              <div className="mt-1 text-sm font-semibold text-amber-300">
                {(dyn.creditAssignmentRate * 100).toFixed(0)}%
              </div>
            </div>
            <div className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-2.5">
              <div className="text-[10px] text-slate-400">NE Explore Temp</div>
              <div className="mt-1 text-sm font-semibold text-rose-300">
                {dyn.explorationTemp.toFixed(2)}
              </div>
            </div>
            <div className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-2.5">
              <div className="text-[10px] text-slate-400">5-HT Horizon</div>
              <div className="mt-1 text-sm font-semibold text-teal-300">{dyn.planningHorizon} plies</div>
            </div>
            <div className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-2.5">
              <div className="text-[10px] text-slate-400">Noise / Drift</div>
              <div
                className={`mt-1 text-sm font-semibold ${
                  dyn.hallucinationNoise > 0.25 ? 'text-rose-400' : 'text-emerald-300'
                }`}
              >
                {(dyn.hallucinationNoise * 100).toFixed(0)}%
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
