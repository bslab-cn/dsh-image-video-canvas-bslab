# BSLab · Multi-Engine AI Image & Video Infinite Canvas (`dsh-image-video-canvas-bslab` v2.2.0)

[![npm version](https://img.shields.io/npm/v/dsh-image-video-canvas-bslab?style=flat-square&color=e5b869&label=npm)](https://www.npmjs.com/package/dsh-image-video-canvas-bslab)
[![npm downloads](https://img.shields.io/npm/dm/dsh-image-video-canvas-bslab?style=flat-square&color=34d399&label=downloads)](https://www.npmjs.com/package/dsh-image-video-canvas-bslab)
[![GitHub stars](https://img.shields.io/github/stars/bslab-cn/dsh-image-video-canvas-bslab?style=flat-square&color=60a5fa)](https://github.com/bslab-cn/dsh-image-video-canvas-bslab)
[![License: MIT](https://img.shields.io/badge/license-MIT-8b5cf6?style=flat-square)](./LICENSE)

> **简体中文** | [English](./README.en.md) | 官网：[bslab.cn](https://bslab.cn)
>
> **v2.2.0 更新亮点**：重构为真实屏幕像素直绘渲染（最高 1000% 锐利缩放 + 一键 `1:1 原图`，彻底消除大图放大发糊）；新增可缩放高清审图批注工作台（①②③ 问题图钉 / 椭圆 / 矩形 / 箭头 / 画笔 / 荧光笔 / 文字，支持归一化落盘与 4 路闭环出口，一键将带标注高清图附件与问题清单发回主对话）；补齐左侧画布工具栏、拉框相交多选与联合拖拽、40 步全局撤销重做、审稿便签与自由文字、节点详情与一键复用提示词重抽（Remix）、图层置顶/锁定、画板缩放、节点右键菜单与右下角缩略小地图。

## 效果演示

![dsh-image-video-canvas-bslab 无限画布多引擎生图与视频实时演示](https://raw.githubusercontent.com/bslab-cn/dsh-image-video-canvas-bslab/main/docs/assets/demo.gif)

*无限画布实时操作：多通道节点串联、血缘连线与一键流转*

| 多引擎无限画布工作台 | 编号圈选局部精修与离线透明抠图 |
| :---: | :---: |
| ![多引擎无限画布工作台，支持 Nano Banana 3、GPT Image、FLUX、Veo 视频与 LocalAI](https://raw.githubusercontent.com/bslab-cn/dsh-image-video-canvas-bslab/main/docs/assets/canvas-studio.png) | ![羽化像素锁局部精修与本地 BiRefNet 离线透明抠图对比](https://raw.githubusercontent.com/bslab-cn/dsh-image-video-canvas-bslab/main/docs/assets/inpaint-cutout.png) |
| *五通道节点同屏协同、Range 206 视频流播与缩略导航* | *编号圈选改图 + 羽化像素保护 + 本地 BiRefNet 零重绘秒抠* |

---

> [!IMPORTANT]
> **开始前先选你的生图方式（按需二选一，无需全部安装）：**
> - **方式 A｜零额外软件（最快上手）**：打开画布右上角 `⚙ 通道`，填入任意 **OpenAI 兼容 API Key**（GPT Image / 豆包 Seedream / 硅基流动 FLUX / 中转站）即可直接生图。
> - **方式 B｜免费使用 Gemini / ChatGPT 网页端生图**：需**先配套安装并启动 [BrowserOS neo](https://browseros.com)**（确保 MCP 服务已开启，插件会自动适配 `9200` / `9010` 端口），并在 BrowserOS neo 内预先登录一次 Gemini 或 ChatGPT 网页账号。
> - 如需使用 **Nano Banana 3（GFlow）** 免费主力通道，可另行安装 `gflow-cli`；未安装时画布会自动引导或接力至上述通道。
>
> **DeepSeek Harness (DSH) & DSH Go 五通道多引擎无限视觉与视频画布工作台** — 原生串联 **Nano Banana 3（Google Flow）、Veo 图生视频、Gemini / ChatGPT 网页端、GPT Image / FLUX / 豆包 Seedream 与本地 LocalAI**；右侧栏点图即启，支持编号圈选局部精修、离线 BiRefNet 秒抠、自由积木转透明分层 SVG、图生视频与定格抽帧、DSH Go 手机端原生生图审稿一站闭环。
>
> **Multi-Engine AI Image & Video Infinite Canvas for DeepSeek Harness & DSH Go** — Nano Banana 3 (Google Flow), Veo image-to-video, Gemini/ChatGPT Web, GPT Image, FLUX & LocalAI auto-fallback, local BiRefNet cutout, layered SVG blocks, and pixel-locked inpainting.

---

## 核心亮点一览

| 能力模块 | 解决的痛点 | 核心能力 |
| :--- | :--- | :--- |
| **DSH Go 手机端协议 + 自由积木分层 SVG（v2.1.0）** | 手机上无法直接按草稿/消息生图或审画布；设计草图难以一键转为透明分层矢量 | 原生接入 DSH Go 插件协议 v1（草稿/消息一键生图入画布、审稿与引擎面板）；新增自由积木一键转透明分层 SVG 插槽与全套红队安全加固 |
| **五通道生图 + 四级智能接力** | 单一生图引擎限流/满额/弹人机校验就卡住 | 内置 **GFlow（Nano Banana 3） / Gemini 网页端 / ChatGPT 网页端 / OpenAI 兼容接口（GPT Image、火山豆包 Seedream、硅基流动 FLUX 及任意中转站）/ 本地 LocalAI**；主力限流或遇风控时自动带参考图无缝接力，节点角标直观标注 `⚡ 网页接力` |
| **点图即启 & 全场景入口** | 每次改图都要手动找路径、拖拽导入 | 右侧栏点开任意图片自动以画布启动居中聚焦；支持对话顶部 `🍌 画布` 按钮、聊天图片/文件树右键 **「在 Banana 画布中打开」** 以及 `/canvas` 快捷命令 |
| **编号圈选改图 + 羽化像素锁** | 局部改图老把周边文字、Logo 和背景改花 | 直接在原图上画笔涂抹、框选、拉箭头自动标出 ①②③ 编号逐条写中文指令；开启 `🔒 像素保护` 将未标注区域羽化回贴原图像素，支持一键切回原始生成版对比 |
| **离线秒抠 + 摆位光影融合** | 产品抠图被 AI 重绘改字、合成贴图发飘假白 | 本地 BiRefNet 一键 `✂️ 抠图` 出透明底 PNG（文字与 Logo 零重绘）；多图自由摆位缩放后一键 `✨ 光影融合`，精准补齐接触阴影与环境融光 |
| **图生视频 + 原地播放 + 定格抽帧** | 生完视频还要跳外部播放器、想截某帧再改图太折腾 | 单图（首帧）或双图（首尾帧）一键直出视频（`Omni 1.2 Flash` / `Veo 3.1 Lite` / `Omni Flash`，`16:9` / `9:16`，`4s/5s/8s/10s`）；画布卡片原生流畅拖动进度条（`Range 206`），暂停后一键 `📸 定格抽帧` 无损贴回画布继续精修 |
| **裁剪 / 超分 / 卷帘对比 / 套图交付** | 出完图还要开一堆软件裁比例、拼审稿图、打包发人 | 画布内 `📐 裁剪`（自由及 5 种常用比例）、`2K/4K` 超分、SVG 全类型血缘连线与任意双图卷帘滑块对比、`🗂️ 建画板` 整体拖拽、`🖼️ 审稿接触表`、`📦 导出 ZIP`、一键存回工作区与 `⊞ 整理` |
| **AI 原生画布工具集** | 对话里的助手“看不见”画布里有哪些图 | 注册 `banana_canvas_inspect` / `banana_canvas_generate` / `banana_canvas_arrange` 三件原生工具，助手可直接读取画布布局、发起生图并自动整齐排版 |

---

## 五通道与四级智能接力机制

### 支持的五类通道（可自由组合，无需全部安装）

| 通道 | 适用场景 | 门槛与配置方式 |
| :--- | :--- | :--- |
| **OpenAI 兼容接口（开箱即用）** | GPT Image、火山豆包 Seedream、硅基流动 FLUX 及任意兼容中转站（文生图 `/images/generations` & 改图 `/images/edits`） | **零额外软件**：点画布右上角 `⚙ 通道`，选内置预设或自定义接口地址填 API Key 即用（密钥以 `0600` 权限仅存本机，界面脱敏） |
| **GFlow（Nano Banana 3）** | 免费主力通道，支持原生 2K 出图、2K/4K 超分与图生视频 | 需安装 `gflow-cli` 并登录 Google 账号（见下方补丁脚本） |
| **Gemini 网页端 / ChatGPT 网页端** | 复用已登录网页账号后台直出生图并抓回原图落盘 | 需本机已打开 `BrowserOS neo`（默认本地 MCP 端口） |
| **本地 LocalAI** | 私有离线生图与无审核精修 | 需本机已启动兼容 LocalAI 生图接口 |

### ⚡ 自动智能接力（选 `⚡ 智能接力` 时自动生效）
当主力 `GFlow` 达到当日限额、触发频率限制或遇到人机校验时，画布**不会直接中断报错**，而是按以下链条自动带参考图接力完成：
1. **GFlow（Nano Banana 3）** → 限流/风控时自动切换；
2. **Gemini 网页端（BrowserOS neo）** → 网页端不可用时自动兜底；
3. **OpenAI 兼容接口**（若已配置 API Key） → 否则兜底至；
4. **本地 LocalAI**（若本机服务就绪）。

接力产出的节点会在右上角附带 `⚡ 网页接力` 标记与状态提示，全程可追溯。

---

## 功能详解 / Features

### 1. 🎬 一键图生视频 + 原地播放 + 定格抽帧回画布
- 单选 1 张图片作为首帧，或双选 2 张图片作为首尾帧，点击悬浮视频条即可直接生成 AI 视频；
- 后端 `/plugins/banana-canvas/file` 完整支持 HTTP `Range` 分片响应（`206 Partial Content`），视频节点内置原生播放器可直接拖动进度条；
- 播放暂停在任意瞬间，点击 **`📸 定格抽帧`** 即可无损截取高清 PNG 贴回画布并自动连出 `frame` 血缘线，无缝衔接下一轮改图。

### 2. ✂️ 编号圈选局部改图 + 羽化像素锁 + 离线抠图与光影融合
- **编号圈选局部改图**：在图片上画笔涂抹、框选或拉箭头，自动按顺序标出 ①②③，对应填写中文修改要求；开启 **`🔒 像素保护`** 后，未圈选区域按羽化边界回贴原图像素，严防文字和背景漂移，并可随时对比未锁像素的原始生成版；
- **离线秒抠透明底**：单图点击 **`✂️ 抠图`**，调用本地 BiRefNet 离线生成透明底 PNG，前景文字与 Logo 零重绘；
- **自由摆位光影融合**：多张素材在画布中直接拖拽缩放摆好构图后，点击 **`✨ 光影融合`** 自动补齐接触阴影、透视与环境融光。

### 3. 📐 裁剪 / 超分 / 画板 / 接触表 / 血缘对比与导出交付
- **画布内无损裁剪**：单图点击 **`📐 裁剪`**，支持 `自由 / 1:1 / 3:4 / 4:3 / 16:9 / 9:16` 裁切并连出 `crop` 血缘线；
- **原生超分与双图卷帘对比**：单图支持一键 **`2K / 4K` 超分**；任意选中两张图即可开启卷帘滑块对比细节；所有派生关系通过 SVG 血缘连线清晰串联；
- **画板与成套交付**：多选节点一键 **`🗂️ 建画板`**（双击改名、拖标题栏整体移动框内所有素材）、**`🖼️ 接触表`**（毫秒级拼出带 `01 / 02` 编号的高清审稿网格图）、**`📦 导出 ZIP`**（直接打包到下载目录并在访达显示）；单节点支持一键存回当前工作区、在访达中定位、任务中途取消；右上角 **`⊞ 整理`** 一键网格对齐全部节点。

### 4. 🧠 AI 原生画布工具集 & `/canvas` 斜杠命令
- **AI 原生工具**（宿主支持时自动注册）：
  - `banana_canvas_inspect`：读取当前会话画布的所有图片/视频节点、尺寸、标注与画板结构；
  - `banana_canvas_generate`：由对话助手直接发起生图/改图并自动贴入画布；
  - `banana_canvas_arrange`：由对话助手一键网格整理画布布局。
  > 示例：在对话里直接说“看看我现在画布上有哪些图，再补一张同风格的 16:9 封面图并帮我排整齐”，助手即可通过上述工具自动完成闭环。
- **`/canvas` 斜杠命令**：
  - `/canvas`：查看画布入口指引与全部子命令；
  - `/canvas gen <提示词>`：直接生图并自动贴入当前画布；
  - `/canvas batch [--aspects 1:1,3:4,16:9] <提示词>`：一键并发生成多比例套图并自动网格排版；
  - `/canvas list`：列出当前会话画布的全部图片/视频节点清单与路径；
  - `/canvas arrange`：一键网格整齐排布当前画布所有节点；
  - `/canvas status`：查看节点/连线/画板数、运行中任务与各通道在线/当日用量状态。

---

## 安装与上手 / Installation

### 通过 npm 安装（推荐）

```bash
dsh plugin add dsh-image-video-canvas-bslab
```

### 通过 GitHub 安装

```bash
dsh plugin add github:bslab-cn/dsh-image-video-canvas-bslab
```

安装完成后按 `Cmd + Q` 彻底重启一次 DSH 桌面端即可生效。

### 可选：打通 `gflow-cli`（Nano Banana 3 免费主力 2K/视频通道）

若希望启用免费的 Google Flow 通道（不装也可直接使用画布右上角 `⚙ 通道` 里的 OpenAI 兼容接口或网页通道）：

```bash
# 1. 安装 gflow-cli
uv tool install gflow-cli

# 2. 应用本插件自带的幂等补丁，开启 Nano Banana 3 支持
python3 ./scripts/apply-gflow-nano3-patch.py --apply
python3 ./scripts/apply-gflow-nano3-patch.py --check

# 3. 检查并登录 Google Flow 账号
gflow auth status
# 若未登录，执行：gflow auth login
```

### 卸载方式

```bash
dsh plugin remove dsh-image-video-canvas-bslab
```

执行后重启 DSH 桌面端即可干净移除。

---

## 维护脚本、常见问题与本地测试 / Scripts & Testing

```bash
# 运行全部自动化测试
npm test

# 只读检查本机 gflow-cli 的 Nano Banana 3 补丁状态
python3 ./scripts/apply-gflow-nano3-patch.py --check

# 若执行 gflow update 后提示不认识 nano3，重新安全应用补丁即可恢复
python3 ./scripts/apply-gflow-nano3-patch.py --apply
```

---

## 安全说明 / Security

- **全路由强制接入 DSH 连接准入校验**：全部后端 HTTP 接口（`/plugins/banana-canvas/health`、`/providers-config`、`/state`、`/annotations-save`、`/summary`、`/arrange`、`/upload`、`/file`、`/generate`、`/video`、`/cutout`、`/to-svg`、`/stitch-save`、`/job`、`/jobs`、`/job/cancel`、`/upscale`、`/export-zip`、`/reveal`、`/save-to-workspace`）均强制接入 DSH 宿主连接准入层（`connection.requestRejection(req)` / `connection.admit(req)`）；未认证或跨站请求直接返回 `401` / `403`；
- **严格路径白名单与密钥本机隔离**：`/file` 等文件访问路由仅放行画布安全白名单内的路径，拒绝任意磁盘读取；自定义接口 API Key 仅保存于本机 `0600` 权限配置文件中，前端接口与日志始终脱敏处理。

---

## 更新日志

### v2.2.0
- 重构无限画布为真实屏幕像素直绘，移除容器静态缩放拉伸导致的糊图问题；放宽缩放范围至 10% ~ 1000%，新增一键 `1:1 原图`、按内容比例完整展示与高清大图自适应展宽。
- 升级双击看图为可缩放平移的高清审图批注工作台（10% ~ 800% 缩放 + Retina 叠加层），支持 ①②③ 问题图钉、椭圆圈选、矩形框选、指向箭头、画笔、荧光笔与画面文字 7 大工具、选中拖拽微调、已解决状态切换与撤销重做。
- 新增 `POST /plugins/banana-canvas/annotations-save` 批注落盘接口与卡片批注角标/迷你图钉可视化，打通保存留痕、一键带标注图附件与问题清单发回主对话（同步透出至 `banana_canvas_inspect`）、羽化像素锁局部改图及复制/另存审稿图 4 路出口。
- 补齐专业白板高频能力：左侧竖向工具栏、拉框相交多选与多选联合拖拽、40 步全局撤销重做与常用快捷键、审稿便签与自由文字节点、右侧节点详情抽屉与一键复用提示词（Remix）、图层置顶/锁定、画板缩放、节点右键快捷菜单、右下角缩略小地图及窄屏防溢出悬浮条；同步适配 DSH Go 面板展示便签/文字与待改批注数。

### v2.1.6
- 修复全局粘贴与空格平移监听漏判富文本编辑态的问题，不再抢占主聊天输入框粘贴图片与空格输入。
- 对齐无 `<?xml?>` 声明的标准 SVG 与 WebM/MKV/AVI 视频导出校验，并通过临时重名消歧解决跨目录同名素材打包冲突。
- 将大体积媒体魔数校验改为定长读头，历史会话白名单改为按需即时水合与后台分批异步清扫，显著降低冷启动与内存开销。

### v2.1.5
- 将图片右键「在 Banana 画布中打开」入口接入统一右键菜单，避免独立菜单互相覆盖。
- 翻新中英文说明书，完善插件市场双语简介、检索热词与图标双写元数据。

### v2.1.4
- 保留长提示词并隔离异步排布回写，避免并发任务互相覆盖。
- 修复画布任务推送、异步回写与混装接力，补齐异步派生任务的会话隔离。
- 校验画布产物并阻止无版本覆盖，保护会话切换与并发保存冲突。

### v2.1.2
- 自动兼容 BrowserOS neo `9200` / `9010` 端口并改为零空壳 TCP 轻探测。
- 新增生成中实时阶段进度、失败诊断留痕卡（支持一键填回提示词）及配套安装引导条。

## DSH 效率全家桶联动

| 插件 | 核心定位 | 与本插件的协同方式 |
| :--- | :--- | :--- |
| **[dsh-image-video-canvas-bslab](https://github.com/bslab-cn/dsh-image-video-canvas-bslab)**（本插件） | 五通道多引擎 AI 生图与视频无限画布 | 接管 DSH 右侧栏常见图片预览与聊天/文件树图片右键入口，承接生图、圈选精修、抠图融合与图生视频闭环 |
| **[dsh-compact-preview-bslab](https://github.com/bslab-cn/dsh-compact-preview-bslab)** | 上下文压缩、HTML/3D/音视频预览与办公文档直开全家桶 | 与本插件和平分工：图片进无限画布，HTML 热重载纠错、3D 网格自检、音视频与办公文档直开及实时施工进度由其承接 |
| **[dsh-quota-gemini-bslab](https://github.com/bslab-cn/dsh-quota-gemini-bslab)** | 双环 AI 额度/用量、智能思考、免费双子星与远程控制 | 共用本机 `BrowserOS neo` 通道习惯，搭配负责日常编码推理省额度与手机端 DSH Go 远程联动 |

## License

MIT
