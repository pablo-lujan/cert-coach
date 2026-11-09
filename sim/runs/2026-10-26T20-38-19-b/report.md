# Sim run — persona b (Databricks analyst with engineering background)

cert `DATABRICKSDA` · 3 seeds · 1 sessions × 20 questions · **0 LLM calls**

## Calibration (what readiness claims vs what is true)

| metric | value |
|---|---:|
| coach readiness (mean) | 0.4908 |
| true expected accuracy (mean) | 0.591 |
| bias (coach − truth) | **-0.1002** ± 0.1412 |
| mean absolute error | 0.1417 |
| coverage (mean) | 0.198 |

## When the coach announced "ready"

- no run reached the gate — the coach never claimed ready, so there is nothing to over-claim

## Bias by coverage

| coverage | checkpoints | bias |
|---|---:|---:|
| 0-40% | 6 | -0.187 |
| 40-60% | 0 | 0 |
| 60-80% | 0 | 0 |
| 80-101% | 0 | 0 |

Persona prediction: A working probe/practice run should surface genie, securing_data and dashboards as the weakest domains. If the coach reports executing_queries or data_modeling as weakest, its blueprint weighting or node mapping is wrong.
