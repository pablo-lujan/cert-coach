# Sim run — persona b (Databricks analyst with engineering background)

cert `DATABRICKSDA` · learn=0.4 · 20 seeds · 3 sessions × 80 questions · **0 LLM calls**

## Calibration (what readiness claims vs what is true)

| metric | value |
|---|---:|
| coach readiness (mean) | 0.762 |
| true expected accuracy (mean) | 0.8299 |
| bias (coach − truth) | **-0.0679** ± 0.026 |
| mean absolute error | 0.0679 |
| coverage (mean) | 0.898 |

## When the coach announced "ready"

- no run reached the gate — the coach never claimed ready, so there is nothing to over-claim

## Bias by coverage

| coverage | checkpoints | bias (vs all items) | bias (vs seen items) |
|---|---:|---:|
| 0-40% | 84 | 0.0375 | -0.0182 |
| 40-60% | 81 | -0.036 | -0.0627 |
| 60-80% | 148 | -0.048 | -0.0627 |
| 80-101% | 167 | -0.0584 | -0.0636 |

Persona prediction: A working probe/practice run should surface genie, securing_data and dashboards as the weakest domains. If the coach reports executing_queries or data_modeling as weakest, its blueprint weighting or node mapping is wrong.
