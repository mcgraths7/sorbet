---
name: author-theme
description: Author or modify a Sorbet preset — mapping ramps onto semantic roles, using overrides, and the two jobs `primary` carries. Use when adding a theme or changing an existing preset's colours.
---

# Authoring a theme

A preset is a `SemanticRecipe` in `packages/design-system/src/tokens/presets.ts`:
eight ramps (neutral, primary, secondary, accent, success, warning, danger,
info), a chart theme, and a few flags. `semantics.ts` turns that into the ~70
semantic roles components actually use.

## Shade selection is contrast-driven, not hardcoded

You do not pick "primary = 600". You supply a ramp and a candidate walk, and
`pick()` returns the first step that measures well enough against the things it
must contrast with. That is what lets every preset meet the contract it
declares in both modes instead of hoping.

Consequence: **changing a ramp changes which step gets chosen.** A ramp edit is
never cosmetic — re-run the contrast report and read it.

## The flags

- `pureSurfaces: true` → pure-white page and surfaces; `false` → a softly
  tinted `neutral-50` page.
- `overrides` → per-mode hand-picked values applied last, after the builder.

## `primary` carries two jobs

`primary` is both the fill behind a label (`on-primary ≥ 4.5` covers the
label) and the fill that IS an unlabelled shape — checkbox tick, slider track,
tab indicator — which owes 3:1 to the page under WCAG 1.4.11 (`primary` on
`bg`, `shape` tier). Both rules bind it, so a light-mode `primary` has to be a
saturated mid-ramp step. A pale brand fill cannot pass and is not an option.

## Authoring checklist

0. Decide which contract the preset declares, per mode (`contract: { light,
   dark }`, required; the contracts are in `src/tokens/contracts.ts`, today
   only `wcag-aa`). The build throws on a preset with no valid declaration.
1. Add the recipe to `presets.ts`.
2. Ramps: 50→950, perceptually even. OKLCH helpers live in `color.ts`.
3. Charts: an 8-slot CVD-validated palette in `charts.ts`. **Slot ORDER is
   CVD-load-bearing and must stay identical across modes** — re-validate with
   `check-cvd.ts` if you touch it.
4. `pnpm build` — the contrast gate runs inside the build, against the
   contract the preset declares. An inaccessible palette fails it; see the **debug-contrast** skill for reading the failure.
5. `pnpm check:contrast` for the full per-preset, per-mode report.

## Don't

- A preset's declared contract is binding. Never lower a floor, drop a rule,
  or change which contract a preset declares to get a green build. Those are
  the owner's decisions and each needs a PR that says so. The palette is the
  thing that is wrong.
- Changing a preset's colours on purpose is fine: rebuild, then
  `pnpm --filter @sorbet/design-system update:golden <preset>` for that preset
  only. If another preset's golden moved too, a shared ramp leaked: fix that.
- Don't reorder chart slots to taste.
