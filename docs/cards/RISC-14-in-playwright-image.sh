#!/bin/sh
# Run a command in the current folder inside Playwright's own image (this host lacks Chromium's system libraries).
exec docker run --rm --ipc=host -e CI=1 -v "$(pwd)":/w -w /w mcr.microsoft.com/playwright:v1.65.2-noble sh -c "[ -d node_modules ] || npm ci --no-audit --no-fund >/tmp/npm-ci.log 2>&1; $1"
