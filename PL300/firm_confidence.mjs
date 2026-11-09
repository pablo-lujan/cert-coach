#!/usr/bin/env node
// Firm the 6 medium-confidence answer-verified PL300 items to high confidence.
// Surgical: updates only verification.confidence/source_url/note/checked_at/pass,
// preserving status, answer, legacy and flags (important for the one 'corrected' item).
import fs from "node:fs";

const cert = "PL300";
const bankPath = `${cert}/bank.json`;
const bank = JSON.parse(fs.readFileSync(bankPath, "utf8").replace(/^\uFEFF/, ""));

const updates = {
  q_cb5b89ca35dd838d96ba325afeaf840f: {
    source_url: "https://learn.microsoft.com/en-us/power-query/split-columns-delimiter",
    note: "Split Columns > By Delimiter splits a column on the delimiter you supply. Splitting '2018-12-31 at 08:59' on 'at' isolates the date portion, which is then typed as Date so the built-in date hierarchy applies. A direct type change (D) fails on a text value containing 'at'; extracting the last 11 characters (B) captures the time, not the date."
  },
  q_4807985660794093eb61c71c95e8ef77: {
    source_url: "https://learn.microsoft.com/en-us/power-bi/connect-data/incremental-refresh-overview",
    note: "Incremental refresh 'refreshing only the most recent import partitions ... can significantly reduce the amount of data that has to be refreshed', and 'Resource consumption is reduced: less data to refresh reduces overall consumption.' An Import-mode model refreshes through the gateway, so refreshing less data sends less data through it. Yes."
  },
  q_44d5d48ae4c7db26092f9b5aedf1be98: {
    source_url: "https://learn.microsoft.com/en-us/fabric/cicd/deployment-pipelines/intro-to-deployment-pipelines",
    note: "Separate development and production workspaces with an app published from production is the documented lifecycle split: content is developed/tested in one stage and distributed from another. A shared dataset (A) or DEV-suffixed copies (D) still expose development assets; a single workspace with an app (B) does not separate them."
  },
  q_dcee25357d0ef39f7f47c3548516ac6d: {
    source_url: "https://learn.microsoft.com/en-us/power-query/column-from-example",
    note: "Add Column > Column from Examples creates a column by example; entering '2018-12-31' (the date part of '2018-12-31 at 08:59') and typing the result as Date isolates the date so the built-in date hierarchy applies. Extracting 11 characters (B/D) captures the time; a straight Date cast (A) fails on the 'at' text."
  },
  q_68563ece48698e82082db0063e3b7239: {
    source_url: "https://learn.microsoft.com/en-us/power-bi/collaborate-share/service-roles-new-workspaces",
    note: "Separate development and production workspaces, with end users granted access only to the production workspace, keeps them out of development and minimises per-item access maintenance. A single workspace (A/B) or a shared dataset (D) does not separate the assets."
  },
  q_4b87460ad94d3f51b7feb67e96f42b7b: {
    source_url: "https://learn.microsoft.com/en-us/power-query/merge-queries-fuzzy-match",
    note: "Fuzzy matching 'is only supported on merge operations over text columns' and is the documented way to match freeform text with typos, plurals and case differences. The merge joins on Customer Name from an unsanitised web form, so enabling fuzzy matching is required; disabling it drops the very rows the merge exists to reconcile."
  }
};

const now = new Date().toISOString();
let changed = 0;
for (const q of bank) {
  const u = updates[q.id];
  if (!u) continue;
  q.verification = {
    ...q.verification,
    confidence: "high",
    source_url: u.source_url,
    note: u.note,
    checked_at: now,
    pass: "confidence-pass"
  };
  changed++;
}

fs.writeFileSync(bankPath, JSON.stringify(bank, null, 2) + "\n", "utf8");
console.log(JSON.stringify({ cert, changed, expected: Object.keys(updates).length }, null, 2));
