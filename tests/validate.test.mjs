import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { makeWorkspace } from "./fixtures.mjs";

const repo = process.cwd();
const VALIDATE = path.join(repo, "engine", "scripts", "validate.mjs");

function runValidate(root, cert = "DP600") {
  return spawnSync(process.execPath, [VALIDATE, cert], { cwd: root, encoding: "utf8" });
}
const readJson = (p) => JSON.parse(fs.readFileSync(p, "utf8"));
const writeJson = (p, v) => fs.writeFileSync(p, JSON.stringify(v, null, 2) + "\n");

test("validate: a valid workspace passes (exit 0, warnings allowed)", () => {
  const { root } = makeWorkspace();
  const r = runValidate(root);
  assert.equal(r.status, 0, r.stdout + r.stderr);
});

test("validate: fails when domain weights do not sum to 1", () => {
  const { root, dir } = makeWorkspace();
  const meta = readJson(path.join(dir, "cert_meta.json"));
  meta.domains[0].weight_min = 0.9;
  meta.domains[0].weight_max = 0.9;
  writeJson(path.join(dir, "cert_meta.json"), meta);
  assert.equal(runValidate(root).status, 1);
});

test("validate: fails on a duplicate question id", () => {
  const { root, dir } = makeWorkspace();
  const bank = readJson(path.join(dir, "bank.json"));
  bank[1].id = bank[0].id;
  writeJson(path.join(dir, "bank.json"), bank);
  assert.equal(runValidate(root).status, 1);
});

test("validate: fails when a bank node is not in the dag", () => {
  const { root, dir } = makeWorkspace();
  const bank = readJson(path.join(dir, "bank.json"));
  bank[0].node = "not-a-node";
  writeJson(path.join(dir, "bank.json"), bank);
  assert.equal(runValidate(root).status, 1);
});

test("validate: fails when a required workspace file is missing", () => {
  const { root, dir } = makeWorkspace();
  fs.rmSync(path.join(dir, "dag.json"));
  assert.equal(runValidate(root).status, 1);
});

test("validate: a yes_no_table item passes when its rows and answers line up", () => {
  const { root, dir } = makeWorkspace();
  const bank = readJson(path.join(dir, "bank.json"));
  bank[0].type = "yes_no_table";
  bank[0].rows = ["first statement", "second statement"];
  bank[0].options = [
    { value: "yes", text: "Yes" },
    { value: "no", text: "No" },
  ];
  bank[0].answer = ["yes", "no"];
  writeJson(path.join(dir, "bank.json"), bank);
  const r = runValidate(root);
  assert.equal(r.status, 0, r.stderr || r.stdout);
});

test("validate: fails when a yes_no_table answer does not match its rows", () => {
  const { root, dir } = makeWorkspace();
  const bank = readJson(path.join(dir, "bank.json"));
  bank[0].type = "yes_no_table";
  bank[0].rows = ["first statement", "second statement", "third statement"];
  bank[0].options = [
    { value: "yes", text: "Yes" },
    { value: "no", text: "No" },
  ];
  // One judgement short: the rows and the key would grade against the wrong row.
  bank[0].answer = ["yes", "no"];
  writeJson(path.join(dir, "bank.json"), bank);
  assert.equal(runValidate(root).status, 1);
});
