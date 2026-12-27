"""ComfyUI-Krea2-LoRA-Catalog (v2.0.0)

Standalone, zero-dependency ComfyUI sidebar extension for browsing the
Krea 2 LoRA visual reference catalog:
- 48 curated built-in Krea 2 LoRAs + embedded PDF viewer + beginner flowchart
- Full-library automatic Krea 2 LoRA discovery via .safetensors architecture
  fingerprinting (no moving or renaming files required!)
- Automatic rough categorization into 9 intuitive categories + sidecar
  preview/info/metadata reading
- In-sidebar 1-click category correction, card editing & clipboard cover paste
  persisted cleanly in user_data/user_overrides.json
"""

from __future__ import annotations

import asyncio
import base64
import hashlib
import json
import os
import re
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path
from typing import Any
from aiohttp import web

import folder_paths
from server import PromptServer

try:
    from .scanner import (
        CATEGORIES,
        CATEGORY_DESC_MAP,
        IMAGE_EXTS,
        PLUGIN_VERSION,
        VALID_CATEGORY_IDS,
        ScanCache,
        classify_local_lora,
        default_strength_for_category,
        find_sidecar_image,
        fingerprint_safetensors,
        format_spec,
        normalize_stem_for_match,
        prettify_filename_title,
        read_sidecar_info,
    )
except ImportError:
    from scanner import (  # type: ignore
        CATEGORIES,
        CATEGORY_DESC_MAP,
        IMAGE_EXTS,
        PLUGIN_VERSION,
        VALID_CATEGORY_IDS,
        ScanCache,
        classify_local_lora,
        default_strength_for_category,
        find_sidecar_image,
        fingerprint_safetensors,
        format_spec,
        normalize_stem_for_match,
        prettify_filename_title,
        read_sidecar_info,
    )

PLUGIN_DIR = Path(__file__).resolve().parent
ASSETS_DIR = PLUGIN_DIR / "assets"
BUNDLED_PREVIEWS = ASSETS_DIR / "preview_images"
CATALOG_JSON = PLUGIN_DIR / "catalog_data.json"
USER_DATA_DIR = PLUGIN_DIR / "user_data"
USER_OVERRIDES_JSON = USER_DATA_DIR / "user_overrides.json"
USER_PREVIEWS_DIR = USER_DATA_DIR / "previews"
SCAN_CACHE_JSON = USER_DATA_DIR / "scan_cache.json"
UPDATE_CACHE_JSON = USER_DATA_DIR / "update_cache.json"
WEB_DIRECTORY = "./web"

GITHUB_REPO = "xih512750-cmd/Krea2-ComfyUI-Workflow"
UPDATE_CACHE_TTL_SEC = 6 * 3600  # 6 hours

NODE_CLASS_MAPPINGS = {}
NODE_DISPLAY_NAME_MAPPINGS = {}

MAX_UPLOAD_IMAGE_BYTES = 8 * 1024 * 1024  # 8 MB


class Krea2MultiLoraLoader:
    """Native-widget 5-slot Multi-LoRA Loader for Krea 2 (100% Classic & Nodes 2.0 compatible).

    Uses pure ComfyUI standard widgets (BOOLEAN / COMBO / FLOAT) instead of custom canvas
    hit-testing, completely avoiding the ComfyUI frontend / Nodes 2.0 unresponsive strength
    and undeletable row bugs affecting legacy custom-drawn LoRA loaders.
    """

    CATEGORY = "Krea2 图鉴"
    FUNCTION = "load_loras"
    RETURN_TYPES = ("MODEL", "CLIP")
    RETURN_NAMES = ("MODEL", "CLIP")
    SLOT_COUNT = 5
    MAX_CACHE_ITEMS = 8

    def __init__(self):
        self._lora_cache: dict[str, Any] = {}

    @classmethod
    def INPUT_TYPES(cls):
        try:
            lora_list = list(folder_paths.get_filename_list("loras"))
        except Exception:
            lora_list = []
        lora_choices = ["None"] + lora_list
        required: dict[str, Any] = {
            "model": ("MODEL",),
        }
        for i in range(1, cls.SLOT_COUNT + 1):
            required[f"lora_{i}_on"] = ("BOOLEAN", {"default": False})
            required[f"lora_{i}"] = (lora_choices, {"default": "None"})
            required[f"strength_{i}"] = (
                "FLOAT",
                {"default": 0.6, "min": -2.0, "max": 2.0, "step": 0.05, "round": 0.01},
            )
        return {
            "required": required,
            "optional": {
                "clip": ("CLIP",),
            },
        }

    def _get_loaded_lora(self, lora_name: str):
        import comfy.utils  # lazy import so standalone unit tests work without torch

        lora_path = folder_paths.get_full_path("loras", lora_name)
        if not lora_path:
            raise FileNotFoundError(f"[Krea2MultiLoraLoader] LoRA 文件未找到: {lora_name}")
        cached = self._lora_cache.get(lora_path)
        if cached is not None:
            return cached
        lora = comfy.utils.load_torch_file(lora_path, safe_load=True)
        if len(self._lora_cache) >= self.MAX_CACHE_ITEMS:
            oldest_key = next(iter(self._lora_cache))
            self._lora_cache.pop(oldest_key, None)
        self._lora_cache[lora_path] = lora
        return lora

    def load_loras(self, model, clip=None, **kwargs):
        import comfy.sd  # lazy import

        cur_model = model
        cur_clip = clip
        for i in range(1, self.SLOT_COUNT + 1):
            enabled = bool(kwargs.get(f"lora_{i}_on", False))
            lora_name = kwargs.get(f"lora_{i}", "None")
            try:
                strength = float(kwargs.get(f"strength_{i}", 0.0))
            except Exception:
                strength = 0.0
            if not enabled or not lora_name or lora_name == "None" or abs(strength) < 1e-6:
                continue
            lora = self._get_loaded_lora(str(lora_name))
            strength_clip = strength if cur_clip is not None else 0.0
            cur_model, cur_clip = comfy.sd.load_lora_for_models(
                cur_model, cur_clip, lora, strength, strength_clip
            )
        return (cur_model, cur_clip)


NODE_CLASS_MAPPINGS["Krea2MultiLoraLoader"] = Krea2MultiLoraLoader
NODE_DISPLAY_NAME_MAPPINGS["Krea2MultiLoraLoader"] = "Krea2 多 LoRA 权重加载器（图鉴联动·防卡死）"


def _find_krea2_root() -> Path | None:
    """Optional fallback: locate models/loras/3d渲染2d via ComfyUI folder_paths."""
    for base in folder_paths.get_folder_paths("loras"):
        cand = Path(base) / "3d渲染2d"
        if cand.is_dir():
            return cand
    return None


def _find_pdf_path() -> Path | None:
    preferred_name = "Krea2_3d渲染2d_LoRA视觉参考与使用总表_歳歳念知音.pdf"
    if (ASSETS_DIR / preferred_name).is_file():
        return ASSETS_DIR / preferred_name
    for p in sorted(ASSETS_DIR.glob("*.pdf")):
        return p
    root = _find_krea2_root()
    if root is not None:
        if (root / preferred_name).is_file():
            return root / preferred_name
        for p in sorted(root.glob("*.pdf")):
            return p
    return None


def _find_flowchart_path() -> Path | None:
    for name in ("beginner_flowchart.png", "Krea2_新手上手流程图.png"):
        p = ASSETS_DIR / name
        if p.is_file():
            return p
    return None


def _find_preview_image(safe_name: str) -> Path | None:
    """Resolve bundled preview image strictly by basename."""
    candidates = [BUNDLED_PREVIEWS]
    root = _find_krea2_root()
    if root is not None:
        candidates.append(root / "_preview_images")

    for base_dir in candidates:
        if not base_dir.is_dir():
            continue
        base_resolved = base_dir.resolve()
        target = (base_resolved / safe_name).resolve()
        try:
            target.relative_to(base_resolved)
        except ValueError:
            continue
        if target.is_file():
            return target
    return None


def _load_user_overrides() -> dict[str, dict[str, Any]]:
    if not USER_OVERRIDES_JSON.is_file():
        return {}
    try:
        raw = json.loads(USER_OVERRIDES_JSON.read_text(encoding="utf-8"))
        if isinstance(raw, dict):
            entries = raw.get("entries", raw)
            if isinstance(entries, dict):
                return {k: v for k, v in entries.items() if isinstance(v, dict)}
    except Exception:
        pass
    return {}


def _save_user_overrides(entries: dict[str, dict[str, Any]]) -> None:
    USER_DATA_DIR.mkdir(parents=True, exist_ok=True)
    payload = {
        "schema": 2,
        "updated_at": int(time.time()),
        "entries": entries,
    }
    tmp = USER_OVERRIDES_JSON.with_suffix(".tmp")
    tmp.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    tmp.replace(USER_OVERRIDES_JSON)


def _list_all_loras(force_refresh: bool = False) -> list[str]:
    """Get all LoRA relative paths registered in ComfyUI (including extra_model_paths)."""
    if force_refresh:
        try:
            # Clear ComfyUI's internal filename cache for "loras" if present so new subfolders show immediately
            cache = getattr(folder_paths, "filename_list_cache", None)
            if isinstance(cache, dict):
                cache.pop("loras", None)
        except Exception:
            pass
    try:
        return list(folder_paths.get_filename_list("loras"))
    except Exception:
        return []


def _resolve_lora_full_path(rel_path: str) -> Path | None:
    try:
        full = folder_paths.get_full_path("loras", rel_path)
        if full:
            p = Path(full)
            if p.is_file():
                return p
    except Exception:
        pass
    # Fallback: check each loras folder directly (handles separator variations)
    norm_rel = rel_path.replace("\\", "/")
    for base in folder_paths.get_folder_paths("loras"):
        cand = Path(base) / norm_rel
        if cand.is_file():
            return cand
    return None


def _build_local_lora_lookup(lora_list: list[str]) -> tuple[dict[str, str], dict[str, str]]:
    """Return (exact_lower_basename -> rel_path, normalized_stem -> rel_path)."""
    exact_map: dict[str, str] = {}
    fuzzy_map: dict[str, str] = {}
    for rel in lora_list:
        base = os.path.basename(rel).lower()
        if base not in exact_map or "3d渲染2d" in rel:
            exact_map[base] = rel
        norm = normalize_stem_for_match(base)
        if norm and (norm not in fuzzy_map or "3d渲染2d" in rel):
            fuzzy_map[norm] = rel
    return exact_map, fuzzy_map


def _apply_override(entry: dict[str, Any], override: dict[str, Any]) -> None:
    """Apply persisted user edits onto a catalog entry in-place."""
    if not override:
        return
    entry["has_override"] = True
    cat = override.get("category")
    if isinstance(cat, str) and cat in VALID_CATEGORY_IDS:
        entry["category"] = cat
        entry["category_desc"] = CATEGORY_DESC_MAP.get(cat, "")
    if isinstance(override.get("title"), str) and override["title"].strip():
        entry["title"] = override["title"].strip()
    if isinstance(override.get("description"), str):
        entry["description"] = override["description"].strip()
    if isinstance(override.get("tip"), str):
        entry["tip"] = override["tip"].strip()
    if isinstance(override.get("trigger_words"), list):
        entry["trigger_words"] = [str(x).strip() for x in override["trigger_words"] if str(x).strip()]
    if isinstance(override.get("civitai_url"), str):
        entry["civitai_url"] = override["civitai_url"].strip()
    for field in ("strength_min", "strength_max", "strength_default"):
        val = override.get(field)
        if isinstance(val, (int, float)):
            entry[field] = float(val)
    custom_img = override.get("user_preview_image")
    if isinstance(custom_img, str) and custom_img:
        safe = os.path.basename(custom_img)
        if safe == custom_img and (USER_PREVIEWS_DIR / safe).is_file():
            entry["preview_url"] = f"/krea2_catalog/user_img/{urllib.parse.quote(safe)}"
            entry["has_preview"] = True


def _build_local_entry(
    rel_path: str,
    full_path: Path,
    fp: dict[str, Any],
    sidecar: dict[str, Any],
    entry_key: str,
    forced: bool = False,
) -> dict[str, Any]:
    filename = os.path.basename(rel_path)
    norm_rel = rel_path.replace("\\", "/")
    folder_display = "/".join(norm_rel.split("/")[:-1]) or "根目录"

    meta = fp.get("meta") if isinstance(fp.get("meta"), dict) else {}
    title = (
        sidecar.get("title")
        or meta.get("title")
        or prettify_filename_title(filename)
    )

    cat_id, cat_reason = classify_local_lora(rel_path, title, sidecar, fp)
    s_min_def, s_max_def, s_val_def = default_strength_for_category(cat_id, f"{title} {filename}")

    strength_min = sidecar.get("strength_min") if sidecar.get("strength_min") is not None else s_min_def
    strength_max = sidecar.get("strength_max") if sidecar.get("strength_max") is not None else s_max_def
    strength_default = sidecar.get("strength_default") if sidecar.get("strength_default") is not None else s_val_def

    # Merge trigger words (sidecar first, then safetensors metadata)
    triggers: list[str] = []
    seen_t: set[str] = set()
    for src in (sidecar.get("trigger_words") or [], meta.get("trigger_words") or []):
        for tw in src:
            s = str(tw).strip()
            if s and s.lower() not in seen_t:
                seen_t.add(s.lower())
                triggers.append(s)

    description = sidecar.get("description") or ""
    if not description:
        description = f"自动从本机 LoRA 库识别（原位置：{folder_display}）。{cat_reason}。"

    if sidecar.get("tip"):
        tip = sidecar["tip"]
    elif triggers:
        tip = f"自动提取触发词：{', '.join(triggers[:4])}"
    else:
        tip = f"{cat_reason}（可点 ✏️ 补充中文备注、触发词或粘贴封面）"

    sidecar_img = find_sidecar_image(full_path)
    if sidecar_img is not None:
        preview_url = f"/krea2_catalog/local_img?rel={urllib.parse.quote(rel_path)}"
        has_preview = True
    else:
        preview_url = ""
        has_preview = False

    detect_map = {
        "architecture_txtfusion": "Krea2 架构指纹 (txtfusion)",
        "architecture_dim6144": "Krea2 架构指纹 (6144维)",
        "metadata_krea2": "文件元数据识别",
        "sidecar_krea2": "伴生说明识别",
        "path_hint": "路径/命名识别",
    }
    detect_label = "手动补录" if forced else detect_map.get(fp.get("detect_method", ""), "本机识别")

    return {
        "entry_key": entry_key,
        "source": "local",
        "index": None,
        "category": cat_id,
        "category_desc": CATEGORY_DESC_MAP.get(cat_id, ""),
        "preview_image": "",
        "preview_url": preview_url,
        "has_preview": has_preview,
        "filename": filename,
        "rel_path": rel_path,
        "local_rel_path": rel_path,
        "folder": folder_display,
        "installed": True,
        "spec": format_spec(fp.get("rank"), int(fp.get("size_mb") or 0), bool(fp.get("is_turbo"))),
        "is_turbo": bool(fp.get("is_turbo")),
        "civitai_url": sidecar.get("civitai_url") or "",
        "title": title,
        "description": description,
        "tip": tip,
        "trigger_words": triggers,
        "strength_min": strength_min,
        "strength_max": strength_max,
        "strength_default": strength_default,
        "detect_method": fp.get("detect_method", ""),
        "detect_label": detect_label,
        "auto_category_reason": cat_reason,
        "has_override": False,
        "forced_include": forced,
    }


def build_catalog_payload(force_refresh: bool = False, include_hidden: bool = False) -> dict[str, Any]:
    """Assemble full catalog payload: built-in 48 + auto-discovered local Krea 2 LoRAs."""
    t0 = time.perf_counter()
    if not CATALOG_JSON.is_file():
        raise FileNotFoundError("catalog_data.json not found")

    data = json.loads(CATALOG_JSON.read_text(encoding="utf-8"))
    overrides = _load_user_overrides()
    lora_list = _list_all_loras(force_refresh=force_refresh)
    exact_map, fuzzy_map = _build_local_lora_lookup(lora_list)

    matched_rel_paths: set[str] = set()
    entries: list[dict[str, Any]] = []
    installed_builtin_count = 0

    # 1. Process curated built-in 48 entries
    for raw_entry in data.get("entries", []):
        entry = dict(raw_entry)
        fname = str(entry.get("filename", ""))
        fname_l = fname.lower()
        entry_key = f"builtin:{fname_l}"
        entry["entry_key"] = entry_key
        entry["source"] = "builtin"
        entry["has_override"] = False

        local_rel = exact_map.get(fname_l)
        match_mode = "exact"
        if not local_rel:
            norm = normalize_stem_for_match(fname)
            if norm and norm in fuzzy_map:
                local_rel = fuzzy_map[norm]
                match_mode = "fuzzy"

        if local_rel:
            entry["installed"] = True
            entry["local_rel_path"] = local_rel
            entry["folder"] = "/".join(local_rel.replace("\\", "/").split("/")[:-1]) or "根目录"
            entry["match_mode"] = match_mode
            matched_rel_paths.add(local_rel)
            installed_builtin_count += 1
        else:
            entry["installed"] = False
            entry["local_rel_path"] = entry.get("rel_path", fname)
            entry["folder"] = ""
            entry["match_mode"] = "none"

        prev_name = str(entry.get("preview_image", ""))
        entry["preview_url"] = f"/krea2_catalog/img/{urllib.parse.quote(prev_name)}" if prev_name else ""
        entry["has_preview"] = bool(prev_name)

        ov = overrides.get(entry_key, {})
        if ov.get("hidden") and not include_hidden:
            continue
        _apply_override(entry, ov)
        entries.append(entry)

    # 2. Auto-discover local Krea 2 LoRAs across the user's entire LoRA library
    scan_cache = ScanCache(SCAN_CACHE_JSON)
    cache_hits = 0
    scanned_count = 0
    local_entries: list[dict[str, Any]] = []
    valid_rel_set = set(lora_list)

    for rel_path in lora_list:
        if rel_path in matched_rel_paths:
            continue
        ext = os.path.splitext(rel_path)[1].lower()
        if ext not in (".safetensors", ".pt", ".ckpt"):
            continue

        entry_key = f"local:{rel_path.replace(os.sep, '/').lower()}"
        ov = overrides.get(entry_key, {})
        if ov.get("hidden") and not include_hidden:
            continue
        forced = bool(ov.get("force_include"))

        full_path = _resolve_lora_full_path(rel_path)
        if full_path is None:
            continue

        try:
            st = full_path.stat()
            mtime_ns, size = st.st_mtime_ns, st.st_size
        except Exception:
            continue

        scanned_count += 1
        fp = None if force_refresh else scan_cache.get(rel_path, mtime_ns, size)
        sidecar: dict[str, Any] | None = None

        if fp is not None:
            cache_hits += 1
        else:
            sidecar = read_sidecar_info(full_path)
            fp = fingerprint_safetensors(full_path, rel_path, sidecar=sidecar)
            scan_cache.set(rel_path, mtime_ns, size, fp)

        if not fp.get("is_krea2") and not forced:
            continue

        if sidecar is None:
            sidecar = read_sidecar_info(full_path)

        local_entry = _build_local_entry(
            rel_path=rel_path,
            full_path=full_path,
            fp=fp,
            sidecar=sidecar,
            entry_key=entry_key,
            forced=forced,
        )
        _apply_override(local_entry, ov)
        local_entries.append(local_entry)

    scan_cache.prune(valid_rel_set)
    scan_cache.save()

    # Sort local entries nicely: by category, then title
    local_entries.sort(key=lambda e: (e.get("category", "99"), str(e.get("title", "")).lower()))
    entries.extend(local_entries)

    elapsed_ms = round((time.perf_counter() - t0) * 1000, 1)
    pdf_path = _find_pdf_path()
    flowchart_path = _find_flowchart_path()

    builtin_total = len(data.get("entries", []))
    local_count = len(local_entries)

    data["version"] = PLUGIN_VERSION
    data["categories"] = CATEGORIES
    data["entries"] = entries
    data["builtin_total"] = builtin_total
    data["local_discovered_count"] = local_count
    data["total"] = len(entries)
    data["installed_builtin_count"] = installed_builtin_count
    data["installed_count"] = installed_builtin_count + local_count
    data["has_pdf"] = pdf_path is not None
    if pdf_path is not None:
        data["pdf_filename"] = pdf_path.name
    data["has_flowchart"] = flowchart_path is not None
    data["scan_stats"] = {
        "total_loras_in_library": len(lora_list),
        "scanned_other_loras": scanned_count,
        "krea2_local_found": local_count,
        "cache_hits": cache_hits,
        "elapsed_ms": elapsed_ms,
    }
    return data


def list_unmatched_local_loras() -> list[dict[str, Any]]:
    """Return local LoRAs NOT currently shown in the catalog (for optional manual add)."""
    catalog = build_catalog_payload(force_refresh=False, include_hidden=False)
    shown_paths = {
        str(e.get("local_rel_path", "")).replace("\\", "/").lower()
        for e in catalog.get("entries", [])
        if e.get("installed")
    }
    overrides = _load_user_overrides()
    scan_cache = ScanCache(SCAN_CACHE_JSON)
    lora_list = _list_all_loras(force_refresh=False)

    items: list[dict[str, Any]] = []
    for rel_path in lora_list:
        norm_l = rel_path.replace("\\", "/").lower()
        if norm_l in shown_paths:
            continue
        ext = os.path.splitext(rel_path)[1].lower()
        if ext not in (".safetensors", ".pt", ".ckpt"):
            continue
        entry_key = f"local:{norm_l}"
        ov = overrides.get(entry_key, {})
        cached = scan_cache.data.get(rel_path, {}).get("fp", {})
        folder = "/".join(rel_path.replace("\\", "/").split("/")[:-1]) or "根目录"
        items.append(
            {
                "entry_key": entry_key,
                "rel_path": rel_path,
                "filename": os.path.basename(rel_path),
                "folder": folder,
                "arch_label": cached.get("arch_label", "未扫描"),
                "size_mb": cached.get("size_mb", 0),
                "hidden": bool(ov.get("hidden")),
            }
        )
    items.sort(key=lambda x: (not x["hidden"], x["folder"].lower(), x["filename"].lower()))
    return items


def _detect_image_ext(raw_bytes: bytes) -> str | None:
    if raw_bytes.startswith(b"\x89PNG\r\n\x1a\n"):
        return ".png"
    if raw_bytes.startswith(b"\xff\xd8\xff"):
        return ".jpg"
    if raw_bytes[:4] == b"RIFF" and raw_bytes[8:12] == b"WEBP":
        return ".webp"
    return None


def _parse_semver(ver: str) -> tuple[int, ...]:
    """Parse version strings like 'v2.3.0' or '2.10.1' into comparable integer tuples."""
    cleaned = str(ver or "").strip().lstrip("vV")
    nums = [int(x) for x in re.findall(r"\d+", cleaned)[:4]]
    return tuple(nums) if nums else (0,)


def _is_newer_version(latest: str, current: str) -> bool:
    a = _parse_semver(latest)
    b = _parse_semver(current)
    max_len = max(len(a), len(b))
    a_pad = a + (0,) * (max_len - len(a))
    b_pad = b + (0,) * (max_len - len(b))
    return a_pad > b_pad


def _clean_release_summary(body: str, max_chars: int = 420) -> str:
    if not body:
        return ""
    lines = []
    for raw in body.splitlines():
        s = raw.strip()
        if not s or s.startswith(">") or s.startswith("---"):
            continue
        # Strip markdown links [text](url) -> text
        s = re.sub(r"\[([^\]]+)\]\([^)]+\)", r"\1", s)
        s = re.sub(r"[#*_`]+", "", s).strip()
        if s:
            lines.append(s)
        if sum(len(x) for x in lines) >= max_chars:
            break
    summary = "\n".join(lines)
    if len(summary) > max_chars:
        summary = summary[:max_chars].rstrip() + "..."
    return summary


def _fetch_latest_release_sync(timeout: float = 5.0) -> dict[str, Any]:
    """Check GitHub latest release via API, falling back to /releases/latest redirect on rate-limit."""
    headers = {
        "Accept": "application/vnd.github+json",
        "User-Agent": f"ComfyUI-Krea2-LoRA-Catalog/{PLUGIN_VERSION}",
    }
    api_url = f"https://api.github.com/repos/{GITHUB_REPO}/releases/latest"
    fallback_release_url = f"https://github.com/{GITHUB_REPO}/releases/latest"

    # 1. Primary: GitHub Releases API (gives version, title, notes & direct plugin zip asset link)
    try:
        req = urllib.request.Request(api_url, headers=headers)
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            data = json.loads(resp.read().decode("utf-8", errors="ignore"))
        tag = str(data.get("tag_name") or "").strip()
        if tag:
            download_url = ""
            for asset in data.get("assets") or []:
                aname = str(asset.get("name") or "")
                if aname.startswith("ComfyUI-Krea2-LoRA-Catalog") and aname.endswith(".zip"):
                    download_url = str(asset.get("browser_download_url") or "")
                    break
            rel_url = str(data.get("html_url") or fallback_release_url)
            return {
                "ok": True,
                "offline": False,
                "latest_version": tag.lstrip("vV"),
                "latest_tag": tag,
                "release_title": str(data.get("name") or tag),
                "release_notes": _clean_release_summary(str(data.get("body") or "")),
                "release_url": rel_url,
                "download_url": download_url or rel_url,
                "source": "github_api",
            }
    except urllib.error.HTTPError as exc:
        # 403/429 anonymous API rate-limit -> fall through to redirect check
        if exc.code not in (403, 429):
            pass
    except Exception:
        pass

    # 2. Fallback: HTTP redirect on /releases/latest -> /releases/tag/vX.Y.Z (zero API rate limit!)
    try:
        req2 = urllib.request.Request(
            fallback_release_url,
            headers={"User-Agent": headers["User-Agent"]},
        )
        with urllib.request.urlopen(req2, timeout=timeout) as resp2:
            final_url = str(resp2.geturl() or "")
        m = re.search(r"/releases/tag/([^/?#]+)", final_url)
        if m:
            tag = urllib.parse.unquote(m.group(1)).strip()
            return {
                "ok": True,
                "offline": False,
                "latest_version": tag.lstrip("vV"),
                "latest_tag": tag,
                "release_title": f"新版本 {tag}",
                "release_notes": "点击下方按钮前往 GitHub 查看完整更新说明与下载新版插件包。",
                "release_url": final_url,
                "download_url": final_url,
                "source": "github_redirect",
            }
    except Exception:
        pass

    return {
        "ok": False,
        "offline": True,
        "latest_version": PLUGIN_VERSION,
        "latest_tag": f"v{PLUGIN_VERSION}",
        "release_title": "",
        "release_notes": "",
        "release_url": fallback_release_url,
        "download_url": fallback_release_url,
        "source": "offline",
    }


def check_plugin_update_sync(force: bool = False) -> dict[str, Any]:
    """Return cached or freshly fetched update status for ComfyUI-Krea2-LoRA-Catalog."""
    now = int(time.time())
    if not force and UPDATE_CACHE_JSON.is_file():
        try:
            cached = json.loads(UPDATE_CACHE_JSON.read_text(encoding="utf-8"))
            if (
                isinstance(cached, dict)
                and cached.get("checked_at")
                and (now - int(cached["checked_at"])) < UPDATE_CACHE_TTL_SEC
                and not cached.get("offline")
            ):
                latest = str(cached.get("latest_version") or PLUGIN_VERSION)
                return {
                    **cached,
                    "current_version": PLUGIN_VERSION,
                    "has_update": _is_newer_version(latest, PLUGIN_VERSION),
                    "from_cache": True,
                }
        except Exception:
            pass

    info = _fetch_latest_release_sync(timeout=5.0)
    latest = str(info.get("latest_version") or PLUGIN_VERSION)
    result = {
        **info,
        "current_version": PLUGIN_VERSION,
        "has_update": (not info.get("offline")) and _is_newer_version(latest, PLUGIN_VERSION),
        "checked_at": now,
        "from_cache": False,
    }
    if not info.get("offline"):
        try:
            USER_DATA_DIR.mkdir(parents=True, exist_ok=True)
            tmp = UPDATE_CACHE_JSON.with_suffix(".tmp")
            tmp.write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")
            tmp.replace(UPDATE_CACHE_JSON)
        except Exception:
            pass
    return result


routes = PromptServer.instance.routes


@routes.get("/krea2_catalog/check_update")
async def api_krea2_check_update(request):
    force = request.query.get("force", "") in ("1", "true", "yes")
    try:
        res = await asyncio.to_thread(check_plugin_update_sync, force)
        return web.json_response(res)
    except Exception as exc:
        return web.json_response(
            {
                "ok": False,
                "offline": True,
                "current_version": PLUGIN_VERSION,
                "latest_version": PLUGIN_VERSION,
                "has_update": False,
                "error": str(exc),
            }
        )


@routes.get("/krea2_catalog/data")
async def api_krea2_catalog_data(request):
    force_refresh = request.query.get("refresh", "") in ("1", "true", "yes")
    try:
        payload = build_catalog_payload(force_refresh=force_refresh)
        return web.json_response(payload)
    except FileNotFoundError as exc:
        return web.json_response({"error": str(exc)}, status=404)
    except Exception as exc:
        return web.json_response({"error": str(exc)}, status=500)


@routes.get("/krea2_catalog/other_loras")
async def api_krea2_other_loras(request):
    try:
        return web.json_response({"items": list_unmatched_local_loras()})
    except Exception as exc:
        return web.json_response({"error": str(exc)}, status=500)


@routes.post("/krea2_catalog/override")
async def api_krea2_override(request):
    try:
        body = await request.json()
    except Exception:
        return web.json_response({"error": "invalid json"}, status=400)

    entry_key = str(body.get("entry_key", "")).strip()
    if not entry_key or not (entry_key.startswith("builtin:") or entry_key.startswith("local:")):
        return web.json_response({"error": "invalid entry_key"}, status=400)

    overrides = _load_user_overrides()

    if body.get("reset"):
        overrides.pop(entry_key, None)
        _save_user_overrides(overrides)
        return web.json_response({"ok": True, "entry_key": entry_key, "reset": True})

    cur = dict(overrides.get(entry_key, {}))

    if "category" in body:
        cat = str(body["category"]).strip()
        if cat in VALID_CATEGORY_IDS:
            cur["category"] = cat
    if "title" in body:
        cur["title"] = str(body["title"]).strip()
    if "description" in body:
        cur["description"] = str(body["description"]).strip()
    if "tip" in body:
        cur["tip"] = str(body["tip"]).strip()
    if "civitai_url" in body:
        cur["civitai_url"] = str(body["civitai_url"]).strip()
    if "trigger_words" in body:
        tw = body["trigger_words"]
        if isinstance(tw, str):
            tw = [x.strip() for x in tw.replace("，", ",").split(",") if x.strip()]
        elif isinstance(tw, list):
            tw = [str(x).strip() for x in tw if str(x).strip()]
        else:
            tw = []
        cur["trigger_words"] = tw
    for field in ("strength_min", "strength_max", "strength_default"):
        if field in body and body[field] not in ("", None):
            try:
                cur[field] = round(float(body[field]), 2)
            except Exception:
                pass
    if "hidden" in body:
        cur["hidden"] = bool(body["hidden"])
    if "force_include" in body:
        cur["force_include"] = bool(body["force_include"])
        if cur["force_include"]:
            cur["hidden"] = False

    overrides[entry_key] = cur
    _save_user_overrides(overrides)
    return web.json_response({"ok": True, "entry_key": entry_key, "override": cur})


@routes.post("/krea2_catalog/upload_preview")
async def api_krea2_upload_preview(request):
    try:
        body = await request.json()
    except Exception:
        return web.json_response({"error": "invalid json"}, status=400)

    entry_key = str(body.get("entry_key", "")).strip()
    data_url = str(body.get("image_data", "")).strip()
    if not entry_key or not (entry_key.startswith("builtin:") or entry_key.startswith("local:")):
        return web.json_response({"error": "invalid entry_key"}, status=400)
    if not data_url:
        return web.json_response({"error": "missing image_data"}, status=400)

    if "," in data_url and data_url.startswith("data:"):
        data_url = data_url.split(",", 1)[1]

    try:
        raw_bytes = base64.b64decode(data_url, validate=True)
    except Exception:
        return web.json_response({"error": "invalid base64 image"}, status=400)

    if len(raw_bytes) > MAX_UPLOAD_IMAGE_BYTES:
        return web.json_response({"error": "image too large (max 8MB)"}, status=413)

    ext = _detect_image_ext(raw_bytes)
    if ext is None:
        return web.json_response({"error": "unsupported image format (only PNG/JPEG/WebP)"}, status=400)

    USER_PREVIEWS_DIR.mkdir(parents=True, exist_ok=True)
    digest = hashlib.sha1(entry_key.encode("utf-8")).hexdigest()[:16]
    ts = int(time.time())
    out_name = f"cover_{digest}_{ts}{ext}"

    # Remove older custom cover for same entry_key
    for old in USER_PREVIEWS_DIR.glob(f"cover_{digest}_*"):
        try:
            old.unlink()
        except Exception:
            pass

    (USER_PREVIEWS_DIR / out_name).write_bytes(raw_bytes)

    overrides = _load_user_overrides()
    cur = dict(overrides.get(entry_key, {}))
    cur["user_preview_image"] = out_name
    overrides[entry_key] = cur
    _save_user_overrides(overrides)

    return web.json_response(
        {
            "ok": True,
            "preview_url": f"/krea2_catalog/user_img/{urllib.parse.quote(out_name)}",
        }
    )


@routes.get("/krea2_catalog/img/{filename}")
async def api_krea2_catalog_img(request):
    raw_name = request.match_info.get("filename", "")
    safe_name = os.path.basename(raw_name)
    if not safe_name or safe_name != raw_name:
        return web.Response(status=400)

    target = _find_preview_image(safe_name)
    if target is None:
        return web.Response(status=404)

    return web.FileResponse(
        target,
        headers={"Cache-Control": "public, max-age=86400"},
    )


@routes.get("/krea2_catalog/user_img/{filename}")
async def api_krea2_user_img(request):
    raw_name = request.match_info.get("filename", "")
    safe_name = os.path.basename(raw_name)
    if not safe_name or safe_name != raw_name:
        return web.Response(status=400)

    if not USER_PREVIEWS_DIR.is_dir():
        return web.Response(status=404)

    base_resolved = USER_PREVIEWS_DIR.resolve()
    target = (base_resolved / safe_name).resolve()
    try:
        target.relative_to(base_resolved)
    except ValueError:
        return web.Response(status=403)
    if not target.is_file() or target.suffix.lower() not in IMAGE_EXTS:
        return web.Response(status=404)

    return web.FileResponse(
        target,
        headers={"Cache-Control": "public, max-age=86400"},
    )


@routes.get("/krea2_catalog/local_img")
async def api_krea2_local_img(request):
    rel_path = request.query.get("rel", "").strip()
    if not rel_path:
        return web.Response(status=400)

    lora_path = _resolve_lora_full_path(rel_path)
    if lora_path is None:
        return web.Response(status=404)

    img_path = find_sidecar_image(lora_path)
    if img_path is None or not img_path.is_file():
        return web.Response(status=404)

    # Extra safety: verify image sits inside the exact same directory as the resolved LoRA
    if img_path.resolve().parent != lora_path.resolve().parent:
        return web.Response(status=403)
    if img_path.suffix.lower() not in IMAGE_EXTS:
        return web.Response(status=403)

    return web.FileResponse(
        img_path,
        headers={"Cache-Control": "public, max-age=3600"},
    )


@routes.get("/krea2_catalog/pdf")
async def api_krea2_catalog_pdf(request):
    pdf_path = _find_pdf_path()
    if pdf_path is None or not pdf_path.is_file():
        return web.Response(status=404, text="PDF not found")

    encoded_name = urllib.parse.quote(pdf_path.name)
    return web.FileResponse(
        pdf_path,
        headers={
            "Content-Type": "application/pdf",
            "Content-Disposition": f"inline; filename*=UTF-8''{encoded_name}",
            "Cache-Control": "public, max-age=3600",
        },
    )


@routes.get("/krea2_catalog/flowchart")
async def api_krea2_catalog_flowchart(request):
    fp = _find_flowchart_path()
    if fp is None or not fp.is_file():
        return web.Response(status=404, text="Flowchart not found")
    return web.FileResponse(
        fp,
        headers={"Cache-Control": "public, max-age=3600"},
    )


print(
    f"[Krea2-LoRA-Catalog v{PLUGIN_VERSION}] Registered auto-discovery LoRA visual catalog, "
    "rough classifier, PDF & beginner flowchart sidebar routes."
)
