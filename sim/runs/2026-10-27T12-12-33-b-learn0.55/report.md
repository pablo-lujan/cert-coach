# Sim run — persona b (Databricks analyst with engineering background)

cert `DATABRICKSDA` · learn=0.55 · 20 seeds · 3 sessions × 80 questions · **0 LLM calls**

## Calibration (what readiness claims vs what is true)

| metric | value |
|---|---:|
| coach readiness (mean) | 0.7982 |
| true expected accuracy (mean) | 0.8575 |
| bias (coach − truth) | **-0.0594** ± 0.0264 |
| mean absolute error | 0.0594 |
| coverage (mean) | 0.892 |

## When the coach announced "ready"

- 1/20 runs (5%) reached the gate
- true expected accuracy at that moment: **0.8469** (worst 0.8469)

## Bias by coverage

| coverage | checkpoints | bias (vs all items) | bias (vs seen items) |
|---|---:|---:|
| 0-40% | 84 | 0.0719 | 0.0047 |
| 40-60% | 82 | -0.0132 | -0.0478 |
| 60-80% | 151 | -0.0411 | -0.0586 |
| 80-101% | 163 | -0.0519 | -0.0582 |

Persona prediction: A working probe/practice run should surface genie, securing_data and dashboards as the weakest domains. If the coach reports executing_queries or data_modeling as weakest, its blueprint weighting or node mapping is wrong.
