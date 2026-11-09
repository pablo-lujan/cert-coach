# Sim run — persona b (Databricks analyst with engineering background)

cert `DATABRICKSDA` · learn=0.55 · 20 seeds · 3 sessions × 80 questions · **0 LLM calls**

## Calibration (what readiness claims vs what is true)

| metric | value |
|---|---:|
| coach readiness (mean) | 0.7924 |
| true expected accuracy (mean) | 0.8576 |
| bias (coach − truth) | **-0.0652** ± 0.0284 |
| mean absolute error | 0.0655 |
| coverage (mean) | 0.891 |

## When the coach announced "ready"

- 1/20 runs (5%) reached the gate
- true expected accuracy at that moment: **0.8358** (worst 0.8358)

## Bias by coverage

| coverage | checkpoints | bias (vs all items) | bias (vs seen items) |
|---|---:|---:|
| 0-40% | 86 | 0.0554 | -0.0131 |
| 40-60% | 86 | -0.0281 | -0.0616 |
| 60-80% | 160 | -0.0537 | -0.0687 |
| 80-101% | 148 | -0.0534 | -0.0586 |

Persona prediction: A working probe/practice run should surface genie, securing_data and dashboards as the weakest domains. If the coach reports executing_queries or data_modeling as weakest, its blueprint weighting or node mapping is wrong.
