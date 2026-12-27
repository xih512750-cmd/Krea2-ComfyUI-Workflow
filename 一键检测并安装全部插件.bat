@echo off
chcp 65001 >nul
title Krea2 工作流配套插件 · 一键检测与自动安装器 (歳歳念知音)

set "SCRIPT_DIR=%~dp0"
set "PY_SCRIPT=%SCRIPT_DIR%04_插件自动安装清单\install_all_plugins.py"

if not exist "%PY_SCRIPT%" (
    echo [错误] 未找到安装脚本: %PY_SCRIPT%
    echo 请确保完整解压仓库，不要单独移动本 .bat 文件。
    pause
    exit /b 1
)

set "PY_EXE="
if exist "%SCRIPT_DIR%python_embeded\python.exe" set "PY_EXE=%SCRIPT_DIR%python_embeded\python.exe"
if not defined PY_EXE if exist "%SCRIPT_DIR%..\python_embeded\python.exe" set "PY_EXE=%SCRIPT_DIR%..\python_embeded\python.exe"
if not defined PY_EXE if exist "%SCRIPT_DIR%..\..\python_embeded\python.exe" set "PY_EXE=%SCRIPT_DIR%..\..\python_embeded\python.exe"

if not defined PY_EXE (
    where python >nul 2>nul
    if %errorlevel%==0 set "PY_EXE=python"
)

if not defined PY_EXE (
    echo.
    echo 未在当前目录自动找到 python_embeded\python.exe 或系统 python。
    echo 请把你 ComfyUI 整合包里的 python_embeded\python.exe 拖进本窗口后按回车：
    set /p "PY_EXE=> "
)

"%PY_EXE%" "%PY_SCRIPT%"
echo.
pause
