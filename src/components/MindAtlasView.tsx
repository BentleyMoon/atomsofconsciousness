import { useEffect, useRef, useState } from 'react';
import {
  Activity,
  ArrowDownUp,
  Cpu,
  Eye,
  Radio,
  Sparkles,
  Waves,
} from 'lucide-react';
import { NEURO_COLORS } from '../engine/neurochemistry';
import { TIER_METADATA } from '../engine/prtmEngine';
import type { CorticalColumn, CorticalTier, MindState } from '../engine/types';

interface MindAtlasViewProps {
  mind: MindState;
  onSelectColumn: (id: string) => void;
  onInjectStimulus: (label: string, drive: Record<string, number>) => void;
}

const STIMULUS_PRESETS: { id: string; label: string; desc: string; drive: Record<string, number> }[] = [
  {
    id: 'resting',
    label: 'Default Mode',
    desc: 'Autonomous Resting-State Default Mode + Epistemic Scanning',
    drive: {},
  },
  {
    id: 'physics',
    label: 'ODE Trajectory',
    desc: 'Injecting Noisy Nonlinear Oscillator Stream → Symbolic Physics Pathway',
    drive: {
      't0-signal': 0.95,
      't1-deriv': 0.85,
      't1-periodic': 0.78,
      't2-symmetry': 0.72,
      't3-ode': 0.82,
      't4-hypo': 0.75,
    },
  },
  {
    id: 'proof',
    label: 'Theorem Conjecture',
    desc: 'Injecting Formal Number-Theory Premise → Bidirectional Proof Synthesis',
    drive: {
      't0-symbol': 0.95,
      't1-algebra': 0.88,
      't1-logic': 0.82,
      't2-rewrite': 0.84,
      't3-lemma': 0.88,
      't4-plan': 0.85,
    },
  },
  {
    id: 'causal',
    label: 'Wave World Probe',
    desc: 'Injecting 2D Diffraction Field Telemetry → Prefrontal Forward World Model',
    drive: {
      't0-spatial': 0.95,
      't1-periodic': 0.82,
      't2-wave': 0.88,
      't2-causal': 0.82,
      't3-worldmodel': 0.9,
      't4-critic': 0.78,
    },
  },
  {
    id: 'folding',
    label: 'Folding Conflict',
    desc: 'Injecting HP Lattice Energy Frustration → Locus Coeruleus Tunneling',
    drive: {
      't0-topo': 0.92,
      't1-energy': 0.9,
      't1-novelty': 0.85,
      't2-graph': 0.82,
      't3-optim': 0.92,
      'sub-lc': 0.9,
    },
  },
];

function getPathwayStroke(type: string, nt: string, feedbackGain: number): string {
  if (type === 'feedback') {
    return feedbackGain < 0.1 ? 'rgba(244, 63, 94, 0.25)' : 'rgba(251, 191, 36, 0.34)';
  }
  if (type === 'lateral-inhib') return 'rgba(167, 139, 250, 0.22)';
  if (type === 'hippocampal') return 'rgba(52, 211, 153, 0.26)';
  if (type === 'gating') return 'rgba(251, 191, 36, 0.26)';
  if (type === 'modulatory') {
    const c = NEURO_COLORS[nt as keyof typeof NEURO_COLORS]?.hex ?? '#38bdf8';
    return `${c}36`;
  }
  return 'rgba(56, 189, 248, 0.24)';
}

export function MindAtlasView({ mind, onSelectColumn, onInjectStimulus }: MindAtlasViewProps) {
  const atlasCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const rasterCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const lfpCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [hoveredColId, setHoveredColId] = useState<string | null>(null);
  const [showFeedback, setShowFeedback] = useState(true);
  const [showModulatory, setShowModulatory] = useState(true);
  const [activeStimId, setActiveStimId] = useState('resting');

  const selectedCol: CorticalColumn =
    mind.columns.find((c) => c.id === mind.selectedColumnId) ?? mind.columns[0];

  // ========================================================
  // Render Main Distributed Mind & PRTM Atlas Canvas
  // ========================================================
  useEffect(() => {
    const canvas = atlasCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(300, Math.floor(rect.width));
    const h = Math.max(360, Math.floor(rect.height));
    if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
    }

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, h);

    // Background deep radial ambience
    const bgGrad = ctx.createRadialGradient(w * 0.5, h * 0.42, 30, w * 0.5, h * 0.5, w * 0.72);
    bgGrad.addColorStop(0, '#0d182d');
    bgGrad.addColorStop(0.65, '#070d1a');
    bgGrad.addColorStop(1, '#04070e');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // Draw subtle horizontal tier bands for Kurzweil PRTM hierarchy
    const tiers: CorticalTier[] = [5, 4, 3, 2, 1, 0];
    for (const tier of tiers) {
      const meta = TIER_METADATA[tier];
      const cy = meta.yNorm * h;
      const bandH = h * 0.108;
      ctx.fillStyle = tier % 2 === 0 ? 'rgba(30, 41, 59, 0.16)' : 'rgba(15, 23, 42, 0.12)';
      ctx.fillRect(10, cy - bandH * 0.5, w - 20, bandH);

      ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(10, cy + bandH * 0.5);
      ctx.lineTo(w - 10, cy + bandH * 0.5);
      ctx.stroke();

      ctx.fillStyle = `${meta.color}bb`;
      ctx.font = '600 10px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`T${tier}`, 16, cy - bandH * 0.22);

      ctx.fillStyle = 'rgba(148, 163, 184, 0.55)';
      ctx.font = '500 9px "Inter", sans-serif';
      ctx.fillText(meta.kurzweilLabel, 16, cy - bandH * 0.22 + 12);
    }

    // Subcortical neuromodulatory chamber band
    const subY = 0.9 * h;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.48)';
    ctx.fillRect(10, subY - h * 0.068, w - 20, h * 0.13);
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.18)';
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(10, subY - h * 0.068);
    ctx.lineTo(w - 10, subY - h * 0.068);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(251, 191, 36, 0.65)';
    ctx.font = '600 9.5px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText('SUBCORTICAL NEUROMODULATION · MEMORY · GATING', 16, subY - h * 0.044);

    // Map column ID -> pixel coordinates
    const colPos = new Map<string, { x: number; y: number; col: CorticalColumn }>();
    for (const col of mind.columns) {
      colPos.set(col.id, {
        x: 64 + col.x * (w - 86),
        y: col.y * h,
        col,
      });
    }

    // Volume-transmission neurochemical diffusion halos rising from subcortical nuclei
    if (showModulatory) {
      for (const col of mind.columns) {
        if (!col.isSubcortical || !col.neurotransmitter) continue;
        const pos = colPos.get(col.id);
        if (!pos) continue;
        const hex = NEURO_COLORS[col.neurotransmitter].hex;
        const rad = 52 + col.activation * 95;
        const grad = ctx.createRadialGradient(pos.x, pos.y, 4, pos.x, pos.y - 24, rad);
        grad.addColorStop(0, `${hex}28`);
        grad.addColorStop(1, `${hex}00`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y - 24, rad, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    const focusId = hoveredColId ?? mind.selectedColumnId;

    // Draw synaptic pathways & live traveling action potential pulses
    for (const p of mind.pathways) {
      if (p.type === 'feedback' && !showFeedback) continue;
      if ((p.type === 'modulatory' || p.type === 'hippocampal' || p.type === 'gating') && !showModulatory)
        continue;

      const src = colPos.get(p.from);
      const dst = colPos.get(p.to);
      if (!src || !dst) continue;

      const isFocused = p.from === focusId || p.to === focusId;
      const midX = (src.x + dst.x) * 0.5;
      const midY = (src.y + dst.y) * 0.5;
      const dx = dst.x - src.x;
      const dy = dst.y - src.y;
      const curveOffset =
        p.type === 'feedback'
          ? 20
          : p.type === 'lateral-inhib'
            ? -14
            : p.type === 'modulatory'
              ? dx * 0.14
              : -12;
      const ctrlX = midX + (p.type === 'lateral-inhib' ? 0 : curveOffset);
      const ctrlY = midY + (p.type === 'lateral-inhib' ? curveOffset : -dy * 0.04);

      ctx.beginPath();
      ctx.moveTo(src.x, src.y);
      ctx.quadraticCurveTo(ctrlX, ctrlY, dst.x, dst.y);

      if (p.type === 'feedback' && mind.neuro.topDownFeedbackGain < 0.1) {
        ctx.setLineDash([3, 5]);
      } else {
        ctx.setLineDash([]);
      }

      ctx.strokeStyle = isFocused
        ? p.type === 'feedback'
          ? 'rgba(251, 191, 36, 0.78)'
          : p.type === 'lateral-inhib'
            ? 'rgba(167, 139, 250, 0.72)'
            : `${NEURO_COLORS[p.neurotransmitter].hex}aa`
        : getPathwayStroke(p.type, p.neurotransmitter, mind.neuro.topDownFeedbackGain);
      ctx.lineWidth = isFocused ? 1.8 : Math.max(0.7, p.weight * 1.15);
      ctx.stroke();
      ctx.setLineDash([]);

      // Draw action potential pulses moving along quadratic bezier
      for (const prog of p.pulses) {
        const inv = 1 - prog;
        const px = inv * inv * src.x + 2 * inv * prog * ctrlX + prog * prog * dst.x;
        const py = inv * inv * src.y + 2 * inv * prog * ctrlY + prog * prog * dst.y;
        const pulseColor =
          p.type === 'feedback'
            ? '#fbbf24'
            : p.type === 'lateral-inhib'
              ? '#c4b5fd'
              : NEURO_COLORS[p.neurotransmitter].hex;

        ctx.beginPath();
        ctx.arc(px, py, isFocused ? 3.4 : 2.3, 0, Math.PI * 2);
        ctx.fillStyle = pulseColor;
        ctx.shadowColor = pulseColor;
        ctx.shadowBlur = 9;
        ctx.fill();
        ctx.shadowBlur = 0;
      }
    }

    // Draw cortical columns & subcortical nuclei
    for (const col of mind.columns) {
      const pos = colPos.get(col.id);
      if (!pos) continue;

      const isSelected = col.id === mind.selectedColumnId;
      const isHovered = col.id === hoveredColId;
      const baseColor = col.isSubcortical
        ? NEURO_COLORS[col.neurotransmitter ?? 'glutamate'].hex
        : TIER_METADATA[col.tier].color;

      const radius = col.isSubcortical ? 16 : isSelected ? 17.5 : 14.5;

      // Outer spiking aura
      if (col.spiked || col.activation > 0.55) {
        const auraR = radius + (col.spiked ? 14 : 7);
        const aura = ctx.createRadialGradient(pos.x, pos.y, radius * 0.6, pos.x, pos.y, auraR);
        aura.addColorStop(0, `${baseColor}${col.spiked ? '70' : '30'}`);
        aura.addColorStop(1, `${baseColor}00`);
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, auraR, 0, Math.PI * 2);
        ctx.fill();
      }

      // Main column body
      ctx.beginPath();
      if (col.isSubcortical) {
        // Hexagon for subcortical nuclei
        for (let i = 0; i < 6; i++) {
          const ang = (Math.PI / 3) * i - Math.PI / 6;
          const vx = pos.x + Math.cos(ang) * radius;
          const vy = pos.y + Math.sin(ang) * radius;
          if (i === 0) ctx.moveTo(vx, vy);
          else ctx.lineTo(vx, vy);
        }
        ctx.closePath();
      } else {
        ctx.arc(pos.x, pos.y, radius, 0, Math.PI * 2);
      }

      ctx.fillStyle = col.spiked ? `${baseColor}48` : '#0a1222';
      ctx.fill();
      ctx.lineWidth = isSelected ? 2.4 : isHovered ? 2 : 1.35;
      ctx.strokeStyle = isSelected ? '#ffffff' : `${baseColor}${col.spiked ? 'ff' : 'aa'}`;
      ctx.stroke();

      // Inner activation progress arc (PRTM pattern match score)
      ctx.beginPath();
      ctx.arc(
        pos.x,
        pos.y,
        radius - 3.5,
        -Math.PI / 2,
        -Math.PI / 2 + Math.PI * 2 * Math.max(0.05, col.activation),
      );
      ctx.strokeStyle = baseColor;
      ctx.lineWidth = 2.4;
      ctx.stroke();

      // Column short label inside node
      ctx.fillStyle = col.spiked ? '#ffffff' : '#e2e8f0';
      ctx.font = '600 8.5px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(col.shortLabel, pos.x, pos.y);

      // Firing rate micro-pill below node
      ctx.fillStyle = 'rgba(148, 163, 184, 0.85)';
      ctx.font = '500 8px "JetBrains Mono", monospace';
      ctx.fillText(`${Math.round(col.firingRate)}Hz`, pos.x, pos.y + radius + 9);
    }

    ctx.restore();
  }, [mind, hoveredColId, showFeedback, showModulatory]);

  // ========================================================
  // Render Spike Raster Plot
  // ========================================================
  useEffect(() => {
    const canvas = rasterCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(200, Math.floor(rect.width));
    const h = Math.max(100, Math.floor(rect.height));
    if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
    }

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.fillStyle = '#060b16';
    ctx.fillRect(0, 0, w, h);

    // Faint vertical time grid
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
    ctx.lineWidth = 1;
    for (let x = 0; x < w; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }

    const curTick = mind.telemetry.tick;
    const windowTicks = 135;
    const numCols = mind.columns.length;

    for (const sp of mind.telemetry.rasterHistory) {
      const age = curTick - sp.tick;
      if (age < 0 || age > windowTicks) continue;
      const x = w - (age / windowTicks) * (w - 8) - 4;
      const y = 6 + (sp.columnIndex / Math.max(1, numCols - 1)) * (h - 12);
      const color = sp.isSubcortical
        ? NEURO_COLORS[sp.neurotransmitter].hex
        : TIER_METADATA[sp.tier as CorticalTier]?.color ?? '#38bdf8';

      ctx.fillStyle = color;
      ctx.fillRect(x, y - 1.5, 2.2, 3.2);
    }
    ctx.restore();
  }, [mind.telemetry.rasterHistory, mind.telemetry.tick, mind.columns.length]);

  // ========================================================
  // Render LFP Waveform Oscilloscope
  // ========================================================
  useEffect(() => {
    const canvas = lfpCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(200, Math.floor(rect.width));
    const h = Math.max(90, Math.floor(rect.height));
    if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
    }

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.fillStyle = '#060b16';
    ctx.fillRect(0, 0, w, h);

    // Zero baseline
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.5);
    ctx.lineTo(w, h * 0.5);
    ctx.stroke();

    const hist = mind.telemetry.lfpHistory;
    if (hist.length > 1) {
      ctx.beginPath();
      hist.forEach((v, i) => {
        const x = (i / (hist.length - 1)) * w;
        const y = h * 0.5 - v * (h * 0.34);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.7;
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 8;
      ctx.stroke();
      ctx.shadowBlur = 0;
    }
    ctx.restore();
  }, [mind.telemetry.lfpHistory]);

  const handleCanvasPointer = (e: React.MouseEvent<HTMLCanvasElement>, isClick: boolean) => {
    const canvas = atlasCanvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const w = rect.width;
    const h = rect.height;

    let closest: CorticalColumn | null = null;
    let bestDist = 26;
    for (const col of mind.columns) {
      const cx = 64 + col.x * (w - 86);
      const cy = col.y * h;
      const d = Math.hypot(mx - cx, my - cy);
      if (d < bestDist) {
        bestDist = d;
        closest = col;
      }
    }

    if (isClick && closest) {
      onSelectColumn(closest.id);
    } else if (!isClick) {
      setHoveredColId(closest ? closest.id : null);
    }
  };

  const laminarRows: { key: keyof CorticalColumn['laminar']; label: string; desc: string; color: string }[] = [
    { key: 'l1', label: 'Layer 1', desc: 'Apical Tuft · Top-Down PRTM Priors', color: '#fbbf24' },
    { key: 'l23', label: 'Layer 2/3', desc: 'Superficial Pyramidal · Prediction Error ε', color: '#fb7185' },
    { key: 'l4', label: 'Layer 4', desc: 'Granular Stellate · Bottom-Up Thalamic Feed', color: '#38bdf8' },
    { key: 'l5', label: 'Layer 5', desc: 'Thick-Tufted · Larkum BAC Coincidence', color: '#34d399' },
    { key: 'l6', label: 'Layer 6', desc: 'Corticothalamic Feedback & Gain', color: '#a78bfa' },
  ];

  const bandEntries = [
    { key: 'delta', label: 'δ 1-4Hz', val: mind.telemetry.bandPowers.delta, color: '#64748b' },
    { key: 'theta', label: 'θ 4-8Hz', val: mind.telemetry.bandPowers.theta, color: '#34d399' },
    { key: 'alpha', label: 'α 8-12Hz', val: mind.telemetry.bandPowers.alpha, color: '#a78bfa' },
    { key: 'beta', label: 'β 13-30Hz', val: mind.telemetry.bandPowers.beta, color: '#fbbf24' },
    { key: 'gamma', label: 'γ 30-80Hz', val: mind.telemetry.bandPowers.gamma, color: '#38bdf8' },
  ];

  return (
    <div className="space-y-4">
      {/* Main Grid: Atlas Canvas + Laminar Column Inspector */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        {/* Distributed Mind Canvas */}
        <div className="neuro-panel flex flex-col overflow-hidden rounded-2xl xl:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 px-4 py-3">
            <div>
              <div className="flex items-center gap-2">
                <Radio className="h-4 w-4 text-sky-400" />
                <h2 className="font-display text-sm font-semibold text-slate-100">
                  Distributed Neocortical PRTM Hierarchy & Subcortical Nuclei
                </h2>
              </div>
              <p className="mt-0.5 text-[11px] text-slate-400">
                Active Stimulus: <span className="text-sky-300">{mind.activeStimulusLabel}</span>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                onClick={() => setShowFeedback((v) => !v)}
                className={`flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-medium transition cursor-pointer ${
                  showFeedback
                    ? 'border-amber-400/35 bg-amber-500/15 text-amber-200'
                    : 'border-slate-700 bg-slate-900 text-slate-400'
                }`}
              >
                <ArrowDownUp className="h-3 w-3" />
                Top-Down PRTM
              </button>
              <button
                onClick={() => setShowModulatory((v) => !v)}
                className={`flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-medium transition cursor-pointer ${
                  showModulatory
                    ? 'border-emerald-400/35 bg-emerald-500/15 text-emerald-200'
                    : 'border-slate-700 bg-slate-900 text-slate-400'
                }`}
              >
                <Eye className="h-3 w-3" />
                Neuromodulators
              </button>
            </div>
          </div>

          {/* Quick Stimulus Injection Strip */}
          <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-800/60 bg-slate-950/50 px-4 py-2">
            <span className="mr-1 text-[10px] font-semibold tracking-wider text-slate-500 uppercase">
              Inject Sensory / Research Probe:
            </span>
            {STIMULUS_PRESETS.map((st) => (
              <button
                key={st.id}
                onClick={() => {
                  setActiveStimId(st.id);
                  onInjectStimulus(st.desc, st.drive);
                }}
                className={`rounded-md px-2 py-0.5 text-[11px] font-medium transition cursor-pointer ${
                  activeStimId === st.id
                    ? 'bg-sky-500/25 text-sky-200 ring-1 ring-sky-400/40'
                    : 'bg-slate-900/90 text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>

          <div className="relative h-[495px] w-full">
            <canvas
              ref={atlasCanvasRef}
              onClick={(e) => handleCanvasPointer(e, true)}
              onMouseMove={(e) => handleCanvasPointer(e, false)}
              onMouseLeave={() => setHoveredColId(null)}
              className="h-full w-full cursor-pointer"
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/70 bg-slate-950/75 px-4 py-2 text-[10.5px] text-slate-400">
            <span className="font-mono-tech text-slate-500">
              Pathway Legend (34 anatomical modules · bidirectional PRTM + neuromodulators)
            </span>
            <div className="flex flex-wrap items-center gap-3.5">
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-sky-400" /> Feedforward (Glu)
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-amber-400" /> Top-Down Prior
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-violet-400" /> Lateral GABA
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-emerald-400" /> Hippocampal / ACh
              </span>
            </div>
          </div>
        </div>

        {/* Selected Cortical Column & Laminar Microcircuit Inspector */}
        <div className="neuro-panel flex flex-col justify-between rounded-2xl p-4 xl:col-span-4">
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-2 border-b border-slate-800/80 pb-3">
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="rounded bg-sky-500/15 px-1.5 py-0.5 font-mono-tech text-[10px] font-semibold text-sky-300">
                    {selectedCol.shortLabel}
                  </span>
                  <span className="text-[11px] text-slate-400">
                    {selectedCol.isSubcortical ? 'Subcortical Nucleus' : `Tier ${selectedCol.tier} Column`}
                  </span>
                </div>
                <h3 className="mt-1 font-display text-base font-semibold text-slate-100">
                  {selectedCol.name}
                </h3>
                <p className="text-[11px] text-slate-400">{selectedCol.anatomyRegion}</p>
              </div>
              <div className="text-right font-mono-tech">
                <div className="text-lg font-semibold text-sky-300">
                  {selectedCol.vm.toFixed(1)} <span className="text-[11px] text-slate-400">mV</span>
                </div>
                <div className="text-[11px] text-emerald-300">{selectedCol.firingRate.toFixed(1)} Hz</div>
              </div>
            </div>

            <p className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-2.5 text-xs leading-relaxed text-slate-300">
              {selectedCol.role}
            </p>

            {/* 6-Layer Anatomical Cortical Microcircuit */}
            <div>
              <div className="mb-2 flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-200">
                  <Cpu className="h-3.5 w-3.5 text-amber-400" />
                  Laminar Microcircuit (L1–L6)
                </span>
                <span className="font-mono-tech text-[10px] text-emerald-300">
                  BAC Coincidence {(selectedCol.bacCoincidence * 100).toFixed(0)}%
                </span>
              </div>
              <div className="space-y-2 rounded-xl border border-slate-800/80 bg-slate-950/60 p-3">
                {laminarRows.map((row) => {
                  const val = selectedCol.laminar[row.key];
                  return (
                    <div key={row.key}>
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-mono-tech font-semibold" style={{ color: row.color }}>
                          {row.label}
                        </span>
                        <span className="truncate px-2 text-[10px] text-slate-400">{row.desc}</span>
                        <span className="font-mono-tech text-slate-200">{(val * 100).toFixed(0)}%</span>
                      </div>
                      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-800/90">
                        <div
                          className="h-full rounded-full transition-all duration-150"
                          style={{ width: `${Math.min(100, val * 100)}%`, backgroundColor: row.color }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Biophysical Synaptic Telemetry Grid */}
            <div className="grid grid-cols-2 gap-2 font-mono-tech text-[11px]">
              <div className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-2.5">
                <div className="text-[10px] text-slate-400">PRTM Match P(x)</div>
                <div className="mt-0.5 text-sm font-semibold text-sky-300">
                  {(selectedCol.activation * 100).toFixed(1)}%
                </div>
                <div className="text-[10px] text-slate-500">
                  Invariance σ={selectedCol.invarianceScale.toFixed(2)}
                </div>
              </div>
              <div className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-2.5">
                <div className="text-[10px] text-slate-400">Prediction Error ε</div>
                <div
                  className={`mt-0.5 text-sm font-semibold ${
                    Math.abs(selectedCol.predictionError) > 0.35 ? 'text-rose-300' : 'text-emerald-300'
                  }`}
                >
                  {selectedCol.predictionError >= 0 ? '+' : ''}
                  {selectedCol.predictionError.toFixed(2)}
                </div>
                <div className="text-[10px] text-slate-500">
                  BU {selectedCol.bottomUpInput.toFixed(2)} / TD {selectedCol.topDownExpectation.toFixed(2)}
                </div>
              </div>
              <div className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-2.5">
                <div className="text-[10px] text-slate-400">Receptor Conductance</div>
                <div className="mt-0.5 text-[11px] text-sky-300">
                  AMPA {selectedCol.ampaConductance.toFixed(2)} · NMDA {selectedCol.nmdaConductance.toFixed(2)}
                </div>
                <div className="text-[10px] text-violet-300">
                  GABA_A {selectedCol.gabaConductance.toFixed(2)} nS
                </div>
              </div>
              <div className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-2.5">
                <div className="text-[10px] text-slate-400">Dendritic Ca²⁺ & ATP</div>
                <div className="mt-0.5 text-[11px] text-amber-300">
                  Ca²⁺ {(selectedCol.ca2Plus * 100).toFixed(0)}% (STDP)
                </div>
                <div className="text-[10px] text-lime-300">
                  ATP {(selectedCol.atpLocal * 100).toFixed(0)}% reserve
                </div>
              </div>
            </div>
          </div>

          <div className="mt-3 flex items-center justify-between rounded-xl border border-sky-500/20 bg-sky-500/5 px-3 py-2 text-[11px] text-slate-300">
            <span className="flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-sky-400" />
              Click any column or subcortical nucleus on the atlas to probe it.
            </span>
          </div>
        </div>
      </div>

      {/* Bottom Live Electrophysiology Dock */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Multi-Tier Spike Raster */}
        <div className="neuro-panel rounded-2xl p-4 lg:col-span-6">
          <div className="mb-2 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-sky-400" />
              <h3 className="font-display text-xs font-semibold uppercase tracking-wider text-slate-200">
                Real-Time Population Spike Raster (34 Anatomical Modules)
              </h3>
            </div>
            <span className="font-mono-tech text-[11px] text-slate-400">
              Events: {mind.telemetry.synapticEventsTotal.toLocaleString()}
            </span>
          </div>
          <div className="h-[118px] w-full overflow-hidden rounded-xl border border-slate-800/90">
            <canvas ref={rasterCanvasRef} className="h-full w-full" />
          </div>
        </div>

        {/* LFP Oscillations & Spectral Bands */}
        <div className="neuro-panel rounded-2xl p-4 lg:col-span-6">
          <div className="mb-2 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Waves className="h-4 w-4 text-emerald-400" />
              <h3 className="font-display text-xs font-semibold uppercase tracking-wider text-slate-200">
                Local Field Potential (LFP) & Theta-Gamma Binding
              </h3>
            </div>
            <span className="font-mono-tech text-[11px] text-emerald-300">
              θ-γ PAC: {(mind.telemetry.thetaGammaCoupling * 100).toFixed(0)}% · F={mind.telemetry.freeEnergy.toFixed(2)}
            </span>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
            <div className="h-[118px] overflow-hidden rounded-xl border border-slate-800/90 sm:col-span-7">
              <canvas ref={lfpCanvasRef} className="h-full w-full" />
            </div>
            <div className="flex flex-col justify-between rounded-xl border border-slate-800/90 bg-slate-950/60 p-2.5 sm:col-span-5">
              {bandEntries.map((b) => (
                <div key={b.key} className="flex items-center gap-2 font-mono-tech text-[10px]">
                  <span className="w-14 text-slate-400">{b.label}</span>
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full rounded-full transition-all duration-150"
                      style={{ width: `${Math.round(b.val * 100)}%`, backgroundColor: b.color }}
                    />
                  </div>
                  <span className="w-7 text-right text-slate-300">{Math.round(b.val * 100)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
