#!/usr/bin/env bash

# Before first use:
# Install awscli (pip install awscli)
# Configure access credentials (aws configure), region is "eu-central-1"

# Usage:
# ./s3sync.sh DESTINATION [-clear]
#     DESTINATION  required, destination server
#     -clear       optional, delete previous uploads

function confirm {
    read -r -p "Are you sure? [y/N] " response
    if [[ $response =~ ^(yes|y)$ ]]; then
        echo "let's go!"
    else
        exit 2
    fi
}

SOURCE=../build/

# Set destination
if [ "$1" == "staging-wallet" ]; then
    BUCKET=stage.mytrezor.com
    DISTRIBUTION_ID=E24M0QWO692FQL
    DESTDIR=/wallet/web
elif [ "$1" == "staging-suite" ]; then
    BUCKET=staging-suite.trezor.io
    DISTRIBUTION_ID=E232X8775ST76R
    DESTDIR=/web
elif [ "$1" == "suite" ]; then
    BUCKET=suite.trezor.io
    DISTRIBUTION_ID=E4TDVEWU4P4CY
    DESTDIR=/web
else
    echo "Invalid destination: $1"
fi

echo "sync $SOURCE with $BUCKET"

if [ "$1" == "suite" ]; then
    confirm
fi

set -e
cd "$(dirname "$0")"

HEX='[0-9a-f]'
HASH8="$HEX$HEX$HEX$HEX$HEX$HEX$HEX$HEX"
# webpack's default `hashDigestLength` for `[hash]` in `assetModuleFilename`
HASH20="$HASH8$HASH8$HEX$HEX$HEX$HEX"
# Only files webpack named by their content hash: a new release gets new names, so they never go
# stale. Everything else (index.html, the shared worker, static/) keeps its name across releases.
HASHED_FILES=(
    "js/*.$HASH8.js*"
    "assets/$HASH20.*"
    "connect-popup/bootstrap.$HASH8.js*"
)

# The entry points link the hashed files of their release, so a browser revalidates them on every
# load and picks up a new release right away.
HTML_FILES='*.html'

IMMUTABLE_FILTERS=(--exclude '*')
MUTABLE_FILTERS=(--exclude "$HTML_FILES")
for pattern in "${HASHED_FILES[@]}"; do
    IMMUTABLE_FILTERS+=(--include "$pattern")
    MUTABLE_FILTERS+=(--exclude "$pattern")
done

DELETE=()
if [ "$2" == "-clear" ]; then
    # A sync deletes only files its filters let through, so each pass clears its own part.
    DELETE=(--delete)
fi

# The HTML goes last, so it never links a file that is not uploaded yet.
aws s3 sync "${DELETE[@]}" "${IMMUTABLE_FILTERS[@]}" --cache-control 'public, max-age=31536000, immutable' $SOURCE s3://"$BUCKET""$DESTDIR"
aws s3 sync "${DELETE[@]}" "${MUTABLE_FILTERS[@]}" --cache-control 'public, max-age=3600' $SOURCE s3://"$BUCKET""$DESTDIR"
aws s3 sync "${DELETE[@]}" --exclude '*' --include "$HTML_FILES" --cache-control 'no-cache' $SOURCE s3://"$BUCKET""$DESTDIR"

aws cloudfront create-invalidation --distribution-id "$DISTRIBUTION_ID" --paths "$DESTDIR/*"

echo "DONE"
