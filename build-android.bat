@echo off
set ANDROID_HOME=%LOCALAPPDATA%\Android\Sdk
set PATH=C:\Program Files\nodejs;%PATH%
cd /d C:\cns\mobile\android
call .\gradlew.bat assembleDebug >> C:\cns\build-output.txt 2>&1
echo Exit code: %ERRORLEVEL% >> C:\cns\build-output.txt
