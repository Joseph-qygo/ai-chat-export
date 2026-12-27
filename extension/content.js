/* AI Chat Export Pro — Multi-platform DOM extractor (ChatGPT, Claude, Gemini, DeepSeek) */
(function () {
  "use strict";

  function detectPlatform(host) {
    if (host.includes("chatgpt.com") || host.includes("chat.openai.com")) return "ChatGPT";
    if (host.includes("claude.ai")) return "Claude";
    if (host.includes("gemini.google.com")) return "Gemini";
    if (host.includes("deepseek.com")) return "DeepSeek";
    return "AI Chat";
  }

  /**
   * Convert an HTML DOM node inside an AI message into clean Markdown,
   * preserving headings, fenced code blocks with language tags, tables, lists, links, and inline code.
   */
  function nodeToMarkdown(node) {
    if (!node) return "";
    if (node.nodeType === Node.TEXT_NODE) {
      return node.nodeValue || "";
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return "";

    const tag = node.tagName.toLowerCase();
    // Skip copy-code toolbars, buttons, SVGs, and screen-reader-only junk
    if (
      tag === "button" ||
      tag === "svg" ||
      tag === "script" ||
      tag === "style" ||
      node.getAttribute("aria-hidden") === "true"
    ) {
      return "";
    }

    if (tag === "pre") {
      const codeEl = node.querySelector("code") || node;
      let lang = "";
      const cls = codeEl.className || "";
      const langMatch = /language-([a-zA-Z0-9_+#-]+)/.exec(cls);
      if (langMatch) {
        lang = langMatch[1];
      } else {
        const headerLang = node.querySelector("span, div");
        if (headerLang && headerLang !== codeEl) {
          const txt = (headerLang.textContent || "").trim().toLowerCase();
          if (/^[a-z0-9+#-]{1,16}$/.test(txt) && txt !== "copy") lang = txt;
        }
      }
      const codeText = (codeEl.innerText || codeEl.textContent || "").replace(/\n+$/, "");
      return `\n\n\`\`\`${lang}\n${codeText}\n\`\`\`\n\n`;
    }

    if (tag === "code") {
      if (node.closest("pre")) return node.textContent || "";
      return "`" + (node.textContent || "").replace(/`/g, "\\`") + "`";
    }

    if (tag === "br") return "\n";
    if (tag === "hr") return "\n\n---\n\n";

    if (/^h[1-6]$/.test(tag)) {
      const level = Number(tag[1]);
      const inner = childrenToMd(node).trim();
      return inner ? `\n\n${"#".repeat(level)} ${inner}\n\n` : "";
    }

    if (tag === "strong" || tag === "b") {
      const inner = childrenToMd(node).trim();
      return inner ? `**${inner}**` : "";
    }

    if (tag === "em" || tag === "i") {
      const inner = childrenToMd(node).trim();
      return inner ? `*${inner}*` : "";
    }

    if (tag === "a") {
      const href = node.getAttribute("href") || "";
      const label = childrenToMd(node).trim() || href;
      return href && !href.startsWith("javascript:") ? `[${label}](${href})` : label;
    }

    if (tag === "blockquote") {
      const inner = childrenToMd(node).trim();
      if (!inner) return "";
      return (
        "\n\n" +
        inner
          .split("\n")
          .map((l) => "> " + l)
          .join("\n") +
        "\n\n"
      );
    }

    if (tag === "table") {
      return "\n\n" + tableToMarkdown(node) + "\n\n";
    }

    if (tag === "ul") {
      const items = Array.from(node.children)
        .filter((c) => c.tagName && c.tagName.toLowerCase() === "li")
        .map((li) => "- " + childrenToMd(li).trim().replace(/\n+/g, "\n  "));
      return items.length ? `\n\n${items.join("\n")}\n\n` : "";
    }

    if (tag === "ol") {
      const items = Array.from(node.children)
        .filter((c) => c.tagName && c.tagName.toLowerCase() === "li")
        .map((li, i) => `${i + 1}. ` + childrenToMd(li).trim().replace(/\n+/g, "\n   "));
      return items.length ? `\n\n${items.join("\n")}\n\n` : "";
    }

    if (tag === "p" || tag === "div" || tag === "section" || tag === "article") {
      const inner = childrenToMd(node);
      return tag === "p" ? `\n\n${inner.trim()}\n\n` : inner;
    }

    return childrenToMd(node);
  }

  function childrenToMd(el) {
    return Array.from(el.childNodes).map(nodeToMarkdown).join("");
  }

  function tableToMarkdown(table) {
    const rows = Array.from(table.querySelectorAll("tr")).map((tr) =>
      Array.from(tr.querySelectorAll("th, td")).map((cell) =>
        childrenToMd(cell).trim().replace(/\n+/g, " ").replace(/\|/g, "\\|")
      )
    );
    if (rows.length === 0) return "";
    const colCount = Math.max(...rows.map((r) => r.length));
    const norm = rows.map((r) => {
      while (r.length < colCount) r.push("");
      return r;
    });
    const header = "| " + norm[0].join(" | ") + " |";
    const sep = "| " + norm[0].map(() => "---").join(" | ") + " |";
    const body = norm.slice(1).map((r) => "| " + r.join(" | ") + " |");
    return [header, sep, ...body].join("\n");
  }

  function cleanMd(md) {
    return md.replace(/\n{3,}/g, "\n\n").trim();
  }

  function extractMessages() {
    const host = window.location.hostname;
    const platform = detectPlatform(host);
    const messages = [];

    if (platform === "ChatGPT") {
      const nodes = document.querySelectorAll("[data-message-author-role]");
      nodes.forEach((el) => {
        const role = el.getAttribute("data-message-author-role") === "user" ? "user" : "assistant";
        const contentEl = el.querySelector(".markdown, .whitespace-pre-wrap") || el;
        const md = cleanMd(nodeToMarkdown(contentEl));
        if (md) messages.push({ role, markdown: md });
      });
    } else if (platform === "Claude") {
      const nodes = document.querySelectorAll(
        '[data-testid="user-message"], .font-claude-message, [data-is-streaming]'
      );
      nodes.forEach((el) => {
        const isUser = el.getAttribute("data-testid") === "user-message";
        const md = cleanMd(nodeToMarkdown(el));
        if (md) messages.push({ role: isUser ? "user" : "assistant", markdown: md });
      });
    } else if (platform === "Gemini") {
      const turns = document.querySelectorAll("user-query, model-response");
      turns.forEach((el) => {
        const isUser = el.tagName.toLowerCase() === "user-query";
        const contentEl = el.querySelector(".query-text, .markdown, message-content") || el;
        const md = cleanMd(nodeToMarkdown(contentEl));
        if (md) messages.push({ role: isUser ? "user" : "assistant", markdown: md });
      });
    } else if (platform === "DeepSeek") {
      const nodes = document.querySelectorAll(".ds-markdown, [class*='message']");
      nodes.forEach((el, idx) => {
        const isMd = el.classList.contains("ds-markdown");
        const md = cleanMd(nodeToMarkdown(el));
        if (md && md.length > 2) {
          messages.push({ role: isMd ? "assistant" : idx % 2 === 0 ? "user" : "assistant", markdown: md });
        }
      });
    }

    // Generic resilient fallback if platform updated class names
    if (messages.length === 0) {
      const articles = document.querySelectorAll("main article, main [role='listitem']");
      articles.forEach((el, idx) => {
        const md = cleanMd(nodeToMarkdown(el));
        if (md) messages.push({ role: idx % 2 === 0 ? "user" : "assistant", markdown: md });
      });
    }

    const title = (document.title || `${platform} Conversation`)
      .replace(/\s*[-|]\s*(ChatGPT|Claude|Gemini|DeepSeek).*$/i, "")
      .trim() || `${platform} Conversation`;

    return {
      platform,
      title,
      url: window.location.href,
      exportedAt: new Date().toISOString(),
      messages,
    };
  }

  chrome.runtime.onMessage.addListener((req, _sender, sendResponse) => {
    if (req && req.type === "EXTRACT_CHAT") {
      try {
        sendResponse({ ok: true, data: extractMessages() });
      } catch (err) {
        sendResponse({ ok: false, error: err instanceof Error ? err.message : String(err) });
      }
      return true;
    }
    return false;
  });
})();
