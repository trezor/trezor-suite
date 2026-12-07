#!/usr/bin/env bash

# Validate that installing @trezor/connect* from the npm registry works for
# each consumer shape covered by fixtures/.

set -e

PACKAGE_VERSION="${1:?package version (e.g. 10.0.1 or "latest") required as first argument}"
export PACKAGE_VERSION

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck disable=SC1091
source "$SCRIPT_DIR/helpers.sh"

TEST_ROOT="$(mktemp -d -t connect-install-smoke-npm.XXXXXX)"
trap 'rm -rf "$TEST_ROOT"' EXIT

cd "$TEST_ROOT"
npm --version
node --version

run_install_smoke connect registry-npm type-check runtime
run_install_smoke connect-web registry-npm type-check runtime
run_install_smoke connect-mobile registry-npm type-check runtime
run_install_smoke connect-webextension registry-npm type-check runtime

echo ""
echo "All npm install-smoke fixtures passed."
