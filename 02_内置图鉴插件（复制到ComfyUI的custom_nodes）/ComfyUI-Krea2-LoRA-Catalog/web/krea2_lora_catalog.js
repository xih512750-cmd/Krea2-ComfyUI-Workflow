import { app } from "../../scripts/app.js";

const STYLE_ID = "krea2-lora-catalog-styles";
const LIGHTBOX_ID = "krea2-lora-lightbox";
const MODAL_ID = "krea2-lora-modal";
const TOAST_ID = "krea2-lora-toast";
const SIDEBAR_TAB_ID = "krea2-lora-catalog";
const DISMISSED_UPDATE_KEY = "k2c_dismissed_update_ver";

let activeTargetLoaderNodeId = null;
let autoWriteTriggers = true;
let cachedUpdateInfo = null;

const DEFAULT_CATEGORIES = [
  { id: "01_角色与IP", short: "01 角色", desc: "角色、人物、同人及 IP 形象 LoRA" },
  { id: "02_画师风格", short: "02 画师", desc: "知名插画师个人笔触与审美迁移" },
  { id: "03_二次元与平涂线稿", short: "03 平涂", desc: "赛璐璐、平涂、动漫、线稿与漫画风" },
  { id: "04_2.5D与半写实", short: "04 2.5D", desc: "半写实、厚涂、2.5D 与人像质感" },
  { id: "05_艺术与特色画风", short: "05 艺术", desc: "水墨、油画、水彩、国风、复古与特色艺术" },
  { id: "06_光影氛围与胶片", short: "06 光影", desc: "光影、色调、氛围与胶片电影感" },
  { id: "07_增强与材质特效", short: "07 增强", desc: "画质增强、细节强化与特殊材质特效" },
  { id: "08_功能与工具", short: "08 工具", desc: "控体、滑块、修复、加速与参考工具" },
  { id: "09_其他Krea2", short: "09 其他", desc: "自动识别的本机 Krea2 LoRA（可随时点击改分类）" },
];

const CAT_GRADIENTS = {
  "01_角色与IP": "linear-gradient(135deg, #2d1b4e 0%, #4c1d95 55%, #1e1b4b 100%)",
  "02_画师风格": "linear-gradient(135deg, #172554 0%, #1d4ed8 55%, #1e293b 100%)",
  "03_二次元与平涂线稿": "linear-gradient(135deg, #0f2942 0%, #0284c7 55%, #172554 100%)",
  "04_2.5D与半写实": "linear-gradient(135deg, #3b1d36 0%, #9d174d 55%, #1f172a 100%)",
  "05_艺术与特色画风": "linear-gradient(135deg, #3b2314 0%, #b45309 55%, #1c1917 100%)",
  "06_光影氛围与胶片": "linear-gradient(135deg, #1e293b 0%, #4338ca 55%, #0f172a 100%)",
  "07_增强与材质特效": "linear-gradient(135deg, #0b332d 0%, #0d9488 55%, #111827 100%)",
  "08_功能与工具": "linear-gradient(135deg, #1f2937 0%, #475569 55%, #0f172a 100%)",
  "09_其他Krea2": "linear-gradient(135deg, #1e2433 0%, #334155 55%, #0f172a 100%)",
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
      opacity: 0.78;
      white-space: nowrap;
      cursor: pointer;
      padding: 2px 7px;
      border-radius: 999px;
      border: 1px solid rgba(255, 255, 255, 0.12);
      background: rgba(255, 255, 255, 0.04);
      transition: all 0.15s ease;
    }
    .k2c-sub:hover {
      opacity: 1;
      border-color: rgba(96, 165, 250, 0.6);
      background: rgba(59, 130, 246, 0.14);
    }
    .k2c-sub.has-update {
      opacity: 1;
      color: #fde68a;
      border-color: rgba(245, 158, 11, 0.75);
      background: rgba(245, 158, 11, 0.2);
      font-weight: 700;
    }
    .k2c-update-banner {
      margin: 8px 12px 0;
      padding: 10px 11px;
      border-radius: 10px;
      background: linear-gradient(135deg, rgba(245, 158, 11, 0.16), rgba(37, 99, 235, 0.16));
      border: 1px solid rgba(245, 158, 11, 0.52);
      display: flex;
      flex-direction: column;
      gap: 6px;
      font-size: 11.5px;
      line-height: 1.5;
      flex-shrink: 0;
    }
    .k2c-update-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
      font-size: 12px;
      font-weight: 700;
      color: #fde68a;
    }
    .k2c-update-notes {
      font-size: 11px;
      color: #e2e8f0;
      opacity: 0.9;
      white-space: pre-line;
      max-height: 92px;
      overflow-y: auto;
      background: rgba(0, 0, 0, 0.24);
      border-radius: 6px;
      padding: 6px 8px;
    }
    .k2c-update-actions {
      display: flex;
      gap: 6px;
      flex-wrap: wrap;
    }
    .k2c-tabs {
      display: grid;
      grid-template-columns: 1.25fr 1fr 1fr;
      gap: 5px;
      background: rgba(0, 0, 0, 0.28);
      padding: 3px;
      border-radius: 8px;
    }
    .k2c-tab-btn {
      border: none;
      border-radius: 6px;
      padding: 6px 6px;
      font-size: 11.5px;
      font-weight: 600;
      cursor: pointer;
      color: var(--fg-color, #d0d4df);
      background: transparent;
      transition: all 0.15s ease;
      white-space: nowrap;
    }
    .k2c-tab-btn.active {
      background: #2f6df6;
      color: #ffffff;
      box-shadow: 0 2px 6px rgba(47, 109, 246, 0.35);
    }
    .k2c-search {
      flex: 1 1 auto;
      min-width: 90px;
      box-sizing: border-box;
      padding: 7px 9px;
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
      grid-template-columns: repeat(auto-fill, minmax(255px, 1fr));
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
    .k2c-card-local {
      border-color: rgba(56, 189, 248, 0.32);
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
    .k2c-placeholder {
      width: 100%;
      height: 100%;
      box-sizing: border-box;
      padding: 36px 14px 12px;
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: center;
      text-align: center;
      gap: 6px;
      color: #e2e8f0;
    }
    .k2c-ph-title {
      font-size: 13.5px;
      font-weight: 700;
      line-height: 1.35;
      max-width: 100%;
      overflow: hidden;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      word-break: break-word;
    }
    .k2c-ph-sub {
      font-size: 11px;
      opacity: 0.78;
      font-family: ui-monospace, Consolas, monospace;
      word-break: break-all;
    }
    .k2c-ph-hint {
      margin-top: 4px;
      font-size: 10.5px;
      padding: 2px 8px;
      border-radius: 999px;
      background: rgba(0, 0, 0, 0.34);
      border: 1px dashed rgba(255, 255, 255, 0.25);
      color: #cbd5e1;
    }
    .k2c-badges {
      position: absolute;
      top: 6px;
      left: 6px;
      right: 6px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 4px;
      pointer-events: none;
    }
    .k2c-badge {
      padding: 2px 7px;
      border-radius: 999px;
      font-size: 11px;
      font-weight: 700;
      background: rgba(12, 14, 20, 0.82);
      color: #fff;
      backdrop-filter: blur(4px);
    }
    .k2c-cat-select {
      pointer-events: auto;
      appearance: none;
      -webkit-appearance: none;
      border: 1px solid rgba(56, 189, 248, 0.55);
      border-radius: 999px;
      padding: 2px 8px;
      font-size: 11px;
      font-weight: 700;
      background: rgba(12, 18, 32, 0.88);
      color: #bae6fd;
      cursor: pointer;
      outline: none;
      max-width: 120px;
    }
    .k2c-cat-select:hover {
      background: rgba(14, 116, 144, 0.92);
      color: #fff;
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
    .k2c-badge-local {
      background: rgba(14, 165, 233, 0.92);
      color: #052033;
    }
    .k2c-badge-forced {
      background: rgba(168, 85, 247, 0.92);
      color: #faf5ff;
    }
    .k2c-search-row {
      display: flex;
      gap: 5px;
      align-items: center;
    }
    .k2c-mini-btn {
      flex: 0 0 auto;
      border: 1px solid var(--border-color, rgba(255,255,255,0.14));
      background: rgba(255,255,255,0.06);
      color: var(--fg-color, #dce2ee);
      border-radius: 7px;
      padding: 6px 7px;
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
    .k2c-mini-btn.active-local {
      background: rgba(14, 165, 233, 0.22);
      border-color: rgba(56, 189, 248, 0.75);
      color: #7dd3fc;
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
      word-break: break-word;
    }
    .k2c-folder-tag {
      font-size: 10.5px;
      color: #93c5fd;
      opacity: 0.88;
      font-family: ui-monospace, Consolas, monospace;
      word-break: break-all;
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
      word-break: break-word;
    }
    .k2c-tip {
      font-size: 11px;
      line-height: 1.4;
      color: #ffd57e;
      background: rgba(245, 158, 11, 0.1);
      border: 1px solid rgba(245, 158, 11, 0.22);
      border-radius: 6px;
      padding: 5px 7px;
      word-break: break-word;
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
      gap: 5px;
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
    .k2c-btn-danger {
      background: rgba(239, 68, 68, 0.16);
      border-color: rgba(239, 68, 68, 0.45);
      color: #fca5a5;
    }
    .k2c-btn-danger:hover {
      background: rgba(239, 68, 68, 0.32);
    }
    .k2c-autodiscover-tip {
      margin-top: 12px;
      padding: 10px;
      border-radius: 8px;
      background: rgba(14, 165, 233, 0.1);
      border: 1px solid rgba(56, 189, 248, 0.3);
      font-size: 11.5px;
      line-height: 1.55;
      display: flex;
      flex-direction: column;
      gap: 7px;
    }
    .k2c-autodiscover-tip b {
      color: #7dd3fc;
    }
    .k2c-pitfalls {
      margin-top: 10px;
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
    .k2c-guide-wrap {
      padding: 12px;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .k2c-guide-card {
      border-radius: 10px;
      background: rgba(255,255,255,0.04);
      border: 1px solid rgba(255,255,255,0.1);
      padding: 12px;
      display: flex;
      flex-direction: column;
      gap: 8px;
      font-size: 12px;
      line-height: 1.6;
    }
    .k2c-guide-card h4 {
      margin: 0;
      font-size: 13.5px;
      color: #93c5fd;
    }
    .k2c-flowchart-img {
      width: 100%;
      border-radius: 8px;
      border: 1px solid rgba(255,255,255,0.14);
      cursor: zoom-in;
      display: block;
      background: #0f172a;
    }
    .k2c-lightbox, .k2c-modal-overlay {
      position: fixed;
      inset: 0;
      z-index: 999999;
      background: rgba(8, 10, 16, 0.86);
      backdrop-filter: blur(6px);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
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
      min-height: 260px;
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
    .k2c-modal-box {
      width: 100%;
      max-width: 540px;
      max-height: 90vh;
      overflow-y: auto;
      background: #1b1e27;
      border: 1px solid rgba(255,255,255,0.18);
      border-radius: 14px;
      padding: 18px;
      box-sizing: border-box;
      color: #eef1f7;
      display: flex;
      flex-direction: column;
      gap: 11px;
      box-shadow: 0 20px 60px rgba(0,0,0,0.65);
    }
    .k2c-field {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .k2c-field label {
      font-size: 11.5px;
      font-weight: 600;
      color: #cbd5e1;
    }
    .k2c-input, .k2c-textarea, .k2c-select {
      width: 100%;
      box-sizing: border-box;
      padding: 7px 10px;
      border-radius: 7px;
      border: 1px solid rgba(255,255,255,0.16);
      background: rgba(0,0,0,0.34);
      color: #f8fafc;
      font-size: 12px;
      font-family: inherit;
      outline: none;
    }
    .k2c-input:focus, .k2c-textarea:focus, .k2c-select:focus {
      border-color: #4f87ff;
    }
    .k2c-textarea {
      min-height: 62px;
      resize: vertical;
    }
    .k2c-row-3 {
      display: grid;
      grid-template-columns: 1fr 1fr 1fr;
      gap: 8px;
    }
    .k2c-cover-drop {
      border: 1.5px dashed rgba(96, 165, 250, 0.5);
      border-radius: 10px;
      padding: 10px;
      background: rgba(30, 58, 138, 0.14);
      display: flex;
      align-items: center;
      gap: 12px;
      cursor: pointer;
    }
    .k2c-cover-drop:hover {
      background: rgba(30, 58, 138, 0.26);
    }
    .k2c-cover-thumb {
      width: 84px;
      height: 64px;
      border-radius: 6px;
      object-fit: cover;
      background: #0f172a;
      flex-shrink: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 11px;
      color: #94a3b8;
    }
    .k2c-other-list {
      max-height: 360px;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .k2c-other-item {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 8px 10px;
      border-radius: 8px;
      background: rgba(255,255,255,0.04);
      border: 1px solid rgba(255,255,255,0.09);
    }
    .k2c-stack-box {
      margin-bottom: 10px;
      border-radius: 9px;
      background: rgba(16, 185, 129, 0.08);
      border: 1px solid rgba(16, 185, 129, 0.32);
      padding: 8px 9px;
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .k2c-stack-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
      font-size: 11.5px;
      font-weight: 700;
      color: #6ee7b7;
    }
    .k2c-stack-head-btns {
      display: flex;
      gap: 4px;
      align-items: center;
    }
    .k2c-stack-row {
      display: flex;
      align-items: center;
      gap: 5px;
      background: rgba(0, 0, 0, 0.28);
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 7px;
      padding: 5px 6px;
    }
    .k2c-stack-row.off {
      opacity: 0.52;
    }
    .k2c-stack-chk {
      cursor: pointer;
      accent-color: #10b981;
      flex: 0 0 auto;
      margin: 0;
    }
    .k2c-stack-name {
      flex: 1 1 80px;
      min-width: 0;
      font-size: 11px;
      font-weight: 600;
      color: #f1f5f9;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .k2c-stack-slider {
      width: 68px;
      flex: 0 0 68px;
      accent-color: #3b82f6;
      cursor: pointer;
    }
    .k2c-stack-num {
      width: 50px;
      flex: 0 0 50px;
      padding: 2px 4px;
      border-radius: 5px;
      border: 1px solid rgba(255,255,255,0.18);
      background: rgba(0,0,0,0.45);
      color: #f8fafc;
      font-size: 11px;
      font-family: ui-monospace, Consolas, monospace;
      text-align: center;
      outline: none;
    }
    .k2c-stack-num:focus {
      border-color: #60a5fa;
    }
    .k2c-stack-del {
      flex: 0 0 auto;
      border: 1px solid rgba(239, 68, 68, 0.4);
      background: rgba(239, 68, 68, 0.16);
      color: #fca5a5;
      border-radius: 5px;
      padding: 2px 6px;
      font-size: 11px;
      cursor: pointer;
    }
    .k2c-stack-del:hover {
      background: rgba(239, 68, 68, 0.38);
      color: #fff;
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
  }, 2600);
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

function getCatShort(categories, catId) {
  const found = (categories || DEFAULT_CATEGORIES).find((c) => c.id === catId);
  return found ? found.short : catId;
}

function createPlaceholderEl(entry, categories) {
  const ph = document.createElement("div");
  ph.className = "k2c-placeholder";
  ph.style.background = CAT_GRADIENTS[entry.category] || CAT_GRADIENTS["09_其他Krea2"];

  const t = document.createElement("div");
  t.className = "k2c-ph-title";
  t.textContent = entry.title || entry.filename;

  const sub = document.createElement("div");
  sub.className = "k2c-ph-sub";
  sub.textContent = `${getCatShort(categories, entry.category)} · ${(entry.spec || "").replace(/`/g, "")}`;

  const hint = document.createElement("div");
  hint.className = "k2c-ph-hint";
  hint.textContent = "暂无封面 · 点 ✏️ 可上传或 Ctrl+V 粘贴截图";

  ph.append(t, sub, hint);
  return ph;
}

function isControlLoraNode(node) {
  const title = String(node?.title || "").toLowerCase();
  const firstVal = String(node?.widgets?.find((w) => w?.name === "lora_name")?.value || "").toLowerCase();
  const hay = `${title} ${firstVal}`;
  return (
    hay.includes("控体") ||
    hay.includes("controlnet") ||
    hay.includes("openpose") ||
    hay.includes("krea2_control") ||
    hay.includes("depth_control")
  );
}

const MULTI_LORA_SLOTS = 5;
const stackListeners = new Set();

function notifyStackChanged() {
  for (const fn of stackListeners) {
    try {
      fn();
    } catch {
      // ignore
    }
  }
}

if (typeof window !== "undefined" && !window.__krea2CatalogStackSyncBound) {
  window.__krea2CatalogStackSyncBound = true;
  window.addEventListener("krea2-catalog-stack-changed", () => notifyStackChanged());
}

function setWidgetVal(node, widget, val) {
  if (!widget) return;
  widget.value = val;
  if (typeof widget.callback === "function") {
    try {
      widget.callback(val, app.canvas, node, [0, 0], null);
    } catch {
      // ignore callback differences across frontend versions
    }
  }
  widget.triggerDraw?.();
}

function markNodeRedraw(node) {
  node?.setDirtyCanvas?.(true, true);
  app.graph?.setDirtyCanvas?.(true, true);
  app.canvas?.setDirty?.(true, true);
}

function getNodeType(node) {
  return node?.comfyClass || node?.type || "";
}

function isSupportedLoraNode(node) {
  const t = getNodeType(node);
  if (t === "Krea2MultiLoraLoader") return true;
  if (t === "Power Lora Loader (rgthree)") return true;
  if ((t === "LoraLoader" || t === "LoraLoaderModelOnly") && !isControlLoraNode(node)) {
    return true;
  }
  return false;
}

function findBestCanvasLoraNode() {
  const nodes = app?.graph?._nodes || [];
  const pick = (list) =>
    list.find((n) => n.id === activeTargetLoaderNodeId) ||
    list.find((n) => app?.canvas?.selected_nodes?.[n.id]) ||
    list[0] ||
    null;

  // 1. Prefer Krea2MultiLoraLoader (native widgets, 100% Nodes 2.0 immune)
  const kreaNodes = nodes.filter((n) => getNodeType(n) === "Krea2MultiLoraLoader");
  if (kreaNodes.length > 0) return { kind: "krea2", node: pick(kreaNodes) };

  // 2. Next Power Lora Loader (rgthree)
  const powerNodes = nodes.filter((n) => getNodeType(n) === "Power Lora Loader (rgthree)");
  if (powerNodes.length > 0) return { kind: "rgthree", node: pick(powerNodes) };

  // 3. Fallback: native LoraLoader / LoraLoaderModelOnly (skip controlnet)
  const nativeNodes = nodes.filter((n) => {
    const t = getNodeType(n);
    return (t === "LoraLoader" || t === "LoraLoaderModelOnly") && !isControlLoraNode(n);
  });
  if (nativeNodes.length > 0) return { kind: "native", node: pick(nativeNodes) };

  return null;
}

function getMultiSlotWidgets(node, slotIdx) {
  const ws = node?.widgets || [];
  return {
    onW: ws.find((w) => w?.name === `lora_${slotIdx}_on`),
    loraW: ws.find((w) => w?.name === `lora_${slotIdx}`),
    strW: ws.find((w) => w?.name === `strength_${slotIdx}`),
  };
}

function clearMultiLoraSlots(node) {
  if (!node) return;
  for (let i = 1; i <= MULTI_LORA_SLOTS; i++) {
    const { onW, loraW, strW } = getMultiSlotWidgets(node, i);
    setWidgetVal(node, onW, false);
    setWidgetVal(node, loraW, "None");
    setWidgetVal(node, strW, 0.6);
  }
  markNodeRedraw(node);
  notifyStackChanged();
}

function removeMultiLoraSlotAndCompact(node, slotIdx) {
  const remaining = [];
  for (let i = 1; i <= MULTI_LORA_SLOTS; i++) {
    if (i === slotIdx) continue;
    const { onW, loraW, strW } = getMultiSlotWidgets(node, i);
    const name = loraW?.value;
    if (name && name !== "None") {
      remaining.push({
        on: Boolean(onW?.value),
        lora: String(name),
        strength: Number(strW?.value ?? 0.6),
      });
    }
  }
  for (let i = 1; i <= MULTI_LORA_SLOTS; i++) {
    const { onW, loraW, strW } = getMultiSlotWidgets(node, i);
    const item = remaining[i - 1];
    if (item) {
      setWidgetVal(node, onW, item.on);
      setWidgetVal(node, loraW, item.lora);
      setWidgetVal(node, strW, item.strength);
    } else {
      setWidgetVal(node, onW, false);
      setWidgetVal(node, loraW, "None");
      setWidgetVal(node, strW, 0.6);
    }
  }
  markNodeRedraw(node);
  notifyStackChanged();
}

function readCanvasLoraStack() {
  const found = findBestCanvasLoraNode();
  if (!found || !found.node) return { found: null, items: [] };
  const { kind, node } = found;
  const items = [];

  if (kind === "krea2") {
    for (let i = 1; i <= MULTI_LORA_SLOTS; i++) {
      const { onW, loraW, strW } = getMultiSlotWidgets(node, i);
      const lora = String(loraW?.value || "None");
      if (lora && lora !== "None") {
        items.push({
          kind,
          node,
          slotIdx: i,
          on: Boolean(onW?.value),
          lora,
          strength: Number(strW?.value ?? 0.6),
        });
      }
    }
  } else if (kind === "rgthree") {
    for (const w of node.widgets || []) {
      if (w?.name?.startsWith("lora_") && w?.value && typeof w.value === "object") {
        const lora = String(w.value.lora || "None");
        if (lora && lora !== "None") {
          items.push({
            kind,
            node,
            widget: w,
            on: Boolean(w.value.on),
            lora,
            strength: Number(w.value.strength ?? 1.0),
          });
        }
      }
    }
  } else if (kind === "native") {
    const loraW = (node.widgets || []).find((w) => w?.name === "lora_name");
    const strW = (node.widgets || []).find((w) => w?.name === "strength_model");
    const lora = String(loraW?.value || "None");
    if (lora && lora !== "None") {
      items.push({
        kind,
        node,
        on: node.mode !== 4,
        lora,
        strength: Number(strW?.value ?? 0.8),
      });
    }
  }

  return { found, items };
}

function patchRgthreeLoraWidget(widget, node) {
  if (!widget || widget.__k2cPatched) return;
  widget.__k2cPatched = true;
  // Guard against ComfyUI frontend WidgetLegacy overwriting widget.width & breaking hit-testing (rgthree#731)
  try {
    Object.defineProperty(widget, "width", {
      configurable: true,
      get: () => undefined,
      set: () => {},
    });
  } catch {
    // ignore if non-configurable
  }
  const triggerRepaint = () => {
    widget.triggerDraw?.();
    markNodeRedraw(node);
    notifyStackChanged();
  };
  for (const method of [
    "onToggleDown",
    "onStrengthDecDown",
    "onStrengthIncDown",
    "onStrengthTwoDecDown",
    "onStrengthTwoIncDown",
    "onStrengthAnyMove",
    "onStrengthTwoAnyMove",
    "onStrengthValUp",
    "onStrengthTwoValUp",
    "onMouseUp",
  ]) {
    const orig = widget[method];
    if (typeof orig === "function") {
      widget[method] = function () {
        const res = orig.apply(this, arguments);
        triggerRepaint();
        return res;
      };
    }
  }
}

function patchRgthreePowerLoraLoader(node) {
  if (!node || getNodeType(node) !== "Power Lora Loader (rgthree)") return;
  for (const w of node.widgets || []) {
    if (w?.name?.startsWith("lora_")) {
      patchRgthreeLoraWidget(w, node);
    }
  }
  if (!node.__k2cRgthreeWrapped && typeof node.addNewLoraWidget === "function") {
    node.__k2cRgthreeWrapped = true;
    const origAdd = node.addNewLoraWidget;
    node.addNewLoraWidget = function () {
      const w = origAdd.apply(this, arguments);
      patchRgthreeLoraWidget(w, this);
      setTimeout(notifyStackChanged, 20);
      return w;
    };
  }
}

function openCatalogSidebar(preferredNode = null) {
  if (preferredNode && preferredNode.id != null) {
    activeTargetLoaderNodeId = preferredNode.id;
  }
  try {
    const st = app.extensionManager?.sidebarTab;
    if (st) {
      if (typeof st.activeSidebarTabId !== "undefined") {
        if (st.activeSidebarTabId !== SIDEBAR_TAB_ID) {
          if (typeof st.toggleSidebarTab === "function") {
            st.toggleSidebarTab(SIDEBAR_TAB_ID);
          } else {
            st.activeSidebarTabId = SIDEBAR_TAB_ID;
          }
        }
        return true;
      }
      if (typeof st.toggleSidebarTab === "function") {
        st.toggleSidebarTab(SIDEBAR_TAB_ID);
        return true;
      }
    }
  } catch {
    // fall through to DOM click
  }
  // DOM fallback for older/custom ComfyUI sidebar builds
  const btn = document.querySelector(
    `button[aria-label*="Krea2"], button[title*="Krea2"], .side-bar-button[data-tab="${SIDEBAR_TAB_ID}"]`
  );
  if (btn) {
    btn.click();
    return true;
  }
  showToast("请点击最左侧边栏的「📖 Krea2 图鉴」图标打开图鉴");
  return false;
}

function findPositivePromptNode() {
  const nodes = app?.graph?._nodes || [];
  // 1. Prefer unlinked PrimitiveStringMultiline positive prompt (e.g. 03_骨架控体版)
  const prims = nodes.filter((n) => {
    const t = n?.comfyClass || n?.type || "";
    if (t !== "PrimitiveStringMultiline" && t !== "StringMultiline") return false;
    const title = String(n.title || "").toLowerCase();
    return title.includes("正面") || title.includes("提示词") || title.includes("prompt");
  });
  const selectedPrim = prims.find((n) => app?.canvas?.selected_nodes?.[n.id]);
  if (selectedPrim) return selectedPrim;
  if (prims.length > 0) return prims[0];

  // 2. Otherwise pick an editable (unlinked text input) positive CLIPTextEncode
  const clips = nodes.filter((n) => {
    const t = n?.comfyClass || n?.type || "";
    if (t !== "CLIPTextEncode") return false;
    // Skip nodes whose text input is driven by an upstream link (e.g. 03_'s downstream sync node)
    const textInput = (n.inputs || []).find((inp) => inp?.name === "text");
    if (textInput && textInput.link != null) return false;
    const title = String(n.title || "").toLowerCase();
    if (title.includes("负") || title.includes("neg")) return false;
    return true;
  });
  const selectedClip = clips.find((n) => app?.canvas?.selected_nodes?.[n.id]);
  if (selectedClip) return selectedClip;
  const titledPos = clips.find((n) => {
    const title = String(n.title || "").toLowerCase();
    return title.includes("正") || title.includes("提示词") || title.includes("prompt");
  });
  return titledPos || clips[0] || null;
}

function appendTriggersToCanvasPrompt(triggerWords, { silent = false } = {}) {
  const words = (triggerWords || []).map((w) => String(w || "").trim()).filter(Boolean);
  if (words.length === 0) return { added: [], ok: false };

  const promptNode = findPositivePromptNode();
  if (!promptNode || !Array.isArray(promptNode.widgets)) {
    if (!silent) copyText(words.join(", "), "触发词（画布未找到正面提示词框）");
    return { added: [], ok: false };
  }

  const textW =
    promptNode.widgets.find((w) => w?.name === "value" || w?.name === "text" || w?.name === "string") ||
    promptNode.widgets.find((w) => typeof w?.value === "string");
  if (!textW) return { added: [], ok: false };

  const cur = String(textW.value || "");
  const curLower = cur.toLowerCase();
  const toAdd = words.filter((w) => !curLower.includes(w.toLowerCase()));
  if (toAdd.length === 0) {
    if (!silent) showToast(`正面提示词已包含触发词：${words.join(", ")}`);
    return { added: [], ok: true, alreadyPresent: true };
  }

  const trimmed = cur.trim();
  const sep = trimmed && !trimmed.endsWith(",") && !trimmed.endsWith("，") ? ", " : trimmed ? " " : "";
  textW.value = trimmed ? `${trimmed}${sep}${toAdd.join(", ")}` : toAdd.join(", ");
  promptNode.setDirtyCanvas?.(true, true);
  app.graph?.setDirtyCanvas?.(true, true);
  if (!silent) {
    showToast(`已写入正面提示词：${toAdd.join(", ")}`);
  }
  return { added: toAdd, ok: true };
}

function addLoraToCanvas(entry) {
  const loraPath = entry.local_rel_path || entry.rel_path;
  const label =
    entry.index != null
      ? `#${String(entry.index).padStart(2, "0")} ${entry.title}`
      : entry.title;

  const maybeAddTriggers = () => {
    if (!autoWriteTriggers || !entry.trigger_words || entry.trigger_words.length === 0) {
      return "";
    }
    const res = appendTriggersToCanvasPrompt(entry.trigger_words, { silent: true });
    if (res.added && res.added.length > 0) {
      return ` + 已写触发词「${res.added.join(", ")}」`;
    }
    return "";
  };

  const found = findBestCanvasLoraNode();
  if (!found || !found.node) {
    copyText(loraPath, "LoRA 路径（画布未找到 LoRA 加载器）");
    return;
  }

  const { kind, node } = found;

  // 1. Krea2MultiLoraLoader (5 native slots — 100% Nodes 2.0 compatible)
  if (kind === "krea2") {
    if (node.mode === 4) node.mode = 0;
    // Check if already present in any slot
    for (let i = 1; i <= MULTI_LORA_SLOTS; i++) {
      const { onW, loraW } = getMultiSlotWidgets(node, i);
      if (loraW?.value === loraPath) {
        setWidgetVal(node, onW, true);
        markNodeRedraw(node);
        notifyStackChanged();
        const trigNote = maybeAddTriggers();
        showToast(`已在槽位 ${i} 开启：${label}${trigNote}`);
        return;
      }
    }
    // Find first empty ("None") slot, or fallback to first disabled slot
    let emptySlot = -1;
    let offSlot = -1;
    for (let i = 1; i <= MULTI_LORA_SLOTS; i++) {
      const { onW, loraW } = getMultiSlotWidgets(node, i);
      if (!loraW?.value || loraW.value === "None") {
        emptySlot = i;
        break;
      }
      if (!onW?.value && offSlot === -1) {
        offSlot = i;
      }
    }
    const targetSlot = emptySlot !== -1 ? emptySlot : offSlot;
    if (targetSlot === -1) {
      showToast("5 个槽位已全满（建议最多叠 4 个 LoRA），请先在上方「画布已挂 LoRA」中点 🗑️ 删除一个");
      return;
    }
    const { onW, loraW, strW } = getMultiSlotWidgets(node, targetSlot);
    if (loraW?.options?.values && !loraW.options.values.includes(loraPath)) {
      loraW.options.values.push(loraPath);
    }
    const strength = entry.strength_default ?? 0.6;
    setWidgetVal(node, onW, true);
    setWidgetVal(node, loraW, loraPath);
    setWidgetVal(node, strW, strength);
    markNodeRedraw(node);
    notifyStackChanged();
    const trigNote = maybeAddTriggers();
    showToast(`已写入槽位 ${targetSlot}（权重 ${strength}）${trigNote}`);
    return;
  }

  // 2. Power Lora Loader (rgthree)
  if (kind === "rgthree" && typeof node.addNewLoraWidget === "function") {
    patchRgthreePowerLoraLoader(node);
    if (node.mode === 4) node.mode = 0;
    const existing = (node.widgets || []).find(
      (w) => w?.name?.startsWith("lora_") && w?.value?.lora === loraPath
    );
    if (existing) {
      existing.value.on = true;
      existing.triggerDraw?.();
      markNodeRedraw(node);
      notifyStackChanged();
      const trigNote = maybeAddTriggers();
      showToast(`已在「权重Lora加载器」中开启：${label}${trigNote}`);
      return;
    }
    const widget = node.addNewLoraWidget(loraPath);
    if (widget && widget.value) {
      widget.value.on = true;
      widget.value.strength = entry.strength_default ?? 0.6;
      if (widget.value.strengthTwo != null) {
        widget.value.strengthTwo = widget.value.strength;
      }
      patchRgthreeLoraWidget(widget, node);
      widget.triggerDraw?.();
    }
    if (typeof node.computeSize === "function" && Array.isArray(node.size)) {
      const computed = node.computeSize();
      node.size[1] = Math.max(node.size[1], computed[1]);
    }
    markNodeRedraw(node);
    notifyStackChanged();
    const trigNote = maybeAddTriggers();
    showToast(`已加入「权重Lora加载器」（权重 ${entry.strength_default ?? 0.6}）${trigNote}`);
    return;
  }

  // 3. Native ComfyUI LoraLoader / LoraLoaderModelOnly
  if (kind === "native" && Array.isArray(node.widgets)) {
    const wasBypassed = node.mode === 4;
    if (wasBypassed) node.mode = 0;
    const loraW = node.widgets.find((w) => w?.name === "lora_name");
    const strW = node.widgets.find((w) => w?.name === "strength_model");
    if (loraW) {
      if (loraW.options?.values && !loraW.options.values.includes(loraPath)) {
        loraW.options.values.push(loraPath);
      }
      setWidgetVal(node, loraW, loraPath);
      if (strW && entry.strength_default != null) {
        setWidgetVal(node, strW, entry.strength_default);
      }
      markNodeRedraw(node);
      notifyStackChanged();
      const trigNote = maybeAddTriggers();
      showToast(
        wasBypassed
          ? `已自动启用并写入 LoRA 节点：${entry.title}${trigNote}`
          : `已写入画布 LoRA 节点：${entry.title}${trigNote}`
      );
      return;
    }
  }

  copyText(loraPath, "LoRA 路径（画布未找到 LoRA 加载器）");
}

async function saveEntryOverride(payload) {
  const res = await fetch("/krea2_catalog/override", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok || !data.ok) {
    throw new Error(data.error || `HTTP ${res.status}`);
  }
  return data;
}

async function uploadEntryPreview(entryKey, imageDataUrl) {
  const res = await fetch("/krea2_catalog/upload_preview", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ entry_key: entryKey, image_data: imageDataUrl }),
  });
  const data = await res.json();
  if (!res.ok || !data.ok) {
    throw new Error(data.error || `HTTP ${res.status}`);
  }
  return data;
}

function openImageFullscreen(imgUrl, caption) {
  const old = document.getElementById(LIGHTBOX_ID);
  if (old) old.remove();

  const overlay = document.createElement("div");
  overlay.id = LIGHTBOX_ID;
  overlay.className = "k2c-lightbox";
  overlay.onclick = (e) => {
    if (e.target === overlay) overlay.remove();
  };

  const wrap = document.createElement("div");
  wrap.style.cssText =
    "max-width:95vw;max-height:94vh;display:flex;flex-direction:column;align-items:center;gap:10px;";

  const top = document.createElement("div");
  top.style.cssText =
    "width:100%;display:flex;justify-content:space-between;align-items:center;color:#fff;font-weight:700;";
  const cap = document.createElement("span");
  cap.textContent = caption || "预览";
  const closeBtn = document.createElement("button");
  closeBtn.className = "k2c-btn";
  closeBtn.style.cssText = "flex:0 0 auto;padding:4px 12px;";
  closeBtn.textContent = "✕ 关闭";
  closeBtn.onclick = () => overlay.remove();
  top.append(cap, closeBtn);

  const img = document.createElement("img");
  img.src = imgUrl;
  img.style.cssText =
    "max-width:94vw;max-height:86vh;object-fit:contain;border-radius:10px;box-shadow:0 20px 60px rgba(0,0,0,0.7);";

  wrap.append(top, img);
  overlay.appendChild(wrap);
  document.body.appendChild(overlay);
}

function openEditModal(entry, categories, onUpdated) {
  const old = document.getElementById(MODAL_ID);
  if (old) old.remove();

  const overlay = document.createElement("div");
  overlay.id = MODAL_ID;
  overlay.className = "k2c-modal-overlay";

  const box = document.createElement("div");
  box.className = "k2c-modal-box";

  const head = document.createElement("div");
  head.style.cssText = "display:flex;justify-content:space-between;align-items:center;gap:8px;";
  const hTitle = document.createElement("div");
  hTitle.style.cssText = "font-size:15px;font-weight:700;";
  hTitle.textContent = `✏️ 编辑图鉴卡片`;
  const closeBtn = document.createElement("button");
  closeBtn.className = "k2c-btn";
  closeBtn.style.cssText = "flex:0 0 auto;padding:4px 10px;";
  closeBtn.textContent = "✕";

  let pendingImageData = null;

  function cleanup() {
    window.removeEventListener("paste", onPaste);
    overlay.remove();
  }

  closeBtn.onclick = cleanup;
  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) cleanup();
  });
  head.append(hTitle, closeBtn);

  const pathNote = document.createElement("div");
  pathNote.className = "k2c-meta";
  pathNote.textContent = `原文件：${entry.local_rel_path || entry.filename}（编辑仅保存在插件配置，不改动磁盘原文件）`;

  // Cover upload / Ctrl+V paste box
  const coverDrop = document.createElement("div");
  coverDrop.className = "k2c-cover-drop";
  const thumbBox = document.createElement("div");
  thumbBox.className = "k2c-cover-thumb";
  function setThumb(url) {
    thumbBox.innerHTML = "";
    if (url) {
      const im = document.createElement("img");
      im.src = url;
      im.className = "k2c-cover-thumb";
      thumbBox.appendChild(im);
    } else {
      thumbBox.textContent = "无封面";
    }
  }
  setThumb(entry.preview_url || "");

  const dropText = document.createElement("div");
  dropText.style.cssText = "font-size:11.5px;line-height:1.45;color:#cbd5e1;";
  dropText.innerHTML = `<b style="color:#93c5fd;">点击选择封面图，或直接按 Ctrl+V 粘贴截图</b><br/>支持 PNG / JPG / WebP，自动保存至插件本地目录`;

  const fileInput = document.createElement("input");
  fileInput.type = "file";
  fileInput.accept = "image/png,image/jpeg,image/webp";
  fileInput.style.display = "none";

  function loadImageFile(file) {
    if (!file || !file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = () => {
      pendingImageData = reader.result;
      setThumb(pendingImageData);
      showToast("已载入新封面（点保存即可生效）");
    };
    reader.readAsDataURL(file);
  }

  fileInput.onchange = () => {
    if (fileInput.files?.[0]) loadImageFile(fileInput.files[0]);
  };
  coverDrop.onclick = () => fileInput.click();
  coverDrop.append(thumbBox, dropText, fileInput);

  function onPaste(e) {
    const items = e.clipboardData?.items || [];
    for (const item of items) {
      if (item.type && item.type.startsWith("image/")) {
        const f = item.getAsFile();
        if (f) {
          e.preventDefault();
          loadImageFile(f);
          break;
        }
      }
    }
  }
  window.addEventListener("paste", onPaste);

  function makeField(labelText, inputEl) {
    const wrap = document.createElement("div");
    wrap.className = "k2c-field";
    const lb = document.createElement("label");
    lb.textContent = labelText;
    wrap.append(lb, inputEl);
    return wrap;
  }

  const catSel = document.createElement("select");
  catSel.className = "k2c-select";
  for (const c of categories || DEFAULT_CATEGORIES) {
    const opt = document.createElement("option");
    opt.value = c.id;
    opt.textContent = `${c.id}（${c.desc}）`;
    if (c.id === entry.category) opt.selected = true;
    catSel.appendChild(opt);
  }

  const titleInput = document.createElement("input");
  titleInput.className = "k2c-input";
  titleInput.value = entry.title || "";

  const trigInput = document.createElement("input");
  trigInput.className = "k2c-input";
  trigInput.placeholder = "多个触发词用英文逗号分隔，如: style_a, girl_b";
  trigInput.value = (entry.trigger_words || []).join(", ");

  const sMinInput = document.createElement("input");
  sMinInput.className = "k2c-input";
  sMinInput.type = "number";
  sMinInput.step = "0.05";
  sMinInput.value = entry.strength_min ?? 0.3;

  const sMaxInput = document.createElement("input");
  sMaxInput.className = "k2c-input";
  sMaxInput.type = "number";
  sMaxInput.step = "0.05";
  sMaxInput.value = entry.strength_max ?? 0.95;

  const sDefInput = document.createElement("input");
  sDefInput.className = "k2c-input";
  sDefInput.type = "number";
  sDefInput.step = "0.05";
  sDefInput.value = entry.strength_default ?? 0.6;

  const strengthRow = document.createElement("div");
  strengthRow.className = "k2c-row-3";
  strengthRow.append(
    makeField("最小权重", sMinInput),
    makeField("最大权重", sMaxInput),
    makeField("一键加入默认权重", sDefInput)
  );

  const descInput = document.createElement("textarea");
  descInput.className = "k2c-textarea";
  descInput.value = entry.description || "";

  const tipInput = document.createElement("input");
  tipInput.className = "k2c-input";
  tipInput.value = entry.tip || "";

  const urlInput = document.createElement("input");
  urlInput.className = "k2c-input";
  urlInput.placeholder = "https://civitai.com/models/...（可选）";
  urlInput.value = entry.civitai_url || "";

  const footer = document.createElement("div");
  footer.style.cssText = "display:flex;gap:8px;justify-content:space-between;flex-wrap:wrap;padding-top:4px;";

  const leftBtns = document.createElement("div");
  leftBtns.style.cssText = "display:flex;gap:6px;";

  if (entry.has_override) {
    const resetBtn = document.createElement("button");
    resetBtn.className = "k2c-btn";
    resetBtn.textContent = "恢复默认";
    resetBtn.onclick = async () => {
      try {
        await saveEntryOverride({ entry_key: entry.entry_key, reset: true });
        showToast("已恢复自动识别默认值");
        cleanup();
        onUpdated();
      } catch (err) {
        showToast(`重置失败：${err.message}`);
      }
    };
    leftBtns.appendChild(resetBtn);
  }

  if (entry.source === "local") {
    const hideBtn = document.createElement("button");
    hideBtn.className = "k2c-btn k2c-btn-danger";
    hideBtn.textContent = "隐藏此卡";
    hideBtn.title = "从图鉴中隐藏（不会删除磁盘上的 LoRA 文件，可在底部手动补录处恢复）";
    hideBtn.onclick = async () => {
      try {
        await saveEntryOverride({ entry_key: entry.entry_key, hidden: true });
        showToast("已从图鉴中隐藏该卡片（原文件未删除）");
        cleanup();
        onUpdated();
      } catch (err) {
        showToast(`隐藏失败：${err.message}`);
      }
    };
    leftBtns.appendChild(hideBtn);
  }

  const rightBtns = document.createElement("div");
  rightBtns.style.cssText = "display:flex;gap:6px;";
  const cancelBtn = document.createElement("button");
  cancelBtn.className = "k2c-btn";
  cancelBtn.textContent = "取消";
  cancelBtn.onclick = cleanup;

  const saveBtn = document.createElement("button");
  saveBtn.className = "k2c-btn k2c-btn-primary";
  saveBtn.style.padding = "6px 16px";
  saveBtn.textContent = "保存修改";
  saveBtn.onclick = async () => {
    saveBtn.disabled = true;
    saveBtn.textContent = "保存中...";
    try {
      await saveEntryOverride({
        entry_key: entry.entry_key,
        category: catSel.value,
        title: titleInput.value.trim(),
        trigger_words: trigInput.value,
        strength_min: sMinInput.value,
        strength_max: sMaxInput.value,
        strength_default: sDefInput.value,
        description: descInput.value,
        tip: tipInput.value,
        civitai_url: urlInput.value.trim(),
      });
      if (pendingImageData) {
        await uploadEntryPreview(entry.entry_key, pendingImageData);
      }
      showToast("已保存卡片修改");
      cleanup();
      onUpdated();
    } catch (err) {
      saveBtn.disabled = false;
      saveBtn.textContent = "保存修改";
      showToast(`保存失败：${err.message}`);
    }
  };
  rightBtns.append(cancelBtn, saveBtn);
  footer.append(leftBtns, rightBtns);

  box.append(
    head,
    pathNote,
    coverDrop,
    makeField("分类", catSel),
    makeField("显示标题", titleInput),
    makeField("触发词（逗号分隔）", trigInput),
    strengthRow,
    makeField("效果说明", descInput),
    makeField("使用提示 / 避坑备注", tipInput),
    makeField("模型来源链接（可选）", urlInput),
    footer
  );

  overlay.appendChild(box);
  document.body.appendChild(overlay);
}

function openOtherLorasModal(onUpdated) {
  const old = document.getElementById(MODAL_ID);
  if (old) old.remove();

  const overlay = document.createElement("div");
  overlay.id = MODAL_ID;
  overlay.className = "k2c-modal-overlay";
  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) overlay.remove();
  });

  const box = document.createElement("div");
  box.className = "k2c-modal-box";
  box.style.maxWidth = "600px";

  const head = document.createElement("div");
  head.style.cssText = "display:flex;justify-content:space-between;align-items:center;gap:8px;";
  const hTitle = document.createElement("div");
  hTitle.style.cssText = "font-size:15px;font-weight:700;";
  hTitle.textContent = "🔎 手动补录本机 LoRA / 恢复已隐藏卡片";
  const closeBtn = document.createElement("button");
  closeBtn.className = "k2c-btn";
  closeBtn.style.cssText = "flex:0 0 auto;padding:4px 10px;";
  closeBtn.textContent = "✕";
  closeBtn.onclick = () => overlay.remove();
  head.append(hTitle, closeBtn);

  const hint = document.createElement("div");
  hint.style.cssText = "font-size:11.5px;opacity:0.8;line-height:1.5;";
  hint.textContent =
    "标准 Krea 2 LoRA 已被自动识别；这里列出库中其余 LoRA（如 SDXL / Flux / Wan 或被隐藏的模型）。如果某个冷门 Krea 2 LoRA 没自动命中，搜一下点「+ 纳入图鉴」即可，无需移动文件。";

  const searchIn = document.createElement("input");
  searchIn.className = "k2c-input";
  searchIn.placeholder = "按文件名或文件夹搜索...";

  const listEl = document.createElement("div");
  listEl.className = "k2c-other-list";
  listEl.innerHTML = `<div style="padding:20px;text-align:center;opacity:0.7;">正在读取本机其余 LoRA...</div>`;

  box.append(head, hint, searchIn, listEl);
  overlay.appendChild(box);
  document.body.appendChild(overlay);

  let allItems = [];
  function renderList() {
    const q = searchIn.value.trim().toLowerCase();
    const filtered = allItems.filter((it) => {
      if (!q) return true;
      return `${it.filename} ${it.folder} ${it.arch_label}`.toLowerCase().includes(q);
    });
    listEl.innerHTML = "";
    if (filtered.length === 0) {
      listEl.innerHTML = `<div style="padding:24px;text-align:center;opacity:0.65;">没有匹配的未收录 LoRA</div>`;
      return;
    }
    for (const it of filtered.slice(0, 120)) {
      const row = document.createElement("div");
      row.className = "k2c-other-item";

      const left = document.createElement("div");
      left.style.cssText = "min-width:0;flex:1 1 auto;";
      const name = document.createElement("div");
      name.style.cssText = "font-size:12px;font-weight:700;word-break:break-all;";
      name.textContent = it.filename;
      const meta = document.createElement("div");
      meta.className = "k2c-meta";
      meta.textContent = `📁 ${it.folder} · 架构: ${it.arch_label}${it.size_mb ? ` · ${it.size_mb}MB` : ""}${it.hidden ? " · (已隐藏)" : ""}`;
      left.append(name, meta);

      const addBtn = document.createElement("button");
      addBtn.className = "k2c-btn k2c-btn-primary";
      addBtn.style.cssText = "flex:0 0 auto;padding:5px 10px;";
      addBtn.textContent = it.hidden ? "恢复显示" : "+ 纳入图鉴";
      addBtn.onclick = async () => {
        try {
          await saveEntryOverride({
            entry_key: it.entry_key,
            force_include: true,
            hidden: false,
          });
          showToast(`已纳入图鉴：${it.filename}`);
          row.remove();
          onUpdated();
        } catch (err) {
          showToast(`操作失败：${err.message}`);
        }
      };

      row.append(left, addBtn);
      listEl.appendChild(row);
    }
    if (filtered.length > 120) {
      const more = document.createElement("div");
      more.style.cssText = "font-size:11px;opacity:0.65;text-align:center;padding:6px;";
      more.textContent = `共 ${filtered.length} 个，仅显示前 120 个，请输入关键词缩小范围`;
      listEl.appendChild(more);
    }
  }

  searchIn.oninput = renderList;
  fetch("/krea2_catalog/other_loras")
    .then((r) => r.json())
    .then((d) => {
      allItems = d.items || [];
      renderList();
    })
    .catch((err) => {
      listEl.innerHTML = `<div style="padding:20px;color:#fca5a5;">读取失败：${err.message}</div>`;
    });
}

function openLightbox(entry, categories, onUpdated) {
  const old = document.getElementById(LIGHTBOX_ID);
  if (old) old.remove();

  const overlay = document.createElement("div");
  overlay.id = LIGHTBOX_ID;
  overlay.className = "k2c-lightbox";
  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) overlay.remove();
  });

  const card = document.createElement("div");
  card.className = "k2c-lb-card";

  const imgBox = document.createElement("div");
  imgBox.className = "k2c-lb-imgbox";
  if (entry.preview_url) {
    const img = document.createElement("img");
    img.src = entry.preview_url;
    img.alt = entry.title;
    img.onerror = () => {
      imgBox.innerHTML = "";
      imgBox.appendChild(createPlaceholderEl(entry, categories));
    };
    imgBox.appendChild(img);
  } else {
    imgBox.appendChild(createPlaceholderEl(entry, categories));
  }

  const side = document.createElement("div");
  side.className = "k2c-lb-side";

  const topRow = document.createElement("div");
  topRow.style.cssText = "display:flex;justify-content:space-between;align-items:flex-start;gap:8px;";
  const titleEl = document.createElement("div");
  titleEl.style.cssText = "font-size:16px;font-weight:700;line-height:1.35;word-break:break-word;";
  titleEl.textContent =
    entry.index != null
      ? `#${String(entry.index).padStart(2, "0")} ${entry.title}`
      : entry.title;
  const closeBtn = document.createElement("button");
  closeBtn.className = "k2c-btn";
  closeBtn.style.cssText = "flex:0 0 auto;padding:4px 10px;";
  closeBtn.textContent = "✕ 关闭";
  closeBtn.onclick = () => overlay.remove();
  topRow.append(titleEl, closeBtn);

  const metaLines = [
    `${entry.category}  |  ${(entry.spec || "").replace(/`/g, "")}  |  建议权重 ${entry.strength_min}～${entry.strength_max}`,
    entry.local_rel_path || entry.filename,
  ];
  if (entry.source === "local" && entry.detect_label) {
    metaLines.push(`识别方式：${entry.detect_label}`);
  }
  const metaEl = document.createElement("div");
  metaEl.className = "k2c-meta";
  metaEl.style.whiteSpace = "pre-line";
  metaEl.textContent = metaLines.join("\n");

  const descEl = document.createElement("div");
  descEl.className = "k2c-desc";
  descEl.textContent = entry.description || "暂无说明";

  const tipEl = document.createElement("div");
  tipEl.className = "k2c-tip";
  tipEl.textContent = `提示：${entry.tip || "无特殊提示"}`;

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
  actions.style.flexWrap = "wrap";

  if (entry.installed !== false) {
    const addBtn = document.createElement("button");
    addBtn.className = "k2c-btn k2c-btn-primary";
    addBtn.textContent = "+ 加入画布";
    addBtn.onclick = () => addLoraToCanvas(entry);
    actions.appendChild(addBtn);
  } else if (entry.civitai_url) {
    const dlBtn = document.createElement("a");
    dlBtn.className = "k2c-btn k2c-btn-primary";
    dlBtn.href = entry.civitai_url;
    dlBtn.target = "_blank";
    dlBtn.rel = "noopener noreferrer";
    dlBtn.textContent = "本地未下载 · 去 C 站下载 ↗";
    actions.appendChild(dlBtn);
  }

  const editBtn = document.createElement("button");
  editBtn.className = "k2c-btn";
  editBtn.textContent = "✏️ 编辑 / 补封面";
  editBtn.onclick = () => {
    overlay.remove();
    openEditModal(entry, categories, onUpdated);
  };
  actions.appendChild(editBtn);

  const cpNameBtn = document.createElement("button");
  cpNameBtn.className = "k2c-btn";
  cpNameBtn.textContent = "复制文件名";
  cpNameBtn.onclick = () => copyText(entry.filename, "文件名");
  actions.appendChild(cpNameBtn);

  if (entry.civitai_url) {
    const cLink = document.createElement("a");
    cLink.className = "k2c-btn";
    cLink.href = entry.civitai_url;
    cLink.target = "_blank";
    cLink.rel = "noopener noreferrer";
    cLink.textContent = "C站原页 ↗";
    actions.appendChild(cLink);
  }

  side.append(topRow, metaEl, descEl, tipEl, trigWrap, actions);
  card.append(imgBox, side);
  overlay.appendChild(card);
  document.body.appendChild(overlay);
}

async function fetchCatalog({ forceRescan = false, bypassCache = false } = {}) {
  if (cachedCatalog && !forceRescan && !bypassCache) return cachedCatalog;
  const url = forceRescan
    ? `/krea2_catalog/data?refresh=1&t=${Date.now()}`
    : `/krea2_catalog/data?t=${Date.now()}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  cachedCatalog = await res.json();
  return cachedCatalog;
}

function renderCatalogPanel(el) {
  ensureStyles();
  el.innerHTML = "";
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
  root.addEventListener("wheel", (e) => e.stopPropagation(), { passive: true });

  let activeTab = "cards"; // "cards" | "pdf" | "guide"
  let activeCat = "ALL";
  let onlyInstalled = false;
  let onlyLocal = false;
  let query = "";
  let currentData = null;

  const header = document.createElement("div");
  header.className = "k2c-header";

  const titleRow = document.createElement("div");
  titleRow.className = "k2c-title-row";
  const titleEl = document.createElement("div");
  titleEl.className = "k2c-title";
  titleEl.textContent = "Krea2 LoRA 图鉴";
  const subEl = document.createElement("button");
  subEl.className = "k2c-sub";
  subEl.textContent = "v2.4.0 · 歳歳念知音";
  subEl.title = "点击立即检查 GitHub 是否有新版本";
  titleRow.append(titleEl, subEl);

  const tabs = document.createElement("div");
  tabs.className = "k2c-tabs";
  const btnCards = document.createElement("button");
  btnCards.className = "k2c-tab-btn active";
  btnCards.textContent = "🎨 交互图鉴";
  const btnPdf = document.createElement("button");
  btnPdf.className = "k2c-tab-btn";
  btnPdf.textContent = "📄 PDF原表";
  const btnGuide = document.createElement("button");
  btnGuide.className = "k2c-tab-btn";
  btnGuide.textContent = "🧭 新手流程";
  tabs.append(btnCards, btnPdf, btnGuide);

  const controlsBox = document.createElement("div");
  controlsBox.style.cssText = "display:flex;flex-direction:column;gap:7px;";

  const searchRow = document.createElement("div");
  searchRow.className = "k2c-search-row";

  const searchInput = document.createElement("input");
  searchInput.type = "search";
  searchInput.className = "k2c-search";
  searchInput.placeholder = "搜索画师 / 风格 / 触发词 / 文件名 / 原目录...";

  const installedToggle = document.createElement("button");
  installedToggle.className = "k2c-mini-btn";
  installedToggle.textContent = "仅已装";
  installedToggle.title = "仅显示本机已下载的 LoRA";

  const localToggle = document.createElement("button");
  localToggle.className = "k2c-mini-btn";
  localToggle.textContent = "仅新增";
  localToggle.title = "仅显示自动从你本机库里识别出的新 Krea 2 LoRA";

  const trigToggle = document.createElement("button");
  trigToggle.className = "k2c-mini-btn active";
  trigToggle.textContent = "自动写词";
  trigToggle.title = "开启后，点「+ 加入画布」时会自动把该 LoRA 的触发词追加到画布正面提示词框";

  const refreshBtn = document.createElement("button");
  refreshBtn.className = "k2c-mini-btn";
  refreshBtn.textContent = "🔄";
  refreshBtn.title = "重新扫描整个本机 LoRA 库（自动识别新下载的 Krea 2 LoRA）";

  searchRow.append(searchInput, installedToggle, localToggle, trigToggle, refreshBtn);

  const pillsBox = document.createElement("div");
  pillsBox.className = "k2c-pills";

  controlsBox.append(searchRow, pillsBox);
  header.append(titleRow, tabs, controlsBox);

  const body = document.createElement("div");
  body.className = "k2c-body";

  // Live HTML Active Canvas LoRA Stack Manager (100% immune to ComfyUI Nodes 2.0 / rgthree bugs)
  const stackMount = document.createElement("div");
  stackMount.style.cssText = "padding: 8px 12px 0; flex-shrink: 0;";

  function renderCanvasStackBar() {
    stackMount.innerHTML = "";
    if (activeTab !== "cards") {
      stackMount.style.display = "none";
      return;
    }
    const { found, items } = readCanvasLoraStack();
    if (!found) {
      stackMount.style.display = "none";
      return;
    }
    stackMount.style.display = "block";

    const box = document.createElement("div");
    box.className = "k2c-stack-box";

    const head = document.createElement("div");
    head.className = "k2c-stack-head";
    const kindLabel =
      found.kind === "krea2"
        ? "Krea2 多槽位加载器"
        : found.kind === "rgthree"
        ? "rgthree 权重加载器"
        : "单槽 LoRA 加载器";
    const hText = document.createElement("span");
    hText.textContent = `🎚️ 画布已挂 LoRA (${items.length}) · ${kindLabel}`;

    const hBtns = document.createElement("div");
    hBtns.className = "k2c-stack-head-btns";

    const syncBtn = document.createElement("button");
    syncBtn.className = "k2c-mini-btn";
    syncBtn.style.padding = "2px 6px";
    syncBtn.textContent = "↻";
    syncBtn.title = "从画布同步当前已挂 LoRA 状态";
    syncBtn.onclick = () => renderCanvasStackBar();
    hBtns.appendChild(syncBtn);

    if (items.length > 0) {
      const clearBtn = document.createElement("button");
      clearBtn.className = "k2c-stack-del";
      clearBtn.textContent = "清空";
      clearBtn.title = "清空画布加载器中的所有 LoRA";
      clearBtn.onclick = () => {
        if (found.kind === "krea2") {
          clearMultiLoraSlots(found.node);
        } else if (found.kind === "rgthree") {
          found.node.widgets = (found.node.widgets || []).filter(
            (w) => !w?.name?.startsWith("lora_")
          );
          if (typeof found.node.computeSize === "function" && Array.isArray(found.node.size)) {
            found.node.size[1] = Math.max(120, found.node.computeSize()[1]);
          }
          markNodeRedraw(found.node);
        } else if (found.kind === "native") {
          const loraW = (found.node.widgets || []).find((w) => w?.name === "lora_name");
          setWidgetVal(found.node, loraW, "None");
          found.node.mode = 4;
          markNodeRedraw(found.node);
        }
        renderCanvasStackBar();
        showToast("已清空画布中的 LoRA");
      };
      hBtns.appendChild(clearBtn);
    }

    head.append(hText, hBtns);
    box.appendChild(head);

    if (items.length === 0) {
      const tip = document.createElement("div");
      tip.style.cssText = "font-size:11px;opacity:0.74;";
      tip.textContent = "当前未挂载 LoRA，在下方点「+ 加入画布」即可添加，并可直接在此调权重或删除。";
      box.appendChild(tip);
    } else {
      for (const it of items) {
        const row = document.createElement("div");
        row.className = "k2c-stack-row" + (it.on ? "" : " off");

        const chk = document.createElement("input");
        chk.type = "checkbox";
        chk.className = "k2c-stack-chk";
        chk.checked = it.on;
        chk.title = "开关该 LoRA";
        chk.onchange = () => {
          if (it.kind === "krea2") {
            const { onW } = getMultiSlotWidgets(it.node, it.slotIdx);
            setWidgetVal(it.node, onW, chk.checked);
          } else if (it.kind === "rgthree" && it.widget?.value) {
            it.widget.value.on = chk.checked;
            it.widget.triggerDraw?.();
          } else if (it.kind === "native") {
            it.node.mode = chk.checked ? 0 : 4;
          }
          row.classList.toggle("off", !chk.checked);
          markNodeRedraw(it.node);
        };

        const shortName = it.lora.split(/[\\/]/).pop().replace(/\.safetensors$/i, "");
        const nameEl = document.createElement("div");
        nameEl.className = "k2c-stack-name";
        nameEl.textContent = it.slotIdx ? `#${it.slotIdx} ${shortName}` : shortName;
        nameEl.title = it.lora;

        const applyStrength = (rawVal) => {
          const v = Math.round(Number(rawVal) * 100) / 100;
          if (Number.isNaN(v)) return;
          if (it.kind === "krea2") {
            const { strW } = getMultiSlotWidgets(it.node, it.slotIdx);
            setWidgetVal(it.node, strW, v);
          } else if (it.kind === "rgthree" && it.widget?.value) {
            it.widget.value.strength = v;
            if (it.widget.value.strengthTwo != null) {
              it.widget.value.strengthTwo = v;
            }
            it.widget.triggerDraw?.();
          } else if (it.kind === "native") {
            const strW = (it.node.widgets || []).find((w) => w?.name === "strength_model");
            setWidgetVal(it.node, strW, v);
          }
          markNodeRedraw(it.node);
        };

        const slider = document.createElement("input");
        slider.type = "range";
        slider.className = "k2c-stack-slider";
        slider.min = "-2";
        slider.max = "2";
        slider.step = "0.05";
        slider.value = String(it.strength);

        const num = document.createElement("input");
        num.type = "number";
        num.className = "k2c-stack-num";
        num.step = "0.05";
        num.min = "-2";
        num.max = "2";
        num.value = String(Math.round(it.strength * 100) / 100);

        slider.oninput = () => {
          num.value = slider.value;
          applyStrength(slider.value);
        };
        num.onchange = () => {
          slider.value = num.value;
          applyStrength(num.value);
        };

        const delBtn = document.createElement("button");
        delBtn.className = "k2c-stack-del";
        delBtn.textContent = "🗑️";
        delBtn.title = "从画布移除该 LoRA";
        delBtn.onclick = () => {
          if (it.kind === "krea2") {
            removeMultiLoraSlotAndCompact(it.node, it.slotIdx);
          } else if (it.kind === "rgthree") {
            const idx = (it.node.widgets || []).indexOf(it.widget);
            if (idx >= 0) {
              it.node.widgets.splice(idx, 1);
            }
            if (typeof it.node.computeSize === "function" && Array.isArray(it.node.size)) {
              it.node.size[1] = Math.max(120, it.node.computeSize()[1]);
            }
            markNodeRedraw(it.node);
            renderCanvasStackBar();
          } else if (it.kind === "native") {
            const loraW = (it.node.widgets || []).find((w) => w?.name === "lora_name");
            setWidgetVal(it.node, loraW, "None");
            it.node.mode = 4;
            markNodeRedraw(it.node);
            renderCanvasStackBar();
          }
          showToast(`已移除 LoRA：${shortName}`);
        };

        row.append(chk, nameEl, slider, num, delBtn);
        box.appendChild(row);
      }
    }

    stackMount.appendChild(box);
  }

  stackListeners.clear();
  stackListeners.add(renderCanvasStackBar);
  root.addEventListener("mouseenter", () => {
    if (activeTab === "cards") renderCanvasStackBar();
  });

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

  const guideWrap = document.createElement("div");
  guideWrap.className = "k2c-guide-wrap";
  guideWrap.style.display = "none";

  const updateMount = document.createElement("div");
  updateMount.style.display = "none";

  function getDismissedVersion() {
    try {
      return localStorage.getItem(DISMISSED_UPDATE_KEY) || "";
    } catch {
      return "";
    }
  }

  function setDismissedVersion(ver) {
    try {
      localStorage.setItem(DISMISSED_UPDATE_KEY, ver || "");
    } catch {
      // ignore
    }
  }

  function renderUpdateBanner(info, { forceShow = false } = {}) {
    updateMount.innerHTML = "";
    if (!info || !info.has_update) {
      updateMount.style.display = "none";
      subEl.classList.remove("has-update");
      return;
    }

    const latestVer = info.latest_version || "";
    const curVer = info.current_version || currentData?.version || "2.4.0";
    subEl.classList.add("has-update");
    subEl.textContent = `🆕 v${latestVer} 可升级`;
    subEl.title = `当前 v${curVer}，发现新版 v${latestVer}（点击查看升级详情）`;

    if (!forceShow && getDismissedVersion() === latestVer) {
      updateMount.style.display = "none";
      return;
    }

    updateMount.style.display = "block";
    const banner = document.createElement("div");
    banner.className = "k2c-update-banner";

    const uHead = document.createElement("div");
    uHead.className = "k2c-update-head";
    const uTitle = document.createElement("span");
    uTitle.textContent = `🎉 发现新版本 v${latestVer}（当前 v${curVer}）`;
    const uClose = document.createElement("button");
    uClose.className = "k2c-mini-btn";
    uClose.style.padding = "1px 6px";
    uClose.textContent = "✕";
    uClose.title = "暂时收起";
    uClose.onclick = () => {
      updateMount.style.display = "none";
    };
    uHead.append(uTitle, uClose);
    banner.appendChild(uHead);

    if (info.release_notes) {
      const notes = document.createElement("div");
      notes.className = "k2c-update-notes";
      notes.textContent = info.release_notes;
      banner.appendChild(notes);
    }

    const uActs = document.createElement("div");
    uActs.className = "k2c-update-actions";

    const dlBtn = document.createElement("a");
    dlBtn.className = "k2c-btn k2c-btn-primary";
    dlBtn.href = info.download_url || info.release_url;
    dlBtn.target = "_blank";
    dlBtn.rel = "noopener noreferrer";
    dlBtn.textContent = "⬇️ 下载新版插件包 ↗";

    const relBtn = document.createElement("a");
    relBtn.className = "k2c-btn";
    relBtn.href = info.release_url;
    relBtn.target = "_blank";
    relBtn.rel = "noopener noreferrer";
    relBtn.textContent = "查看升级日志 ↗";

    const dismissBtn = document.createElement("button");
    dismissBtn.className = "k2c-btn";
    dismissBtn.style.flex = "0 0 auto";
    dismissBtn.textContent = "本版暂不提醒";
    dismissBtn.onclick = () => {
      setDismissedVersion(latestVer);
      updateMount.style.display = "none";
      showToast(`已忽略 v${latestVer} 提醒，下次发布更新版本时再提示`);
    };

    uActs.append(dlBtn, relBtn, dismissBtn);
    banner.appendChild(uActs);
    updateMount.appendChild(banner);
  }

  async function checkForUpdates({ force = false, interactive = false } = {}) {
    if (cachedUpdateInfo && !force) {
      renderUpdateBanner(cachedUpdateInfo, { forceShow: interactive });
      if (interactive && !cachedUpdateInfo.has_update) {
        showToast(
          cachedUpdateInfo.offline
            ? "暂无法连接 GitHub（不影响本地离线使用）"
            : `当前已是最新版本 v${cachedUpdateInfo.current_version}`
        );
      }
      return;
    }
    if (interactive) {
      showToast("正在检查 GitHub 最新版本...");
    }
    try {
      const url = force
        ? `/krea2_catalog/check_update?force=1&t=${Date.now()}`
        : `/krea2_catalog/check_update?t=${Date.now()}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const info = await res.json();
      cachedUpdateInfo = info;
      renderUpdateBanner(info, { forceShow: interactive });
      if (interactive) {
        if (info.offline) {
          showToast("暂无法连接 GitHub（不影响本地离线使用）");
        } else if (info.has_update) {
          showToast(`发现新版本 v${info.latest_version}！`);
        } else {
          showToast(`当前已是最新版本 v${info.current_version}`);
        }
      }
    } catch {
      if (interactive) {
        showToast("检查更新失败，请稍后重试（不影响离线使用）");
      }
    }
  }

  subEl.onclick = () => checkForUpdates({ force: true, interactive: true });

  root.append(header, updateMount, stackMount, body, pdfWrap, guideWrap);
  el.appendChild(root);

  function renderGuideTab(data) {
    guideWrap.innerHTML = "";
    const flowCard = document.createElement("div");
    flowCard.className = "k2c-guide-card";
    flowCard.innerHTML = `
      <h4>🧭 Krea 2 新手上手 + 自动识别 LoRA 全流程图</h4>
      <div style="font-size:11.5px;opacity:0.85;">点击下方流程图可全屏放大查看，也已随分享包保存为高清 PNG。</div>
    `;
    if (data?.has_flowchart) {
      const flowImg = document.createElement("img");
      flowImg.className = "k2c-flowchart-img";
      flowImg.src = `/krea2_catalog/flowchart?t=${Date.now()}`;
      flowImg.alt = "Krea2 新手上手流程图";
      flowImg.onclick = () =>
        openImageFullscreen("/krea2_catalog/flowchart", "Krea2 新手上手与图鉴插件使用流程图");
      flowCard.appendChild(flowImg);

      const openLink = document.createElement("a");
      openLink.className = "k2c-btn k2c-btn-primary";
      openLink.href = "/krea2_catalog/flowchart";
      openLink.target = "_blank";
      openLink.rel = "noopener noreferrer";
      openLink.textContent = "新窗口高清原图打开 ↗";
      flowCard.appendChild(openLink);
    }
    guideWrap.appendChild(flowCard);

    const stepCard = document.createElement("div");
    stepCard.className = "k2c-guide-card";
    stepCard.innerHTML = `
      <h4>✨ 后续新下载的 LoRA 怎么自动进图鉴？（v2.0 零搬家方案）</h4>
      <div>1️⃣ <b>照常放进你原本的 LoRA 库</b>（无论在 <code>models/loras/</code> 哪个子目录，或 <code>extra_model_paths.yaml</code> 外置盘，都<b>不用搬家、不用改名</b>）。</div>
      <div>2️⃣ 回到「交互图鉴」点右上角 <b>🔄 刷新</b>：插件直接读取 <code>.safetensors</code> 头部架构指纹，自动挑出 Krea 2 LoRA（自动过滤 SDXL / Flux / Wan 等无关模型），并按目录/关键词/规格<b>自动粗略分进 9 大类</b>。</div>
      <div>3️⃣ <b>同名图 & 触发词自动带出</b>：如果模型旁边有同名 <code>.jpg/.png/.webp</code> 或 <code>.info/.rgthree-info.json</code>，会自动显示封面和触发词。</div>
      <div>4️⃣ <b>随手微调不改原文件</b>：如果粗分不准，点卡片左上角分类标签即可 <b>1 秒改类</b>；点 <b>✏️</b> 可补中文备注、触发词，还能直接 <b>Ctrl+V 粘贴截图当封面</b>！</div>
    `;
    guideWrap.appendChild(stepCard);
  }

  function setTab(nextTab) {
    activeTab = nextTab;
    btnCards.classList.toggle("active", nextTab === "cards");
    btnPdf.classList.toggle("active", nextTab === "pdf");
    btnGuide.classList.toggle("active", nextTab === "guide");
    controlsBox.style.display = nextTab === "cards" ? "flex" : "none";
    body.style.display = nextTab === "cards" ? "block" : "none";
    pdfWrap.style.display = nextTab === "pdf" ? "flex" : "none";
    guideWrap.style.display = nextTab === "guide" ? "flex" : "none";
    if (nextTab === "pdf" && !pdfLoaded) {
      pdfFrame.src = "/krea2_catalog/pdf#view=FitH";
      pdfLoaded = true;
    }
    if (nextTab === "guide" && currentData) {
      renderGuideTab(currentData);
    }
    renderCanvasStackBar();
  }

  btnCards.onclick = () => setTab("cards");
  btnPdf.onclick = () => setTab("pdf");
  btnGuide.onclick = () => setTab("guide");

  function renderCards(data) {
    const categories = data.categories || DEFAULT_CATEGORIES;
    const q = query.trim().toLowerCase();
    const list = (data.entries || []).filter((e) => {
      if (activeCat !== "ALL" && e.category !== activeCat) return false;
      if (onlyInstalled && e.installed === false) return false;
      if (onlyLocal && e.source !== "local") return false;
      if (!q) return true;
      const hay = [
        e.index != null ? `#${String(e.index).padStart(2, "0")}` : "本地",
        e.title,
        e.description,
        e.tip,
        e.filename,
        e.folder || "",
        e.spec,
        e.category,
        ...(e.trigger_words || []),
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });

    body.innerHTML = "";
    const builtinInst = data.installed_builtin_count ?? 0;
    const builtinTot = data.builtin_total ?? 48;
    const localFound = data.local_discovered_count ?? 0;

    const countBar = document.createElement("div");
    countBar.style.cssText =
      "font-size:11px;opacity:0.74;margin-bottom:8px;display:flex;justify-content:space-between;gap:6px;flex-wrap:wrap;";
    countBar.innerHTML = `<span>显示 ${list.length} / ${data.total}（内置已装 ${builtinInst}/${builtinTot} · 本机新识别 ${localFound} 款）</span><span>点图放大 · 点词复制</span>`;
    body.appendChild(countBar);

    if (list.length === 0) {
      const empty = document.createElement("div");
      empty.style.cssText = "padding:32px 12px;text-align:center;opacity:0.7;line-height:1.6;";
      empty.textContent = onlyLocal
        ? "当前本机库中未发现内置 48 款以外的新 Krea 2 LoRA；下载新 LoRA 放到任意目录后点 🔄 即可自动识别。"
        : "没有匹配到相关 LoRA，换个关键词或关闭筛选开关试试。";
      body.appendChild(empty);
    } else {
      const grid = document.createElement("div");
      grid.className = "k2c-grid";

      for (const entry of list) {
        const isLocal = entry.source === "local";
        const card = document.createElement("div");
        card.className = isLocal ? "k2c-card k2c-card-local" : "k2c-card";

        const media = document.createElement("div");
        media.className = "k2c-media";
        media.onclick = () =>
          openLightbox(entry, categories, () => loadAndRender({ bypassCache: true }));

        if (entry.preview_url) {
          const img = document.createElement("img");
          img.loading = "lazy";
          img.src = entry.preview_url;
          img.alt = entry.title;
          img.onerror = () => {
            img.remove();
            media.insertBefore(createPlaceholderEl(entry, categories), media.firstChild);
          };
          media.appendChild(img);
        } else {
          media.appendChild(createPlaceholderEl(entry, categories));
        }

        const badges = document.createElement("div");
        badges.className = "k2c-badges";

        if (isLocal) {
          // 1-click inline category dropdown for auto-discovered LoRAs
          const quickSel = document.createElement("select");
          quickSel.className = "k2c-cat-select";
          quickSel.title = "点击直接修改该 LoRA 所属分类（不移动磁盘文件）";
          quickSel.onclick = (ev) => ev.stopPropagation();
          for (const c of categories) {
            const opt = document.createElement("option");
            opt.value = c.id;
            opt.textContent = `${c.short} ▾`;
            if (c.id === entry.category) opt.selected = true;
            quickSel.appendChild(opt);
          }
          quickSel.onchange = async (ev) => {
            ev.stopPropagation();
            try {
              await saveEntryOverride({
                entry_key: entry.entry_key,
                category: quickSel.value,
              });
              showToast(`已改归类至「${getCatShort(categories, quickSel.value)}」`);
              loadAndRender({ bypassCache: true });
            } catch (err) {
              showToast(`修改分类失败：${err.message}`);
            }
          };
          badges.appendChild(quickSel);
        } else {
          const numBadge = document.createElement("span");
          numBadge.className = "k2c-badge";
          numBadge.textContent = `#${String(entry.index).padStart(2, "0")} · ${getCatShort(categories, entry.category)}`;
          badges.appendChild(numBadge);
        }

        const rightBadges = document.createElement("div");
        rightBadges.style.cssText = "display:flex;gap:4px;align-items:center;";
        if (entry.is_turbo) {
          const tb = document.createElement("span");
          tb.className = "k2c-badge k2c-badge-turbo";
          tb.textContent = "Turbo";
          rightBadges.appendChild(tb);
        }
        const stBadge = document.createElement("span");
        if (isLocal) {
          stBadge.className = entry.forced_include
            ? "k2c-badge k2c-badge-forced"
            : "k2c-badge k2c-badge-local";
          stBadge.textContent = entry.forced_include ? "手动补录" : "自动识别";
        } else {
          stBadge.className =
            entry.installed !== false ? "k2c-badge k2c-badge-ok" : "k2c-badge k2c-badge-miss";
          stBadge.textContent = entry.installed !== false ? "已装" : "未装";
        }
        rightBadges.appendChild(stBadge);
        badges.appendChild(rightBadges);
        media.appendChild(badges);

        const info = document.createElement("div");
        info.className = "k2c-info";

        const tEl = document.createElement("div");
        tEl.className = "k2c-card-title";
        tEl.textContent = entry.title;
        info.appendChild(tEl);

        if (entry.folder) {
          const fEl = document.createElement("div");
          fEl.className = "k2c-folder-tag";
          fEl.textContent = `📁 ${entry.folder}`;
          info.appendChild(fEl);
        }

        const mEl = document.createElement("div");
        mEl.className = "k2c-meta";
        mEl.textContent = `${(entry.spec || "").replace(/`/g, "")} · 建议权重 ${entry.strength_min}～${entry.strength_max}`;

        const dEl = document.createElement("div");
        dEl.className = "k2c-desc";
        dEl.textContent = entry.description;

        const tipEl = document.createElement("div");
        tipEl.className = "k2c-tip";
        tipEl.textContent = entry.tip;

        info.append(mEl, dEl, tipEl);

        if (entry.trigger_words && entry.trigger_words.length > 0) {
          const trigWrap = document.createElement("div");
          trigWrap.className = "k2c-triggers";
          for (const tw of entry.trigger_words) {
            const chip = document.createElement("button");
            chip.className = "k2c-chip";
            chip.textContent = tw;
            chip.title = "左键复制触发词 · 右键直接写入画布正面提示词";
            chip.onclick = () => copyText(tw, "触发词");
            chip.oncontextmenu = (ev) => {
              ev.preventDefault();
              appendTriggersToCanvasPrompt([tw]);
            };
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
          addBtn.title = "一键加入当前画布的 rgthree 权重Lora加载器或原生 LoraLoader";
          addBtn.onclick = () => addLoraToCanvas(entry);
          actions.appendChild(addBtn);
        } else if (entry.civitai_url) {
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
        actions.appendChild(cpBtn);

        const editBtn = document.createElement("button");
        editBtn.className = "k2c-btn";
        editBtn.style.flex = "0 0 auto";
        editBtn.textContent = "✏️";
        editBtn.title = "编辑分类 / 触发词 / 备注 / 粘贴封面";
        editBtn.onclick = () =>
          openEditModal(entry, categories, () => loadAndRender({ bypassCache: true }));
        actions.appendChild(editBtn);

        if (entry.civitai_url) {
          const cLink = document.createElement("a");
          cLink.className = "k2c-btn";
          cLink.style.flex = "0 0 auto";
          cLink.href = entry.civitai_url;
          cLink.target = "_blank";
          cLink.rel = "noopener noreferrer";
          cLink.textContent = "C站 ↗";
          actions.appendChild(cLink);
        }

        info.appendChild(actions);
        card.append(media, info);
        grid.appendChild(card);
      }

      body.appendChild(grid);
    }

    // Auto-discovery guide & manual fallback button
    const autoBox = document.createElement("div");
    autoBox.className = "k2c-autodiscover-tip";
    const stats = data.scan_stats || {};
    autoBox.innerHTML = `
      <div><b>✨ v2.0 本机 LoRA 自动识别已启用</b>（本次扫描全库 ${stats.total_loras_in_library ?? 0} 个模型，耗时 ${stats.elapsed_ms ?? 0}ms）</div>
      <div>新下载的 Krea 2 LoRA <b>直接放你原本的 LoRA 文件夹即可（无需搬家、无需改名）</b>，点上方 <b>🔄</b> 会按架构指纹自动挑出并粗略分类；如果分类不准，点卡片左上角标签 <b>1 秒改类</b>，或点 <b>✏️</b> 补触发词 / <code>Ctrl+V</code> 粘贴封面。</div>
    `;
    const otherBtn = document.createElement("button");
    otherBtn.className = "k2c-btn";
    otherBtn.style.alignSelf = "flex-start";
    otherBtn.textContent = "🔎 没扫到某个冷门 LoRA / 恢复已隐藏卡片？手动补录";
    otherBtn.onclick = () => openOtherLorasModal(() => loadAndRender({ bypassCache: true }));
    autoBox.appendChild(otherBtn);
    body.appendChild(autoBox);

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

  function loadAndRender({ forceRescan = false, bypassCache = false } = {}) {
    body.innerHTML = `<div style="padding:28px;text-align:center;opacity:0.7;">正在扫描本机 LoRA 库并加载 Krea 2 图鉴...</div>`;
    fetchCatalog({ forceRescan, bypassCache })
      .then((data) => {
        currentData = data;
        const categories = data.categories || DEFAULT_CATEGORIES;
        const localCnt = data.local_discovered_count ?? 0;
        const builtinTot = data.builtin_total ?? 48;

        if (!cachedUpdateInfo?.has_update) {
          subEl.textContent =
            localCnt > 0
              ? `v${data.version || "2.4.0"} · ${builtinTot}内置 + ${localCnt}本机`
              : `v${data.version || "2.4.0"} · ${builtinTot}款 · 检查更新`;
        }
        btnCards.textContent = `🎨 图鉴 (${data.total})`;
        localToggle.textContent = localCnt > 0 ? `仅新增(${localCnt})` : "仅新增";

        // If current activeCat became empty/hidden, fall back to ALL before building pills
        if (
          activeCat !== "ALL" &&
          !data.entries.some((e) => e.category === activeCat)
        ) {
          activeCat = "ALL";
        }

        pillsBox.innerHTML = "";
        const pillItems = [{ id: "ALL", short: "全部" }, ...categories];
        for (const cat of pillItems) {
          const count =
            cat.id === "ALL"
              ? data.entries.length
              : data.entries.filter((e) => e.category === cat.id).length;
          // Hide empty optional auto-categories (01 / 09) until user actually has items in them
          if (cat.id !== "ALL" && count === 0 && (cat.id === "01_角色与IP" || cat.id === "09_其他Krea2")) {
            continue;
          }
          const pill = document.createElement("button");
          pill.className = "k2c-pill" + (cat.id === activeCat ? " active" : "");
          pill.textContent = `${cat.short} ${count}`;
          pill.onclick = () => {
            activeCat = cat.id;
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

        localToggle.onclick = () => {
          onlyLocal = !onlyLocal;
          localToggle.classList.toggle("active-local", onlyLocal);
          renderCards(currentData);
        };

        trigToggle.onclick = () => {
          autoWriteTriggers = !autoWriteTriggers;
          trigToggle.classList.toggle("active", autoWriteTriggers);
          showToast(
            autoWriteTriggers
              ? "已开启「自动写词」：加入 LoRA 时同步写入触发词到正面提示词"
              : "已关闭「自动写词」：仅加入 LoRA，不改动提示词"
          );
        };

        refreshBtn.onclick = () => {
          showToast("正在全库扫描 Krea 2 LoRA...");
          loadAndRender({ forceRescan: true, bypassCache: true });
        };

        renderCards(data);
        renderCanvasStackBar();
        if (activeTab === "guide") {
          renderGuideTab(data);
        }
        if (forceRescan) {
          showToast(
            `扫描完成：内置已装 ${data.installed_builtin_count}/${builtinTot} · 本机新识别 ${localCnt} 款（${data.scan_stats?.elapsed_ms ?? 0}ms）`
          );
        }
      })
      .catch((err) => {
        body.innerHTML = `<div style="padding:24px;color:#fca5a5;">加载图鉴失败：${err.message}</div>`;
      });
  }

  loadAndRender({ bypassCache: true });
  // Non-blocking background update check (uses 6h server cache, silent if offline)
  setTimeout(() => checkForUpdates({ force: false, interactive: false }), 900);
}

function attachCatalogLauncherToNode(node) {
  if (!node || !isSupportedLoraNode(node)) return;
  const nodeType = getNodeType(node);

  // Always apply Nodes 2.0 / WidgetLegacy hotfix on rgthree Power Lora Loader without mutating its widgets array
  if (nodeType === "Power Lora Loader (rgthree)") {
    patchRgthreePowerLoraLoader(node);
  }

  if (node.__k2cLauncherAttached) return;
  node.__k2cLauncherAttached = true;

  // Add clean non-serialized action buttons on Krea2MultiLoraLoader and native LoraLoader (NEVER mutate rgthree's custom widgets array!)
  if (nodeType !== "Power Lora Loader (rgthree)" && typeof node.addWidget === "function") {
    const existingBtn = (node.widgets || []).find((w) => w?.name === "k2c_open_catalog_btn");
    if (!existingBtn) {
      const btn = node.addWidget(
        "button",
        "📖 打开 Krea2 图鉴选 LoRA",
        null,
        () => {
          openCatalogSidebar(node);
        },
        { serialize: false }
      );
      if (btn) {
        btn.name = "k2c_open_catalog_btn";
        btn.label = "📖 打开 Krea2 图鉴选 LoRA";
        btn.serialize = false;
      }
    }
    if (nodeType === "Krea2MultiLoraLoader") {
      const existingClr = (node.widgets || []).find((w) => w?.name === "k2c_clear_loras_btn");
      if (!existingClr) {
        const clr = node.addWidget(
          "button",
          "🗑️ 清空全部 LoRA 槽位",
          null,
          () => {
            clearMultiLoraSlots(node);
            showToast("已清空全部 5 个 LoRA 槽位");
          },
          { serialize: false }
        );
        if (clr) {
          clr.name = "k2c_clear_loras_btn";
          clr.label = "🗑️ 清空全部 LoRA 槽位";
          clr.serialize = false;
        }
      }
    }
    if (typeof node.computeSize === "function" && Array.isArray(node.size)) {
      const computed = node.computeSize();
      node.size[1] = Math.max(node.size[1], computed[1]);
    }
  }

  // Right-click node menu entry (with per-slot quick delete on Krea2MultiLoraLoader)
  const origMenu = node.getExtraMenuOptions;
  node.getExtraMenuOptions = function (canvas, options) {
    if (typeof origMenu === "function") {
      origMenu.apply(this, arguments);
    }
    if (Array.isArray(options)) {
      const extras = [
        {
          content: "📖 打开 Krea2 图鉴选 LoRA（可调权重/删除）",
          callback: () => openCatalogSidebar(this),
        },
      ];
      if (getNodeType(this) === "Krea2MultiLoraLoader") {
        for (let i = 1; i <= MULTI_LORA_SLOTS; i++) {
          const { loraW } = getMultiSlotWidgets(this, i);
          if (loraW?.value && loraW.value !== "None") {
            const shortN = String(loraW.value).split(/[\\/]/).pop();
            extras.push({
              content: `🗑️ 删除槽位 ${i}：${shortN}`,
              callback: () => {
                removeMultiLoraSlotAndCompact(this, i);
                showToast(`已移除槽位 ${i}`);
              },
            });
          }
        }
        extras.push({
          content: "🗑️ 清空全部 LoRA 槽位",
          callback: () => {
            clearMultiLoraSlots(this);
            showToast("已清空全部 LoRA 槽位");
          },
        });
      }
      extras.push(null);
      options.unshift(...extras);
    }
  };
}

app.registerExtension({
  name: "Krea2.LoRA.Catalog",
  setup() {
    if (app.extensionManager?.registerSidebarTab) {
      app.extensionManager.registerSidebarTab({
        id: SIDEBAR_TAB_ID,
        icon: "pi pi-book",
        title: "Krea2 图鉴",
        tooltip: "Krea2 LoRA 视觉图鉴（全库自动识别 + 粗略分类 + 画布联动 + PDF 原表 + 新手流程）",
        type: "custom",
        render: (el) => {
          renderCatalogPanel(el);
        },
      });
    }

    // Add canvas blank-area right-click shortcut to open Krea2 图鉴
    const origCanvasMenu = globalThis.LGraphCanvas?.prototype?.getCanvasMenuOptions;
    if (typeof origCanvasMenu === "function" && !origCanvasMenu.__k2cWrapped) {
      const wrapped = function () {
        const opts = origCanvasMenu.apply(this, arguments) || [];
        opts.push(null, {
          content: "📖 打开 Krea2 LoRA 图鉴",
          callback: () => openCatalogSidebar(null),
        });
        return opts;
      };
      wrapped.__k2cWrapped = true;
      globalThis.LGraphCanvas.prototype.getCanvasMenuOptions = wrapped;
    }
  },
  nodeCreated(node) {
    // Defer slightly so rgthree Power Lora Loader finishes initializing its dynamic widgets
    setTimeout(() => attachCatalogLauncherToNode(node), 60);
  },
  loadedGraphNode(node) {
    setTimeout(() => attachCatalogLauncherToNode(node), 80);
  },
});
