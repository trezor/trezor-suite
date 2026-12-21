#!/usr/bin/env bash

if [ -z "$GPG_CSC_USERID" ] || [ -z "$GPG_CSC_LINK" ] || [ -z "$GPG_CSC_KEY_PASSWORD" ]; then
  echo "GPG sign skipped"
  exit 0
fi

set -euo pipefail

BUILD_DIR=suite-app/desktop-app/build-electron
# Must stay in sync with SIGNED_VERSION_NOTATION in suite-app/desktop-app-main/src/libs/update-checker.ts.
# Suite Desktop refuses an update whose signature does not carry its version. The notation must stay non-critical
# (no "!" prefix), otherwise older Suite versions and `gpg --verify` would reject the signature.
VERSION_NOTATION=suite-desktop-version@trezor.io
VERSION=$(node -p "require('./packages/suite/package.json').suiteVersion")

shopt -s nullglob extglob

manifests=("$BUILD_DIR"/latest*.yml)
if [ ${#manifests[@]} -eq 0 ]; then
  echo "No update manifest found in $BUILD_DIR" >&2
  exit 1
fi

# Check consistency of manifests that were just built
for manifest in "${manifests[@]}"; do
  manifest_version=$(sed -n -E 's/^version: *//p' "$manifest")
  if [ "$manifest_version" != "$VERSION" ]; then
    echo "$manifest has version '$manifest_version', but suiteVersion is '$VERSION'" >&2
    exit 1
  fi
done

files=("$BUILD_DIR"/*.@(AppImage|zip|dmg|exe))
if [ ${#files[@]} -eq 0 ]; then
  echo "No file to sign found in $BUILD_DIR" >&2
  exit 1
fi

gpg --batch --import "$GPG_CSC_LINK"

for f in "${files[@]}"; do
  gpg --batch --local-user "$GPG_CSC_USERID" --armor --detach-sig --passphrase "$GPG_CSC_KEY_PASSWORD" --pinentry-mode loopback --sig-notation "$VERSION_NOTATION=$VERSION" "$f"
done
