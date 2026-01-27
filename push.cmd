@echo off
setlocal enabledelayedexpansion

:: --- Configuration ---
set "GITEA_REMOTE=gitea"
set "GITHUB_REMOTE=github"
set "MAIN_BRANCH=main"
set "LOG_DIR=%APPDATA%\ayosbypasser"
set "LOG_FILE=%LOG_DIR%\push.log"

:: Ensure log directory exists
if not exist "%LOG_DIR%" mkdir "%LOG_DIR%"

echo [Network Related Thing] Git Push Utility

:: --- QoL: Pre-push Cleanup ---
echo.
echo ===================================================
echo [INFO] Performing pre-push cleanup...
echo ===================================================

:: Clean Python build artifacts (based on .gitignore)
if exist "__pycache__" rmdir /s /q "__pycache__" > nul 2>&1 && echo [+] Removed __pycache__
if exist "build" rmdir /s /q "build" > nul 2>&1 && echo [+] Removed build/
if exist "dist" rmdir /s /q "dist" > nul 2>&1 && echo [+] Removed dist/
if exist "server.exe" del "server.exe" > nul 2>&1 && echo [+] Removed server.exe
for %%f in (*.spec) do (
    if exist "%%f" del "%%f" > nul 2>&1 && echo [+] Removed %%f
)

:: Clean Electron build artifacts (based on .gitignore)
if exist "node_modules" rmdir /s /q "node_modules" > nul 2>&1 && echo [+] Removed node_modules/
if exist "electron-wrapper\node_modules" rmdir /s /q "electron-wrapper\node_modules" > nul 2>&1 && echo [+] Removed electron-wrapper\node_modules/
if exist "electron-wrapper\dist" rmdir /s /q "electron-wrapper\dist" > nul 2>&1 && echo [+] Removed electron-wrapper\dist/
if exist "package-lock.json" del "package-lock.json" > nul 2>&1 && echo [+] Removed package-lock.json
if exist "electron-wrapper\package-lock.json" del "electron-wrapper\package-lock.json" > nul 2>&1 && echo [+] Removed electron-wrapper\package-lock.json

echo [+] Cleanup complete.

echo.
echo ===================================================
echo [INFO] Git Status before push
echo ===================================================
git status
echo ===================================================
echo.

:: --- QoL: Commit Message ---
echo ===================================================
echo [INFO] Preparing commit
echo ===================================================
set /p "COMMIT_MSG=Enter your commit message: "
if not defined COMMIT_MSG (
    echo [ERROR] Commit message cannot be empty. Aborting push.
    goto :eof
)
echo.

:: --- Prompt for Push Target ---
echo Choose where to push your changes:
echo [1] Gitea (with secrets - includes ignored files)
echo [2] GitHub (clean version - respects .gitignore)
echo [3] Cancel
echo.

set /p "CHOICE=Enter your choice (1, 2, or 3): "

if "%CHOICE%"=="1" (
    set "REMOTE_TARGET=%GITEA_REMOTE%"
    echo [INFO] Selected Gitea. Staging all files, including ignored ones.
    echo.
    echo [ACTION] Staging all files for Gitea...
    git add .
    :: Force add ignored files for Gitea
    for /f "delims=" %%i in ('git ls-files --others --ignored --exclude-standard') do (
        echo [+] Adding ignored file: "%%i"
        git add -f "%%i"
    )
) else if "%CHOICE%"=="2" (
    set "REMOTE_TARGET=%GITHUB_REMOTE%"
    echo [INFO] Selected GitHub. Staging files, respecting .gitignore.
    echo.
    echo [ACTION] Cleaning Git index of previously tracked but now ignored files...
    :: Untrack files that are in the index but should be ignored by .gitignore
    for /f "delims=" %%G in ('git ls-files --ignored --exclude-standard') do (
        echo [+] Untracking ignored file: "%%G"
        git rm --cached "%%G"
    )
    echo [ACTION] Staging changes for GitHub...
    git add .
) else if "%CHOICE%"=="3" (
    echo [INFO] Push cancelled.
    goto :eof
) else (
    echo [ERROR] Invalid choice. Push cancelled.
    goto :eof
)

:: --- Perform Commit ---
echo.
echo ===================================================
echo [ACTION] Committing changes with message: "%COMMIT_MSG%"
echo ===================================================

:: Check if there are any staged changes before committing
git diff --cached --quiet
if %errorlevel% equ 0 (
    echo [INFO] No changes to commit. Working tree is clean.
    echo [INFO] Aborting push.
    goto :eof
)

git commit -m "%COMMIT_MSG%"
if %errorlevel% neq 0 (
    echo [ERROR] Git commit failed. Aborting push.
    goto :eof
)
echo [+] Changes committed.

:: --- QoL: Confirmation ---
echo.
set /p "CONFIRM=Are you sure you want to push to %REMOTE_TARGET%? (y/n): "
if /i "%CONFIRM%" neq "y" (
    echo [INFO] Push cancelled by user.
    goto :eof
)

:: --- Execute Git Push ---
echo.
echo ===================================================
echo [ACTION] Running: git push %REMOTE_TARGET% %MAIN_BRANCH%
echo ===================================================
git push %REMOTE_TARGET% %MAIN_BRANCH%

if %errorlevel% equ 0 (
    echo.
    echo \033[92m[SUCCESS] Code pushed successfully to %REMOTE_TARGET%.\033[0m
    echo %date% %time% - SUCCESS: Pushed to %REMOTE_TARGET% %MAIN_BRANCH% >> "%LOG_FILE%"
) else (
    echo.
    echo \033[91m[ERROR] Failed to push code to %REMOTE_TARGET%. Check the output above for details.\033[0m
    echo %date% %time% - FAILED: Pushed to %REMOTE_TARGET% %MAIN_BRANCH% (ErrorLevel: %errorlevel%) >> "%LOG_FILE%"
)

echo.
echo Press any key to exit.
pause > nul

endlocal