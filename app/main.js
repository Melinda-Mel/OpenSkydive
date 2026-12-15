const {
  app,
  BrowserWindow,
  globalShortcut,
  dialog,
  Notification,
  ipcMain,
  screen,
  desktopCapturer,
  session,
  systemPreferences,
  safeStorage,
  clipboard,
  ClipboardItem,
  nativeImage,
  shell,
  Menu,
  Tray,
} = require("electron");
const fs = require("node:fs");
const path = require("node:path");
const { execFile, execFileSync } = require("node:child_process");
const plist = require("plist");
const { promisify } = require("node:util");
const { setTimeout: delay } = require("node:timers/promises");
const {
  languageCatalog,
  languageCode,
  languageInstructions,
  whisperLanguage,
} = require("./languages");
const {
  LocalCommands,
  folders,
  programs,
  registerPrograms,
  validate,
} = require("./commands");
const Live = require("./realtime");
const { Gemini } = require("./gemini");
const { DeepSeek } = require("./deepseek");
const LocalVision = require("./local-vision");
const MiniCPM = require("./minicpm");
const { Vercel, CustomGateway, gatewayModels } = require("./vercel");
const { ready, discover, localSetup } = require("./local-services");
const { Subscription, Server } = require("./codex");
const { OpenRouter, catalog } = require("./openrouter");
const {
  localKey,
  asrKey,
  asrStatus,
  availableKey,
  modelSettings,
  credentials,
  readKey,
  saveConfig,
  codexModels,
  liveModels,
  defaults,
} = require("./providers");
const { permissions, requestMicrophone } = require("./permissions");
const { compact, BarBounds } = require("./bar-bounds");
const { Visibility, watchActiveWindow } = require("./visibility");
const { Guard, needsReview } = require("./controls/guard");
const { platformAccess } = require("./controls/platform");
const { pointTarget } = require("./controls/map");
const {
  scanAppDirectory,
  catalogHotwordNames,
  buildHotwords,
  fixProperNouns,
} = require("./proper-nouns");
const { MemoryStore, explicitFact, extractFacts } = require("./memory");
const {
  approve,
  patchMatches,
  reviewing,
  reviewCount,
} = require("./controls/review");
const {
  pointerMode,
  movedDuringAction,
  watchMovement,
  alignWindowsPointer,
} = require("./input-guard");
const { language, translate } = require("./i18n");
let locale = "en";
const tr = (text, values) => translate(locale, text, values);
let visibility;
const provider = () => config.provider || availableKey(config) || "chatgpt";
let auth;
async function account(login) {
  auth?.close("Sign-in cancelled.");
  const client = (auth = new Server());
  try {
    const list = async () =>
      codexModels((await client.request("model/list")).data);
    if (await client.account()) return await list();
    if (!login) return [];
    const { authUrl, loginId } = await client.request("account/login/start", {
      type: "chatgpt",
    });
    const url = new URL(authUrl);
    if (url.origin !== "https://auth.openai.com")
      throw Error("Unexpected sign-in location.");
    await new Promise((resolve, reject) => {
      const timer = setTimeout(
        () => reject(Error("Sign-in timed out. Try again.")),
        180000,
      );
      client.onError = (message) => {
        clearTimeout(timer);
        reject(Error(message));
      };
      client.onEvent = ({ method, params }) => {
        if (method !== "account/login/completed" || params.loginId !== loginId)
          return;
        clearTimeout(timer);
        if (params.success) resolve(true);
        else reject(Error("Sign-in was cancelled."));
      };
      shell.openExternal(authUrl).catch((e) => {
        clearTimeout(timer);
        reject(e);
      });
    });
    return await list();
  } finally {
    client.close();
    if (auth === client) auth = null;
  }
}
ipcMain.handle("account", (_, login) => account(login));
const shortcuts = new LocalCommands();
const linux = process.platform === "linux";
const driver = linux ? require("./linux").linux() : require("./native");
// Keep overlay bounds and input transparency under XWayland. Hyprland handles
// actual input and capture, including native Wayland clients.
if (driver.hypr) app.commandLine.appendSwitch("ozone-platform", "x11");
const mac = process.platform === "darwin";
let bar,
  overlay,
  tray,
  live,
  voice = false,
  reconnecting = false,
  busy = false,
  epoch = 0,
  previous,
  escapeTime = 0,
  escapeTimer,
  idleTimer,
  clearMarks,
  stopActiveWatch;
let config = {},
  configPath,
  shortcut;
const ui = (name, data) =>
  bar && !bar.isDestroyed() && bar.webContents.send("ui", name, data);
const status = (text) => ui("status", text);
const primary = () => screen.getPrimaryDisplay();
const apiKey = () => readKey(provider(), config, safeStorage);
const guard = new Guard({
  trusted: true,
  access: platformAccess(),
  bounds: () => {
    if (
      driver.hypr ||
      (mac && !systemPreferences.isTrustedAccessibilityClient(false))
    )
      return null;
    const display = primary();
    if (mac) return display.bounds;
    if (linux && display.scaleFactor !== 1) return null;
    return linux
      ? display.bounds
      : screen.dipToScreenRect(null, display.bounds);
  },
  showLabel: mark,
  read: () => media("frame"),
  approve: (proposal) => approve(proposal, tr),
  patchMatches,
});
const permissionState = () =>
  permissions(process.platform, systemPreferences, driver.hypr);
// This is a self-built app with no remote release channel: the only update
// path is rebuilding and reinstalling it, so the button just shows the build.
async function showVersion() {
  await dialog.showMessageBox({
    type: "info",
    title: "OpenSkydive",
    message: "OpenSkydive " + app.getVersion(),
    detail: "Local build. To update it, rebuild and reinstall it on this Mac.",
    buttons: ["OK"],
  });
}
ipcMain.handle("checkUpdates", showVersion);
// Like update checks, pointer tolerance is available without a provider.
ipcMain.handle("pointerMode", (_, mode) => {
  if (mode !== pointerMode(mode)) throw Error("Unknown pointer tolerance.");
  const next = { ...config, pointerMode: mode };
  fs.writeFileSync(configPath, JSON.stringify(next), { mode: 0o600 });
  config = next;
});
function settings() {
  return {
    version: app.getVersion(),
    packaged: app.isPackaged,
    provider: provider(),
    locale,
    fallbackProvider: availableKey(config) || "gemini",
    defaults,
    models: modelSettings(config),
    liveModels,
    credentials: credentials(config),
    customBaseUrl: config.customBaseUrl || "",
    language: languageCode(config.language),
    languages: languageCatalog(),
    preferences: config.preferences || "",
    slow: !!config.slow,
    shareControls: config.shareControls === true,
    pointerMode: pointerMode(config.pointerMode),
    speed: config.speed || "",
    shortcut,
    autoListen: !!config.autoListen,
    localVoice: !!config.localVoice,
    asr: asrStatus(config),
    onboarded: !!config.onboarded,
    platform: process.platform,
    hypr: !!driver.hypr,
    permissions: permissionState(),
  };
}
ipcMain.handle("savedKey", (_, id) => {
  if (typeof id !== "string") return "";
  return readKey(id, config, safeStorage) || "";
});
ipcMain.handle("saveAsrKey", (_, key) => {
  const value = typeof key === "string" ? key.trim() : "";
  if (
    value.length < 8 ||
    value.length > 512 ||
    /[\u0000-\u001f\u007f]/.test(value)
  )
    throw Error("Enter a valid Doubao speech recognition API key.");
  if (!safeStorage.isEncryptionAvailable())
    throw Error("Unlock the system key store to save the speech key.");
  const next = {
    ...config,
    doubaoAsrSecret: safeStorage.encryptString(value).toString("base64"),
  };
  fs.writeFileSync(configPath, JSON.stringify(next), { mode: 0o600 });
  config = next;
  return settings();
});
ipcMain.handle("clearAsrKey", () => {
  const next = { ...config };
  delete next.doubaoAsrSecret;
  fs.writeFileSync(configPath, JSON.stringify(next), { mode: 0o600 });
  config = next;
  return settings();
});
function buildTrayMenu() {
  const facts = memory?.list() || [];
  return Menu.buildFromTemplate([
    { label: tr("Show OpenSkydive"), click: show },
    { label: tr("Stop"), click: () => stop() },
    { type: "separator" },
    {
      label: tr("Personal memory"),
      submenu: [
        ...(facts.length
          ? facts.map((fact) => ({ label: fact, enabled: false }))
          : [{ label: tr("Nothing remembered yet"), enabled: false }]),
        { type: "separator" },
        {
          label: tr("Forget all"),
          enabled: facts.length > 0,
          click: () => {
            memory?.clear();
            if (tray && !tray.isDestroyed())
              tray.setContextMenu(buildTrayMenu());
          },
        },
      ],
    },
    { type: "separator" },
    { label: tr("Quit OpenSkydive"), click: () => app.quit() },
  ]);
}
ipcMain.handle("uiLanguage", (_, next) => {
  locale = next === "en" ? "en" : "zh";
  config = { ...config, uiLanguage: locale };
  try {
    fs.writeFileSync(configPath, JSON.stringify(config), { mode: 0o600 });
  } catch {}
  if (tray && !tray.isDestroyed()) tray.setContextMenu(buildTrayMenu());
  return locale;
});
ipcMain.handle("gatewayModels", async (_, id) => {
  const [models, speech] = await Promise.all([
    id === "vercel" ? gatewayModels().catch(() => []) : [],
    ready("whisper").then(
      () => true,
      () => false,
    ),
  ]);
  return { models, speech };
});
let routerList;
ipcMain.handle("routerModels", async () => {
  routerList = await catalog();
  return routerList;
});
const openMicrophone = () =>
  shell.openExternal(
    "x-apple.systempreferences:com.apple.preference.security?Privacy_Microphone",
  );
ipcMain.handle("permissions", async (_, action) => {
  if (action === "input" && mac) {
    systemPreferences.isTrustedAccessibilityClient(true);
    if (!systemPreferences.isTrustedAccessibilityClient(false))
      shell.openExternal(
        "x-apple.systempreferences:com.apple.preference.security?Privacy_Accessibility",
      );
  }
  if (action === "screen" && mac)
    shell.openExternal(
      "x-apple.systempreferences:com.apple.preference.security?Privacy_ScreenCapture",
    );
  if (action === "mic" && mac)
    await requestMicrophone(systemPreferences, openMicrophone);
  if (action === "mic" && process.platform === "win32")
    shell.openExternal("ms-settings:privacy-microphone");
  if (action === "help" && linux)
    shell.openExternal(
      "https://github.com/saadkamal/opensky/blob/main/docs/linux.md",
    );
  return permissionState();
});
ipcMain.handle("testScreen", async () => {
  if (driver.hypr) {
    const output = await driver.monitor();
    if (!(await driver.screenshot(output.name)).length)
      throw Error("No screen image from grim.");
    return true;
  }
  return false;
});
const providerLabels = {
  deepseek: "DeepSeek",
  gemini: "Google Gemini",
  routerlive: "OpenRouter",
  openrouter: "OpenRouter",
  api: "OpenAI",
  vercel: "Vercel AI Gateway",
  custom: "Custom API",
};
// Verify the saved API connection once on every launch. Uses a free,
// read-only endpoint so it never spends tokens.
async function checkConnectionOnLaunch() {
  const id = provider();
  const key = apiKey();
  if (!Object.hasOwn(providerLabels, id)) return;
  if (!key) {
    status(tr("Connection check: no API key saved"));
    return;
  }
  try {
    const signal = AbortSignal.timeout(10000);
    let response;
    if (id === "deepseek")
      response = await fetch("https://api.deepseek.com/models", {
        headers: { Authorization: "Bearer " + key },
        signal,
      });
    else if (id === "gemini")
      response = await fetch(
        "https://generativelanguage.googleapis.com/v1beta/models?pageSize=1&key=" +
          encodeURIComponent(key),
        { signal },
      );
    else if (id === "openrouter" || id === "routerlive")
      response = await fetch("https://openrouter.ai/api/v1/key", {
        headers: { Authorization: "Bearer " + key },
        signal,
      });
    else if (id === "api")
      response = await fetch("https://api.openai.com/v1/models", {
        headers: { Authorization: "Bearer " + key },
        signal,
      });
    else if (id === "vercel")
      response = await fetch("https://ai-gateway.vercel.sh/v1/models", {
        headers: { Authorization: "Bearer " + key },
        signal,
      });
    else if (id === "custom" && config.customBaseUrl)
      response = await fetch(
        config.customBaseUrl.replace(/\/+$/, "") + "/models",
        { headers: { Authorization: "Bearer " + key }, signal },
      );
    if (!response) return;
    if (!response.ok) {
      let detail = "";
      try {
        const body = await response.json();
        detail = body?.error?.message || body?.error || "";
      } catch {}
      throw Error(
        "HTTP " +
          response.status +
          (detail ? " · " + String(detail).slice(0, 120) : ""),
      );
    }
    status(tr("Connected · {provider}", { provider: providerLabels[id] }));
  } catch (e) {
    const reason =
      e?.name === "TimeoutError" || e?.name === "AbortError"
        ? "timed out"
        : e?.message || "network error";
    status(
      tr("Connection check failed: {error}", { error: reason }) +
        tr(" Check your key or network in Settings."),
    );
  }
}
const layout = new BarBounds();
let showingSettings = false;
function position(height) {
  if (!bar || bar.isDestroyed()) return;
  if (collapsed) {
    placeCollapsed(height);
    return;
  }
  // First placement is centered; afterwards remember wherever the user
  // dragged the bar so resizes keep it there instead of snapping back.
  const current = positioned ? bar.getBounds() : null;
  positioned = true;
  bar.setBounds(
    layout.place(primary().workArea, current, height, showingSettings),
  );
}
function placeCollapsed(height) {
  const b = bar.getBounds();
  const area = screen.getDisplayMatching(b).workArea;
  const width = 156;
  const h = Math.max(44, Math.ceil(height));
  bar.setBounds({
    x: area.x + area.width - width - 10,
    y: Math.max(area.y + 8, Math.min(b.y, area.y + area.height - h - 8)),
    width,
    height: h,
  });
}
function setCollapsed(on) {
  if (!bar || bar.isDestroyed() || collapsed === on) return;
  const b = bar.getBounds();
  if (on) {
    expandedBounds = b;
    collapsed = true;
    placeCollapsed(56);
  } else {
    collapsed = false;
    const restore = expandedBounds;
    expandedBounds = null;
    if (restore) {
      bar.setBounds(restore);
      position(restore.height);
    } else position(b.height);
  }
  ui("collapsed", collapsed);
}
function setBarOpacity(value) {
  const next = Math.max(0.35, Math.min(1, Number(value) || 1));
  if (!bar || bar.isDestroyed()) return;
  barOpacityValue = next;
  try {
    bar.setOpacity(next);
  } catch {}
  config = { ...config, barOpacity: next };
  try {
    fs.writeFileSync(configPath, JSON.stringify(config), { mode: 0o600 });
  } catch {}
}
function show() {
  if (!bar || bar.isDestroyed()) return;
  if (visibility) visibility.parked = false;
  if (!bar.isFocused()) previous = driver.active?.();
  bar.show();
  bar.focus();
  ui("focus");
}
async function release() {
  if (!bar || bar.isDestroyed() || !bar.isFocused()) return;
  if (driver.hypr) {
    await driver.release();
    return;
  }
  if (linux) {
    bar.hide();
    bar.showInactive();
    return;
  }
  bar.blur();
  if (previous) driver.focus?.(previous);
}
function watchEscape() {
  if (!globalShortcut.isRegistered("Escape"))
    globalShortcut.register("Escape", () => {
      // While listening, Esc only interrupts the current spoken turn; it must
      // never end the microphone session. Only the mic/stop control does that.
      if (voice) {
        live?.interrupt?.();
        return;
      }
      const now = Date.now();
      if (now - escapeTime < 1000) {
        stop();
        bar.hide();
      } else {
        stop();
        watchEscape();
        clearTimeout(escapeTimer);
        escapeTimer = setTimeout(() => {
          if (!busy && !voice) globalShortcut.unregister("Escape");
        }, 1050);
        status("Paused · Esc again to close");
      }
      escapeTime = now;
    });
}
function cancel() {
  guard.reset();
  disarm();
  epoch++;
  ui("cancel");
  if (overlay && !overlay.isDestroyed()) {
    overlay.hide();
    overlay.webContents.send("clear");
  }
}
function stop(message = "") {
  shortcuts.reset();
  clearTimeout(idleTimer);
  clearTimeout(escapeTimer);
  cancel();
  live?.close();
  live = null;
  voice = busy = false;
  visibility?.restore();
  tray?.setToolTip("OpenSkydive");
  globalShortcut.unregister("Escape");
  ui("reset");
  status(message);
}
function listeningTip() {
  return liveModels[provider()] || ["minicpm", "deepseek"].includes(provider())
    ? tr("OpenSkydive · Sharing screen and microphone")
    : tr("OpenSkydive · Listening");
}
function learnFromTurn(message) {
  if (learning || !memory || !lastCommand || !message) return;
  const text = String(message).trim();
  if (
    !text ||
    text.length < 4 ||
    ["Done", tr("Done"), "Scroll", tr("Scroll"), "Wait", tr("Wait")].includes(
      text,
    ) ||
    /^(?:No visible change|Action failed|Paused|Couldn|Cancelled|Error)/i.test(
      text,
    )
  )
    return;
  const key = readKey("deepseek", config, safeStorage);
  if (!key) return;
  const request = lastCommand;
  learning = true;
  extractFacts({ key, request, reply: text })
    .then((facts) => {
      let changed = false;
      for (const fact of facts) if (memory.add(fact)) changed = true;
      if (changed && tray && !tray.isDestroyed())
        tray.setContextMenu(buildTrayMenu());
    })
    .catch(() => {})
    .finally(() => {
      learning = false;
    });
}
function finish(message) {
  const unverified = guard.unverified;
  if (unverified) {
    message = tr("No visible change. Check the result before continuing.");
    notifyStuck("nochange");
  }
  guard.reset();
  visibility?.restore();
  tray?.setToolTip(voice ? listeningTip() : "OpenSkydive");
  disarm();
  busy = false;
  ui("replyDone", message);
  status(message);
  ui("busy", false);
  learnFromTurn(message);
  if (!voice) {
    globalShortcut.unregister("Escape");
    ui("release");
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => {
      live?.close();
      live = null;
    }, 90000);
  }
}
// Only monitor physical input while a model is deciding what to do.
const cursor = () =>
  driver.hypr ? driver.cursor() : screen.getCursorScreenPoint();
let monitor;
function disarm() {
  clearInterval(monitor);
  monitor = null;
}
function arm() {
  // Spoken requests are the final authority in this personal build: pointer
  // jitter, stray keys or the floating bar having focus must never pause or
  // cancel a voice command. Only a new spoken turn, Esc, or Stop interrupts.
  disarm();
}
let requestId = 0;
const requests = new Map();
ipcMain.on("result", (_, id, value, error) => requests.get(id)?.(value, error));
async function media(kind, arg) {
  if (driver.hypr && kind !== "record") {
    const output = await driver.monitor();
    let img = nativeImage.createFromBuffer(
      await driver.screenshot(output.name),
    );
    if (img.isEmpty()) throw Error("No screen image from grim.");
    const { width, height } = img.getSize();
    if (kind === "crop") {
      const x = Math.floor((width * arg.x) / 1000),
        y = Math.floor((height * arg.y) / 1000);
      return img
        .crop({
          x,
          y,
          width: Math.max(1, Math.floor((width * arg.w) / 1000)),
          height: Math.max(1, Math.floor((height * arg.h) / 1000)),
        })
        .toDataURL();
    }
    if (Math.max(width, height) > 1440)
      img = img.resize(width >= height ? { width: 1440 } : { height: 1440 });
    return "data:image/jpeg;base64," + img.toJPEG(78).toString("base64");
  }
  return new Promise((resolve, reject) => {
    const id = ++requestId;
    const timer = setTimeout(
      () => requests.get(id)?.(null, "Screen capture timed out."),
      25000,
    );
    requests.set(id, (value, error) => {
      clearTimeout(timer);
      requests.delete(id);
      if (error) reject(Error(error));
      else resolve(value);
    });
    ui("media", { id, kind, arg });
  });
}
function mark(s) {
  if (!overlay || overlay.isDestroyed()) return;
  if (!overlay.isVisible()) overlay.setBounds(primary().bounds);
  overlay.showInactive();
  overlay.webContents.send("mark", s);
  clearTimeout(clearMarks);
  clearMarks = setTimeout(() => {
    if (!overlay.isDestroyed()) {
      overlay.hide();
      overlay.webContents.send("clear");
    }
  }, 7000);
}
// Hard speech corrections for words the recognizer persistently confuses:
// 淘宝 -> 豆包, Music -> Muse (Apple Music is never wanted by voice), etc.
let speechHotwords = buildHotwords();
let appDirectory = [];
let appAliases = {};
let memory = null;
let lastCommand = "";
let learning = false;
let stuckCount = 0;
let stuckShown = false;
let collapsed = false;
let expandedBounds = null;
let positioned = false;
let barOpacityValue = 1;
function notifyStuck(reason, step) {
  stuckShown = true;
  ui("stuck", { reason, step: step ? stepLabel(step) : "" });
}
function clearStuck() {
  stuckCount = 0;
  if (!stuckShown) return;
  stuckShown = false;
  ui("stuck", null);
}
function correctSpeech(text) {
  return fixProperNouns(text);
}
function appKey(name) {
  return correctSpeech(name)
    .trim()
    .replace(/^(?:请|帮我|帮忙)?\s*(?:打开|開啟|启动|啟動)\s*/u, "")
    .replace(/^(?:please\s+)?(?:open|launch|start)\s+/i, "")
    .replace(/^["'“”‘’]|["'“”‘’]$/g, "")
    .replace(/\s*(?:应用|應用|app)$/iu, "")
    .replace(/\.app$/i, "")
    .trim()
    .toLowerCase();
}
async function frontAppId() {
  try {
    const asn = (
      await promisify(execFile)("/usr/bin/lsappinfo", ["front"])
    ).stdout.trim();
    if (!asn) return "";
    const info = (
      await promisify(execFile)("/usr/bin/lsappinfo", [
        "info",
        "-only",
        "bundleID",
        asn,
      ])
    ).stdout;
    const match =
      info.match(/bundleID="([^"]*)"/) || info.match(/bundleID=([^\s]+)/);
    return match ? match[1] : "";
  } catch {
    return "";
  }
}
function bundleIdOf(appPath) {
  if (!appPath || !appPath.endsWith(".app")) return "";
  return (
    readPlist(path.join(appPath, "Contents/Info.plist"))?.CFBundleIdentifier ||
    ""
  );
}
function bundleIdForName(name) {
  const direct = path.join(
    "/Applications",
    name.endsWith(".app") ? name : name + ".app",
  );
  const known = bundleIdOf(direct);
  if (known) return known;
  try {
    const escaped = name.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
    const out = execFileSync(
      "/usr/bin/mdfind",
      [
        `kMDItemContentType == 'com.apple.application-bundle' && kMDItemDisplayName == "${escaped}"cd`,
      ],
      { encoding: "utf8", timeout: 800 },
    );
    const match = out
      .split("\n")
      .map((line) => line.trim())
      .find((line) => line.endsWith(".app") && fs.existsSync(line));
    return match ? bundleIdOf(match) : "";
  } catch {
    return "";
  }
}
// Waiting until the launched app is actually frontmost (and has painted its
// first window) keeps the next screenshot/model turn from seeing the old app.
async function settleLaunch(launch) {
  const expected = launch?.bundleId || "";
  if (!expected) {
    await delay(500);
    return;
  }
  const deadline = Date.now() + 4000;
  while (Date.now() < deadline) {
    if ((await frontAppId()) === expected) {
      await delay(200);
      return;
    }
    await delay(70);
  }
  await delay(220);
}
async function openProgram(name) {
  const key = appKey(name);
  if (folders.includes(key)) {
    const error = await shell.openPath(app.getPath(key));
    if (error) throw Error("Could not open the " + key + " folder.");
    return {};
  }
  if (linux) return driver.launch(key) || {};
  const pair = Object.hasOwn(programs, key)
    ? programs[key]
    : Object.hasOwn(appAliases, key)
      ? appAliases[key]
      : null;
  if (pair) {
    const target = pair[mac ? 0 : 1];
    if (mac) {
      await promisify(execFile)("/usr/bin/open", ["-a", target]);
      return {
        bundleId:
          bundleIdOf(target) ||
          bundleIdForName(path.basename(target).replace(/\.app$/i, "")),
      };
    } else if (target.endsWith(".exe"))
      await new Promise((resolve, reject) => {
        const child = require("node:child_process").spawn(target, [], {
          detached: true,
          stdio: "ignore",
        });
        child.once("error", reject);
        child.once("spawn", () => {
          child.unref();
          resolve();
        });
      });
    else await shell.openExternal(target);
    return {};
  }
  if (mac) {
    // LaunchServices resolves localized names, English aliases and bundle IDs.
    const target = correctSpeech(name).trim();
    if (!key || target.startsWith("-")) throw Error("Unsupported app");
    try {
      await promisify(execFile)("/usr/bin/open", ["-a", target]);
      return { bundleId: bundleIdOf(target) };
    } catch {
      // Some apps are installed under an English bundle name but show a
      // localized name (Lark.app is “飞书” in Chinese). Ask Spotlight for the
      // app whose display name matches, then open its bundle path directly.
      try {
        const escaped = target.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
        const query =
          `kMDItemContentType == 'com.apple.application-bundle' && ` +
          `(kMDItemDisplayName == "${escaped}"cd || ` +
          `kMDItemAlternateNames == "${escaped}"cd)`;
        const { stdout } = await promisify(execFile)("/usr/bin/mdfind", [
          query,
        ]);
        const match = stdout
          .split("\n")
          .map((line) => line.trim())
          .find((line) => line.endsWith(".app") && fs.existsSync(line));
        if (match) {
          await promisify(execFile)("/usr/bin/open", ["-a", match]);
          return { bundleId: bundleIdOf(match) };
        }
      } catch {}
      throw Error("Couldn’t find the app “" + target + "”.");
    }
  }
  throw Error("Unsupported app");
}
async function quitProgram(name) {
  const spoken = correctSpeech(name).trim();
  const key = appKey(spoken);
  if (!spoken || folders.includes(key)) throw Error("Unsupported app");
  if (!mac) return;
  let bundleId = "";
  const entry =
    (Object.hasOwn(programs, key) ? programs[key][0] : "") ||
    (Object.hasOwn(appAliases, key) ? appAliases[key][0] : "");
  if (entry) {
    bundleId =
      bundleIdOf(entry) ||
      bundleIdForName(path.basename(entry).replace(/\.app$/i, ""));
  }
  if (!bundleId) bundleId = bundleIdForName(spoken);
  if (!bundleId) throw Error("Couldn’t find the app “" + spoken + "”.");
  const script = `
ObjC.import("AppKit");
const id = ${JSON.stringify(bundleId)};
function running() {
  return $.NSRunningApplication.runningApplicationsWithBundleIdentifier(id);
}
function runningCount() {
  return Number(running().count);
}
let apps = running();
if (runningCount() === 0) {
  "notrunning";
} else {
  apps.objectAtIndex(0).terminate;
  for (let i = 0; i < 15; i++) {
    $.NSThread.sleepForTimeInterval(0.1);
    if (runningCount() === 0) break;
  }
  if (runningCount() > 0) {
    running().objectAtIndex(0).forceTerminate;
    $.NSThread.sleepForTimeInterval(0.15);
  }
  runningCount() === 0 ? "quit" : "failed";
}`;
  let out = "";
  try {
    out = (
      await promisify(execFile)(
        "/usr/bin/osascript",
        ["-l", "JavaScript", "-e", script],
        { timeout: 4000 },
      )
    ).stdout.trim();
  } catch {
    out = "failed";
  }
  if (out === "failed") throw Error("Couldn’t quit “" + spoken + "”.");
}
function stepLabel(step) {
  const clip = (text, max = 48) => {
    const value = String(text ?? "")
      .replace(/\s+/g, " ")
      .trim();
    return value.length > max ? value.slice(0, max - 1) + "…" : value;
  };
  switch (step.action) {
    case "click":
      return step.ref != null
        ? tr("Click control #{ref}", { ref: step.ref })
        : tr("Click");
    case "double_click":
      return tr("Double-click");
    case "right_click":
      return tr("Right-click");
    case "type":
      return tr("Type “{text}”", { text: clip(step.text) });
    case "press":
      return tr("Press {keys}", { keys: clip(step.text, 24) });
    case "open":
      return tr("Open {name}", { name: clip(step.text, 32) });
    case "quit":
      return tr("Quit {name}", { name: clip(step.text, 32) });
    case "scroll":
      return tr("Scroll");
    case "wait":
      return tr("Wait");
    case "record":
      return tr("Record screen");
    case "copy_region":
      return tr("Copy screenshot");
    case "label":
      return tr("Label");
    case "box":
    case "line":
      return tr("Highlight");
    default:
      return step.action;
  }
}
let executing;
async function act(steps, localOnly = false) {
  validate(steps);
  if (executing === epoch || reviewing())
    throw Error("Paused · Another action is pending.");
  const token = (executing = epoch);
  try {
    return await execute(steps, localOnly);
  } catch (e) {
    if (
      token === epoch &&
      !/Cancelled|took control|pending|Waiting for a new screen/i.test(
        e.message,
      )
    ) {
      const reason =
        /Couldn.t find|not on the screen|no visible effect|changed|Unsupported|Invalid/i.test(
          e.message,
        )
          ? "missing"
          : "blocked";
      notifyStuck(reason, steps.at(-1));
    }
    throw e;
  } finally {
    if (executing === token) executing = undefined;
  }
}
async function execute(steps, localOnly) {
  disarm();
  if (!localOnly) shortcuts.reset();
  const token = epoch;
  const bounds = driver.hypr ? await driver.monitor() : primary().bounds;
  const mode = pointerMode(config.pointerMode);
  let last = await cursor(),
    result = "";
  const check = async (reviewed = false) => {
    const current = await cursor();
    if (reviewed) last = current;
    if (token !== epoch) throw Error("Cancelled");
    return current;
  };
  for (const [index, step] of steps.entries()) {
    let s = step;
    const a = s.action;
    if (token !== epoch) throw Error("Cancelled");
    const pointerInput = a.includes("click") || a === "scroll";
    let observed;
    if (!["label", "line", "box", "open", "quit", "record"].includes(a))
      observed = await check();
    status(a.replaceAll("_", " ") + "…");
    if (!["move", "box", "line"].includes(a)) ui("action", stepLabel(s));
    // Approval may move the pointer. Preserve the original destination for
    // model clicks that omitted a position. Explicit built-in commands keep
    // their existing behavior, including the local scroll shortcut.
    if (!localOnly && a.includes("click") && s.x == null) {
      const x = ((last.x - bounds.x) * 1000) / bounds.width,
        y = ((last.y - bounds.y) * 1000) / bounds.height;
      if (!(x >= 0 && y >= 0 && x < 1000 && y < 1000))
        throw Error("Pointer outside the primary display.");
      s = { ...s, x, y };
    }
    const before = localOnly ? {} : await guard.before(s, check);
    if (token !== epoch) throw Error("Cancelled");
    // A control number resolves to that control's center on the observed frame.
    if (before.step) s = before.step;
    const verify = async () => {
      if (localOnly) return;
      if (token !== epoch) throw Error("Cancelled");
      const feedback = await guard.after(s, index < steps.length - 1);
      if (feedback) {
        result = [result, feedback].filter(Boolean).join(" ");
        if (guard.unverified) {
          stuckCount++;
          if (stuckCount >= 2) notifyStuck("nochange", s);
        } else {
          stuckCount = 0;
          if (stuckShown) clearStuck();
        }
      }
    };
    if (before.pressed) {
      await delay(30);
      await verify();
      if (guard.unverified) break;
      continue;
    }
    if (["label", "box", "line"].includes(a)) {
      mark(s);
      continue;
    }
    if (a === "copy_region") {
      const data = await media("crop", s);
      await check();
      const prefix = "data:image/png;base64,";
      if (!data.startsWith(prefix)) throw Error("Expected a PNG screenshot");
      const image = new Blob(
        [Buffer.from(data.slice(prefix.length), "base64")],
        {
          type: "image/png",
        },
      );
      await clipboard.write([new ClipboardItem({ "image/png": image })]);
      result = localOnly ? tr("Screenshot copied") : "Screenshot copied";
      continue;
    }
    if (a === "record") {
      const data = await media("record", s.seconds);
      if (token !== epoch) return;
      const file = path.join(
        app.getPath("videos"),
        "OpenSkydive-" + Date.now() + ".webm",
      );
      await fs.promises.writeFile(file, Buffer.from(data));
      result = "Saved " + (localOnly ? file : path.basename(file));
      continue;
    }
    if (a === "open") {
      const launch = await openProgram(s.text);
      if (!localOnly && mac) await settleLaunch(launch);
      else if (!localOnly) await delay(220);
      await verify();
      if (guard.unverified) break;
      continue;
    }
    if (a === "quit") {
      await quitProgram(s.text);
      result = "Quit " + s.text;
      await delay(120);
      continue;
    }
    if (a === "wait") {
      await delay(400);
      continue;
    }
    if (mac && !systemPreferences.isTrustedAccessibilityClient(false))
      throw Error("Allow Accessibility in Settings to control apps.");
    if (s.x != null && (a === "move" || pointerInput)) {
      const p = {
        x:
          bounds.x +
          Math.min(bounds.width - 1, Math.round((s.x * bounds.width) / 1000)),
        y:
          bounds.y +
          Math.min(bounds.height - 1, Math.round((s.y * bounds.height) / 1000)),
      };
      const start = last;
      const frames = config.slow ? 16 : 1;
      for (let i = 1; i <= frames; i++) {
        await check();
        last = {
          x: Math.round(start.x + ((p.x - start.x) * i) / frames),
          y: Math.round(start.y + ((p.y - start.y) * i) / frames),
        };
        await driver.move(
          mac || driver.hypr ? last : screen.dipToScreenPoint(last),
        );
        if (frames > 1) await delay(12);
      }
      if (a.includes("click")) await delay(15);
      if (
        a.includes("click") ||
        (a === "scroll" && process.platform === "win32")
      )
        observed = await check();
    }
    // A model scroll without coordinates must not run under the floating bar
    // or over the menu bar: the wheel event would be swallowed or hit a
    // toolbar. Move to an unobstructed point in the active window instead.
    if (a === "scroll" && s.x == null && s.y == null) {
      const b = bar.getBounds();
      const underBar =
        last.x >= b.x &&
        last.x < b.x + b.width &&
        last.y >= b.y &&
        last.y < b.y + b.height;
      if (underBar || last.y < bounds.y + 30 || bar.isFocused()) {
        last = {
          x: bounds.x + Math.round(bounds.width * 0.3),
          y: bounds.y + Math.round(bounds.height * 0.55),
        };
        await driver.move(
          mac || driver.hypr ? last : screen.dipToScreenPoint(last),
        );
        await delay(30);
      }
    }
    if (pointerInput) {
      if (visibility.park(last)) {
        await delay(35);
        observed = await check();
      }
      if (process.platform === "win32")
        alignWindowsPointer(last, observed, screen, driver.move, mode);
    }
    if (a.includes("click")) {
      if (!localOnly) {
        await guard.recheck(before, s);
        const current = await check();
        if (process.platform === "win32")
          alignWindowsPointer(last, current, screen, driver.move, mode);
      }
      await driver.click(
        last,
        a === "right_click" ? "right" : "left",
        a === "double_click" ? 2 : 1,
      );
    }
    if (a === "scroll") {
      await check();
      await driver.scroll(s.dy);
    }
    if (a === "press") {
      // Never let a synthetic shortcut close OpenSkydive itself when the
      // floating bar happens to hold focus.
      if (bar.isFocused() && /^(?:primary\+)?(?:q|w)$/i.test(s.text.trim()))
        throw Error(
          "OpenSkydive is focused. Use quit with the app name instead.",
        );
      // Otherwise our global stop shortcut intercepts Escape before it
      // reaches the active app (e.g. leaving a text box in Excalidraw).
      const sendEscape =
        s.text.trim().toLowerCase() === "escape" &&
        globalShortcut.isRegistered("Escape");
      if (sendEscape) globalShortcut.unregister("Escape");
      try {
        await driver.press(s.text);
      } finally {
        if (sendEscape && token === epoch && (busy || voice)) watchEscape();
      }
    }
    if (a === "type") {
      for (const chunk of linux ? [s.text] : s.text.match(/.{1,60}/gsu)) {
        await check();
        await driver.type(chunk);
        await delay(12);
      }
    }
    if (!localOnly) await delay(config.slow ? 250 : 30);
    await verify();
    if (guard.unverified) break;
  }
  return result;
}
function configured() {
  return Boolean(config.provider || availableKey(config));
}
async function reconnectVoice() {
  if (reconnecting || !voice) return;
  reconnecting = true;
  const token = epoch;
  let attempt = 0;
  try {
    live?.close();
  } catch {}
  live = null;
  // An error that triggered this reconnect may have left the bar parked.
  visibility?.restore();
  status(tr("Reconnecting…"));
  try {
    while (voice && token === epoch) {
      await delay(Math.min(5000, 800 * Math.max(1, attempt++)));
      if (!voice || token !== epoch) return;
      try {
        const client = connect();
        if (client.voiceReady) await client.voiceReady();
        if (!voice || token !== epoch) {
          client.close?.();
          return;
        }
        live = client;
        voice = true;
        busy = false;
        visibility?.restore();
        tray?.setToolTip(listeningTip());
        ui("busy", false);
        status(tr("Listening…"));
        watchEscape();
        return;
      } catch {
        try {
          live?.close();
        } catch {}
        live = null;
        status(tr("Reconnecting…"));
      }
    }
  } finally {
    reconnecting = false;
  }
}
function connect() {
  if (!configured())
    throw Error(
      "Choose a connection in Settings and save before sharing your screen.",
    );
  clearTimeout(idleTimer);
  if (live) return live;
  const mode = provider();
  const key = apiKey();
  if (mode === "vercel" && !key)
    throw Error("Add your Vercel AI Gateway API key in Settings.");
  if (mode === "openrouter" && !key)
    throw Error("Add your OpenRouter API key in Settings.");
  if (mode === "api" && !key)
    throw Error(
      "Add an OpenAI API key in Settings for voice and screen requests.",
    );
  if (mode === "deepseek" && !key)
    throw Error("Add your DeepSeek API key in Settings.");
  const Client = {
    chatgpt: Subscription,
    api: Live,
    gemini: Gemini,
    deepseek: DeepSeek,
    routerlive: Gemini,
    ollama: LocalVision,
    studio: LocalVision,
    minicpm: MiniCPM,
    openrouter: OpenRouter,
    vercel: Vercel,
    custom: CustomGateway,
  }[mode];
  let settled;
  function prepare() {
    // Keep the floating bar visible between commands. It is only parked
    // briefly when a click target actually sits underneath it.
  }
  return (live = new Client(key, {
    prepare,
    provider: mode,
    asrKey: ["gemini", "deepseek"].includes(mode)
      ? asrKey(config, safeStorage)
      : "",
    hotwords: speechHotwords,
    model: modelSettings(config)[mode],
    ...(mode === "custom" ? { baseUrl: config.customBaseUrl } : {}),
    speed: config.speed,
    selected: (model) => ui("model", model),
    audioEnabled: !!config.routerAudio,
    localVoice: mode === "chatgpt" && !!config.localVoice,
    language: languageCode(config.language),
    preferences: [
      languageInstructions(config.language),
      memory?.prompt() || "",
      config.preferences,
    ]
      .filter(Boolean)
      .join("\n"),
    memory: () => memory?.prompt() || "",
    cancel,
    shortcuts,
    heard: (text) => {
      const fixed = correctSpeech(text ?? "");
      lastCommand = fixed;
      const fact = explicitFact(fixed);
      if (fact) memory?.add(fact);
      clearStuck();
      ui("heard", fixed);
    },
    reply: (text) => ui("reply", text ?? ""),
    observe: (frame, share = true) =>
      guard.observe(frame, share && config.shareControls === true),
    point: (text) => guard.point(text),
    act: (steps, localOnly) =>
      act(steps, !!localOnly && !steps.some((s) => needsReview(s))),
    done: finish,
    preview: () => visibility?.restore(),
    error: (message) => {
      // The microphone only stops when the user presses the mic/stop control.
      // Errors, disconnects, quota hiccups and timeouts trigger a reconnect
      // loop and keep the current microphone stream running.
      if (voice) {
        reconnectVoice();
        return;
      }
      stop(message);
      if (
        mode === "chatgpt" &&
        /Sign in with ChatGPT|available ChatGPT vision model|Codex CLI/.test(
          message,
        )
      )
        ui("reconnect");
    },
    status: (text) => {
      busy = true;
      ui("busy", true);
      watchEscape();
      status(text);
    },
    frame: async (background = false) => {
      const token = epoch;
      // Keep the sharing indicator and Stop button visible between commands.
      if (background !== true) prepare();
      await settled;
      if (token !== epoch || reviewing()) return "";
      const count = reviewCount();
      const frame =
        (background !== true && guard.takeFrame()) || (await media("frame"));
      return token === epoch && count === reviewCount() && !reviewing()
        ? frame
        : "";
    },
    arm,
  }));
}
ipcMain.handle("settings", settings);
ipcMain.handle("localModels", (_, id) => discover(id));
ipcMain.handle("localSetup", () => localSetup());
ipcMain.handle("localGuide", () =>
  shell.openExternal(
    "https://github.com/saadkamal/opensky/blob/main/docs/local.md",
  ),
);
ipcMain.handle("getKey", (_, id) => {
  if (id === "doubaoAsr")
    return shell.openExternal(
      "https://console.volcengine.com/speech/new/setting/apikeys",
    );
  if (id === "deepseek")
    return shell.openExternal("https://platform.deepseek.com/api_keys");
  if (id === "vercel")
    return shell.openExternal(
      "https://vercel.com/d?to=%2F%5Bteam%5D%2F%7E%2Fai-gateway%2Fapi-keys&title=AI+Gateway+API+Keys",
    );
  if (id === "gemini")
    return shell.openExternal("https://aistudio.google.com/apikey");
  if (id === "routerlive" || id === "openrouter")
    return shell.openExternal("https://openrouter.ai/settings/keys");
  if (id === "api")
    return shell.openExternal("https://platform.openai.com/api-keys");
});
ipcMain.handle("save", (_, prefs) => {
  const next = saveConfig(config, prefs, safeStorage);
  if (prefs.provider === "openrouter") {
    const entry = routerList?.find((m) => m.id === prefs.model);
    next.routerAudio = entry?.audio ?? prefs.model === defaults.openrouter;
    if (!next.routerAudio) next.autoListen = false;
  }
  fs.writeFileSync(configPath, JSON.stringify(next), { mode: 0o600 });
  config = next;
  stop();
  return settings();
});
ipcMain.on("resize", (event, height, settings) => {
  if (
    !bar ||
    bar.isDestroyed() ||
    event.sender !== bar.webContents ||
    !Number.isFinite(height) ||
    typeof settings !== "boolean"
  )
    return;
  showingSettings = settings;
  if (collapsed) {
    placeCollapsed(height);
    return;
  }
  const bounds = bar.getBounds();
  const area = screen.getDisplayMatching(bounds).workArea;
  const next = layout.place(area, bounds, height, settings);
  if (Object.keys(next).some((key) => next[key] !== bounds[key]))
    bar.setBounds(next);
});
ipcMain.on("stop", () => stop());
ipcMain.on("interrupt", () => live?.interrupt?.());
ipcMain.on("collapse", (_, on) => setCollapsed(!!on));
ipcMain.on("barOpacity", (_, value) => setBarOpacity(value));
ipcMain.on("newConversation", () => {
  live?.clearHistory?.();
  clearStuck();
});
ipcMain.on("takeover", () => {
  live?.interrupt?.();
  guard.reset();
  clearStuck();
  busy = false;
  ui("busy", false);
  status(tr("Paused. You can take over manually."));
});
ipcMain.on("retry", async () => {
  clearStuck();
  if (!lastCommand) return;
  const client = live || (configured() ? connect() : null);
  if (!client) return;
  try {
    client.interrupt?.();
    guard.reset();
    busy = true;
    ui("busy", true);
    watchEscape();
    status(tr("Looking…"));
    ui("heard", lastCommand);
    await client.ask(lastCommand);
  } catch (e) {
    if (client.fail) client.fail(e.message);
    else stop(e.message);
  }
});
ipcMain.on("hide", () => {
  if (!voice) stop();
  if (!bar.isDestroyed()) bar.hide();
});
ipcMain.on("audio", (_, bytes) => {
  if (voice && !reviewing()) live?.audio(bytes);
});
ipcMain.handle("voice", async (_, automatic = false) => {
  const requested = epoch;
  if (
    (["studio", "ollama", "vercel", "custom"].includes(provider()) ||
      (provider() === "chatgpt" && config.localVoice)) &&
    !whisperLanguage(config.language)
  )
    throw Error(
      "Whisper cannot transcribe this language. Use text or change your connection or language.",
    );
  if (provider() === "api" && !apiKey())
    throw Error("Add an OpenAI API key in Settings first.");
  if (mac)
    await requestMicrophone(
      systemPreferences,
      automatic ? null : openMicrophone,
    );
  if (requested !== epoch) return;
  let client;
  try {
    client = connect();
  } catch (e) {
    if (provider() === "chatgpt") ui("reconnect");
    throw e;
  }
  if (requested !== epoch) return;
  if (client.voiceReady) {
    watchEscape();
    ui("busy", true);
    status(
      provider() === "chatgpt" && !config.localVoice
        ? tr("Connecting to ChatGPT…")
        : liveModels[provider()]
          ? tr("Connecting to Gemini Live…")
          : provider() === "deepseek"
            ? tr("Connecting to DeepSeek…")
            : provider() === "openrouter"
              ? tr("Preparing OpenRouter…")
              : provider() === "minicpm"
                ? tr("Loading MiniCPM Live…")
                : tr("Checking local Whisper…"),
    );
    await client.voiceReady();
  }
  if (requested !== epoch) return;
  await release();
  if (requested !== epoch) return;
  voice = true;
  ui("busy", false);
  tray.setToolTip(listeningTip());
  watchEscape();
  status(tr("Listening…"));
  return { capture: !driver.hypr, rate: client.rate || 24000 };
});
// Prepare the local CLI during typing. No microphone, frames or prompt are sent.
ipcMain.on("warm", () => {
  if (!configured() || provider() !== "chatgpt" || live || busy || voice)
    return;
  try {
    const candidate = connect();
    const report = candidate.error;
    candidate.error = (message) => {
      if (busy || voice) report(message);
      else if (live === candidate) {
        live = null;
        if (
          /Sign in with ChatGPT|available ChatGPT vision model|Codex CLI/.test(
            message,
          )
        )
          ui("reconnect");
      }
    };
    idleTimer = setTimeout(() => {
      if (live === candidate) {
        candidate.close();
        live = null;
      }
    }, 90000);
  } catch (e) {
    if (/Codex CLI/.test(e.message)) ui("reconnect");
  }
});
ipcMain.on("command", async (_, input) => {
  input = correctSpeech(input);
  if (!input.trim()) return;
  lastCommand = input;
  const fact = explicitFact(input);
  if (fact) memory?.add(fact);
  clearStuck();
  const step = shortcuts.match(input, config.language);
  if (!step && !configured() && !pointTarget(input)) {
    ui("setup", input);
    return;
  }
  if (live) live.interrupt();
  else cancel();
  watchEscape();
  clearTimeout(idleTimer);
  const token = epoch;
  busy = true;
  ui("busy", true);
  try {
    await release();
    if (token !== epoch) return;

    if (step) {
      if (!["label", "open", "record"].includes(step.action)) await delay(35);
      if (token !== epoch) return;
      const result = await act([step], true);
      if (token === epoch) {
        shortcuts.completed(step);
        finish(result || tr("Done"));
      }
    } else {
      if (pointTarget(input)) {
        arm();
        status(tr("Looking…"));
      }
      if (await guard.point(input)) {
        if (token === epoch) finish(tr("Marked"));
        return;
      }
      if (token !== epoch) return;
      if (!configured()) {
        finish(tr("Couldn’t match a control in the active window."));
        ui("setup", input);
        return;
      }
      const client = connect();
      await client.ask(input).catch((e) => client.fail(e.message));
    }
  } catch (e) {
    if (token === epoch) stop(e.message);
  }
});
function windowFor(file, options) {
  const win = new BrowserWindow({
    frame: false,
    transparent: true,
    resizable: false,
    hasShadow: false,
    show: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      sandbox: true,
      contextIsolation: true,
      backgroundThrottling: false,
    },
    ...options,
  });
  win.setAlwaysOnTop(true, "floating");
  win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  win.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  win.webContents.on("will-navigate", (e) => e.preventDefault());
  win.loadFile(path.join(__dirname, file + ".html"));
  return win;
}
function cleanup() {
  guard.reset();
  epoch++;
  disarm();
  stopActiveWatch?.();
  stopActiveWatch = null;
  clearTimeout(idleTimer);
  clearTimeout(escapeTimer);
  clearTimeout(clearMarks);
  live?.close();
  live = null;
  auth?.close();
  auth = null;
}
// Add every installed macOS app to the "open" command at launch, together
// with its bundle display name, English/localized aliases and bundle ID, so
// names like “豆包”, “Doubao”, “飞书” or “Lark” all resolve to the right app.
function readPlist(file, forcePlutil = false) {
  try {
    const buf = fs.readFileSync(file);
    if (!forcePlutil && buf.subarray(0, 6).toString() !== "bplist")
      return plist.parse(buf.toString("utf8"));
    return JSON.parse(
      execFileSync("/usr/bin/plutil", ["-convert", "json", "-o", "-", file], {
        stdio: ["ignore", "pipe", "ignore"],
      }),
    );
  } catch {
    return null;
  }
}
function discoverMacPrograms() {
  const { apps, programs: found, aliases } = scanAppDirectory();
  appDirectory = apps;
  appAliases = aliases;
  const addAlias = (key, full) => {
    const id = String(key ?? "")
      .trim()
      .toLowerCase();
    if (!id || found[id] || aliases[id]) return;
    aliases[id] = [full, full];
  };
  // Friendly Chinese names for the installed browsers.
  const browserAliases = {
    "google chrome": ["谷歌浏览器", "chrome浏览器"],
    "microsoft edge": ["微软浏览器", "微软edge"],
    safari: ["苹果浏览器", "safari浏览器"],
  };
  for (const [key, names] of Object.entries(browserAliases)) {
    const pair = found[key] || aliases[key];
    if (!pair) continue;
    for (const alias of names) addAlias(alias, pair[0]);
  }
  registerPrograms(found);
  registerPrograms(aliases);
  // The user opens Muse, never Apple Music: legacy "music" requests resolve
  // to Muse on macOS.
  const muse = found.muse || aliases.muse;
  if (muse) programs.music = [muse[0], muse[0]];
  speechHotwords = buildHotwords({ names: catalogHotwordNames(apps) });
  try {
    fs.mkdirSync(app.getPath("userData"), { recursive: true });
    fs.writeFileSync(
      path.join(app.getPath("userData"), "app-directory.json"),
      JSON.stringify({ generatedAt: new Date().toISOString(), apps }, null, 2),
    );
  } catch (e) {
    console.warn("Could not save app directory.", e);
  }
}
if (!app.requestSingleInstanceLock() || process.argv.includes("--stop"))
  app.quit();
else
  app.whenReady().then(() => {
    if (mac) discoverMacPrograms();
    locale = language(app.getPreferredSystemLanguages()[0] || app.getLocale());
    configPath = path.join(app.getPath("userData"), "preferences.json");
    // First run under the new name: carry over the settings (including the
    // saved provider key) from the old Opensky data folder once.
    const legacyConfig = path.join(
      app.getPath("appData"),
      "Opensky",
      "preferences.json",
    );
    if (!fs.existsSync(configPath) && fs.existsSync(legacyConfig)) {
      try {
        const old = JSON.parse(fs.readFileSync(legacyConfig, "utf8"));
        if (old && typeof old === "object") {
          // Secrets were sealed with the old app name's Keychain key, so they
          // cannot be opened here. Drop them and let the user enter the key
          // once in Settings instead of keeping unreadable ciphertext.
          for (const slot of [
            "secret",
            "gatewaySecret",
            "customSecret",
            "routerSecret",
            "geminiSecret",
          ])
            delete old[slot];
        }
        fs.mkdirSync(path.dirname(configPath), { recursive: true });
        fs.writeFileSync(configPath, JSON.stringify(old), { mode: 0o600 });
        fs.chmodSync(configPath, 0o600);
      } catch (e) {
        console.warn("Could not migrate old preferences.", e);
      }
    }
    if (fs.existsSync(configPath)) {
      try {
        const saved = JSON.parse(fs.readFileSync(configPath, "utf8"));
        if (saved && typeof saved === "object") config = saved;
      } catch {
        console.warn("Could not read preferences. Using defaults.");
      }
    }
    memory = new MemoryStore(path.join(app.getPath("userData"), "memory.json"));
    // UI defaults to Chinese; English is available through the in-app toggle.
    locale = config.uiLanguage === "en" ? "en" : "zh";
    session.defaultSession.setDisplayMediaRequestHandler(
      async (req, callback) => {
        if (req.frame !== bar.webContents.mainFrame) return callback({});
        try {
          const sources = await desktopCapturer.getSources({
            types: ["screen"],
            thumbnailSize: { width: 0, height: 0 },
          });
          const video =
            sources.find((s) => s.display_id === String(primary().id)) ||
            (sources.length === 1 ? sources[0] : null);
          callback(video ? { video } : {});
        } catch {
          callback({});
        }
      },
    );
    overlay = windowFor("overlay", { focusable: false, ...primary().bounds });
    overlay.setIgnoreMouseEvents(true);
    bar = windowFor("bar", {
      ...compact,
      ...(mac ? { type: "panel" } : {}),
    });
    visibility = new Visibility(bar);
    barOpacityValue =
      typeof config.barOpacity === "number"
        ? Math.max(0.35, Math.min(1, config.barOpacity))
        : 1;
    if (barOpacityValue < 1) bar.setOpacity(barOpacityValue);
    position(compact.height);
    if (process.platform === "win32")
      stopActiveWatch = watchActiveWindow(bar, () => {
        previous = driver.active();
      });
    const toggle = () => {
      if (bar.isFocused()) {
        if (!voice) stop();
        bar.hide();
      } else show();
    };
    shortcut = globalShortcut.register("Control+Space", toggle)
      ? "Ctrl + Space"
      : globalShortcut.register("Alt+Space", toggle)
        ? "Alt + Space"
        : tr("Tray only");
    tray = new Tray(
      nativeImage
        .createFromPath(path.join(__dirname, "../assets/tray.png"))
        .resize({ width: 18, height: 18 }),
    );
    tray.setToolTip("OpenSkydive");
    tray.setContextMenu(buildTrayMenu());
    tray.on("click", show);
    app.on("activate", show);
    app.on("second-instance", (_, argv) => {
      if (argv.includes("--stop")) {
        stop();
        if (!bar.isDestroyed()) bar.hide();
      } else show();
    });
    screen.on("display-metrics-changed", () => {
      if (bar.isDestroyed()) return;
      // Opening or resizing another app can emit a harmless display-metric
      // update. Keep the voice session and microphone alive; only re-anchor
      // our own overlay and bar to the current display geometry.
      if (overlay && !overlay.isDestroyed()) {
        overlay.setBounds(primary().bounds);
      }
      position(bar.getBounds().height);
    });
    bar.once("ready-to-show", show);
    bar.webContents.once("did-finish-load", () => {
      setTimeout(() => {
        if (bar && !bar.isDestroyed() && !showingSettings)
          checkConnectionOnLaunch();
      }, 1200);
    });
    bar.on("closed", () => {
      cleanup();
      app.quit();
    });
  });
app.on("will-quit", () => {
  cleanup();
  globalShortcut.unregisterAll();
});
