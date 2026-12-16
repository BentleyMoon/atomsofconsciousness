import {
  Activity,
  Atom,
  BarChart3,
  Brain,
  FlaskConical,
  Globe,
  Layers,
  Pause,
  Play,
  RotateCcw,
  SkipForward,
  Zap,
} from 'lucide-react';
import type { ActiveView, MindTelemetry } from '../engine/types';

interface TopBarProps {
  activeView: ActiveView;
  onSelectView: (view: ActiveView) => void;
  telemetry: MindTelemetry;
  isRunning: boolean;
  onToggleRun: () => void;
  onStepOnce: () => void;
  onResetMind: () => void;
}

const NAV_ITEMS: { id: ActiveView; label: string; shortLabel: string; icon: typeof Brain }[] = [
  { id: 'atlas', label: 'Mind Atlas', shortLabel: 'Atlas', icon: Brain },
  { id: 'neurochemistry', label: 'Neurochemistry Lab', shortLabel: 'Chemistry', icon: FlaskConical },
  { id: 'prtm', label: 'Kurzweil PRTM', shortLabel: 'PRTM', icon: Layers },
  { id: 'world', label: 'Simulated World', shortLabel: 'World', icon: Globe },
  { id: 'evals', label: 'Research Evals', shortLabel: 'Evals', icon: BarChart3 },
];

export function TopBar({
  activeView,
  onSelectView,
  telemetry,
  isRunning,
  onToggleRun,
  onStepOnce,
  onResetMind,
}: TopBarProps) {
  const sigma = telemetry.branchingRatioSigma;
  const sigmaState =
    sigma > 1.18
      ? { label: 'SUPERCRITICAL', cls: 'text-rose-400 bg-rose-500/15 border-rose-500/30' }
      : sigma < 0.84
        ? { label: 'SUBCRITICAL', cls: 'text-amber-400 bg-amber-500/15 border-amber-500/30' }
        : { label: 'CRITICAL', cls: 'text-emerald-400 bg-emerald-500/15 border-emerald-500/30' };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#05080f]/92 backdrop-blur-xl">
      <div className="mx-auto flex max-w-[1640px] flex-wrap items-center justify-between gap-3 px-4 py-2.5 lg:px-6">
        {/* Brand Title */}
        <div className="flex items-center gap-3">
          <div className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-sky-400/30 bg-sky-500/10 shadow-[0_0_24px_rgba(56,189,248,0.2)]">
            <Atom className="h-5 w-5 text-sky-300" />
            <span
              className={`absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border border-[#05080f] ${
                isRunning ? 'bg-emerald-400 animate-pulse' : 'bg-slate-500'
              }`}
            />
          </div>
          <div>
            <h1 className="font-serif-title text-xl leading-none tracking-wide text-slate-50 sm:text-2xl">
              Between the Atoms of Consciousness
            </h1>
            <p className="mt-0.5 text-[11px] tracking-wide text-slate-400">
              Distributed Neuromorphic Mind · Kurzweil PRTM · Biophysical Neurochemistry · Research Evals
            </p>
          </div>
        </div>

        {/* View Navigation */}
        <nav className="flex items-center gap-1 rounded-xl border border-slate-800/90 bg-slate-950/75 p-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onSelectView(item.id)}
                className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-all cursor-pointer ${
                  active
                    ? 'bg-sky-500/20 text-sky-200 shadow-[inset_0_0_0_1px_rgba(56,189,248,0.38)]'
                    : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span className="hidden md:inline">{item.label}</span>
                <span className="md:hidden">{item.shortLabel}</span>
              </button>
            );
          })}
        </nav>

        {/* Live Telemetry & Playback Controls */}
        <div className="flex items-center gap-2.5">
          <div className="hidden xl:flex items-center gap-3 rounded-xl border border-slate-800/80 bg-slate-950/60 px-3 py-1.5 font-mono-tech text-[11px]">
            <div className="flex items-center gap-1.5">
              <Activity className="h-3.5 w-3.5 text-sky-400" />
              <span className="text-slate-400">Rate</span>
              <span className="text-sky-200 font-medium">{telemetry.meanFiringRateHz.toFixed(1)} Hz</span>
            </div>
            <div className="h-3.5 w-px bg-slate-800" />
            <div className="flex items-center gap-1.5">
              <span className="text-slate-400">σ</span>
              <span className="text-slate-100 font-medium">{sigma.toFixed(2)}</span>
              <span className={`rounded border px-1.5 py-0.2 text-[9px] font-semibold ${sigmaState.cls}`}>
                {sigmaState.label}
              </span>
            </div>
            <div className="h-3.5 w-px bg-slate-800" />
            <div className="flex items-center gap-1.5">
              <Zap className="h-3.5 w-3.5 text-lime-400" />
              <span className="text-lime-200 font-medium">{telemetry.powerMicroWatts.toFixed(1)} µW</span>
            </div>
          </div>

          <div className="flex items-center gap-1 rounded-xl border border-slate-800 bg-slate-950/80 p-1">
            <button
              onClick={onToggleRun}
              title={isRunning ? 'Pause Cortical Clock' : 'Resume Cortical Clock'}
              className={`flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium transition cursor-pointer ${
                isRunning
                  ? 'bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30'
                  : 'bg-sky-500/20 text-sky-200 hover:bg-sky-500/30'
              }`}
            >
              {isRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              <span className="hidden sm:inline">{isRunning ? 'Live' : 'Paused'}</span>
            </button>
            <button
              onClick={onStepOnce}
              title="Advance 1 Cortical Cycle (5 ms)"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-100 transition cursor-pointer"
            >
              <SkipForward className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={onResetMind}
              title="Reset Mind & Homeostasis"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-100 transition cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
