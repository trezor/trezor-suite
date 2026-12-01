#!/usr/bin/env bash

# Validate that installing @trezor/connect* from the npm registry via yarn
# works for each consumer shape covered by fixtures/.

set -e

PACKAGE_VERSION="${1:?package version (e.g. 10.0.1 or "latest") required as first argument}"
export PACKAGE_VERSION

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck disable=SC1091
source "$SCRIPT_DIR/helpers.sh"

TEST_ROOT="$(mktemp -d -t connect-install-smoke-yarn.XXXXXX)"
trap 'rm -rf "$TEST_ROOT"' EXIT

cd "$TEST_ROOT"
npm --version
node --version
yarn --version

run_install_smoke connect registry-yarn type-check runtime
run_install_smoke connect-web registry-yarn type-check runtime
run_install_smoke connect-mobile registry-yarn type-check runtime
run_install_smoke connect-webextension registry-yarn type-check runtime

echo ""
echo "All yarn install-smoke fixtures passed."
