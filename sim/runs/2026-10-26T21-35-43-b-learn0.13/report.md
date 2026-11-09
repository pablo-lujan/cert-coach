# Sim run — persona b (Databricks analyst with engineering background)

cert `DATABRICKSDA` · learn=0.13 · 20 seeds · 3 sessions × 80 questions · **0 LLM calls**

## Calibration (what readiness claims vs what is true)

| metric | value |
|---|---:|
| coach readiness (mean) | 0.6864 |
| true expected accuracy (mean) | 0.7235 |
| bias (coach − truth) | **-0.0371** ± 0.0483 |
| mean absolute error | 0.0468 |
| coverage (mean) | 0.889 |

## When the coach announced "ready"

- no run reached the gate — the coach never claimed ready, so there is nothing to over-claim

## Bias by coverage

| coverage | checkpoints | bias |
|---|---:|---:|
| 0-40% | 90 | -0.0858 |
| 40-60% | 85 | -0.0413 |
| 60-80% | 153 | -0.0468 |
| 80-101% | 152 | -0.0393 |

Persona prediction: A working probe/practice run should surface genie, securing_data and dashboards as the weakest domains. If the coach reports executing_queries or data_modeling as weakest, its blueprint weighting or node mapping is wrong.
