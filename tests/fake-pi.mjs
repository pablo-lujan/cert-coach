let buf = "";
process.stdin.setEncoding("utf8");
process.stdin.on("data", (chunk) => {
  buf += chunk;
  let i;
  while ((i = buf.indexOf("\n")) !== -1) {
    const line = buf.slice(0, i);
    buf = buf.slice(i + 1);
    if (!line.trim()) continue;
    let cmd;
    try { cmd = JSON.parse(line); } catch { continue; }
    handle(cmd);
  }
});
process.stdin.on("end", () => process.exit(0));

function out(obj) { process.stdout.write(JSON.stringify(obj) + "\n"); }
function response(cmd, data = {}) { out({ id: cmd.id, type: "response", command: cmd.type, success: true, data }); }

function handle(cmd) {
  if (cmd.type === "get_state") return response(cmd, { messageCount: 0 });
  if (cmd.type === "abort") return response(cmd);
  if (cmd.type !== "prompt") return response(cmd);
  response(cmd, { disposition: "started" });
  out({ type: "agent_start" });
  out({ type: "message_start", message: { role: "assistant", content: [] } });
  // Triggers are read from the learner turn only, so a recap that quotes an
  // earlier message cannot retrigger them.
  const learnerTurn = String(cmd.message || "").split("[learner]").pop() || "";
  // Simulate a small-context model dying mid-session.
  if (/contextfail/i.test(learnerTurn)) {
    process.stderr.write("Error: maximum context length exceeded (400)\n");
    process.exit(1);
  }
  // Echo mode: reply with exactly what was sent, so tests can inspect the prompt.
  if (/echo/i.test(learnerTurn)) {
    out({ type: "message_end", message: { role: "assistant", content: [{ type: "text", text: cmd.message }] } });
    out({ type: "agent_settled" });
    return;
  }
  const wantsTool = /tool/i.test(cmd.message || "");
  const wantsMermaid = /mermaid/i.test(cmd.message || "");
  if (wantsMermaid) {
    out({ type: "message_end", message: { role: "assistant", content: [{ type: "text", text: "```mermaid\ngraph TD\nA-->B\n```" }] } });
    out({ type: "agent_settled" });
    return;
  }
  if (wantsTool) {
    out({ type: "tool_execution_start", toolCallId: "t1", toolName: "cert_theory", args: { node: "n1" } });
    out({ type: "tool_execution_end", toolCallId: "t1", toolName: "cert_theory", isError: false, result: { content: [{ type: "text", text: "Node 1 body." }] } });
  }
  const text = wantsTool ? "Theory says: node one. What would you try first?" : "Let us reason about this. What is your current guess?";
  out({ type: "message_update", assistantMessageEvent: { type: "text_delta", delta: text.slice(0, 12) } });
  out({ type: "message_update", assistantMessageEvent: { type: "text_delta", delta: text.slice(12) } });
  out({ type: "message_end", message: { role: "assistant", content: [{ type: "text", text }] } });
  out({ type: "agent_settled" });
}
