@echo off
rem Gradle wrapper for Windows
set GRADLE_VERSION=8.7
set GRADLE_DIST_URL=https://services.gradle.org/distributions/gradle-%GRADLE_VERSION%-bin.zip
set GRADLE_USER_HOME=%GRADLE_USER_HOME%%USERPROFILE%\.gradle
set WRAPPER_DIR=%GRADLE_USER_HOME%\wrapper\dists\gradle-%GRADLE_VERSION%-bin

rem Find the extracted gradle directory
for /d %%i in ("%WRAPPER_DIR%\gradle-%GRADLE_VERSION%") do set GRADLE_DIR=%%i

if not exist "%GRADLE_DIR%\bin\gradle.bat" (
    echo Downloading Gradle %GRADLE_VERSION%...
    mkdir "%WRAPPER_DIR%" 2>nul
    cd /d "%WRAPPER_DIR%"
    curl -L -o gradle.zip %GRADLE_DIST_URL%
    tar -xf gradle.zip
    del gradle.zip
    for /d %%i in ("%WRAPPER_DIR%\gradle-%GRADLE_VERSION%") do set GRADLE_DIR=%%i
)

"%GRADLE_DIR%\bin\gradle.bat" %*
