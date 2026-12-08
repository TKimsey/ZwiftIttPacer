# Plan file format (version 1)

An ITT Pacer plan is a plain-text Markdown file. It has a title, a few settings, and a table with one row per
section of the course. It reads like a cue card, shows as a table on GitHub, and you can write one by hand,
copy one out of a spreadsheet, or generate one from your own pacing model.

## Example

```markdown
# No Sleep Till Brooklyn ITT: Balanced plan, 280 W

Notes about the plan can go anywhere. ITT Pacer ignores lines it doesn't know.

- format: itt-pacer-plan 1
- course: No Sleep Till Brooklyn ITT
- finish_km: 31.915
- first_minute_max_w: 316
- hr_alarm_bpm: 180
- halfway_km: 15.5
- decision_km: 4.5
- all_out_from_km: 30.45

| from_km | to_km  | target_w | fallback_w | clock | section                       |
|--------:|-------:|---------:|-----------:|------:|:------------------------------|
|     0.0 |   3.35 |      291 |        291 |  4:50 | Times Square into the subway  |
|    3.35 |    4.5 |      350 |        350 |  6:47 | Manhattan Bridge #1           |
|     4.5 |    8.8 |      272 |        275 | 12:43 | Bridge descent and subway     |
|     ... |    ... |      ... |        ... |   ... | ...                           |
|    31.5 | 31.915 |      307 |        288 | 47:12 | KOM to the finish             |

## How to ride it

- First minute: no more than 316 W.
```

Full examples are in [`plans/examples/`](../plans/examples). The
[No Sleep Till Brooklyn pacing guide](https://claude.ai/artifact/LZYC6m2fchaLJmLAHfXWFH) writes this format for your own numbers.

## The file

- UTF-8 text. Use the `.md` extension (`.txt` works too).
- **Title**: the first line that starts with `# `. It's shown in the window. If there's none, `course` is used.
- **Settings**: lines of the form `- key: value` (a Markdown list item). They can be anywhere outside the table.
  Keys are lower case with underscores. Unknown keys are ignored, so a generator can add its own, such as
  `- made_with: my spreadsheet`. If a key appears twice, the first one counts.
- **Table**: the first Markdown table whose header row has the columns `from_km`, `to_km` and `target_w`.
  Other tables (notes, comparisons) are skipped. The `|---|` line under the header is required by Markdown
  and ignored by ITT Pacer. The table ends at the first line that doesn't start with `|`.
- Everything else (paragraphs, headings, lists that aren't settings) is free text for people.

## Settings

All settings are optional. Leave a value empty, or write `off`, to turn a setting off.

| Key | Value | What ITT Pacer does with it |
|---|---|---|
| `format` | `itt-pacer-plan 1` | The format version. Recommended. Other values give a warning and the file is read as version 1. |
| `course` | text | The course name. Used as the title if the file has no `# ` title. |
| `finish_km` | km | Where the finish line is. Defaults to the last row's `to_km`. In an event, if Zwift's event distance is within 0.8 km of this, the plan is lined up from the finish (to allow for a lead-in). |
| `first_minute_max_w` | W | Shows "First minute: max N W" for the first minute or 0.5 km. |
| `hr_alarm_bpm` | bpm | The HR alarm: when your 10-second HR stays above this for 15 s, a red alarm says "press Fallback" (or "press −5" if you're already on Fallback or the plan has none). A row's `hr_max_bpm` overrides it for that row. |
| `halfway_km` | km | From here for 0.7 km: "Halfway: easy? +5. Hard? Fallback". Not shown once you've used +5/−5 or Fallback. |
| `decision_km` | km | Usually the top of the first big climb. From here for 0.3 km: "Felt like 9/10? Press Fallback", with your peak HR on the row that ends here. |
| `all_out_from_km` | km | From here to the finish there's no HR alarm, and the last row's name gets ": empty it". |

## Columns

Columns can be in any order. Extra columns are ignored. Column names are case-insensitive.

| Column | Required | Value | Meaning |
|---|---|---|---|
| `from_km` | yes | km | Where the row starts, as distance on the Zwift HUD. |
| `to_km` | yes | km | Where the row ends. |
| `target_w` | yes | W | The target power for the row. |
| `fallback_w` | no | W | The target after pressing Fallback. Empty means the same as `target_w`. If no row differs from its target, the Fallback button is turned off. |
| `clock` | no | `m:ss`, `h:mm:ss` or seconds | The plan's elapsed race time at `to_km`. Used for "ahead 0:12" / "behind 0:05". Give every row a clock, or none: if only some rows have one, ahead/behind is off. |
| `hr_max_bpm` | no | bpm | The HR alarm level for this row only, instead of `hr_alarm_bpm`. |
| `section` | no | text | The row's name, shown in the title bar. Write `\|` for a pipe character. |

### Rules for the rows

- The first row starts at 0 km.
- Each row starts where the row above ended (within 5 m), and ends after it starts.
- Clocks go up from row to row.
- Watts are 0 to 2500, HR limits 60 to 250 bpm.

ITT Pacer shows any broken rule with its line number in the Plan panel, and won't use the plan until it's fixed.
Warnings (a clock on only some rows, a `finish_km` that isn't where the last row ends, an unknown `format`) don't
stop the plan from loading.

## Distances

Use the distance the Zwift HUD shows in a free ride from the start line of the course. In an event with a lead-in
the HUD reads differently: ITT Pacer lines the plan up from the finish when it can (see `finish_km`), and the
**Sync** button snaps the nearest row start (within 1 km) to where you are when you press it, so a row that starts at
a landmark you can see (the foot of a climb, a bridge, the start line) makes the plan easy to line up on the day.
The ‹ › buttons move the plan 50 m back or forward.

## Writing a plan

**By hand or from a spreadsheet**: copy an example from `plans/examples/` and change the numbers. The columns
don't need to line up; `| 0 | 3.35 | 291 |` reads the same as the padded version. From a spreadsheet, put the columns
side by side and join each row with `|`, for example `="| "&A2&" | "&B2&" | "&C2&" |"`.

**From code**: write the title, the settings and the table. In Python:

```python
rows = [  # from_km, to_km, target_w, fallback_w, clock_s, section
    (0.0, 3.35, 291, 291, 290, "Times Square into the subway"),
    (3.35, 4.5, 350, 350, 407, "Manhattan Bridge #1"),
]
lines = ["# My ITT plan", "", "- format: itt-pacer-plan 1", "- hr_alarm_bpm: 180", "",
         "| from_km | to_km | target_w | fallback_w | clock | section |", "|---|---|---|---|---|---|"]
for a, b, w, fb, t, name in rows:
    lines.append(f"| {a} | {b} | {w} | {fb} | {t // 60}:{t % 60:02d} | {name} |")
open("my-plan.md", "w", encoding="utf-8").write("\n".join(lines) + "\n")
```

To check a plan, open it in ITT Pacer (Plan, Open file…). Opening `pages/pacer.html` in a browser runs the same
check, and then a 20× demo of the plan.

## Loading a plan in ITT Pacer

Press **Plan** in the window's title bar (or P), then **Open file…**, or drop the file on the window. The plan is
copied into the window's storage, so it stays listed after you move or delete the file. Opening a file with the same
name again replaces the stored copy. Choose a plan in the list and press **Use plan**.
