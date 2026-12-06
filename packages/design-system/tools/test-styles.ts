/**
 * Checks on the compiled stylesheet (and the menu's ARIA) for defects that
 * once shipped: each assertion names the defect it holds closed.
 * `pnpm test:styles`; part of `pnpm test`.
 *
 * The Sass is compiled here from src/, so this does not depend on a build
 * having run first.
 */

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { styleText } from "node:util";

import * as sass from "sass";

const pkgRoot = join(import.meta.dirname, "..");
const repoRoot = join(pkgRoot, "..", "..");
const styles = join(pkgRoot, "src", "styles");

const css = sass.compile(join(styles, "index.scss"), { style: "expanded" }).css;
/** Every declaration block whose selector list contains `selector`, joined. */
const blocks = (selector: string) =>
  [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    .filter(([, selectors]) => selectors!.split(",").some((s) => s.trim() === selector))
    .map(([, , body]) => body!)
    .join("\n");

let ran = 0;
const failed: string[] = [];
function test(name: string, fn: () => void) {
  ran++;
  try {
    fn();
    console.log(`  ${styleText("green", "✓")} ${name}`);
  } catch(error) {
    failed.push(name);
    console.error(`  ${styleText("red", "✗")} ${name}\n      ${String((error as Error).message).split("\n").join("\n      ")}`);
  }
}

console.log(styleText("bold", "the compiled stylesheet:"));

test("E6 no outline-offset is a bare non-zero number (the browser drops it)", () => {
  const bare = [...css.matchAll(/outline-offset:\s*(-?\d*\.?\d+)\s*[;}]/g)].map((m) => m[1]).filter((n) => Number(n) !== 0);
  assert.deepEqual(bare, []);
});

test("E6 focus-ring-style refuses a unitless offset at compile time", () => {
  const probe = (offset: string) => () =>
    sass.compileString(`@use "abstracts" as *;\n.probe { @include focus-ring-style(${offset}); }`, { loadPaths: [styles] });
  assert.throws(probe("2"), /needs a unit/);
  assert.doesNotThrow(probe("2px"));
  assert.doesNotThrow(probe("0"));
});

test("E7 the root :focus-visible ring is declared once", () => {
  assert.equal((blocks(":focus-visible").match(/outline:/g) ?? []).length, 1);
});

test("E8 --strong reaches a labelled divider's lines", () => {
  assert.match(blocks(".sb-divider--strong"), /--divider-line:/);
  assert.match(blocks("div.sb-divider::before"), /border-block-start:[^;]*var\(--divider-line\)/);
});

test("E9 a loading spinner paints each variant's own label colour", () => {
  assert.match(blocks(".sb-button[data-loading]::after"), /border-block-start-color:\s*var\(--button-ink/);
  for (const variant of ["secondary", "accent", "danger", "soft", "outline", "ghost", "link"]) {
    assert.match(blocks(`.sb-button--${variant}`), /--button-ink:/, `.sb-button--${variant} sets no --button-ink`);
  }
});

test("E12 a keyboard-focused menu item shows a ring, not only the hover fill", () => {
  const focus = blocks(".sb-menu__item:focus-visible");
  assert.match(focus, /outline:[^;]*solid/);
  assert.doesNotMatch(focus, /outline:\s*none/);
  assert.match(blocks(".sb-menu__item:hover:not(:focus-visible)"), /background-color:/);
});

test("E13 a date range whose inputs are disabled looks disabled", () => {
  assert.match(blocks(".sb-date-range__control:has(.sb-date-range__input:disabled)"), /cursor:\s*not-allowed/);
});

console.log(styleText("bold", "the menu's ARIA:"));

test("E11 the vanilla menu gives its panel, items and trigger their roles and state", () => {
  const source = readFileSync(join(pkgRoot, "src", "behaviors", "menu.ts"), "utf8");
  for (const needed of ['setAttribute("role", "menu")', 'setAttribute("role", "menuitem")', 'setAttribute("aria-labelledby"', 'setAttribute("aria-expanded"']) {
    assert.ok(source.includes(needed), `menu.ts: ${needed}`);
  }
});

test("E11 the React menu renders role=menu, named by its trigger, and role=menuitem", () => {
  const source = readFileSync(join(repoRoot, "packages", "component-library", "src", "molecules", "menu.tsx"), "utf8");
  for (const needed of ['role="menu"', "aria-labelledby={triggerId}", '"aria-expanded": open', 'role="menuitem"']) {
    assert.ok(source.includes(needed), `menu.tsx: ${needed}`);
  }
});

if (failed.length > 0) {
  console.error(styleText("red", `\n✗ ${failed.length} of ${ran} style checks failed`));
  process.exit(1);
}
console.log(styleText("green", `✓ ${ran} style checks`));
