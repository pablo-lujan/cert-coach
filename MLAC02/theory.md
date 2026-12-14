# MLA-C02 — AWS Certified Machine Learning Engineer - Associate

> Living theory reference generated from `dag.json`. Each section heading is the anchor the coach uses to teach into a gap. Node summaries are the minimum viable explanation; deepen a section with cited sources before teaching it, never from memory.

- **Blueprint source:** https://docs.aws.amazon.com/aws-certification/latest/machine-learning-engineer-associate-02/machine-learning-engineer-associate-02.html
- **Verified:** 2026-12-14
- **Exam:** 170 minutes, passing 720/1000 (unofficial scale), formats: multiple-choice, multiple-response

## Domain: Data Preparation for ML and AI (28–28%)

**What the exam asks**

- Task 1.1: Collect and store data (extract from S3/EBS/EFS/RDS/DynamoDB/OpenSearch; storage decisions on cost, performance, structure and compliance; streaming ingestion with Kinesis, Flink, Kafka; formats Parquet/JSON/CSV/ORC; merge from multiple sources; configure vector databases; ingest text, image and audio; ingest into SageMaker Feature Store).
- Task 1.2: Perform data transformation, feature engineering and pre-processing (Glue, Glue DataBrew, Spark on EMR, Data Wrangler; Feature Store features; streaming transforms with Lambda and Spark; scaling/standardization/binning/log/normalization; embedding models; tokenization and augmentation; prepare documents for RAG with chunking and metadata; mask/redact/anonymize; prepare data for fine-tuning, continuous pre-training and distillation).
- Task 1.3: Validate data quality and manage bias (DataBrew, Glue Data Quality; label and annotate; identify and mitigate bias with dataset splitting, shuffling, augmentation; bias metrics across numeric, text and image assets; resolve class imbalance; validate prompt-response pairs and content safety; clean data — outliers, missing values, deduplication).

**Roots (unconditional truths):** `data_collect_store`

### data_collect_store — Collect and store data for ML and AI

- **Node:** `data_collect_store` · **Type:** unconditional truth · **Depends on:** nothing (root)

Getting data in and keeping it where the model can read it: which source service to pull from, which storage service and format fit the access pattern, and how streaming data arrives. The exam decides here on cost, performance, structure and compliance — not on habit.

Source: <https://docs.aws.amazon.com/aws-certification/latest/machine-learning-engineer-associate-02/machine-learning-engineer-associate-02-domain1.html>

### data_transform_features — Transform data and engineer features

- **Node:** `data_transform_features` · **Type:** derived · **Depends on:** `data_collect_store`

Turning raw records into model-ready features: cleaning, scaling, encoding and splitting, done with Glue, Glue DataBrew, Spark on Amazon EMR or SageMaker Data Wrangler, with features held and served from SageMaker Feature Store. Streaming transforms use Lambda or Spark.

Source: <https://docs.aws.amazon.com/sagemaker/latest/dg/data-wrangler.html>

### data_embeddings_rag_prep — Embeddings and preparing documents for RAG

- **Node:** `data_embeddings_rag_prep` · **Type:** derived · **Depends on:** `data_transform_features`

The AI-specific half of data preparation: turning text and images into embeddings, and splitting source documents into chunks with metadata so a retrieval system can find them. Chunking strategy and metadata quality decide retrieval quality before any model is chosen.

Source: <https://docs.aws.amazon.com/bedrock/latest/userguide/knowledge-base.html>

### vector_stores — Vector databases and indexes

- **Node:** `vector_stores` · **Type:** derived · **Depends on:** `data_collect_store`

Where embeddings live and how they are searched: Amazon OpenSearch Service, Amazon RDS with pgvector, or object storage, chosen on scale, latency and cost. The exam tests matching the vector store to the retrieval requirement, not naming a favourite.

Source: <https://docs.aws.amazon.com/opensearch-service/latest/developerguide/vector-search.html>

### data_validate_bias — Validate data quality and manage bias

- **Node:** `data_validate_bias` · **Type:** derived · **Depends on:** `data_transform_features`

Proving the data is fit to train on, and correcting the ways it is not: quality rules, labelling and annotation, class imbalance, and the bias metrics that apply to numeric, text and image data. For AI training data this includes prompt-response pair validation and content safety screening.

Source: <https://docs.aws.amazon.com/glue/latest/dg/glue-data-quality.html>

---

## Domain: ML Model and Foundation Model (FM) Development (24–24%)

**What the exam asks**

- Task 2.1: Choose appropriate modeling approaches for ML and AI solutions (select FMs in Amazon Bedrock; fine-tuning strategies; compare models, GenAI models, algorithms and solution templates; tradeoffs between custom, managed, pre-trained and FMs; select RAG architecture patterns; performance vs training time vs cost; AWS AI services such as Textract, Rekognition, Comprehend, Transcribe).
- Task 2.2: Train, fine-tune and customize models (SageMaker AI built-in algorithms and script mode; hyperparameter optimization with SageMaker AMT; early stopping and distributed training; prevent overfitting, underfitting and catastrophic forgetting; ensembles; epochs, steps, batch size; task-specific prompt engineering and fine-tuning; optimize retrieval components and embedding models).
- Task 2.3: Analyze and evaluate the performance of ML and AI systems (reproducible experiments with MLflow on SageMaker AI, Bedrock evaluations and Prompt Management; baselines and drift detection; shadow vs production variants; explain model outputs; debug convergence; evaluation for traditional ML and GenAI; human-in-the-loop evaluation; NLP metrics BLEU, ROUGE, BERTScore, semantic similarity; LLM-as-a-judge; RAG retrieval-accuracy monitoring).

**Roots (unconditional truths):** none

### modeling_approach — Choose a modeling approach

- **Node:** `modeling_approach` · **Type:** derived · **Depends on:** `data_validate_bias`

Deciding what kind of model the problem needs before training anything: a managed AI service, a pre-trained foundation model, a SageMaker built-in algorithm, or a custom model. The trade is interpretability, latency, domain fit and cost against the effort of building.

Source: <https://docs.aws.amazon.com/aws-certification/latest/machine-learning-engineer-associate-02/machine-learning-engineer-associate-02-domain2.html>

### foundation_models_bedrock — Foundation models and Amazon Bedrock

- **Node:** `foundation_models_bedrock` · **Type:** derived · **Depends on:** `modeling_approach`

Choosing a foundation model from Amazon Bedrock and deciding how far to customize it: prompt engineering, retrieval augmentation, fine-tuning or continued pre-training. The exam asks which customisation level fits the requirement and the budget.

Source: <https://docs.aws.amazon.com/bedrock/latest/userguide/what-is-bedrock.html>

### rag_patterns — Retrieval Augmented Generation patterns

- **Node:** `rag_patterns` · **Type:** derived · **Depends on:** `foundation_models_bedrock`, `data_embeddings_rag_prep`

Grounding a foundation model in your own content: retrieve relevant chunks, then generate. The exam distinguishes the RAG architecture patterns and when each is appropriate, and asks how retrieval is optimised and monitored.

Source: <https://docs.aws.amazon.com/bedrock/latest/userguide/knowledge-base.html>

### train_finetune — Train and fine-tune models

- **Node:** `train_finetune` · **Type:** derived · **Depends on:** `modeling_approach`

Running the training job: SageMaker built-in algorithms or script mode with a supported framework, the hyperparameters that steer it, and the techniques that cut time or size. Overfitting, underfitting and catastrophic forgetting are prevented here, not discovered later.

Source: <https://docs.aws.amazon.com/sagemaker/latest/dg/whatis.html>

### hyperparameter_tuning — Hyperparameter tuning

- **Node:** `hyperparameter_tuning` · **Type:** derived · **Depends on:** `train_finetune`

Searching the hyperparameter space instead of guessing: random search versus Bayesian optimisation, and how SageMaker automatic model tuning runs the trials. The exam asks which strategy fits a budget and a search space.

Source: <https://docs.aws.amazon.com/sagemaker/latest/dg/automatic-model-tuning.html>

### evaluate_models — Evaluate model performance

- **Node:** `evaluate_models` · **Type:** derived · **Depends on:** `train_finetune`

Measuring whether the model is good, and explaining why: the metrics for a given problem (F1, precision, recall, RMSE, ROC/AUC), baselines, overfitting detection and convergence debugging, plus the tools that expose how a model reached an output.

Source: <https://docs.aws.amazon.com/sagemaker/latest/dg/clarify-fairness-and-explainability.html>

### genai_evaluation — Evaluate generative AI and RAG systems

- **Node:** `genai_evaluation` · **Type:** derived · **Depends on:** `evaluate_models`

Evaluating systems where there is no single right answer: NLP metrics such as BLEU, ROUGE and BERTScore, semantic similarity, human-in-the-loop review, and LLM-as-a-judge. For RAG the retrieval itself is measured, not only the generated text.

Source: <https://docs.aws.amazon.com/bedrock/latest/userguide/evaluation.html>

---

## Domain: Deployment and Orchestration of ML and AI Workflows (24–24%)

**What the exam asks**

- Task 3.1: Manage deployment infrastructure for ML and AI model types (select compute environments and deployment targets; orchestrators and multi-model or multi-container strategies; real-time vs batch inference; FM deployment options; deploy externally built models via SageMaker AI or Bedrock Custom Model Import; deploy and configure agents, tool integration and agent communication protocols; FM hosting and resource allocation; RAG system configuration such as retrieval strategies and reranking).
- Task 3.2: Provision and configure resources for ML and AI workloads (on-demand vs provisioned; automate provisioning with communication between stacks; build and maintain containers; SageMaker AI endpoints inside a VPC; deploy programmatically with the SageMaker SDK, CLI and Boto3; auto-scaling metrics; Bedrock knowledge bases with vector databases and document indexing; retrieval pipelines; agent state management; GPU resource scaling; agentic workflow infrastructure).
- Task 3.3: Implement automated orchestration and CI/CD pipelines for MLOps and AI workloads (automated deployment strategies and rollback; CodeBuild, CodeCommit, CodeDeploy, CodePipeline, CodeConnections; training and inference jobs; automated testing in pipelines; re-training mechanisms; model versions with SageMaker Model Registry and MLflow on SageMaker AI; prompt management; agent deployment pipelines and versioning; AI model testing and prompt testing; FM deployment automation with fine-tuned model versioning; RAG and knowledge-base refresh orchestration).

**Roots (unconditional truths):** none

### deployment_infra — Choose deployment infrastructure and inference options

- **Node:** `deployment_infra` · **Type:** derived · **Depends on:** `evaluate_models`

Serving the model: real-time, serverless, asynchronous or batch endpoints, the compute that backs them, and the deployment strategy (versioning, rollback, canary, blue/green). The exam weighs latency, throughput, cost and the model type against the endpoint option.

Source: <https://docs.aws.amazon.com/aws-certification/latest/machine-learning-engineer-associate-02/machine-learning-engineer-associate-02-domain3.html>

### fm_agents_deploy — Deploy foundation models and agents

- **Node:** `fm_agents_deploy` · **Type:** derived · **Depends on:** `deployment_infra`, `foundation_models_bedrock`

Operationalising generative AI: hosting a foundation model with the right throughput, importing a custom model, and deploying agents that call tools. Agents add state, communication protocols and failure modes that a plain endpoint does not have.

Source: <https://docs.aws.amazon.com/bedrock/latest/userguide/agents.html>

### provision_resources — Provision and configure resources

- **Node:** `provision_resources` · **Type:** derived · **Depends on:** `deployment_infra`

Standing the infrastructure up repeatably: infrastructure as code, containers, endpoints inside a VPC, programmatic deployment, and auto scaling driven by the right metric. For AI workloads this includes GPU capacity and knowledge-base storage.

Source: <https://docs.aws.amazon.com/aws-certification/latest/machine-learning-engineer-associate-02/machine-learning-engineer-associate-02-domain3.html>

### cicd_orchestration — CI/CD and automated orchestration

- **Node:** `cicd_orchestration` · **Type:** derived · **Depends on:** `provision_resources`

Automating the pipeline end to end: SageMaker Pipelines and Step Functions to orchestrate, CodePipeline/CodeBuild/CodeDeploy to build and ship, and a model registry to make versions auditable. The exam asks which service automates which stage.

Source: <https://docs.aws.amazon.com/codepipeline/latest/userguide/welcome.html>

---

## Domain: Operating, Monitoring, and Securing ML and AI Solutions (24–24%)

**What the exam asks**

- Task 4.1: Monitor ML and AI model inference and performance (CloudWatch generative AI observability, Bedrock Model Evaluation and drift detection; detect anomalies in data processing and inference; detect distribution change; A/B testing in production; monitor agent performance and coordination failures, truncated streaming and tool failures; AI-specific FM performance monitoring).
- Task 4.2: Optimize and manage ML and AI infrastructure costs and performance (select inference instance families; troubleshoot with CloudWatch, Bedrock AgentCore Observability and X-Ray; dashboards; optimize capacity for cost, performance and reliability; cost tools and quotas; purchasing options; cost implications of FM inference; agent resource consumption; manage FM inference cost with usage optimization; token usage, embedding computation and vector storage cost patterns).
- Task 4.3: Secure ML and AI workloads and model endpoints (scan pipelines for code and image vulnerabilities with CodeGuru and Inspector; least-privilege access to ML and AI artifacts; IAM policies and roles; monitoring, auditing, compliance and logging with CloudTrail and AWS Config; troubleshoot security issues; VPCs, subnets and security groups; identify and mitigate security risks; select credential types for FM access; safeguards and sensitive-data protection with Amazon Bedrock Guardrails).

**Roots (unconditional truths):** none

### monitor_inference — Monitor model inference and detect drift

- **Node:** `monitor_inference` · **Type:** derived · **Depends on:** `deployment_infra`

Watching a live model: data quality and model quality drift, distribution change, and A/B comparison of variants. For generative AI this extends to token-level observability and agent behaviour — coordination failures, truncated streaming and tool failures.

Source: <https://docs.aws.amazon.com/sagemaker/latest/dg/model-monitor.html>

### cost_performance — Optimize cost and performance

- **Node:** `cost_performance` · **Type:** derived · **Depends on:** `provision_resources`

Making the running system cheaper without making it worse: rightsizing instance families, choosing purchasing options, tracking spend, and — for AI — watching token usage, embedding computation and vector storage. Inference Recommender exists to answer the instance question with data.

Source: <https://docs.aws.amazon.com/sagemaker/latest/dg/inference-recommender.html>

### security_iam_vpc — Secure ML and AI workloads

- **Node:** `security_iam_vpc` · **Type:** derived · **Depends on:** `deployment_infra`

Who may touch the model and the data: least-privilege IAM roles and policies, network isolation with VPCs, subnets and security groups, and the audit trail from CloudTrail and AWS Config. Pipeline images are scanned for vulnerabilities before they ship.

Source: <https://docs.aws.amazon.com/aws-certification/latest/machine-learning-engineer-associate-02/machine-learning-engineer-associate-02-domain4.html>

### responsible_ai_guardrails — Responsible AI safeguards and guardrails

- **Node:** `responsible_ai_guardrails` · **Type:** derived · **Depends on:** `security_iam_vpc`, `fm_agents_deploy`

Keeping the AI system inside policy: filtering harmful input and output, protecting sensitive data, and applying responsible-AI controls across both traditional ML and generative AI. Guardrails sit in front of the model, not inside it.

Source: <https://docs.aws.amazon.com/bedrock/latest/userguide/guardrails.html>

---

## Coverage gaps in the question bank

Nodes with no mapped questions are not necessarily unimportant; they are places where the bank cannot measure you. The coach must generate variants or ask you to top up the bank.

- `data_collect_store` — Collect and store data for ML and AI
- `data_transform_features` — Transform data and engineer features
- `data_embeddings_rag_prep` — Embeddings and preparing documents for RAG
- `vector_stores` — Vector databases and indexes
- `data_validate_bias` — Validate data quality and manage bias
- `modeling_approach` — Choose a modeling approach
- `foundation_models_bedrock` — Foundation models and Amazon Bedrock
- `rag_patterns` — Retrieval Augmented Generation patterns
- `train_finetune` — Train and fine-tune models
- `hyperparameter_tuning` — Hyperparameter tuning
- `evaluate_models` — Evaluate model performance
- `genai_evaluation` — Evaluate generative AI and RAG systems
- `deployment_infra` — Choose deployment infrastructure and inference options
- `fm_agents_deploy` — Deploy foundation models and agents
- `provision_resources` — Provision and configure resources
- `cicd_orchestration` — CI/CD and automated orchestration
- `monitor_inference` — Monitor model inference and detect drift
- `cost_performance` — Optimize cost and performance
- `security_iam_vpc` — Secure ML and AI workloads
- `responsible_ai_guardrails` — Responsible AI safeguards and guardrails
