"""ComfyUI-Krea2-LoRA-Catalog

Standalone, share-ready ComfyUI sidebar extension for browsing the
Krea 2「3d渲染2d」LoRA visual reference catalog (48 LoRAs + embedded PDF viewer
+ live local installation detection + one-click Power Lora Loader insertion).
"""

import json
import os
import urllib.parse
from pathlib import Path
from aiohttp import web

import folder_paths
from server import PromptServer

PLUGIN_DIR = Path(__file__).resolve().parent
ASSETS_DIR = PLUGIN_DIR / "assets"
BUNDLED_PREVIEWS = ASSETS_DIR / "preview_images"
CATALOG_JSON = PLUGIN_DIR / "catalog_data.json"
WEB_DIRECTORY = "./web"

NODE_CLASS_MAPPINGS = {}
NODE_DISPLAY_NAME_MAPPINGS = {}


def _find_krea2_root() -> Path | None:
    """Optional fallback: locate models/loras/3d渲染2d via ComfyUI folder_paths."""
    for base in folder_paths.get_folder_paths("loras"):
        cand = Path(base) / "3d渲染2d"
        if cand.is_dir():
            return cand
    return None


def _find_pdf_path() -> Path | None:
    # 1. Prefer bundled PDF inside the plugin so sharing works out-of-the-box
    preferred_name = "Krea2_3d渲染2d_LoRA视觉参考与使用总表_歳歳念知音.pdf"
    if (ASSETS_DIR / preferred_name).is_file():
        return ASSETS_DIR / preferred_name
    for p in sorted(ASSETS_DIR.glob("*.pdf")):
        return p
    # 2. Fallback to models/loras/3d渲染2d
    root = _find_krea2_root()
    if root is not None:
        if (root / preferred_name).is_file():
            return root / preferred_name
        for p in sorted(root.glob("*.pdf")):
            return p
    return None


def _find_preview_image(safe_name: str) -> Path | None:
    """Resolve preview image strictly by basename from bundled assets or loras dir."""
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


def _build_installed_lora_map() -> dict[str, str]:
    """Scan current machine's ComfyUI loras folder and map lowercase basename -> exact ComfyUI rel path."""
    mapping: dict[str, str] = {}
    try:
        lora_list = folder_paths.get_filename_list("loras")
    except Exception:
        lora_list = []
    for rel in lora_list:
        base = os.path.basename(rel).lower()
        # Prefer paths inside 3d渲染2d if duplicate basenames exist
        if base not in mapping or "3d渲染2d" in rel:
            mapping[base] = rel
    return mapping


routes = PromptServer.instance.routes


@routes.get("/krea2_catalog/data")
async def api_krea2_catalog_data(request):
    if not CATALOG_JSON.is_file():
        return web.json_response({"error": "catalog_data.json not found"}, status=404)
    try:
        data = json.loads(CATALOG_JSON.read_text(encoding="utf-8"))
    except Exception as exc:
        return web.json_response({"error": str(exc)}, status=500)

    installed_map = _build_installed_lora_map()
    installed_count = 0
    for entry in data.get("entries", []):
        fname_l = str(entry.get("filename", "")).lower()
        local_rel = installed_map.get(fname_l)
        if local_rel:
            entry["installed"] = True
            entry["local_rel_path"] = local_rel
            installed_count += 1
        else:
            entry["installed"] = False
            entry["local_rel_path"] = entry.get("rel_path", entry.get("filename", ""))

    data["installed_count"] = installed_count
    pdf_path = _find_pdf_path()
    data["has_pdf"] = pdf_path is not None
    if pdf_path is not None:
        data["pdf_filename"] = pdf_path.name
    return web.json_response(data)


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


print("[Krea2-LoRA-Catalog] Registered standalone LoRA visual catalog & PDF sidebar routes.")
