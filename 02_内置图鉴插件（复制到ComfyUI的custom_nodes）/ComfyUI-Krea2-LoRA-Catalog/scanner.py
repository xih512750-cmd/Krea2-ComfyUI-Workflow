"""Krea 2 LoRA auto-discovery, safetensors architecture fingerprinting & rough classifier.

Zero third-party dependencies (Python standard library only).
Reads only the small JSON header of .safetensors files (no weight loading),
with mtime+size caching so scanning 1,000+ LoRAs refreshes in milliseconds.
"""

from __future__ import annotations

import html
import json
import os
import re
import struct
import time
from pathlib import Path
from typing import Any

PLUGIN_VERSION = "2.4.0"

CATEGORIES: list[dict[str, str]] = [
    {"id": "01_角色与IP", "short": "01 角色", "desc": "角色、人物、同人及 IP 形象 LoRA"},
    {"id": "02_画师风格", "short": "02 画师", "desc": "知名插画师个人笔触与审美迁移"},
    {"id": "03_二次元与平涂线稿", "short": "03 平涂", "desc": "赛璐璐、平涂、动漫、线稿与漫画风"},
    {"id": "04_2.5D与半写实", "short": "04 2.5D", "desc": "半写实、厚涂、2.5D 与人像质感"},
    {"id": "05_艺术与特色画风", "short": "05 艺术", "desc": "水墨、油画、水彩、国风、复古与特色艺术"},
    {"id": "06_光影氛围与胶片", "short": "06 光影", "desc": "光影、色调、氛围与胶片电影感"},
    {"id": "07_增强与材质特效", "short": "07 增强", "desc": "画质增强、细节强化与特殊材质特效"},
    {"id": "08_功能与工具", "short": "08 工具", "desc": "控体、滑块、修复、加速与参考工具"},
    {"id": "09_其他Krea2", "short": "09 其他", "desc": "自动识别的本机 Krea2 LoRA（可随时点击改分类）"},
]

VALID_CATEGORY_IDS = {c["id"] for c in CATEGORIES}
CATEGORY_DESC_MAP = {c["id"]: c["desc"] for c in CATEGORIES}

IMAGE_EXTS = (".png", ".jpg", ".jpeg", ".webp")
MAX_HEADER_BYTES = 16 * 1024 * 1024  # 16 MB safety guard

# Non-Krea2 explicit metadata strings (if found without "krea", reject)
_NON_KREA_BASE_PATTERNS = re.compile(
    r"\b(sdxl|sd\s*1\.?5|sd\s*2\.?1|sd\s*3(\.5)?|flux(\.1|\.2)?|pony|illustrious|"
    r"noobai|wan\s*2(\.\d)?|hunyuan|qwen[-_\s]?image|lumina|z[-_\s]?image|"
    r"chroma|hidream|kolors|pixart|auraflow|cogview|cascade)\b",
    re.IGNORECASE,
)

_KREA2_TEXT_PATTERN = re.compile(
    r"(krea[\s._-]*2|krea2|(^|[\s._/-])kr2($|[\s._/-]))",
    re.IGNORECASE,
)

# Generic Danbooru / training tags to ignore when guessing trigger words from tag frequency
_GENERIC_TAGS = {
    "1girl", "1boy", "solo", "2girls", "multiple girls", "looking at viewer",
    "smile", "open mouth", "blush", "long hair", "short hair", "highres",
    "masterpiece", "best quality", "absurdres", "simple background",
    "white background", "upper body", "portrait", "standing", "sitting",
    "outdoors", "indoors", "day", "night", "sky", "blue eyes", "red eyes",
    "black hair", "blonde hair", "white hair", "brown hair", "dress", "shirt",
}

# Category keyword rules: (category_id, zh_keywords, en_word_patterns, label)
_CATEGORY_RULES: list[tuple[str, tuple[str, ...], tuple[str, ...], str]] = [
    (
        "08_功能与工具",
        ("功能", "工具", "控体", "滑块", "修正", "修复", "参考图", "去拒画", "加速", "深度", "骨架", "姿态", "表情", "镜头", "广角", "鱼眼", "编辑"),
        (
            r"\bslider\b", r"\bcontrol\b", r"\bcontrolnet\b", r"\bdepth\b", r"\bpose\b",
            r"\bopenpose\b", r"\bcanny\b", r"\bfisheye\b", r"\bstyle[\s_-]*ref",
            r"\breference\b", r"\bedit\b", r"\bfix\b", r"\bde[-_]?blur\b", r"\bunblur\b",
            r"\bface[\s_-]*slider\b", r"\bexpression\b", r"\bposeatlas\b", r"\binpaint\b",
            r"\bupscale\b", r"\bremove\b", r"\blightning\b", r"\blcm\b", r"\bdmd\b",
            r"\bdistill", r"\buncensor", r"\bde[-_]?censor", r"\banti[-_]?blur",
        ),
        "功能与工具",
    ),
    (
        "01_角色与IP",
        ("角色", "人物", "同人", "cos", "原神", "星铁", "崩坏", "明日方舟", "绝区零", "碧蓝", "蔚蓝档案", "初音", "东方", "舰娘", "鸣潮", "少女前线", "王者荣耀", "英雄联盟", "动漫角色", "游戏角色", "虚拟主播"),
        (
            r"\bcharacter\b", r"\bchar\b", r"\bchara\b", r"\bcosplay\b", r"\bgenshin\b",
            r"\bhonkai\b", r"\bhsr\b", r"\barknights\b", r"\bzzz\b", r"\bazur[\s_-]*lane\b",
            r"\bblue[\s_-]*archive\b", r"\bmiku\b", r"\btouhou\b", r"\bvtuber\b",
            r"\bhololive\b", r"\bfate\b", r"\bfgo\b", r"\bpersona\b", r"\bwuwa\b",
            r"\bwuthering\b", r"\bfrieren\b", r"\bnikke\b", r"\bpokemon\b", r"\bevangelion\b",
            r"\bwaifu\b", r"\bheroine\b", r"\bpersona\b",
        ),
        "角色与IP",
    ),
    (
        "06_光影氛围与胶片",
        ("光影", "氛围", "胶片", "电影", "逆光", "丁达尔", "色调", "打光", "夜景", "霓虹", "夕阳", "黄昏", "暖光", "冷光", "镜头光晕", "景深", "散景", "暗调", "复古胶片"),
        (
            r"\blight(ing)?\b", r"\bfilm\b", r"\bcinematic\b", r"\bglow\b", r"\bbloom\b",
            r"\bbokeh\b", r"\bshadow\b", r"\bmood(y)?\b", r"\batmosphere\b", r"\bkodak\b",
            r"\bfuji(film)?\b", r"\banalog\b", r"\bbacklight\b", r"\brim[\s_-]*light\b",
            r"\bneon\b", r"\btyndall\b", r"\bcolor[\s_-]?grade", r"\bcolor[\s_-]?tone",
            r"\bvolumetric\b", r"\bchiaroscuro\b", r"\bpolaroid\b", r"\b35mm\b", r"\bvelvia\b",
        ),
        "光影氛围与胶片",
    ),
    (
        "07_增强与材质特效",
        ("增强", "细节", "画质", "质感", "材质", "皮肤", "肌肤", "发丝", "水珠", "湿润", "汗水", "特效", "锐化", "清晰", "通透", "精细", "高清", "美颜", "手部", "眼神", "光效"),
        (
            r"\bdetail(er|s)?\b", r"\benhance(r|ment)?\b", r"\bmasterpiece(s)?\b",
            r"\bquality\b", r"\btexture(s)?\b", r"\bwet\b", r"\bskin\b", r"\bsweat\b",
            r"\bgloss(y)?\b", r"\bsharp(en)?\b", r"\bboost\b", r"\brefiner\b",
            r"\bcrisp\b", r"\beffect(s)?\b", r"\bsparkle\b", r"\bparticle\b",
            r"\bhand(s)?[\s_-]*fix\b", r"\beye(s)?[\s_-]*detail\b", r"\bmore[\s_-]*detail",
        ),
        "增强与材质特效",
    ),
    (
        "03_二次元与平涂线稿",
        ("二次元", "平涂", "线稿", "赛璐璐", "赛璐珞", "动漫", "动画", "漫画", "韩漫", "日漫", "番剧", "勾线", "黑白漫", "手绘线稿", "清透日系", "轻小说"),
        (
            r"\banime\b", r"\b2d\b", r"\bflat[\s_-]?color\b", r"\bcel[\s_-]?shad",
            r"\blineart\b", r"\bline[\s_-]?art\b", r"\bmanga\b", r"\bcomic\b",
            r"\bmanhwa\b", r"\bsketch\b", r"\bcartoon\b", r"\btoon\b", r"\bscreen[\s_-]?cap\b",
            r"\b90s[\s_-]*anime\b", r"\b80s[\s_-]*anime\b", r"\bcel\b", r"\bvtube",
        ),
        "二次元与平涂线稿",
    ),
    (
        "04_2.5D与半写实",
        ("2.5d", "25d", "半写实", "厚涂", "写实", "人像", "摄影", "写真", "皮肤质感", "立体", "伪厚涂", "轻厚涂", "CG", "建模", "手办", "盲盒"),
        (
            r"\b2\.?5d\b", r"\bsemi[\s_-]?real", r"\brealis(tic|m)\b", r"\bphoto(real|graphy)?\b",
            r"\bportrait\b", r"\bimpasto\b", r"\bpainterly\b", r"\b3d[\s_-]?render\b",
            r"\bcg\b", r"\bfigurine\b", r"\bdoll\b", r"\bblender\b", r"\bunreal\b",
        ),
        "2.5D与半写实",
    ),
    (
        "05_艺术与特色画风",
        ("水墨", "水彩", "油画", "国风", "古风", "复古", "像素", "绘本", "版画", "插画", "浮世绘", "哥特", "赛博", "蒸汽波", "暗黑", "粘土", "毛毡", "折纸", "彩铅", "素描", "涂鸦", "波普", "手绘", "艺术", "奇幻", "童话", "Q版", "萌系"),
        (
            r"\boil[\s_-]?paint", r"\bwatercolor\b", r"\bink\b", r"\bpixel\b",
            r"\bretro\b", r"\bvintage\b", r"\bcyberpunk\b", r"\bgothic\b", r"\bchibi\b",
            r"\bclay\b", r"\bfelt\b", r"\bukiyo\b", r"\bpastel\b", r"\bgouache\b",
            r"\bacrylic\b", r"\betching\b", r"\bwoodcut\b", r"\bstorybook\b",
            r"\bimpressionis", r"\bsurreal", r"\bvector\b", r"\bminimalist\b",
            r"\bchinese[\s_-]?style\b", r"\bfantasy\b", r"\bdark[\s_-]?fantasy\b",
            r"\bnoir\b", r"\bgraffiti\b", r"\bpop[\s_-]?art\b", r"\bstained[\s_-]*glass\b",
        ),
        "艺术与特色画风",
    ),
    (
        "02_画师风格",
        ("画师", "大师", "画风", "笔触", "个人风格", "画手"),
        (
            r"\bartist\b", r"\bby[\s_-]+[a-z0-9]{3,}\b", r"style\b", r"\bstyle$",
            r"\billustrator\b", r"\bpixiv\b", r"\bwork(s)?\s+of\b",
        ),
        "画师风格",
    ),
]


def normalize_stem_for_match(filename: str) -> str:
    """Normalize a LoRA filename to match minor renames like spaces/_/- or ' (1)'."""
    stem = Path(filename).stem.lower()
    # Strip trailing browser duplicate markers like " (1)", "_copy", "-copy"
    stem = re.sub(r"[\s_-]*\(\d+\)$", "", stem)
    stem = re.sub(r"[\s_-]*copy(\s*\d*)?$", "", stem)
    # Remove separators for fuzzy equivalence
    return re.sub(r"[\s._\-]+", "", stem)


def strip_html(text: str) -> str:
    if not text:
        return ""
    cleaned = re.sub(r"<br\s*/?>", "\n", text, flags=re.IGNORECASE)
    cleaned = re.sub(r"</p\s*>", "\n", cleaned, flags=re.IGNORECASE)
    cleaned = re.sub(r"<[^>]+>", "", cleaned)
    cleaned = html.unescape(cleaned)
    cleaned = re.sub(r"\n{3,}", "\n\n", cleaned).strip()
    return cleaned


def read_safetensors_header(file_path: Path) -> dict[str, Any] | None:
    """Read ONLY the JSON header of a .safetensors file without touching weight bytes."""
    try:
        with open(file_path, "rb") as f:
            raw_len = f.read(8)
            if len(raw_len) < 8:
                return None
            header_len = struct.unpack("<Q", raw_len)[0]
            if header_len <= 2 or header_len > MAX_HEADER_BYTES:
                return None
            header_bytes = f.read(header_len)
            if len(header_bytes) < header_len:
                return None
        data = json.loads(header_bytes.decode("utf-8", errors="ignore"))
        return data if isinstance(data, dict) else None
    except Exception:
        return None


def find_sidecar_image(lora_path: Path) -> Path | None:
    """Find a sidecar preview image sitting next to the LoRA file."""
    parent = lora_path.parent
    stem = lora_path.stem
    full_name = lora_path.name
    candidates: list[str] = []
    for ext in IMAGE_EXTS:
        candidates.append(f"{stem}.preview{ext}")
    for ext in IMAGE_EXTS:
        candidates.append(f"{stem}{ext}")
    for ext in IMAGE_EXTS:
        candidates.append(f"{full_name}.preview{ext}")
    for ext in IMAGE_EXTS:
        candidates.append(f"{full_name}{ext}")

    for name in candidates:
        cand = parent / name
        if cand.is_file():
            return cand
    return None


def _parse_json_safe(path: Path) -> dict[str, Any] | None:
    try:
        if path.is_file() and path.stat().st_size <= 8 * 1024 * 1024:
            obj = json.loads(path.read_text(encoding="utf-8", errors="ignore"))
            if isinstance(obj, dict):
                return obj
    except Exception:
        pass
    return None


def read_sidecar_info(lora_path: Path) -> dict[str, Any]:
    """Read optional sidecar metadata (.rgthree-info.json / .civitai.info / .info / .json / .txt)."""
    parent = lora_path.parent
    stem = lora_path.stem
    full_name = lora_path.name

    info: dict[str, Any] = {
        "title": "",
        "description": "",
        "tip": "",
        "trigger_words": [],
        "tags": [],
        "base_model": "",
        "civitai_url": "",
        "strength_min": None,
        "strength_max": None,
        "strength_default": None,
        "has_sidecar": False,
    }

    # Check structured JSON sidecars in order of richness
    json_candidates = [
        parent / f"{full_name}.rgthree-info.json",
        parent / f"{stem}.rgthree-info.json",
        parent / f"{stem}.civitai.info",
        parent / f"{stem}.info",
        parent / f"{stem}.json",
    ]

    triggers_seen: set[str] = set()
    tags_seen: set[str] = set()

    def _add_triggers(vals: Any) -> None:
        if isinstance(vals, str):
            vals = [v.strip() for v in re.split(r"[,;\n]+", vals) if v.strip()]
        if isinstance(vals, list):
            for v in vals:
                s = str(v).strip()
                if s and s.lower() not in triggers_seen and len(s) <= 120:
                    triggers_seen.add(s.lower())
                    info["trigger_words"].append(s)

    def _add_tags(vals: Any) -> None:
        if isinstance(vals, list):
            for v in vals:
                s = str(v).strip()
                if s and s.lower() not in tags_seen and len(s) <= 60:
                    tags_seen.add(s.lower())
                    info["tags"].append(s)

    for jp in json_candidates:
        obj = _parse_json_safe(jp)
        if not obj:
            continue
        info["has_sidecar"] = True

        raw_civitai = obj.get("raw", {}).get("civitai") if isinstance(obj.get("raw"), dict) else None
        if not isinstance(raw_civitai, dict):
            raw_civitai = {}
        raw_meta = obj.get("raw", {}).get("metadata") if isinstance(obj.get("raw"), dict) else None
        if not isinstance(raw_meta, dict):
            raw_meta = {}
        model_obj = obj.get("model") if isinstance(obj.get("model"), dict) else {}
        if not model_obj and isinstance(raw_civitai.get("model"), dict):
            model_obj = raw_civitai["model"]

        if not info["title"]:
            for cand in (
                obj.get("anomalous_custom_name"),
                obj.get("name"),
                model_obj.get("name"),
                raw_civitai.get("name"),
            ):
                if isinstance(cand, str) and cand.strip():
                    info["title"] = cand.strip()
                    break

        if not info["base_model"]:
            for cand in (
                obj.get("baseModel"),
                raw_civitai.get("baseModel"),
                raw_meta.get("base_model"),
                obj.get("base_model"),
            ):
                if isinstance(cand, str) and cand.strip():
                    info["base_model"] = cand.strip()
                    break

        _add_triggers(obj.get("trainedWords"))
        _add_triggers(obj.get("trigger_words"))
        _add_triggers(obj.get("activation text"))
        _add_triggers(raw_civitai.get("trainedWords"))

        _add_tags(obj.get("tags"))
        _add_tags(model_obj.get("tags"))

        if not info["description"]:
            for cand in (
                obj.get("userNote"),
                obj.get("anomalous_custom_notes"),
                obj.get("notes"),
                obj.get("description"),
                raw_civitai.get("description"),
            ):
                if isinstance(cand, str) and cand.strip():
                    text = strip_html(cand)
                    if text:
                        info["description"] = text[:280]
                        break

        if not info["civitai_url"]:
            links = obj.get("links")
            if isinstance(links, list):
                for lk in links:
                    if isinstance(lk, str) and lk.startswith("http"):
                        info["civitai_url"] = lk
                        break
            if not info["civitai_url"]:
                mid = obj.get("modelId") or raw_civitai.get("modelId")
                vid = obj.get("id") or raw_civitai.get("id")
                if mid and vid:
                    info["civitai_url"] = f"https://civitai.com/models/{mid}?modelVersionId={vid}"
                elif mid:
                    info["civitai_url"] = f"https://civitai.com/models/{mid}"

        if info["strength_min"] is None and isinstance(obj.get("strengthMin"), (int, float)):
            info["strength_min"] = float(obj["strengthMin"])
        if info["strength_max"] is None and isinstance(obj.get("strengthMax"), (int, float)):
            info["strength_max"] = float(obj["strengthMax"])
        if info["strength_default"] is None and isinstance(obj.get("preferredWeight"), (int, float)):
            info["strength_default"] = float(obj["preferredWeight"])

    # Check plain .txt note next to the LoRA
    txt_path = parent / f"{stem}.txt"
    if txt_path.is_file():
        try:
            txt = txt_path.read_text(encoding="utf-8", errors="ignore").strip()
            if txt:
                info["has_sidecar"] = True
                if not info["description"]:
                    info["description"] = txt[:260]
        except Exception:
            pass

    return info


def _extract_metadata_fields(metadata: dict[str, Any]) -> dict[str, Any]:
    """Extract useful fields from .safetensors __metadata__."""
    out: dict[str, Any] = {
        "base_model": "",
        "title": "",
        "rank": None,
        "trigger_words": [],
        "is_turbo": False,
        "output_name": "",
    }
    if not isinstance(metadata, dict):
        return out

    base_parts = []
    for k in (
        "base_model",
        "ss_base_model_version",
        "modelspec.architecture",
        "ss_sd_model_name",
        "modelspec.sai_model_spec",
        "lora_base_model",
    ):
        v = metadata.get(k)
        if v:
            base_parts.append(str(v))
    out["base_model"] = " | ".join(base_parts)

    for k in ("modelspec.title", "ss_output_name", "repoId"):
        v = metadata.get(k)
        if isinstance(v, str) and v.strip():
            out["title"] = v.strip()
            break
    if isinstance(metadata.get("ss_output_name"), str):
        out["output_name"] = metadata["ss_output_name"].strip()

    for k in ("lora_rank", "ss_network_dim", "network_dim", "r"):
        v = metadata.get(k)
        if v is not None:
            try:
                rv = int(float(str(v).strip()))
                if 1 <= rv <= 1024:
                    out["rank"] = rv
                    break
            except Exception:
                pass

    if "turbo" in out["base_model"].lower() or "turbo" in out["title"].lower():
        out["is_turbo"] = True

    seen: set[str] = set()

    def _push_trigger(raw: Any) -> None:
        if isinstance(raw, str):
            raw = raw.strip()
            if raw.startswith("[") and raw.endswith("]"):
                try:
                    parsed = json.loads(raw)
                    if isinstance(parsed, list):
                        for item in parsed:
                            _push_trigger(item)
                        return
                except Exception:
                    pass
            for part in re.split(r"[,;\n]+", raw):
                s = part.strip()
                if s and s.lower() not in seen and len(s) <= 100:
                    seen.add(s.lower())
                    out["trigger_words"].append(s)
        elif isinstance(raw, list):
            for item in raw:
                _push_trigger(item)

    for k in (
        "modelspec.trigger_phrase",
        "ss_trained_words",
        "trained_words",
        "trigger_words",
        "trigger_word",
        "activation_text",
    ):
        if k in metadata:
            _push_trigger(metadata[k])

    # Carefully inspect ss_tag_frequency ONLY if no explicit trigger word was found
    if not out["trigger_words"] and "ss_tag_frequency" in metadata:
        try:
            tf = metadata["ss_tag_frequency"]
            if isinstance(tf, str):
                tf = json.loads(tf)
            if isinstance(tf, dict):
                counts: dict[str, int] = {}
                for sub in tf.values():
                    if isinstance(sub, dict):
                        for tag, cnt in sub.items():
                            t = str(tag).strip()
                            if t and t.lower() not in _GENERIC_TAGS and len(t) <= 60:
                                counts[t] = counts.get(t, 0) + int(cnt)
                if counts:
                    sorted_tags = sorted(counts.items(), key=lambda x: x[1], reverse=True)
                    top_tag, top_cnt = sorted_tags[0]
                    # Only take top tag if it strongly dominates or looks like a trigger token
                    if top_cnt >= 3 and len(top_tag.split()) <= 4:
                        out["trigger_words"].append(top_tag)
        except Exception:
            pass

    return out


def fingerprint_safetensors(
    file_path: Path,
    rel_path: str,
    sidecar: dict[str, Any] | None = None,
) -> dict[str, Any]:
    """Inspect a .safetensors header to determine if it is a Krea 2 LoRA and extract specs."""
    sidecar = sidecar or {}
    size_bytes = 0
    try:
        size_bytes = file_path.stat().st_size
    except Exception:
        pass
    size_mb = max(1, round(size_bytes / (1024 * 1024))) if size_bytes else 0

    header = read_safetensors_header(file_path)
    if not header:
        # Non-safetensors or unreadable header: rely purely on sidecar/path hints
        sidecar_base = str(sidecar.get("base_model", ""))
        if _KREA2_TEXT_PATTERN.search(sidecar_base):
            return {
                "is_krea2": True,
                "arch_label": "Krea 2",
                "detect_method": "sidecar_krea2",
                "rank": None,
                "size_mb": size_mb,
                "is_turbo": "turbo" in rel_path.lower() or "turbo" in sidecar_base.lower(),
                "meta": {},
            }
        return {
            "is_krea2": False,
            "arch_label": "未知",
            "detect_method": "unreadable",
            "rank": None,
            "size_mb": size_mb,
            "is_turbo": False,
            "meta": {},
        }

    metadata = header.get("__metadata__", {})
    if not isinstance(metadata, dict):
        metadata = {}
    meta_fields = _extract_metadata_fields(metadata)

    keys: list[str] = [k for k in header.keys() if k != "__metadata__"]

    # Fast structural signals across tensor keys & shapes
    has_txtfusion = False
    has_krea_block_attn = False
    has_dim_6144 = False
    has_double_single = False
    has_joint_blocks = False
    has_unet_blocks = False
    has_qwen_img = False
    has_wan_attn = False
    has_lumina_layers = False
    detected_rank: int | None = meta_fields.get("rank")

    # Inspect up to all keys (typically 200-1200 keys, takes < 0.3ms in pure Python)
    for k in keys:
        kl = k.lower()
        v = header.get(k)
        shape = v.get("shape") if isinstance(v, dict) else None

        # 1. Krea 2 unique text-fusion layers (note: Qwen-Image uses "txt_mlp" with underscore)
        if "txtfusion" in kl or ("txtmlp" in kl and "txt_mlp" not in kl):
            has_txtfusion = True

        # 2. Other known architectures (for clean rejection & arch labeling)
        if "double_blocks" in kl or "single_blocks" in kl or "double_block" in kl or "single_block" in kl:
            has_double_single = True
        if "joint_blocks" in kl or "joint_block" in kl:
            has_joint_blocks = True
        if (
            "down_blocks" in kl
            or "up_blocks" in kl
            or "input_blocks" in kl
            or "output_blocks" in kl
            or "mid_block" in kl
            or "lora_te_" in kl
            or "lora_te1_" in kl
            or "lora_te2_" in kl
        ):
            has_unet_blocks = True
        if "img_mlp" in kl or "img_mod" in kl or "txt_mlp" in kl or "txt_mod" in kl:
            has_qwen_img = True
        if ("blocks." in kl or "blocks_" in kl) and ("self_attn" in kl or "cross_attn" in kl):
            has_wan_attn = True
        if "layers.0.attention.qkv" in kl or "layers_0_attention_qkv" in kl:
            has_lumina_layers = True

        # 3. Krea 2 single-stream block attention/MLP + hidden dim 6144 check
        is_block_key = ("blocks." in kl or "blocks_" in kl or "transformer_blocks" in kl)
        if is_block_key and (
            ".attn.wq" in kl
            or "_attn_wq" in kl
            or ".attn.wk" in kl
            or "_attn_wk" in kl
            or ".attn.wv" in kl
            or "_attn_wv" in kl
            or ".attn.wo" in kl
            or "_attn_wo" in kl
            or ".attn.to_q" in kl
            or "_attn_to_q" in kl
            or ".attn.to_k" in kl
            or "_attn_to_k" in kl
            or ".attn.to_v" in kl
            or "_attn_to_v" in kl
            or ".attn.to_out" in kl
            or "_attn_to_out" in kl
            or ".mlp.gate" in kl
            or "_mlp_gate" in kl
            or ".mlp.up" in kl
            or "_mlp_up" in kl
            or ".mlp.down" in kl
            or "_mlp_down" in kl
        ):
            has_krea_block_attn = True
            if isinstance(shape, list) and len(shape) == 2:
                d0, d1 = int(shape[0]), int(shape[1])
                if d0 == 6144 or d1 == 6144:
                    has_dim_6144 = True
                if detected_rank is None and ("lora_down" in kl or "lora_a" in kl or "lora_up" in kl or "lora_b" in kl):
                    r = min(d0, d1)
                    if 1 <= r <= 512:
                        detected_rank = r
        elif detected_rank is None and isinstance(shape, list) and len(shape) == 2:
            if "lora_down" in kl or "lora_a" in kl or "lora_up" in kl or "lora_b" in kl:
                r = min(int(shape[0]), int(shape[1]))
                if 1 <= r <= 512:
                    detected_rank = r

    # Determine rival architecture label (useful for both rejection and manual add modal)
    rival_arch = ""
    if has_double_single:
        rival_arch = "Flux"
    elif has_joint_blocks:
        rival_arch = "SD3/SD3.5"
    elif has_qwen_img:
        rival_arch = "Qwen-Image"
    elif has_unet_blocks and not has_txtfusion:
        rival_arch = "SDXL/SD1.5"
    elif has_wan_attn and not has_txtfusion and not has_dim_6144:
        rival_arch = "Wan"
    elif has_lumina_layers and not has_txtfusion:
        rival_arch = "Lumina/Z-Image"

    combined_base_meta = f"{meta_fields.get('base_model', '')} {sidecar.get('base_model', '')}".strip()
    meta_says_krea2 = bool(_KREA2_TEXT_PATTERN.search(combined_base_meta))
    meta_says_other = bool(_NON_KREA_BASE_PATTERNS.search(combined_base_meta)) and not meta_says_krea2

    is_turbo = bool(
        meta_fields.get("is_turbo")
        or "turbo" in rel_path.lower()
        or "turbo" in str(sidecar.get("base_model", "")).lower()
    )

    # Decision hierarchy (strict on architecture, zero false positives on SDXL/Flux/Wan/Qwen)
    is_krea2 = False
    detect_method = "not_krea2"
    arch_label = rival_arch or "未知"

    if has_txtfusion and not has_double_single and not has_unet_blocks:
        is_krea2 = True
        detect_method = "architecture_txtfusion"
        arch_label = "Krea 2"
    elif has_krea_block_attn and has_dim_6144 and not rival_arch and not meta_says_other:
        is_krea2 = True
        detect_method = "architecture_dim6144"
        arch_label = "Krea 2"
    elif meta_says_krea2 and not rival_arch:
        is_krea2 = True
        detect_method = "metadata_krea2"
        arch_label = "Krea 2"
    elif not rival_arch and not meta_says_other:
        # Path/filename hint ONLY when architecture didn't match any non-Krea2 family
        norm_rel = rel_path.replace("\\", "/")
        if (
            "3d渲染2d" in norm_rel
            or _KREA2_TEXT_PATTERN.search(norm_rel)
        ):
            is_krea2 = True
            detect_method = "path_hint"
            arch_label = "Krea 2"

    if not is_krea2 and not rival_arch and combined_base_meta:
        m = _NON_KREA_BASE_PATTERNS.search(combined_base_meta)
        if m:
            arch_label = m.group(0)

    return {
        "is_krea2": is_krea2,
        "arch_label": arch_label,
        "detect_method": detect_method,
        "rank": detected_rank,
        "size_mb": size_mb,
        "is_turbo": is_turbo,
        "meta": meta_fields,
    }


def _match_keywords(text: str, zh_words: tuple[str, ...], en_patterns: tuple[str, ...]) -> list[str]:
    hits: list[str] = []
    if not text:
        return hits
    tl = text.lower()
    for w in zh_words:
        if w.lower() in tl:
            hits.append(w)
    for pat in en_patterns:
        m = re.search(pat, tl, flags=re.IGNORECASE)
        if m:
            tok = m.group(0).strip()
            if tok and tok not in hits:
                hits.append(tok)
    return hits


def classify_local_lora(
    rel_path: str,
    title: str,
    sidecar: dict[str, Any],
    fp: dict[str, Any],
) -> tuple[str, str]:
    """Roughly classify an auto-discovered local Krea 2 LoRA into one of the 9 categories.

    Returns (category_id, reason_text).
    """
    norm_rel = rel_path.replace("\\", "/")
    parts = [p for p in norm_rel.split("/") if p]
    folders = parts[:-1]
    filename_stem = Path(parts[-1]).stem if parts else ""

    # 1. Exact folder match with standard numbered category names (highest priority)
    for folder in reversed(folders):
        if folder in VALID_CATEGORY_IDS:
            return folder, f"沿用原目录「{folder}」"
        for cat in CATEGORIES:
            short_key = cat["id"].split("_", 1)[-1]
            if folder == short_key or folder.endswith(f"_{short_key}"):
                return cat["id"], f"沿用原目录「{folder}」"

    folder_text = " ".join(folders)
    primary_text = " ".join(
        [
            filename_stem,
            title,
            " ".join(sidecar.get("tags") or []),
            " ".join(sidecar.get("trigger_words") or []),
            str((fp.get("meta") or {}).get("output_name", "")),
        ]
    )
    desc_text = str(sidecar.get("description", ""))

    scores: dict[str, int] = {}
    hit_reasons: dict[str, list[str]] = {}

    for cat_id, zh_words, en_patterns, _label in _CATEGORY_RULES:
        sc = 0
        reasons: list[str] = []

        fh = _match_keywords(folder_text, zh_words, en_patterns)
        if fh:
            sc += 35 + min(len(fh), 3) * 5
            reasons.append(f"目录「{fh[0]}」")

        ph = _match_keywords(primary_text, zh_words, en_patterns)
        if ph:
            sc += 20 + min(len(ph), 3) * 4
            reasons.append(f"词条「{'/'.join(ph[:2])}」")

        dh = _match_keywords(desc_text, zh_words, en_patterns)
        if dh:
            sc += 6 + min(len(dh), 2) * 2
            if not reasons:
                reasons.append(f"说明「{dh[0]}」")

        if sc > 0:
            scores[cat_id] = sc
            hit_reasons[cat_id] = reasons

    # Light structural bonus: tiny r4/r8 LoRA with slider/control/face/eye/fix hints -> 08_功能与工具
    rank = fp.get("rank")
    size_mb = fp.get("size_mb", 0)
    if rank is not None and rank <= 8 and 0 < size_mb <= 70:
        if "08_功能与工具" in scores:
            scores["08_功能与工具"] += 20
            hit_reasons["08_功能与工具"].append(f"轻量 r{rank} 结构")

    # De-prioritize generic "style" matching 02_画师风格 if a more specific style bucket also matched
    if "02_画师风格" in scores and len(scores) > 1:
        other_style_cats = ("03_二次元与平涂线稿", "04_2.5D与半写实", "05_艺术与特色画风", "06_光影氛围与胶片")
        if any(c in scores for c in other_style_cats):
            # Only downgrade if 02_画师风格 wasn't explicitly matched by folder/画师/artist
            if not any(w in (folder_text + " " + primary_text).lower() for w in ("画师", "artist", "画手")):
                scores["02_画师风格"] = max(1, scores["02_画师风格"] - 18)

    if not scores:
        return "09_其他Krea2", "未命中明显分类词，暂归入「09 其他」（点标签可一键改类）"

    # Tie-break following _CATEGORY_RULES order
    best_cat = max(scores.items(), key=lambda kv: kv[1])[0]
    reason_str = "按" + " + ".join(hit_reasons[best_cat][:2]) + "自动归类"
    return best_cat, reason_str


def default_strength_for_category(category_id: str, title_or_name: str = "") -> tuple[float, float, float]:
    """Return sensible (min, max, default) strength recommendations by category."""
    low = title_or_name.lower()
    if category_id == "08_功能与工具" and ("slider" in low or "滑块" in low):
        return -1.0, 1.0, 0.5
    if category_id == "01_角色与IP":
        return 0.6, 1.0, 0.85
    if category_id == "06_光影氛围与胶片":
        return 0.2, 0.65, 0.4
    if category_id == "07_增强与材质特效":
        return 0.25, 0.8, 0.5
    if category_id == "08_功能与工具":
        return 0.3, 1.0, 0.7
    return 0.3, 0.95, 0.6


def format_spec(rank: int | None, size_mb: int, is_turbo: bool) -> str:
    parts: list[str] = []
    if rank:
        parts.append(f"`r{rank}`")
    if size_mb:
        parts.append(f"{size_mb}MB")
    if is_turbo:
        parts.append("Turbo")
    return ", ".join(parts) if parts else "本地 LoRA"


def prettify_filename_title(filename: str) -> str:
    """Turn raw LoRA filename into a readable default card title."""
    stem = Path(filename).stem
    cleaned = re.sub(r"[_]+", " ", stem).strip()
    return cleaned or filename


class ScanCache:
    """Lightweight JSON cache keyed by rel_path + (mtime_ns, size) to keep rescans instant."""

    def __init__(self, cache_path: Path):
        self.cache_path = cache_path
        self.data: dict[str, dict[str, Any]] = {}
        self.dirty = False
        self._load()

    def _load(self) -> None:
        if not self.cache_path.is_file():
            return
        try:
            raw = json.loads(self.cache_path.read_text(encoding="utf-8"))
            if isinstance(raw, dict) and raw.get("schema") == 2 and isinstance(raw.get("items"), dict):
                self.data = raw["items"]
        except Exception:
            self.data = {}

    def get(self, rel_path: str, mtime_ns: int, size: int) -> dict[str, Any] | None:
        item = self.data.get(rel_path)
        if item and item.get("mtime_ns") == mtime_ns and item.get("size") == size:
            return item.get("fp")
        return None

    def set(self, rel_path: str, mtime_ns: int, size: int, fp: dict[str, Any]) -> None:
        self.data[rel_path] = {
            "mtime_ns": mtime_ns,
            "size": size,
            "fp": fp,
        }
        self.dirty = True

    def prune(self, valid_rel_paths: set[str]) -> None:
        stale = [k for k in self.data.keys() if k not in valid_rel_paths]
        if stale:
            for k in stale:
                del self.data[k]
            self.dirty = True

    def save(self) -> None:
        if not self.dirty:
            return
        try:
            self.cache_path.parent.mkdir(parents=True, exist_ok=True)
            payload = {
                "schema": 2,
                "updated_at": int(time.time()),
                "items": self.data,
            }
            tmp = self.cache_path.with_suffix(".tmp")
            tmp.write_text(json.dumps(payload, ensure_ascii=False), encoding="utf-8")
            tmp.replace(self.cache_path)
            self.dirty = False
        except Exception:
            pass
