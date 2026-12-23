import subprocess, json, sys, os, re
REPO=sys.argv[1]; OUT=sys.argv[2]; which=sys.argv[3:] 
E='src/routes/(app)/sar/[id]/sar-editor.ts'; P='src/routes/(app)/sar/[id]/+page.svelte'
AC3='npx vitest --run src/acceptance/risc-59/AC3-sar-editor-rules.spec.ts'
AC4='npx vitest --run src/acceptance/risc-59/AC4-page-requests.svelte.spec.ts'
NODE='node --test tests/acceptance/RISC-59-*.test.mjs'
M={
 'M1 narrative min 200->199': ([(E,'export const MIN_NARRATIVE = 200;','export const MIN_NARRATIVE = 199;')],AC3),
 'M2 narrative max 8000->8001': ([(E,'export const MAX_NARRATIVE = 8000;','export const MAX_NARRATIVE = 8001;')],AC3),
 'M3 amount min 0.01->0': ([(E,"return parseFloat(String(amount)) < 0.01 ? 'min' : undefined;","return parseFloat(String(amount)) < 0 ? 'min' : undefined;")],AC3),
 'M4 counter not trimmed': ([(E,'return form.narrative.trim().length;','return form.narrative.length;')],AC3),
 'M5 investigator cannot edit': ([(E,"hasRole('investigator', 'compliance_officer', 'admin')","hasRole('compliance_officer', 'admin')")],AC3),
 'M6 investigator is reviewer': ([(E,"return hasRole('compliance_officer', 'admin');","return hasRole('compliance_officer', 'admin', 'investigator');")],AC3),
 'M7 preparer never matches': ([(E,'return sar?.preparedBy === userName;','return false;')],AC3),
 'M8 returned SAR not editable': ([(E,"(sar.status === 'draft' || sar.status === 'rejected')","(sar.status === 'draft')")],AC3),
 'M13 minlength on trimmed value': ([(E,'if (min !== undefined && value.length < min)','if (min !== undefined && value.trim().length < min)')],AC3),
 'M9 save even when unchanged': ([(P,'if (!dirty) return sar;','')],AC4),
 'M10 Save enabled when clean': ([(P,'disabled={busy || !dirty} onclick={save}','disabled={busy} onclick={save}')],AC4),
 'M11 four-eyes off': ([(P,'disabled={preparer} title=','disabled={false} title=')],AC4),
 'M12 no leave guard': ([(P,'confirmLeave(() => editable && dirty);','confirmLeave(() => false);')],AC4),
 'M20 submit not refused': ([(P,'if (invalid(form)) {','if (false) {')],AC4),
 'M21 late answer not ignored': ([(P,'if (mine === run) load(answer);','load(answer);')],AC4),
 'M22 late failure not ignored': ([(P,'if (mine === run) error = errorMessage(err);','error = errorMessage(err);')],AC4),
 'M16 existing e2e spec edited': ([('e2e/sar.spec.ts',"test.describe('SAR drafting', () => {","test.describe('SAR drafting', () => {\n")],NODE),
 'M17 SAR area drops investigator': ([('src/lib/layout/nav.ts',"sar: ['investigator', 'compliance_officer', 'admin']","sar: ['compliance_officer', 'admin']")],NODE),
 'M18 smoke row not selected': ([('playwright.pages.config.ts','\t/Smoke: every route renders without errors \\/sar\\/SAR-00501$/,\n','')],NODE),
 'M19 check step dropped from pipeline': ([('.github/workflows/ci.yml','run: npm run check','run: echo skipped')],NODE),
}
res={}
if os.path.exists(OUT): res=json.load(open(OUT))
for name,(edits,cmd) in M.items():
    if which and not any(name.startswith(w+' ') for w in which): continue
    ok=True
    for f,s,r in edits:
        p=os.path.join(REPO,f); t=open(p,encoding='utf-8').read()
        if t.count(s)!=1: ok=False; res[name]={'verdict':'INCONCLUSIVE','why':f'search found {t.count(s)} times in {f}'}; break
        open(p,'w',encoding='utf-8').write(t.replace(s,r))
    if ok:
        r=subprocess.run(cmd,shell=True,cwd=REPO,capture_output=True,text=True,timeout=1200)
        out=r.stdout+r.stderr
        fails=sorted(set(re.findall(r'(?:✖|×|FAIL)\s+(?:.*?>\s*)?(AC\d[^\n(]{0,110})',out)))
        res[name]={'verdict':'KILLED' if r.returncode!=0 else 'SURVIVED','cmd':cmd,'failing':fails[:12],'tail':out[-600:] if r.returncode!=0 and not fails else ''}
    subprocess.run('git checkout -- . && git clean -fdq -e node_modules',shell=True,cwd=REPO)
    print(name, res[name]['verdict'], res[name].get('failing') or res[name].get('why',''), flush=True)
    json.dump(res,open(OUT,'w'),indent=1,ensure_ascii=False)
