# Krea 2 全套新手优化分享包 v2.3（普通纯净版 + 高清优化版 + 原生防卡死权重器 & 图鉴插件）

> 💡 **一键下载**：
> - **单独安装 / 升级图鉴插件（6 MB，推荐 · 含原生防卡死多 LoRA 权重器 + 自动升级提醒）**：前往 [GitHub Releases](https://github.com/xih512750-cmd/Krea2-ComfyUI-Workflow/releases) 下载最新 `ComfyUI-Krea2-LoRA-Catalog-v2.3.0.zip`；
> - **下载完整仓库（含 2 套工作流 + 图鉴插件 + 离线预览 + 流程图 + 48 款总表 PDF）**：点击右上角绿色 **`<> Code → Download ZIP`**。

> **作者署名**：抖音 · 歳歳念知音  
> **使用声明**：仅供学习交流，转载请注明出处。  
> **适配配置**：8G 显存 + 32G 内存即可流畅运行（推荐 `Krea2 Turbo INT8` / `FP8`）。

---

## 🧭 新手一图看懂（上手 + 自动识别新 LoRA 流程图）

![Krea 2 新手上手与图鉴插件自动识库流程图](./新手上手流程图_Krea2图鉴插件.png)

```mermaid
flowchart LR
    subgraph S1["一、首次安装（只做1次）"]
        A1["1. 放3个核心模型\n主干/Qwen3VL/VAE"] --> A2["2. 复制图鉴插件到\ncustom_nodes 并重启强刷"] --> A3["3. 拖入 00 普通版\n或 01 高清主力版工作流"]
    end
    subgraph S2["二、工作流 × 图鉴一键联动（v2.1）"]
        B1["点 LoRA 节点上的\n「📖 打开 Krea2 图鉴」"] --> B2["点「+ 加入画布」\n自动挂 LoRA + 自动写触发词"] --> B3["改提示词与尺寸\n点运行直出高清图"]
    end
    subgraph S3["三、后续新下 LoRA（零搬家自动识库）"]
        C1["照常放你原本的 LoRA 库\n（不用搬家/不用改名）"] --> C2["点右上角 🔄 刷新\n指纹自动筛出 Krea 2"] --> C3["自动粗略分入 9 大类\n点标签1秒改类 / ✏️ 贴封面"]
    end
    S1 --> S2 --> S3
```

---

## 一、分享包目录一览（精简 2 套核心工作流）

```text
Krea2_全套新手优化分享包_歳歳念知音/
├── 新手上手流程图_Krea2图鉴插件.png                       ← 高清新手上手 + 自动识库全流程图（先看这张！）
├── CHANGELOG.md                                         ← 每一版完整升级列表（v1.0 → v1.1 → v2.0 → v2.1）
├── 01_工作流文件（拖进ComfyUI即用）/
│   ├── 00_Krea2_文生图_零插件纯净版(开箱即用).json        ← 【普通版】0 插件开箱即用 + 图鉴联动就绪
│   └── 01_Krea2_高清文生图_新手优化版.json               ← 【高清版】日常主力推荐（二采对比 + 可选重绘 + 图鉴联动）
├── 02_内置图鉴插件（复制到ComfyUI的custom_nodes）/
│   └── ComfyUI-Krea2-LoRA-Catalog/                      ← ComfyUI 左侧栏「Krea2 图鉴 v2.1 + PDF + 流程图」
├── 03_LoRA离线预览与中文说明包（可选）/
│   └── 3d渲染2d/                                        ← 48款LoRA同名封面图 + rgthree中文说明（不含模型本体）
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

### 第 2 步：安装「Krea2 图鉴 v2.2」内置侧栏 & 原生权重器插件（必装）
1. 把 `02_内置图鉴插件/ComfyUI-Krea2-LoRA-Catalog` **整个文件夹**复制到你的 `ComfyUI/custom_nodes/` 目录下（或直接从 Releases 下载 `ComfyUI-Krea2-LoRA-Catalog-v2.2.0.zip` 解压进去）。
2. **重启 ComfyUI** 并按 `Ctrl + Shift + R` 强制刷新网页。
3. 刷新后即可享受工作流 × 图鉴一体化联动：
   - **原生防卡死多 LoRA 权重器（v2.2 彻底修复“删不了/调不了数值”）**：`01_高清版` 已将易受 ComfyUI Nodes 2.0 影响卡死的旧权重器替换为插件内置的 **5 槽位原生权重器 `Krea2MultiLoraLoader`**，画布上直接拖滑块/手输数值、关开关、右键删槽或点 **`🗑️ 清空全部 LoRA 槽位`** 100% 稳定；
   - **侧栏实时管理条**：打开最左侧边栏 **📖 `Krea2 图鉴`**（或点权重器上的 **`📖 打开 Krea2 图鉴选 LoRA`** 按钮），侧栏顶部自带纯 HTML **「🎚️ 画布已挂 LoRA 实时管理条」**，随时精确改数值或一键 **`🗑️ 删除`**，同时自动热修老工作流里的 `rgthree` 权重器；
   - **LoRA + 触发词双同步写入**：在图鉴里点 **`+ 加入画布`**，自动挂载进加载器并填入建议权重，同时开启顶部 `自动写词` 时自动把触发词去重追加到画布正面提示词框（在 `00_普通版` 里还会自动解除 LoRA 节点跳过状态）；
   - **✨ 后续新下载的 LoRA 怎么一并识别（零搬家全自动）**：
     1. **不用搬家、不用改名**！直接把新下载的 Krea 2 LoRA 放在你原本的 `models/loras/` 任意子目录（也支持 `extra_model_paths.yaml` 外置硬盘库）；
     2. 点图鉴右上角 **`🔄`** 刷新，插件直接读取 `.safetensors` 文件头架构指纹，**自动挑出 Krea 2 LoRA 并过滤掉 SDXL / Flux / Wan / Qwen**；
     3. 自动按原目录/文件名/伴生说明粗略分入 9 大类，并自动读取同目录同名封面图、触发词与 Rank 规格；
     4. 粗分不准时，点卡片左上角下拉框 **1 秒改类**，或点 **`✏️`** 编辑中文名/触发词/权重并支持 **`Ctrl+V` 粘贴截图**做封面（独立保存在插件 `user_data/`，不动原文件、升级不丢失）；
     5. 极少数冷门模型若未自动命中，拉到底部点 **`🔎 手动补录`** 一键纳入。

### 第 3 步：选择工作流并安装必需插件（共 2 套）
- **【普通版】`00_Krea2_文生图_零插件纯净版(开箱即用).json`**：
  - **0 插件直接出图**（仅使用 ComfyUI 原生内置节点）；若装了图鉴插件同样支持一键自动启用 LoRA 与写触发词。
- **【高清版 · 主力推荐】`01_Krea2_高清文生图_新手优化版.json`**：
  - 在 ComfyUI Manager 点 **Install Missing Custom Nodes** 安装 2 个基础插件即可：
    1. `rgthree-comfy`（权重 LoRA 加载器、滑块对比、随机种子、总控开关）：https://github.com/rgthree/rgthree-comfy
    2. `ComfyUI-KJNodes`（`ColorMatchV2` 二采防偏色）：https://github.com/kijai/ComfyUI-KJNodes
  - **按需扩展**：仅当你要开启工作流右侧的 `④ 高清重绘放大`（默认关闭）时，才需要装 `ComfyUI_essentials` + `ComfyUI_UltimateSDUpscale`（另放一个 4× 超分模型如 `OmniSR_X4_DIV2K.safetensors` 到 `models/upscale_models/`）。

### 第 4 步：选配 LoRA（新手黄金配方）
1. 点画布上 LoRA 加载器的 **`📖 打开 Krea2 图鉴选 LoRA`** 按钮，挑喜欢的画风/光影/角色 LoRA 点 **`+ 加入画布`**。
2. **新手黄金法则**：单次叠加 **2～4 个 LoRA** 最稳（**千万别超过 5 个**，容易互相打架炸图）：
   - 1 个角色 LoRA（如需）：权重 `0.80～0.90`
   - 1 个画风 / 画师 LoRA：权重 `0.35～0.65`
   - 1 个光影 / 胶片氛围 LoRA：权重 `0.20～0.50`
   - 1 个画质增强 / 工具滑块（可选）：按图鉴提示微调

### 第 5 步：改分辨率与参数，一键出高清图
- **空 Latent 分辨率**：竖图 `832 × 1248` / 横图 `1248 × 832` / 方图 `1024 × 1024`，批量大小 `1`（二采自动放大 1.5 倍直出高清大图，8G 显存初采别开太大）。
- **随机种子**：默认已设为 `-1`（每次抽卡随机），遇到满意构图在种子节点点 **Fix** 锁定微调。
- **采样器（默认已设好）**：一采 `15 步 / CFG 1.0` 定构图 → 缩放 `1.5×` → 二采精修最后 3 步（`7→10`）+ `ColorMatchV2` 防偏色；日常二采直出清晰度已经非常锐利，无需开启黄色高清重绘。

---

## 三、重点避坑速记

1. **高清版画布颜色分工**：`🔵 蓝区`（首次配模型/挂 LoRA + 图鉴速查）→ `🟢 绿区`（日常只改这里：提示词、尺寸、种子、开关）→ `⚫ 灰区`（自动一二采 + 滑块对比）→ `🟡 黄区`（默认关闭，要 4K 壁纸级再开）。
2. **LoRA 避坑**：
   - `V1.safetensors` 实际是 **`wet`（湿润/水珠特效）**；`Shouji_Ink_KR2` 是**都市暗潮漫画墨线风**（不是国风水墨）。
   - `极光旧梦 1.1 (r128)` 与 `1.3_r16 (修复阴阳脸)` 每次**只开一个**。
   - `krea2_style_reference` 仅用于参考图工作流，普通文生图单挂无效。
3. **插件不显示 / 新增 LoRA 没刷新**：
   - 刚放入 `custom_nodes` 必须**重启 ComfyUI**，再按 **`Ctrl + Shift + R`** 强刷网页；
   - 之后新下载了任何 Krea 2 LoRA，直接放你自己的 LoRA 目录里，点图鉴右上角 **`🔄` 按钮**即可自动识别并粗略归类，无需重启、无需搬家。

---

## 四、各版本升级列表（Version History）

完整更新日志见 [CHANGELOG.md](./CHANGELOG.md)：

| 版本 | 日期 | 升级亮点 |
| :--- | :--- | :--- |
| **`v2.3.0`** | 2026-12-27 | **自动升级检测提醒**：侧栏后台静默检测 GitHub 最新 Release（6 小时缓存 + 防限流重定向回退 + 断网静默降级），有新版时自动弹出升级横幅与一键下载入口，标题栏版本号也支持随时点击手动查新 |
| **`v2.2.0`** | 2026-12-27 | **彻底修复 LoRA 权重器“删不了/调不了数值” Bug**：新增 100% 原生控件 5 槽位权重器 `Krea2MultiLoraLoader`（免疫 ComfyUI Nodes 2.0 / `WidgetLegacy` 卡死）并替换进 `01_高清优化版`；图鉴侧栏顶部新增纯 HTML **「🎚️ 画布已挂 LoRA 实时管理条」**（支持滑块/手输权重 + 一键 `🗑️ 删除`）；同时为旧工作流 `Power Lora Loader (rgthree)` 自动注入热修补丁 |
| **`v2.1.0`** | 2026-12-27 | **工作流精简重构 + 图鉴深度一体化联动**：精简只保留 **普通零插件版 (`00_`) + 高清新手优化版 (`01_`)** 两套核心工作流（移除冗余控体流）；工作流内置原生「📖 Krea2 图鉴联动速查卡」；插件在画布 LoRA 加载器自动注入 **`📖 打开 Krea2 图鉴选 LoRA`** 直达按钮与画布右键入口；`+ 加入画布` 支持 **`自动写词`**（同步去重写入正面提示词）及 `00_` 跳过节点自动启用；修复 `01_` 分组跳号并将默认种子优化为 `-1` |
| **`v2.0.0`** | 2026-12-27 | **图鉴插件全库零搬家自动识库**：`.safetensors` 架构指纹精准识别本机 Krea 2 LoRA（自动过滤 SDXL/Flux/Wan/Qwen）、9 大类自动粗略分类、随地读同名封面与伴生 info、1 秒改分类与 `Ctrl+V` 粘贴封面编辑、漏网手动补录、兼容原生 `LoraLoader`；新增高清**新手上手流程图**与内置「新手流程」页签 |
| **`v1.1.0`** | 2026-12-25 | **全套新手分享包成型**：首发 `ComfyUI-Krea2-LoRA-Catalog v1.0.0`（内置 48 款精选视觉图鉴 + 原版 PDF 侧栏）、新增零插件纯净版工作流、48 款离线预览说明包与独立视觉总表 PDF |
| **`v1.0.0`** | 2026-12-25 | **首个公开版本**：发布 8G 显存优化版 `01_Krea2_高清文生图_新手优化版.json` 工作流与核心模型配置说明 |
