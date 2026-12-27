/* AI Chat Export Pro — Popup Controller */
(function () {
  "use strict";

  let chatData = null;
  let isPro = false;

  const statusBox = document.getElementById("statusBox");
  const workspace = document.getElementById("workspace");
  const turnList = document.getElementById("turnList");
  const planBadge = document.getElementById("planBadge");
  const licenseBox = document.getElementById("licenseBox");
  const licMsg = document.getElementById("licMsg");
  const buyLink = document.getElementById("buyLink");

  buyLink.href = window.AIChatLicense.LICENSE_CONFIG.gumroadBuyUrl;

  function setProUI(unlocked) {
    isPro = !!unlocked;
    planBadge.textContent = isPro ? "PRO" : "Free";
    planBadge.className = isPro ? "badge badge-pro" : "badge badge-free";
    if (isPro) {
      licenseBox.classList.add("hidden");
    }
  }

  function downloadFile(content, filename, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  function getSelectedMessages() {
    if (!chatData) return [];
    const checks = turnList.querySelectorAll('input[type="checkbox"]');
    const picked = [];
    checks.forEach((chk) => {
      if (chk.checked) {
        const idx = Number(chk.getAttribute("data-idx"));
        if (chatData.messages[idx]) picked.push(chatData.messages[idx]);
      }
    });
    return picked;
  }

  function renderTurns() {
    turnList.innerHTML = "";
    chatData.messages.forEach((m, idx) => {
      const label = document.createElement("label");
      label.className = "turn-row";
      const chk = document.createElement("input");
      chk.type = "checkbox";
      chk.checked = true;
      chk.setAttribute("data-idx", String(idx));

      const role = document.createElement("span");
      role.className = m.role === "user" ? "turn-role role-u" : "turn-role role-a";
      role.textContent = m.role === "user" ? "YOU" : "AI";

      const prev = document.createElement("span");
      prev.className = "turn-preview";
      prev.textContent = m.markdown.replace(/\s+/g, " ").slice(0, 68);

      label.appendChild(chk);
      label.appendChild(role);
      label.appendChild(prev);
      turnList.appendChild(label);
    });
  }

  function requirePro(featureName) {
    if (isPro) return true;
    licMsg.className = "lic-msg";
    licMsg.textContent = `${featureName} is a Pro feature ($9 lifetime). Enter your license key below!`;
    document.getElementById("licInput").focus();
    return false;
  }

  async function init() {
    chrome.storage.local.get(["proLicenseKey"], (res) => {
      if (res && res.proLicenseKey) {
        setProUI(true);
      }
    });

    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab || !tab.id) {
      statusBox.textContent = "Open a ChatGPT, Claude, Gemini, or DeepSeek conversation tab first.";
      return;
    }

    chrome.tabs.sendMessage(tab.id, { type: "EXTRACT_CHAT" }, (resp) => {
      if (chrome.runtime.lastError || !resp || !resp.ok) {
        statusBox.textContent =
          "No active AI conversation detected on this tab. Open chatgpt.com, claude.ai, gemini.google.com, or chat.deepseek.com and refresh the page.";
        return;
      }
      chatData = resp.data;
      if (!chatData.messages || chatData.messages.length === 0) {
        statusBox.textContent = "No messages found yet in this conversation.";
        return;
      }

      statusBox.classList.add("hidden");
      workspace.classList.remove("hidden");
      document.getElementById("platformTag").textContent = chatData.platform;
      document.getElementById("msgCount").textContent = `${chatData.messages.length} messages`;
      renderTurns();
    });
  }

  document.getElementById("btnAll").addEventListener("click", () => {
    turnList.querySelectorAll('input[type="checkbox"]').forEach((c) => (c.checked = true));
  });

  document.getElementById("btnAiOnly").addEventListener("click", () => {
    turnList.querySelectorAll('input[type="checkbox"]').forEach((c) => {
      const idx = Number(c.getAttribute("data-idx"));
      c.checked = chatData.messages[idx]?.role !== "user";
    });
  });

  document.getElementById("btnExportMd").addEventListener("click", () => {
    const msgs = getSelectedMessages();
    if (!msgs.length) return;
    const md = window.AIChatExporter.toPlainMarkdown(chatData, msgs);
    downloadFile(md, `${window.AIChatExporter.sanitizeFilename(chatData.title)}.md`, "text/markdown;charset=utf-8");
  });

  document.getElementById("btnExportJson").addEventListener("click", () => {
    const msgs = getSelectedMessages();
    if (!msgs.length) return;
    const json = JSON.stringify({ ...chatData, messages: msgs }, null, 2);
    downloadFile(json, `${window.AIChatExporter.sanitizeFilename(chatData.title)}.json`, "application/json;charset=utf-8");
  });

  document.getElementById("btnExportObsidian").addEventListener("click", () => {
    if (!requirePro("Obsidian Vault Markdown")) return;
    const msgs = getSelectedMessages();
    if (!msgs.length) return;
    const md = window.AIChatExporter.toObsidianMarkdown(chatData, msgs);
    downloadFile(md, `${window.AIChatExporter.sanitizeFilename(chatData.title)}_obsidian.md`, "text/markdown;charset=utf-8");
  });

  document.getElementById("btnExportPdf").addEventListener("click", () => {
    if (!requirePro("Styled Print PDF")) return;
    const msgs = getSelectedMessages();
    if (!msgs.length) return;
    const theme = document.getElementById("pdfTheme").value || "clean";
    const html = window.AIChatExporter.toStyledPrintableHtml(chatData, msgs, theme);
    const blob = new Blob([html], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    chrome.tabs.create({ url });
  });

  document.getElementById("btnActivate").addEventListener("click", async () => {
    const key = document.getElementById("licInput").value;
    licMsg.className = "lic-msg";
    licMsg.textContent = "Verifying...";
    const result = await window.AIChatLicense.verifyKey(key);
    if (!result.ok) {
      licMsg.textContent = result.error || "Invalid key.";
      return;
    }
    chrome.storage.local.set({ proLicenseKey: result.key }, () => {
      licMsg.className = "lic-msg ok";
      licMsg.textContent = "Pro unlocked forever!";
      setTimeout(() => setProUI(true), 600);
    });
  });

  init();
})();
