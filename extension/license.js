/* AI Chat Export — Gumroad Official License API Verification (Public Free Edition) */
(function (global) {
  "use strict";

  const LICENSE_CONFIG = {
    gumroadProductId: "bKM4b88p--UoUZiIb8ouVQ==",
    gumroadBuyUrl: "https://kiltonstudio.gumroad.com/l/ai-chat-export-pro",
    priceLabel: "$9",
  };

  async function verifyKey(raw) {
    const trimmed = String(raw || "").trim();
    if (!trimmed) return { ok: false, error: "Please enter your Gumroad license key." };

    try {
      const body = new URLSearchParams({
        product_id: LICENSE_CONFIG.gumroadProductId,
        license_key: trimmed,
        increment_uses_count: "false",
      });
      const res = await fetch("https://api.gumroad.com/v2/licenses/verify", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: body.toString(),
      });
      const data = await res.json();
      if (data && data.success && !data.purchase?.refunded && !data.purchase?.chargebacked) {
        return { ok: true, key: trimmed, source: "gumroad" };
      }
      return { ok: false, error: data?.message || "Invalid Gumroad license key." };
    } catch (_err) {
      return { ok: false, error: "Could not reach Gumroad license server. Check your internet connection." };
    }
  }

  global.AIChatLicense = {
    LICENSE_CONFIG,
    verifyKey,
  };
})(typeof window !== "undefined" ? window : globalThis);
