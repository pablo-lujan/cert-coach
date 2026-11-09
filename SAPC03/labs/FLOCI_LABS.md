# Floci labs — hands-on for the rules that don't stick

**Status: draft, not yet executed on this machine.** Docker Desktop is installed but its
service is stopped and there is no AWS CLI, so these commands are written from Floci's
documented interface and must be verified on first run. Lab L0 is the smoke test; if it
passes, the rest will run.

**What Floci is.** A free (MIT) local AWS emulator — the LocalStack-community successor.
Everything answers on `http://localhost:4566` with any non-empty credentials and no AWS
account. Upstream: https://github.com/floci-io/floci · docs: https://floci.io

**Why labs at all.** The stated rules in `prereqs/` and `theory.md` are readable in
minutes and forgettable in a week. These eight exercises make the API accept or refuse
something, which is what converts a memorised rule into a decision you can defend.

---

## Setup (about 5 minutes, once)

1. **Start Docker Desktop** (it is installed; the service is currently stopped).
   Wait until `docker info` answers.
2. **Install the AWS CLI v2** — https://docs.aws.amazon.com/cli/latest/userguide/getting-started-install.html
   `aws --version` must answer.
3. **Run Floci** (either form):

   ```powershell
   # Docker
   docker run -d --name floci -p 4566:4566 -v /var/run/docker.sock:/var/run/docker.sock -u root floci/floci:latest

   # or, with the Floci CLI, no Docker flags to remember
   floci start
   ```

   Services that need real containers (Lambda, RDS, EC2, ECS, EKS, OpenSearch, MSK) use
   the Docker socket; in-process services (S3, DynamoDB, IAM, SQS, SNS, Step Functions,
   CloudFormation, Organizations, Config, KMS) work either way.

4. **Point the CLI at it** (PowerShell):

   ```powershell
   $env:AWS_ENDPOINT_URL = "http://localhost:4566"
   $env:AWS_DEFAULT_REGION = "us-east-1"
   $env:AWS_ACCESS_KEY_ID = "test"
   $env:AWS_SECRET_ACCESS_KEY = "test"
   ```

   Or pass `--endpoint-url http://localhost:4566` on every call. The web console is at
   `http://localhost:4566/_floci/ui` once the sidecar starts.

---

## L0 — Smoke test (must pass before the others)

```powershell
aws s3 mb s3://lab-smoke
aws s3 ls
aws dynamodb create-table --table-name smoke --attribute-definitions AttributeName=pk,AttributeType=S --key-schema AttributeName=pk,KeyType=HASH --billing-mode PAY_PER_REQUEST
aws dynamodb list-tables
```

**Observe:** both lists show your resources. **If this fails,** nothing below works — fix
the engine first.

---

## L1 — Role vs user, and cross-account AssumeRole  → identity_security

The rule: *a workload uses a role; a role has no long-term credentials.* Watch the API
enforce it.

```powershell
aws iam create-role --role-name LabRole --assume-role-policy-document '{"Version":"2012-10-17","Statement":[{"Effect":"Allow","Principal":{"AWS":"arn:aws:iam::111111111111:root"},"Action":"sts:AssumeRole"}]}'
aws iam attach-role-policy --role-name LabRole --policy-arn arn:aws:iam::aws:policy/ReadOnlyAccess

# the trust policy is what makes it assumable — try an un-trusted principal
aws sts assume-role --role-arn arn:aws:iam::000000000000:role/LabRole --role-session-name other
```

**Observe:** `trust policy` decides *who may become it*; the attached policy decides
*what it can then do*. Those are two different documents and questions hinge on which is
wrong. **Trap:** assuming the permission policy controls who can assume the role.

**Multi-account:** Floci treats a 12-digit `AWS_ACCESS_KEY_ID` as the account ID, so
`111111111111` and `222222222222` are separate accounts:

```powershell
$env:AWS_ACCESS_KEY_ID = "222222222222"; aws s3 mb s3://acct-b   # invisible to 000000000000
```

---

## L2 — Organizations and an SCP  → multiaccount_governance

The rule: *an SCP caps the maximum permissions; it never grants and never performs.*

```powershell
aws organizations create-organization --feature-set ALL
aws organizations create-policy --name DenyS3 --type SERVICE_CONTROL_POLICY --content '{"Version":"2012-10-17","Statement":[{"Effect":"Deny","Action":"s3:*","Resource":"*"}]}'
aws organizations attach-policy --policy-id <POLICY_ID> --target-id <ACCOUNT_ID>
```

**Observe:** then try `aws s3 ls` in the target account. **Honest caveat:** check
whether Floci *enforces* the deny or only stores and inherits the policy. Upstream
documents full policy-type support and inheritance; it does not promise an API-time
deny. If the call succeeds, the emulator is policy-shape only — write that down and rely
on the documented rule instead of the lab. Do not conclude SCPs don't deny in AWS.

---

## L3 — Tag policy / Config rule vs an SCP  → cost_allocation

The rule: *SCPs gate API actions; tag compliance is enforced elsewhere.*

```powershell
aws resourcegroupstaggingapi tag-resources --resource-arn-list <ARN> --tags Project=lab,Env=dev
aws resourcegroupstaggingapi get-tag-keys
aws configservice put-config-rule --config-rule '{"ConfigRuleName":"required-tags","Source":{"Owner":"AWS","SourceIdentifier":"REQUIRED_TAGS"},"InputParameters":"{\"tag1Key\":\"Project\"}"}'
aws configservice put-evaluations --evaluations '[{"ComplianceResourceType":"AWS::S3::Bucket","ComplianceResourceId":"lab-smoke","ComplianceType":"NON_COMPLIANT","OrderingTimestamp":"2026-01-01T00:00:00Z"}]'
```

**Observe:** Config *reports* non-compliance — it never stopped the tagging call. That is
the distinction the exam tests. **Trap:** "enforce tagging with an SCP."

---

## L4 — S3 versioning, Object Lock, lifecycle  → storage_db_cost, business_continuity

The rule: *ransomware and accidental deletion are answered by immutability, not by
backup alone.*

```powershell
aws s3 mb s3://lab-lock
aws s3api put-bucket-versioning --bucket lab-lock --versioning-configuration Status=Enabled
aws s3api put-object-lock-configuration --bucket lab-lock --object-lock-configuration '{"ObjectLockEnabled":"Enabled"}'
aws s3api put-bucket-lifecycle-configuration --bucket lab-lock --lifecycle-configuration '{"Rules":[{"ID":"archive","Status":"Enabled","Filter":{"Prefix":""},"Transitions":[{"Days":30,"StorageClass":"STANDARD_IA"}]}]}'
```

**Observe:** versioning must be on **before** Object Lock can be enabled on a bucket —
ordering is part of the rule, and Object Lock cannot be turned off afterwards.

---

## L5 — DynamoDB partition key, GSI, capacity  → data_storage_db

The rule: *you design for the access pattern, not for the data.*

```powershell
aws dynamodb create-table --table-name lab-orders --attribute-definitions AttributeName=CustomerId,AttributeType=S AttributeName=OrderId,AttributeType=S AttributeName=Status,AttributeType=S --key-schema AttributeName=CustomerId,KeyType=HASH AttributeName=OrderId,KeyType=RANGE --global-secondary-indexes '[{"IndexName":"byStatus","KeySchema":[{"AttributeName":"Status","KeyType":"HASH"}],"Projection":{"ProjectionType":"ALL"}}]' --billing-mode PAY_PER_REQUEST
aws dynamodb put-item --table-name lab-orders --item '{"CustomerId":{"S":"c1"},"OrderId":{"S":"o1"},"Status":{"S":"OPEN"}}'
aws dynamodb query --table-name lab-orders --key-condition-expression 'CustomerId = :c' --expression-attribute-values '{":c":{"S":"c1"}}'
```

**Observe:** a `query` needs the full partition key; a *scan* returns everything and is
the thing you must design out. A GSI is a separate index with its own partition key —
adding one is how you serve a second access pattern without duplicating the table.

---

## L6 — SQS FIFO ordering, dedup, DLQ  → arch_cloud_design

The rule: *ordering and exactly-once are properties of the queue you chose.*

```powershell
aws sqs create-queue --queue-name lab-orders-dlq
aws sqs create-queue --queue-name lab-orders.fifo --attributes '{"FifoQueue":"true","ContentBasedDeduplication":"true","RedrivePolicy":"{\"deadLetterTargetArn\":\"<DLQ_ARN>\",\"maxReceiveCount\":\"3\"}"}'
aws sqs send-message --queue-url <URL> --message-body "step-1" --message-group-id "account-1"
aws sqs receive-message --queue-url <URL>
```

**Observe:** `MessageGroupId` is what preserves order — the queue alone does not.
A standard queue with the same commands gives at-least-once and no order. **Trap:**
"FIFO queue = ordered" without the group id.

---

## L7 — Step Functions callback (human approval)  → responsible_ai

The rule: *an approval gate needs the workflow to stop, not to poll.*

```powershell
aws stepfunctions create-state-machine --name approval --definition '{"StartAt":"Wait","States":{"Wait":{"Type":"Task","Resource":"arn:aws:states:::lambda:invoke.waitForTaskToken","Parameters":{"FunctionName":"x","Payload":{"token.$":"$$.Task.Token"}},"End":true}}}' --role-arn arn:aws:iam::000000000000:role/LabRole
```

**Observe:** `.waitForTaskToken` suspends execution until `SendTaskSuccess` returns the
token. `RequestResponse` would continue immediately; an Express workflow cannot wait at
all. **Trap:** "add a human step" without the token pattern.

---

## L8 — CloudFormation StackSets across accounts  → iac, multiaccount_governance

The rule: *deploy once, to many accounts — that is a StackSet, not a loop of deploys.*

```powershell
aws cloudformation create-stack-set --stack-set-name lab-baseline --template-body file://baseline.yaml --capabilities CAPABILITY_IAM
aws cloudformation create-stack-instances --stack-set-name lab-baseline --accounts 111111111111 222222222222 --regions us-east-1
```

**Observe:** the instance set is the unit you upgrade, and drift is detected per
instance — which is exactly why per-account hand-deploys don't scale.

---

## Housekeeping

```powershell
docker stop floci; docker rm floci     # state is in-memory by default: gone
# or persist: docker run ... -e FLOCI_STORAGE_MODE=persistent
```

**What not to learn from Floci.** It emulates the *control plane shape*, not every
behaviour. Documented limits worth knowing before you trust a lab: Application Auto
Scaling policies are stored but inert, Data Lifecycle Manager schedules create no
snapshots, AWS FIS does not inject real faults, Bedrock Runtime returns canned
responses, and SCP enforcement is unverified (see L2). Learn the *decision rule* here;
trust the official docs for behaviour.
