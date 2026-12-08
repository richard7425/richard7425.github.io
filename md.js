function mdEsc(s) { return String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }
function mdInline(s) {
  s = mdEsc(s);
  const keep = [];
  const park = html => "\u0000" + (keep.push(html) - 1) + "\u0000";
  s = s.replace(/`([^`]+)`/g, (_, c) => park("<code>" + c + "</code>"));
  s = s.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, (_, t, u) => park('<a href="' + u + '" target="_blank" rel="noopener">' + t + "</a>"));
  s = s.replace(/(^|[\s(])(https?:\/\/[^\s<)]+[^\s<).,;:!?])/g, (_, a, u) => a + park('<a href="' + u + '" target="_blank" rel="noopener">' + u.replace(/^https?:\/\//, "") + "</a>"));
  s = s.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  s = s.replace(/(^|[^*\w])\*(?![\s*])(.+?)\*(?![\w*])/g, "$1<em>$2</em>");
  return s.replace(/\u0000(\d+)\u0000/g, (_, i) => keep[i]);
}
function md(src) {
  const kind = l => /^#{1,3}\s/.test(l) ? "h" : /^>\s?/.test(l) ? "q" : /^[-*•]\s+/.test(l) ? "ul" : /^\d+[.)]\s+/.test(l) ? "ol" : "p";
  const out = [];
  for (const block of String(src || "").replace(/\r\n/g, "\n").split(/\n\s*\n/)) {
    // a block can mix a sentence and a list with no blank line between: split it into runs of the same kind
    const runs = [];
    for (const l of block.split("\n")) {
      if (!l.trim()) continue;
      const k = kind(l), last = runs[runs.length - 1];
      if (last && last.k === k && k !== "h") last.lines.push(l); else runs.push({ k, lines: [l] });
    }
    for (const { k, lines } of runs) {
      if (k === "h") out.push("<h4>" + mdInline(lines[0].replace(/^#{1,3}\s+/, "")) + "</h4>");
      else if (k === "q") out.push("<blockquote>" + lines.map(l => mdInline(l.replace(/^>\s?/, ""))).join("<br>") + "</blockquote>");
      else if (k === "ul") out.push("<ul>" + lines.map(l => "<li>" + mdInline(l.replace(/^[-*•]\s+/, "")) + "</li>").join("") + "</ul>");
      else if (k === "ol") out.push("<ol>" + lines.map(l => "<li>" + mdInline(l.replace(/^\d+[.)]\s+/, "")) + "</li>").join("") + "</ol>");
      else out.push("<p>" + lines.map(mdInline).join("<br>") + "</p>");
    }
  }
  return out.join("\n");
}
