#!/usr/bin/env node
import { main } from "../server/main.mjs";

main().catch((e) => {
  console.error(`ERROR: ${e?.message || e}`);
  process.exit(1);
});
