#!/bin/bash
# Runs the six mutants of RISC-27's sensitivity plan with prime-sensitivity.
W=/mnt/d/projects/AI-Labs/prime-plugin-test/risc/risc-lab-migration-programme/.prime/tmp/RISC-27/work
S=/mnt/d/projects/AI-Labs/prime-plugin-test/risc/risc-lab-migration-programme/.prime/tmp/RISC-27/sens
PS=/mnt/d/projects/AI-Labs/claude-plugins/plugins/prime/bin/prime-sensitivity
img() { echo "docker run --rm --ipc=host -e CI=1 -v \"\$(pwd)\":/w -v $W/node_modules:/w/node_modules -w /w mcr.microsoft.com/playwright:v1.65.2-noble sh -c 'npx vitest --run --project client $1'"; }
run() { n=$1; shift; $PS --repo "$W" --scratch "$S/m$n" --record "$S/m$n.json" "$@" > "$S/m$n.out" 2>&1; echo "m$n exit $?"; }
case "$1" in
1) run 1 --file src/lib/components/BarList.svelte --search '</span><strong>' --replace '</span> <strong>' \
   --test "$(img src/lib/components/BarList.svelte.spec.ts)" --test-name 'AC1 "dashboard alerts by scenario"' ;;
2) run 2 --file src/lib/components/BarChart.svelte --search '{format(s.values[i])}' --replace '{s.values[i]}' \
   --test "$(img src/lib/components/BarChart.svelte.spec.ts)" --test-name 'AC1 "missing values in a series"' ;;
3) run 3 --file src/lib/components/LineChart.svelte --search '(e.clientX - rect.left)' --replace 'e.clientX' \
   --test "$(img src/lib/components/LineChart.svelte.spec.ts)" --test-name 'AC2 "dashboard 30 days, unit alerts"' ;;
4) run 4 --file src/lib/components/LineChart.svelte --search '{#if point}' --replace '{#if hover >= 0}' --all \
   --test "$(img src/lib/components/LineChart.svelte.spec.ts)" --test-name 'AC7 when the data shrinks under the hover' ;;
5) run 5 --file src/lib/format.ts --search "	if (/^(sar|kyc|pep|edd|ach|ubo)\$/i.test(value)) return value.toUpperCase();
" --replace '' \
   --test "ln -s $W/node_modules node_modules && npx vitest --run --project server src/lib/format.status-label.spec.ts" --test-name "AC4 statusLabel gives the old pipe's output" ;;
6) run 6 --file src/lib/charts.ts --search 'return Math.ceil(v / mag) * mag;' --replace 'return Math.round(v / mag) * mag;' \
   --test "$(img src/lib/components/LineChart.svelte.spec.ts)" --test-name 'AC1 "14 days"' ;;
esac
# Added after the blind review (send-back of 2026-12-14): the reviewer's two surviving mutants, each table emptied in turn.
tab() { run $1 --file src/lib/format.ts --search "$2: $3" --replace "$2: {}" \
   --test "{ test -e node_modules || ln -s $W/node_modules node_modules; } && npx vitest --run --project server src/lib/format.status-label.tables.spec.ts" --test-name "AC4 statusLabel gives the old pipe's output for every table entry" ; }
case "$1" in
7) tab 7 alert ALERT_STATUS_LABEL ;;
8) tab 8 case CASE_STATUS_LABEL ;;
9) tab 9 sar SAR_STATUS_LABEL ;;
10) tab 10 role ROLE_LABEL ;;
11) tab 11 scenario SCENARIO_LABEL ;;
12) run 12 --file src/lib/components/BarList.svelte --search 'Math.max(0, ' --replace 'Math.max(1, ' \
   --test "{ test -e node_modules || ln -s $W/node_modules node_modules; } && npx vitest --run --project client src/lib/components/BarList.under-one.svelte.spec.ts" --test-name 'AC1 "largest value under one"' ;;
esac
# Added after the second blind review: the axis floor of the line and bar charts.
case "$1" in
13) run 13 --file src/lib/components/LineChart.svelte --search 'd.value), 1)' --replace 'd.value), 0)' \
   --test "{ test -e node_modules || ln -s $W/node_modules node_modules; } && npx vitest --run --project client src/lib/components/LineChart.under-one.svelte.spec.ts" --test-name 'AC1 "every value under one"' ;;
14) run 14 --file src/lib/components/BarChart.svelte --search 'Math.max(1, ...series' --replace 'Math.max(0, ...series' \
   --test "{ test -e node_modules || ln -s $W/node_modules node_modules; } && npx vitest --run --project client src/lib/components/BarChart.under-one.svelte.spec.ts" --test-name 'AC1 "every value under one"' ;;
esac
