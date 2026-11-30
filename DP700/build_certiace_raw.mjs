// build_certiace_raw.mjs — write the CertiAce DP-700 free sample as a raw dump.
//
// The 10 questions certiace.com serves free for module 1 ("Ingest Data with
// Microsoft Fabric"), harvested 2026-11-30 from the module page's Next.js RSC
// payload. See docs/INSPIRATION-certiace.md. The page's payload carries the
// answer key (answers[].isCorrect / correctAnswers); it is recorded here as the
// dump's key, exactly like a freecram dump, so ingest can normalise it.
//
// One-shot. Writes DP700/raw/certiace_free_sample.json; then run
//   node engine/scripts/ingest.mjs DP700
//   node engine/scripts/validate.mjs DP700
import fs from "node:fs";
import crypto from "node:crypto";

const normStem = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const L = (i) => String.fromCharCode(65 + i);
const md5 = (s) => crypto.createHash("md5").update(s).digest("hex");

const MODULE_URL = "https://certiace.com/practice/DP-700/ingest-data-with-microsoft-fabric";

// Choice item: options = answers, key = the letters whose isCorrect is true.
const choice = (q, type) => {
  const options = q.answers.map((a, i) => ({ value: L(i), text: a.text, images: [] }));
  const answer = q.answers.map((a, i) => (a.isCorrect ? L(i) : null)).filter(Boolean);
  return { ...base(q), options, answer, correctRaw: answer.join(","), type };
};
// Matrix item (yes_no_table / dropdown / build_list): no A–D key; keep segments.
const matrix = (q) => ({ ...base(q), options: (q.options || []).map((t, i) => ({ value: L(i), text: t, images: [] })), answer: [], correctRaw: "", type: "interactive", segments: q.segments || [], keyIndexes: q.correct || [] });

const base = (q) => ({
  id: 0,
  md5: md5(normStem(q.question)),
  question: q.question,
  explanation: q.explanation && q.explanation.startsWith("$") ? "" : q.explanation,
  images: [],
  expImages: [],
  selects: [],
  sourceUrl: q.sourceUrl,
  certiaceId: q.questionId,
  questionType: q.questionType,
});

const questions = [
  choice({
    questionId: "03ae585d-462a-4063-a1da-2fb5eb8b7cdd", questionType: "multiple_select",
    question: "A Fabric eventstream processes social media events. You must produce a tweet count for each fixed five-minute period with every tweet counted exactly once, emit an alert whenever mentions of an account cross a threshold as events enter or leave the trailing ten minutes, and group each user's activity into a single period that closes after two minutes with no further tweets. Which window types should you configure? (Select all that apply)",
    answers: [
      { text: "Tumbling window", isCorrect: true }, { text: "Sliding window", isCorrect: true },
      { text: "Session window", isCorrect: true }, { text: "Snapshot window", isCorrect: false },
      { text: "Hopping window", isCorrect: false },
    ],
    explanation: "A tumbling window produces fixed-size, non-overlapping, contiguous intervals, so each five-minute count includes every tweet exactly once. A sliding window emits results only at the moments when the contents of the window change, which is what allows a threshold to be evaluated the instant an event enters or leaves the trailing ten minutes. A session window groups events that arrive close together: it closes at its timeout when no new event arrives, or at its maximum duration if events keep arriving, and partitioning by user produces separate sessions for each user. A hopping window with a hop smaller than its size overlaps, so a single tweet lands in more than one result, which breaks the exactly-once count; setting the hop equal to the size only reproduces a tumbling window, so a hopping window adds nothing here. A snapshot window groups only events that carry the same timestamp, so it cannot span any of the three periods described.",
    sourceUrl: "https://learn.microsoft.com/azure/stream-analytics/stream-analytics-window-functions",
  }, "multi"),
  matrix({
    questionId: "7cdaad11-29d5-42e0-9cbd-6ed0c2d348ca", questionType: "yes_no_table",
    question: "A data engineer uses a Fabric notebook with Spark Structured Streaming to ingest order events into a lakehouse Delta table named BronzeOrders. The `writeStream` query uses output mode `append` and stores its checkpoint under the lakehouse Files area. A second streaming query will later write a different feed to a separate table. Select one answer per row.",
    segments: [
      { label: "The second streaming query can safely reuse the BronzeOrders checkpoint location.", choices: ["Yes", "No"] },
      { label: "The checkpoint lets the BronzeOrders query resume from its recorded progress after a restart.", choices: ["Yes", "No"] },
      { label: "Moving the checkpoint to local driver storage would preserve streaming progress across application stops.", choices: ["Yes", "No"] },
      { label: "With the Delta table sink, checkpointing supports exactly-once processing of the order events.", choices: ["Yes", "No"] },
    ],
    correct: [1, 0, 1, 0],
    explanation: "Each streaming query needs its own checkpoint directory: sharing a checkpoint across queries corrupts the recovery metadata and can cause duplicate processing, skipped records, or failed restarts, even when the queries read the same source. The checkpoint stores offsets, progress metadata, and state information, which is exactly what allows a restarted query to resume from where it stopped rather than reprocessing or losing data. Local driver storage is the wrong place for a checkpoint because that storage disappears when the Spark application stops, taking the recorded progress with it; a durable lakehouse path is required. With a supported sink such as a Delta table, checkpointing gives fault-tolerant recovery and exactly-once processing guarantees, which is why the combination of a durable checkpoint and a Delta sink is the standard pattern for reliable streaming ingestion.",
    sourceUrl: "https://learn.microsoft.com/fabric/data-engineering/structured-streaming-best-practices",
  }),
  choice({
    questionId: "383380da-1bb9-4740-b1c7-32b465b23fbc", questionType: "single_choice",
    question: "A data engineer is designing an eventstream transformation for IoT sensor data. Each device reports in bursts separated by idle periods, and the team wants one aggregate per burst: readings should stay in the same group for as long as they keep arriving, and the group should be finalized once a device has been quiet for five minutes. Which window type should be used?",
    answers: [
      { text: "Session window", isCorrect: true }, { text: "Tumbling window", isCorrect: false },
      { text: "Sliding window", isCorrect: false }, { text: "Snapshot window", isCorrect: false },
    ],
    explanation: "A session window has no fixed length. It opens on the first event, extends every time another event arrives within the timeout of the previous one, and closes once that timeout elapses with nothing arriving, which is exactly the shape of a burst followed by silence. It also takes a maximum duration, so a device that never goes quiet cannot hold one window open indefinitely. A tumbling window cuts the stream into fixed, contiguous intervals whose boundaries have nothing to do with when a device is active, so a burst that straddles a boundary is split across two groups. A sliding window emits whenever its contents change, as an event enters or leaves it, producing overlapping windows in which a single reading is counted several times rather than once per burst. A snapshot window groups only events that carry the same timestamp, which collapses simultaneous readings instead of a run of readings spread across minutes.",
    sourceUrl: "https://learn.microsoft.com/azure/stream-analytics/stream-analytics-window-functions",
  }, "mcq"),
  choice({
    questionId: "94ec6540-bc62-410d-9143-4976a0218c04", questionType: "single_choice",
    question: "A data analyst needs to identify all unique event types that caused deaths in each state. Which KQL function should be used in the summarize operator to accomplish this task?",
    answers: [
      { text: "make_set()", isCorrect: true }, { text: "make_list()", isCorrect: false },
      { text: "array_concat()", isCorrect: false }, { text: "array_unique()", isCorrect: false },
    ],
    explanation: "The make_set() function creates an array of distinct values from the specified column for each group defined in the by clause. In this case, it would create an array of unique event types that caused deaths for each state. Unlike make_list(), which is also an aggregation function but includes duplicates, make_set() ensures each event type appears only once in the resulting array. The array_concat() function is a scalar function that concatenates existing dynamic arrays; it is not an aggregation function, so it cannot collect column values into an array per group. There is no array_unique() function in KQL; removing duplicates from an existing array is done with set-based scalar functions such as set_union().",
    sourceUrl: "https://learn.microsoft.com/en-us/kusto/query/tutorials/use-aggregation-functions?view=microsoft-fabric",
  }, "mcq"),
  choice({
    questionId: "7286ce7a-e3a1-4736-bca1-f87c1885d45e", questionType: "single_choice",
    question: "A data engineer groups the events in an eventstream into tumbling windows with a duration of 10 minutes and an offset of 2 minutes. What is the effect of the offset in this configuration?",
    answers: [
      { text: "Each window starts and ends 2 minutes later than the standard interval", isCorrect: true },
      { text: "Each window is extended by an additional 2 minutes", isCorrect: false },
      { text: "Events arriving more than 2 minutes late are excluded", isCorrect: false },
      { text: "The window processes data in 2-minute chunks within the 10-minute period", isCorrect: false },
    ],
    explanation: "An offset moves the boundaries of every window by the amount given and leaves the length of each window untouched. By default, windows align to the zeroth hour, so a 10-minute tumbling window covers 12:00 to 12:10, then 12:10 to 12:20; with a 2-minute offset the intervals run from 12:02 to 12:12, then 12:12 to 12:22. Displacing the boundaries is also what makes the offset useful: a tumbling window is inclusive at its end and exclusive at its start, so an event stamped exactly on a boundary is counted in the earlier window, and an offset of -1 millisecond moves each edge just before the boundary so that event belongs to the later window instead. Window length is set by the duration, so an offset never stretches a window to 12 minutes. Dropping events that arrive more than 2 minutes late is a question of how long the engine waits for delayed or out-of-order events, which is governed separately from where the boundaries fall. Processing the 10 minutes in 2-minute pieces confuses the offset with a hop, the fixed step a hopping window advances by so that its windows overlap and emit more often than the window size; a tumbling window's hop equals its size, so each 10-minute window is aggregated whole and nothing is split into smaller pieces.",
    sourceUrl: "https://learn.microsoft.com/stream-analytics-query/tumbling-window-azure-stream-analytics",
  }, "mcq"),
  matrix({
    questionId: "a5797e37-1035-4d03-820f-ab797e4f64b4", questionType: "dropdown",
    question: "A data team centralizes analytics in a Fabric workspace and must bring in three sources. OrdersDb is an Azure SQL Database whose tables must stay continuously synchronized in OneLake as analytics-ready Delta tables without building an ingestion process. LakeCatalog is an Azure Databricks Unity Catalog whose databases, schemas, and tables must appear in Fabric while the underlying data remains in its source storage. ClickFiles is a set of Delta tables in Azure Data Lake Storage Gen2 that an existing external job maintains, and Spark notebooks must query them in place without creating copies. Select the appropriate option for each row.",
    segments: [
      { label: "OrdersDb", choices: ["Metadata mirroring", "A OneLake shortcut", "Database mirroring", "A Copy activity in a pipeline"] },
      { label: "LakeCatalog", choices: ["Metadata mirroring", "A OneLake shortcut", "Database mirroring", "A Copy activity in a pipeline"] },
      { label: "ClickFiles", choices: ["Metadata mirroring", "A OneLake shortcut", "Database mirroring", "A Copy activity in a pipeline"] },
    ],
    correct: [2, 0, 1],
    explanation: "OrdersDb needs database mirroring: for sources such as Azure SQL Database, mirroring continuously replicates the data into OneLake as Delta tables, so the analytics copy stays in sync with no separate ingestion process; a OneLake shortcut cannot serve it because shortcuts reference only open-format data, and a database that stores data in a proprietary format has to be replicated. Metadata mirroring does not fit OrdersDb either, because it copies no data and relies on the source storing an open format that OneLake can read in place. LakeCatalog needs metadata mirroring: for Azure Databricks Unity Catalog, Fabric mirrors only the catalog structure (databases, schemas, and tables) and reaches the underlying data in place through shortcuts, whereas database mirroring would replicate the data out of its source storage. A OneLake shortcut on its own falls short here because it adds a selected table, folder, or schema, not an entire catalog with its structure. ClickFiles needs a OneLake shortcut, which is a logical reference to the ADLS Gen2 location that makes the Delta tables appear in OneLake so Spark can query them where they live; mirroring adds an external database or catalog, and a folder of Delta tables is neither. A Copy activity is itself an ingestion process: each run lands a copy that is only as current as the last run, which breaks the no-ingestion requirement for OrdersDb and the no-copy requirements for LakeCatalog and ClickFiles.",
    sourceUrl: "https://learn.microsoft.com/fabric/onelake/unify-data",
  }),
  choice({
    questionId: "a85097a9-61b5-4185-a1d5-ff338c289901", questionType: "single_choice",
    question: "An Eventhouse KQL database contains a table named ClickEvents that holds two years of history with several billion records. A data engineer runs the following command, and it immediately returns an operation ID: ```kusto .create async materialized-view with (backfill=true) DailyClicks on table ClickEvents {     ClickEvents     | summarize Clicks = count() by bin(Timestamp, 1d) } ``` Forty minutes later, DailyClicks still cannot be queried. What should the engineer conclude?",
    answers: [
      { text: "This is expected behavior: the view stays unavailable for queries until the historical records finish processing, and progress can be tracked by running `.show operations` with the returned operation ID.", isCorrect: true },
      { text: "The creation has stalled because `async` cannot be combined with populating existing records; the engineer should cancel the operation and rerun the command synchronously.", isCorrect: false },
      { text: "The view materializes history batch by batch and should already answer queries with partial aggregates, so the empty view means the operation failed and the command must be re-executed.", isCorrect: false },
      { text: "The view was created empty and will only ever include records ingested after creation; the engineer must recreate it with `effectiveDateTime` to bring in the historical data.", isCorrect: false },
    ],
    explanation: "Creating a materialized view over the records that already exist in the source table can take a long time to complete when the source table is large, and the view is not available for queries until that processing finishes. Because this kind of creation must be issued as an `async` command, it returns an operation ID, and the engineer tracks progress with `.show operations` and can stop it with `.cancel operation` if needed. Waiting is therefore the correct conclusion. Cancelling and rerunning synchronously is wrong: `async` is required, not forbidden, when existing records are processed at creation, so a synchronous create command cannot backfill the view at all. The view does not expose partial aggregates while the historical batches are still being processed, so an unavailable view is not evidence of failure; `.show operations` reports whether the operation is still in progress, completed, or failed, and only a failed operation calls for re-executing the command. Recreating with `effectiveDateTime` is unnecessary: that property is relevant only when `backfill=true` is set, and it only narrows the backfill to records ingested after the given datetime. A view that starts empty and includes only records ingested after creation is the result of the default `backfill=false`, not of this command.",
    sourceUrl: "https://learn.microsoft.com/kusto/management/materialized-views/materialized-view-create",
  }, "mcq"),
  choice({
    questionId: "4cdd0b47-2b2a-4d56-b728-3d3ec8f65e46", questionType: "multiple_select",
    question: "Your organization uses a Microsoft Fabric eventstream to process streaming data from multiple sources with different schemas. You need to implement transformations that handle array data structures, combine streams with matching field types, and discard events where a critical field has no value. Which transformations should you implement? (Select all that apply)",
    answers: [
      { text: "Use Expand transformation to handle array data structures", isCorrect: true },
      { text: "Use Join transformation to combine streams with shared field types", isCorrect: false },
      { text: "Use Union transformation to combine streams with shared field types", isCorrect: true },
      { text: "Use Filter transformation to remove events with null values", isCorrect: true },
      { text: "Use Aggregate transformation to handle array data structures", isCorrect: false },
      { text: "Use Manage fields transformation to remove events with null values", isCorrect: false },
    ],
    explanation: "The Expand transformation creates a new row for each value within an array, which is what handling array data structures requires. The Union transformation connects two or more nodes and adds events with shared fields that have the same name and data type into one table, dropping fields that do not match, so it is the operator for combining streams on their shared fields. The Filter transformation keeps only events whose field value matches a selected condition, and those conditions include is null and is not null, so keeping only is not null is what discards events missing a critical value. The Join transformation combines data from two streams based on a matching condition between them, which is a row-level match rather than a schema merge. The Aggregate transformation calculates a sum, minimum, maximum or average over a period of time and cannot flatten an array. The Manage fields transformation adds, removes, renames or retypes fields, so it can drop a column but never drops an event.",
    sourceUrl: "https://learn.microsoft.com/fabric/real-time-intelligence/event-streams/overview",
  }, "multi"),
  matrix({
    questionId: "1bd563a8-d48f-4fa3-bf13-437d39c7975c", questionType: "build_list",
    question: "You are developing a Spark notebook in Fabric to ingest a high-volume CSV file that does not contain a header row. To ensure optimal performance and data type accuracy, you must load the data using an explicit schema. Arrange the necessary steps in the correct order. Not every option is used.",
    options: [
      "Define a StructType object containing a list of StructField objects for each column.",
      "Call the spark.read.load method with format set to csv, passing the schema object and setting header to False.",
      "Import the necessary Spark SQL types from pyspark.sql.types.",
      "Call the spark.read.load method with format set to csv and header set to True so the first row supplies the column names.",
      "Call the spark.read.csv method with the inferSchema option set to True.",
    ],
    correct: [2, 0, 1],
    explanation: "Using an explicit schema takes three steps in a fixed order. First, import the types from `pyspark.sql.types`, because `StructType`, `StructField`, and the data type classes must be imported before any code can reference them. Next, define the schema as a `StructType` that contains a `StructField` for each column. Finally, call `spark.read.load` with `format='csv'`, the schema, and `header=False`, so Spark applies your column names and data types to every row; supplying the schema also avoids the extra pass over the data that schema inference needs, which is why an explicit schema performs better. Setting `header` to `True` would make Spark use the first line of this headerless file as column names, so the first data row would be lost as a header. Calling `spark.read.csv` with `inferSchema` set to `True` has Spark infer the types with an additional pass over the data instead of applying the explicit schema the requirement calls for.",
    sourceUrl: "https://learn.microsoft.com/training/modules/use-apache-spark-work-files-lakehouse/4-dataframe",
  }),
  choice({
    questionId: "3362f23d-b15f-40ea-8d79-1e8ae40ee637", questionType: "single_choice",
    question: "The exhibit shows a Fabric Data Factory pipeline. The Lookup activity `Check new rows` completes successfully and returns the following row: ```json {   \"batch_id\": \"2026-07-28\",   \"new_rows\": 0,   \"last_load_utc\": \"2026-07-28T02:00:00Z\" } ``` You run the pipeline. What happens?",
    answers: [
      { text: "`Send load report` runs, `Load orders` does not run, and the If Condition activity succeeds", isCorrect: true },
      { text: "`Load orders` runs, `Send load report` does not run, and the If Condition activity succeeds", isCorrect: false },
      { text: "Neither activity runs, and the If Condition activity succeeds without executing a branch", isCorrect: false },
      { text: "Neither activity runs, and the If Condition activity fails with an expression error", isCorrect: false },
    ],
    explanation: "The expression builder in the exhibit shows the If Condition's full expression: `@greater(activity('Check new rows').output.firstRow.new_rows, 0)`. The Lookup runs with its default of returning only the first row, so its result is exposed under the fixed `firstRow` key and `firstRow.new_rows` resolves to 0. The tested function is `greater`, not `greaterOrEquals`: `greater` returns false when the first value is equal to or less than the second, so `greater(0, 0)` evaluates to false - a valid boolean result, not an error, so the If Condition does not fail. An If Condition executes one set of activities when the condition is true and another set when it is false; it takes exactly one branch per run, never neither. The canvas in the exhibit maps the branches: the True branch contains the Copy activity `Load orders` and the False branch contains `Send load report`. With the expression false, only the False branch executes, so `Send load report` runs once, `Load orders` never starts, and the If Condition completes successfully because taking the false path is normal control flow. Had the expression used `greaterOrEquals`, the same 0 would have sent the run down the True branch instead - that boundary is exactly what this scenario turns on.",
    sourceUrl: "https://learn.microsoft.com/en-us/fabric/data-factory/if-condition-activity",
  }, "mcq"),
];

questions.forEach((q, i) => (q.id = i + 1));

const out = {
  schema: 2,
  cert: "DP-700",
  examVersion: "DP-700 (CertiAce free sample 2026-11-30)",
  sourceUrl: MODULE_URL,
  extractedAt: new Date().toISOString(),
  profile: "certiace-free-sample",
  pages: { total: 1, target: 1, processed: 1, complete: true, full: false, stopReason: "freemium: anonymous tier serves 10 per module" },
  warnings: ["Free sample only — the module claims 78 questions; the rest are behind the CertiAce Pro paywall."],
  questions,
};

const dest = new URL("./raw/certiace_free_sample.json", import.meta.url);
fs.writeFileSync(dest, JSON.stringify(out, null, 1) + "\n");
console.log(`wrote ${questions.length} questions -> ${dest.pathname}`);
console.log(questions.map((q) => `${q.id} ${q.type} ${q.answer.join("") || "(matrix)"}`).join("\n"));
