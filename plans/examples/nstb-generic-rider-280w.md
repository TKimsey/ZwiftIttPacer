# No Sleep Till Brooklyn ITT: example plan for a generic rider (280 W)

An example plan for a generic rider: 50-minute power 280 W, W′ 20 kJ, 75 kg and 178 cm in Zwift, on a road bike. Climbs 5–25% over the 50-minute power, easier on the descents, and the same hard effort overall as riding it evenly. Estimated time 47:12. Each row starts at a landmark on the course (the foot or top of a climb, the start of a drop), so Sync lines it up in one press.

**Make your own**: the [No Sleep Till Brooklyn pacing guide](https://claude.ai/artifact/LZYC6m2fchaLJmLAHfXWFH) builds this plan for your power, weight, height and W′ and saves it as a file for ITT Pacer. Or multiply your 50-minute power by the `pct_50min` column (and `fallback_pct` for Fallback) and use 113% of it for `first_minute_max_w`; the clock only fits riders close to 280 W and 75 kg, so delete the clock column if you change the targets. See [docs/plan-format.md](../../docs/plan-format.md) to write a plan from your own numbers.

- format: itt-pacer-plan 1
- course: No Sleep Till Brooklyn ITT
- finish_km: 31.915
- first_minute_max_w: 316
- halfway_km: 15.5
- decision_km: 4.5
- all_out_from_km: 30.45
- made_with: the No Sleep Till Brooklyn pacing guide (a W′-balance model fitted on a recon ride; times are estimates within about a minute)

| from_km |  to_km | target_w | fallback_w | pct_50min | fallback_pct |   clock | section                            |
|--------:|-------:|---------:|-----------:|----------:|-------------:|--------:|:-----------------------------------|
|    0.00 |   3.35 |      291 |        291 |      104% |         104% |    4:50 | Times Square into the subway       |
|    3.35 |   4.50 |      350 |        350 |      125% |         125% |    6:47 | Manhattan Bridge #1                |
|    4.50 |   8.80 |      272 |        275 |       97% |          98% |   12:43 | Bridge descent and Brooklyn subway |
|    8.80 |   9.25 |      304 |        275 |      109% |          98% |   13:31 | Rise to Grand Army Plaza           |
|    9.25 |  11.15 |      243 |        275 |       87% |          98% |   16:10 | Over the top and descent           |
|   11.15 |  12.55 |      296 |        275 |      106% |          98% |   18:33 | Prospect Park rise                 |
|   12.55 |  14.50 |      283 |        275 |      101% |          98% |   21:25 | Prospect Park flat                 |
|   14.50 |  15.00 |      209 |        209 |       75% |          75% |   22:01 | Steep drop into the subway         |
|   15.00 |  17.85 |      282 |        275 |      101% |          98% |   26:04 | Brooklyn subway                    |
|   17.85 |  18.35 |      333 |        275 |      119% |          98% |   26:55 | Manhattan Bridge #2, lower half    |
|   18.35 |  18.85 |      282 |        275 |      101% |          98% |   27:56 | Manhattan Bridge #2 to the top     |
|   18.85 |  21.30 |      248 |        275 |       89% |          98% |   31:14 | Descent into Manhattan             |
|   21.30 |  23.60 |      282 |        275 |      101% |          98% |   34:32 | Manhattan flat                     |
|   23.60 |  24.40 |      314 |        275 |      112% |          98% |   35:54 | Climb past Times Square            |
|   24.40 |  27.60 |      268 |        275 |       96% |          98% |   40:24 | Rolling down to City Hall          |
|   27.60 |  29.80 |      283 |        275 |      101% |          98% |   43:33 | Flat toward Brooklyn Bridge        |
|   29.80 |  30.45 |      235 |        235 |       84% |          84% |   44:20 | Drop to the bridge                 |
|   30.45 |  31.00 |      355 |        336 |      127% |         120% |   45:23 | Brooklyn Bridge KOM, first 550 m   |
|   31.00 |  31.50 |      346 |        327 |      124% |         117% |   46:22 | KOM, middle                        |
|   31.50 | 31.915 |      307 |        288 |      110% |         103% |   47:12 | KOM to the finish                  |

## How to ride it

- Race to power. Speed swings with the gradient and heart rate lags it.
- First minute: no more than 316 W (113% of the 50-minute power); going out hard costs more than the model shows.
- Manhattan Bridge #1 (3.35–4.5 km) starts gently at about 1%: start the effort at 3.35 km. If it feels like 9 out of 10 at target, press Fallback.
- Zwift's elevation jumps about 15 m at the subway and tunnel ramps. Don't spike power for them, and ease off on the steep drop at 14.5–15 km.
- Halfway check at 15.5 km: if the target on the subway flat feels comfortable, press +5. If it feels hard, press Fallback.
- Ease off on the drop to the Brooklyn Bridge (29.8–30.45 km), hit the bottom of the KOM hard and empty it over the last 400 m.

Fallback targets, from the top of bridge #1: about 98% of the 50-minute power, the two drops still easy, the KOM about 7% lower. Estimated 47:31: it costs about 19 s and leaves something for the KOM.
