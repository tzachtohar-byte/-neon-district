# NEON DISTRICT Alpha 0.71 — Transit validation
Date: 2026-12-18 (Israel). Source: bab8646b54695bd445a459107d246a02269dfb7f. Production deployment: 1e633025b7e346298f72cc7909bc0efb. Previous 0.70.1 retained as a separate Worker and binding.

## Changes
Directed, heading-constrained road-edge pathfinding; no immediate edge reversal or turns over ~106 degrees at graph transitions. Right-hand lane offsets, curved continuous trajectories, static lane checks, validated bay headings. Routes formerly crossing a coastal parking apron or a cargo street obstruction are routed around them. Small airport T-junction apron repairs the pavement gap. Curve speed reduction, look-ahead along the planned path (rather than a straight line), safe boarding dwell, retained collision-checked passing and spacing. Bay arrows, indicators, headlights/rear lamps, handrails, cabin lights and sign pooling fix. Binary search path sampling. Existing save keys and game features preserved; 0.70.1 backup retained. No paid services added.

## Pre-publication test results
All nine lines, both directions, including terminal transfer legs:
| Line | Outbound | Return |
|---|---:|---:|
| 41 | 2328 | 2376 |
| 64 | 4176 | 4150 |
| 7 | 6282 | 6334 |
| 12 | 5555 | 5601 |
| 18 | 5607 | 5558 |
| 24 | 3100 | 3147 |
| 32 | 4035 | 3986 |
| 56 | 2782 | 2790 |
| 83 | 4597 | 4599 |
Total 18 directions, 74 legs including transfers, 77,003 samples at 0.75 m increments. Every stop arrival/departure matches center and expected direction (within 0.03 rad). Zero abrupt >1.8 rad sample turns, zero failed pavement footprint probes, zero static overlaps with bus collision body. Maximum adjacent sample heading change 0.219 radians. The pavement probe is conservative in its sample spacing but not a proof that every continuous full body corner never crosses the pavement edge. Stopped-car passing integration test: completed, no collision, observed minimum front gap 9.43 m before advancing to passing lane. These tests are simulated geometry and a traffic scenario, not all possible inter-vehicle interactions.

## Post-publication browser QA
Permanent /?qa=1 displayed Alpha 0.71 and entered the city. Live QA reported 9 lines, 59 buses, 100 vehicles, connected road graph, no invalid transit routes, 43 job entries, isolated saves. It still reported 24 general city infrastructure issues (6 dead ends, 1 entrance, 1 building/road overlap, 16 sampled sidewalk gaps). These are not all resolved in this release. External avatar model failed to load in this QA environment; lightweight fallback was available. Actual 3D display and real tablet performance not tested because Work lacks WebGL. No claim that every real-time congestion scenario is eliminated. New physical terminal construction and general city texture/facade overhaul not implemented; existing bays and route transfers retained and corrected.
