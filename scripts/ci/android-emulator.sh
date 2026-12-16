#!/bin/sh
set -eu

# Installed alongside the SDK binary so both the action and Detox use this launcher.
# Crashpad can include the initial environment even for variables QEMU never reads.
exec env -i \
    HOME="$HOME" PATH="$PATH" USER="${USER:-}" LANG="${LANG:-C.UTF-8}" \
    ANDROID_HOME="$ANDROID_HOME" ANDROID_SDK_ROOT="$ANDROID_HOME" \
    RUNNER_TRACKING_ID="${RUNNER_TRACKING_ID:-}" \
    "$ANDROID_HOME/emulator/emulator.real" "$@"
