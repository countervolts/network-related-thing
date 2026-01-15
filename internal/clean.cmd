@echo off
setlocal enabledelayedexpansion

REM Parse command-line arguments
set CLEAN_PYTHON=0
set CLEAN_ELECTRON=0

if "%~1"=="" (
  REM No arguments, clean both
  set CLEAN_PYTHON=1
  set CLEAN_ELECTRON=1
) else (
  REM Process arguments
  :parse_args
  if "%~1"=="-p" (
    set CLEAN_PYTHON=1
    shift
    goto :parse_args
  )
  if "%~1"=="-e" (
    set CLEAN_ELECTRON=1
    shift
    goto :parse_args
  )
  if "%~1"=="-h" (
    echo Usage: clean.cmd [-p] [-e] [-h]
    echo   -p  Clean Python files and directories
    echo   -e  Clean Electron wrapper
    echo   -h  Show this help message
    echo   No flags will clean both Python and Electron
    exit /b 0
  )
  if "%~1" NEQ "" (
    shift
    goto :parse_args
  )
)

REM If no valid flags were provided, clean both
if %CLEAN_PYTHON%==0 if %CLEAN_ELECTRON%==0 (
  set CLEAN_PYTHON=1
  set CLEAN_ELECTRON=1
)

REM Change to parent directory
cd ..
echo Current directory: %CD%

if %CLEAN_PYTHON%==1 (
  echo ===== Cleaning Python Project Files =====
  if exist "release" (
    echo Removing contents from release folder...
    del /f /q "release\*.*" >nul 2>&1
    echo Release folder cleaned.
  )

  echo ===== Cleaning Python Folders =====
  set t=0
  set df=0
  set fx=0

  REM Process each directory except electron-wrapper
  for /d %%a in (*) do (
    if /I not "%%a"=="electron-wrapper" (
      pushd "%%a"
      
      REM Clean __pycache__, dist, build folders
      for %%i in (__pycache__ dist build) do (
        for /d /r %%d in (%%i) do (
          if exist "%%d" (
            echo Found: %%d
            for /f "usebackq tokens=3" %%s in (`dir /a /s "%%d" ^| findstr /i /c:"File(s)"`) do set /a "t+=%%s"
            for /f "usebackq" %%f in (`dir /a-d /b /s "%%d\*" 2^>nul ^| find /c /v ""`) do set /a "fx+=%%f"
            rd /s /q "%%d"
            set /a df+=1
          )
        )
      )
      
      REM Clean .pyc and .spec files
      for /r %%f in (*.pyc *.spec) do (
        if exist "%%f" (
          echo Found: %%f
          for /f "usebackq tokens=3" %%s in (`dir /a "%%f" ^| findstr /i /c:"1 File(s)"`) do set /a "t+=%%s"
          del /q "%%f"
          set /a fx+=1
        )
      )
      
      popd
    )
  )
  
  REM Also clean in the root directory
  for %%i in (__pycache__ dist build) do (
    if exist "%%i" (
      echo Found: %%i
      for /f "usebackq tokens=3" %%s in (`dir /a /s "%%i" ^| findstr /i /c:"File(s)"`) do set /a "t+=%%s"
      for /f "usebackq" %%f in (`dir /a-d /b /s "%%i\*" 2^>nul ^| find /c /v ""`) do set /a "fx+=%%f"
      rd /s /q "%%i"
      set /a df+=1
    )
  )
  
  for %%f in (*.pyc *.spec) do (
    if exist "%%f" (
      echo Found: %%f
      for /f "usebackq tokens=3" %%s in (`dir /a "%%f" ^| findstr /i /c:"1 File(s)"`) do set /a "t+=%%s"
      del /q "%%f"
      set /a fx+=1
    )
  )

  set /a kb=t/1024
  set /a mb=t/1024/1024
  echo.
  echo ===== Python Cleanup Complete =====
  echo Deleted %df% folders, %fx% files
  echo Freed up %t% bytes (%kb% KB, %mb% MB)
  echo.
)

if %CLEAN_ELECTRON%==1 (
  echo ===== Cleaning and Rebuilding Electron Wrapper =====
  
  cd electron-wrapper
  
  REM Clean .electron-cache directory
  if exist ".electron-cache" (
    echo Removing .electron-cache directory...
    rd /s /q .electron-cache
    echo .electron-cache directory removed.
  )
  
  REM Clean dist folder in electron-wrapper
  if exist "dist" (
    echo Removing dist folder in electron-wrapper...
    rd /s /q dist
    echo dist folder removed.
  )

  echo Cleaning npm cache and node_modules...
  call npm cache clean --force
  if exist "node_modules" (
    echo Removing existing node_modules folder...
    rd /s /q node_modules
    echo node_modules folder removed.
  )

  echo Installing dependencies...
  call npm install

  echo.
  echo Rebuilding Electron modules...
  call npm run rebuild

  echo.
  echo ===== Electron Wrapper Prepared =====
  echo The project is now ready for you to run 'npm run build'
  
  REM Return to parent directory
  cd ..
)

REM Return to the original directory
cd internal

echo.
if %CLEAN_PYTHON%==1 if %CLEAN_ELECTRON%==1 (
  echo All operations completed successfully!
) else if %CLEAN_PYTHON%==1 (
  echo Python cleanup completed successfully!
) else if %CLEAN_ELECTRON%==1 (
  echo Electron cleanup completed successfully!
)

endlocal