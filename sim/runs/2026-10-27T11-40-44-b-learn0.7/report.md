# Sim run — persona b (Databricks analyst with engineering background)

cert `DATABRICKSDA` · learn=0.7 · 20 seeds · 3 sessions × 80 questions · **0 LLM calls**

## Calibration (what readiness claims vs what is true)

| metric | value |
|---|---:|
| coach readiness (mean) | 0.808 |
| true expected accuracy (mean) | 0.8723 |
| bias (coach − truth) | **-0.0643** ± 0.024 |
| mean absolute error | 0.0643 |
| coverage (mean) | 0.882 |

## When the coach announced "ready"

- 1/20 runs (5%) reached the gate
- true expected accuracy at that moment: **0.8334** (worst 0.8334)

## Bias by coverage

| coverage | checkpoints | bias (vs all items) | bias (vs seen items) |
|---|---:|---:|
| 0-40% | 83 | 0.0434 | -0.0407 |
| 40-60% | 82 | -0.0384 | -0.0802 |
| 60-80% | 164 | -0.0531 | -0.072 |
| 80-101% | 151 | -0.0532 | -0.0614 |

Persona prediction: A working probe/practice run should surface genie, securing_data and dashboards as the weakest domains. If the coach reports executing_queries or data_modeling as weakest, its blueprint weighting or node mapping is wrong.
