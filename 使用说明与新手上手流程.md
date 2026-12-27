# Krea 2 全套新手优化分享包（工作流 + 全库自动识库图鉴插件 v2.0 + 48 款 LoRA 视觉总表）

> 💡 **一键下载**：可前往 [GitHub Releases](https://github.com/xih512750-cmd/Krea2-ComfyUI-Workflow/releases) 下载对应版本的完整包或单插件升级包，或点击仓库右上角 **`<> Code → Download ZIP`**。

> **作者署名**：抖音 · 歳歳念知音  
> **使用声明**：仅供学习交流，转载请注明出处。  
> **适配配置**：8G 显存 + 32G 内存即可流畅运行（推荐 `Krea2 Turbo INT8` / `FP8`）。

---

## 🧭 新手一图看懂（上手 + 自动识别新 LoRA 流程图）

![Krea 2 新手上手与图鉴插件自动识库流程图](./新手上手流程图_Krea2图鉴插件.png)

```mermaid
flowchart LR
    subgraph S1["一、首次安装（只做1次）"]
        A1["1. 放3个核心模型\n主干/Qwen3VL/VAE"] --> A2["2. 复制图鉴插件到\ncustom_nodes 并重启强刷"] --> A3["3. 拖入 00 或 01 工作流\n安装 rgthree + KJNodes"]
    end
    subgraph S2["二、日常选卡出图"]
        B1["打开左侧「Krea2 图鉴」"] --> B2["点「+ 加入画布」\n建议叠 2~4 个 LoRA"] --> B3["点蓝色触发词复制\n贴入绿区并点运行"]
    end
    subgraph S3["三、后续新下 LoRA（v2.0 零搬家）"]
        C1["照常放你原本的 LoRA 库\n（不用搬家/不用改名）"] --> C2["点右上角 🔄 刷新\n指纹自动筛出 Krea 2"] --> C3["自动粗略分入 9 大类\n点标签1秒改类 / ✏️ 贴封面"]
    end
    S1 --> S2 --> S3
```

---

## 一、分享包目录一览

```text
Krea2_全套新手优化分享包_歳歳念知音/
├── 新手上手流程图_Krea2图鉴插件.png                       ← 高清新手上手 + 自动识库全流程图（先看这张！）
├── CHANGELOG.md                                         ← 每一版完整升级列表（v1.0 → v1.1 → v2.0）
├── 01_工作流文件（拖进ComfyUI即用）/
│   ├── 00_Krea2_文生图_零插件纯净版(开箱即用).json        ← 0 插件体验版
│   ├── 01_Krea2_高清文生图_新手优化版.json               ← 日常主力推荐
│   ├── 02_Krea2_PoseAtlas深度控体_新手优化版.json        ← 指定姿势 / 双人互动 / 俯仰透视
│   └── 03_Krea2_PoseAtlas骨架控体_DWPose新手优化版.json  ← 宽松古风 / 大裙摆 / 斗篷机甲
├── 02_内置图鉴插件（复制到ComfyUI的custom_nodes）/
│   └── ComfyUI-Krea2-LoRA-Catalog/                      ← ComfyUI 左侧栏「Krea2 图鉴 v2.0 + PDF + 流程图」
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

### 第 2 步：安装「Krea2 图鉴 v2.0」内置侧栏插件（强烈推荐）
1. 把本包里的 `02_内置图鉴插件/ComfyUI-Krea2-LoRA-Catalog` **整个文件夹**复制到你的 `ComfyUI/custom_nodes/` 目录下。
2. **重启 ComfyUI** 并按 `Ctrl + Shift + R` 强制刷新网页。
3. 刷新后，ComfyUI 最左侧工具栏会出现 **📖 `Krea2 图鉴`** 图标，点开即可使用：
   - **🎨 交互图鉴**：内置 48 款精选 LoRA + **全库自动识别出的本机新 Krea 2 LoRA**，按 9 大类筛选、支持 `仅已装` / `仅新增`、点图灯箱放大、点触发词一键复制；
   - **✨ 后续新下的 LoRA 怎么自动识别（v2.0 核心升级）**：
     1. **完全不用搬家、不用改名**！直接把新下载的 Krea 2 LoRA 放进你原本的 `models/loras/` 任意子目录（也支持 `extra_model_paths.yaml` 外置硬盘库）；
     2. 点图鉴右上角 **`🔄`** 刷新，插件直接读取 `.safetensors` 文件头架构指纹，**自动挑出 Krea 2 LoRA 并过滤掉 SDXL / Flux / Wan / Qwen**；
     3. 自动按原目录/文件名/伴生说明粗略分进 9 大类，并自动读取同目录同名封面图、触发词与 Rank；
     4. 粗分不准时，点卡片左上角分类下拉框 **1 秒改类**，或点 **`✏️`** 修改中文名、触发词、推荐权重，并支持 **`Ctrl+V` 直接粘贴截图**做封面（所有编辑独立保存在插件 `user_data/`，不动原文件、升级不丢失）；
     5. 极少数冷门模型若未自动命中，拉到底部点 **`🔎 手动补录`** 即可一键纳入；
   - **📄 PDF 原表**：直接在侧栏里翻阅原版 48 款 LoRA 视觉速查 PDF；
   - **🧭 新手流程**：侧栏内置高清新手流程图，随时查看不迷路。

### 第 3 步：安装工作流所需常用插件
- 只想先试跑？直接把 **`00_Krea2_文生图_零插件纯净版(开箱即用).json`** 拖进 ComfyUI，**0 插件直接出图**。
- 使用主力版 **`01_Krea2_高清文生图_新手优化版.json`**，在 ComfyUI Manager 点 **Install Missing Custom Nodes** 安装以下 2 个基础插件即可：
  1. `rgthree-comfy`（权重 LoRA 加载器、滑块对比、随机种子、总控开关）：https://github.com/rgthree/rgthree-comfy
  2. `ComfyUI-KJNodes`（`ColorMatchV2` 二采防偏色）：https://github.com/kijai/ComfyUI-KJNodes
- **按需扩展插件**（不用对应功能可不装）：
  - 开启工作流里的 `⑤ 高清重绘放大` 时安装：`ComfyUI_essentials` + `ComfyUI_UltimateSDUpscale`（另放一个 4× 超分模型如 `OmniSR_X4_DIV2K.safetensors` 到 `models/upscale_models/`）
  - 使用 `02 / 03` 控体工作流时安装：`ComfyUI-PoseAtlas`、`comfyui_controlnet_aux`、`comfyui-krea2-controlnetPlus`（仅 02）、`ComfyUI-Krea2-Ostris-Edit`（仅 03），并将对应控体 LoRA 放入 `models/loras/krea2_control/`。

### 第 4 步：导入工作流 & 选配 LoRA（新手黄金配方）
1. 把 **`01_Krea2_高清文生图_新手优化版.json`** 拖进 ComfyUI 画布，首次核对 **🔵 蓝色模型区** 的 3 个核心模型路径。
2. 点开左侧 **📖 `Krea2 图鉴`** 挑你喜欢的画风/光影/角色 LoRA，点 **`+ 加入画布`** 直接加进 `Power Lora Loader`（无 `rgthree` 时也自动兼容原生 `LoraLoader`）：
   - **新手黄金法则**：单次叠加 **2～4 个 LoRA** 最稳（**千万别超过 5 个**，容易互相打架炸图）：
     - 1 个角色 LoRA（如需）：权重 `0.80～0.90`
     - 1 个画风 / 画师 LoRA：权重 `0.35～0.65`
     - 1 个光影 / 胶片氛围 LoRA：权重 `0.20～0.50`
     - 1 个画质增强 / 工具滑块（可选）：按图鉴提示微调
3. 若所选 LoRA 有触发词，在图鉴卡片上点一下蓝色触发词标签即可复制，贴进 **🟢 绿色新手操作台** 的正面提示词框。

### 第 5 步：改分辨率与参数，一键出高清图
- **空 Latent 分辨率**：横图填 `1344 × 768`，竖图填 `768 × 1344`，批量大小 `1`（二采自动放大 1.5 倍直出 `2016 × 1152` 高清图，8G 显存初采别开太大）。
- **随机种子**：抽卡填 `-1`（每次随机），遇到满意构图锁定固定种子微调。
- **采样器（默认已设好）**：一采 `10～15 步 / CFG 1.0` 定构图 → 缩放 `1.5×` → 二采精修最后 3 步（`7→10`）+ `ColorMatchV2` 防偏色。
- **对比与出图**：点击 **运行（Run）**，二采直出清晰度已经很锐利（日常直接跳过黄色高清重绘即可）。

---

## 三、重点避坑速记

1. **画布颜色分工**：`🔵 蓝区`（首次配模型/挂 LoRA）→ `🟢 绿区`（日常只改这里：提示词、尺寸、种子、开关）→ `⚫ 灰区`（自动一二采 + 滑块对比）→ `🟡 黄区`（默认关闭，要 4K 壁纸级再开）。
2. **LoRA 避坑**：
   - `V1.safetensors` 实际是 **`wet`（湿润/水珠特效）**；`Shouji_Ink_KR2` 是**都市暗潮漫画墨线风**（不是国风水墨）。
   - `极光旧梦 1.1 (r128)` 与 `1.3_r16 (修复阴阳脸)` 每次**只开一个**。
   - `krea2_style_reference` 仅用于参考图工作流，普通文生图单挂无效。
3. **PoseAtlas 控体避坑（仅 `02 / 03` 工作流）**：
   - 双人互动或极端透视优先用 **`02_深度控体`**（PoseAtlas 里切到 `深度` 下载原图，再关掉绿区 `③ 线稿自动转深度` 开关精度最高）。
   - 宽松古风/大裙摆/斗篷优先用 **`03_骨架控体`**，且 `DWPreprocessor` 的 `bbox_detector` 必须保持 **`None`**。
4. **插件不显示 / 新增 LoRA 没刷新**：
   - 刚放入 `custom_nodes` 必须**重启 ComfyUI**，再按 **`Ctrl + Shift + R`** 强刷网页；
   - 之后新下载了任何 Krea 2 LoRA，直接放你自己的 LoRA 目录里，点图鉴搜索框右侧的 **`🔄` 按钮**即可自动识别并粗略归类，无需重启、无需搬家。

---

## 四、各版本升级列表（Version History）

完整更新日志见 [CHANGELOG.md](./CHANGELOG.md)：

| 版本 | 日期 | 升级亮点 |
| :--- | :--- | :--- |
| **`v2.0.0`** | 2026-12-27 | **图鉴插件重磅升级**：全库 `.safetensors` 架构指纹自动识别本机 Krea 2 LoRA（零搬家、自动过滤 SDXL/Flux/Wan/Qwen）、9 大类自动粗略分类、随地读同名封面与伴生 info、1 秒改分类与 `Ctrl+V` 粘贴封面编辑、漏网手动补录、兼容原生 `LoraLoader`；新增高清**新手上手流程图**与插件内置「新手流程」页签 |
| **`v1.1.0`** | 2026-12-25 | **全套新手优化包成型**：扩充至 4 套工作流（纯净版/高清文生图/深度控体/骨架控体）、首发 `ComfyUI-Krea2-LoRA-Catalog v1.0.0`（内置 48 款视觉图鉴 + 原版 PDF 侧栏）、新增 48 款离线预览说明包与独立视觉总表 PDF |
| **`v1.0.0`** | 2026-12-25 | **首个公开版本**：发布 8G 显存优化版 `01_Krea2_高清文生图_新手优化版.json` 工作流与核心模型配置说明 |
