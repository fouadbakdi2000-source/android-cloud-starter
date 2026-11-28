#!/bin/sh
# Gradle wrapper script - standard wrapper
# This script downloads and runs Gradle 8.7

set -e

GRADLE_VERSION=8.7
GRADLE_DIST_URL=https://services.gradle.org/distributions/gradle-${GRADLE_VERSION}-bin.zip
GRADLE_USER_HOME=${GRADLE_USER_HOME:-$HOME/.gradle}
WRAPPER_DIR=$GRADLE_USER_HOME/wrapper/dists/gradle-${GRADLE_VERSION}-bin

# Find the extracted gradle directory
GRADLE_DIR=$(find "$WRAPPER_DIR" -maxdepth 1 -type d -name "gradle-${GRADLE_VERSION}" 2>/dev/null | head -1)

if [ -z "$GRADLE_DIR" ] || [ ! -f "$GRADLE_DIR/bin/gradle" ]; then
    echo "Downloading Gradle $GRADLE_VERSION..."
    mkdir -p "$WRAPPER_DIR"
    cd "$WRAPPER_DIR"
    curl -L -o gradle.zip "$GRADLE_DIST_URL"
    unzip -q gradle.zip
    rm gradle.zip
    GRADLE_DIR=$(find "$WRAPPER_DIR" -maxdepth 1 -type d -name "gradle-${GRADLE_VERSION}" | head -1)
fi

exec "$GRADLE_DIR/bin/gradle" "$@"
