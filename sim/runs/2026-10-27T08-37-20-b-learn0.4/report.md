# Sim run — persona b (Databricks analyst with engineering background)

cert `DATABRICKSDA` · learn=0.4 · 20 seeds · 3 sessions × 80 questions · **0 LLM calls**

## Calibration (what readiness claims vs what is true)

| metric | value |
|---|---:|
| coach readiness (mean) | 0.776 |
| true expected accuracy (mean) | 0.8328 |
| bias (coach − truth) | **-0.0568** ± 0.0527 |
| mean absolute error | 0.061 |
| coverage (mean) | 0.89 |

## When the coach announced "ready"

- 3/20 runs (15%) reached the gate
- true expected accuracy at that moment: **0.801** (worst 0.7857)

## Bias by coverage

| coverage | checkpoints | bias (vs all items) | bias (vs seen items) |
|---|---:|---:|
| 0-40% | 88 | -0.0314 | -0.0862 |
| 40-60% | 78 | -0.0679 | -0.0937 |
| 60-80% | 148 | -0.0741 | -0.0858 |
| 80-101% | 166 | -0.0549 | -0.0595 |

Persona prediction: A working probe/practice run should surface genie, securing_data and dashboards as the weakest domains. If the coach reports executing_queries or data_modeling as weakest, its blueprint weighting or node mapping is wrong.
