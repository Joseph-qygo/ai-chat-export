/* AI Chat Export Pro — Formatters (Markdown, Obsidian YAML MD, Print-Ready Styled HTML/PDF, JSON) */
(function (global) {
  "use strict";

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function sanitizeFilename(name) {
    return (
      String(name || "ai-chat")
        .replace(/[\\/:*?"<>|\r\n]/g, "")
        .replace(/\s+/g, "-")
        .slice(0, 64) || "ai-chat"
    );
  }

  function toPlainMarkdown(chat, selectedMessages) {
    const dateStr = (chat.exportedAt || new Date().toISOString()).slice(0, 10);
    const lines = [
      `# ${chat.title}`,
      "",
      `> Source: ${chat.platform} | Exported: ${dateStr}`,
      "",
      "---",
      "",
    ];
    selectedMessages.forEach((m, idx) => {
      const roleHeading = m.role === "user" ? `## Prompt ${Math.floor(idx / 2) + 1}` : `### ${chat.platform} Response`;
      lines.push(roleHeading, "", m.markdown, "", "---", "");
    });
    return lines.join("\n");
  }

  function toObsidianMarkdown(chat, selectedMessages) {
    const dateStr = (chat.exportedAt || new Date().toISOString()).slice(0, 10);
    const safeTitle = String(chat.title || "AI Chat").replace(/"/g, "'");
    const lines = [
      "---",
      `title: "${safeTitle}"`,
      `source: "${chat.platform}"`,
      `url: "${chat.url || ""}"`,
      `created: ${dateStr}`,
      `messages: ${selectedMessages.length}`,
      "tags:",
      "  - ai-chat",
      `  - ${chat.platform.toLowerCase().replace(/\s+/g, "-")}`,
      "---",
      "",
      `# ${chat.title}`,
      "",
    ];

    selectedMessages.forEach((m) => {
      if (m.role === "user") {
        lines.push(
          "> [!question] Prompt",
          ...m.markdown.split("\n").map((l) => `> ${l}`),
          ""
        );
      } else {
        lines.push(m.markdown, "", "---", "");
      }
    });
    return lines.join("\n");
  }

  /* Lightweight safe Markdown -> HTML renderer for clean printable PDF layout */
  function markdownToHtml(md) {
    const codeBlocks = [];
    let text = String(md || "").replace(/```([a-zA-Z0-9_+#-]*)\n([\s\S]*?)```/g, (_m, lang, code) => {
      const idx = codeBlocks.length;
      codeBlocks.push(
        `<pre class="code-block">${lang ? `<div class="code-lang">${escapeHtml(lang)}</div>` : ""}<code>${escapeHtml(code)}</code></pre>`
      );
      return `@@CODEBLOCK_${idx}@@`;
    });

    text = escapeHtml(text);

    // Headings
    text = text.replace(/^### (.+)$/gm, "<h3>$1</h3>");
    text = text.replace(/^## (.+)$/gm, "<h2>$1</h2>");
    text = text.replace(/^# (.+)$/gm, "<h1>$1</h1>");
    text = text.replace(/^---$/gm, "<hr/>");
    // Bold / italic / inline code / links
    text = text.replace(/`([^`]+)`/g, '<code class="inline-code">$1</code>');
    text = text.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    text = text.replace(/\*([^*]+)\*/g, "<em>$1</em>");
    text = text.replace(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g, '<a href="$2">$1</a>');
    // Bullet lists
    text = text.replace(/^- (.+)$/gm, "<li>$1</li>");
    text = text.replace(/(<li>[\s\S]*?<\/li>)/g, "<ul>$1</ul>");
    // Paragraphs
    text = text
      .split(/\n{2,}/)
      .map((para) => {
        const trimmed = para.trim();
        if (!trimmed) return "";
        if (/^<(h[1-6]|ul|ol|pre|hr|blockquote)/.test(trimmed) || /^@@CODEBLOCK_/.test(trimmed)) {
          return trimmed;
        }
        return `<p>${trimmed.replace(/\n/g, "<br/>")}</p>`;
      })
      .join("\n");

    codeBlocks.forEach((html, idx) => {
      text = text.replace(`@@CODEBLOCK_${idx}@@`, html);
    });
    return text;
  }

  function toStyledPrintableHtml(chat, selectedMessages, theme = "clean") {
    const isAcademic = theme === "academic";
    const isDark = theme === "dark";
    const bg = isDark ? "#0f172a" : "#ffffff";
    const fg = isDark ? "#e2e8f0" : "#1e293b";
    const muted = isDark ? "#94a3b8" : "#64748b";
    const userBg = isDark ? "#1e293b" : isAcademic ? "#f8fafc" : "#eef2ff";
    const border = isDark ? "#334155" : "#e2e8f0";
    const fontFamily = isAcademic
      ? 'Georgia, "Times New Roman", "Songti SC", serif'
      : '-apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", "PingFang SC", sans-serif';

    const bodyCards = selectedMessages
      .map((m) => {
        const isUser = m.role === "user";
        return `<article class="turn ${isUser ? "turn-user" : "turn-ai"}">
          <div class="turn-role">${isUser ? "You" : escapeHtml(chat.platform)}</div>
          <div class="turn-body">${markdownToHtml(m.markdown)}</div>
        </article>`;
      })
      .join("\n");

    return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(chat.title)}</title>
  <style>
    @page { margin: 16mm; }
    * { box-sizing: border-box; }
    body { margin: 0; padding: 32px 24px; background: ${bg}; color: ${fg}; font-family: ${fontFamily}; line-height: 1.7; font-size: 14.5px; }
    .doc { max-width: 820px; margin: 0 auto; }
    .doc-header { border-bottom: 2px solid ${border}; padding-bottom: 16px; margin-bottom: 24px; }
    .doc-title { margin: 0 0 6px; font-size: 24px; font-weight: 800; }
    .doc-meta { font-size: 12px; color: ${muted}; }
    .turn { margin-bottom: 20px; padding: 16px 20px; border-radius: 12px; border: 1px solid ${border}; page-break-inside: avoid; }
    .turn-user { background: ${userBg}; }
    .turn-role { font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.06em; color: #4f46e5; margin-bottom: 8px; }
    .turn-body p { margin: 0 0 10px; }
    .turn-body p:last-child { margin-bottom: 0; }
    .code-block { background: #0f172a; color: #f8fafc; padding: 14px 16px; border-radius: 10px; overflow-x: auto; font-family: ui-monospace, Menlo, Consolas, monospace; font-size: 12.5px; line-height: 1.55; margin: 12px 0; }
    .code-lang { font-size: 10px; text-transform: uppercase; color: #94a3b8; margin-bottom: 6px; }
    .inline-code { background: rgba(99, 102, 241, 0.12); padding: 2px 5px; border-radius: 4px; font-family: ui-monospace, Menlo, Consolas, monospace; font-size: 0.9em; }
    ul { padding-left: 20px; margin: 8px 0; }
    .print-bar { text-align: right; margin-bottom: 16px; }
    .print-btn { background: #4f46e5; color: #fff; border: 0; padding: 9px 18px; border-radius: 8px; font-weight: 700; cursor: pointer; }
    @media print { .print-bar { display: none; } body { padding: 0; } }
  </style>
</head>
<body>
  <div class="doc">
    <div class="print-bar"><button class="print-btn" onclick="window.print()">Save as PDF / Print</button></div>
    <header class="doc-header">
      <h1 class="doc-title">${escapeHtml(chat.title)}</h1>
      <div class="doc-meta">Platform: ${escapeHtml(chat.platform)} · Messages: ${selectedMessages.length} · Exported: ${escapeHtml((chat.exportedAt || "").slice(0, 10))} · AI Chat Export Pro</div>
    </header>
    ${bodyCards}
  </div>
</body>
</html>`;
  }

  global.AIChatExporter = {
    sanitizeFilename,
    toPlainMarkdown,
    toObsidianMarkdown,
    toStyledPrintableHtml,
  };
})(typeof window !== "undefined" ? window : globalThis);
