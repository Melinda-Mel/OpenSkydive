// DeepSeek (V4.1 Flash) screen-understanding client.
// Voice still runs on Doubao streaming ASR; only recognized text and screen
// frames go to DeepSeek. Replies stream into the floating HUD like Gemini.
// DeepSeek thinking tokens arrive as `reasoning_content` and are never shown.
const { tool, validate } = require("./commands");
const { readMessage } = require("./chat-stream");
const { instructions } = require("./realtime");
const { DoubaoAsr } = require("./doubao-asr");

const jpeg = "data:image/jpeg;base64,";
const baseUrl = "https://api.deepseek.com";
const omitted =
  "[Earlier screenshot omitted to save tokens. Only the latest screenshot is current.]";
const HISTORY_MESSAGES = 4;

// Multi-round tool loops used to resend every earlier screenshot on every
// round (and carry every old screenshot in the request), doubling tokens and
// latency. Keep only the newest observation image; keep the textual action
// trail so the model still knows what it already tried.
function dropScreens(messages) {
  for (const message of messages) {
    if (message.role !== "user" || !Array.isArray(message.content)) continue;
    if (!message.content.some((part) => part?.type === "image_url")) continue;
    const text = message.content
      .filter((part) => part?.type === "text" && part.text)
      .map((part) => part.text)
      .join("\n");
    message.content = [
      { type: "text", text: (text ? text + "\n" : "") + omitted },
    ];
  }
}

class DeepSeek {
  constructor(key, callbacks = {}, request = fetch) {
    Object.assign(this, callbacks);
    this.key = key;
    this.request = request;
    this.label = "DeepSeek";
    this.endpoint = baseUrl + "/chat/completions";
    this.model = callbacks.model || "deepseek-flash";
    this.rate = 16000;
    this.effort = callbacks.effort || "none";
    this.history = [];
    this.turn = null;
    if (!key) throw Error("Add your DeepSeek API key in Settings.");
    if (callbacks.asrKey) {
      this.asr = new DoubaoAsr({
        key: callbacks.asrKey,
        hotwords: callbacks.hotwords,
        onInterim: (text) => this.heard?.(text),
        onFinal: (text) => this.spokenText(text),
        onError: (message) => this.fail(message),
      });
    }
  }
  async voiceReady() {
    if (!this.asr)
      throw Error("Doubao speech recognition key is missing for voice.");
    await this.asr.connect();
  }
  audio(bytes) {
    if (this.closed) return;
    const data = Buffer.from(bytes);
    if (data.length !== this.rate / 25) return;
    this.asr?.push(data);
  }
  spokenText(text) {
    const value = String(text ?? "").trim();
    if (!value || this.closed) return;
    this.heard?.(value);
    if (this.turn) this.interrupt();
    this.ask(value).catch((e) => this.fail(e.message));
  }
  systemPrompt() {
    // Read personal memory on every request so newly learned facts apply
    // immediately, even inside a long-running voice session.
    const memory =
      typeof this.memory === "function" ? this.memory() : this.memory;
    return [
      instructions,
      memory || "",
      this.preferences ? "User preferences: " + this.preferences : "",
    ]
      .filter(Boolean)
      .join("\n");
  }
  clearHistory() {
    this.history = [];
  }
  async capture(turn) {
    this.status("Looking…");
    const url = await this.frame();
    if (turn.signal.aborted || this.turn !== turn) return null;
    if (!url || !String(url).startsWith(jpeg))
      throw Error("No screen frame available.");
    const hint = this.observe ? await this.observe(url) : "";
    if (turn.signal.aborted || this.turn !== turn) return null;
    return { url, hint };
  }
  async ask(text) {
    if (this.closed) return;
    this.turn?.abort();
    const turn = (this.turn = new AbortController());
    const current = () =>
      !this.closed && this.turn === turn && !turn.signal.aborted;
    try {
      this.arm?.();
      this.prepare?.();
      const shot = await this.capture(turn);
      if (!shot) return;
      const messages = [
        { role: "system", content: this.systemPrompt() },
        ...this.history,
        {
          role: "user",
          content: [
            {
              type: "text",
              text: [shot.hint, text].filter(Boolean).join("\n"),
            },
            { type: "image_url", image_url: { url: shot.url } },
          ],
        },
      ];
      const seen = new Set();
      for (let round = 0; round < 20; round++) {
        if (!current()) return;
        this.status("Thinking…");
        const signal = AbortSignal.any([
          turn.signal,
          AbortSignal.timeout(90000),
        ]);
        const res = await this.request(this.endpoint, {
          method: "POST",
          redirect: "error",
          signal,
          headers: {
            Authorization: "Bearer " + this.key,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: this.model,
            stream: true,
            messages,
            tools: [
              {
                type: "function",
                function: {
                  name: tool.name,
                  description: tool.description,
                  parameters: tool.parameters,
                },
              },
            ],
            tool_choice: "auto",
            reasoning_effort: this.effort,
          }),
        });
        if (!res.ok)
          throw Error(
            {
              401: "Check your DeepSeek API key.",
              402: "DeepSeek needs more credits.",
              429: "DeepSeek rate limit reached. Try again shortly.",
            }[res.status] ||
              "DeepSeek returned " + res.status + ". Check model availability.",
          );
        const message = await readMessage(
          res,
          signal,
          (partial) => {
            if (current()) this.reply?.(partial);
          },
          this.label,
        );
        if (!current()) return;
        if (!message) throw Error("No response from DeepSeek.");
        if (!message.tool_calls?.length) {
          if (typeof message.content !== "string" || !message.content.trim())
            throw Error("No answer from DeepSeek.");
          this.history = [
            ...this.history,
            { role: "user", content: text },
            { role: "assistant", content: message.content },
          ].slice(-HISTORY_MESSAGES);
          this.turn = null;
          this.done(message.content);
          return;
        }
        if (
          message.tool_calls.length !== 1 ||
          !message.tool_calls[0]?.id ||
          message.tool_calls[0].function?.name !== tool.name
        )
          throw Error("Unsupported tool request.");
        const call = message.tool_calls[0];
        if (seen.has(call.id)) throw Error("Paused · Duplicate tool request.");
        seen.add(call.id);
        let parsed;
        try {
          parsed = JSON.parse(call.function.arguments);
        } catch {
          throw Error("Invalid tool arguments from DeepSeek.");
        }
        // Keep the assistant reasoning/tool message paired with its result.
        messages.push(message);
        let result;
        try {
          result = await this.act(validate(parsed?.steps));
        } catch (e) {
          if (!current()) return;
          if (/You took control|Cancelled/.test(e.message)) {
            this.turn = null;
            this.cancel?.();
            this.done(e.message);
            return;
          }
          result =
            "Action failed: " +
            String(e?.message || "unknown error") +
            " Look at the new screen and decide what to do. Do not repeat it blindly.";
        }
        if (!current()) return;
        messages.push({
          role: "tool",
          tool_call_id: call.id,
          content: result || "Executed",
        });
        const next = await this.capture(turn);
        if (!next) return;
        // Drop older screenshots before attaching the fresh one: every API
        // round then carries exactly one image instead of a growing gallery.
        dropScreens(messages);
        messages.push({
          role: "user",
          content: [
            {
              type: "text",
              text:
                "Updated screen after your actions." +
                (next.hint ? "\n" + next.hint : ""),
            },
            { type: "image_url", image_url: { url: next.url } },
          ],
        });
      }
      throw Error("Paused after 20 steps.");
    } catch (e) {
      if (!current()) return;
      this.fail(e.message);
    }
  }
  interrupt() {
    this.turn?.abort();
    this.turn = null;
    this.cancel?.();
  }
  close() {
    this.closed = true;
    this.turn?.abort();
    this.turn = null;
    this.asr?.close();
    this.history = [];
  }
  fail(message) {
    if (this.closed) return;
    this.close();
    this.error(message);
  }
}

module.exports = { DeepSeek, dropScreens };
