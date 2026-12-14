<!-- origen: ai · 2026-12-14 · intros for the priming screen (docs/plan-2026-11-25/03).
     One short intro per scored area, authored from the official MLA-C02 exam guide
     (docs.aws.amazon.com/aws-certification/latest/machine-learning-engineer-associate-02/).
     The per-node "watch for" rules are compiled automatically from this bank's verified explanations. -->

## data_prep

Everything that happens to data before a model sees it: where it is pulled from, where it is stored, how it is shaped into features, and how you prove it is fit to train on. Expect items that ask you to *choose* — a storage service, a data format, a transformation tool, a chunking strategy, a bias metric — and to justify the choice on cost, performance, structure or compliance. The AI-era additions are the ones to watch: embedding models, vector databases, preparing documents for retrieval, and validating prompt-response pairs.

## model_dev

Choosing what to build and then proving it works. Two families now live side by side: traditional ML (a SageMaker built-in algorithm or a custom model) and foundation models (a model in Amazon Bedrock, tuned by prompt engineering, RAG, fine-tuning or continued pre-training). Expect items that ask which approach fits a requirement, which hyperparameters or tuning strategy to use, and which metric or evaluation method actually answers the question — including the generative-AI metrics (BLEU, ROUGE, BERTScore, LLM-as-a-judge) where there is no single right answer.

## deploy_orchestrate

Getting the model into production and keeping it there. Expect items that match a workload to an inference option (real-time, serverless, asynchronous, batch), a deployment strategy (canary, blue/green, rollback), or a deployment target — and, increasingly, items about hosting foundation models, importing custom models, and deploying agents with their tools and state. The other half is automation: SageMaker Pipelines and the AWS Code* services, a model registry for auditable versions, and prompt management for generative AI.

## operate_secure

The running system: is the model still accurate, and is it safe. Expect items about drift and distribution change, A/B testing and shadow variants, and the generative-AI observability that watches tokens and agents. Cost and performance items ask you to rightsize, pick a purchasing option, or name the tool that measures it (Inference Recommender, Compute Optimizer, Cost Explorer). Security items place a responsibility with IAM, the VPC, CloudTrail or a guardrail — least privilege, network isolation, audit, and responsible-AI safeguards in front of the model.
