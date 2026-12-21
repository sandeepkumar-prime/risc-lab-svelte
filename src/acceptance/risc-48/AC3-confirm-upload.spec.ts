// RISC-48 AC3: the page's confirm dialogs and upload check equal the old component's. The golden file
// (AC3-confirm-upload-golden.json) was made by running the old code itself (risc-lab cba2465,
// features/cases/case-detail.component.ts runTransition, removeDocument and onFiles, over core/utils/workflow.ts
// CASE_TRANSITIONS) with recording stand-ins for the confirm, toast and case services:
// docs/cards/RISC-48-sbs/build-golden.mjs. The options are compared as a dialog receives them (a JSON round trip,
// so a key left undefined counts as absent, on both sides).
import { describe, expect, it } from 'vitest';
import golden from './AC3-confirm-upload-golden.json';
import { RULES_PATH, WORKFLOW_PATH, load, need, type CaseDetailRulesModule, type Transition, type WorkflowModule } from './modules';

const asReceived = (o: unknown) => JSON.parse(JSON.stringify(o)) as unknown;
const rules = () => load<CaseDetailRulesModule>(RULES_PATH);

describe('AC3 the confirm dialogs and the 10 MB check are the old ones', () => {
	it('AC3 the golden covers every transition of every status of this app, which are the old ones', async () => {
		const { CASE_TRANSITIONS } = await load<WorkflowModule>(WORKFLOW_PATH);
		const statuses = Object.keys(CASE_TRANSITIONS);
		expect(statuses.length).toBe(6);
		for (const status of statuses) {
			const inGolden = golden.transitions.filter((g) => g.status === status && g.caseId === golden.transitions[0].caseId).map((g) => g.transition);
			expect(asReceived(CASE_TRANSITIONS[status as keyof typeof CASE_TRANSITIONS]), status).toEqual(inGolden);
		}
		expect(new Set(golden.transitions.map((g) => g.caseId)).size).toBeGreaterThan(1);
	});

	it("AC3 for every transition of every status, the transition's confirm options equal the old runTransition's", async () => {
		const transitionConfirm = need((await rules()).transitionConfirm, 'transitionConfirm');
		const { CASE_TRANSITIONS } = await load<WorkflowModule>(WORKFLOW_PATH);
		expect(golden.transitions.length).toBeGreaterThan(0);
		for (const g of golden.transitions) {
			const t = CASE_TRANSITIONS[g.status as keyof typeof CASE_TRANSITIONS].find((x: Transition) => x.to === g.transition.to && x.label === g.transition.label);
			expect(t, `${g.status} -> ${g.transition.label}`).toBeDefined();
			expect(asReceived(transitionConfirm(g.caseId, t!)), `${g.caseId} ${g.status} -> ${g.transition.label}`).toEqual(g.options);
		}
	});

	it("AC3 the evidence removal's confirm options equal the old removeDocument's", async () => {
		const removeConfirm = need((await rules()).removeConfirm, 'removeConfirm');
		for (const g of golden.removals) expect(asReceived(removeConfirm(g.caseId, g.doc)), g.doc.name).toEqual(g.options);
	});

	it('AC3 the 10 MB check matches the old one at the limit, one byte over and around it', async () => {
		const r = await rules();
		const tooLarge = need(r.tooLarge, 'tooLarge');
		expect(r.MAX_UPLOAD).toBe(10 * 1024 * 1024);
		const sizes = golden.uploads.map((u) => u.size);
		expect(sizes).toContain(10 * 1024 * 1024);
		expect(sizes).toContain(10 * 1024 * 1024 + 1);
		for (const g of golden.uploads) {
			const refused = tooLarge({ name: g.name, size: g.size });
			expect(refused ? [refused] : [], `${g.size} bytes refused`).toEqual(g.refused);
			expect(g.sent.length, `${g.size} bytes: the old code sent it or refused it`).toBe(g.refused.length ? 0 : 1);
		}
	});
});
