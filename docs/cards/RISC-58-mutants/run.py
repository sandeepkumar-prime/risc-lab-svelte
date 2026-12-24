"""RISC-58: break the SAR page one guard at a time in a scratch copy and run the card's unit tests on each.
Usage: run.py <worktree> <copy>. Writes results.txt beside this file; the copy is removed at the end."""
import pathlib, re, shutil, subprocess, sys

work, copy = map(pathlib.Path, sys.argv[1:3])
PAGE = 'src/routes/(app)/sar/+page.svelte'
M = [
    ('address from page.state ignored', 'URLSearchParams(page.state.sarSearch ?? page.url.search)', 'URLSearchParams(page.url.search)'),
    ('address opened at ignored', 'URLSearchParams(page.state.sarSearch ?? page.url.search)', "URLSearchParams(page.state.sarSearch ?? '')"),
    ('sort state ignores dir', 'dir: filters.dir }', "dir: 'desc' }"),
    ('count request smaller', 'pageSize: 1000', 'pageSize: 20'),
    ('retry does not reload', 'void refresh;', ''),
    ('loading not raised on a reload', "\t\tloading = true;\n\t\terror = '';", "\t\terror = '';"),
    ('error not cleared on a reload', "\t\tloading = true;\n\t\terror = '';", '\t\tloading = true;'),
    ('request outside untrack', 'untrack(() => sars.list(listQuery(f), controller.signal))', 'sars.list(listQuery(f), controller.signal)'),
    ('signal not passed', 'sars.list(listQuery(f), controller.signal)', 'sars.list(listQuery(f))'),
    ('superseded answer shown', "\t\t\t\tif (controller.signal.aborted) return;\n\t\t\t\tresult = res;", '\t\t\t\tresult = res;'),
    ('loading not lowered on an answer', 'result = res;\n\t\t\t\tloading = false;', 'result = res;'),
    ('REVIEW 1 superseded error shown', "\t\t\t\tif (controller.signal.aborted) return;\n\t\t\t\terror = ", '\t\t\t\terror = '),
    ('error not shown', 'error = errorMessage(err);', ''),
    ('loading not lowered on an error', 'error = errorMessage(err);\n\t\t\t\tloading = false;', 'error = errorMessage(err);'),
    ('older load not aborted', 'return () => controller.abort();', ''),
    ('same address not ignored', 'if (search === (pending ?? page.state.sarSearch ?? page.url.search)) return;', ''),
    ('same address: pending not looked at', 'if (search === (pending ?? page.state.sarSearch ??', 'if (search === (page.state.sarSearch ??'),
    ('same address: shown state not looked at', '(pending ?? page.state.sarSearch ?? page.url.search)', '(pending ?? page.url.search)'),
    ('same address: opened address not looked at', '(pending ?? page.state.sarSearch ?? page.url.search)', "(pending ?? page.state.sarSearch ?? '')"),
    ('pending never set', 'pending = search;\n', '\n'),
    ('REVIEW 2 pending never reset', 'if (pending === search) pending = null;', ''),
    ('pending reset by any landing', 'if (pending === search) pending = null;', 'pending = null;'),
    ('not shallow', 'reset: false, shallow: true, ', 'reset: false, '),
    ('state not written', ', state: { sarSearch: search }', ''),
    ('change ignores pending', 'return pending === null ? filters : parseFilters(new URLSearchParams(pending));', 'return filters;'),
    ('clear does nothing', 'navigate(clearSearch());', ''),
    ('submit not prevented', 'event?.preventDefault();', ''),
    ('search ignores the box', "q: box?.value ?? ''", "q: ''"),
    ('row also opens on the link', "if ((event.target as Element | null)?.closest('a')) return;", ''),
    ('row does not open', 'void goto(`/sar/${s.id}`);', ''),
    ('search event not wired', "input.addEventListener('search', onSearch);", ''),
    ('header link href', 'href="/cases?status=pending_review,escalated"', 'href="/cases"'),
    ('strip not marked', 'class:is-active={filters.status === s}', ''),
    ('strip click dead', 'onclick={() => update({ status: toggleStatus(current().status, s) })}', ''),
    ('strip toggles on the shown status', 'toggleStatus(current().status, s)', 'toggleStatus(filters.status, s)'),
    ('strip: no dash before counts', "counts ? (counts[s] ?? 0) : '–'", 'counts?.[s] ?? 0'),
    ('strip: no 0 for none', '(counts[s] ?? 0)', '(counts[s])'),
    ('form submit dead', 'onsubmit={search}', ''),
    ('box does not show q', 'value={filters.q}', ''),
    ('jurisdiction not shown', 'value={filters.jurisdiction}\n', '\n'),
    ('jurisdiction dead', 'onchange={(e) => update({ jurisdiction: e.currentTarget.value })}', ''),
    ('Clear always shown', '{#if filters.q || filters.status || filters.jurisdiction}', '{#if true}'),
    ('Clear not for q', '{#if filters.q || filters.status ||', '{#if filters.status ||'),
    ('Clear not for status', 'filters.q || filters.status || filters.jurisdiction', 'filters.q || filters.jurisdiction'),
    ('Clear not for jurisdiction', 'filters.q || filters.status || filters.jurisdiction', 'filters.q || filters.status'),
    ('Clear dead', 'onclick={clear}', ''),
    ('error state hidden', '{#if error}', '{#if false}'),
    ('Try again dead', ' onretry={() => refresh++}', ''),
    ('skeleton without loading', '{#if loading && !result}', '{#if !result}'),
    ('skeleton on a reload', '{#if loading && !result}', '{#if loading}'),
    ('skeleton rows', 'rows={8}', 'rows={5}'),
    ('REVIEW 3 old table beside the error', '{#if !error && result}', '{#if result}'),
    ('empty state always', '{#if !result.items.length}', '{#if true}'),
    ('empty state never', '{#if !result.items.length}', '{#if false}'),
    ('empty table drawn', '{#if result.items.length}', '{#if true}'),
    ('table not dimmed', ' class:is-loading={loading}', ''),
    ('sort Subject dead', '<SortHeader key="customerName" state={sortState} onsortchange={update}>', '<SortHeader key="customerName" state={sortState}>'),
    ('sort Updated dead', '<SortHeader key="updatedAt" state={sortState} onsortchange={update} ', '<SortHeader key="updatedAt" state={sortState} '),
    ('row click dead', ' onclick={(e) => open(e, s)}', ''),
    ('link stops its click', 'href="/sar/{s.id}">', 'href="/sar/{s.id}" onclick={(e) => e.stopPropagation()}>'),
    ('no typology text', " || 'No typology selected'", ''),
    ('reference always', '{#if s.referenceNo}', '{#if true}'),
    ('reference never', '{#if s.referenceNo}', '{#if false}'),
    ('reviewer always', '{#if s.reviewer}', '{#if true}'),
    ('reviewer never', '{#if s.reviewer}', '{#if false}'),
    ('paging page', '\t\t\tpage={filters.page}\n', ''),
    ('paging size', '\t\t\tpageSize={filters.pageSize}\n', ''),
    ('paging total', 'total={result.total}', 'total={result.items.length}'),
    ('page change dead', 'onpagechange={(p) => update({ page: p })}', ''),
    ('page size change dead', 'onpagesizechange={(n) => update({ pageSize: n })}', ''),
]

shutil.rmtree(copy, ignore_errors=True)
shutil.copytree(work, copy, symlinks=True, ignore=lambda d, names: [n for n in names if pathlib.Path(d) == work and n in ('.git', 'build', 'test-results', 'docs')])
page = copy / PAGE
source = page.read_text()
out = []


def tests():
    (copy / '.vitest/json/output.json').unlink(missing_ok=True)
    r = subprocess.run([str(copy / 'node_modules/.bin/vitest'), '--run', '--root', str(copy), 'src/acceptance/risc-58', '--reporter=json'],
                       cwd=copy, capture_output=True, text=True, timeout=600)
    import json
    report = copy / '.vitest/json/output.json'
    j = json.loads(report.read_text()) if report.exists() else None
    if not j:
        return None, [r.stdout[-300:] + r.stderr[-300:]]
    failed = [a['title'] for f in j['testResults'] for a in f['assertionResults'] if a['status'] == 'failed']
    return j['numPassedTests'], failed


try:
    passed, failed = tests()
    out.append(f'baseline: {passed} passed, {len(failed)} failed')
    if not passed or failed:
        raise SystemExit('baseline not clean: ' + str(failed))
    for name, old, new in M:
        if source.count(old) < 1:
            out.append(f'NOT APPLIED  {name}')
            continue
        page.write_text(source.replace(old, new, 1))
        passed, failed = tests()
        verdict = 'INCONCLUSIVE' if passed is None else 'KILLED' if failed else 'SURVIVED'
        out.append(f'{verdict:12} {name} | {len(failed)} failed | {failed[0][:110] if failed else ""}')
finally:
    pathlib.Path(__file__).with_name('results.txt').write_text('\n'.join(out) + '\n')
    shutil.rmtree(copy, ignore_errors=True)
print('\n'.join(out))
