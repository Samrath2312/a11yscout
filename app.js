const sample = {
  url: "https://fieldnotes.studio",
  title: "Fieldnotes — a little room to think",
  scannedAt: new Date().toISOString(),
  stats: { images: 12, fields: 5 },
  issues: [
    { title: "Images need text alternatives", severity: "critical", description: "Images without useful alternative text are invisible to people using screen readers. Add a concise description, or alt=\"\" when the image is decorative.", snippet: '<img src="/images/quiet-morning.jpg" class="hero-image">', wcag: "1.1.1 Non-text Content", fix: "Add an alt attribute that describes the image's purpose." },
    { title: "Form field has no accessible name", severity: "serious", description: "People who use screen readers need a name that explains what to enter. Connect a visible label with for/id, or add an aria-label.", snippet: '<input type="email" placeholder="Your email address">', wcag: "4.1.2 Name, Role, Value", fix: 'Add a <label for="field-id"> and match it to the field’s id.' },
    { title: "Form field has no accessible name", severity: "serious", description: "People who use screen readers need a name that explains what to enter. Connect a visible label with for/id, or add an aria-label.", snippet: '<textarea placeholder="Leave a little note…">', wcag: "4.1.2 Name, Role, Value", fix: 'Add a <label for="field-id"> and match it to the field’s id.' },
    { title: "Page language is missing", severity: "moderate", description: "Screen readers use the page language to pronounce content. Set the document language on the html element.", snippet: '<html class="site-shell">', wcag: "3.1.1 Language of Page", fix: 'Add lang="en" (or the page’s primary language) to <html>.' },
    { title: "Link destination is unclear", severity: "moderate", description: "This link points nowhere. Give it a meaningful destination or use a button for an action.", snippet: '<a href="#" class="read-more">Read the story</a>', wcag: "2.4.4 Link Purpose", fix: "Use a real href or replace the link with a button." }
  ]
};
let report = null;
let activeFilter = "all";
const $ = (selector) => document.querySelector(selector);
const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

function tally(issues) { return issues.reduce((o, issue) => (o[issue.severity] = (o[issue.severity] || 0) + 1, o), {}); }
function paint(data) {
  report = data;
  const counts = tally(data.issues);
  $("#results").hidden = false;
  $("#scan-meta").textContent = `${data.title}  ·  ${new URL(data.url).host}  ·  ${new Date(data.scannedAt).toLocaleString()}`;
  $("#preview-url").textContent = new URL(data.url).host;
  $("#issue-count").textContent = data.issues.length;
  $("#summary-grid").innerHTML = [
    [data.issues.length, "POTENTIAL BARRIERS"],
    [counts.critical || 0, "NEEDS ATTENTION FIRST"],
    [data.stats?.images ?? "—", "IMAGES LOOKED AT"],
    [data.stats?.fields ?? "—", "FIELDS LOOKED AT"]
  ].map(([value, label]) => `<div class="summary-cell"><div class="summary-value">${value}</div><div class="summary-label">${label}</div></div>`).join("");
  renderIssues();
  $("#results").scrollIntoView({ behavior: "smooth", block: "start" });
}
function renderIssues() {
  const found = report.issues.map((issue, index) => ({ ...issue, index })).filter((i) => activeFilter === "all" || i.severity === activeFilter);
  $("#issue-list").innerHTML = found.map((i) => `<article class="issue-card ${i.index === 0 ? "selected" : ""}" tabindex="0" data-index="${i.index}" aria-label="${escapeHtml(i.severity)}: ${escapeHtml(i.title)}"><div class="issue-title-row"><span class="severity-dot ${escapeHtml(i.severity)}"></span><span class="issue-title">${escapeHtml(i.title)}</span><span class="issue-pill ${escapeHtml(i.severity)}">${i.severity === "critical" ? "URGENT" : i.severity === "serious" ? "WORTH A LOOK" : "GOOD TO KNOW"}</span></div><p class="issue-description">${escapeHtml(i.description)}</p><div class="issue-bottom"><span class="wcag">WCAG ${escapeHtml(i.wcag)}</span><span class="fix-hint">${escapeHtml(i.fix)} <span>↗</span></span></div></article>`).join("");
  $("#empty-state").hidden = found.length > 0;
  document.querySelectorAll(".issue-card").forEach((card) => {
    const choose = () => { document.querySelectorAll(".issue-card").forEach(c => c.classList.remove("selected")); card.classList.add("selected"); showPreview(report.issues[Number(card.dataset.index)]); };
    card.addEventListener("click", choose);
    card.addEventListener("keydown", (event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); choose(); } });
  });
  if (found.length) showPreview(report.issues[found[0].index]); else $("#preview-content").innerHTML = '<div class="preview-placeholder"><span>✳</span><p>No issues in this filter.</p></div>';
}
function showPreview(issue) {
  $("#preview-content").innerHTML = `<div style="width:100%"><div class="preview-issue-name">${escapeHtml(issue.title)}</div><div class="preview-element">${escapeHtml(issue.snippet)}</div><div style="font:10px/1.5 var(--sans);color:#667168;margin-top:10px">${escapeHtml(issue.fix)}</div></div>`;
}
async function scan(url) {
  const button = $("#scan-button"), error = $("#scan-error");
  button.disabled = true; button.querySelector(".button-text").textContent = "Looking closer…"; error.hidden = true;
  try {
    const response = await fetch("/api/scan", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url }) });
    const data = await response.json(); if (!response.ok) throw new Error(data.error || "We couldn’t reach that page.");
    paint(data);
  } catch (err) {
    const localServiceError = err instanceof TypeError && err.message.toLowerCase().includes("fetch");
    error.textContent = localServiceError
      ? "Can’t reach the local scan service. Start it with “python server.py”, then open http://localhost:8000 and try again."
      : `${err.message} Try a public page with a complete https:// address, or explore the sample report.`;
    error.hidden = false;
  } finally { button.disabled = false; button.querySelector(".button-text").textContent = "Start the scan"; }
}
$("#scan-form").addEventListener("submit", (event) => { event.preventDefault(); const field = $("#url-input"); if (!field.value) { field.focus(); field.reportValidity(); return; } scan(field.value); });
$("#demo-button").addEventListener("click", () => paint({ ...sample, scannedAt: new Date().toISOString() }));
document.querySelectorAll(".filter").forEach((button) => button.addEventListener("click", () => { document.querySelectorAll(".filter").forEach((b) => b.classList.remove("active")); button.classList.add("active"); activeFilter = button.dataset.filter; if (report) renderIssues(); }));
$("#download-button").addEventListener("click", () => {
  if (!report) return;
  const blob = new Blob([JSON.stringify({ ...report, summary: tally(report.issues) }, null, 2)], { type: "application/json" });
  const link = document.createElement("a"); link.href = URL.createObjectURL(blob); link.download = `a11yscout-${new URL(report.url).hostname}.json`; link.click(); URL.revokeObjectURL(link.href);
});
$("#share-button").addEventListener("click", async () => {
  if (!report) return;
  const summary = [`A11yScout report: ${report.title} (${report.url})`, `${report.issues.length} potential barriers found.`, ...report.issues.map((issue) => `• [${issue.severity}] ${issue.title}\n  ${issue.fix}\n  WCAG ${issue.wcag}`)].join("\n\n");
  try { await navigator.clipboard.writeText(summary); $("#share-button span").textContent = "Report copied"; setTimeout(() => $("#share-button span").textContent = "Share", 1800); }
  catch { $("#share-button span").textContent = "Use download"; }
});
if (new URLSearchParams(location.search).has("demo")) paint({ ...sample, scannedAt: new Date().toISOString() });
