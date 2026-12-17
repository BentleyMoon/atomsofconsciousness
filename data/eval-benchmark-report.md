> *Built and open-sourced randomly at a Google event on their PC (December 16, 2026).*

# Between the Atoms of Consciousness — Simulation results

Generated: 2026-12-16T21:06:37.919Z
Benchmark Suite: 12 simulated tasks in four domains

Each task passes if two of three seeds meet the verification rule or mean accuracy reaches 0.88. The example output comes from the best seed. Proof tasks use supplied steps.

Energy uses simulated events at 22 pJ each. The comparison assumes 0.42 µJ per allowed step. The ratio compares the assumed budget with modeled usage. No hardware power was measured.

## Results by profile

| Profile | Overall Score | Task pass rate | Mean Accuracy | Avg Cycles | Branching σ | Modeled energy (µJ) | Assumed budget / model |
|---|---:|---:|---:|---:|---:|---:|---:|
| Balanced Neuromorphic Mind (Full PRTM) | **89/100** | 83% | 92.2% | 22.4 | 1.01 | 1.312 µJ | 155× |
| Ablation · No Top-Down PRTM Feedback | **83/100** | 75% | 86.9% | 28.8 | 1.04 | 1.550 µJ | 131× |
| Ablation · Dopamine Depletion (Low DA) | **78/100** | 58% | 87.3% | 30.8 | 0.84 | 1.399 µJ | 145× |
| Ablation · Low GABA Excitotoxicity | **45/100** | 25% | 54.7% | 32.8 | 1.75 | 2.077 µJ | 98× |
| Ablation · ATP Metabolic Exhaustion | **51/100** | 25% | 63.0% | 36.3 | 0.59 | 0.804 µJ | 252× |
| Custom Active Lab Configuration | **89/100** | 83% | 91.8% | 22.3 | 1.04 | 1.207 µJ | 168× |

## Domain Breakdown (Score / 100)

| Profile | Symbolic Physics | Proof steps | Causal World | Combinatorial Opt |
|---|---:|---:|---:|---:|
| Balanced Mind | 95 | 100 | 87 | 87 |
| No Top-Down | 82 | 96 | 85 | 84 |
| Low Dopamine | 80 | 100 | 88 | 81 |
| Hyper-Glu | 41 | 23 | 85 | 69 |
| Low ATP | 75 | 28 | 71 | 78 |
| Current Lab | 96 | 100 | 89 | 83 |

## Detailed Task Ledger (Balanced Neuromorphic Mind (Full PRTM))

| Domain | Task | Status | Accuracy | Cycles | Best example | Target |
|---|---|---|---:|---:|---|---|
| symbolic-physics | Damped Harmonic Oscillator ODE | **PASS** | 100.0% | 35/44 | `ẍ = -2.13·x - 0.36·v - 0.22·sin(x)` | `ẍ = -2.25·x - 0.35·v` |
| symbolic-physics | Inverse-Square Orbital Gravity | **PASS** | 94.5% | 48/48 | `a(r) = -0.22·1/r - 4.45·1/r²` | `a(r) = -4.50·r⁻²` |
| symbolic-physics | Nonlinear Pendulum Hamiltonian | **PASS** | 90.0% | 24/52 | `H(θ,ω) = 0.50·ω² - 2.82·cos(θ)` | `H(θ,ω) = 0.50·ω² - 3.20·cos(θ)` |
| math-proof | Euler Planar Graph Invariant | **PASS** | 100.0% | 5/16 | `PROVEN (5 verified steps): V − E + F = 2  (Q.E.D.)` | `∀ connected planar G: V − E + F = 2` |
| math-proof | Cubic Modular Congruence Theorem | **PASS** | 100.0% | 6/17 | `PROVEN (5 verified steps): 6 ∣ (n³ − n), i.e., n³ − n ≡ 0 (mod 6)  (Q.E.D.)` | `∀n ∈ ℤ: n³ − n ≡ 0 (mod 6)` |
| math-proof | Cauchy-Schwarz Inner Product Bound | **PASS** | 100.0% | 6/18 | `PROVEN (5 verified steps): |⟨u, v⟩| ≤ ‖u‖·‖v‖  (Q.E.D.)` | `|⟨u, v⟩| ≤ ‖u‖·‖v‖` |
| causal-world | Dual-Slit Constructive Wave Focus | **PASS** | 100.0% | 5/36 | `E1(4,3 φ=2.9) · E2(4,11 φ=3.9) → Coherence 78.5%` | `Phase-matched emitters routed through y∈{3,4,9,10} slits → I(11,7) ≥ 0.80` |
| causal-world | Bipartite Resonant Cavity Coupling | **PARTIAL** | 65.5% | 48/48 | `E1(4,2 φ=4.4) · E2(3,10 φ=3.3) · E3(3,10 φ=3.4) → Coherence 51.4%` | `3-emitter phase lattice coupling (11,3) & (11,10)` |
| causal-world | Destructive Anti-Node Shielding | **PASS** | 96.7% | 20/52 | `E1(1,6 φ=2.2) · E2(3,10 φ=5.5) · E3(1,9 φ=2.2) → Coherence 78.9%` | `Constructive Δφ=0 at (10,9) ∧ Destructive Δφ=π at (10,4)` |
| combinatorial-opt | 2D HP Protein Lattice Folding (14-mer) | **PASS** | 88.9% | 14/50 | `Native Fold E = -6 (6 H–H contacts / opt 6)` | `Min-Energy Self-Avoiding Fold E* = −6 H–H contacts` |
| combinatorial-opt | Rugged HP Protein Core (16-mer) | **PARTIAL** | 71.4% | 56/56 | `Native Fold E = -5 (5 H–H contacts / opt 7)` | `Compact Hydrophobic Core E* = −7 H–H contacts` |
| combinatorial-opt | Phase-Transition 3-SAT Solver | **PASS** | 100.0% | 2/46 | `44/44 clauses SAT · x=[0100100110]` | `44/44 clauses SAT · E(assignment) = 0 conflicts` |