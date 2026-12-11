/**
 * scan-repair.mjs — measure scan damage and validate a proposed text repair.
 *
 * The SAP-C03 bank carries two dumps digitised from PDFs. Their damage is
 * physical, not editorial: spaces lost between words, sentence punctuation
 * dropped, and characters misread by the OCR (I for 1, l for 1, O for 0,
 * B for 8). A local model is good at proposing the repaired text; it is also
 * perfectly capable of quietly rewriting the question. So the model proposes
 * and this module decides, character by character, whether each edit is a
 * physical repair. Anything else is rejected and the original is kept.
 *
 * Nothing here reads an answer key, and nothing here changes one.
 */

/** Damage families. Detectors are deliberately narrow: a false positive costs
 *  a review line, a false negative leaves a mangled question in the bank. */
const GLUED_PUNCT = /(?<![A-Za-z0-9)-])[A-Za-z0-9)-]{1,40}[.,:;][A-Z][a-z]{2,}/g;
const IAM_ACTION = /^(?:s3|iam|sts|kms|ec2|backup|cloudformation|lambda|sqs|sns|dynamodb|rds|logs|ecr|ecs|eks|secretsmanager|ssm|route53|cloudfront|elasticloadbalancing|execute-api|codecommit|cloudtrail|config|kinesis|glue|athena|redshift|bedrock|aws)[.:]/;
const TLD_OR_FILE = /\.(?:com|org|net|io|edu|gov|co|ai|csv|json|txt|pdf|sql|html?|xlsx?|docx?|zip|parquet|mjs|js|py|png|jpe?g|svg)$/i;
// Qualified names that are SUPPOSED to be glued: `Table.Unpivot`, `dbo.Customer`,
// `List.Select`. Flagging them would make the residue count report our own repairs
// as damage, and the pass would try to un-repair them.
const QUALIFIED_NAME = /^(?:Table|List|Text|Record|Value|Number|Date|DateTime|Duration|Splitter|QuoteStyle|Excel|Geography|Json|Binary|Type|Uri|Lines|dbo|Dimension|Fact)\.(?!The\b|This\b|You\b|A\b|An\b|Which\b|What\b|All\b|Each\b|Users\b|Company\b|If\b|In\b|It\b|To\b|For\b|When\b|After\b|Before\b|Then\b)/;
const CAMEL_FUSE = /\b[a-z]{3,}(?:[A-Z][a-z]{2,})+[a-z]*\b|\b[a-z]{3,}[A-Z]{2,}[a-z]+\b/g;
const MISSING_STOP = /(?:[a-z]{3,}) (?:The|This|These|Which|What|All|Each|Users|Company|Partners|You)\b(?= [a-z])/;
const OCR_WORDS = [
  /\bus-(?:east|west)-I\b/, /\beu-(?:west|central|north|south)-I\b/, /\bap-[a-z]+-(?:north|south|east|west)-I\b/,
  /\bNL B\b|\bAL B\b/, // GWLB dropped: it is a real service, not an OCR of NLB
  /\bDynamoOB\b|\bKinesi s\b/, /\bOngin\b|\bOngm\b|\bMops\b|\bSlte\b|\bLambdA\b|\bxsv\b|\bare2[0-9]\b|\bol the\b/,
  /\bSol Server\b|\bSOL Server\b|\bBot03\b|\bE8S\b/, /\bAZ[Il]\b/,
];

/** Words that are AWS service/product names the dictionary does not carry. */
export const KNOWN_TERMS = new Set(
  ('privatelink cloudwatch cloudtrail cloudfront cloudformation dynamodb elasticache memorydb opensearch redshift quicksight kinesisfirehose kinesis eventbridge sagemaker bedrock guardrails sagemakerendpoint snowball datasync directconnect globalaccelerator storagegateway transferfamily migrationhub directoryservice organizations controltower servicecatalog secretsmanager systemsmanager costexplorer computeoptimizer trustedadvisor firewallmanager networkfirewall verifiedaccess vpclattice cloudmap autoscaling ecs eks ecr efs ebs natgateways availabilityzones apigateway appflow mqactivenativemq elb alb nlb gwlb codecommit codebuild codedeploy codepipeline stacksets spotfleet reservedinstances savingsplans')
    .split(' '),
);

/** All strings belonging to one item, so family counts are per question. */
export function detectScanDamage(strings) {
  const whole = strings.filter(Boolean).join(' ');
  const families = {};
  if (OCR_WORDS.some((re) => re.test(whole))) families.ocr = true;
  const glued = [];
  for (const m of whole.matchAll(GLUED_PUNCT)) {
    if (IAM_ACTION.test(m[0])) continue;      // s3:DeleteObject is not damage
    if (TLD_OR_FILE.test(m[0])) continue;     // Amazon.com is not damage
    if (QUALIFIED_NAME.test(m[0])) continue;  // Table.Unpivot is not damage
    glued.push(m[0]);
  }
  if (glued.length) families.glued_punct = true;
  // `(.waitForTaskToken)` is the literal Step Functions API field, not damage.
  if (CAMEL_FUSE.test(whole.replace(/\.waitForTaskToken/g, ''))) families.camel = true;
  if (MISSING_STOP.test(whole)) families.missing_stop = true;
  if (/__/.test(whole)) families.junk = true;
  return { families: Object.keys(families), glued: glued.slice(0, 8) };
}

/** Word frequency over a corpus, case-insensitive, punctuation stripped. */
export function buildWordFrequency(strings) {
  const freq = new Map();
  for (const s of strings) {
    for (const w of String(s || '').match(/[A-Za-z][A-Za-z'-]*/g) || []) {
      const k = w.toLowerCase();
      freq.set(k, (freq.get(k) || 0) + 1);
    }
  }
  return freq;
}

// Characters an OCR engine confuses with one another. Symmetric by construction.
const CONFUSABLE = [
  'i1l|I',
  'o0O',
  'b8B',
  's5S',
  'z2Z',
  'g6q9G',
  't7T',
  'a4A',
  'e3E',
  'c«({[C',
  '»,)}]',
];
const classOf = (ch) => {
  for (const g of CONFUSABLE) if (g.includes(ch)) return g;
  return ch;
};
/** Lowercase, drop every character class distinction the OCR cannot make. */
const ocrCanon = (s) => [...String(s || '').toLowerCase()].map(classOf).join('');
const noSpace = (s) => String(s || '').replace(/\s+/g, '');
const PUNCT = /[.,;:!?'"()[\]{}]/g;
const noPunctSpace = (s) => String(s || '').replace(PUNCT, '').replace(/\s+/g, '');

/**
 * Apply the deterministic rules to a whole bank.
 * Returns one entry per item, with the same shape the bank uses, so a caller can
 * either write it (repair_scan_text) or send it to a model (msi_repair_scan).
 */
export function deterministicPass(items, repairer) {
  return items.map((i) => ({
    id: i.id,
    stem: repairer.one(i.stem || ''),
    options: (i.options || []).map((o) => ({ ...o, text: repairer.one(o.text || '') })),
    explanation: repairer.one(i.explanation || ''),
  }));
}

const lev = (a, b) => {
  if (a === b) return 0;
  const m = a.length, n = b.length;
  if (!m || !n) return Math.max(m, n);
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[n];
};

/** LCS over chunk lists; returns matched index pairs. */
function lcsPairs(a, b) {
  const n = a.length, m = b.length;
  const dp = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const pairs = [];
  let i = 0, j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) { pairs.push([i, j]); i++; j++; }
    else if (dp[i + 1][j] >= dp[i][j + 1]) i++;
    else j++;
  }
  return pairs;
}

/**
 * Reconcile a proposed text against the original.
 * Returns the original text with only the physical repairs applied, plus what
 * was accepted and what was refused.
 *
 * @param {string} original
 * @param {string} proposed
 * @param {Map<string,number>} freq  corpus word frequency
 */
export function reconcile(original, proposed, freq = new Map()) {
  const oldText = String(original ?? '');
  const newText = String(proposed ?? '');
  if (oldText === newText) return { text: oldText, accepted: [], rejected: [] };

  const oldChunks = oldText.split(/\s+/).filter(Boolean);
  const newChunks = newText.split(/\s+/).filter(Boolean);
  const pairs = lcsPairs(oldChunks, newChunks);

  // Walk the equal anchors, collecting the runs of chunks between them.
  const out = [];
  const accepted = [];
  const rejected = [];
  let oi = 0, ni = 0;

  const judge = (oldRun, newRun) => {
    const O = oldRun.join(' '), N = newRun.join(' ');
    // 1. spacing only — the same characters, spaces moved
    if (noSpace(O) === noSpace(N)) return { ok: true, why: 'spacing' };
    // 2. punctuation added or moved, nothing else changed
    if (noPunctSpace(O) === noPunctSpace(N)) return { ok: true, why: 'punctuation' };
    // 3. case only
    if (O.toLowerCase() === N.toLowerCase()) return { ok: true, why: 'case' };
    // 4. OCR-class characters only (optionally with punctuation inserted)
    if (ocrCanon(noSpace(O)) === ocrCanon(noSpace(N))) return { ok: true, why: 'ocr-char' };
    if (ocrCanon(noPunctSpace(O)) === ocrCanon(noPunctSpace(N))) return { ok: true, why: 'ocr-char+punct' };
    // 5. one word replaced by a word the corpus spells this way far more often.
    //    The suffix guard is what keeps an editorial pluralisation ("requirement"
    //    -> "requirements") out: that is grammar, not a misread glyph.
    if (oldRun.length === 1 && newRun.length === 1) {
      const a = oldRun[0].replace(PUNCT, '');
      const b = newRun[0].replace(PUNCT, '');
      const al = a.toLowerCase(), bl = b.toLowerCase();
      const fa = freq.get(al) || 0, fb = freq.get(bl) || 0;
      const inflected = ['s', 'es', 'd', 'ed', 'ing', 'ly'].some((suf) => bl === al + suf || al === bl + suf);
      const longEnough = Math.min(a.length, b.length) >= 3 || /[0-9]/.test(a);
      if (!inflected && longEnough && lev(al, bl) <= 2 && fb >= 3 && (fa <= 1 || fb >= 3 * fa)) {
        return { ok: true, why: 'ocr-word' };
      }
    }
    return { ok: false, why: 'rewrite' };
  };

  const flush = (oEnd, nEnd) => {
    const oldRun = oldChunks.slice(oi, oEnd);
    const newRun = newChunks.slice(ni, nEnd);
    oi = oEnd;
    ni = nEnd;
    if (!oldRun.length && !newRun.length) return;
    if (!oldRun.length) {
      rejected.push({ from: "", to: newRun.join(" "), why: "added" });
      return; // never add content, however plausible
    }
    if (!newRun.length) {
      rejected.push({ from: oldRun.join(" "), to: "", why: "deleted" });
      out.push(...oldRun); // never lose content
      return;
    }
    const verdict = judge(oldRun, newRun);
    if (verdict.ok) {
      accepted.push({ from: oldRun.join(" "), to: newRun.join(" "), why: verdict.why });
      out.push(...newRun);
    } else {
      rejected.push({ from: oldRun.join(" "), to: newRun.join(" "), why: verdict.why });
      out.push(...oldRun);
    }
  };

  let op = 0, np = 0;
  for (const [i, j] of pairs) {
    flush(i, j);
    out.push(oldChunks[i]);
    oi = i + 1;
    ni = j + 1;
    op = i + 1;
    np = j + 1;
  }
  flush(oldChunks.length, newChunks.length);

  const text = out.join(' ');
  // The join above re-spaces every boundary, which is exactly what the PDF lost.
  // Cap total character movement so a runaway proposal is refused whole rather
  // than half-applied.
  const a = noSpace(oldText), b = noSpace(text);
  const ratio = lev(a, b) / Math.max(a.length, 1);
  if (lev(a, b) > 6 && lev(a, b) / Math.max(a.length, 1) > 0.08) {
    return { text: oldText, accepted: [], rejected: [{ from: '[whole text]', to: '[whole text]', why: 'too-much-change' }] };
  }
  return { text, accepted, rejected };
}
