# Sim run — persona b (Databricks analyst with engineering background)

cert `DATABRICKSDA` · learn=0.4 · 20 seeds · 3 sessions × 80 questions · **0 LLM calls**

## Calibration (what readiness claims vs what is true)

| metric | value |
|---|---:|
| coach readiness (mean) | 0.7945 |
| true expected accuracy (mean) | 0.8325 |
| bias (coach − truth) | **-0.038** ± 0.0514 |
| mean absolute error | 0.0509 |
| coverage (mean) | 0.883 |

## When the coach announced "ready"

- 4/20 runs (20%) reached the gate
- true expected accuracy at that moment: **0.8234** (worst 0.8166)

## Bias by coverage

| coverage | checkpoints | bias |
|---|---:|---:|
| 0-40% | 85 | -0.0287 |
| 40-60% | 91 | -0.0619 |
| 60-80% | 156 | -0.0615 |
| 80-101% | 148 | -0.0451 |

Persona prediction: A working probe/practice run should surface genie, securing_data and dashboards as the weakest domains. If the coach reports executing_queries or data_modeling as weakest, its blueprint weighting or node mapping is wrong.
