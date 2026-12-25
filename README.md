# Krea2 高清文生图 · ComfyUI 新手优化版工作流

> **作者署名**：抖音 · 歳歳念知音  
> **使用声明**：仅供学习交流，转载请注明出处。

一套专为 **0 基础与中低显存用户** 重构优化的 **Krea 2 Turbo** 本地高清文生图工作流：
- **配置亲民**：采用 `Krea2 Turbo INT8 / FP8` 量化主干，实测 **8G 显存 + 32G 内存** 即可稳定流畅出图。
- **画布极致清爽**：按「🔵 模型与 LoRA → 🟢 新手操作台 → ⚫ 核心二采+滑块对比 → 🟡 可选高清重绘」纯从左到右单向排布，0 根回穿乱线、0 处遮挡、已剔除 GGUF/Easy-Use 等多余依赖。
- **直出即高清**：15 步初采定构图 → Latent 1.5× 放大 → 3 步二采精修 + `ColorMatchV2` 防偏色，新手可直接略过 SD 放大即得高锐度大图。

---

## 一、下载工作流

点击下方文件 → 点击右上角 **Download raw file（下载图标）** 保存到本地，直接拖入 ComfyUI 网页画布即可：

- 👉 **[`01_Krea2_高清文生图_新手优化版.json`](./01_Krea2_%E9%AB%98%E6%B8%85%E6%96%87%E7%94%9F%E5%9B%BE_%E6%96%B0%E6%89%8B%E4%BC%98%E5%8C%96%E7%89%88.json)**

---

## 二、3 步上手生图

1. **🔵 蓝色区（模型与 LoRA）**：首次打开核对 3 个基础模型；点下方 `Power Lora Loader` 的 `+Add Lora` 自由挂 LoRA（**新手建议挂 2～4 个起步**：1 个角色 `0.8–0.9` + 1 个画风/光影 `0.2–0.5`，切忌盲目叠超过 5 个）。
2. **🟢 绿色区（新手操作台）**：日常出图只需动这一块 —— 输入正面提示词、在 `空Latent图像` 设比例（横图 `1344×768` / 竖图 `768×1344`，批量大小保持 `1`）、抽卡将随机种子填 `-1`（遇到好构图锁定固定种子微调）。
3. **⚫ 灰色区 & 🟡 黄色区**：点击 **运行（Run）** 后自动完成一采 + 1.5× 二采精修，在右侧**滑块对比窗**拖动即可直观对比一采与二采清晰度；`⑤ 高清重绘放大` 默认关闭，按需在绿色区顶部开关一键启用。

---

## 三、必需模型下载清单（3 个核心文件）

> **国内加速提示**：如直连 HuggingFace 较慢，可将链接中的 `huggingface.co` 替换为国内镜像 `hf-mirror.com`。

1. **Krea2 主干模型（二选一，放入 `ComfyUI/models/diffusion_models/`）**：
   - 通用推荐 FP8：`krea2_turbo_fp8_scaled.safetensors`  
     https://huggingface.co/Comfy-Org/Krea-2/resolve/main/diffusion_models/krea2_turbo_fp8_scaled.safetensors
   - 画质略优 INT8：`krea2_turbo_int8_convrot.safetensors`
2. **文本编码器（放入 `ComfyUI/models/text_encoders/`）**：
   - `qwen3vl_4b_fp8_scaled.safetensors`（⚠️ 在 `CLIPLoader` 里 **`type` 必须选择 `krea2`**）  
     https://huggingface.co/Comfy-Org/Krea-2/resolve/main/text_encoders/qwen3vl_4b_fp8_scaled.safetensors
3. **VAE（放入 `ComfyUI/models/vae/`）**：
   - `qwen_image_vae.safetensors`  
     https://huggingface.co/Comfy-Org/Krea-2/resolve/main/vae/qwen_image_vae.safetensors

> **可选（仅开启 `⑤ 高清重绘放大` 时需要）**：
> - 将 `OmniSR_X4_DIV2K.safetensors`（或任意 4× 超分模型，如 `4x-UltraSharp`）放入 `ComfyUI/models/upscale_models/`。

---

## 四、所需 ComfyUI 插件

可在 ComfyUI Manager 中点击 **Install Missing Custom Nodes** 一键补全：

### 基础必装（2 个）
1. **`rgthree-comfy`**（多 LoRA 加载器、滑块对比、随机种子、总控开关）：https://github.com/rgthree/rgthree-comfy
2. **`ComfyUI-KJNodes`**（`ColorMatchV2` 二采防偏色对齐）：https://github.com/kijai/ComfyUI-KJNodes

### 仅开启 `⑤ 高清重绘放大` 时需要（可选）
3. **`ComfyUI_essentials`**：https://github.com/cubiq/ComfyUI_essentials
4. **`ComfyUI_UltimateSDUpscale`**：https://github.com/ssitu/ComfyUI_UltimateSDUpscale

---

## 五、环境要求

- **ComfyUI 版本**：请更新至支持 `Krea-2` 的版本（`CLIPLoader` 的 `type` 列表包含 `krea2`，推荐 ComfyUI 0.30+）。
- **硬件建议**：8 GB 及以上显存 + 32 GB 内存（显存不足时 ComfyUI 会自动卸载换页，稳妥出图）。
