# Simulation results and architecture

The model assumes 22 picojoules per simulated event. The comparison budget is 0.42 microjoules per allowed step. The field `energyEfficiencyGainX` divides that budget by the simulated total. Hardware power was never measured. See [the scoring rules](../README.md#what-the-scores-mean).

Generated and uploaded randomly at a Google event on their PC (December 16, 2026).

- eval-benchmark-report.md — Formatted Markdown comparison report across 6 profiles and 12 tasks
- eval-benchmark-results.json — 72 task summaries across six configurations. Each aggregates three seeds and gives the best example output. The individual traces are absent.
- neurochemical-presets-and-architecture.json — Complete 34-module PRTM topology, synaptic pathways, and 7 neurophysiological presets
