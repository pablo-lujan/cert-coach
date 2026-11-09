# Sim run — persona b (Databricks analyst with engineering background)

cert `DATABRICKSDA` · learn=0.4 · 20 seeds · 3 sessions × 80 questions · **0 LLM calls**

## Calibration (what readiness claims vs what is true)

| metric | value |
|---|---:|
| coach readiness (mean) | 0.7531 |
| true expected accuracy (mean) | 0.8268 |
| bias (coach − truth) | **-0.0737** ± 0.0312 |
| mean absolute error | 0.0737 |
| coverage (mean) | 0.874 |

## When the coach announced "ready"

- no run reached the gate — the coach never claimed ready, so there is nothing to over-claim

## Bias by coverage

| coverage | checkpoints | bias (vs all items) | bias (vs seen items) |
|---|---:|---:|
| 0-40% | 84 | 0.0554 | 0.0043 |
| 40-60% | 83 | -0.0278 | -0.0557 |
| 60-80% | 158 | -0.0506 | -0.0634 |
| 80-101% | 155 | -0.069 | -0.0751 |

Persona prediction: A working probe/practice run should surface genie, securing_data and dashboards as the weakest domains. If the coach reports executing_queries or data_modeling as weakest, its blueprint weighting or node mapping is wrong.
