# 更新日志（ComfyUI-Krea2-LoRA-Catalog）

## v2.4.0（2026-12-27）—— 双插件联动实时同步（与 RefStyleLoRA v1.5.0 无缝打通）

- 新增 `krea2-catalog-stack-changed` 跨插件画布事件监听：当配合 **`ComfyUI-RefStyleLoRA v1.5.0`** 画风复制插件点击「🚀 全套一键写入」向原生防卡死 5 槽权重器 `Krea2MultiLoraLoader` 写入 LoRA 时，图鉴侧栏顶部「🎚️ 画布已挂 LoRA 实时管理条」立即实时刷新同步。
- 版本号与 `Krea2-ComfyUI-Workflow v2.4.0` 双插件整合版对齐，自动升级检测精准无误报。

## v2.3.0（2026-12-27）—— 自动检测更新提示版

- **自动识别新版本升级提示**：打开图鉴侧栏后后台静默异步检查 GitHub 最新 Release（6 小时本地缓存，零启动阻塞）；发现新版自动弹出升级横幅（含更新要点、直达插件包下载按钮与“本版暂不提醒”）。
- **手动一键查新**：标题栏版本号支持随时点击立即检查更新。
- **防限流 + 离线友好**：支持 GitHub API 匿名限流时自动回退 `/releases/latest` 重定向解析；断网或无梯子时 5 秒短超时静默降级，完全不打扰离线使用。

## v2.2.0（2026-12-27）—— 彻底修复 LoRA 权重器“删不了/调不了数值” Bug

- **新增原生控件多槽位权重器 `Krea2MultiLoraLoader`**：5 个独立标准 ComfyUI 原生槽位（开关 + 下拉 + 滑块/手输权重），附带「📖 打开 Krea2 图鉴选 LoRA」与「🗑️ 清空全部 LoRA 槽位」按钮及右键逐槽删除菜单，100% 免疫 ComfyUI Nodes 2.0 / `WidgetLegacy` 卡死问题。
- **侧栏顶部新增纯 HTML「🎚️ 画布已挂 LoRA 实时管理条」**：直接开关、滑块/手输数值与一键 `🗑️ 删除`（删后自动前移压缩槽位），兼容 `Krea2MultiLoraLoader`、`Power Lora Loader (rgthree)` 与 `LoraLoader / LoraLoaderModelOnly`。
- **老工作流 `rgthree` 自动热修补丁**：为旧工作流里的 `Power Lora Loader (rgthree)` 自动守护 `widget.width` 并补全重绘触发，同时不再向 `rgthree` 控件数组插入额外按钮，避免破坏其槽位判定。

## v2.1.0（2026-12-27）—— 工作流画布深度联动版

- **画布加载器直达按钮**：自动在 `Power Lora Loader (rgthree)`、`LoraLoader`、`LoraLoaderModelOnly` 节点底部注入 **`📖 打开 Krea2 图鉴选 LoRA`** 按钮（非序列化，不污染工作流 JSON），同步加入节点右键与画布右键菜单。
- **一键双同步（LoRA + 自动写触发词）**：顶部新增 `自动写词` 开关（默认开启），点击 `+ 加入画布` 时自动将触发词去重追加到画布正面提示词节点；触发词标签支持右键直接写入提示词。
- **普通版零插件自动启用**：当目标为被跳过（Bypass `mode=4`）的 `LoraLoaderModelOnly` 时自动解除跳过并生效；自动跳过控体类 LoRA 节点防止误覆盖。

## v2.0.0（2026-12-27）—— 全库零搬家自动识库 & 粗略分类版

### 新增功能
- **全库自动识别本机 Krea 2 LoRA（零搬家、零改名）**：直接扫描 ComfyUI 全量 LoRA 库（含 `extra_model_paths.yaml` 外置目录），无需把用户原有的 LoRA 搬进特定文件夹。
- **`.safetensors` 架构指纹精准过滤**：只读文件头 JSON（不加载权重），通过 `txtfusion`/`txtmlp` 独有层与 `6144` 维单流注意力特征精准识别 Krea 2 LoRA（兼容 Musubi-Tuner / AI-Toolkit / Fal / ModelScope），自动屏蔽 SDXL / SD1.5 / Flux / Wan / Qwen-Image / SD3，不刷屏。
- **自动粗略分入 9 大分类**：在原有 7 大类基础上新增 `01_角色与IP` 与 `09_其他Krea2` 兜底类，综合「原文件夹名 + 文件名 + 伴生 `.rgthree-info.json`/`.civitai.info`/`.info`/`.txt` + 文件头元数据」自动归类。
- **随地读取同名封面与规格信息**：自动读取任意子目录下与 LoRA 同名的 `.jpg/.png/.webp/.preview.png` 封面，自动提取 Rank（`r4/r16/r32`）、体积（MB）、Turbo 标识与训练触发词；无图卡片使用清爽占位样式，绝不裂图。
- **增量扫描缓存（`user_data/scan_cache.json`）**：按文件路径 + 修改时间 + 文件大小缓存指纹结果，日常刷新仅耗时十几毫秒。
- **1 秒改分类 & 侧栏卡片编辑**：
  - 自动识别卡片左上角支持下拉 1 秒修改分类；
  - 卡片新增 `✏️` 编辑弹窗，支持改标题/分类/触发词/推荐权重/说明/C 站链接，并支持点击上传或 **`Ctrl+V` 直接粘贴截图**作为封面；
  - 所有自定义配置独立保存于 `user_data/user_overrides.json` 与 `user_data/previews/`，**不动磁盘原文件，升级插件不丢数据**。
- **手动补录 & 隐藏管理**：底部新增「🔎 没扫到某个冷门 LoRA / 恢复已隐藏卡片」入口，可搜本机未收录 LoRA 一键强制纳入，或隐藏不需要展示的中间 Epoch 权重。
- **内置「🧭 新手流程」页签**：内置高清新手上手与自动识库流程图，支持点击全屏缩放查看。

### 优化与修复
- **内置 48 款改名容错匹配**：支持忽略空格/下划线/连字符及浏览器重复下载后缀如 `(1)`，大幅降低“明明下了却显示未装”的误判，且避免与自动识别结果重复。
- **筛选增强**：顶部新增 `仅新增(N)` 快捷筛选按钮；搜索框支持按原文件夹路径检索。
- **画布写入增强**：`+ 加入画布` 除支持 `Power Lora Loader (rgthree)` 外，新增对原生 `LoraLoader` / `LoraLoaderModelOnly` 节点的自动回退支持。
- **前端去硬编码**：分类胶囊与总数标题全部改为动态统计，空的可选分类默认自动折叠。

---

## v1.0.0（2026-12-25）—— 首个独立图鉴侧栏版

- 上线 ComfyUI 左侧边栏「Krea2 图鉴」独立扩展（零外部依赖，开箱即用）。
- 内置 48 款 Krea 2「3d渲染2d」LoRA 视觉参考卡（7 大分类 + 全部离线预览图）。
- 支持关键词搜索、灯箱放大查看、触发词一键复制、C 站直达链接。
- 支持本机 `models/loras` 安装状态检测与一键加入 `Power Lora Loader (rgthree)`。
- 内置原版 48 款 LoRA 视觉参考 PDF 侧栏查看器。
