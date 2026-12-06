# Fixtures for `tools/test-contracts.ts`

What the code answered BEFORE the contract mechanism existed. The test holds
the new code to these, so none of them may be regenerated from the new code:
that would compare it with itself.

| File | What it is | Made by |
| --- | --- | --- |
| `wcag-aa.triples.json` | Per mode, the ordered `[fg, bg, floor]` list `measureColors(mode, colors)` produced | baseline `5e1bf6b-minus-pastel`, run |
| `rules.order.json` | `RULES` in order: `[fg, bg, mode or null]`, 81 entries | baseline `5e1bf6b-minus-pastel`, run |
| `simulate-cvd.json` | `simulateCvd` for 12 colours × 3 kinds | `simulate_cvd.py`, beside it |
| `separation-clamp.json` | `separation` with a view, for 8 pairs whose simulated channel exceeds 1 before the clamp | `simulate_cvd.py`, beside it |
| `record-fixtures.mts.txt` | The script that recorded the first five from `2d3b765` | the test author, 2026-10-04 |
| `record-minus-pastel.mts.txt`, `report-2d3b765-form.mts.txt` | The scripts that re-recorded them from `5e1bf6b-minus-pastel` | 2026-12-06, when the pastel series was reverted |

## Re-recording the first five

The first five were recorded on 2026-10-04 by `record-fixtures.mts.txt`, which
imports that commit's `src/tokens/index.ts` and runs its two tools. It cannot
run on a later tree (it calls `measureColors` without a contract and reads
`min` off the measurements), which is why it is committed as a `.txt`: `pnpm
lint`, the type check and every scan the tests make of the repository's sources
read `.ts` files and pass it by. Do not rename it in place.

To re-record, give it a copy of the tree as it was at `2d3b765` and a
directory to write into. Nothing needs installing: the commit's token sources
have no dependencies.

```sh
# from the repository root
mkdir -p /tmp/sorbet-2d3b765 /tmp/sorbet-recorded
git archive 2d3b765 packages/design-system | tar -x -C /tmp/sorbet-2d3b765
cp packages/design-system/tools/fixtures/contracts/record-fixtures.mts.txt /tmp/record-fixtures.mts
node /tmp/record-fixtures.mts /tmp/sorbet-2d3b765/packages/design-system /tmp/sorbet-recorded
diff -r /tmp/sorbet-recorded packages/design-system/tools/fixtures/contracts | grep -v '^Only in'
```

The last line prints nothing when the five files on disk are what `2d3b765`
answers (checked this way on 2026-10-04). Copy a file across only when the
intent is to change what the presets are held to: a change to one of these
five in any other circumstance is exactly that, by accident.

## The re-recording of 2026-12-06: `5e1bf6b-minus-pastel`

The pastel series (#103, #104, #108, #130) was reverted, and with it what the
presets are held to: the four `-solid` shape pairs and the two pressed-state
pairs #103 added (`on-secondary` on `secondary-active`, `on-accent` on
`accent-active`) leave `RULES`, and `primary` on `bg` returns to the `shape`
tier. 70 pairs a mode became 65. That was the owner's decision, made in the
pull request that reverted the series, and these five files changed in it.

They were re-recorded the way this README asks, from OLD code, not from the
code under test. `2d3b765` is not in the repository (it was on #128's branch,
and the squash merge dropped it), so the baseline is the tree #128 landed on,
`5e1bf6b`, with #108, #104 and #103 reverted on top of it. Its preset colours
are identical, every token in both modes, to the reverted tree's.

`5e1bf6b` predates `measureColors`, so `record-minus-pastel.mts.txt` is
`record-fixtures.mts.txt` with that one function defined over the tree's own
`RULES` and `worstCaseContrast`, and `report-2d3b765-form.mts.txt` rewrites
that tree's `check-contrast` report into the form `2d3b765` printed. Run on
unmodified `5e1bf6b`, the two reproduce all five of `2d3b765`'s files byte for
byte, which is the evidence that they model it.

```sh
# from the repository root
git worktree add --detach /tmp/sorbet-base 5e1bf6b
git -C /tmp/sorbet-base revert --no-edit 5c0a26a   # _button.scss conflicts: either side; styles are not measured
git -C /tmp/sorbet-base revert --no-edit 2a3b633 52eff00
mkdir -p /tmp/sorbet-recorded
cp packages/design-system/tools/fixtures/contracts/record-minus-pastel.mts.txt /tmp/record.mts
cp packages/design-system/tools/fixtures/contracts/report-2d3b765-form.mts.txt /tmp/report.mts
node /tmp/record.mts /tmp/sorbet-base/packages/design-system /tmp/sorbet-recorded
node /tmp/report.mts /tmp/sorbet-recorded/wcag-aa.measurements.json /tmp/sorbet-recorded/check-contrast.report.txt /tmp/sorbet-recorded/check-contrast.report.txt
diff -r /tmp/sorbet-recorded packages/design-system/tools/fixtures/contracts | grep -v '^Only in'
```

The last line prints nothing (checked this way on 2026-12-06).

## Removed 2026-12-06: the colour snapshots

`wcag-aa.measurements.json` (every measured ratio of every preset) and the two
report transcripts (`check-contrast.report.txt`, `check-cvd.report.txt`) were
the #128 refactor's proof that no measurement moved. With that refactor
landed, they had become a second colour snapshot of every preset on top of the
goldens, and failed any deliberate theme change. They were deleted when sorbet
became a candy-shop theme. The goldens pin every theme's colours, and the
contrast and CVD gates check every ratio against its floor on every build. The
recorders above still write all five files; only the two that hold no colours
(`wcag-aa.triples.json`, `rules.order.json`) are kept.

## The two Python fixtures

`simulate-cvd.json` and `separation-clamp.json` are different: nothing computed
them before. They come from `simulate_cvd.py`, an implementation written in
Python from the specification's text alone (M7, M10.10), sharing no code with
`src/tokens/color.ts`. Before it writes anything it reproduces the
specification's own twelve `separation` check values to 1e-9, so its arithmetic
is checked against the specification and not against the code under test.
`python3 simulate_cvd.py` rewrites both files; `--check` compares both and
exits 1 if either differs. The test runs `--check` where python3 exists.

`separation-clamp.json` exists because none of the specification's twelve check
values has a channel above 1 after the simulation matrix, so a simulation that
lost its upper clamp reproduced all twelve. Each row carries the answer
(`separation`) and what an unclamped simulation would say (`unclamped`); the
script refuses a pair where the two are closer than 0.01.
