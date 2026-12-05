#!/usr/bin/env bash
# Builds the self-hosted Paris basemap extract used by the map and the
# location picker. Run once; the result lives in public/map/paris.pmtiles.
#
# Requirements:
#   - the pmtiles CLI (a single binary from the go-pmtiles GitHub releases:
#     https://github.com/protomaps/go-pmtiles/releases)
#   - a recent daily build from https://maps.protomaps.com/builds
#
# Usage:
#   bash scripts/extract-paris-tiles.sh
#
# Override the build date if the default has been removed:
#   BUILD_DATE=20261128 bash scripts/extract-paris-tiles.sh
set -euo pipefail

BUILD_DATE="${BUILD_DATE:-20261128}"
SOURCE="https://build.protomaps.com/${BUILD_DATE}.pmtiles"
TARGET="public/map/paris.pmtiles"

# Approximate Paris bounding box, a little wider than the city itself.
BBOX="2.20,48.80,2.50,48.92"
MAX_ZOOM="${MAX_ZOOM:-14}"

mkdir -p "$(dirname "${TARGET}")"

echo "Dry run first to check the archive size..."
pmtiles extract "${SOURCE}" "${TARGET}" --bbox="${BBOX}" --maxzoom="${MAX_ZOOM}" --dry-run

echo "Extracting ${TARGET} (max zoom ${MAX_ZOOM})..."
pmtiles extract "${SOURCE}" "${TARGET}" --bbox="${BBOX}" --maxzoom="${MAX_ZOOM}"

echo "Done: ${TARGET}"
pause