// Nexus RAG, ported to the browser with Transformers.js (same stages as app.py)
const DOCS = [
  "Password policy requires a minimum of 12 characters, including numbers and symbols.",
  "The company's remote work policy allows employees to work from home up to 3 days a week.",
  "For multi-factor authentication (MFA), users must use a registered hardware token or authenticator app.",
  "Network firewall configurations are updated bi-weekly by the SecOps infrastructure team.",
  "Annual performance reviews happen every December, followed by compensation adjustments in January.",
  "Access to production databases requires an approved JIRA ticket and temporary IAM role elevation.",
];
const $ = (id) => document.getElementById(id);
const ar = () => document.documentElement.lang === "ar";
$("kb").innerHTML = DOCS.map((d) => `<li>${d}</li>`).join("");

// ---- BM25 (same as rank_bm25 BM25Okapi defaults, whitespace tokens like app.py) ----
const tokenize = (s) => s.toLowerCase().split(" ");
const K1 = 1.5, B = 0.75, EPS = 0.25;
const corpus = DOCS.map(tokenize);
const avgdl = corpus.reduce((s, d) => s + d.length, 0) / corpus.length;
const df = {};
corpus.forEach((d) => new Set(d).forEach((w) => (df[w] = (df[w] || 0) + 1)));
const idf = {}; let idfSum = 0; const neg = [];
for (const w in df) { const v = Math.log(corpus.length - df[w] + 0.5) - Math.log(df[w] + 0.5); idf[w] = v; idfSum += v; if (v < 0) neg.push(w); }
const avgIdf = idfSum / Object.keys(idf).length;
neg.forEach((w) => (idf[w] = EPS * avgIdf));
function bm25(q) {
  return corpus.map((d) => {
    const tf = {}; d.forEach((w) => (tf[w] = (tf[w] || 0) + 1));
    return q.reduce((s, w) => { const f = tf[w] || 0; return s + (idf[w] || 0) * (f * (K1 + 1)) / (f + K1 * (1 - B + B * d.length / avgdl)); }, 0);
  });
}
const norm = (a) => { const mx = Math.max(...a), mn = Math.min(...a); return mx === mn ? a.map(() => 0) : a.map((x) => (x - mn) / (mx - mn)); };

// ---- loading ----
let T, emb, tok, ce, docVecs;
const files = {};
function progress(p) {
  if (p.status === "progress" && p.file) { files[p.name + p.file] = [p.loaded || 0, p.total || 0]; }
  let l = 0, t = 0; for (const k in files) { l += files[k][0]; t += files[k][1]; }
  if (t) { $("pbar").style.width = Math.min(100, (100 * l) / t).toFixed(1) + "%"; $("ptxt").textContent = (ar() ? "جارٍ تحميل النماذج… " : "Downloading models… ") + Math.round(l / 1e6) + " / " + Math.round(t / 1e6) + " MB"; }
}
async function load() {
  $("pre").hidden = true; $("prog").hidden = false;
  $("ptxt").textContent = ar() ? "جارٍ التجهيز…" : "Getting ready…";
  T = await import("https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2");
  emb = await T.pipeline("feature-extraction", "Xenova/all-MiniLM-L6-v2", { dtype: "q8", progress_callback: progress });
  tok = await T.AutoTokenizer.from_pretrained("Xenova/ms-marco-MiniLM-L-6-v2", { progress_callback: progress });
  ce = await T.AutoModelForSequenceClassification.from_pretrained("Xenova/ms-marco-MiniLM-L-6-v2", { dtype: "q8", progress_callback: progress });
  docVecs = (await emb(DOCS, { pooling: "mean", normalize: true })).tolist();
  $("prog").hidden = true; $("ui").hidden = false; $("q").focus();
}
$("start").addEventListener("click", () => load().catch((e) => { $("ptxt").textContent = (ar() ? "تعذّر التحميل: " : "Couldn't load: ") + e.message; }));

// ---- ask ----
const esc = (s) => s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);
const short = (s) => esc(s.length > 60 ? s.slice(0, 58) + "…" : s);
function card(title, rows) { return `<div class="sg2"><b>${title}</b><ol>${rows.map(([d, s]) => `<li>${short(d)} <span class="sc">${s}</span></li>`).join("")}</ol></div>`; }
const top3 = (scores) => scores.map((s, i) => [i, s]).sort((a, b) => b[1] - a[1]).slice(0, 3);
async function ask(q) {
  q = q.trim(); if (!q) return;
  $("ask").disabled = true; $("ans").textContent = "…"; $("anl").hidden = true; $("stages").innerHTML = "";
  try {
    const kw = bm25(tokenize(q));
    const qv = (await emb(q, { pooling: "mean", normalize: true })).tolist()[0];
    const sem = docVecs.map((d) => d.reduce((s, x, i) => s + x * qv[i], 0));
    const nk = norm(kw), ns = norm(sem);
    const hyb = nk.map((x, i) => 0.5 * x + 0.5 * ns[i]);
    const cand = top3(hyb).map(([i]) => i);
    const inp = tok(cand.map(() => q), { text_pair: cand.map((i) => DOCS[i]), padding: true, truncation: true });
    const logits = (await ce(inp)).logits.tolist().map((r) => r[0]);
    const order = logits.map((s, j) => [cand[j], s]).sort((a, b) => b[1] - a[1]);
    const best = DOCS[order[0][0]];
    $("stages").innerHTML =
      card("1 · BM25", top3(kw).map(([i, s]) => [DOCS[i], s.toFixed(2)])) +
      card("2 · Dense", top3(sem).map(([i, s]) => [DOCS[i], s.toFixed(2)])) +
      card("3 · Fused top 3", cand.map((i) => [DOCS[i], hyb[i].toFixed(2)])) +
      card("4 · Re-ranked", order.map(([i, s]) => [DOCS[i], s.toFixed(2)]));
    $("anl").hidden = false;
    $("ans").textContent = best;
  } catch (e) { $("ans").textContent = "Error: " + e.message; }
  $("ask").disabled = false;
}
$("qf").addEventListener("submit", (e) => { e.preventDefault(); ask($("q").value); });
$("chips").addEventListener("click", (e) => { if (e.target.tagName === "BUTTON") { $("q").value = e.target.textContent; ask(e.target.textContent); } });
