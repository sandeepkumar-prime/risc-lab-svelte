// RISC-14 AC1, added in Build after the blind review: the same selectors as the old stylesheet.
// The rule-by-rule test beside this one strips the space before ':' everywhere, so `a :hover` (any hovered
// descendant of a link) compares equal to `a:hover` (a hovered link). Here the space before ':' counts in
// selectors, where it is a descendant combinator, and only there; whitespace that means nothing in CSS
// (around ',' '>' '{' '}' ';', inside parentheses, around a declaration's ':') is still set aside, as AC1 allows.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { exists, text } from './files.mjs';

const FIXTURE = 'tests/acceptance/fixtures/risc-lab-styles.scss';

/** One entry per prelude (selector or at-rule, ending '{'), declaration (ending ';' or '}') or closing brace. */
export function parts(css) {
	const flat = css
		.replace(/\/\*[\s\S]*?\*\//g, ' ')
		.replace(/\s+/g, ' ');
	const out = [];
	for (const m of flat.matchAll(/([^{};]*)([{};])/g)) {
		const body = m[1].trim();
		const end = m[2];
		if (end === '{') {
			out.push(`${prelude(body)}{`);
		} else if (body) {
			out.push(`${declaration(body)};`);
		}
		if (end === '}') out.push('}');
	}
	return out;
}

function inner(s) {
	return s
		.replace(/\s*([,>()])\s*/g, '$1')
		.replace(/(\S)\(/g, '$1(');
}

function prelude(s) {
	if (s.startsWith('@')) {
		// at-rule: `@media (max-width: 600px)`; keep the space before '(' that separates words, drop it inside
		return s.replace(/\(\s*/g, '(').replace(/\s*\)/g, ')').replace(/\s*:\s*/g, ':').replace(/\s*,\s*/g, ',');
	}
	// selector: a space before ':' or '[' or '.' or '#' is a descendant combinator and stays
	return s
		.replace(/\s*([,>+~])\s*/g, '$1')
		.replace(/\(\s*/g, '(')
		.replace(/\s*\)/g, ')');
}

function declaration(s) {
	const i = s.indexOf(':');
	if (i < 0) return s;
	const name = s.slice(0, i).trim();
	const value = inner(s.slice(i + 1).trim()).replace(/\s*!\s*important$/, '!important');
	return `${name}:${value}`;
}

test('AC1 the normaliser tells a descendant pseudo-class from a compound one', () => {
	assert.notDeepEqual(parts('a:hover{color:red}'), parts('a :hover{color:red}'));
	assert.notDeepEqual(parts('.x:not(.y){color:red}'), parts('.x :not(.y){color:red}'));
	assert.notDeepEqual(parts('.a.b{color:red}'), parts('.a .b{color:red}'));
	assert.deepEqual(parts('a:hover , b > c { color : red ; }'), parts('a:hover,b>c{color:red}'));
	assert.deepEqual(parts('@media (max-width: 600px) { a { margin: 0 auto; } }'), parts('@media (max-width:600px){a{margin:0 auto}}'));
});

test('AC1 src/app.css has the old selectors, at-rules and declarations, descendant spaces kept', () => {
	assert.ok(exists('src/app.css'), 'src/app.css exists');
	const want = parts(text(FIXTURE));
	const got = parts(text('src/app.css'));
	const n = Math.min(want.length, got.length);
	for (let i = 0; i < n; i++) {
		assert.equal(got[i], want[i], `part ${i + 1} differs`);
	}
	assert.equal(got.length, want.length, `src/app.css has ${got.length} parts, the old stylesheet ${want.length}`);
});
