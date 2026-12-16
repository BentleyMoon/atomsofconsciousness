import { useCallback, useEffect, useState } from 'react';
import { EvalSuiteView } from './components/EvalSuiteView';
import { MindAtlasView } from './components/MindAtlasView';
import { NeurochemistryView } from './components/NeurochemistryView';
import { PrtmStudioView } from './components/PrtmStudioView';
import { SimulatedWorldView } from './components/SimulatedWorldView';
import { TopBar } from './components/TopBar';
import { DEFAULT_NEUROCHEMISTRY } from './engine/neurochemistry';
import { createInitialMindState, stepMindSimulation } from './engine/prtmEngine';
import type { ActiveView, MindState, NeurochemistryState } from './engine/types';

export default function App() {
  const [activeView, setActiveView] = useState<ActiveView>('atlas');
  const [mind, setMind] = useState<MindState>(() => createInitialMindState(DEFAULT_NEUROCHEMISTRY));
  const [isRunning, setIsRunning] = useState(true);
  const [activeWorldProblemId, setActiveWorldProblemId] = useState('phys-damped-osc');

  // Autonomous cortical spiking clock (~90ms real-time tick = ~5ms biophysical cortical integration)
  useEffect(() => {
    if (!isRunning) return;
    const id = window.setInterval(() => {
      setMind((prev) => stepMindSimulation(prev));
    }, 95);
    return () => window.clearInterval(id);
  }, [isRunning]);

  const handleSelectColumn = useCallback((id: string) => {
    setMind((prev) => ({ ...prev, selectedColumnId: id }));
  }, []);

  const handleUpdateNeuro = useCallback((patch: Partial<NeurochemistryState>) => {
    setMind((prev) => ({
      ...prev,
      neuro: { ...prev.neuro, ...patch },
    }));
  }, []);

  const handleApplyPreset = useCallback((presetState: Partial<NeurochemistryState>) => {
    setMind((prev) => ({
      ...prev,
      neuro: { ...prev.neuro, ...presetState },
    }));
  }, []);

  const handleInjectStimulus = useCallback((label: string, drive: Record<string, number>) => {
    setMind((prev) => stepMindSimulation(prev, undefined, drive, label));
  }, []);

  const handleStepOnce = useCallback(() => {
    setMind((prev) => stepMindSimulation(prev));
  }, []);

  const handleResetMind = useCallback(() => {
    setMind(createInitialMindState(DEFAULT_NEUROCHEMISTRY));
  }, []);

  const handleSolverFeedback = useCallback(
    (
      rpe: number,
      stimulus: Record<string, number>,
      label: string,
      solvedChunk?: { label: string; domain: string; columnId: string },
    ) => {
      setMind((prev) => {
        const stepped = stepMindSimulation(prev, rpe, stimulus, label);
        if (!solvedChunk || !stepped.neuro.hippocampalConsolidation) return stepped;
        const alreadyExists = stepped.chunks.some((c) => c.label === solvedChunk.label);
        if (alreadyExists) return stepped;
        return {
          ...stepped,
          chunks: [
            {
              id: `chk-${Date.now()}`,
              label: solvedChunk.label,
              domain: solvedChunk.domain,
              tier: 3,
              columnId: solvedChunk.columnId,
              timestampTick: stepped.telemetry.tick,
              compressionRatio: 4.5 + Math.random() * 3.2,
              confidence: 0.94,
            },
            ...stepped.chunks.slice(0, 14),
          ],
        };
      });
    },
    [],
  );

  const handleJumpToWorldProblem = useCallback(
    (problemId: string, profileNeuro?: NeurochemistryState) => {
      if (profileNeuro) {
        setMind((prev) => ({ ...prev, neuro: { ...profileNeuro } }));
      }
      setActiveWorldProblemId(problemId);
      setActiveView('world');
    },
    [],
  );

  return (
    <div className="min-h-screen bg-[#05080f] bg-neural-grid text-slate-100 flex flex-col">
      <TopBar
        activeView={activeView}
        onSelectView={setActiveView}
        telemetry={mind.telemetry}
        isRunning={isRunning}
        onToggleRun={() => setIsRunning((r) => !r)}
        onStepOnce={handleStepOnce}
        onResetMind={handleResetMind}
      />

      <main className="mx-auto w-full max-w-[1640px] flex-1 px-4 py-4 lg:px-6 lg:py-5">
        {activeView === 'atlas' && (
          <MindAtlasView
            mind={mind}
            onSelectColumn={handleSelectColumn}
            onInjectStimulus={handleInjectStimulus}
          />
        )}
        {activeView === 'neurochemistry' && (
          <NeurochemistryView
            mind={mind}
            onUpdateNeuro={handleUpdateNeuro}
            onApplyPreset={handleApplyPreset}
          />
        )}
        {activeView === 'prtm' && (
          <PrtmStudioView
            mind={mind}
            onSelectColumn={handleSelectColumn}
            onUpdateNeuro={handleUpdateNeuro}
          />
        )}
        {activeView === 'world' && (
          <SimulatedWorldView
            neuro={mind.neuro}
            initialProblemId={activeWorldProblemId}
            onUpdateNeuro={handleUpdateNeuro}
            onApplyPreset={handleApplyPreset}
            onSolverFeedback={handleSolverFeedback}
          />
        )}
        {activeView === 'evals' && (
          <EvalSuiteView
            currentLabNeuro={mind.neuro}
            onJumpToWorldProblem={handleJumpToWorldProblem}
          />
        )}
      </main>

      <footer className="border-t border-slate-800/70 bg-[#05080f]/80 px-6 py-2.5 text-center text-[11px] text-slate-500">
        <span>
          Between the Atoms of Consciousness · Built randomly at a Google event on their PC · Distributed Neuromorphic Simulation (Kurzweil PRTM · L1–L6 BAC · AMPA/NMDA/GABA)
        </span>
        <span className="mx-2 text-slate-700">|</span>
        <a
          href="./atomsofconsciousness-source.zip"
          download="between-the-atoms-of-consciousness-src.zip"
          className="font-mono-tech text-sky-400 underline decoration-sky-500/40 underline-offset-2 hover:text-sky-300"
        >
          MIT Open Source · Download Source & Data (.zip)
        </a>
      </footer>
    </div>
  );
}
