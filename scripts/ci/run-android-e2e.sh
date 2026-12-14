#!/usr/bin/env bash
set -euo pipefail

# android-emulator-runner runs each script line separately, so the branching lives here.
args=(--config="$RUNNER_CONFIG" --headless --quarantine)
if [[ "$TEST_GROUP" == funded ]]; then
    export E2E_WALLET_TESTS=only
else
    args+=(--shard="$TEST_GROUP" --totalShards=5)
    export E2E_WALLET_TESTS=exclude
fi

exec yarn test:e2e "${args[@]}"
