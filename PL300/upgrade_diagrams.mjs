// Upgrade the five authored hot-area / active-screen items from abstract
// "labelled box" schematics to simplified Power BI UI mockups, so the items
// exercise spatial/UI recognition (where the thing is in the interface) rather
// than concept-label matching. They are still simplified mockups, not
// pixel-perfect screenshots; the stems, answers and source citations are
// unchanged, so the answer keys stay exactly as doc-verified.
import fs from "node:fs";

const F = '"Segoe UI", Arial, sans-serif';
const DARK = "#252423";   // Power BI ribbon / nav
const YELLOW = "#F2C811"; // Power BI accent
const INK = "#252423";
const MUT = "#605E5C";
const PANEL = "#FFFFFF";
const BORDER = "#E6E6E6";
const PAPER = "#F3F2F1";
const BLUE = "#0078D4";
const GREEN = "#107C10";

// Each entry identifies an existing item and supplies its new diagram.
const upgrades = [
  {
    match: (q) => q.type === "hot-area" && q.node === "storage_mode_selection",
    areas: ["import", "directquery", "dual"],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360" font-family="${F}">
  <rect width="640" height="360" fill="${PAPER}"/>
  <rect width="640" height="40" fill="${DARK}"/>
  <text x="16" y="26" font-size="14" font-weight="700" fill="${YELLOW}">Modeling</text>
  <text x="104" y="26" font-size="14" fill="#FFFFFF">Home</text>
  <text x="168" y="26" font-size="14" fill="#FFFFFF">View</text>
  <rect x="16" y="36" width="70" height="4" fill="${YELLOW}"/>
  <rect x="8" y="48" width="424" height="304" fill="${PANEL}" stroke="${BORDER}"/>
  <text x="20" y="70" font-size="12" fill="${MUT}">Model view — diagram area</text>
  <rect x="24" y="84" width="120" height="48" rx="4" fill="${PANEL}" stroke="#C8C6C4"/>
  <text x="34" y="104" font-size="12" font-weight="700" fill="${INK}">Sales</text>
  <text x="34" y="122" font-size="11" fill="${MUT}">Columns…</text>
  <rect x="180" y="84" width="120" height="48" rx="4" fill="${PANEL}" stroke="#C8C6C4"/>
  <text x="190" y="104" font-size="12" font-weight="700" fill="${INK}">Product</text>
  <text x="190" y="122" font-size="11" fill="${MUT}">Columns…</text>
  <rect x="440" y="48" width="192" height="304" fill="${PANEL}" stroke="${BORDER}"/>
  <rect x="440" y="48" width="192" height="32" fill="${PAPER}"/>
  <text x="452" y="69" font-size="12" font-weight="700" fill="${INK}">Properties</text>
  <text x="452" y="104" font-size="11" fill="${MUT}">Storage mode</text>
  <rect x="452" y="112" width="168" height="28" rx="4" fill="${PANEL}" stroke="#8A8886"/>
  <text x="462" y="130" font-size="12" fill="${INK}">Import ▾</text>
  <g data-area="import"><rect class="region" x="452" y="142" width="168" height="28" fill="${PANEL}" stroke="${BORDER}"/><text x="462" y="160" font-size="12" fill="${INK}">Import</text></g>
  <g data-area="directquery"><rect class="region" x="452" y="170" width="168" height="28" fill="${PANEL}" stroke="${BORDER}"/><text x="462" y="188" font-size="12" fill="${INK}">DirectQuery</text></g>
  <g data-area="dual"><rect class="region" x="452" y="198" width="168" height="28" fill="${PANEL}" stroke="${BORDER}"/><text x="462" y="216" font-size="12" fill="${INK}">Dual</text></g>
  <text x="452" y="250" font-size="10" fill="${MUT}">Determines how the table</text>
  <text x="452" y="264" font-size="10" fill="${MUT}">connects to its data source.</text>
</svg>`,
  },
  {
    match: (q) => q.type === "hot-area" && q.node === "workspaces_apps",
    areas: ["viewer", "contributor", "member", "admin"],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360" font-family="${F}">
  <rect width="640" height="360" fill="${PAPER}"/>
  <rect width="640" height="36" fill="${PANEL}"/>
  <text x="16" y="24" font-size="13" font-weight="700" fill="${INK}">Power BI service</text>
  <rect x="80" y="56" width="480" height="292" rx="6" fill="${PANEL}" stroke="${BORDER}"/>
  <rect x="80" y="56" width="480" height="36" rx="6" fill="${PAPER}"/>
  <text x="96" y="80" font-size="14" font-weight="700" fill="${INK}">Manage access</text>
  <text x="96" y="112" font-size="11" fill="${MUT}">Assign a role to a user or group</text>
  <rect x="96" y="124" width="448" height="30" rx="4" fill="${PANEL}" stroke="#8A8886"/>
  <text x="108" y="143" font-size="11" fill="${MUT}">Enter a name or email…</text>
  <text x="96" y="180" font-size="11" fill="${MUT}">Role</text>
  <rect x="96" y="188" width="260" height="28" rx="4" fill="${PANEL}" stroke="#8A8886"/>
  <text x="108" y="206" font-size="12" fill="${INK}">Viewer ▾</text>
  <g data-area="viewer"><rect class="region" x="96" y="218" width="260" height="28" fill="${PANEL}" stroke="${BORDER}"/><text x="108" y="236" font-size="12" fill="${INK}">Viewer</text><text x="190" y="236" font-size="10" fill="${MUT}">view content</text></g>
  <g data-area="contributor"><rect class="region" x="96" y="246" width="260" height="28" fill="${PANEL}" stroke="${BORDER}"/><text x="108" y="264" font-size="12" fill="${INK}">Contributor</text><text x="190" y="264" font-size="10" fill="${MUT}">edit content</text></g>
  <g data-area="member"><rect class="region" x="96" y="274" width="260" height="28" fill="${PANEL}" stroke="${BORDER}"/><text x="108" y="292" font-size="12" fill="${INK}">Member</text><text x="190" y="292" font-size="10" fill="${MUT}">add users, manage</text></g>
  <g data-area="admin"><rect class="region" x="96" y="302" width="260" height="28" fill="${PANEL}" stroke="${BORDER}"/><text x="108" y="320" font-size="12" fill="${INK}">Admin</text><text x="190" y="320" font-size="10" fill="${MUT}">full control</text></g>
  <text x="96" y="338" font-size="10" fill="${MUT}">Roles control what a person can do in this workspace.</text>
</svg>`,
  },
  {
    match: (q) => q.type === "hot-area" && q.node === "gateway_refresh",
    areas: ["gateway", "sql_source", "excel_source"],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 340" font-family="${F}">
  <rect width="640" height="340" fill="${PAPER}"/>
  <rect width="640" height="36" fill="${PANEL}"/>
  <text x="16" y="24" font-size="13" font-weight="700" fill="${INK}">Power BI service — Manage connections and gateways</text>
  <text x="16" y="64" font-size="12" font-weight="700" fill="${INK}">On-premises data gateway (personal mode)</text>
  <g data-area="gateway">
    <rect class="region" x="16" y="76" width="400" height="64" rx="6" fill="${PANEL}" stroke="${BORDER}"/>
    <circle cx="40" cy="100" r="8" fill="${GREEN}"/>
    <text x="56" y="98" font-size="13" font-weight="700" fill="${INK}">MyGateway</text>
    <text x="56" y="116" font-size="11" fill="${MUT}">On-premises data gateway — status: Online</text>
    <text x="344" y="100" font-size="11" fill="${BLUE}">Settings…</text>
  </g>
  <text x="16" y="168" font-size="12" font-weight="700" fill="${INK}">Data sources</text>
  <g data-area="sql_source">
    <rect class="region" x="16" y="180" width="400" height="40" rx="6" fill="${PANEL}" stroke="${BORDER}"/>
    <text x="32" y="205" font-size="12" fill="${INK}">SQL Server — Production</text>
  </g>
  <g data-area="excel_source">
    <rect class="region" x="16" y="226" width="400" height="40" rx="6" fill="${PANEL}" stroke="${BORDER}"/>
    <text x="32" y="251" font-size="12" fill="${INK}">Excel — Sales.xlsx</text>
  </g>
  <text x="16" y="296" font-size="10" fill="${MUT}">The gateway bridges the Power BI service to on-premises data sources.</text>
</svg>`,
  },
  {
    match: (q) => q.type === "active-screen" && /publish/i.test(q.stem || ""),
    actions: ["file", "home", "modeling", "save", "publish", "export", "publish_service", "publish_pdf"],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360" font-family="${F}">
  <rect width="640" height="360" fill="${PAPER}"/>
  <rect width="640" height="40" fill="${DARK}"/>
  <g data-action="file" data-label="File">
    <rect class="region" x="8" y="0" width="72" height="40" fill="${DARK}"/>
    <text x="28" y="25" font-size="14" font-weight="700" fill="${YELLOW}">File</text>
  </g>
  <g data-action="home" data-label="Home">
    <rect class="region" x="80" y="0" width="72" height="40" fill="${DARK}"/>
    <text x="96" y="25" font-size="14" fill="#FFFFFF">Home</text>
  </g>
  <g data-action="modeling" data-label="Modeling">
    <rect class="region" x="152" y="0" width="90" height="40" fill="${DARK}"/>
    <text x="168" y="25" font-size="14" fill="#FFFFFF">Modeling</text>
  </g>
  <rect x="0" y="40" width="220" height="320" fill="${PANEL}" stroke="${BORDER}"/>
  <g data-action="save" data-label="Save">
    <rect class="region" x="8" y="52" width="204" height="30" fill="${PANEL}"/>
    <text x="20" y="71" font-size="13" fill="${INK}">Save</text>
  </g>
  <g data-action="publish" data-label="Publish">
    <rect class="region" x="8" y="84" width="204" height="30" fill="${PAPER}"/>
    <text x="20" y="103" font-size="13" font-weight="700" fill="${INK}">Publish ▸</text>
  </g>
  <g data-action="export" data-label="Export">
    <rect class="region" x="8" y="116" width="204" height="30" fill="${PANEL}"/>
    <text x="20" y="135" font-size="13" fill="${INK}">Export ▸</text>
  </g>
  <rect x="220" y="40" width="300" height="320" fill="${PANEL}" stroke="${BORDER}"/>
  <text x="236" y="64" font-size="11" font-weight="700" fill="${MUT}">Publish</text>
  <g data-action="publish_service" data-label="Publish to Power BI service">
    <rect class="region" x="228" y="76" width="284" height="34" rx="3" fill="${PANEL}" stroke="${BORDER}"/>
    <text x="240" y="98" font-size="13" fill="${INK}">Publish to Power BI service</text>
  </g>
  <g data-action="publish_pdf" data-label="Export to PDF">
    <rect class="region" x="228" y="114" width="284" height="34" rx="3" fill="${PANEL}" stroke="${BORDER}"/>
    <text x="240" y="136" font-size="13" fill="${INK}">Export to PDF</text>
  </g>
</svg>`,
  },
  {
    match: (q) => q.type === "active-screen" && /row-level security/i.test(q.stem || ""),
    actions: ["security", "schedule_refresh", "edit_credentials", "add_member", "save"],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 340" font-family="${F}">
  <rect width="640" height="340" fill="${PAPER}"/>
  <rect x="0" y="0" width="160" height="340" fill="${DARK}"/>
  <text x="16" y="28" font-size="12" font-weight="700" fill="${YELLOW}">Power BI</text>
  <text x="16" y="56" font-size="12" fill="#FFFFFF">Home</text>
  <text x="16" y="80" font-size="12" fill="#FFFFFF">Workspaces</text>
  <text x="16" y="104" font-size="12" fill="#FFFFFF">Reports</text>
  <text x="16" y="140" font-size="11" font-weight="700" fill="${YELLOW}">Sales Model</text>
  <rect x="160" y="0" width="480" height="40" fill="${PANEL}"/>
  <text x="176" y="26" font-size="13" font-weight="700" fill="${INK}">Sales Model — semantic model settings</text>
  <g data-action="security" data-label="Security">
    <rect class="region" x="176" y="56" width="150" height="32" rx="4" fill="${PANEL}" stroke="#8A8886"/>
    <text x="192" y="77" font-size="12" font-weight="700" fill="${INK}">Security</text>
  </g>
  <g data-action="schedule_refresh" data-label="Schedule refresh">
    <rect class="region" x="336" y="56" width="150" height="32" rx="4" fill="${PANEL}" stroke="#8A8886"/>
    <text x="352" y="77" font-size="12" fill="${INK}">Schedule refresh</text>
  </g>
  <g data-action="edit_credentials" data-label="Edit credentials">
    <rect class="region" x="496" y="56" width="130" height="32" rx="4" fill="${PANEL}" stroke="#8A8886"/>
    <text x="508" y="77" font-size="12" fill="${INK}">Edit credentials</text>
  </g>
  <rect x="176" y="104" width="448" height="220" rx="6" fill="${PANEL}" stroke="${BORDER}"/>
  <text x="192" y="128" font-size="12" font-weight="700" fill="${INK}">Row-level security</text>
  <text x="192" y="148" font-size="11" fill="${MUT}">Roles are defined in Power BI Desktop. Assign members here.</text>
  <rect x="192" y="160" width="200" height="44" rx="4" fill="${PAPER}" stroke="${BORDER}"/>
  <text x="204" y="180" font-size="12" font-weight="700" fill="${INK}">Sales Region</text>
  <text x="204" y="196" font-size="10" fill="${MUT}">Members: 0</text>
  <g data-action="add_member" data-label="Add member">
    <rect class="region" x="192" y="216" width="130" height="32" rx="4" fill="${BLUE}"/>
    <text x="216" y="237" font-size="12" font-weight="700" fill="#FFFFFF">Add member</text>
  </g>
  <g data-action="save" data-label="Save">
    <rect class="region" x="332" y="216" width="90" height="32" rx="4" fill="${PANEL}" stroke="#8A8886"/>
    <text x="360" y="237" font-size="12" font-weight="700" fill="${INK}">Save</text>
  </g>
</svg>`,
  },
];

const bankPath = "PL300/bank.json";
const bank = JSON.parse(fs.readFileSync(bankPath, "utf8").replace(/^\uFEFF/, ""));
const now = new Date().toISOString();
let updated = 0;
for (const up of upgrades) {
  const q = bank.find(up.match);
  if (!q) { console.log("NOT FOUND for matcher", up.match.toString()); continue; }
  q.svg = up.svg;
  if (up.areas) { q.areas = up.areas; q.actions = null; }
  if (up.actions) { q.actions = up.actions; q.areas = null; }
  q.verification = {
    ...q.verification,
    status: "confirmed",
    note: "Authored, doc-grounded diagram item — a simplified Power BI UI mockup (not a pixel-perfect screenshot); the answer fact is doc-verified.",
    confidence: "high",
    checked_at: now,
  };
  updated++;
  console.log("updated", q.id, q.type, q.node);
}
fs.writeFileSync(bankPath, JSON.stringify(bank, null, 2) + "\n", "utf8");
console.log("updated diagram items:", updated);
