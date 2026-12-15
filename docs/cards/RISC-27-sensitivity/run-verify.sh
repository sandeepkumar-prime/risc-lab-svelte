#!/bin/bash
# Mutants 15 to 18 for Verify's send-back (2026-12-15): each must fail a test of charts.as-old.svelte.spec.ts.
# Usage: run-verify.sh <worktree> <scratch> <prime-sensitivity> <n>. Chromium runs natively (macOS host).
W=$1
S=$2
PS=$3
T="{ test -e node_modules || ln -s $W/node_modules node_modules; } && npx vitest --run --project client src/lib/components/charts.as-old.svelte.spec.ts"
run() { n=$1; shift; "$PS" --repo "$W" --scratch "$S/m$n" --record "$S/m$n.json" "$@" > "$S/m$n.out" 2>&1; echo "m$n exit $?"; }
case "$4" in
15) run 15 --file src/lib/components/LineChart.svelte --search '<div class="chart" onmouseleave' \
   --replace '<div class="chart" role="presentation" onmouseleave' \
   --test "$T" --test-name 'AC3 "dashboard 30 days, unit alerts"' ;;
16) run 16 --file src/lib/components/BarList.svelte \
   --search 'use:oldStyle={{ width: `${max ? (d.value / max) * 100 : 0}%`, background: colors[i % colors.length] }}' \
   --replace 'style:width="{max ? (d.value / max) * 100 : 0}%" style:background={colors[i % colors.length]}' \
   --test "$T" --test-name 'AC1 "customer channel mix, money"' ;;
17) run 17 --file src/lib/components/old-style.ts --search 'node.style.setProperty(property, value);' \
   --replace 'node.style.cssText += `${property}: ${value};`;' \
   --test "$T" --test-name 'AC1 "customer channel mix, money"' ;;
18) run 18 --file src/lib/components/BarList.svelte \
   --search 'width: `${max ? (d.value / max) * 100 : 0}%`, background: colors[i % colors.length]' \
   --replace 'background: colors[i % colors.length], width: `${max ? (d.value / max) * 100 : 0}%`' \
   --test "$T" --test-name 'AC1 "dashboard alerts by scenario"' ;;
esac
