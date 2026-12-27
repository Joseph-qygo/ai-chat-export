# Privacy Policy — AI Chat Export

**Last Updated:** December 27, 2026

AI Chat Export ("the Extension") is designed with a **100% local-first privacy architecture**.

## 1. Conversation Data Never Leaves Your Device
- All conversation extraction (from ChatGPT, Claude, Gemini, and DeepSeek), Markdown formatting, Obsidian YAML generation, JSON export, and printable PDF layout rendering execute **strictly inside your local browser**.
- We do **not** collect, transmit, store, sell, or log any of your AI prompts, responses, browsing history, or personal conversation data on any external server.

## 2. Local Storage (`chrome.storage.local`)
- The Extension uses Chrome's local storage API solely to remember whether you have activated a Pro license key on your own browser.

## 3. Optional License Key Verification
- Free features (Markdown, JSON, and selective turn export) require **zero network requests**.
- Only when you manually enter a Pro license key and click **Activate**, the Extension sends that license key string directly to Gumroad's official license verification endpoint (`https://api.gumroad.com/v2/licenses/verify`) solely to confirm the key is valid and unrefunded. No chat content or personal data is sent in this request.

## 4. Permissions Explanation
- `activeTab`: Used strictly when you click the extension icon to extract the currently open AI chat tab on supported domains.
- `storage`: Used solely to persist your Pro license activation state locally.
- Host permissions (`chatgpt.com`, `chat.openai.com`, `claude.ai`, `gemini.google.com`, `chat.deepseek.com`): Required to read conversation DOM elements on those specific pages upon user action.
- Host permission (`api.gumroad.com`): Used strictly for optional Pro license key validation.

## 5. Contact
For privacy questions or support, please contact via our product page: https://kiltonstudio.gumroad.com/l/ai-chat-export-pro
