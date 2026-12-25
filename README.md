# Krea 2 全套新手优化分享包（工作流 + 内置图鉴侧栏插件 + 48 款 LoRA 视觉总表）

> 💡 **一键打包下载整套分享包**：点击仓库右上角绿色 **`<> Code`** 按钮 → 选择 **`Download ZIP`** 即可一次性下载全部工作流、ComfyUI 内置图鉴侧栏插件、离线预览包与 48 款 LoRA 速查 PDF。

> **作者署名**：抖音 · 歳歳念知音  
> **使用声明**：仅供学习交流，转载请注明出处。  
> **适配配置**：8G 显存 + 32G 内存即可流畅运行（推荐 `Krea2 Turbo INT8` / `FP8`）。

---

## 一、分享包目录一览

```text
Krea2_全套新手优化分享包_歳歳念知音/
├── 01_工作流文件（拖进ComfyUI即用）/
│   ├── 00_Krea2_文生图_零插件纯净版(开箱即用).json        ← 0 插件体验版
│   ├── 01_Krea2_高清文生图_新手优化版.json               ← 日常主力推荐
│   ├── 02_Krea2_PoseAtlas深度控体_新手优化版.json        ← 指定姿势 / 双人互动 / 俯仰透视
│   └── 03_Krea2_PoseAtlas骨架控体_DWPose新手优化版.json  ← 宽松古风 / 大裙摆 / 斗篷机甲
├── 02_内置图鉴插件（复制到ComfyUI的custom_nodes）/
│   └── ComfyUI-Krea2-LoRA-Catalog/                      ← ComfyUI 左侧栏「Krea2 图鉴 + PDF原表」插件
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

### 第 2 步：安装「Krea2 图鉴」内置侧栏插件（强烈推荐）
1. 把本包里的 `02_内置图鉴插件/ComfyUI-Krea2-LoRA-Catalog` **整个文件夹**复制到你的 `ComfyUI/custom_nodes/` 目录下。
2. **重启 ComfyUI** 并按 `Ctrl + Shift + R` 强制刷新网页。
3. 刷新后，ComfyUI 最左侧工具栏会出现 **📖 `Krea2 图鉴`** 图标，点开即可使用：
   - **🎨 交互图鉴 (48)**：按 7 大类筛选、搜索画师/风格/触发词、点图灯箱放大、点触发词一键复制；
   - **✅ 自动识盘**：自动扫描你本机 `models/loras` 里已下载的 LoRA（不管放在哪个子目录）——已装显示绿色「已装」并支持 **`+ 加入画布`**；未装自动变为 **`去 C 站下载 ↗`**；
   - **📄 PDF 原表**：直接在侧栏里翻阅原版 48 款 LoRA 视觉速查 PDF，无需切窗口。

> **（可选）启用 `rgthree` / 原生模型库离线预览图**：如果你把下载好的 48 款 LoRA 按分类放在 `ComfyUI/models/loras/3d渲染2d/` 下，可把本包 `03_LoRA离线预览与中文说明包/3d渲染2d/` 合并复制进去，这样在 `rgthree` 权重加载器点 `i`、原生「模型」栏和下拉悬停预览里也能直接离线看图和中文备注。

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
2. 点开左侧 **📖 `Krea2 图鉴`** 挑你喜欢的画风/光影 LoRA，点 **`+ 加入画布`** 直接加进 `Power Lora Loader`（权重 LoRA 加载器）：
   - **新手黄金法则**：单次叠加 **2～4 个 LoRA** 最稳（**千万别超过 5 个**，容易互相打架炸图）：
     - 1 个角色 LoRA（如需）：权重 `0.80～0.90`
     - 1 个画风 / 画师 LoRA：权重 `0.35～0.65`
     - 1 个光影 / 胶片氛围 LoRA：权重 `0.20～0.50`
     - 1 个画质增强 / 工具滑块（可选）：按图鉴提示微调
3. 若所选 LoRA 有触发词，在图鉴卡片上点一下蓝色触发词标签即可复制，贴进 **🟢 绿色新手操作台** 的正面提示词框。

### 第 5 步：改分辨率与参数，一键出高清图
- **空 Latent 分辨率**：横图填 `1344 × 768`，竖图填 `768 × 1344`，批量大小 `1`（后面二采会自动放大 1.5 倍直出 `2016 × 1152` 高清图，8G 显存初采别开太大）。
- **随机种子**：抽卡填 `-1`（每次随机），遇到满意构图锁定固定种子微调。
- **采样器（默认已设好）**：一采 `10～15 步 / CFG 1.0` 定构图 → 缩放 `1.5×` → 二采精修最后 3 步（`7→10`）+ `ColorMatchV2` 防偏色。
- **对比与出图**：点击 **运行（Run）**，二采直出清晰度已经很锐利（日常直接跳过黄色高清重绘即可）；在灰色区右侧滑动对比条可直观对比一采与二采细节。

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
   - 之后新下载了 LoRA，直接点图鉴搜索框右侧的 **`🔄` 按钮**即可即时刷新「已装/未装」状态，无需重启。