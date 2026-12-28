# When does a planner help?

This chapter covers the first paired runs. For the follow-up with a direct agent, jump to [Who chose the grip?](cafe-challenge.md)

[Interactive guide](../index.html) · [PDF, pages 27–29](../robot-models.pdf) · [Verified measurements](../data/paired.json)

**Did GPT-6.3 Astra help a robot finish the same job?** Each pair starts from the same scene. First the vision-language-action model (VLA) acts alone. Then the same VLA acts with a planner. In our robot-use agent (RUA), Astra reviews the two camera views at checkpoints and can change the next instruction, finger control and movement scale. The VLA still generates the arm movement.

Across the two experiments, we checked **16 camera reviews and 96 individual decisions** against the commands the simulator accepted. Pauses for review take real time. The replays show simulated time.

## 1 · Two tasks from LIBERO Goal

Astra changed none of the six outcomes for either model. All three π0.5 bottle deliveries took longer. On start 0, Astra held the fingers open through step 50. The first close moved from step 28 to 52 and delivery from 79 to 103.

| Controller | Drawer | Wine bottle | Total | Median steps on successes |
| --- | --- | --- | --- | --- |
| Versal-9B · stock | 0/3 | 0/3 | 0/6 | — |
| Versal + Astra | 0/3 | 0/3 | 0/6 | — |
| π0.5-LIBERO | 3/3 | 3/3 | 6/6 | 103 |
| π0.5 + Astra | 3/3 | 3/3 | 6/6 | 118.5 |
| Inkling C1 · replay | 3/3 | 3/3 | 6/6 | Recorded commands |

The last row replays Kratik’s recorded commands. We ran four live configurations on the same six starts. [π0.5-LIBERO](https://github.com/Physical-Intelligence/openpi/blob/215abfb217dbac7d5f1273282331b9b1866c0479/README.md) was already trained on LIBERO. Versal used its stock weights. The two models use different command formats. We gave both ten commands between camera updates. [OpenPI’s example](https://github.com/Physical-Intelligence/openpi/blob/215abfb217dbac7d5f1273282331b9b1866c0479/examples/libero/main.py) uses five. Six starts out of the suite’s 500 are too few for a general ranking.

[Watch all five columns](../media/libero-trials.mp4) · [Scores and camera choices](https://huggingface.co/kakusanjain/robot-manipulation-bench/blob/main/libero-results/README.md)

On the first drawer start, Versal with Astra reached 5.27 cm of opening compared with 1.95 cm alone. Both missed the required opening of more than 14 cm. In the bottle replays, neither Versal configuration got both fingers on the bottle at once.

## 2 · Our two-table café

Astra got both fingers onto one bottle. It rose 0.6 cm, short of the 2.5 cm lift threshold. With Astra, the median closest distance to the cup grip fell from 21.7 to 9.4 cm. No Versal trial lifted a cup.

| Controller | Bottle | Cup | Total | Median steps on successes |
| --- | --- | --- | --- | --- |
| Versal-9B · stock | 0/3 | 0/3 | 0/6 | — |
| Versal-9B · tuned | 0/3 | 0/3 | 0/6 | — |
| Tuned Versal + Astra | 0/3 | 0/3 | 0/6 | — |
| Café routine | 3/3 | 3/3 | 6/6 | 235.5 |

We taught a small add-on for Versal from **24 scripted demonstrations**. We kept four more demonstrations for validation, chose pass 8 of 8 and then tested six new starts. The validation loss fell 57.6%. It measures prediction error on noisy versions of the recorded actions. It is a training check. Clean transfers are the test that matters.

In local replay, training alone reduced the median distance at closest approach to the example bottle grip from 12.7 cm to 2.9 cm. For the cups, the gap stayed near 22 cm until Astra intervened.

A clean transfer requires a grasp, lift and stable release on the other table. These runs cannot tell us if Astra prevents spills. A drop, a tilt over 45 degrees or any escaped bead fails the attempt. The open cup holds 28 moving beads. This is a spill proxy.
**What was the specialist routine?** We told a small program which item to move. A color rule found it in the first picture. From 12 demonstrations per item, the program learned how to adjust each hand position for the starting location. It copied the most common finger command at each step, closing at step 68 and releasing at 211. It kept checking the hand’s own position. If someone moved the object after that first picture, the hand would still aim for the old spot. [Read the controller](https://huggingface.co/kakusanjain/robot-manipulation-bench/blob/main/skill.py).

[Watch the café](../media/cafe-trials.mp4) · [Training and scores](https://huggingface.co/kakusanjain/robot-manipulation-bench/blob/main/series/README.md)

## Follow one decision

Open [the interactive guide](https://github.com/kaku-san/robot-manipulation-bench-guide/blob/main/index.html) locally and choose **Compare VLA and RUA**. Play **Bottle**, choose **π0.5 + Astra**, select **Start 0** and jump to **Step 50**. The solo robot had already commanded the fingers to close. The supervised robot could only start closing after that review. The extra 24 commands on this start add 1.2 simulated seconds.

In the café replay, choose **Cup** and **Step 152**. The hands were still 24.9–33.0 cm above the table. The teacher grips the cup about 5.2 cm above its base. Astra could suggest a lower approach, but the next arm position still came from Versal.

## How to read the evidence

No π1 run is included. We could verify a runnable π0.5-LIBERO checkpoint. We could not verify a public π1 checkpoint for these tasks.

A command is one twentieth of a simulated second. Compare step counts only for the same task and start. A median uses successful runs only. A dash in the median column means no successes. The supervisors saw hand feedback in addition to images. Our comparison measures the effect of the entire supervision setup. It cannot isolate a single instruction or prove that the planner inferred hidden weights.

**Next test.** Keep the trained model fixed. Start at several small offsets from the demonstrated grip. Score reaching, two-finger contact and lifting separately. A successful lift from a nearby start would give us a reason to focus on the approach. Only after repeatable pickups should we compare spills across different weights and fill levels.

[See the full model table](../README.md#every-controller-side-by-side) · [Download all attempts](../data/benchmarks.csv)

## Compare each starting position

Each cell shows whether the trial finished the task and how many controller steps it used. Match the start number to a row in the corresponding video.

### LIBERO Goal

| Task | Start | Versal-9B · stock | Versal + Astra | π0.5-LIBERO | π0.5 + Astra |
| --- | --- | --- | --- | --- | --- |
| Drawer | 0 | Miss · 300 | Miss · 300 | Pass · 125 | Pass · 125 |
| Drawer | 1 | Miss · 300 | Miss · 300 | Pass · 132 | Pass · 132 |
| Drawer | 2 | Miss · 300 | Miss · 300 | Pass · 120 | Pass · 120 |
| Wine bottle | 0 | Miss · 300 | Miss · 300 | Pass · 79 | Pass · 103 |
| Wine bottle | 1 | Miss · 300 | Miss · 300 | Pass · 86 | Pass · 103 |
| Wine bottle | 2 | Miss · 300 | Miss · 300 | Pass · 84 | Pass · 117 |

### Two-table café

| Task | Start | Versal-9B · stock | Versal-9B · tuned | Tuned Versal + Astra | Café routine |
| --- | --- | --- | --- | --- | --- |
| Bottle | 0 | Miss · 240 | Miss · 240 | Miss · 240 | Pass · 236 |
| Bottle | 1 | Miss · 240 | Miss · 240 | Miss · 240 | Pass · 236 |
| Bottle | 2 | Miss · 240 | Miss · 240 | Miss · 240 | Pass · 236 |
| Cup | 0 | Miss · 240 | Miss · 240 | Miss · 240 | Pass · 235 |
| Cup | 1 | Miss · 240 | Miss · 240 | Miss · 240 | Pass · 235 |
| Cup | 2 | Miss · 240 | Miss · 240 | Miss · 240 | Pass · 235 |

## Check the evidence

[Open the public experiment](https://huggingface.co/kakusanjain/robot-manipulation-bench) to inspect the camera sheets, applied instructions, adapter weights and replay checks. The estimated cost of these jobs was **$4.34**, including an eight-minute allowance for a stopped pilot. That pilot contributed no scores. The [bowl trials](bowl-lab.md) used a different task.
