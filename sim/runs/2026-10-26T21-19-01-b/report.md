# Sim run — persona b (Databricks analyst with engineering background)

cert `DATABRICKSDA` · 60 seeds · 3 sessions × 80 questions · **0 LLM calls**

## Calibration (what readiness claims vs what is true)

| metric | value |
|---|---:|
| coach readiness (mean) | 0.6853 |
| true expected accuracy (mean) | 0.7234 |
| bias (coach − truth) | **-0.0381** ± 0.0517 |
| mean absolute error | 0.0454 |
| coverage (mean) | 0.882 |

## When the coach announced "ready"

- no run reached the gate — the coach never claimed ready, so there is nothing to over-claim

## Bias by coverage

| coverage | checkpoints | bias |
|---|---:|---:|
| 0-40% | 260 | -0.075 |
| 40-60% | 244 | -0.0343 |
| 60-80% | 458 | -0.0357 |
| 80-101% | 478 | -0.0339 |

Persona prediction: A working probe/practice run should surface genie, securing_data and dashboards as the weakest domains. If the coach reports executing_queries or data_modeling as weakest, its blueprint weighting or node mapping is wrong.
