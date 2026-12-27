#!/usr/bin/env python3
"""
Krea2 工作流配套插件 · 一键检测与自动安装器
Author: 抖音 · 歳歳念知音
Repo:   https://github.com/xih512750-cmd/Krea2-ComfyUI-Workflow

纯 Python 标准库实现（零额外依赖）：
- 自动定位本机 ComfyUI/custom_nodes/ 与对应 Python 解释器
- 自动扫描全部 11 款配套插件的已装/缺失状态
- 支持 [1] 仅装核心 6 件套 或 [2] 安装全套 11 件套 或 [3] 仅检测状态
- 有 git 优先 git clone --depth 1；无 git 自动走 GitHub ZIP 下载解压（支持可选国内加速镜像）
- 严守协议边界：ComfyUI-RefStyleLoRA 直接从作者官方原仓最新 Release 拉取安装（个人非商业免费）
"""

from __future__ import annotations

import argparse
import io
import json
import os
import re
import shutil
import subprocess
import sys
import urllib.error
import urllib.parse
import urllib.request
import zipfile
from pathlib import Path

PLUGINS = [
    # --- 核心 6 件套（工作流必装节点 + 两大核心侧栏插件）---
    {
        "folder": "rgthree-comfy",
        "name": "rgthree-comfy（多 LoRA 权重加载器 / 对比滑块 / 种子 / 开关）",
        "tier": "core",
        "source": "github_repo",
        "repo": "rgthree/rgthree-comfy",
        "has_req": True,
    },
    {
        "folder": "ComfyUI-KJNodes",
        "name": "ComfyUI-KJNodes（ColorMatchV2 二采防偏色必装）",
        "tier": "core",
        "source": "github_repo",
        "repo": "kijai/ComfyUI-KJNodes",
        "has_req": True,
    },
    {
        "folder": "ComfyUI_essentials",
        "name": "ComfyUI_essentials（高清重绘尺寸读取与数学节点）",
        "tier": "core",
        "source": "github_repo",
        "repo": "cubiq/ComfyUI_essentials",
        "has_req": True,
    },
    {
        "folder": "ComfyUI_UltimateSDUpscale",
        "name": "ComfyUI_UltimateSDUpscale（4K 分块高清重绘节点）",
        "tier": "core",
        "source": "github_repo",
        "repo": "ssitu/ComfyUI_UltimateSDUpscale",
        "has_req": False,
    },
    {
        "folder": "ComfyUI-Krea2-LoRA-Catalog",
        "name": "ComfyUI-Krea2-LoRA-Catalog（📖 Krea2 图鉴侧栏 + 零搬家识库 + 实时权重条）",
        "tier": "core",
        "source": "local_or_release",
        "repo": "xih512750-cmd/Krea2-ComfyUI-Workflow",
        "asset_prefix": "ComfyUI-Krea2-LoRA-Catalog",
        "has_req": False,
    },
    {
        "folder": "ComfyUI-RefStyleLoRA",
        "name": "ComfyUI-RefStyleLoRA（🎨 画风复制 + 72套风格走廊 + 多底模 · 官方原仓直装 · 仅限个人免费）",
        "tier": "core",
        "source": "github_release",
        "repo": "xih512750-cmd/ComfyUI-RefStyleLoRA",
        "asset_prefix": "ComfyUI-RefStyleLoRA",
        "has_req": True,
    },
    # --- 体验优化 5 件套（按需全装）---
    {
        "folder": "ComfyUI-DD-Translation",
        "name": "ComfyUI-DD-Translation（中文界面翻译）",
        "tier": "extra",
        "source": "github_repo",
        "repo": "Dontdrunk/ComfyUI-DD-Translation",
        "has_req": False,
    },
    {
        "folder": "ComfyUI-Custom-Scripts",
        "name": "ComfyUI-Custom-Scripts（画布快捷增强脚本）",
        "tier": "extra",
        "source": "github_repo",
        "repo": "pythongosssss/ComfyUI-Custom-Scripts",
        "has_req": False,
    },
    {
        "folder": "ComfyUI-Crystools",
        "name": "ComfyUI-Crystools（顶部 CPU/内存/显存/温度监控条）",
        "tier": "extra",
        "source": "github_repo",
        "repo": "crystian/ComfyUI-Crystools",
        "has_req": True,
    },
    {
        "folder": "Comfyui-Memory_Cleanup",
        "name": "Comfyui-Memory_Cleanup（一键清理显存/内存）",
        "tier": "extra",
        "source": "github_repo",
        "repo": "LAOGOU-666/Comfyui-Memory_Cleanup",
        "has_req": True,
    },
    {
        "folder": "ComfyUI-ReservedVRAM",
        "name": "ComfyUI-ReservedVRAM（8G 显存保护预留）",
        "tier": "extra",
        "source": "github_repo",
        "repo": "Windecay/ComfyUI-ReservedVRAM",
        "has_req": True,
    },
]

REPO_ROOT = Path(__file__).resolve().parent.parent
LOCAL_CATALOG_DIR = REPO_ROOT / "02_内置图鉴插件（复制到ComfyUI的custom_nodes）" / "ComfyUI-Krea2-LoRA-Catalog"
DEFAULT_MIRROR = "https://gh-proxy.com/"


def detect_comfy_root(explicit: str | None = None) -> Path | None:
    candidates: list[Path] = []
    if explicit:
        p = Path(explicit.strip().strip('"').strip("'"))
        candidates.extend([p, p / "ComfyUI", p.parent])

    # Search near script dir & near current python executable
    for anchor in [Path.cwd(), REPO_ROOT, Path(sys.executable).resolve().parent]:
        cur = anchor
        for _ in range(4):
            candidates.extend([cur, cur / "ComfyUI"])
            if cur.parent == cur:
                break
            cur = cur.parent

    seen = set()
    for cand in candidates:
        try:
            r = cand.resolve()
        except Exception:
            continue
        if r in seen:
            continue
        seen.add(r)
        if (r / "custom_nodes").is_dir() and ((r / "main.py").is_file() or (r / "folder_paths.py").is_file()):
            return r
    return None


def detect_python_for_comfy(comfy_root: Path) -> Path:
    for cand in [
        comfy_root.parent / "python_embeded" / "python.exe",
        comfy_root / "venv" / "Scripts" / "python.exe",
        comfy_root / ".venv" / "Scripts" / "python.exe",
        comfy_root.parent / "venv" / "Scripts" / "python.exe",
    ]:
        if cand.is_file():
            return cand
    return Path(sys.executable)


def find_installed_folder(custom_nodes: Path, folder_name: str) -> Path | None:
    direct = custom_nodes / folder_name
    if direct.is_dir():
        return direct
    low = folder_name.lower()
    for p in custom_nodes.iterdir():
        if p.is_dir() and p.name.lower() == low:
            return p
    return None


def http_get_bytes(url: str, mirror: str = "", timeout: int = 45) -> bytes:
    urls = [f"{mirror.rstrip('/')}/{url}", url] if mirror else [url]
    last_err: Exception | None = None
    for u in urls:
        try:
            req = urllib.request.Request(u, headers={"User-Agent": "Krea2-Plugin-Installer/2.4"})
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                return resp.read()
        except Exception as exc:
            last_err = exc
    raise RuntimeError(f"下载失败 ({url}): {last_err}")


def resolve_latest_release_tag(repo: str) -> str:
    url = f"https://github.com/{repo}/releases/latest"
    req = urllib.request.Request(url, headers={"User-Agent": "Krea2-Plugin-Installer/2.4"})
    with urllib.request.urlopen(req, timeout=20) as resp:
        final_url = resp.geturl()
    m = re.search(r"/releases/tag/([^/?#]+)", final_url)
    if not m:
        raise RuntimeError(f"无法解析 {repo} 最新 Release tag ({final_url})")
    return urllib.parse.unquote(m.group(1)).strip()


def extract_zip_to_plugin_dir(raw_zip: bytes, target_dir: Path, expected_prefix: str = ""):
    tmp_dir = target_dir.parent / f"._tmp_{target_dir.name}"
    if tmp_dir.exists():
        shutil.rmtree(tmp_dir, ignore_errors=True)
    tmp_dir.mkdir(parents=True, exist_ok=True)
    try:
        with zipfile.ZipFile(io.BytesIO(raw_zip)) as zf:
            zf.extractall(tmp_dir)
        entries = [p for p in tmp_dir.iterdir() if p.name != "__MACOSX"]
        if len(entries) == 1 and entries[0].is_dir():
            src_root = entries[0]
        else:
            src_root = tmp_dir
        if target_dir.exists():
            shutil.rmtree(target_dir)
        shutil.move(str(src_root), str(target_dir))
    finally:
        if tmp_dir.exists():
            shutil.rmtree(tmp_dir, ignore_errors=True)


def install_one_plugin(spec: dict, custom_nodes: Path, py_exe: Path, mirror: str = "") -> bool:
    folder = spec["folder"]
    target = custom_nodes / folder
    src_type = spec["source"]
    repo = spec["repo"]

    print(f"\n>>> 正在安装：{folder}")
    try:
        if src_type == "local_or_release" and LOCAL_CATALOG_DIR.is_dir():
            shutil.copytree(LOCAL_CATALOG_DIR, target)
            print(f"    [离线直装] 已直接从本地仓库复制 {folder}")
        elif src_type in ("github_release", "local_or_release"):
            tag = resolve_latest_release_tag(repo)
            prefix = spec.get("asset_prefix", folder)
            zip_url = f"https://github.com/{repo}/releases/download/{tag}/{prefix}-{tag}.zip"
            print(f"    检测到官方最新版 {tag}，正在下载 {prefix}-{tag}.zip ...")
            try:
                raw = http_get_bytes(zip_url, mirror=mirror)
            except Exception:
                # Fallback to repo archive ZIP of tag
                alt_url = f"https://github.com/{repo}/archive/refs/tags/{tag}.zip"
                print(f"    回退下载源码归档 {tag}.zip ...")
                raw = http_get_bytes(alt_url, mirror=mirror)
            extract_zip_to_plugin_dir(raw, target, prefix)
            print(f"    [完成] 已安装 {folder} ({tag})")
        else:
            git_bin = shutil.which("git")
            cloned = False
            if git_bin:
                clone_url = f"https://github.com/{repo}.git"
                if mirror:
                    clone_url = f"{mirror.rstrip('/')}/{clone_url}"
                print(f"    使用 git clone: {clone_url}")
                r = subprocess.run([git_bin, "clone", "--depth", "1", clone_url, str(target)])
                if r.returncode == 0:
                    cloned = True
                elif mirror:
                    print("    镜像克隆失败，回退直连 GitHub ...")
                    if target.exists():
                        shutil.rmtree(target, ignore_errors=True)
                    r2 = subprocess.run([git_bin, "clone", "--depth", "1", f"https://github.com/{repo}.git", str(target)])
                    cloned = (r2.returncode == 0)
            if not cloned:
                raw = None
                for branch in ("main", "master"):
                    try:
                        zurl = f"https://github.com/{repo}/archive/refs/heads/{branch}.zip"
                        print(f"    正在下载 ZIP ({branch}) ...")
                        raw = http_get_bytes(zurl, mirror=mirror)
                        break
                    except Exception:
                        continue
                if raw is None:
                    raise RuntimeError(f"无法下载 {repo} 的 main/master 分支 ZIP")
                extract_zip_to_plugin_dir(raw, target)
            print(f"    [完成] 已安装 {folder}")

        # Install requirements.txt if present
        req_file = target / "requirements.txt"
        if spec.get("has_req") and req_file.is_file() and req_file.read_text(encoding="utf-8", errors="ignore").strip():
            print(f"    正在安装依赖 ({req_file.name}) ...")
            r_pip = subprocess.run(
                [str(py_exe), "-m", "pip", "install", "-r", str(req_file), "--disable-pip-version-check"],
                stdout=subprocess.PIPE,
                stderr=subprocess.STDOUT,
                text=True,
                encoding="utf-8",
                errors="replace",
            )
            if r_pip.returncode != 0:
                print(f"    [提示] 依赖安装有警告（通常不影响基础节点），日志节选：{r_pip.stdout[-240:].strip()}")
            else:
                print("    [依赖完成]")
        return True
    except Exception as exc:
        print(f"    [失败] {folder}: {exc}")
        return False


def print_status(custom_nodes: Path) -> tuple[list[dict], list[dict]]:
    core_missing = []
    extra_missing = []
    print("\n================ 插件安装状态检测 ================")
    for idx, spec in enumerate(PLUGINS, 1):
        installed = find_installed_folder(custom_nodes, spec["folder"]) is not None
        mark = "[已装]" if installed else "[缺失]"
        tier_tag = "核心" if spec["tier"] == "core" else "增强"
        print(f"  {idx:02d}. {mark} [{tier_tag}] {spec['name']}")
        if not installed:
            if spec["tier"] == "core":
                core_missing.append(spec)
            else:
                extra_missing.append(spec)
    print("==================================================")
    print(f"核心 6 件套缺失：{len(core_missing)} 个 ｜ 体验增强 5 件套缺失：{len(extra_missing)} 个")
    return core_missing, extra_missing


def main():
    parser = argparse.ArgumentParser(description="Krea2 工作流配套插件一键检测与安装器")
    parser.add_argument("--comfy", type=str, default=None, help="指定 ComfyUI 根目录路径")
    parser.add_argument("--check", action="store_true", help="仅检测安装状态，不执行下载安装")
    parser.add_argument("--mode", choices=["core", "all"], default=None, help="非交互安装模式：core 或 all")
    parser.add_argument("--mirror", type=str, default="", help="可选 GitHub 加速镜像前缀，如 https://gh-proxy.com/")
    args = parser.parse_args()

    print("================================================================")
    print("  Krea 2 新手优化工作流 · 配套插件一键检测与自动安装器 v2.4")
    print("  作者：抖音 · 歳歳念知音")
    print("================================================================")

    comfy_root = detect_comfy_root(args.comfy)
    while comfy_root is None:
        if args.check or args.mode:
            print("[错误] 未能自动定位 ComfyUI 根目录，请使用 --comfy <ComfyUI目录> 指定。")
            sys.exit(1)
        user_in = input("\n未自动定位到 ComfyUI 目录，请把你的 ComfyUI 文件夹拖入窗口后按回车（输入 q 退出）：\n> ").strip()
        if user_in.lower() == "q":
            return
        comfy_root = detect_comfy_root(user_in)
        if comfy_root is None:
            print("  -> 该目录下未找到 main.py 与 custom_nodes 文件夹，请确认拖入的是 ComfyUI 根目录。")

    custom_nodes = comfy_root / "custom_nodes"
    py_exe = detect_python_for_comfy(comfy_root)
    print(f"\nComfyUI 根目录 : {comfy_root}")
    print(f"插件目录       : {custom_nodes}")
    print(f"Python 解释器  : {py_exe}")

    core_missing, extra_missing = print_status(custom_nodes)

    if args.check:
        return

    if not core_missing and not extra_missing:
        print("\n全部 11 款配套插件均已安装齐全！直接启动 ComfyUI 即可使用。")
        return

    mode = args.mode
    mirror = args.mirror
    if mode is None:
        print("\n请选择安装范围：")
        print(f"  [1] 仅补齐核心 6 件套（必装节点 + 图鉴 + 画风复制 v1.7+，待装 {len(core_missing)} 个）[推荐]")
        print(f"  [2] 补齐全部 11 件套（含中文翻译/显存监控/清显存/8G 保护，待装 {len(core_missing) + len(extra_missing)} 个）")
        print("  [3] 仅查看状态，暂不安装")
        choice = input("\n请输入 1 / 2 / 3 后按回车（默认 1）：").strip() or "1"
        if choice == "3":
            return
        mode = "all" if choice == "2" else "core"

        use_mirror = input(f"\n国内网络下载慢时是否启用 GitHub 镜像加速 ({DEFAULT_MIRROR})？[y/N，默认直连 N]：").strip().lower()
        if use_mirror in ("y", "yes"):
            mirror = DEFAULT_MIRROR

    queue = list(core_missing) + (list(extra_missing) if mode == "all" else [])
    if not queue:
        print("\n所选范围的插件已全部安装完毕！")
        return

    if any(p["folder"] == "ComfyUI-RefStyleLoRA" for p in queue):
        print("\n[协议提示] ComfyUI-RefStyleLoRA 将直接从作者官方原仓安装最新版（PolyForm Strict 1.0.0：个人非商业免费使用，严禁商用与二次打包分发）。")

    ok_cnt = 0
    fail_list = []
    for spec in queue:
        if install_one_plugin(spec, custom_nodes, py_exe, mirror=mirror):
            ok_cnt += 1
        else:
            fail_list.append(spec["folder"])

    print("\n================ 安装完成汇总 ================")
    print(f"成功安装：{ok_cnt}/{len(queue)} 个")
    if fail_list:
        print(f"以下插件安装失败（可开启镜像重试或手动下载）：{', '.join(fail_list)}")
    print("请【彻底重启 ComfyUI】并按 Ctrl + Shift + R 强制刷新浏览器页面！")


if __name__ == "__main__":
    main()
