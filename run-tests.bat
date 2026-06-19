@echo off
REM Run tests for GAE_BPALogComponent without group policy restrictions

setlocal enabledelayedexpansion

set NODE_EXE=C:\dev\nodejs\node.exe
set JEST_PATH=.\node_modules\jest\bin\jest.js
set MODE=%1
if "%MODE%"=="" set MODE=development

echo.
echo GAE_BPALogComponent - Test Runner
echo ==================================
echo.

if not exist "%NODE_EXE%" (
    echo ERROR: Node.js not found at %NODE_EXE%
    pause
    exit /b 1
)

echo Running tests in %MODE% mode...
echo.

if "%MODE%"=="development" (
    echo Development mode: OData service tests ^(silent^)
    %NODE_EXE% %JEST_PATH% --testPathIgnorePatterns=native --coverageReporters=text --reporters=default --silent
    goto :done
)

if "%MODE%"=="verbose" (
    echo Verbose mode: OData service tests with output
    %NODE_EXE% %JEST_PATH% --testPathIgnorePatterns=native --coverageReporters=text --reporters=default
    goto :done
)

if "%MODE%"=="all" (
    echo All tests mode
    %NODE_EXE% %JEST_PATH%
    goto :done
)

if "%MODE%"=="hybrid" (
    echo Hybrid mode ^(requires database^)
    echo Note: This requires better-sqlite3 native module compiled
    %NODE_EXE% %JEST_PATH% --detectOpenHandles --forceExit --silent --coverageReporters=text --reporters=default
    goto :done
)

:done
if %ERRORLEVEL% equ 0 (
    echo.
    echo Tests passed!
) else (
    echo.
    echo Tests failed with exit code: %ERRORLEVEL%
)

exit /b %ERRORLEVEL%
