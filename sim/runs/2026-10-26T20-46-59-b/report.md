# Sim run — persona b (Databricks analyst with engineering background)

cert `DATABRICKSDA` · 60 seeds · 2 sessions × 50 questions · **0 LLM calls**

## Calibration (what readiness claims vs what is true)

| metric | value |
|---|---:|
| coach readiness (mean) | 0.624 |
| true expected accuracy (mean) | 0.6573 |
| bias (coach − truth) | **-0.0332** ± 0.0722 |
| mean absolute error | 0.0657 |
| coverage (mean) | 0.638 |

## When the coach announced "ready"

- no run reached the gate — the coach never claimed ready, so there is nothing to over-claim

## Bias by coverage

| coverage | checkpoints | bias |
|---|---:|---:|
| 0-40% | 258 | -0.0893 |
| 40-60% | 252 | -0.0329 |
| 60-80% | 90 | -0.0364 |
| 80-101% | 0 | 0 |

Persona prediction: A working probe/practice run should surface genie, securing_data and dashboards as the weakest domains. If the coach reports executing_queries or data_modeling as weakest, its blueprint weighting or node mapping is wrong.
