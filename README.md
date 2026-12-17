<h1 align="center">OpenSkydive</h1>

<p align="center"><b>说句话，Mac 自己动手 | Just say it, and your Mac does it.</b></p>

<p align="center">ChatGPT Skydive 的开源平替：豆包听懂中文，DeepSeek 看懂屏幕，替你开应用、点按钮、填内容，还能记住你的习惯。<br>
An open-source ChatGPT Skydive alternative for macOS: streaming speech in, screen-aware actions out.</p>

<p align="center">
  <a href="https://github.com/Melinda-Mel/OpenSkydive/releases/latest"><img alt="Latest release" src="https://img.shields.io/github/v/release/Melinda-Mel/OpenSkydive?label=release"></a>
  <a href="LICENSE"><img alt="MIT License" src="https://img.shields.io/badge/license-MIT-blue.svg"></a>
  <img alt="macOS Apple Silicon" src="https://img.shields.io/badge/macOS-Apple%20Silicon-black.svg">
  <img alt="No subscription" src="https://img.shields.io/badge/subscription-none-brightgreen.svg">
</p>

<p align="center">
  <a href="https://github.com/Melinda-Mel/OpenSkydive/releases/latest"><b>⬇ 下载安装 · Download</b></a> ·
  <a href="#快速开始macos">快速开始 · Quick start</a> ·
  <a href="#功能亮点">功能 · Features</a> ·
  无需订阅，自备 Key 或本地模型 · BYO key or local models
</p>

<p align="center">
  <img src="docs/opensdive/hero.png" alt="OpenSkydive：悬浮对话条、豆包语音、DeepSeek 看屏" width="100%">
</p>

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

<p align="center">
  <img src="docs/opensdive/chat.png" width="430" alt="OpenSkydive 悬浮对话条实际界面：绿色用户气泡、白色 OSD 回复与动作步骤">
</p>
<p align="center"><sub>悬浮对话条实际界面：绿色气泡是你说的，白色是 OSD 回复，动作步骤居中显示，只保留最新 4 条</sub></p>

<table>
<tr>
<td width="50%" valign="top">
  <img src="docs/opensdive/feedback.png" alt="点击没生效时的提示条，带重试一次和手动接管按钮">
  <br><b>没生效，不再静默</b><br>
  明确提示「没生效 / 没找到 / 被打断」，并直接给出「重试一次」和「手动接管」。
</td>
<td width="50%" valign="top">
  <img src="docs/opensdive/memory.png" alt="个人记忆对话界面，记住偏好后开启新对话仍保留">
  <br><b>个人记忆，跨新对话保留</b><br>
  说「记住……」立即写入；点 × 开新对话后，依然记得你的偏好和习惯。
</td>
</tr>
<tr>
<td colspan="2" align="center">
  <img src="docs/opensdive/collapsed.png" width="300" alt="悬浮条贴边收起后的迷你胶囊">
  <br><b>贴边收起</b>：收成迷你胶囊，只留图标、展开箭头和麦克风，不挡屏幕；随时点开继续。
</td>
</tr>
</table>

- **快**：流式听写按句触发、模型不做隐藏思考、每轮只带一张最新截图，多步任务一步接一步不空等。
- **悬浮对话条**：微信式双向气泡，用户消息在右、OSD 回复在左，只显示最新 4 条；支持拖动、透明度循环（100% / 86% / 72%）和贴边收起为迷你胶囊。
- **语音识别**：接入豆包流式 ASR（火山引擎），自带本机所有应用名称的专有名词目录与约 100 token 热词，支持常见误听纠正（如音乐类应用、引导弹窗）。
- **看屏执行**：默认使用 DeepSeek 视觉模型（`deepseek-flash`），截图 + 控件树联合定位；每轮只保留最新截图、只回传最近 2 轮历史，控制 token 消耗。
- **可靠点击**：本地控件守卫优先吸附最近的小控件中心（如弹窗右上角 ×），动作后验证页面是否变化；没生效时界面会直接提示并提供「重试一次 / 手动接管」。
- **应用别名**：启动时扫描 `/Applications`、`~/Applications` 等目录，支持中英文别名打开或退出应用；包含少量个人化约定（如 “Music” 听错时打开 Muse、“淘宝”误听映射为豆包）。
- **个人记忆**：`memory.json` 保存最多 10 条简短偏好，每轮自动从对话提取，也可说“记住……”直接写入；点 × 开新对话后仍保留。
- **流式反馈**：实时展示听到的话、执行步骤、回复内容和失败原因，不把模型思考过程写进气泡。

### 速度：为什么比通用 CUA / Computer Use 更跟手

通用的 CUA / Computer Use 驱动每走一步大致是：截整屏 → 交给模型思考 → 模型给出像素坐标 → 点击 → 再截屏确认。多步任务要把这套循环重复很多遍，慢在两处：每一步都要重新「想」一遍，每一步都要传一整张图。OpenSkydive 把这条链路拆开，逐段砍时间：

- **流式听写，按句出手**：豆包流式识别走常驻 WebSocket，音频 200 ms 一包实时上传；你还在说，文字已经实时出现在悬浮条上；句尾停顿约 0.5 秒定句（VAD `end_window_size: 500`）并立刻交给模型，不用等固定的长静音超时。说多句时按句执行；中途改口会立刻中止上一轮，改按你最新那句做。
- **模型不「多想」**：默认 `reasoning_effort: "none"`，直接给出动作或回复，不先花几秒写隐藏推理；回复照旧逐字流式出现。
- **每轮只带一张最新截图**：动作后旧截图在发请求前会被替换成一行占位说明，历史只留最近 2 轮；同样任务实测 prompt 从约 4300 token 降到约 1050，首字更快、多步任务更快。
- **点哪里由本地控件树决定，不靠模型猜坐标**：控件守卫把点击吸附到最近的小控件中心（如弹窗右上角 ×），trusted 模式下动作后的确认从 4 次 × 130 ms 缩到 2 次 × 95 ms，也不再重扫整页做控制校验。
- **打开应用等到真正到前台**：每 70 ms 检查一次，应用一到前台再留 200 ms 给首帧就继续，不会截到旧窗口或白等。
- **少返工**：本机应用名做成热词并纠正误听，「Muse 听成 Music」这类问题第一句就改对，不用来回确认重说。

**一句话：通用方案是「说一句、等它想、看它点」；OpenSkydive 是话还在说字就在出、句尾半秒定句、模型零思考直接给步骤、点击由本地守卫落点。** 实际总耗时会随所选模型和网络变化——换更远的海外模型或打开推理都会变慢。

### 下载安装

到 [GitHub Releases](https://github.com/Melinda-Mel/OpenSkydive/releases/latest) 下载 macOS 安装包（Apple Silicon 的 `.dmg` 或 `.zip`）。安装包**不内置任何 API Key**，首次打开后在设置里填自己的 Key 即可；没有做 Apple 公证，若 macOS 提示无法验证开发者，请右键点击 OpenSkydive → **打开**（或到「系统设置 → 隐私与安全性」点「仍要打开」）。

### 快速开始（macOS）

需要 Node.js 24 和 macOS（Apple Silicon 构建最完整）。源码运行：

```bash
npm ci
npm start       # 开发模式启动
npm test        # 运行测试
npm run pack    # 生成 dist/mac-arm64/OpenSkydive.app
npm run dist    # 生成 dmg / zip 安装包
```

首次使用需要在「设置 → 权限」中授权辅助功能、屏幕录制和麦克风。

#### 用自己的 API Key（新手指引）

OpenSkydive 不内置任何密钥，也不需要注册本项目的账号：请求直接发往你自己申请的服务商。有两套现成组合：

- **中文用户推荐**：豆包流式语音识别 + DeepSeek 看屏 —— 中文 App 名识别更准，看屏成本低。
- **海外用户最省事**：只用 **Gemini Live** 一个 Google Key，语音和看屏都走 Gemini，不用注册火山引擎或豆包。

**第一步：语音识别**

**方案 A · 豆包流式语音识别（中文更准，DeepSeek 模式必配）**

1. 打开 [火山引擎豆包语音控制台](https://console.volcengine.com/speech/new/overview)，登录并完成实名认证；在「开通管理」中开通「流式语音识别 2.0（小时版）」（应用已内置资源 ID `volc.seedasr.sauc.duration`，无需填写）。
2. 打开控制台的 [API Key 页面](https://console.volcengine.com/speech/new/setting/apikeys)，创建并复制 API Key。
3. 回到 OpenSkydive「设置 → Connection（连接）」：选中 DeepSeek 或 Gemini Live 后，下方会出现「豆包语音识别密钥」，粘贴并点 **Save**（加密保存在本机钥匙串）。也可以用环境变量 `DOUBAO_ASR_API_KEY`，或复制 `app/local-keys.example.js` 为 `app/local-keys.js` 后填 `doubaoAsr`。

> 豆包对中文口语和本机应用名（如 Muse、飞书、豆包）识别明显更稳；OpenSkydive 启动时会扫描本机应用，生成专有名词热词并做误听纠错。DeepSeek 模式必须配置豆包语音 Key 才能用语音（只打字不需要）。

**方案 B · Gemini Live 自带语音（海外用户推荐，一个 Key 搞定）**

1. 打开 [Google AI Studio API Keys](https://aistudio.google.com/app/apikey)，登录 Google 账号，点 **Create API key** 并复制。
2. 在 OpenSkydive「设置 → Connection」选择「Gemini Live · Google AI Studio」，粘贴 Key 并保存。
3. 不填豆包密钥即可：语音识别和看屏都由 Gemini 处理。中文应用名识别通常不如豆包组合，但开通步骤最少。

**第二步：看屏幕的模型，按需挑便宜的**

打开应用「设置 → Connection（连接）」，模型需要支持图片输入和工具/函数调用。各家的 Key 去哪里拿、怎么开通：

| 类型                 | 推荐选择                                      | 去哪里拿 Key / 开通步骤                                                                                                                                                                                                                 |
| -------------------- | --------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 国产 · 便宜首选      | **DeepSeek · V4.1 Flash**（`deepseek-flash`） | [DeepSeek 开放平台 → API keys](https://platform.deepseek.com/api_keys)：注册登录 → 创建 API Key 并复制 → 设置选「DeepSeek · V4.1 Flash」粘贴保存（或环境变量 `DEEPSEEK_API_KEY`）。语音需配上方豆包 Key。                               |
| 海外 · 语音+看屏一体 | **Gemini Live**（Google AI Studio）           | [Google AI Studio → API Keys](https://aistudio.google.com/app/apikey)：登录 → Create API key → 设置选「Gemini Live · Google AI Studio」粘贴保存（或 `GEMINI_API_KEY`）。无需豆包 Key。                                                  |
| 海外 · 按量计费      | OpenRouter                                    | [OpenRouter → Settings → Keys](https://openrouter.ai/settings/keys)：Create Key（`sk-or-…`）→ 设置选「OpenRouter API」或「Gemini Live · OpenRouter」→ 粘贴保存（或 `OPENROUTER_API_KEY`）；账户需有余额，所选模型要支持图片和工具调用。 |
| 海外 · OpenAI        | OpenAI API · Realtime                         | [OpenAI → API keys](https://platform.openai.com/api-keys)：Create new secret key → 设置选「OpenAI API · Realtime」粘贴保存（或 `OPENAI_API_KEY`）。与 ChatGPT 订阅分开计费，语音无需豆包 Key。                                          |
| 海外 · 聚合网关      | Vercel AI Gateway                             | [Vercel Dashboard → AI Gateway](https://vercel.com/dashboard/ai-gateway)：进入 AI Gateway → API keys → Create Key → 设置选「Vercel AI Gateway」粘贴保存（或 `AI_GATEWAY_API_KEY`）。                                                    |
| 其他国产模型         | OpenAI-compatible API                         | 在模型服务商控制台创建 Key，准备 **Base URL** 和**模型 ID**（需支持图片输入 + 工具调用）；设置里选「OpenAI-compatible API」填入。                                                                                                       |
| 免费本地             | Ollama / MonstarX Studio                      | [下载 Ollama](https://ollama.com/download) → 终端执行 `ollama pull qwen3-vl:2b-instruct` → 设置选 Ollama，无需 Key（也可用 MonstarX Studio，详见上游 `docs/local.md`）。                                                                |

费用提示：语音识别和模型通常分开计费，价格以各家官网为准；截图是模型的主要开销，OpenSkydive 每轮只保留最新截图、只回传最近 2 轮对话来压成本。日常体验建议先用 DeepSeek 这类便宜的国产模型；海外用户想一个 Key 跑通、或者需要实时连续语音，优先选 Gemini Live。

`app/local-keys.js` 与本地生成的 `app/app-directory.json` 已在 `.gitignore` 中忽略，提交前请确认 `git status` 不含它们；在设置里保存的密钥会加密写进本机的 `preferences.json`，不会进入仓库。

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
test/                  Node 测试（231 项）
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

| 借鉴对象                                                  | 借鉴了什么                                                                                    | 关系说明                                                                     |
| --------------------------------------------------------- | --------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| [OpenAI Skydive](https://openai.com/index/meet-skydive/)  | 「语音 + 理解当前屏幕 + 直接操作桌面」的产品思路与交互范式                                    | 仅借鉴产品理念，**没有使用其代码、模型或素材**，也不代表与 OpenAI 有任何关联 |
| [saadkamal/opensky](https://github.com/saadkamal/opensky) | 开源桌面控制底座：Electron 悬浮条、辅助功能权限、控件映射、本地快捷指令、多模型接入与打包体系 | 本项目基于其代码修改，遵循 MIT License，原版权声明保留在 `LICENSE` 中        |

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

<p align="center">
  <img src="docs/opensdive/hero-en.png" alt="OpenSkydive: floating chat bar, Doubao speech, DeepSeek vision" width="100%">
</p>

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

<p align="center">
  <img src="docs/opensdive/chat-en.png" width="430" alt="Actual OpenSkydive floating chat UI: green user bubble, white OSD reply, and action chips">
</p>
<p align="center"><sub>Real floating-bar UI: your messages in green, OSD replies in white, action steps as centered chips, only the latest 4 items kept</sub></p>

<table>
<tr>
<td width="50%" valign="top">
  <img src="docs/opensdive/feedback-en.png" alt="Failure notice with Retry once and Take over buttons">
  <br><b>Failure feedback, never silent</b><br>
  Says whether the action had no effect, missed the target, or was interrupted — and offers <b>Retry once</b> or <b>Take over</b>.
</td>
<td width="50%" valign="top">
  <img src="docs/opensdive/memory-en.png" alt="Personal memory exchange that survives a new conversation">
  <br><b>Personal memory that survives ×</b><br>
  Say "remember…" to save a preference; starting a new conversation keeps it.
</td>
</tr>
<tr>
<td colspan="2" align="center">
  <img src="docs/opensdive/collapsed-en.png" width="300" alt="Collapsed mini capsule floating bar">
  <br><b>Edge collapse</b>: tucks into a mini capsule with just the icon, expand arrow, and mic so it stays out of the way.
</td>
</tr>
</table>

- **Fast**: streaming dictation fires sentence by sentence, the model skips hidden reasoning, and each round carries only the newest screenshot — multi-step tasks don't sit idle between clicks.
- **Floating chat bar**: WeChat-style two-way bubbles with your messages on the right and OSD replies on the left, keeping only the latest 4 items. It supports dragging, cycling opacity (100% / 86% / 72%), and collapsing into a mini capsule at the screen edge.
- **Speech recognition**: Doubao streaming ASR (Volcengine) with a proper-noun catalog scanned from locally installed apps and a ~100-token hotword list, plus fixes for common mishearings such as music-app names and the onboarding dialog.
- **Screen reading & execution**: Uses a DeepSeek vision model by default (`deepseek-flash`) with screenshots and the accessibility control tree. Each turn keeps only the latest screenshot and the last 2 turns of history to keep token usage low.
- **Reliable clicking**: The local control guard snaps to the center of the nearest small control (such as the × in a dialog corner) and verifies that the screen actually changed after an action. When nothing happens, the UI explains why and offers **Retry once / Take over manually**.
- **App aliases**: On launch it scans `/Applications`, `~/Applications`, and other folders so you can open or quit apps by Chinese or English aliases. It includes a few personal conventions (for example, "Music" heard when meaning "Muse", or "Taobao" mapped to Doubao).
- **Personal memory**: `memory.json` stores up to 10 short preferences. They are extracted from conversations after each turn, or saved immediately when you say "remember…". Memory survives starting a new conversation with ×.
- **Streaming feedback**: Shows what was heard, each action step, the reply, and failure reasons in real time without showing the model's internal reasoning in bubbles.

### Speed: why it feels faster than generic CUA / Computer Use loops

A typical CUA / Computer Use driver runs each step roughly like this: capture the full screen → let the model think → model outputs pixel coordinates → click → capture again to confirm. Multi-step tasks repeat that loop many times, and it's slow in two places: every step thinks from scratch, and every step uploads a fresh full screenshot. OpenSkydive breaks the chain apart and cuts time at each link:

- **Streaming dictation, fired sentence by sentence**: Doubao streaming ASR runs over a persistent WebSocket with audio uploaded in 200 ms packets. While you're still speaking, words already appear live in the floating bar; about 0.5 s of sentence-final silence triggers the final text (VAD `end_window_size: 500`) and it goes straight to the model — no fixed long silence timeout. Multi-sentence requests run per sentence, and if you change your mind mid-way the previous turn is aborted immediately in favor of your latest sentence.
- **The model doesn't overthink**: default `reasoning_effort: "none"` — it returns the action or reply directly instead of spending seconds on hidden reasoning; replies still stream token by token.
- **One screenshot per round**: after an action, older screenshots are replaced with a one-line placeholder before the request is sent, and history keeps only the last 2 turns. On the same task, the measured prompt dropped from about 4,300 tokens to about 1,050 — faster first token and faster multi-step runs.
- **Local control tree decides where to click, not the model guessing pixels**: the control guard snaps the click to the center of the nearest small control (like the × in a dialog corner). In trusted mode, post-action confirmation drops from 4 × 130 ms to 2 × 95 ms, and the full-page control recheck is skipped.
- **App launch waits until the app is actually frontmost**: checked every 70 ms, then just 200 ms for the first frame before continuing — no screenshot of the old window and no wasted wait.
- **Less rework**: installed app names become hotwords with mishearing fixes, so issues like "Muse heard as Music" are corrected on the first sentence instead of being re-confirmed back and forth.

**In one line: a generic loop is "speak, wait for it to think, watch it click"; OpenSkydive shows words while you're still speaking, finalizes ~0.5 s after you stop, sends the model straight to an action with zero reasoning, and lets the local guard land the click.** Real-world timing still depends on your chosen model and network — farther overseas models or enabling reasoning will slow it down.

### Download

Get the macOS installer (Apple Silicon `.dmg` or `.zip`) from [GitHub Releases](https://github.com/Melinda-Mel/OpenSkydive/releases/latest). The installer **contains no API keys** — add your own in Settings after first launch. It is not Apple-notarized, so if macOS says it can't verify the developer, right-click OpenSkydive → **Open** (or allow it under System Settings → Privacy & Security → Open Anyway).

### Quick start (macOS)

Requires Node.js 24 and macOS (Apple Silicon is the best-supported build). Run from source:

```bash
npm ci
npm start       # Launch in development mode
npm test        # Run tests
npm run pack    # Build dist/mac-arm64/OpenSkydive.app
npm run dist    # Build dmg / zip installers
```

On first launch, grant Accessibility, Screen Recording, and Microphone access in **Settings → Permissions**.

#### Use your own API keys (getting started)

OpenSkydive bundles no API keys and has no project account: requests go directly to providers you choose. There are two ready-made setups:

- **Best for Chinese apps**: Doubao streaming speech recognition + DeepSeek vision — more accurate on Chinese app names at a low screen-reading cost.
- **Easiest outside China**: **Gemini Live** with a single Google AI Studio key handles both voice and screen reading — no Volcengine/Doubao account needed.

**Step 1: Speech recognition**

**Option A · Doubao streaming ASR (best for Chinese; required for voice in DeepSeek mode)**

1. Open the [Volcengine Doubao speech console](https://console.volcengine.com/speech/new/overview), sign in and verify your identity; enable **Streaming Speech Recognition 2.0 (hourly)** under Activation Management (the app already uses resource ID `volc.seedasr.sauc.duration`).
2. Open the console's [API Key page](https://console.volcengine.com/speech/new/setting/apikeys), create a key and copy it.
3. In OpenSkydive **Settings → Connection**, select DeepSeek or Gemini Live and paste it into **Doubao speech recognition key**, then press **Save** (stored encrypted in your local keychain). You can also set `DOUBAO_ASR_API_KEY`, or copy `app/local-keys.example.js` to `app/local-keys.js` and fill in `doubaoAsr`.

> Doubao is noticeably better with spoken Chinese and local app names (Muse, Feishu, Doubao). On launch, OpenSkydive scans installed apps to build proper-noun hotwords and fix mishearings. DeepSeek voice input requires this key; typing still works without it.

**Option B · Gemini Live built-in audio (easiest for international users — one key)**

1. Open [Google AI Studio API Keys](https://aistudio.google.com/app/apikey), sign in with Google, click **Create API key** and copy it.
2. In **Settings → Connection**, choose **Gemini Live · Google AI Studio**, paste the key and save.
3. Leave the Doubao key empty: Gemini handles both speech recognition and screen reading. Chinese app-name accuracy is usually lower than the Doubao combo, but setup takes one key and one minute.

**Step 2: Pick an affordable screen-reading model**

Open **Settings → Connection**; models need image input and tool/function calling. Where to get keys and how to enable each one:

| Type                                 | Recommended                                  | Where to get the key / setup steps                                                                                                                                                                                                                                                       |
| ------------------------------------ | -------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Chinese, budget pick                 | **DeepSeek · V4.1 Flash** (`deepseek-flash`) | [DeepSeek Platform → API keys](https://platform.deepseek.com/api_keys): sign up/in → create an API key and copy it → choose **DeepSeek · V4.1 Flash** in Settings and paste (or set `DEEPSEEK_API_KEY`). Voice needs the Doubao key above.                                               |
| International, voice + screen in one | **Gemini Live** (Google AI Studio)           | [Google AI Studio → API Keys](https://aistudio.google.com/app/apikey): sign in → Create API key → choose **Gemini Live · Google AI Studio** and paste (or set `GEMINI_API_KEY`). No Doubao key required.                                                                                 |
| International, pay as you go         | OpenRouter                                   | [OpenRouter → Settings → Keys](https://openrouter.ai/settings/keys): Create Key (`sk-or-…`) → choose **OpenRouter API** or **Gemini Live · OpenRouter** in Settings and paste (or set `OPENROUTER_API_KEY`). Your account needs credit and the model must support images and tool calls. |
| International, OpenAI                | OpenAI API · Realtime                        | [OpenAI → API keys](https://platform.openai.com/api-keys): Create new secret key → choose **OpenAI API · Realtime** in Settings and paste (or set `OPENAI_API_KEY`). Billed separately from ChatGPT; voice needs no Doubao key.                                                          |
| International, gateway               | Vercel AI Gateway                            | [Vercel Dashboard → AI Gateway](https://vercel.com/dashboard/ai-gateway): open AI Gateway → API keys → Create Key → choose **Vercel AI Gateway** in Settings and paste (or set `AI_GATEWAY_API_KEY`).                                                                                    |
| Other Chinese models                 | OpenAI-compatible API                        | Create a key in your provider's console and note its **Base URL** and **model ID** (it must accept images and tool calls). In Settings choose **OpenAI-compatible API** and fill them in.                                                                                                |
| Free, local                          | Ollama / MonstarX Studio                     | [Download Ollama](https://ollama.com/download) → run `ollama pull qwen3-vl:2b-instruct` → choose Ollama in Settings; no key needed (MonstarX Studio also works; see upstream `docs/local.md`).                                                                                           |

Cost tips: speech recognition and model usage are usually billed separately; check each provider's pricing. Screenshots are the main model cost, so OpenSkydive keeps only the latest screenshot and the last 2 turns of history per turn. Start with an affordable Chinese model such as DeepSeek for Chinese use; for international users who want one key to cover voice and screen — or continuous real-time voice — start with Gemini Live.

`app/local-keys.js` and the locally generated `app/app-directory.json` are ignored by `.gitignore`; keys saved in Settings are encrypted in your local `preferences.json` and never enter the repo.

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
test/                  Node tests (231)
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

| Source                                                    | What it contributed                                                                                                                                                   | Relationship                                                                                          |
| --------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| [OpenAI Skydive](https://openai.com/index/meet-skydive/)  | The product idea and interaction model: voice + understanding the current screen + acting on the desktop directly                                                     | Concept only. **No code, models, or assets are used**, and this project is not affiliated with OpenAI |
| [saadkamal/opensky](https://github.com/saadkamal/opensky) | The open-source desktop-control foundation: Electron floating bar, accessibility permissions, control mapping, local shortcuts, multi-provider support, and packaging | Modified from its code under the MIT License; the original copyright notice is kept in `LICENSE`      |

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
