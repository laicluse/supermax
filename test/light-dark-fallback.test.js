import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";

const stylesheet = await readFile(new URL("../src/default-renderer.css", import.meta.url), "utf8");

function declarations(block) {
	return Object.fromEntries([...block.matchAll(/(--supermax-default-[\w-]+):\s*([^;]+);/g)].map(([, name, value]) => [name, value.replace(/\s+/g, " ").trim()]));
}

function lightHalf(value) {
	let result = value;
	for (let start = result.indexOf("light-dark("); start !== -1; start = result.indexOf("light-dark(")) {
		let depth = 0;
		let comma = -1;
		let end = start + "light-dark(".length;
		for (; end < result.length; end += 1) {
			const character = result[end];
			if (character === "(") depth += 1;
			else if (character === ")" && depth-- === 0) break;
			else if (character === "," && depth === 0 && comma === -1) comma = end;
		}
		result = result.slice(0, start) + result.slice(start + "light-dark(".length, comma).trim() + result.slice(end + 1);
	}
	return result.replace(/\(\s+/g, "(").replace(/\s+\)/g, ")");
}

test("the fallback for a browser without light-dark() holds the light half of every token that uses it", () => {
	const paint = declarations(stylesheet.match(/^:where\(:root\) \{([\s\S]*?)^\}/m)[1]);
	const fallback = declarations(stylesheet.match(/@supports not \(color: light-dark\([^)]*\)\) \{([\s\S]*?)^\}/m)[1]);
	const expected = Object.fromEntries(Object.entries(paint).filter(([, value]) => value.includes("light-dark(")).map(([name, value]) => [name, lightHalf(value)]));
	assert.ok(Object.keys(expected).length > 0);
	assert.deepEqual(fallback, expected);
});
