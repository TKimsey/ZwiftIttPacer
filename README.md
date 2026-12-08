# ITT Pacer for Sauce for Zwift

A [Sauce for Zwift](https://www.sauce.llc/products/sauce4zwift/) mod for time trials. A small window on top of Zwift
shows the target power for where you are on the course, your 5-second power against it, the next target and how far
away it is, your heart rate, and whether you're ahead of or behind your plan's clock. The numbers come from a
**pacing plan**: a plain-text file you can write yourself, copy from a spreadsheet or generate with your own tools.

![The ITT Pacer window on Manhattan Bridge #2](docs/window.png)

- Big numbers you can read at full effort: target on the left, your power on the right (green within 10 W, orange
  above, blue below).
- **Fallback** switches to the plan's easier targets if the race isn't going to plan. **+5 / −5** move every target.
- Optional HR alarm: a red, pulsing "press Fallback" when your HR stays over your limit for 15 s.
- Prompts from the plan: first-minute cap, a decision point after the first big climb, a halfway check.
- Lines the plan up with the finish in events with a lead-in. **Sync** snaps it to where you are in one press, at
  the start line or the foot of a climb; ‹ › shift it 50 m by hand.
- Everything scales with the window: drag it bigger if you have the screen space.

An example plan for **No Sleep Till Brooklyn** (Zwift, New York: Times Square to the top of the Brooklyn Bridge KOM)
comes with it, for a generic rider with a 50-minute power of 280 W. The
[pacing guide](https://claude.ai/artifact/LZYC6m2fchaLJmLAHfXWFH) makes one for your own numbers. See
[plans/examples/](plans/examples/nstb-generic-rider-280w.md).

## Install

1. Install [Sauce for Zwift](https://www.sauce.llc/products/sauce4zwift/) and sign in (your Zwift account, plus the
   second, free Zwift account Sauce uses to watch you).
2. Download this repo (**Code → Download ZIP**) and unzip it.
3. Copy the folder into `Documents\SauceMods\` (create `SauceMods` if it doesn't exist), so you have
   `Documents\SauceMods\ZwiftIttPacer-main\manifest.json`. On a Mac it's `Documents/SauceMods/` too.
4. Restart Sauce. In Sauce's settings, open **Mods**, enable **ITT Pacer**, and restart Sauce again.
5. In Sauce's settings, open **Windows** and add **ITT Pacer**. Drag it by its orange title bar.
   Run Zwift in windowed or borderless mode if the window doesn't stay on top.

## Choose a plan

Press **Plan** in the title bar (or P). Pick the example, or press **Open file…** (or drop a plan file on the window)
to add your own, then **Use plan**. The window keeps a copy of every plan you open, so they stay in the list.

![The Plan panel](docs/plan-panel.png)

A plan is a Markdown file with a title, a few settings and a table with one row per section of the course:

```markdown
# No Sleep Till Brooklyn ITT: my plan

- format: itt-pacer-plan 1
- hr_alarm_bpm: 180
- decision_km: 4.5

| from_km | to_km | target_w | fallback_w | clock | section             |
|--------:|------:|---------:|-----------:|------:|:--------------------|
|     0.0 |  3.35 |      291 |        291 |  4:50 | Times Square        |
|    3.35 |   4.5 |      350 |        350 |  6:47 | Manhattan Bridge #1 |
|     ... |       |          |            |       |                     |
```

The format is defined in **[docs/plan-format.md](docs/plan-format.md)**: every setting and column, the rules the
window checks, and how to write a plan by hand, from a spreadsheet or from code.

**Make a plan for yourself**: the [No Sleep Till Brooklyn pacing guide](https://claude.ai/artifact/LZYC6m2fchaLJmLAHfXWFH)
builds one from your 50-minute power, weight, height and W′ and saves it as a plan file (press **Download plan file**
or **Copy plan file**). Or multiply your 50-minute power by the example's `pct_50min` column. Keep your own plans in
`plans/mine/`: git ignores that folder.

## On race day

| Control | Key | What it does |
|---|---|---|
| −5 / +5 | ↓ / ↑ | Move every target by 5 W (e.g. the halfway "+5 if it feels easy"). |
| Fallback | F | Switch to the plan's Fallback targets. Press again to switch back. |
| Sync | S | Press as you reach the start of a row (the start line, the foot of a climb): the nearest row start within 1 km snaps to where you are. Syncing at the start line also restarts the plan's clock. For 8 s the button reads **Undo**. |
| ‹ / › | [ / ] | Shift the course 50 m back or forward if targets change at the wrong place. |
| Plan | P | Choose a plan. |
| Tap the red alarm | | Hide the HR alarm for 2 minutes. |

After a Sync the window stops lining the plan up from the finish, and the footer reads "sync ±N m" instead of
"align ±N m". A Sync is only refused when no row starts within 1 km of where the window thinks you are.

The HR alarm also stays quiet for 2 minutes after +5, −5 or Fallback, so your HR has time to respond, and from the
plan's `all_out_from_km` to the finish.

**Test it first**: start a free ride on the course. The title bar should say **live** and the km in the bottom-left
should count up with the Zwift HUD. In an event the window shows "align ±N m" when it has lined the plan up with the
finish.

**Try it without Zwift**: open `pages/pacer.html` in a browser (double-click it). It runs a demo of the plan at
20× speed. `pacer.html?km=4.2&hr=185` holds one spot with a made-up HR; `?plans` opens the Plan panel.

## Rules

Check your race's rules before you use Sauce in a race. ITT Pacer only reads and displays data: it doesn't control
your trainer or change anything sent to Zwift. Sauce for Zwift is a third-party app, not made or endorsed by Zwift,
and Zwift's terms of service don't explicitly allow third-party add-ons. Some race series say nothing about display-only
tools. If in doubt, ride from a printed cue card: a plan file is one.

## Files

```
manifest.json            Sauce mod manifest
pages/pacer.html         the window
pages/src/pacer.js       the window's logic (data from Sauce, targets, prompts, HR alarm, demo)
pages/src/planfile.js    reads and writes plan files (works in the browser and in Node)
pages/plans/examples.js  the example plans, embedded (made by tools/embed-examples.js)
plans/examples/          example plans
plans/mine/              your plans (ignored by git)
docs/plan-format.md      the plan file format
```

After changing an example plan, run `node tools/embed-examples.js` so the window lists the new version.

## License

MIT. Not affiliated with Zwift or Sauce for Zwift.
