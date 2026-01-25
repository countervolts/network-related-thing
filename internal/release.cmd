@echo off
setlocal enabledelayedexpansion

REM Define paths
set "LOG_DIR=%APPDATA%\ayosbypasser"
set "TEMP_BUILD_DIR=%LOG_DIR%\dev-release"
set "LOG_FILE=%LOG_DIR%\release.log"
set "RELEASE_DIR=%USERPROFILE%\Desktop\release"
set "PYTHON_DIST_DIR=%TEMP_BUILD_DIR%\py_dist"
REM set "ELECTRON_DIST_DIR=electron-wrapper\dist" -> Electron build is disabled

REM Change to the project's root directory
cd ..
echo Current directory: %CD%

REM Clean up previous build artifacts and temporary files
echo Cleaning up build environment...
if not exist "%LOG_DIR%" mkdir "%LOG_DIR%"
if exist "%LOG_FILE%" del "%LOG_FILE%"
if exist "%TEMP_BUILD_DIR%" rmdir /s /q "%TEMP_BUILD_DIR%"
if exist "%RELEASE_DIR%" rmdir /s /q "%RELEASE_DIR%"
REM if exist "%cd%\server.exe" del "%cd%\server.exe" -> This was for Electron build, no longer needed
mkdir "%TEMP_BUILD_DIR%"
mkdir "%PYTHON_DIST_DIR%"
mkdir "%RELEASE_DIR%"
echo [+] Build environment prepared.

echo ===================================================
echo STEP 1: BUILDING PYTHON EXECUTABLE WITH NUITKA
echo ===================================================

echo [1/2] Compiling auto-bypass service...
echo      - Invoking Nuitka for auto_bypass.py... (This may take a moment)
py -3.12 -m nuitka src/auto_bypass.py ^
  --onefile ^
  --standalone ^
  --mingw64 ^
  --windows-console-mode=disable ^
  --output-dir="%PYTHON_DIST_DIR%" ^
  --output-filename=auto_bypass_service.exe ^
  --windows-icon-from-ico="%cd%\favicon.ico" ^
  --include-data-dir="%cd%\src=src" ^
  --jobs=32 ^
  --remove-output ^
  --enable-plugin=no-qt

if %errorlevel% neq 0 (
    echo [!] Nuitka failed to compile auto-bypass service. Check %LOG_FILE% for details.
    pause
    exit /b %errorlevel%
)
echo      - Nuitka compilation of auto_bypass_service.exe successful.

echo.
echo #############################################################
echo #           NOW COMPILING THE MAIN SERVER EXECUTABLE          #
echo #############################################################
echo.

echo [2/2] Compiling main server and embedding service...
echo      - Invoking Nuitka for server.py... (This may take a moment)
py -3.12 -m nuitka server.py ^
  --onefile ^
  --standalone ^
  --mingw64 ^
  --output-dir="%PYTHON_DIST_DIR%" ^
  --output-filename=server.exe ^
  --windows-icon-from-ico="%cd%\favicon.ico" ^
  --include-data-file="%cd%\index.html=index.html" ^
  --include-data-file="%cd%\favicon.ico=favicon.ico" ^
  --include-data-dir="%cd%\src=src" ^
  --include-data-file="%PYTHON_DIST_DIR%\auto_bypass_service.exe=auto_bypass_service.exe" ^
  --jobs=32 ^
  --remove-output ^
  --enable-plugin=no-qt

if %errorlevel% neq 0 (
    echo [!] Nuitka failed to compile main server. Check %LOG_FILE% for details.
    pause
    exit /b %errorlevel%
)
echo      - Nuitka compilation of server.exe successful.

echo [+] Python executable built successfully.

REM ===================================================
REM STEP 2: BUILDING ELECTRON APPLICATION - DISABLED
REM ===================================================
REM echo Preparing server.exe for Electron build...
REM copy "%PYTHON_DIST_DIR%\server.exe" "%cd%\server.exe" /Y >nul
REM
REM cd electron-wrapper
REM echo Building Electron application...
REM call npm run build >> "%LOG_FILE%" 2>&1
REM if %errorlevel% neq 0 (
REM     echo [!] Electron build failed. Check %LOG_FILE% for details.
REM     cd ..
REM     pause
REM     exit /b %errorlevel%
REM )
REM echo [+] Electron portable application built successfully.
REM cd ..

echo ===================================================
echo STEP 2: FINALIZING RELEASE
echo ===================================================

echo Copying build artifacts to release folder on Desktop...

REM Copy Python executable
if exist "%PYTHON_DIST_DIR%\server.exe" (
    copy "%PYTHON_DIST_DIR%\server.exe" "%RELEASE_DIR%\" >nul
    echo [+] Copied: server.exe
) else (
    echo [!] Python executable not found.
)

REM Copy Electron portable executable - DISABLED
REM if exist "%ELECTRON_DIST_DIR%\Network Related Thing.exe" (
REM     copy "%ELECTRON_DIST_DIR%\Network Related Thing.exe" "%RELEASE_DIR%\" >nul
REM     echo [+] Copied: Network Related Thing.exe
REM ) else (
REM     echo [!] Electron portable executable not found.
REM )

REM Create ZIP of Python executable
if exist "%PYTHON_DIST_DIR%\server.exe" (
    echo Zipping Python executable...
    "C:\Program Files\7-Zip\7z.exe" a -tzip -mx=0 "%RELEASE_DIR%\server.zip" "%PYTHON_DIST_DIR%\server.exe" >> "%LOG_FILE%" 2>&1
    echo [+] Created: server.zip
)

echo.
echo Cleaning up temporary files...
if exist "%TEMP_BUILD_DIR%" rmdir /s /q "%TEMP_BUILD_DIR%"
REM if exist "%cd%\server.exe" del "%cd%\server.exe" -> This was for Electron build, no longer needed
echo [+] Cleanup complete.

echo.
echo ===================================================
echo Build completed! Files are in the 'release' folder on your Desktop.
echo ===================================================
echo.
echo Press Enter to open the release folder...
pause > nul