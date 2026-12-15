# OpenSkydive

**用语音或文字控制你的桌面 | Control your desktop by voice or text.**

OpenSkydive 是一个基于 [Opensky](https://github.com/saadkamal/opensky) 二次开发的 macOS 桌面语音助手：悬浮条常驻屏幕顶部，说一句话（或直接输入），它就能看懂当前屏幕、打开/退出应用、点击控件、输入文字，并完成跨应用的多步操作。

## 功能亮点

- **悬浮对话条**：微信式双向气泡，用户消息在右、OSD 回复在左，只显示最新 4 条；支持拖动、透明度循环（100% / 86% / 72%）和贴边收起为迷你胶囊。
- **语音识别**：接入豆包流式 ASR（火山引擎），自带本机所有应用名称的专有名词目录与约 100 token 热词，支持常见误听纠正（如音乐类应用、引导弹窗）。
- **看屏执行**：默认使用 DeepSeek 视觉模型（`deepseek-flash`），截图 + 控件树联合定位；每轮只保留最新截图、只回传最近 2 轮历史，控制 token 消耗。
- **可靠点击**：本地控件守卫优先吸附最近的小控件中心（如弹窗右上角 ×），动作后验证页面是否变化；没生效时界面会直接提示并提供「重试一次 / 手动接管」。
- **应用别名**：启动时扫描 `/Applications`、`~/Applications` 等目录，支持中英文别名打开或退出应用；包含少量个人化约定（如 “Music” 听错时打开 Muse、“淘宝”误听映射为豆包）。
- **个人记忆**：`memory.json` 保存最多 10 条简短偏好，每轮自动从对话提取，也可说“记住……”直接写入；点 × 开新对话后仍保留。
- **流式反馈**：实时展示听到的话、执行步骤、回复内容和失败原因，不把模型思考过程写进气泡。

## 快速开始（macOS）

需要 Node.js 24 和 macOS（Apple Silicon 构建最完整）。

```bash
npm ci
npm start       # 开发模式启动
npm test        # 运行测试
npm run pack    # 生成 dist/mac-arm64/OpenSkydive.app
npm run dist    # 生成 dmg / zip 安装包
```

首次使用需要在「设置 → 权限」中授权辅助功能、屏幕录制和麦克风。

### 用自己的 API Key（新手指引）

OpenSkydive 不内置任何密钥，也不需要注册本项目的账号：请求直接发往你自己申请的服务商。推荐组合是 **豆包流式语音识别 + DeepSeek 视觉模型**，中文识别更准、看屏执行成本也低。

#### 第一步：语音识别，推荐豆包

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

#### 第二步：看屏幕的模型，挑便宜的就行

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

## 数据位置

运行时文件位于 `~/Library/Application Support/OpenSkydive/`：

- `preferences.json`：连接方式、语言、界面偏好
- `memory.json`：个人记忆
- `app-directory.json`：本机应用目录（每次启动刷新）

## 目录结构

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

## 开发与测试

```bash
npm test        # 单元测试
npm run check   # Prettier 格式检查 + 单元测试
npm run smoke   # Electron 冒烟测试
```

## 站在巨人的肩膀上：来源与融合优化

OpenSkydive 是一个个人二次开发项目，借鉴了两个先行者，并在它们的基础上做了融合与工程优化：

| 借鉴对象 | 借鉴了什么 | 关系说明 |
| --- | --- | --- |
| [OpenAI Skydive](https://openai.com/index/meet-skydive/) | 「语音 + 理解当前屏幕 + 直接操作桌面」的产品思路与交互范式 | 仅借鉴产品理念，**没有使用其代码、模型或素材**，也不代表与 OpenAI 有任何关联 |
| [saadkamal/opensky](https://github.com/saadkamal/opensky) | 开源桌面控制底座：Electron 悬浮条、辅助功能权限、控件映射、本地快捷指令、多模型接入与打包体系 | 本项目基于其代码修改，遵循 MIT License，原版权声明保留在 `LICENSE` 中 |

### 相对上游，我具体优化了什么

1. **语音识别链路（中文场景重做）**：上游依赖 Gemini Live 或本地 Whisper；OpenSkydive 接入**豆包流式语音识别**，并在启动时扫描本机应用生成专有名词目录，自动构造约 100 token 的火山热词，加上误听纠正（如 Music → Muse、引导弹窗等），解决中文 App 名和小按钮指令识别不准的问题。
2. **看屏模型与成本控制**：新增 **DeepSeek 视觉模型**连接（默认 `deepseek-flash`）作为便宜的主模型。相比上游把多轮截图直接累加，OpenSkydive 每轮只保留最新截图、只回传最近 2 轮历史，并关闭不必要的推理输出，实测单轮 prompt token 从约 4300 压到约 1050。
3. **动作执行可靠性**：新增本地控件守卫的「最近小控件中心吸附」，让弹窗右上角 × 这类小控件更容易点中；动作后校验页面是否真的变化。失败时不再静默，而是明确区分「没生效 / 没找到 / 被打断」，并提供**重试一次 / 手动接管**。同时修复了按别名打开应用（如飞书）后因拿不到 bundleId 导致首屏仍是旧应用的问题。
4. **对话与悬浮条体验**：将上游单行提示改为微信式双向气泡（用户右侧绿色、OSD 左侧），只保留最新 4 条；新增拖动柄并记住位置、三档透明度、贴边收起为迷你胶囊、初始视觉与图标重做、中英文一键切换。
5. **个人记忆**：新增长期偏好存储（最多 10 条、每条 48 字），每轮后台用 DeepSeek 自动提取，也可说「记住……」立即写入；每次请求实时注入提示词，点 × 开新对话会清历史但保留记忆。
6. **流式反馈与提示词优化**：回复与动作步骤逐条流式显示，模型思考过程（`reasoning_content`）不回显到气泡；补充「先点输入框再输入」「关闭引导弹窗点 ×」等经验提示词，并缩短启动、点击和按键后的等待时间。

一句话概括：**Skydive 给了「用嘴操作电脑」的方向，Opensky 给了开源桌面控制的骨架；OpenSkydive 把豆包语音、DeepSeek 视觉、更稳的控件执行和更顺手的悬浮条对话融合成一套适合中文日常使用的 macOS 助手。**

## 许可

OpenSkydive 遵循原项目 Opensky 的 MIT License；原版权声明保留在 `LICENSE` 中。
