# Between the Atoms of Consciousness

> *Built and open-sourced randomly at a Google event on their PC (December 16, 2026).*

**Live App:** https://bentleymoon.github.io/atomsofconsciousness/  
**Open-Source Repository:** https://github.com/BentleyMoon/atomsofconsciousness  
**Simulation results and settings:** [`data/eval-benchmark-report.md`](./data/eval-benchmark-report.md) · [`data/eval-benchmark-results.json`](./data/eval-benchmark-results.json) · [`data/neurochemical-presets-and-architecture.json`](./data/neurochemical-presets-and-architecture.json)

An interactive open-source neuromorphic architecture observatory and simulated-world research benchmark combining **Ray Kurzweil's Pattern Recognition Theory of Mind (PRTM)** from *How to Create a Mind* with **anatomical cortical laminar structure** and **biophysical neurochemistry**.

## What the scores mean

The balanced profile passed 10 of 12 tasks in the saved run. Each task uses three fixed seeds. A task passes if at least two runs meet its verification rule or the three accuracy scores average at least 0.88. The example output comes from the highest-scoring seed. The proof tasks use supplied steps and score progress through them. No external proof checker runs.

The simulator assigns 22 picojoules to each simulated event and assumes 0.42 microjoules per allowed step for the comparison. The displayed ratio divides this fixed comparison budget by simulated energy. A profile that stops early can have a high ratio even when it fails tasks. The simulator measures neither hardware power nor human cognition.

## Architecture & Scientific Foundations

- **Distributed 6-Tier Kurzweil PRTM Hierarchy** (`src/engine/prtmEngine.ts`):
  - 28 specialized cortical columns across 6 hierarchical tiers (Thalamic Sensory/Symbolic Relay → Primary Features → Structural Motifs → Operators & Laws → Executive Reasoning → Global Conscious Workspace) + 6 subcortical nuclei (VTA/SNc, Basal Forebrain, Locus Coeruleus, Dorsal Raphe, Hippocampus CA1/CA3, Basal Ganglia).
  - Bidirectional message passing: bottom-up sensory evidence (`L4 → L2/3`), top-down contextual expectations (`L6 → L1` apical tufts), L5 thick-tufted BAC coincidence detection, lateral GABAergic winner-take-all competition, and hippocampal conceptual chunk consolidation.
- **Biophysical Synaptic & Neurochemical Engine** (`src/engine/neurochemistry.ts`):
  - Conductance-based pyramidal membrane dynamics with AMPA, Jahr & Stevens voltage-dependent NMDA Mg²⁺ block $B(V)$, and GABA_A currents.
  - Three-factor STDP plasticity gated by phasic Dopamine Reward Prediction Error (RPE) and Acetylcholine precision.
  - Interactive neuromodulatory control over Glutamate, GABA, Dopamine (DA), Acetylcholine (ACh), Norepinephrine (NE), Serotonin (5-HT), extracellular Mg²⁺, and astrocytic ATP/lactate reserve — governing emergent edge-of-chaos criticality ($\sigma \approx 1.0$).
- **Simulated Research World & Capstone Eval Suite** (`src/engine/worldProblems.ts`, `src/engine/neuromorphicSolver.ts`, `src/engine/evalHarness.ts`):
  - **12 verifiable mathematical and scientific tasks across 4 domains**:
    1. *Symbolic Physics & Law Discovery*: Damped Harmonic Oscillator ODE, Inverse-Square Orbital Gravity, Nonlinear Pendulum Hamiltonian.
    2. *Proof-step selection*: Euler Planar Graph Invariant ($V - E + F = 2$), Cubic Modular Congruence ($n^3 - n \equiv 0 \pmod 6$), Cauchy-Schwarz Inner Product Bound.
    3. *Causal Wave & Field World Lab*: Dual-Slit Constructive Focus, Bipartite Resonant Cavity Coupling, Destructive Anti-Node Shielding.
    4. *Combinatorial & Biophysical Optimization*: 14-mer & 16-mer 2D HP Protein Lattice Folding and a 10-variable / 44-clause phase-transition 3-SAT solver.
  - Automated multi-seed ablation benchmark suite comparing the Balanced Neuromorphic Mind against Feedforward-Only (Kurzweil top-down lesion), Dopamine Depletion, Low-GABA Excitotoxicity, and ATP Exhaustion profiles, with Markdown & JSON report export.

## Local Development

```bash
npm ci
npm test
npm run dev
```

The test repeats the 216 seeded simulations, compares the 72 task summaries and checks the Markdown report. It allows an absolute difference of 1e-10 for floating-point values. The archived numbers remain available in [the data directory](data/README.md).

## Production Build & Subpath Deployment (`/atomsofconsciousness`)

This project is configured with relative asset paths (`base: './'` in `vite.config.ts`), so `dist/` deploys cleanly both at root (`/`) and under `/atomsofconsciousness/` (for example on GitHub Pages at `https://<username>.github.io/atomsofconsciousness/`).

```bash
npm run build
```

A GitHub Actions workflow is included in `.github/workflows/deploy-pages.yml` to automatically build and publish to GitHub Pages on pushes to `main`.

## License

Released under the [MIT License](./LICENSE).
