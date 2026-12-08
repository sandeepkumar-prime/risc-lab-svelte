#!/bin/sh
# RISC-6 acceptance tests: one function per criterion, named by its number.
#
# Usage:
#   sh docs/cards/RISC-6-check.sh --repo <risc-lab-svelte checkout of card/RISC-6> \
#       --facts <programme>/.prime/facts.md --clone <fresh risc-lab clone> \
#       --person-copy <person's risc-lab copy, read only> \
#       [--rerun --node-bin <Node 18 bin dir> --chrome <Chrome binary> --out <scratch dir>]
#
# Default mode reads files and git only. --rerun also runs the reference's four
# commands in the clone on Node 18 and compares the results with the card file.
# Prints PASS or FAIL per test; exits 1 if any test fails.

BASE_SHA=cba2465ce82b60efbbf43c87e4a29fa85fac1e48
BASE_SHORT=cba2465
E2E_TOTAL=252
UNIT_TOTAL=200

REPO= FACTS= CLONE= PERSON= RERUN=0 NODE_BIN= CHROME= OUT=
while [ $# -gt 0 ]; do
  case "$1" in
    --repo) REPO=$2; shift 2 ;;
    --facts) FACTS=$2; shift 2 ;;
    --clone) CLONE=$2; shift 2 ;;
    --person-copy) PERSON=$2; shift 2 ;;
    --rerun) RERUN=1; shift ;;
    --node-bin) NODE_BIN=$2; shift 2 ;;
    --chrome) CHROME=$2; shift 2 ;;
    --out) OUT=$2; shift 2 ;;
    *) echo "unknown argument: $1" >&2; exit 2 ;;
  esac
done
for v in REPO FACTS CLONE PERSON; do
  eval "val=\$$v"
  [ -n "$val" ] || { echo "missing --$(echo $v | tr 'A-Z' 'a-z')" >&2; exit 2; }
done
if [ "$RERUN" = 1 ]; then
  [ -n "$NODE_BIN" ] && [ -n "$CHROME" ] && [ -n "$OUT" ] || { echo "--rerun needs --node-bin, --chrome and --out" >&2; exit 2; }
  mkdir -p "$OUT"
fi

CARD="$REPO/docs/cards/RISC-6.md"
LIST="$REPO/docs/cards/RISC-6-e2e-baseline.txt"
FAILED=0
REASONS=

fail() { REASONS="$REASONS
    - $1"; }
report() {
  if [ -z "$REASONS" ]; then echo "PASS $1"; else echo "FAIL $1$REASONS"; FAILED=1; fi
  REASONS=
}
has() { grep -qF -- "$2" "$1" || fail "$1 lacks: $2"; }
# the card file's table row for a command must also say its result
row_has() { grep -E '^\| `' "$1" | grep -F -- "$2\` |" | grep -qF -- "$3" || fail "card file row for '$2' lacks: $3"; }

AC1_card_file_records_baseline_results() {
  [ -f "$CARD" ] || { fail "no card file at $CARD"; report AC1_card_file_records_baseline_results; return; }
  has "$CARD" "$BASE_SHORT"
  has "$CARD" "Node 18"
  row_has "$CARD" "npm run test:unit" "TOTAL: $UNIT_TOTAL SUCCESS"
  row_has "$CARD" "npm run test:e2e" "$E2E_TOTAL passed"
  row_has "$CARD" "npm run test:e2e" "0 failed"
  row_has "$CARD" "npm run build" "exit 0"
  row_has "$CARD" "npm run typecheck:e2e" "exit 0"
  if [ "$RERUN" = 1 ]; then
    v=$(PATH="$NODE_BIN:$PATH" node --version)
    case "$v" in v18.*) ;; *) fail "node in $NODE_BIN is $v, not v18" ;; esac
    [ "$(git -C "$CLONE" rev-parse HEAD)" = "$BASE_SHA" ] || fail "clone is not at $BASE_SHA"
    (cd "$CLONE" && PATH="$NODE_BIN:$PATH" CHROME_BIN="$CHROME" npm run test:unit) > "$OUT/rerun-unit.log" 2>&1 \
      || fail "npm run test:unit exited non-zero ($OUT/rerun-unit.log)"
    grep -qF "TOTAL: $UNIT_TOTAL SUCCESS" "$OUT/rerun-unit.log" || fail "unit run lacks TOTAL: $UNIT_TOTAL SUCCESS"
    (cd "$CLONE" && PATH="$NODE_BIN:$PATH" npm run test:e2e -- --reporter=list) > "$OUT/rerun-e2e.log" 2>&1 \
      || fail "npm run test:e2e exited non-zero ($OUT/rerun-e2e.log)"
    grep -qE "^[[:space:]]*$E2E_TOTAL passed" "$OUT/rerun-e2e.log" || fail "e2e run lacks '$E2E_TOTAL passed'"
    grep -qE "^[[:space:]]*[0-9]+ (failed|flaky|skipped)" "$OUT/rerun-e2e.log" && fail "e2e run has failed, flaky or skipped tests"
    (cd "$CLONE" && PATH="$NODE_BIN:$PATH" npm run build) > "$OUT/rerun-build.log" 2>&1 \
      || fail "npm run build exited non-zero ($OUT/rerun-build.log)"
    (cd "$CLONE" && PATH="$NODE_BIN:$PATH" npm run typecheck:e2e) > "$OUT/rerun-typecheck.log" 2>&1 \
      || fail "npm run typecheck:e2e exited non-zero ($OUT/rerun-typecheck.log)"
  fi
  report AC1_card_file_records_baseline_results
}

AC2_e2e_list_committed_beside_card_file() {
  [ -f "$LIST" ] || { fail "no list at $LIST"; report AC2_e2e_list_committed_beside_card_file; return; }
  git -C "$REPO" ls-files --error-unmatch docs/cards/RISC-6-e2e-baseline.txt > /dev/null 2>&1 || fail "list is not tracked"
  git -C "$REPO" diff --quiet HEAD -- docs/cards/RISC-6-e2e-baseline.txt || fail "list differs from the committed one"
  n=$(wc -l < "$LIST" | tr -d ' ')
  [ "$n" = "$E2E_TOTAL" ] || fail "list has $n lines, not $E2E_TOTAL"
  u=$(sort -u "$LIST" | wc -l | tr -d ' ')
  [ "$u" = "$n" ] || fail "list has duplicate lines ($u unique of $n)"
  # per-file counts in the card file ("admin 16, alerts 25, ...") must match the list
  counts=$(grep -F "E2E per spec file:" "$CARD" | sed -E 's/.*E2E per spec file: ([^(]*) \(.*/\1/')
  [ -n "$counts" ] || fail "card file has no 'E2E per spec file:' line"
  old_ifs=$IFS; IFS=,
  for pair in $counts; do
    IFS=$old_ifs
    set -- $pair
    got=$(grep -c -- "› $1.spec.ts:" "$LIST")
    [ "$got" = "$2" ] || fail "card file says $1 $2, list has $got"
    IFS=,
  done
  IFS=$old_ifs
  if [ "$RERUN" = 1 ]; then
    if [ -f "$OUT/rerun-e2e.log" ]; then
      sed -n -E 's/^[[:space:]]*✓[[:space:]]+[0-9]+ (\[[a-z]+\] › .*) \([0-9.]+m?s\)$/\1/p' "$OUT/rerun-e2e.log" \
        | LC_ALL=C sort > "$OUT/rerun-e2e-list.txt"
      diff "$LIST" "$OUT/rerun-e2e-list.txt" > "$OUT/rerun-e2e-list.diff" \
        || fail "re-run list differs from the committed list ($OUT/rerun-e2e-list.diff)"
    else
      fail "no re-run e2e log; AC1 runs it first"
    fi
  fi
  report AC2_e2e_list_committed_beside_card_file
}

AC3_risc_lab_unchanged() {
  [ "$(git -C "$CLONE" rev-parse HEAD)" = "$BASE_SHA" ] || fail "clone is not at $BASE_SHA"
  [ -z "$(git -C "$CLONE" status --porcelain)" ] || fail "clone has changes: $(git -C "$CLONE" status --porcelain | head -3 | tr '\n' ' ')"
  remote=$(git -C "$CLONE" ls-remote origin refs/heads/main | cut -f1)
  if [ "$remote" != "$BASE_SHA" ]; then
    git -C "$CLONE" merge-base --is-ancestor "$BASE_SHA" "$remote" 2> /dev/null \
      || fail "origin main is $remote and does not contain $BASE_SHA here"
  fi
  [ "$(git -C "$PERSON" rev-parse HEAD)" = "$BASE_SHA" ] || fail "person's copy is not at $BASE_SHA"
  other=$(git -C "$REPO" diff --name-only main...HEAD | grep -v '^docs/cards/')
  [ -z "$other" ] || fail "card branch changes files outside docs/cards/: $other"
  local_changes=$(git -C "$PERSON" status --porcelain)
  [ -z "$local_changes" ] || echo "NOTE person's copy has its own uncommitted changes (not this card's): $(echo "$local_changes" | tr '\n' ' ')"
  report AC3_risc_lab_unchanged
}

AC4_reference_gates_in_facts_none_applies() {
  [ -f "$FACTS" ] || { fail "no facts file at $FACTS"; report AC4_reference_gates_in_facts_none_applies; return; }
  has "$FACTS" "Reference gates"
  has "$FACTS" "Unit test runner"
  has "$FACTS" "E2E runner"
  has "$FACTS" "Type checking"
  has "$FACTS" "Bundle budgets"
  has "$FACTS" "Linting"
  has "$FACTS" "Coverage thresholds"
  has "$CARD" "Reference gates: none carried over as criteria for this card"
  report AC4_reference_gates_in_facts_none_applies
}

AC1_card_file_records_baseline_results
AC2_e2e_list_committed_beside_card_file
AC3_risc_lab_unchanged
AC4_reference_gates_in_facts_none_applies
exit $FAILED
