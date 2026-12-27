# Krea 2 全套新手优化分享包 v2.4（最新双工作流 + 一键全插件自动安装器 + Krea2 图鉴 v2.4）

> 💡 **一键下载与安装**：
> - **下载完整工作流与自动安装器**：点击右上角绿色 **`<> Code → Download ZIP`**，解压后双击 **`一键检测并安装全部插件.bat`** 即可自动扫描并补齐全部配套插件！
> - **单独安装 / 升级「📖 Krea2 图鉴 v2.4」（6.1 MB）**：前往 [GitHub Releases](https://github.com/xih512750-cmd/Krea2-ComfyUI-Workflow/releases) 下载 `ComfyUI-Krea2-LoRA-Catalog-v2.4.0.zip`；
> - **配套画风复制插件「🎨 ComfyUI-RefStyleLoRA v1.7」（72 套大屏风格走廊 · 0 显存 · 多底模）**：前往作者官方独立仓 [ComfyUI-RefStyleLoRA](https://github.com/xih512750-cmd/ComfyUI-RefStyleLoRA)（双击本仓一键安装器也可自动直连官方原仓安装最新版）。

> **作者署名**：抖音 · 歳歳念知音  
> **协议边界声明**：本工作流仓库及内置图鉴继续保持 **MIT 开源**（仅供学习交流，转载请注明出处）；配套的 `ComfyUI-RefStyleLoRA` 插件自 v1.5 起采用 **PolyForm Strict 1.0.0**（个人免费使用、严禁商用与第三方二次打包分发），因此本开源工作流仓**不夹带其源码**，改由官方一键安装脚本直接从作者原仓拉取。  
> **适配配置**：8G 显存 + 32G 内存即可流畅运行（推荐 `Krea2 Turbo INT8` / `FP8`）。

---

## 🧭 新手一图看懂（上手 + 自动安装插件 + 零搬家识库）

![Krea 2 新手上手与图鉴插件自动识库流程图](./新手上手流程图_Krea2图鉴插件.png)

```mermaid
flowchart LR
    subgraph S1["一、首次安装（全自动检测补齐）"]
        A1["1. 放3个核心模型
主干/Qwen3VL/VAE"] --> A2["2. 双击「一键检测并安装全部插件.bat」
自动补齐核心6件或全套11件插件"] --> A3["3. 重启 ComfyUI + Ctrl+Shift+R
拖入 00 普通版 或 01 高清主力版"]
    end
    subgraph S2["二、三种极速出图玩法（双插件联动 v2.4）"]
        B1["📖 手动选卡：Krea2 图鉴
选画风/光影「+ 加入画布」"] --> B3["自动填入 rgthree 无限槽权重器
+ 正面提示词与画幅 → 点运行"]
        B2["🎨 画风复制 v1.7：72套大屏走廊(0 API)
或拖参考图六维识别/多图导演/成图精修"] --> B3
    end
    subgraph S3["三、一二采防偏色 & 4K 重绘"]
        C1["灰区自动 15步初采→1.5x→二采防偏色
右侧滑块对比一采 vs 二采"] --> C2["黄区默认关闭省时间
需4K壁纸大片时绿区顶部一键开启"]
    end
    S1 --> S2 --> S3
```

---

## 一、仓库目录一览（v2.4）

```text
Krea2-ComfyUI-Workflow/
├── 一键检测并安装全部插件.bat                             ← 【v2.4 新增】双击自动扫库补齐全部 11 款插件（免装 git / 可选镜像）
├── 新手上手流程图_Krea2图鉴插件.png                       ← 高清新手上手 + 自动识库全流程图（先看这张！）
├── CHANGELOG.md                                         ← 每一版完整升级列表（v1.0 → v2.4）
├── 01_工作流文件（拖进ComfyUI即用）/
│   ├── 00_Krea2_文生图_零插件纯净版(开箱即用).json        ← 【普通版】0 插件直跑 + 双插件联动就绪
│   └── 01_Krea2_高清文生图_新手优化版.json               ← 【主力版】rgthree 无限槽权重加载器（完整 cnr_id 自动识库）+ 二采防偏色 + 可选 4K 重绘
├── 02_内置图鉴插件（复制到ComfyUI的custom_nodes）/
│   └── ComfyUI-Krea2-LoRA-Catalog/                      ← 📖「Krea2 图鉴 v2.4」零搬家识库 + 顶部实时权重条（含 rgthree 兼容热修）+ 自动升级
├── 03_LoRA离线预览与中文说明包（可选）/
│   └── 3d渲染2d/                                        ← 48款LoRA同名封面图 + rgthree中文说明（不含模型本体）
├── 04_插件自动安装清单/
│   ├── install_all_plugins.py                           ← 零依赖自动检测/下载/装依赖脚本（核心 6 件 / 全套 11 件可选）
│   └── comfyui_manager_snapshot.json                    ← ComfyUI-Manager 快照清单（老手可一键 Restore）
├── Krea2_3d渲染2d_LoRA视觉参考与使用总表_歳歳念知音.pdf   ← 独立高清速查 PDF
├── 使用说明与新手上手流程.md
└── 使用说明与新手上手流程.txt
```

---

## 二、5 步极速上手流程（新手照着做就行）

### 第 1 步：准备 ComfyUI 与 3 个必装基础模型
1. 确保 ComfyUI 已更新到支持 `Krea-2` 的版本（`CLIPLoader` 类型下拉框里能选到 `krea2`，推荐 ComfyUI `0.30+`）。
2. 下载以下 **3 个核心模型**并放入对应文件夹（国内直连慢时，把链接里的 `huggingface.co` 换成 `hf-mirror.com`）：
   - **主干模型（二选一）** → `ComfyUI/models/diffusion_models/`
     - FP8 通用版：`krea2_turbo_fp8_scaled.safetensors`  
       https://huggingface.co/Comfy-Org/Krea-2/resolve/main/diffusion_models/krea2_turbo_fp8_scaled.safetensors
     - INT8 略优版：`krea2_turbo_int8_convrot.safetensors`
   - **文本编码器** → `ComfyUI/models/text_encoders/`
     - `qwen3vl_4b_fp8_scaled.safetensors`（工作流里 `CLIPLoader` 的 `type` 务必保持 **`krea2`**）  
       https://huggingface.co/Comfy-Org/Krea-2/resolve/main/text_encoders/qwen3vl_4b_fp8_scaled.safetensors
   - **VAE** → `ComfyUI/models/vae/`
     - `qwen_image_vae.safetensors`  
       https://huggingface.co/Comfy-Org/Krea-2/resolve/main/vae/qwen_image_vae.safetensors

### 第 2 步：一键自动检测并补齐全部配套插件（3 种方式任选！）
- **方式 A · 最省心（推荐小白）**：直接双击仓库根目录 **`一键检测并安装全部插件.bat`**，自动扫描你本机 `ComfyUI/custom_nodes/` 缺什么补什么：
  - 选 **`[1]` 核心 6 件套**：自动装齐 `rgthree-comfy`、`ComfyUI-KJNodes`、`ComfyUI_essentials`、`ComfyUI_UltimateSDUpscale`、`ComfyUI-Krea2-LoRA-Catalog v2.4` 以及直连官方原仓安装最新 **`ComfyUI-RefStyleLoRA v1.7+`**；
  - 选 **`[2]` 全套 11 件套**：额外自动装齐中文翻译（`DD-Translation`）、画布增强（`Custom-Scripts`）、显存监控（`Crystools`）、清显存（`Memory_Cleanup`）、8G 显存保护（`ReservedVRAM`）；
  - **无需安装 git**（自动回退 ZIP 下载解压，支持可选国内镜像加速），装完自动安装依赖！
- **方式 B · ComfyUI-Manager 自动识别**：
  - 直接把 `01_Krea2_高清文生图_新手优化版.json` 拖进画布（全部节点已补齐标准 `cnr_id` / `aux_id`），在 ComfyUI-Manager 点 **Install Missing Custom Nodes** 自动装齐 4 个画布节点插件；
  - 或把 `04_插件自动安装清单/comfyui_manager_snapshot.json` 放到 `ComfyUI/user/__manager/snapshots/` 点 **Restore** 一键还原全部 9 款开源插件。
- **方式 C · 手动复制**：
  - 把 `02_内置图鉴插件/ComfyUI-Krea2-LoRA-Catalog` 复制到 `ComfyUI/custom_nodes/`；画风复制插件前往官方原仓 [ComfyUI-RefStyleLoRA Releases](https://github.com/xih512750-cmd/ComfyUI-RefStyleLoRA/releases) 下载解压。
- 装完后 **彻底重启 ComfyUI** 并按 `Ctrl + Shift + R` 强刷网页！

### 第 3 步：选择工作流（共 2 套核心流）
- **【普通版】`00_Krea2_文生图_零插件纯净版(开箱即用).json`**：
  - **0 插件直接出图**（仅使用 ComfyUI 原生内置节点）；装了图鉴或画风复制插件后同样支持自动启用 LoRA、写提示词与同步画幅。
- **【高清版 · 主力推荐】`01_Krea2_高清文生图_新手优化版.json`**：
  - 采用 **`Power Lora Loader (rgthree)`** 无限槽权重加载器（配合 `Krea2 图鉴 v2.4` 顶部纯 HTML 实时权重管理条与启动热修，支持无限叠槽且随时滑块改值/一键删除）；
  - 蓝/绿/灰/黄四色分区清晰分工；按需开启黄区 `④ 高清重绘放大` 时只需另放一个 4× 超分模型（如 `OmniSR_X4_DIV2K.safetensors`）到 `models/upscale_models/`。

### 第 4 步：三种选 LoRA 与出图玩法
1. **📖 手动看图鉴**：点左侧 **`Krea2 图鉴`**（或节点直达按钮），零搬家自动按 `.safetensors` 指纹识别你所有 Krea 2 LoRA，点 **`+ 加入画布`** 自动挂载 + 写触发词；
2. **🏛️ 0 API 逛大屏风格走廊（`RefStyleLoRA v1.7`）**：点左侧 **`画风识别`** → 顶部 **`🏛️ 走廊`**，**72 套实战大片**纯离线选画风 + 大屏 136 双档内置角色 1:1 自由换人（还能 **⭐ 收藏你自己的本地图**），一键写入画布并支持 **↩ 撤销**；
3. **🎨 任意参考图逆向复刻（`RefStyleLoRA v1.7`）**：接入在线视觉 API（DeepSeek / Gemini，约 0.02 元/次，0 显存占用），拖入任意图六维高清拆解配 LoRA、C 站一键下载补档、成图质检自动精修、多图解耦导演台，支持 11 大底模。
- **新手黄金法则**：单次叠加 **2～4 个 LoRA** 最稳（角色 `0.80～0.90` ｜ 画风 `0.35～0.65` ｜ 光影 `0.20～0.50`）。

### 第 5 步：改分辨率与参数，一键出高清图
- **空 Latent 分辨率**：竖图 `832 × 1248` / 横图 `1248 × 832` / 方图 `1024 × 1024`（或直接在 `RefStyle` 8 比例画幅卡片里点选自动写入画布），二采自动放大 `1.5×` 直出高清大图。
- **随机种子**：默认 `-1` 每次抽卡随机，遇到满意构图点 **Fix** 锁定微调。
- **采样器（默认已设好）**：一采 `15 步 / CFG 1.0` 定构图 → 缩放 `1.5×` → 二采精修最后 3 步（`7→10`）+ `ColorMatchV2` 防偏色；需要 4K 超清再在绿区顶部一键开启黄区重绘。

---

## 三、重点避坑速记

1. **高清版画布颜色分工**：`🔵 蓝区`（首次配模型/挂 LoRA + 速查卡）→ `🟢 绿区`（日常只改这里：提示词、尺寸、种子、开关）→ `⚫ 灰区`（自动一二采 + 滑块对比）→ `🟡 黄区`（默认关闭，要 4K 壁纸级再开）。
2. **LoRA 避坑**：
   - `V1.safetensors` 实际是 **`wet`（湿润/水珠特效）**；`Shouji_Ink_KR2` 是**都市暗潮漫画墨线风**（不是国风水墨）。
   - `极光旧梦 1.1 (r128)` 与 `1.3_r16 (修复阴阳脸)` 每次**只开一个**。
   - `krea2_style_reference` 仅用于参考图工作流，普通文生图单挂无效。
3. **插件不显示 / 权重条操作**：
   - 安装或更新插件后必须**彻底重启 ComfyUI**，再按 **`Ctrl + Shift + R`** 强刷网页；
   - 若在新版 ComfyUI 前端里觉得 `rgthree` 加载器箭头不好点，直接点左侧 **`📖 Krea2 图鉴`** 顶部「🎚️ 画布已挂 LoRA 实时管理条」拖动滑块或一键删除，100% 流畅不卡死！

---

## 四、各版本升级列表（Version History）

完整更新日志见 [CHANGELOG.md](./CHANGELOG.md)：

| 版本 | 日期 | 升级亮点 |
| :--- | :--- | :--- |
| **`v2.4.0`** | 2026-12-27 | **最新双工作流升级 + 一键全插件自动安装器 + 图鉴 v2.4.0 实时同步**：同步最新 `00_普通版` 与 `01_高清版` 工作流（`01_` 切回 `Power Lora Loader (rgthree)` 无限槽加载器并补全全部节点 `cnr_id/aux_id` 让 ComfyUI-Manager 100% 自动识别，内嵌速查卡同步升级至 `RefStyleLoRA v1.7 / 72 套大屏风格走廊`）；新增根目录 **`一键检测并安装全部插件.bat`**（零依赖/免 git/可选镜像，自动检测并一键补齐核心 6 件或全套 11 件插件，严格遵循协议边界直连原仓拉取 `ComfyUI-RefStyleLoRA` 最新版）与 **`ComfyUI-Manager` 快照清单**；内置图鉴升级至 **`v2.4.0`**，新增与 `RefStyle` 跨插件实时事件同步 |
| **`v2.3.0`** | 2026-12-27 | **自动升级检测提醒**：侧栏后台静默检测 GitHub 最新 Release（6 小时缓存 + 防限流重定向回退 + 断网静默降级），有新版时自动弹出升级横幅与一键下载入口，标题栏版本号也支持随时点击手动查新 |
| **`v2.2.0`** | 2026-12-27 | **修复 LoRA 权重器“删不了/调不了数值” Bug**：新增原生 5 槽位权重器 `Krea2MultiLoraLoader`、图鉴侧栏顶部纯 HTML「🎚️ 画布已挂 LoRA 实时管理条」（滑块/手输/一键删除）以及 `Power Lora Loader (rgthree)` 启动自动热修补丁 |
| **`v2.1.0`** | 2026-12-27 | **工作流精简重构 + 图鉴深度一体化联动**：精简只保留普通零插件版 (`00_`) + 高清新手优化版 (`01_`) 两套核心工作流；画布 LoRA 加载器自动注入直达按钮；`+ 加入画布` 支持自动写词及 `00_` 跳过节点自动启用；修复 `01_` 分组跳号并将默认种子优化为 `-1` |
| **`v2.0.0`** | 2026-12-27 | **图鉴插件全库零搬家自动识库**：`.safetensors` 架构指纹精准识别本机 Krea 2 LoRA、9 大类自动粗略分类、随地读同名封面与伴生 info、1 秒改分类与 `Ctrl+V` 粘贴封面编辑、漏网手动补录；新增高清新手上手流程图 |
| **`v1.1.0`** | 2026-12-25 | **全套新手分享包成型**：首发 `ComfyUI-Krea2-LoRA-Catalog v1.0.0`（48 款精选视觉图鉴 + 原版 PDF 侧栏）、零插件纯净版工作流、离线预览说明包与总表 PDF |
| **`v1.0.0`** | 2026-12-25 | **首个公开版本**：发布 8G 显存优化版 `01_Krea2_高清文生图_新手优化版.json` 工作流与核心模型配置说明 |
