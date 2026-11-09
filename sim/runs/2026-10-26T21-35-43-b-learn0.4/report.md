# Sim run — persona b (Databricks analyst with engineering background)

cert `DATABRICKSDA` · learn=0.4 · 20 seeds · 3 sessions × 80 questions · **0 LLM calls**

## Calibration (what readiness claims vs what is true)

| metric | value |
|---|---:|
| coach readiness (mean) | 0.7707 |
| true expected accuracy (mean) | 0.8312 |
| bias (coach − truth) | **-0.0605** ± 0.0578 |
| mean absolute error | 0.0651 |
| coverage (mean) | 0.876 |

## When the coach announced "ready"

- 3/20 runs (15%) reached the gate
- true expected accuracy at that moment: **0.8187** (worst 0.8046)

## Bias by coverage

| coverage | checkpoints | bias |
|---|---:|---:|
| 0-40% | 88 | -0.1085 |
| 40-60% | 79 | -0.0677 |
| 60-80% | 160 | -0.0662 |
| 80-101% | 153 | -0.0505 |

Persona prediction: A working probe/practice run should surface genie, securing_data and dashboards as the weakest domains. If the coach reports executing_queries or data_modeling as weakest, its blueprint weighting or node mapping is wrong.
