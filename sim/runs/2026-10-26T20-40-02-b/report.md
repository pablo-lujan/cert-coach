# Sim run — persona b (Databricks analyst with engineering background)

cert `DATABRICKSDA` · 20 seeds · 1 sessions × 50 questions · **0 LLM calls**

## Calibration (what readiness claims vs what is true)

| metric | value |
|---|---:|
| coach readiness (mean) | 0.5761 |
| true expected accuracy (mean) | 0.6217 |
| bias (coach − truth) | **-0.0457** ± 0.0735 |
| mean absolute error | 0.0637 |
| coverage (mean) | 0.421 |

## When the coach announced "ready"

- no run reached the gate — the coach never claimed ready, so there is nothing to over-claim

## Bias by coverage

| coverage | checkpoints | bias |
|---|---:|---:|
| 0-40% | 85 | -0.0818 |
| 40-60% | 15 | -0.0599 |
| 60-80% | 0 | 0 |
| 80-101% | 0 | 0 |

Persona prediction: A working probe/practice run should surface genie, securing_data and dashboards as the weakest domains. If the coach reports executing_queries or data_modeling as weakest, its blueprint weighting or node mapping is wrong.
