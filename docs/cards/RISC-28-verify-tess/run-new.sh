#!/bin/bash
# Tess, RISC-28 Verify: the new app's recorder in each zone, plus check and the full unit run as controls.
# Usage: run-new.sh <tag>   (src mounted at /src, harness at /h, output at /out)
tag="$1"
rm -rf /work && cp -r /src /work && cd /work || exit 1
rm -rf node_modules
node --version > "/out/new-$tag-node.txt"
npm ci --no-audit --no-fund > "/out/new-$tag-npm.log" 2>&1
npx playwright install chromium > "/out/new-$tag-pw.log" 2>&1
mkdir -p src/zz-sbs
cp /h/new-zz-sbs.svelte.spec.ts src/zz-sbs/zz-sbs.svelte.spec.ts
cp /h/sbs-inputs.ts src/zz-sbs/zz-sbs-inputs.ts
cp /h/ser.ts src/zz-sbs/zz-ser.ts
cp /h/vitest.sbs.config.ts vitest.sbs.config.ts
for z in UTC Pacific/Kiritimati America/New_York Australia/Adelaide Asia/Kolkata America/St_Johns Europe/London; do
  f=$(echo "$z" | tr '/' '_')
  npx vitest --run --config vitest.sbs.config.ts --project "sbs-$z" > "/out/new-$tag-$f.log" 2>&1 || echo "FAILED $z" >> "/out/new-$tag-status.txt"
done
rm -rf src/zz-sbs vitest.sbs.config.ts
if [ "$2" = "full" ]; then
  npm run check > "/out/new-$tag-check.log" 2>&1 || echo "FAILED check" >> "/out/new-$tag-status.txt"
  npm run test:unit > "/out/new-$tag-unit.log" 2>&1 || echo "FAILED unit" >> "/out/new-$tag-status.txt"
fi
echo done >> "/out/new-$tag-status.txt"
