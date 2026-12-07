# No Sleep Till Brooklyn ITT: example plan for a generic rider (280 W)

An example plan for a generic rider: 50-minute power 280 W, W′ 20 kJ, 75 kg and 178 cm in Zwift, on a road bike. Climbs 5–25% over the 50-minute power, easier on the descents, and the same hard effort overall as riding it evenly. Estimated time 47:12.

**To use it for yourself**: multiply your 50-minute power by the `pct_50min` column to get your targets (and Fallback), and use 113% of it for `first_minute_max_w`. The clock only fits riders close to 280 W and 75 kg; if you change the targets, delete the clock column or the ahead/behind display will mislead you. See [docs/plan-format.md](../../docs/plan-format.md) to write a plan from your own numbers.

- format: itt-pacer-plan 1
- course: No Sleep Till Brooklyn ITT
- finish_km: 31.915
- first_minute_max_w: 315
- halfway_km: 15.5
- decision_km: 4.5
- all_out_from_km: 30.5
- made_with: a W′-balance pacing model fitted on one recon ride (times are estimates within about a minute)

| from_km |  to_km | target_w | fallback_w | pct_50min | fallback_pct | clock | section                            |
|--------:|-------:|---------:|-----------:|----------:|-------------:|------:|:-----------------------------------|
|     0.0 |    3.5 |      291 |        291 |      104% |         104% |  5:04 | Times Square into the subway       |
|     3.5 |    4.5 |      350 |        350 |      125% |         125% |  6:49 | Manhattan Bridge #1                |
|     4.5 |    8.5 |      272 |        287 |       97% |         102% | 12:18 | Bridge descent and Brooklyn subway |
|     8.5 |    9.5 |      304 |        287 |      109% |         102% | 13:54 | Rise to Grand Army Plaza           |
|     9.5 |   11.0 |      242 |        287 |       86% |         102% | 15:56 | Descent                            |
|    11.0 |   12.5 |      296 |        287 |      106% |         102% | 18:25 | Prospect Park rise                 |
|    12.5 |   14.5 |      283 |        287 |      101% |         102% | 21:23 | Prospect Park flat                 |
|    14.5 |   15.5 |      209 |        287 |       75% |         102% | 22:38 | Steep drop into the subway         |
|    15.5 |   18.0 |      282 |        287 |      101% |         102% | 26:19 | Brooklyn subway                    |
|    18.0 |   18.5 |      333 |        287 |      119% |         102% | 27:14 | Manhattan Bridge #2, steep part    |
|    18.5 |   19.0 |      282 |        287 |      101% |         102% | 28:11 | Over the top of bridge #2          |
|    19.0 |   21.5 |      248 |        287 |       89% |         102% | 31:27 | Descent into Manhattan             |
|    21.5 |   23.5 |      282 |        287 |      101% |         102% | 34:23 | Manhattan flat                     |
|    23.5 |   24.5 |      313 |        287 |      112% |         102% | 36:03 | Climb past Times Square            |
|    24.5 |   28.0 |      268 |        287 |       96% |         102% | 40:52 | Rolling down to City Hall          |
|    28.0 |   30.0 |      283 |        287 |      101% |         102% | 43:49 | Flat toward Brooklyn Bridge        |
|    30.0 |   30.5 |      235 |        287 |       84% |         102% | 44:23 | Drop to the bridge                 |
|    30.5 |   31.0 |      354 |        287 |      126% |         102% | 45:22 | Brooklyn Bridge KOM, first 500 m   |
|    31.0 |   31.5 |      346 |        287 |      124% |         102% | 46:21 | KOM, middle                        |
|    31.5 | 31.915 |      307 |        287 |      110% |         102% | 47:12 | KOM to the finish                  |

## How to ride it

- Race to power. Speed swings with the gradient and heart rate lags it.
- First minute: no more than 315 W (113% of the 50-minute power); going out hard costs more than the model shows.
- Manhattan Bridge #1 (3.5–4.5 km): if it feels like 9 out of 10 at target, press Fallback. The rest of the race is then ridden at the even-pacing targets; it costs about 10–15 s.
- Zwift's elevation jumps about 15 m at the subway and tunnel ramps. Don't spike power for them, and ease off on the steep drop at 14.5 km.
- Halfway check at 15.5 km: if the target on the subway flat feels comfortable, press +5. If it feels hard, press Fallback.
- Ease off on the drop to the Brooklyn Bridge (30–30.5 km), hit the bottom of the KOM hard and empty it over the last 400 m.

Fallback targets are the even-pacing targets (the same watts everywhere) from the first climb on: switching costs about 10–15 s.
