#!/bin/sh
# Gradle wrapper script - delegates to Gradle installed by setup-gradle action
set -e
exec gradle "$@"
