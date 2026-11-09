// Add the first batch of doc-grounded hot-area and active-screen items to the
// PL300 bank. Both are diagram formats: the bank item carries the SVG source
// plus the clickable region/control ids, and grading compares the clicked set
// (hot-area) or the clicked order (active-screen) against the answer.
//
// The diagrams are SCHEMATICS, not exam screenshots: the click targets are
// labelled boxes/buttons, and every answer is a fact already doc-verified in
// the existing bank (storage modes, workspace roles, gateway, publish flow,
// RLS membership). Ids use md5(normStem(stem)) to match the ingest invariant.
import fs from "node:fs";
import crypto from "node:crypto";

const normStem = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const id = (stem) => "q_" + crypto.createHash("md5").update(normStem(stem)).digest("hex");

const F = '"Segoe UI", Arial, sans-serif';
const INK = "#1d2633";
const MUT = "#596474";
const RULE = "#cfc2ad";

const items = [
  // ── hot-area ────────────────────────────────────────────────────────────────
  {
    type: "hot-area", domain: "prepare_data", node: "storage_mode_selection",
    stem: "You need a table that sends queries to the underlying source whenever the report is viewed, so the report always shows the latest data. Select the storage mode.",
    areas: ["import", "directquery", "directlake", "dual"],
    answer: ["directquery"],
    explanation: "DirectQuery queries the source at report time, so results are near real-time; Import caches a snapshot, Direct Lake reads Delta tables from OneLake, and Dual combines Import and DirectQuery in one table.",
    source_url: "https://learn.microsoft.com/en-us/power-bi/transform-model/desktop-storage-mode",
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 300" font-family="${F}">
  <text x="24" y="30" font-size="16" font-weight="700" fill="${INK}">Table storage modes (schematic)</text>
  <g data-area="import">
    <rect class="region" x="24" y="48" width="290" height="96" rx="10" fill="#fff" stroke="${RULE}"/>
    <text x="40" y="76" font-size="15" font-weight="700" fill="${INK}">Import</text>
    <text x="40" y="100" font-size="13" fill="${MUT}">Caches a snapshot of the data in memory</text>
    <text x="40" y="120" font-size="12" fill="${MUT}">Refreshed on a schedule</text>
  </g>
  <g data-area="directquery">
    <rect class="region" x="326" y="48" width="290" height="96" rx="10" fill="#fff" stroke="${RULE}"/>
    <text x="342" y="76" font-size="15" font-weight="700" fill="${INK}">DirectQuery</text>
    <text x="342" y="100" font-size="13" fill="${MUT}">Queries the source at report time</text>
    <text x="342" y="120" font-size="12" fill="${MUT}">Always shows the latest data</text>
  </g>
  <g data-area="directlake">
    <rect class="region" x="24" y="164" width="290" height="96" rx="10" fill="#fff" stroke="${RULE}"/>
    <text x="40" y="192" font-size="15" font-weight="700" fill="${INK}">Direct Lake</text>
    <text x="40" y="216" font-size="13" fill="${MUT}">Reads Delta tables directly from OneLake</text>
    <text x="40" y="236" font-size="12" fill="${MUT}">Fabric semantic models</text>
  </g>
  <g data-area="dual">
    <rect class="region" x="326" y="164" width="290" height="96" rx="10" fill="#fff" stroke="${RULE}"/>
    <text x="342" y="192" font-size="15" font-weight="700" fill="${INK}">Dual</text>
    <text x="342" y="216" font-size="13" fill="${MUT}">A mix of Import and DirectQuery</text>
    <text x="342" y="236" font-size="12" fill="${MUT}">One table can serve both modes</text>
  </g>
</svg>`,
  },
  {
    type: "hot-area", domain: "manage_secure", node: "workspaces_apps",
    stem: "You need to give a user the ability to add other users to a workspace and manage its content, but NOT to delete the workspace. Select the role.",
    areas: ["viewer", "contributor", "member", "admin"],
    answer: ["member"],
    explanation: "Members can add members (and other lower-permission users) and manage workspace content; only Admins can update or delete the workspace, Contributors create/edit content, and Viewers read only.",
    source_url: "https://learn.microsoft.com/en-us/power-bi/collaborate-share/service-roles-new-workspaces",
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360" font-family="${F}">
  <text x="24" y="30" font-size="16" font-weight="700" fill="${INK}">Workspace roles (schematic)</text>
  <g data-area="viewer">
    <rect class="region" x="24" y="48" width="592" height="64" rx="10" fill="#fff" stroke="${RULE}"/>
    <text x="40" y="74" font-size="15" font-weight="700" fill="${INK}">Viewer</text>
    <text x="40" y="98" font-size="13" fill="${MUT}">View and interact with content, but cannot change it</text>
  </g>
  <g data-area="contributor">
    <rect class="region" x="24" y="120" width="592" height="64" rx="10" fill="#fff" stroke="${RULE}"/>
    <text x="40" y="146" font-size="15" font-weight="700" fill="${INK}">Contributor</text>
    <text x="40" y="170" font-size="13" fill="${MUT}">Create, edit, and delete content</text>
  </g>
  <g data-area="member">
    <rect class="region" x="24" y="192" width="592" height="64" rx="10" fill="#fff" stroke="${RULE}"/>
    <text x="40" y="218" font-size="15" font-weight="700" fill="${INK}">Member</text>
    <text x="40" y="242" font-size="13" fill="${MUT}">Add other users and manage workspace content</text>
  </g>
  <g data-area="admin">
    <rect class="region" x="24" y="264" width="592" height="64" rx="10" fill="#fff" stroke="${RULE}"/>
    <text x="40" y="290" font-size="15" font-weight="700" fill="${INK}">Admin</text>
    <text x="40" y="314" font-size="13" fill="${MUT}">Update, delete, and fully manage the workspace</text>
  </g>
</svg>`,
  },
  {
    type: "hot-area", domain: "manage_secure", node: "gateway_refresh",
    stem: "You need to refresh imported data that lives on an on-premises SQL Server the Power BI service cannot reach over the internet. Select the component the service uses to reach that data.",
    areas: ["sources", "gateway", "service"],
    answer: ["gateway"],
    explanation: "The on-premises data gateway is the bridge the Power BI service uses when it cannot reach a data source directly over the internet; it lets the service refresh on-premises sources.",
    source_url: "https://learn.microsoft.com/en-us/power-bi/connect-data/service-gateway-onprem",
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 220" font-family="${F}">
  <text x="24" y="30" font-size="16" font-weight="700" fill="${INK}">On-premises data gateway (schematic)</text>
  <g data-area="sources">
    <rect class="region" x="24" y="70" width="180" height="90" rx="10" fill="#fff" stroke="${RULE}"/>
    <text x="40" y="104" font-size="14" font-weight="700" fill="${INK}">On-premises data</text>
    <text x="40" y="126" font-size="12" fill="${MUT}">SQL Server, files, and</text>
    <text x="40" y="142" font-size="12" fill="${MUT}">other local sources</text>
  </g>
  <g data-area="gateway">
    <rect class="region" x="230" y="70" width="180" height="90" rx="10" fill="#fff" stroke="${RULE}"/>
    <text x="246" y="100" font-size="14" font-weight="700" fill="${INK}">On-premises data</text>
    <text x="246" y="120" font-size="14" font-weight="700" fill="${INK}">gateway</text>
    <text x="246" y="144" font-size="12" fill="${MUT}">Bridges to the service</text>
  </g>
  <g data-area="service">
    <rect class="region" x="436" y="70" width="180" height="90" rx="10" fill="#fff" stroke="${RULE}"/>
    <text x="452" y="104" font-size="14" font-weight="700" fill="${INK}">Power BI service</text>
    <text x="452" y="126" font-size="12" fill="${MUT}">Cloud: dashboards,</text>
    <text x="452" y="142" font-size="12" fill="${MUT}">reports, models</text>
  </g>
  <text x="206" y="120" font-size="22" fill="${MUT}">&#8594;</text>
  <text x="414" y="120" font-size="22" fill="${MUT}">&#8594;</text>
</svg>`,
  },

  // ── active-screen ───────────────────────────────────────────────────────────
  {
    type: "active-screen", domain: "manage_secure", node: "workspaces_apps",
    stem: "You need to publish a report from Power BI Desktop to the Power BI service. Click the controls in the order you would use them.",
    actions: ["file", "home", "modeling", "save", "publish", "export", "publish_service", "publish_pdf"],
    answer: ["file", "publish", "publish_service"],
    explanation: "Publish from Desktop is File > Publish > Publish to Power BI (or the Publish button on the Home ribbon). Export and Save do not put the report in the service.",
    source_url: "https://learn.microsoft.com/en-us/power-bi/create-reports/desktop-upload-desktop-files",
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 300" font-family="${F}">
  <text x="24" y="30" font-size="16" font-weight="700" fill="${INK}">Power BI Desktop — File menu (schematic)</text>
  <g data-action="file" data-label="File">
    <rect class="region" x="24" y="48" width="84" height="36" rx="6" fill="#fff" stroke="${RULE}"/>
    <text x="52" y="71" font-size="14" font-weight="700" fill="${INK}">File</text>
  </g>
  <g data-action="home" data-label="Home">
    <rect class="region" x="116" y="48" width="84" height="36" rx="6" fill="#fff" stroke="${RULE}"/>
    <text x="140" y="71" font-size="14" fill="${INK}">Home</text>
  </g>
  <g data-action="modeling" data-label="Modeling">
    <rect class="region" x="208" y="48" width="108" height="36" rx="6" fill="#fff" stroke="${RULE}"/>
    <text x="240" y="71" font-size="14" fill="${INK}">Modeling</text>
  </g>
  <g data-action="save" data-label="Save">
    <rect class="region" x="24" y="100" width="200" height="36" rx="6" fill="#fff" stroke="${RULE}"/>
    <text x="40" y="123" font-size="13" fill="${INK}">Save</text>
  </g>
  <g data-action="publish" data-label="Publish">
    <rect class="region" x="24" y="142" width="200" height="36" rx="6" fill="#fff" stroke="${RULE}"/>
    <text x="40" y="165" font-size="13" fill="${INK}">Publish</text>
  </g>
  <g data-action="export" data-label="Export">
    <rect class="region" x="24" y="184" width="200" height="36" rx="6" fill="#fff" stroke="${RULE}"/>
    <text x="40" y="207" font-size="13" fill="${INK}">Export</text>
  </g>
  <g data-action="publish_service" data-label="Publish to Power BI service">
    <rect class="region" x="244" y="142" width="320" height="36" rx="6" fill="#fff" stroke="${RULE}"/>
    <text x="260" y="165" font-size="13" fill="${INK}">Publish to Power BI service</text>
  </g>
  <g data-action="publish_pdf" data-label="Export to PDF">
    <rect class="region" x="244" y="184" width="320" height="36" rx="6" fill="#fff" stroke="${RULE}"/>
    <text x="260" y="207" font-size="13" fill="${INK}">Export to PDF</text>
  </g>
</svg>`,
  },
  {
    type: "active-screen", domain: "manage_secure", node: "workspaces_apps",
    stem: "You need to assign users to an existing row-level security role in the Power BI service. Click the controls in the order you would use them.",
    actions: ["security", "schedule_refresh", "edit_credentials", "add_member", "save"],
    answer: ["security", "add_member", "save"],
    explanation: "RLS roles are defined in Desktop, then membership is assigned in the service: open the semantic model's Security, add members to the role, and Save. Schedule refresh and Edit credentials are unrelated.",
    source_url: "https://learn.microsoft.com/en-us/power-bi/enterprise/row-level-security",
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 300" font-family="${F}">
  <text x="24" y="30" font-size="16" font-weight="700" fill="${INK}">Power BI service — semantic model menu (schematic)</text>
  <g data-action="security" data-label="Security">
    <rect class="region" x="24" y="48" width="200" height="40" rx="6" fill="#fff" stroke="${RULE}"/>
    <text x="40" y="73" font-size="13" font-weight="700" fill="${INK}">Security</text>
  </g>
  <g data-action="schedule_refresh" data-label="Schedule refresh">
    <rect class="region" x="24" y="96" width="200" height="40" rx="6" fill="#fff" stroke="${RULE}"/>
    <text x="40" y="121" font-size="13" fill="${INK}">Schedule refresh</text>
  </g>
  <g data-action="edit_credentials" data-label="Edit credentials">
    <rect class="region" x="24" y="144" width="200" height="40" rx="6" fill="#fff" stroke="${RULE}"/>
    <text x="40" y="169" font-size="13" fill="${INK}">Edit credentials</text>
  </g>
  <g data-action="add_member" data-label="Add member">
    <rect class="region" x="260" y="48" width="200" height="40" rx="6" fill="#fff" stroke="${RULE}"/>
    <text x="276" y="73" font-size="13" font-weight="700" fill="${INK}">Add member</text>
  </g>
  <g data-action="save" data-label="Save">
    <rect class="region" x="260" y="96" width="200" height="40" rx="6" fill="#fff" stroke="${RULE}"/>
    <text x="276" y="121" font-size="13" font-weight="700" fill="${INK}">Save</text>
  </g>
</svg>`,
  },
];

const bankPath = "PL300/bank.json";
const bank = JSON.parse(fs.readFileSync(bankPath, "utf8").replace(/^\uFEFF/, ""));
const seen = new Set(bank.map((q) => q.id));
const now = new Date().toISOString();
let added = 0;
for (const it of items) {
  const qid = id(it.stem);
  if (seen.has(qid)) { console.log("skip (exists):", qid); continue; }
  bank.push({
    id: qid,
    domain: it.domain,
    node: it.node,
    type: it.type,
    stem: it.stem,
    svg: it.svg,
    areas: it.type === "hot-area" ? it.areas : null,
    actions: it.type === "active-screen" ? it.actions : null,
    answer: it.answer,
    gradeable: true,
    multi: false,
    explanation: it.explanation,
    verification: {
      status: "confirmed",
      source_url: it.source_url,
      note: "Authored, doc-grounded diagram item (schematic SVG, not an exam screenshot; facts already doc-verified in the existing bank).",
      confidence: "high",
      checked_at: now,
      pass: "authored-diagram",
    },
  });
  added++;
}
fs.writeFileSync(bankPath, JSON.stringify(bank, null, 2) + "\n", "utf8");
console.log("added diagram items:", added);
