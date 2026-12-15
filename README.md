# OpenSkydive

**说句话，Mac 自己动手 | Just say it, and your Mac does it.**

开源 macOS 语音桌面助手：豆包听懂中文，DeepSeek 看懂屏幕，替你开应用、点按钮、填内容，还能记住你的习惯。

[简体中文](#中文) · [English](#english)

---

## 中文

OpenSkydive 是一个基于 [Opensky](https://github.com/saadkamal/opensky) 二次开发的 macOS 桌面语音助手：悬浮条常驻屏幕顶部，说一句话（或直接输入），它就能看懂当前屏幕、打开/退出应用、点击控件、输入文字，并完成跨应用的多步操作。

### 为什么做 OpenSkydive：给用不上 ChatGPT Skydive 的人一个开源选择

OpenAI 的 **ChatGPT Skydive** 演示非常惊艳，但首发开放范围有限：目前仅在 macOS 版 ChatGPT 桌面应用中向 **ChatGPT Pro（Pro 100 / 200 / 500，且英国、欧洲经济区和瑞士以外的 Pro 用户）** 及全球 **Business Premium** 用户开放，免费版和 Plus 暂未开放，并且仍在逐步推出中；使用时还会占用你套餐内的 ChatGPT / Codex 共享额度，后台监听同样计入时长（详见 [官方介绍](https://openai.com/zh-Hans-CN/index/meet-skydive/) 与 [使用说明](https://learn.chatgpt.com/zh-Hans/docs/features/skydive)）。

**OpenSkydive 就是为「用不上、等不及或不想被订阅限制」的人准备的开源替代方案**：

- **不用等 Pro / Business Premium**：无需订阅 ChatGPT，也不占用 ChatGPT 额度；开源软件本身免费，你只为自己的模型和语音 API 按量付费，或接 Ollama 等本地模型做到 0 API 费用。
- **为中文使用场景专门优化**：推荐豆包流式语音识别 + 本机应用名热词与误听纠正，DeepSeek 看屏，针对中文口语、国产 App 名和弹窗小按钮做了专门打磨。
- **成本自己说了算**：模型可选便宜的 DeepSeek 等国产模型，也可选 Gemini / OpenRouter 等海外服务，每轮只带最新截图和最近 2 轮历史，不因后台挂着而持续扣订阅额度。
- **选择权留在本机**：API Key 保存在你的电脑，模型供应商随时可换；MIT 开源，可改别名、热词、界面，也可自行扩展功能。
- **更好用的日常悬浮条**：微信式对话气泡、个人记忆、失败后重试一次或手动接管、可拖动与贴边收起，不只是「炫技式的语音演示」。

### 功能亮点

- **悬浮对话条**：微信式双向气泡，用户消息在右、OSD 回复在左，只显示最新 4 条；支持拖动、透明度循环（100% / 86% / 72%）和贴边收起为迷你胶囊。
- **语音识别**：接入豆包流式 ASR（火山引擎），自带本机所有应用名称的专有名词目录与约 100 token 热词，支持常见误听纠正（如音乐类应用、引导弹窗）。
- **看屏执行**：默认使用 DeepSeek 视觉模型（`deepseek-flash`），截图 + 控件树联合定位；每轮只保留最新截图、只回传最近 2 轮历史，控制 token 消耗。
- **可靠点击**：本地控件守卫优先吸附最近的小控件中心（如弹窗右上角 ×），动作后验证页面是否变化；没生效时界面会直接提示并提供「重试一次 / 手动接管」。
- **应用别名**：启动时扫描 `/Applications`、`~/Applications` 等目录，支持中英文别名打开或退出应用；包含少量个人化约定（如 “Music” 听错时打开 Muse、“淘宝”误听映射为豆包）。
- **个人记忆**：`memory.json` 保存最多 10 条简短偏好，每轮自动从对话提取，也可说“记住……”直接写入；点 × 开新对话后仍保留。
- **流式反馈**：实时展示听到的话、执行步骤、回复内容和失败原因，不把模型思考过程写进气泡。

### 快速开始（macOS）

需要 Node.js 24 和 macOS（Apple Silicon 构建最完整）。

```bash
npm ci
npm start       # 开发模式启动
npm test        # 运行测试
npm run pack    # 生成 dist/mac-arm64/OpenSkydive.app
npm run dist    # 生成 dmg / zip 安装包
```

首次使用需要在「设置 → 权限」中授权辅助功能、屏幕录制和麦克风。

#### 用自己的 API Key（新手指引）

OpenSkydive 不内置任何密钥，也不需要注册本项目的账号：请求直接发往你自己申请的服务商。推荐组合是 **豆包流式语音识别 + DeepSeek 视觉模型**，中文识别更准、看屏执行成本也低。

**第一步：语音识别，推荐豆包**

在火山引擎 / 豆包语音控制台开通「流式语音识别（大模型）」，创建 API Key，然后：

```bash
cp app/local-keys.example.js app/local-keys.js
```

打开 `app/local-keys.js`，填入 `doubaoAsr`：

```js
module.exports = {
  doubaoAsr: "你的豆包流式语音识别 API Key",
  // 其余留空即可，模型 Key 推荐在应用「设置」里填写
};
```

- 豆包对中文口语和本机应用名（如 Muse、飞书、豆包）识别明显更稳；OpenSkydive 启动时会自动扫描本机应用，生成专有名词热词并做误听纠错。
- 语音 Key 目前只从 `app/local-keys.js` 读取，填完重启应用生效。不想用豆包的话，也可以在设置里选 Gemini Live 或 OpenAI Realtime 这类自带语音的模型，但中文短指令识别通常不如豆包。
- `app/local-keys.js` 已在 `.gitignore` 中，**不要提交、不要发给别人**。

**第二步：看屏幕的模型，挑便宜的就行**

打开应用「设置 → Connection（连接）」，按预算选择。模型需要支持图片输入和工具/函数调用，下面的组合都可以直接试：

| 类型 | 推荐选择 | 怎么填 Key |
| --- | --- | --- |
| 国产 · 便宜首选 | **DeepSeek · V4.1 Flash**（`deepseek-flash`） | 到 DeepSeek 开放平台申请 Key，在设置里粘进 DeepSeek 的 Key 输入框；也可写进 `app/local-keys.js` 的 `deepseek`，或使用环境变量 `DEEPSEEK_API_KEY` |
| 海外 · 语音+看屏一体 | Gemini Live（Google AI Studio） | 申请 Gemini Key，在设置里粘贴，或使用环境变量 `GEMINI_API_KEY` |
| 海外 · 按量计费 | OpenRouter / OpenAI API / Vercel AI Gateway | 在设置里选择对应连接并粘贴自己的 Key |
| 其他国产模型 | OpenAI-compatible API | 在设置选「OpenAI-compatible API」，填服务商的 Base URL、模型 ID 和 Key（支持兼容 Chat Completions 的模型即可） |
| 免费本地 | Ollama / MonstarX Studio | 不需要 Key，本机安装模型后在设置里选择（详见上游 `docs/local.md`） |

费用提示：语音识别和模型通常分开计费，价格以各家官网为准；截图是模型的主要开销，OpenSkydive 每轮只保留最新截图、只回传最近 2 轮对话来压成本。日常体验建议先用 DeepSeek 这类便宜的国产模型，需要实时连续语音时再考虑 Gemini Live。

`app/local-keys.js` 与本地生成的 `app/app-directory.json` 已在 `.gitignore` 中忽略，提交前请确认 `git status` 不含它们。

### 数据位置

运行时文件位于 `~/Library/Application Support/OpenSkydive/`：

- `preferences.json`：连接方式、语言、界面偏好
- `memory.json`：个人记忆
- `app-directory.json`：本机应用目录（每次启动刷新）

### 目录结构

```
app/                   Electron 主进程与渲染进程
  main.js              窗口、托盘、IPC、应用发现
  bar.html / bar.js    悬浮对话条（气泡、语音、反馈）
  doubao-asr.js        豆包流式语音识别
  deepseek.js / gemini.js / realtime.js   模型连接与提示词
  proper-nouns.js      专有名词目录、热词与纠错
  memory.js            个人记忆存储与抽取
  controls/            控件树、点击守卫与动作验证
test/                  Node 测试（230 项）
scripts/               启动、打包校验、截图等开发脚本
assets/                应用图标与托盘图标
docs/                  上游文档、多语言说明与演示素材
```

### 开发与测试

```bash
npm test        # 单元测试
npm run check   # Prettier 格式检查 + 单元测试
npm run smoke   # Electron 冒烟测试
```

### 站在巨人的肩膀上：来源与融合优化

OpenSkydive 是一个个人二次开发项目，借鉴了两个先行者，并在它们的基础上做了融合与工程优化：

| 借鉴对象 | 借鉴了什么 | 关系说明 |
| --- | --- | --- |
| [OpenAI Skydive](https://openai.com/index/meet-skydive/) | 「语音 + 理解当前屏幕 + 直接操作桌面」的产品思路与交互范式 | 仅借鉴产品理念，**没有使用其代码、模型或素材**，也不代表与 OpenAI 有任何关联 |
| [saadkamal/opensky](https://github.com/saadkamal/opensky) | 开源桌面控制底座：Electron 悬浮条、辅助功能权限、控件映射、本地快捷指令、多模型接入与打包体系 | 本项目基于其代码修改，遵循 MIT License，原版权声明保留在 `LICENSE` 中 |

**相对上游，我具体优化了什么**

1. **语音识别链路（中文场景重做）**：上游依赖 Gemini Live 或本地 Whisper；OpenSkydive 接入**豆包流式语音识别**，并在启动时扫描本机应用生成专有名词目录，自动构造约 100 token 的火山热词，加上误听纠正（如 Music → Muse、引导弹窗等），解决中文 App 名和小按钮指令识别不准的问题。
2. **看屏模型与成本控制**：新增 **DeepSeek 视觉模型**连接（默认 `deepseek-flash`）作为便宜的主模型。相比上游把多轮截图直接累加，OpenSkydive 每轮只保留最新截图、只回传最近 2 轮历史，并关闭不必要的推理输出，实测单轮 prompt token 从约 4300 压到约 1050。
3. **动作执行可靠性**：新增本地控件守卫的「最近小控件中心吸附」，让弹窗右上角 × 这类小控件更容易点中；动作后校验页面是否真的变化。失败时不再静默，而是明确区分「没生效 / 没找到 / 被打断」，并提供**重试一次 / 手动接管**。同时修复了按别名打开应用（如飞书）后因拿不到 bundleId 导致首屏仍是旧应用的问题。
4. **对话与悬浮条体验**：将上游单行提示改为微信式双向气泡（用户右侧绿色、OSD 左侧），只保留最新 4 条；新增拖动柄并记住位置、三档透明度、贴边收起为迷你胶囊、初始视觉与图标重做、中英文一键切换。
5. **个人记忆**：新增长期偏好存储（最多 10 条、每条 48 字），每轮后台用 DeepSeek 自动提取，也可说「记住……」立即写入；每次请求实时注入提示词，点 × 开新对话会清历史但保留记忆。
6. **流式反馈与提示词优化**：回复与动作步骤逐条流式显示，模型思考过程（`reasoning_content`）不回显到气泡；补充「先点输入框再输入」「关闭引导弹窗点 ×」等经验提示词，并缩短启动、点击和按键后的等待时间。

一句话概括：**Skydive 给了「用嘴操作电脑」的方向，Opensky 给了开源桌面控制的骨架；OpenSkydive 把豆包语音、DeepSeek 视觉、更稳的控件执行和更顺手的悬浮条对话融合成一套适合中文日常使用的 macOS 助手。**

### 许可

OpenSkydive 遵循原项目 Opensky 的 MIT License；原版权声明保留在 `LICENSE` 中。

[回到顶部 ↑](#openskydive)

---

## English

OpenSkydive is a macOS desktop voice assistant built on top of [Opensky](https://github.com/saadkamal/opensky). A compact bar stays at the top of your screen: speak a sentence (or type it) and it reads the current screen, opens or quits apps, clicks controls, types text, and completes multi-step workflows across applications.

### Why OpenSkydive: an open-source option for everyone left out of ChatGPT Skydive

OpenAI's **ChatGPT Skydive** is impressive, but its initial rollout is limited: it is available in the macOS ChatGPT desktop app only to **ChatGPT Pro (Pro 100 / 200 / 500, outside the EEA, UK, and Switzerland)** and **Business Premium** members globally. Free and Plus users don't have it yet, and access is still rolling out gradually. It also draws from your shared ChatGPT / Codex usage allowance, including while it listens in the background (see the [official overview](https://openai.com/index/meet-skydive/) and [help docs](https://learn.chatgpt.com/docs/features/skydive)).

**OpenSkydive is the open-source alternative for people who don't have access, don't want to wait, or don't want another subscription**:

- **No Pro or Business Premium required**: No ChatGPT subscription and no ChatGPT quota. The open-source app is free; you pay only for the model and speech APIs you use, or connect a local Ollama model for zero API cost.
- **Tuned for Chinese everyday use**: Recommended Doubao streaming speech recognition with a proper-noun catalog of installed app names and mishearing fixes, plus DeepSeek vision — refined for spoken Chinese, Chinese app names, and small dialog controls.
- **Costs you control**: Choose affordable models such as DeepSeek or alternatives via Gemini / OpenRouter, with only the latest screenshot and last 2 turns of history sent per request — and no idle subscription quota burn while the app sits open.
- **Choice stays on your machine**: API keys are stored locally and providers can be swapped at any time. MIT licensed and open source, so aliases, hotwords, UI, and features are yours to change.
- **A floating bar built for daily use**: WeChat-style chat bubbles, personal memory, retry once / manual takeover on failure, drag-and-drop positioning, and edge collapse — not just a voice demo.

### Highlights

- **Floating chat bar**: WeChat-style two-way bubbles with your messages on the right and OSD replies on the left, keeping only the latest 4 items. It supports dragging, cycling opacity (100% / 86% / 72%), and collapsing into a mini capsule at the screen edge.
- **Speech recognition**: Doubao streaming ASR (Volcengine) with a proper-noun catalog scanned from locally installed apps and a ~100-token hotword list, plus fixes for common mishearings such as music-app names and the onboarding dialog.
- **Screen reading & execution**: Uses a DeepSeek vision model by default (`deepseek-flash`) with screenshots and the accessibility control tree. Each turn keeps only the latest screenshot and the last 2 turns of history to keep token usage low.
- **Reliable clicking**: The local control guard snaps to the center of the nearest small control (such as the × in a dialog corner) and verifies that the screen actually changed after an action. When nothing happens, the UI explains why and offers **Retry once / Take over manually**.
- **App aliases**: On launch it scans `/Applications`, `~/Applications`, and other folders so you can open or quit apps by Chinese or English aliases. It includes a few personal conventions (for example, "Music" heard when meaning "Muse", or "Taobao" mapped to Doubao).
- **Personal memory**: `memory.json` stores up to 10 short preferences. They are extracted from conversations after each turn, or saved immediately when you say "remember…". Memory survives starting a new conversation with ×.
- **Streaming feedback**: Shows what was heard, each action step, the reply, and failure reasons in real time without showing the model's internal reasoning in bubbles.

### Quick start (macOS)

Requires Node.js 24 and macOS (Apple Silicon is the best-supported build).

```bash
npm ci
npm start       # Launch in development mode
npm test        # Run tests
npm run pack    # Build dist/mac-arm64/OpenSkydive.app
npm run dist    # Build dmg / zip installers
```

On first launch, grant Accessibility, Screen Recording, and Microphone access in **Settings → Permissions**.

#### Use your own API keys (getting started)

OpenSkydive bundles no API keys and has no project account: requests go directly to providers you choose. The recommended combination is **Doubao streaming speech recognition + a DeepSeek vision model** — accurate Chinese recognition at a low screen-reading cost.

**Step 1: Speech recognition — Doubao recommended**

Enable **Streaming Speech Recognition (Large Model)** in the Volcengine / Doubao speech console, create an API key, then:

```bash
cp app/local-keys.example.js app/local-keys.js
```

Open `app/local-keys.js` and fill in `doubaoAsr`:

```js
module.exports = {
  doubaoAsr: "YOUR_DOUBAO_STREAMING_ASR_API_KEY",
  // Leave the rest empty; set your model key in the app Settings.
};
```

- Doubao handles spoken Chinese and local app names (such as Muse, Feishu, and Doubao) noticeably better. On launch, OpenSkydive scans installed apps to build hotwords and fix mishearings.
- The speech key is currently read only from `app/local-keys.js` — restart the app after editing. If you don't want to use Doubao, you can choose a model with built-in audio such as Gemini Live or OpenAI Realtime in Settings, though Chinese short commands are usually less accurate.
- `app/local-keys.js` is listed in `.gitignore`. **Never commit it or share it.**

**Step 2: Pick an affordable screen-reading model**

Open **Settings → Connection** and choose according to your budget. The model must support image input and tool/function calling; all combinations below work:

| Type | Recommended | How to enter the key |
| --- | --- | --- |
| Chinese, budget pick | **DeepSeek · V4.1 Flash** (`deepseek-flash`) | Create a key on the DeepSeek platform and paste it into the DeepSeek key field in Settings. You can also put it in `app/local-keys.js` under `deepseek`, or set `DEEPSEEK_API_KEY` |
| International, voice + screen in one | Gemini Live (Google AI Studio) | Create a Gemini key and paste it in Settings, or set `GEMINI_API_KEY` |
| International, pay as you go | OpenRouter / OpenAI API / Vercel AI Gateway | Select the connection in Settings and paste your own key |
| Other Chinese models | OpenAI-compatible API | Select **OpenAI-compatible API** in Settings and enter the provider's Base URL, model ID, and key (any Chat Completions-compatible model with image and tool support) |
| Free, local | Ollama / MonstarX Studio | No key needed. Install a model locally and select it in Settings (see upstream `docs/local.md`) |

Cost tips: speech recognition and model usage are usually billed separately; check each provider's pricing. Screenshots are the main model cost, so OpenSkydive keeps only the latest screenshot and the last 2 turns of history per turn. For everyday use, start with an affordable Chinese model such as DeepSeek; consider Gemini Live when you need continuous real-time voice.

`app/local-keys.js` and the locally generated `app/app-directory.json` are ignored by `.gitignore`. Make sure `git status` doesn't include them before committing.

### Data locations

Runtime files live in `~/Library/Application Support/OpenSkydive/`:

- `preferences.json`: connection, language, and UI preferences
- `memory.json`: personal memory
- `app-directory.json`: catalog of installed apps (refreshed on every launch)

### Project layout

```
app/                   Electron main and renderer processes
  main.js              Window, tray, IPC, app discovery
  bar.html / bar.js    Floating chat bar (bubbles, voice, feedback)
  doubao-asr.js        Doubao streaming speech recognition
  deepseek.js / gemini.js / realtime.js   Model connections and prompts
  proper-nouns.js      Proper-noun catalog, hotwords, and corrections
  memory.js            Personal memory storage and extraction
  controls/            Control tree, click guard, and action verification
test/                  Node tests (230)
scripts/               Launch, packaging checks, screenshots, and dev scripts
assets/                App icon and tray icon
docs/                  Upstream docs, translations, and demo assets
```

### Development & tests

```bash
npm test        # Unit tests
npm run check   # Prettier format check + unit tests
npm run smoke   # Electron smoke test
```

### Standing on the shoulders of giants: lineage and what I optimized

OpenSkydive is a personal fork that drew inspiration from two pioneers and fused their ideas with engineering improvements:

| Source | What it contributed | Relationship |
| --- | --- | --- |
| [OpenAI Skydive](https://openai.com/index/meet-skydive/) | The product idea and interaction model: voice + understanding the current screen + acting on the desktop directly | Concept only. **No code, models, or assets are used**, and this project is not affiliated with OpenAI |
| [saadkamal/opensky](https://github.com/saadkamal/opensky) | The open-source desktop-control foundation: Electron floating bar, accessibility permissions, control mapping, local shortcuts, multi-provider support, and packaging | Modified from its code under the MIT License; the original copyright notice is kept in `LICENSE` |

**What I specifically improved over upstream**

1. **Speech recognition pipeline (rebuilt for Chinese)**: Upstream relies on Gemini Live or local Whisper. OpenSkydive integrates **Doubao streaming speech recognition**, scans installed apps at launch to build a proper-noun catalog, automatically generates a ~100-token Volcengine hotword list, and corrects mishearings (Music → Muse, onboarding dialog, etc.). This fixes inaccurate recognition of Chinese app names and short control commands.
2. **Vision model and cost control**: Added a **DeepSeek vision model** connection (default `deepseek-flash`) as an affordable primary model. Instead of accumulating screenshots across turns like upstream, OpenSkydive keeps only the latest screenshot and the last 2 turns of history per request and disables unnecessary reasoning output. In testing, prompt tokens per turn dropped from about 4,300 to about 1,050.
3. **More reliable actions**: Added "snap to nearest small control center" in the local control guard so tiny targets like a dialog's corner × are easier to hit, plus after-action checks that the screen actually changed. Failures are no longer silent: the UI distinguishes **no effect / not found / interrupted** and offers **Retry once / Take over manually**. Also fixed opening apps by alias (such as Feishu) where a missing bundle ID made the first screenshot show the previous app.
4. **Conversation and floating-bar experience**: Replaced upstream's single-line status with WeChat-style two-way bubbles (your messages on the right in green, OSD on the left), showing only the latest 4 items. Added a drag handle with remembered position, three opacity levels, edge collapse into a mini capsule, a redesigned initial look and icons, and one-click Chinese/English switching.
5. **Personal memory**: Added long-term preference storage (up to 10 entries, 48 characters each). DeepSeek extracts them in the background after each turn, or they are saved immediately when you say "remember…". They are injected into every request's prompt, and starting a new conversation with × clears history while keeping memory.
6. **Streaming feedback and prompt tuning**: Replies and action steps stream item by item, while the model's internal reasoning (`reasoning_content`) never appears in bubbles. Added experience-based prompt rules such as "click the input field before typing" and "click × to close the onboarding dialog", and shortened waits after launch, clicks, and key presses.

In one sentence: **Skydive pointed to "operate your computer with your voice"; Opensky provided the open-source desktop-control skeleton; OpenSkydive fuses Doubao speech, DeepSeek vision, more reliable control execution, and a friendlier floating-bar conversation into a macOS assistant built for everyday Chinese use.**

### License

OpenSkydive follows the upstream Opensky MIT License; the original copyright notice is kept in `LICENSE`.

[Back to top ↑](#openskydive)
