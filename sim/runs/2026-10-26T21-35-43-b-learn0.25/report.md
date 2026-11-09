# Sim run — persona b (Databricks analyst with engineering background)

cert `DATABRICKSDA` · learn=0.25 · 20 seeds · 3 sessions × 80 questions · **0 LLM calls**

## Calibration (what readiness claims vs what is true)

| metric | value |
|---|---:|
| coach readiness (mean) | 0.7298 |
| true expected accuracy (mean) | 0.7875 |
| bias (coach − truth) | **-0.0577** ± 0.0459 |
| mean absolute error | 0.0596 |
| coverage (mean) | 0.891 |

## When the coach announced "ready"

- no run reached the gate — the coach never claimed ready, so there is nothing to over-claim

## Bias by coverage

| coverage | checkpoints | bias |
|---|---:|---:|
| 0-40% | 85 | -0.0908 |
| 40-60% | 79 | -0.0603 |
| 60-80% | 153 | -0.0517 |
| 80-101% | 163 | -0.0575 |

Persona prediction: A working probe/practice run should surface genie, securing_data and dashboards as the weakest domains. If the coach reports executing_queries or data_modeling as weakest, its blueprint weighting or node mapping is wrong.
