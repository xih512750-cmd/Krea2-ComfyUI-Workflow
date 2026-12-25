import { app } from "../../scripts/app.js";

const STYLE_ID = "krea2-lora-catalog-styles";
const LIGHTBOX_ID = "krea2-lora-lightbox";
const TOAST_ID = "krea2-lora-toast";

const CATEGORY_SHORT = {
  "02_画师风格": "02 画师",
  "03_二次元与平涂线稿": "03 平涂",
  "04_2.5D与半写实": "04 2.5D",
  "05_艺术与特色画风": "05 艺术",
  "06_光影氛围与胶片": "06 光影",
  "07_增强与材质特效": "07 增强",
  "08_功能与工具": "08 工具",
};

let cachedCatalog = null;

function ensureStyles() {
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = `
    .k2c-root {
      display: flex;
      flex-direction: column;
      width: 100%;
      min-height: 100%;
      box-sizing: border-box;
      color: var(--fg-color, #e6e8ef);
      background: var(--comfy-menu-bg, #181a20);
      font-family: "Microsoft YaHei", system-ui, -apple-system, sans-serif;
      font-size: 13px;
    }
    .k2c-header {
      position: sticky;
      top: 0;
      z-index: 20;
      background: var(--comfy-menu-bg, #181a20);
      padding: 10px 12px 8px;
      border-bottom: 1px solid var(--border-color, rgba(255,255,255,0.1));
      flex-shrink: 0;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .k2c-title-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }
    .k2c-title {
      font-size: 14px;
      font-weight: 700;
      letter-spacing: 0.2px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .k2c-sub {
      font-size: 11px;
      opacity: 0.65;
      white-space: nowrap;
    }
    .k2c-tabs {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 6px;
      background: rgba(0, 0, 0, 0.28);
      padding: 3px;
      border-radius: 8px;
    }
    .k2c-tab-btn {
      border: none;
      border-radius: 6px;
      padding: 6px 8px;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
      color: var(--fg-color, #d0d4df);
      background: transparent;
      transition: all 0.15s ease;
    }
    .k2c-tab-btn.active {
      background: #2f6df6;
      color: #ffffff;
      box-shadow: 0 2px 6px rgba(47, 109, 246, 0.35);
    }
    .k2c-search {
      width: 100%;
      box-sizing: border-box;
      padding: 7px 10px;
      border-radius: 7px;
      border: 1px solid var(--border-color, rgba(255,255,255,0.14));
      background: rgba(0, 0, 0, 0.32);
      color: var(--fg-color, #f1f3f8);
      font-size: 12px;
      outline: none;
    }
    .k2c-search:focus {
      border-color: #4f87ff;
    }
    .k2c-pills {
      display: flex;
      flex-wrap: wrap;
      gap: 5px;
    }
    .k2c-pill {
      border: 1px solid var(--border-color, rgba(255,255,255,0.12));
      background: rgba(255,255,255,0.04);
      color: var(--fg-color, #cbd2e1);
      border-radius: 999px;
      padding: 3px 9px;
      font-size: 11px;
      cursor: pointer;
      transition: all 0.12s ease;
    }
    .k2c-pill:hover {
      background: rgba(255,255,255,0.1);
    }
    .k2c-pill.active {
      background: #2f6df6;
      border-color: #2f6df6;
      color: #fff;
      font-weight: 600;
    }
    .k2c-body {
      flex: 1 1 auto;
      padding: 10px 12px 24px;
      min-height: 0;
    }
    .k2c-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
      gap: 10px;
    }
    .k2c-card {
      display: flex;
      flex-direction: column;
      border-radius: 10px;
      overflow: hidden;
      background: rgba(255, 255, 255, 0.04);
      border: 1px solid var(--border-color, rgba(255,255,255,0.1));
      transition: border-color 0.15s ease, transform 0.15s ease;
    }
    .k2c-card:hover {
      border-color: rgba(79, 135, 255, 0.65);
    }
    .k2c-media {
      position: relative;
      width: 100%;
      aspect-ratio: 4 / 3;
      background: #101218;
      overflow: hidden;
      cursor: zoom-in;
    }
    .k2c-media img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
      transition: transform 0.25s ease;
    }
    .k2c-media:hover img {
      transform: scale(1.03);
    }
    .k2c-badges {
      position: absolute;
      top: 6px;
      left: 6px;
      right: 6px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      pointer-events: none;
    }
    .k2c-badge {
      padding: 2px 7px;
      border-radius: 999px;
      font-size: 11px;
      font-weight: 700;
      background: rgba(12, 14, 20, 0.8);
      color: #fff;
      backdrop-filter: blur(4px);
    }
    .k2c-badge-turbo {
      background: rgba(245, 158, 11, 0.92);
      color: #111;
    }
    .k2c-badge-ok {
      background: rgba(16, 185, 129, 0.9);
      color: #062117;
    }
    .k2c-badge-miss {
      background: rgba(100, 116, 139, 0.85);
      color: #f1f5f9;
    }
    .k2c-search-row {
      display: flex;
      gap: 6px;
      align-items: center;
    }
    .k2c-mini-btn {
      flex: 0 0 auto;
      border: 1px solid var(--border-color, rgba(255,255,255,0.14));
      background: rgba(255,255,255,0.06);
      color: var(--fg-color, #dce2ee);
      border-radius: 7px;
      padding: 6px 8px;
      font-size: 11px;
      font-weight: 600;
      cursor: pointer;
      white-space: nowrap;
    }
    .k2c-mini-btn:hover {
      background: rgba(255,255,255,0.14);
    }
    .k2c-mini-btn.active {
      background: rgba(16, 185, 129, 0.22);
      border-color: rgba(16, 185, 129, 0.7);
      color: #6ee7b7;
    }
    .k2c-info {
      padding: 9px 10px 10px;
      display: flex;
      flex-direction: column;
      gap: 6px;
      flex: 1 1 auto;
    }
    .k2c-card-title {
      font-size: 13px;
      font-weight: 700;
      line-height: 1.35;
      color: var(--fg-color, #f4f6fb);
    }
    .k2c-meta {
      font-size: 11px;
      opacity: 0.72;
      font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
      word-break: break-all;
    }
    .k2c-desc {
      font-size: 12px;
      line-height: 1.48;
      opacity: 0.9;
    }
    .k2c-tip {
      font-size: 11px;
      line-height: 1.4;
      color: #ffd57e;
      background: rgba(245, 158, 11, 0.1);
      border: 1px solid rgba(245, 158, 11, 0.22);
      border-radius: 6px;
      padding: 5px 7px;
    }
    .k2c-triggers {
      display: flex;
      flex-wrap: wrap;
      gap: 4px;
    }
    .k2c-chip {
      border: 1px solid rgba(99, 179, 237, 0.45);
      background: rgba(59, 130, 246, 0.14);
      color: #a9d1ff;
      border-radius: 5px;
      padding: 2px 7px;
      font-size: 11px;
      font-family: ui-monospace, Consolas, monospace;
      cursor: pointer;
    }
    .k2c-chip:hover {
      background: rgba(59, 130, 246, 0.3);
      color: #fff;
    }
    .k2c-actions {
      display: flex;
      gap: 6px;
      margin-top: auto;
      padding-top: 4px;
    }
    .k2c-btn {
      flex: 1 1 auto;
      border: 1px solid var(--border-color, rgba(255,255,255,0.14));
      background: rgba(255,255,255,0.06);
      color: var(--fg-color, #eef1f7);
      border-radius: 6px;
      padding: 5px 6px;
      font-size: 11px;
      font-weight: 600;
      cursor: pointer;
      text-align: center;
      text-decoration: none;
      white-space: nowrap;
    }
    .k2c-btn:hover {
      background: rgba(255,255,255,0.14);
    }
    .k2c-btn-primary {
      background: #2f6df6;
      border-color: #2f6df6;
      color: #fff;
    }
    .k2c-btn-primary:hover {
      background: #417cff;
    }
    .k2c-pitfalls {
      margin-top: 12px;
      padding: 10px;
      border-radius: 8px;
      background: rgba(239, 68, 68, 0.1);
      border: 1px solid rgba(239, 68, 68, 0.28);
      font-size: 11.5px;
      line-height: 1.55;
    }
    .k2c-pitfalls b {
      color: #fca5a5;
    }
    .k2c-pdf-wrap {
      display: flex;
      flex-direction: column;
      width: 100%;
      height: calc(100vh - 120px);
      min-height: 520px;
    }
    .k2c-pdf-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 8px 12px;
      border-bottom: 1px solid var(--border-color, rgba(255,255,255,0.1));
      font-size: 12px;
      flex-shrink: 0;
    }
    .k2c-pdf-frame {
      flex: 1 1 auto;
      width: 100%;
      min-height: 460px;
      border: none;
      background: #262933;
    }
    .k2c-lightbox {
      position: fixed;
      inset: 0;
      z-index: 999999;
      background: rgba(8, 10, 16, 0.86);
      backdrop-filter: blur(6px);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 24px;
      box-sizing: border-box;
    }
    .k2c-lb-card {
      max-width: 960px;
      max-height: 92vh;
      width: 100%;
      background: #1b1e27;
      border: 1px solid rgba(255,255,255,0.16);
      border-radius: 14px;
      overflow: hidden;
      display: grid;
      grid-template-columns: minmax(280px, 1.2fr) minmax(260px, 1fr);
      box-shadow: 0 20px 60px rgba(0,0,0,0.65);
    }
    @media (max-width: 720px) {
      .k2c-lb-card {
        grid-template-columns: 1fr;
        overflow-y: auto;
      }
    }
    .k2c-lb-imgbox {
      background: #0e1015;
      display: flex;
      align-items: center;
      justify-content: center;
      max-height: 85vh;
    }
    .k2c-lb-imgbox img {
      max-width: 100%;
      max-height: 85vh;
      object-fit: contain;
      display: block;
    }
    .k2c-lb-side {
      padding: 18px;
      display: flex;
      flex-direction: column;
      gap: 10px;
      overflow-y: auto;
      color: #eef1f7;
    }
    .k2c-toast {
      position: fixed;
      bottom: 24px;
      left: 50%;
      transform: translateX(-50%);
      z-index: 1000000;
      background: rgba(20, 26, 38, 0.96);
      color: #fff;
      border: 1px solid rgba(96, 165, 250, 0.55);
      padding: 8px 16px;
      border-radius: 999px;
      font-size: 12.5px;
      font-weight: 600;
      box-shadow: 0 8px 28px rgba(0, 0, 0, 0.5);
      pointer-events: none;
      transition: opacity 0.2s ease;
    }
  `;
  document.head.appendChild(style);
}

let toastTimer = null;
function showToast(message) {
  let el = document.getElementById(TOAST_ID);
  if (!el) {
    el = document.createElement("div");
    el.id = TOAST_ID;
    el.className = "k2c-toast";
    document.body.appendChild(el);
  }
  el.textContent = message;
  el.style.opacity = "1";
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.style.opacity = "0";
  }, 2400);
}

async function copyText(text, label) {
  try {
    await navigator.clipboard.writeText(text);
    showToast(`已复制${label}：${text}`);
  } catch {
    const ta = document.createElement("textarea");
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    ta.remove();
    showToast(`已复制${label}：${text}`);
  }
}

function addLoraToCanvas(entry) {
  const loraPath = entry.local_rel_path || entry.rel_path;
  const nodes = app?.graph?._nodes || [];
  // Prefer a selected Power Lora Loader (rgthree), otherwise pick the first one in graph
  const powerNodes = nodes.filter(
    (n) =>
      n?.comfyClass === "Power Lora Loader (rgthree)" ||
      n?.type === "Power Lora Loader (rgthree)"
  );
  const target =
    powerNodes.find((n) => app?.canvas?.selected_nodes?.[n.id]) || powerNodes[0];

  if (target && typeof target.addNewLoraWidget === "function") {
    const existing = (target.widgets || []).find(
      (w) => w?.name?.startsWith("lora_") && w?.value?.lora === loraPath
    );
    if (existing) {
      existing.value.on = true;
      target.setDirtyCanvas?.(true, true);
      showToast(`已在「权重Lora加载器」中开启：#${String(entry.index).padStart(2, "0")} ${entry.title}`);
      return;
    }
    const widget = target.addNewLoraWidget(loraPath);
    if (widget && widget.value) {
      widget.value.on = true;
      widget.value.strength = entry.strength_default ?? 0.6;
      if (widget.value.strengthTwo != null) {
        widget.value.strengthTwo = widget.value.strength;
      }
    }
    if (typeof target.computeSize === "function" && Array.isArray(target.size)) {
      const computed = target.computeSize();
      target.size[1] = Math.max(target.size[1], computed[1]);
    }
    target.setDirtyCanvas?.(true, true);
    app.graph?.setDirtyCanvas?.(true, true);
    showToast(`已加入「权重Lora加载器」（默认权重 ${entry.strength_default ?? 0.6}）`);
    return;
  }

  // Fallback: copy relative path if canvas has no Power Lora Loader
  copyText(loraPath, "LoRA 路径（画布未找到权重Lora加载器）");
}

function openLightbox(entry) {
  const old = document.getElementById(LIGHTBOX_ID);
  if (old) old.remove();

  const overlay = document.createElement("div");
  overlay.id = LIGHTBOX_ID;
  overlay.className = "k2c-lightbox";
  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) overlay.remove();
  });

  const imgUrl = `/krea2_catalog/img/${encodeURIComponent(entry.preview_image)}`;
  const card = document.createElement("div");
  card.className = "k2c-lb-card";

  const imgBox = document.createElement("div");
  imgBox.className = "k2c-lb-imgbox";
  const img = document.createElement("img");
  img.src = imgUrl;
  img.alt = entry.title;
  imgBox.appendChild(img);

  const side = document.createElement("div");
  side.className = "k2c-lb-side";

  const topRow = document.createElement("div");
  topRow.style.cssText = "display:flex;justify-content:space-between;align-items:flex-start;gap:8px;";
  const titleEl = document.createElement("div");
  titleEl.style.cssText = "font-size:16px;font-weight:700;line-height:1.35;";
  titleEl.textContent = `#${String(entry.index).padStart(2, "0")} ${entry.title}`;
  const closeBtn = document.createElement("button");
  closeBtn.className = "k2c-btn";
  closeBtn.style.cssText = "flex:0 0 auto;padding:4px 10px;";
  closeBtn.textContent = "✕ 关闭";
  closeBtn.onclick = () => overlay.remove();
  topRow.append(titleEl, closeBtn);

  const metaEl = document.createElement("div");
  metaEl.className = "k2c-meta";
  metaEl.textContent = `${entry.category}  |  ${entry.spec}  |  建议权重 ${entry.strength_min}～${entry.strength_max}\n${entry.filename}`;
  metaEl.style.whiteSpace = "pre-line";

  const descEl = document.createElement("div");
  descEl.className = "k2c-desc";
  descEl.textContent = entry.description;

  const tipEl = document.createElement("div");
  tipEl.className = "k2c-tip";
  tipEl.textContent = `触发词 / 提示：${entry.tip}`;

  const trigWrap = document.createElement("div");
  trigWrap.className = "k2c-triggers";
  for (const tw of entry.trigger_words || []) {
    const chip = document.createElement("button");
    chip.className = "k2c-chip";
    chip.textContent = tw;
    chip.title = "点击复制触发词";
    chip.onclick = () => copyText(tw, "触发词");
    trigWrap.appendChild(chip);
  }

  const actions = document.createElement("div");
  actions.className = "k2c-actions";
  if (entry.installed !== false) {
    const addBtn = document.createElement("button");
    addBtn.className = "k2c-btn k2c-btn-primary";
    addBtn.textContent = "+ 加入权重Lora加载器";
    addBtn.onclick = () => addLoraToCanvas(entry);
    actions.appendChild(addBtn);
  } else {
    const dlBtn = document.createElement("a");
    dlBtn.className = "k2c-btn k2c-btn-primary";
    dlBtn.href = entry.civitai_url;
    dlBtn.target = "_blank";
    dlBtn.rel = "noopener noreferrer";
    dlBtn.textContent = "本地未下载 · 去 C 站下载 ↗";
    actions.appendChild(dlBtn);
  }

  const cpNameBtn = document.createElement("button");
  cpNameBtn.className = "k2c-btn";
  cpNameBtn.textContent = "复制文件名";
  cpNameBtn.onclick = () => copyText(entry.filename, "文件名");

  const cLink = document.createElement("a");
  cLink.className = "k2c-btn";
  cLink.href = entry.civitai_url;
  cLink.target = "_blank";
  cLink.rel = "noopener noreferrer";
  cLink.textContent = "C站原页 ↗";

  actions.append(cpNameBtn, cLink);
  side.append(topRow, metaEl, descEl, tipEl, trigWrap, actions);
  card.append(imgBox, side);
  overlay.appendChild(card);
  document.body.appendChild(overlay);
}

async function fetchCatalog(force = false) {
  if (cachedCatalog && !force) return cachedCatalog;
  const res = await fetch(`/krea2_catalog/data?t=${Date.now()}`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  cachedCatalog = await res.json();
  return cachedCatalog;
}

function renderCatalogPanel(el) {
  ensureStyles();
  el.innerHTML = "";
  // Ensure the sidebar tab host itself scrolls cleanly across all ComfyUI frontend versions
  el.style.height = "100%";
  el.style.maxHeight = "100vh";
  el.style.overflowY = "auto";
  el.style.overflowX = "hidden";
  el.style.boxSizing = "border-box";
  if (el.parentNode && el.parentNode.style) {
    if (el.parentNode.style.overflowY === "clip") {
      el.parentNode.style.overflowY = "auto";
    }
  }

  const root = document.createElement("div");
  root.className = "k2c-root";
  // Prevent canvas zoom from hijacking mouse-wheel scrolling inside the catalog
  root.addEventListener("wheel", (e) => e.stopPropagation(), { passive: true });

  let activeTab = "cards"; // "cards" | "pdf"
  let activeCat = "ALL";
  let onlyInstalled = false;
  let query = "";
  let currentData = null;

  const header = document.createElement("div");
  header.className = "k2c-header";

  const titleRow = document.createElement("div");
  titleRow.className = "k2c-title-row";
  const titleEl = document.createElement("div");
  titleEl.className = "k2c-title";
  titleEl.textContent = "Krea2「3d渲染2d」LoRA 图鉴";
  const subEl = document.createElement("div");
  subEl.className = "k2c-sub";
  subEl.textContent = "48款 · 歳歳念知音";
  titleRow.append(titleEl, subEl);

  const tabs = document.createElement("div");
  tabs.className = "k2c-tabs";
  const btnCards = document.createElement("button");
  btnCards.className = "k2c-tab-btn active";
  btnCards.textContent = "🎨 交互图鉴 (48)";
  const btnPdf = document.createElement("button");
  btnPdf.className = "k2c-tab-btn";
  btnPdf.textContent = "📄 PDF 原表";
  tabs.append(btnCards, btnPdf);

  const controlsBox = document.createElement("div");
  controlsBox.style.cssText = "display:flex;flex-direction:column;gap:7px;";

  const searchRow = document.createElement("div");
  searchRow.className = "k2c-search-row";

  const searchInput = document.createElement("input");
  searchInput.type = "search";
  searchInput.className = "k2c-search";
  searchInput.placeholder = "搜索画师 / 风格 / 触发词 / 文件名...";

  const installedToggle = document.createElement("button");
  installedToggle.className = "k2c-mini-btn";
  installedToggle.textContent = "仅已装";
  installedToggle.title = "仅显示本机已下载的 LoRA";

  const refreshBtn = document.createElement("button");
  refreshBtn.className = "k2c-mini-btn";
  refreshBtn.textContent = "🔄";
  refreshBtn.title = "重新扫描本机已安装的 LoRA";

  searchRow.append(searchInput, installedToggle, refreshBtn);

  const pillsBox = document.createElement("div");
  pillsBox.className = "k2c-pills";

  controlsBox.append(searchRow, pillsBox);
  header.append(titleRow, tabs, controlsBox);

  const body = document.createElement("div");
  body.className = "k2c-body";

  const pdfWrap = document.createElement("div");
  pdfWrap.className = "k2c-pdf-wrap";
  pdfWrap.style.display = "none";

  const pdfBar = document.createElement("div");
  pdfBar.className = "k2c-pdf-bar";
  const pdfLabel = document.createElement("span");
  pdfLabel.textContent = "内置 PDF 原表（可直接缩放翻页）";
  const pdfOpenBtn = document.createElement("a");
  pdfOpenBtn.className = "k2c-btn k2c-btn-primary";
  pdfOpenBtn.style.cssText = "flex:0 0 auto;padding:4px 10px;";
  pdfOpenBtn.href = "/krea2_catalog/pdf";
  pdfOpenBtn.target = "_blank";
  pdfOpenBtn.rel = "noopener noreferrer";
  pdfOpenBtn.textContent = "新窗口全屏打开 ↗";
  pdfBar.append(pdfLabel, pdfOpenBtn);

  const pdfFrame = document.createElement("iframe");
  pdfFrame.className = "k2c-pdf-frame";
  pdfFrame.title = "Krea2 LoRA PDF 参考总表";
  let pdfLoaded = false;

  pdfWrap.append(pdfBar, pdfFrame);
  root.append(header, body, pdfWrap);
  el.appendChild(root);

  function setTab(nextTab) {
    activeTab = nextTab;
    btnCards.classList.toggle("active", nextTab === "cards");
    btnPdf.classList.toggle("active", nextTab === "pdf");
    controlsBox.style.display = nextTab === "cards" ? "flex" : "none";
    body.style.display = nextTab === "cards" ? "block" : "none";
    pdfWrap.style.display = nextTab === "pdf" ? "flex" : "none";
    if (nextTab === "pdf" && !pdfLoaded) {
      pdfFrame.src = "/krea2_catalog/pdf#view=FitH";
      pdfLoaded = true;
    }
  }

  btnCards.onclick = () => setTab("cards");
  btnPdf.onclick = () => setTab("pdf");

  function renderCards(data) {
    const q = query.trim().toLowerCase();
    const list = (data.entries || []).filter((e) => {
      if (activeCat !== "ALL" && e.category !== activeCat) return false;
      if (onlyInstalled && e.installed === false) return false;
      if (!q) return true;
      const hay = [
        `#${String(e.index).padStart(2, "0")}`,
        e.title,
        e.description,
        e.tip,
        e.filename,
        e.spec,
        e.category,
        ...(e.trigger_words || []),
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });

    body.innerHTML = "";
    const instCnt = data.installed_count ?? data.total;
    const countBar = document.createElement("div");
    countBar.style.cssText =
      "font-size:11px;opacity:0.68;margin-bottom:8px;display:flex;justify-content:space-between;gap:6px;flex-wrap:wrap;";
    countBar.innerHTML = `<span>显示 ${list.length} / ${data.total}（本机已装 ${instCnt} 款）</span><span>点图放大 · 点词复制</span>`;
    body.appendChild(countBar);

    if (list.length === 0) {
      const empty = document.createElement("div");
      empty.style.cssText = "padding:32px 12px;text-align:center;opacity:0.6;";
      empty.textContent = "没有匹配到相关 LoRA，换个关键词或关闭「仅已装」试试";
      body.appendChild(empty);
      return;
    }

    const grid = document.createElement("div");
    grid.className = "k2c-grid";

    for (const entry of list) {
      const card = document.createElement("div");
      card.className = "k2c-card";

      const media = document.createElement("div");
      media.className = "k2c-media";
      media.onclick = () => openLightbox(entry);
      const img = document.createElement("img");
      img.loading = "lazy";
      img.src = `/krea2_catalog/img/${encodeURIComponent(entry.preview_image)}`;
      img.alt = entry.title;

      const badges = document.createElement("div");
      badges.className = "k2c-badges";
      const numBadge = document.createElement("span");
      numBadge.className = "k2c-badge";
      numBadge.textContent = `#${String(entry.index).padStart(2, "0")} · ${CATEGORY_SHORT[entry.category] || entry.category}`;
      badges.appendChild(numBadge);

      const rightBadges = document.createElement("div");
      rightBadges.style.cssText = "display:flex;gap:4px;align-items:center;";
      if (entry.is_turbo) {
        const tb = document.createElement("span");
        tb.className = "k2c-badge k2c-badge-turbo";
        tb.textContent = "Turbo";
        rightBadges.appendChild(tb);
      }
      const stBadge = document.createElement("span");
      stBadge.className = entry.installed !== false ? "k2c-badge k2c-badge-ok" : "k2c-badge k2c-badge-miss";
      stBadge.textContent = entry.installed !== false ? "已装" : "未装";
      rightBadges.appendChild(stBadge);
      badges.appendChild(rightBadges);
      media.append(img, badges);

      const info = document.createElement("div");
      info.className = "k2c-info";

      const tEl = document.createElement("div");
      tEl.className = "k2c-card-title";
      tEl.textContent = entry.title;

      const mEl = document.createElement("div");
      mEl.className = "k2c-meta";
      mEl.textContent = `${entry.spec} · 建议权重 ${entry.strength_min}～${entry.strength_max}`;

      const dEl = document.createElement("div");
      dEl.className = "k2c-desc";
      dEl.textContent = entry.description;

      const tipEl = document.createElement("div");
      tipEl.className = "k2c-tip";
      tipEl.textContent = entry.tip;

      info.append(tEl, mEl, dEl, tipEl);

      if (entry.trigger_words && entry.trigger_words.length > 0) {
        const trigWrap = document.createElement("div");
        trigWrap.className = "k2c-triggers";
        for (const tw of entry.trigger_words) {
          const chip = document.createElement("button");
          chip.className = "k2c-chip";
          chip.textContent = tw;
          chip.title = "点击复制触发词";
          chip.onclick = () => copyText(tw, "触发词");
          trigWrap.appendChild(chip);
        }
        info.appendChild(trigWrap);
      }

      const actions = document.createElement("div");
      actions.className = "k2c-actions";

      if (entry.installed !== false) {
        const addBtn = document.createElement("button");
        addBtn.className = "k2c-btn k2c-btn-primary";
        addBtn.textContent = "+ 加入画布";
        addBtn.title = "直接添加到当前画布的 rgthree 权重Lora加载器";
        addBtn.onclick = () => addLoraToCanvas(entry);
        actions.appendChild(addBtn);
      } else {
        const dlBtn = document.createElement("a");
        dlBtn.className = "k2c-btn k2c-btn-primary";
        dlBtn.href = entry.civitai_url;
        dlBtn.target = "_blank";
        dlBtn.rel = "noopener noreferrer";
        dlBtn.textContent = "去 C 站下载 ↗";
        actions.appendChild(dlBtn);
      }

      const cpBtn = document.createElement("button");
      cpBtn.className = "k2c-btn";
      if (entry.trigger_words && entry.trigger_words.length > 0) {
        cpBtn.textContent = "复制触发词";
        cpBtn.onclick = () => copyText(entry.trigger_words.join(", "), "触发词");
      } else {
        cpBtn.textContent = "复制文件名";
        cpBtn.onclick = () => copyText(entry.filename, "文件名");
      }

      const cLink = document.createElement("a");
      cLink.className = "k2c-btn";
      cLink.style.flex = "0 0 auto";
      cLink.href = entry.civitai_url;
      cLink.target = "_blank";
      cLink.rel = "noopener noreferrer";
      cLink.textContent = "C站 ↗";

      actions.append(cpBtn, cLink);
      info.appendChild(actions);

      card.append(media, info);
      grid.appendChild(card);
    }

    body.appendChild(grid);

    const pit = document.createElement("div");
    pit.className = "k2c-pitfalls";
    pit.innerHTML = `
      <b>⚠ 重点避坑提示</b><br/>
      1. <code>V1.safetensors</code> 实际是 <b>wet（湿润/水珠特效）</b>；<code>Shouji_Ink_KR2</code> 是都市暗潮漫画墨线风。<br/>
      2. <code>极光旧梦 1.1</code>（r128）与 <code>1.3_r16</code>（修复阴阳脸）每次<b>只加载一个</b>。<br/>
      3. <code>krea2-masterpieces-v51</code> 在 Turbo 推荐权重 <b>1.5</b>；<code>krea2_style_reference</code> 需配参考图工作流；新手单次建议只叠 <b>2～4 个</b> LoRA。
    `;
    body.appendChild(pit);
  }

  function loadAndRender(force = false) {
    body.innerHTML = `<div style="padding:28px;text-align:center;opacity:0.7;">正在加载 48 款 LoRA 图鉴...</div>`;
    fetchCatalog(force)
      .then((data) => {
        currentData = data;
        const cats = ["ALL", ...Object.keys(CATEGORY_SHORT)];
        pillsBox.innerHTML = "";
        for (const cat of cats) {
          const pill = document.createElement("button");
          pill.className = "k2c-pill" + (cat === activeCat ? " active" : "");
          const count =
            cat === "ALL"
              ? data.entries.length
              : data.entries.filter((e) => e.category === cat).length;
          pill.textContent =
            cat === "ALL"
              ? `全部 ${count}`
              : `${CATEGORY_SHORT[cat]} ${count}`;
          pill.onclick = () => {
            activeCat = cat;
            pillsBox.querySelectorAll(".k2c-pill").forEach((b) => b.classList.remove("active"));
            pill.classList.add("active");
            renderCards(currentData);
          };
          pillsBox.appendChild(pill);
        }

        searchInput.oninput = () => {
          query = searchInput.value;
          renderCards(currentData);
        };

        installedToggle.onclick = () => {
          onlyInstalled = !onlyInstalled;
          installedToggle.classList.toggle("active", onlyInstalled);
          renderCards(currentData);
        };

        refreshBtn.onclick = () => {
          showToast("正在重新扫描本机 LoRA 库存...");
          loadAndRender(true);
        };

        renderCards(data);
        if (force) {
          showToast(`已刷新：本机已安装 ${data.installed_count}/${data.total} 款 LoRA`);
        }
      })
      .catch((err) => {
        body.innerHTML = `<div style="padding:24px;color:#fca5a5;">加载图鉴失败：${err.message}</div>`;
      });
  }

  loadAndRender(false);
}

app.registerExtension({
  name: "Krea2.LoRA.Catalog",
  setup() {
    if (app.extensionManager?.registerSidebarTab) {
      app.extensionManager.registerSidebarTab({
        id: "krea2-lora-catalog",
        icon: "pi pi-book",
        title: "Krea2 图鉴",
        tooltip: "Krea2「3d渲染2d」LoRA 视觉参考与 PDF 总表（48款）",
        type: "custom",
        render: (el) => {
          renderCatalogPanel(el);
        },
      });
    }
  },
});
