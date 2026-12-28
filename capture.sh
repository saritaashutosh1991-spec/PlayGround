#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
CAPTURE_URL="${CAPTURE_URL:?Set CAPTURE_URL to the exact page URL to capture}"
CAPTURE_DIR="${CAPTURE_DIR:?Set CAPTURE_DIR to the evidence output directory}"
RUNTIME_DIR="${RUNTIME_DIR:-/home/runner/work/_temp/omgithub-runtime}"

cd "$PROJECT_DIR"
/usr/bin/time -p mkdir -p "$CAPTURE_DIR"

# Delegate to the worker's configured headed-Chromium capture implementation; it owns and
# closes its browser, waits for page rendering, and distinguishes transient browser failures.
/usr/bin/time -p node "$RUNTIME_DIR/scripts/default-capture.mjs"
