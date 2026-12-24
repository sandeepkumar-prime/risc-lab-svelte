#!/bin/bash
# usage: e2emut.sh <mut repo> <name> ; mutation already applied in the repo
S=<scratch>; D=/tmp/claude-0/s/510586912374/scratchpad/tess59
R=$1; N=$2
cd $R && npm run build > $S/sens/e2e-$N-build.log 2>&1 || { echo "$N BUILD-FAILED"; exit 0; }
node $D/serve.mjs $R/build 4403 > /dev/null 2>&1 & SP=$!
sleep 1
cd $S/head && BASE_URL=http://localhost:4403 OUT=$S/sens/e2e-$N.json npx playwright test -c tess-pw.config.ts sar.spec.ts resilience.spec.ts mobile.spec.ts -g "SAR|/sar" > $S/sens/e2e-$N.log 2>&1; echo "$N exit $?"
kill $SP
python3 $D/e2esum.py $N $S/sens/e2e-$N.json | head -20
