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

### 配置 API Key

仓库不包含任何密钥。任选一种方式：

1. 复制 `app/local-keys.example.js` 为 `app/local-keys.js`，填入 `deepseek`、`doubaoAsr`、`gemini`（后两者可选）。
2. 或使用环境变量：`DEEPSEEK_API_KEY`、`GEMINI_API_KEY`。

`app/local-keys.js` 与本地生成的 `app/app-directory.json` 已在 `.gitignore` 中忽略，提交前请确认 `git status` 不含它们。

默认连接方式在设置中可选择，当前推荐 `DeepSeek · V4.1 Flash`；豆包 ASR 用于语音输入，识别文本会先做专有名词纠错再交给模型。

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
test/                  Node 测试（232 项）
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

## 来源与许可

本项目基于 [saadkamal/opensky](https://github.com/saadkamal/opensky) 修改，遵循原项目的 MIT License；原版权声明保留在 `LICENSE` 中。上游的网站、演示和部分文档仍保留在 `docs/` 中作为参考，不代表 OpenSkydive 的当前功能。
