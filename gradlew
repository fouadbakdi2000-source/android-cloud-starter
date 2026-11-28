#!/bin/sh
# Gradle wrapper script - delegates to Gradle installed by setup-gradle action
# This works with gradle/actions/setup-gradle which adds Gradle to PATH

set -e

exec gradle "$@"
