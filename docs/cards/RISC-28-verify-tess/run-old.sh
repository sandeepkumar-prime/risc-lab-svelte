#!/bin/bash
# Tess, RISC-28 Verify: runs the old app's recorder spec in each time zone (inside node:18-bookworm).
set -e
cp -r /src /work
cd /work
node --version > /out/old-node.txt
npm ci --no-audit --no-fund > /out/old-npm.log 2>&1
npx playwright install --with-deps chromium > /out/old-pw.log 2>&1
export CHROME_BIN=$(node -e "console.log(require('playwright-core').chromium.executablePath())")
for z in UTC Pacific/Kiritimati America/New_York Australia/Adelaide Asia/Kolkata America/St_Johns Europe/London; do
  f=$(echo "$z" | tr '/' '_')
  TZ="$z" npx ng test --watch=false --browsers=ChromeHeadlessCI --include src/app/zz-sbs.spec.ts > "/out/old-$f.log" 2>&1 || echo "FAILED $z" >> /out/old-status.txt
done
# The old app's own unit specs once, as a control that the clone is sound.
npx ng test --watch=false --browsers=ChromeHeadlessCI > /out/old-allspecs.log 2>&1 || echo "FAILED all specs" >> /out/old-status.txt
echo done >> /out/old-status.txt
