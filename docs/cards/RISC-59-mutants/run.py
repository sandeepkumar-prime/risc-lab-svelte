"""RISC-59: break the SAR editor (its rules module and its page) one guard at a time in a scratch copy and run the
card's unit tests on each (AC3, the server project, for the module; AC4, the client project, for the page), as RISC-58's run.py. Usage: run.py <worktree> <copy> [n,n,...]. The copy shares the
worktree's node_modules by a symlink and is removed at the end. Writes results.txt beside this file."""
import json, pathlib, shutil, subprocess, sys

work, copy = map(pathlib.Path, sys.argv[1:3])
ONLY = {int(n) for n in sys.argv[3].split(',')} if len(sys.argv) > 3 else None  # a rerun of some mutants by number
MOD = 'src/routes/(app)/sar/[id]/sar-editor.ts'
PAGE = 'src/routes/(app)/sar/[id]/+page.svelte'
M = [
    # the rules module
    (MOD, 'MIN_NARRATIVE = 200', 'MIN_NARRATIVE = 199'),
    (MOD, 'MAX_NARRATIVE = 8000', 'MAX_NARRATIVE = 8001'),
    (MOD, "role: s.role ?? 'Primary subject'", "role: s.role ?? ''"),
    (MOD, "idNumber: s.idNumber ?? ''", 'idNumber: s.idNumber as string'),
    (MOD, 'activityStart: sar.activityStart.slice(0, 10)', 'activityStart: sar.activityStart'),
    (MOD, 'typologies: [...sar.typologies]', 'typologies: sar.typologies'),
    (MOD, "subjectForm({ name: '', role: 'Associated party' })", 'subjectForm()'),
    (MOD, 'value.length < min', 'value.length <= min'),
    (MOD, 'value.length > max', 'value.length >= max'),
    (MOD, 'form.activityEnd < form.activityStart', 'form.activityEnd <= form.activityStart'),
    (MOD, '!!form.activityStart && !!form.activityEnd && form.activityEnd', 'form.activityEnd'),
    (MOD, "!isNaN(value) && value < 0.01 ? 'min'", "value < 0.01 ? 'min'"),
    (MOD, 'value < 0.01', 'value <= 0.01'),
    (MOD, "set('typologies', form.typologies.length ? undefined : 'required');", ''),
    (MOD, 'textError(name, 2)', 'textError(name)'),
    (MOD, "textError(form.narrative, MIN_NARRATIVE, MAX_NARRATIVE)", "textError(form.narrative.trim(), MIN_NARRATIVE, MAX_NARRATIVE)"),
    (MOD, "if (dateRange(form)) out['dateRange'] = 'dateRange';", ''),
    (MOD, 'return form.narrative.trim().length;', 'return form.narrative.length;'),
    (MOD, 'const amountValid = !disabled && ', 'const amountValid = '),
    (MOD, 'const subjectsValid = !disabled && ', 'const subjectsValid = '),
    (MOD, ' && !dateRange(form) },', ' },'),
    (MOD, "subjectsValid && form.subjects.length > 0", 'subjectsValid'),
    (MOD, 'narrativeLength(form) >= MIN_NARRATIVE', 'narrativeLength(form) > MIN_NARRATIVE'),
    (MOD, 'if (set.has(t)) set.delete(t);', ''),
    (MOD, "(sar.status === 'draft' || sar.status === 'rejected')", "sar.status === 'draft'"),
    (MOD, "hasRole('investigator', 'compliance_officer', 'admin')", "hasRole('investigator', 'compliance_officer')"),
    (MOD, "hasRole('compliance_officer', 'admin')", "hasRole('compliance_officer')"),
    (MOD, "sar.status === 'rejected' ? 0 : FLOW.indexOf(sar.status)", 'FLOW.indexOf(sar.status)'),
    (MOD, "if (i < index || status === 'filed') return 'is-done';", "if (i < index) return 'is-done';"),
    (MOD, "return i === index ? 'is-current' : '';", "return i <= index ? 'is-current' : '';"),
    (MOD, 'amount: Number(form.amount)', 'amount: form.amount as number'),
    (MOD, 'activityEnd: new Date(form.activityEnd).toISOString()', 'activityEnd: form.activityEnd'),
    # the page
    (PAGE, 'if (mine === run) load(answer);', 'load(answer);'),
    (PAGE, 'if (mine === run) error = errorMessage(err);', 'error = errorMessage(err);'),
    (PAGE, '\t\tsar = null;\n\t\terror = \'\';\n', '\t\terror = \'\';\n'),
    (PAGE, "const id = page.params['id'] ?? '';", "const id = untrack(() => page.params['id'] ?? '');"),
    (PAGE, '\t\tdirty = false;\n\t\ttouched = {};', '\t\ttouched = {};'),
    (PAGE, '\t\ttouched = {};\n\t\ttouchedNames', '\t\ttouchedNames'),
    (PAGE, 'disabled = !isEditable(answer, hasRole);', 'disabled = false;'),
    (PAGE, 'if (!dirty) return sar;', ''),
    (PAGE, '\t\t\tbusy = false;\n\t\t\tsar = saved;', '\t\t\tsar = saved;'),
    (PAGE, '\t\t\tsar = saved;\n\t\t\tdirty = false;', '\t\t\tsar = saved;'),
    (PAGE, '\t\t} catch {\n\t\t\tbusy = false;\n\t\t\treturn null;', '\t\t} catch {\n\t\t\treturn null;'),
    (PAGE, 'if (await persist()) toast', 'await persist(); toast'),
    (PAGE, 'for (const name of FIELDS) touched[name] = true;', ''),
    (PAGE, "\t\tif (invalid(form)) {\n\t\t\ttoast.error", "\t\tif (false) {\n\t\t\ttoast.error"),
    (PAGE, '\t\tif (!saved) return;\n', '\n'),
    (PAGE, "answer = await sars.action(saved.id, 'submit');", "answer = await sars.action(saved.id, 'submit', '');"),
    (PAGE, 'if (!r.confirmed) return;', ''),
    (PAGE, 'answer = await sars.action(sar!.id, action, r.comment);', 'answer = await sars.action(sar!.id, action);'),
    (PAGE, ' commentRequired: true ', ' '),
    (PAGE, 'disabled={busy || !dirty}', 'disabled={busy}'),
    (PAGE, '<button class="btn btn--primary" disabled={busy} onclick={submit}>', '<button class="btn btn--primary" onclick={submit}>'),
    (PAGE, 'disabled={preparer}', ''),
    (PAGE, "title={preparer ? 'Four-eyes principle: you prepared this SAR' : ''}", ''),
    (PAGE, "{#if sar.status === 'in_review' || sar.status === 'approved'}", "{#if sar.status === 'in_review'}"),
    (PAGE, '{#if editable}\n\t\t\t<button class="btn btn--secondary" disabled', '{#if sar}\n\t\t\t<button class="btn btn--secondary" disabled'),
    (PAGE, '{#if sar.status === \'in_review\' && !reviewer}', '{#if false}'),
    (PAGE, '{#if sar.status === \'in_review\' && reviewer && preparer}', '{#if false}'),
    (PAGE, 'confirmLeave(() => editable && dirty);', 'confirmLeave(() => false);'),
    (PAGE, '<textarea class="input narrative" rows="12" bind:value={form.narrative} {disabled}', '<textarea class="input narrative" rows="12" bind:value={form.narrative}'),
    (PAGE, 'disabled={!editable} onclick={() => onToggle(t)}', 'onclick={() => onToggle(t)}'),
    (PAGE, '{#if err(\'typologies\')}', '{#if errs[\'typologies\']}'),
    (PAGE, "const err = (name: string) => !disabled && !!touched[name] && !!errs[name];", "const err = (name: string) => !!touched[name] && !!errs[name];"),
    (PAGE, 'bind:value={form.amount} {disabled} oninput={edited}', 'bind:value={form.amount} {disabled}'),
    (PAGE, '<ErrorState title="Could not load SAR"', '<ErrorState title="Could not load"'),
]

shutil.rmtree(copy, ignore_errors=True)
copy.mkdir(parents=True)
skip = ['.git', 'build', 'test-results', 'docs', 'node_modules', '.svelte-kit', 'playwright-report', '.vitest']
pack = subprocess.Popen(['tar', *[f'--exclude=./{n}' for n in skip], '-cf', '-', '.'], cwd=work, stdout=subprocess.PIPE)
subprocess.run(['tar', '-xf', '-'], cwd=copy, stdin=pack.stdout, check=True)
pack.wait()
(copy / 'node_modules').symlink_to(work / 'node_modules')
subprocess.run(['npx', 'svelte-kit', 'sync'], cwd=copy, capture_output=True)
sources = {f: (copy / f).read_text() for f in (MOD, PAGE)}
out = []


def tests(project=None):
    report = copy / '.vitest/json/output.json'
    report.unlink(missing_ok=True)
    r = subprocess.run([str(copy / 'node_modules/.bin/vitest'), '--run', '--root', str(copy), 'src/acceptance/risc-59', *(['--project', project] if project else []), '--reporter=json', f'--outputFile={report}'],
                       cwd=copy, capture_output=True, text=True, timeout=900)
    j = json.loads(report.read_text()) if report.exists() else None
    if not j:
        return None, [r.stdout[-300:] + r.stderr[-300:]]
    failed = [a['title'] for f in j['testResults'] for a in f['assertionResults'] if a['status'] == 'failed']
    return j['numPassedTests'], failed


try:
    passed, failed = tests()
    out.append(f'baseline: {passed} passed, {len(failed)} failed')
    if not passed or failed:
        raise SystemExit('baseline not clean: ' + str(failed)[:500])
    for i, (f, old, new) in enumerate(M, 1):
        if ONLY and i not in ONLY:
            continue
        src = sources[f]
        if src.count(old) != 1:
            out.append(f'NOT APPLIED  {i} {f.split("/")[-1]} | {old[:60]!r} found {src.count(old)} times')
            continue
        (copy / f).write_text(src.replace(old, new, 1))
        passed, failed = tests('server' if f == MOD else 'client')
        (copy / f).write_text(src)
        verdict = 'INCONCLUSIVE' if passed is None else 'KILLED' if failed else 'SURVIVED'
        out.append(f'{verdict:12} {i} {f.split("/")[-1]} {old[:50]!r} | {len(failed)} failed | {failed[0][:100] if failed else ""}')
        print(out[-1], flush=True)
finally:
    pathlib.Path(__file__).with_name('results.txt' if not ONLY else 'results-rerun.txt').write_text('\n'.join(out) + '\n')
    shutil.rmtree(copy, ignore_errors=True)
print('\n'.join(out))
